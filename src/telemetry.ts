import { useMirisStore } from "./store";
import { MIRIS_PASCAL_PLUGIN_VERSION } from "./version";

/**
 * Where the plugin asks Miris whether integrations report usage for a viewer key's workspace, and
 * to which address. Only the response's `Miris-Config` header is read.
 */
const SETTINGS_URL = "https://app.miris.com/viewer/v1/config";

// CloudFront rejects URLs longer than 8,192 bytes.
const MAX_URL_BYTES = 8000;
const MAX_PENDING_ENTRIES = 50;

const INTEGRATION = "pascal";

type Entry = Record<string, unknown>;

// For each viewer key asked about: where to report, or "" when reporting is off or the answer
// could not be read. Reporting is set per workspace, so one key's answer never serves another.
const endpoints = new Map<string, string>();
const settingsRequests = new Map<string, Promise<string>>();
let pending: Entry[] = [];
// Raised whenever unsent entries are discarded, so a batch already being encoded is not sent.
let generation = 0;
// One report goes out at a time. Entries recorded meanwhile stay in `pending`, under its cap.
let draining = false;
let drained: Promise<void> = Promise.resolve();

// Pascal exposes no version to its plugins, so hostVersion is sent empty.
const HOST_VERSION = "";

// The names the other Miris integrations report, matched against what the browser calls itself.
const OS_BY_BROWSER_PLATFORM: [RegExp, string][] = [
  [/mac/i, "darwin"],
  [/win/i, "windows"],
  [/linux/i, "linux"],
];

type PlatformNavigator = {
  platform?: string;
  userAgentData?: { platform?: string };
};

/** `darwin`, `windows` or `linux`, or empty when the browser names another system or none. */
function hostOs() {
  const browser = (globalThis as { navigator?: PlatformNavigator }).navigator;
  const platform = browser?.userAgentData?.platform || browser?.platform || "";
  return (
    OS_BY_BROWSER_PLATFORM.find(([names]) => names.test(platform))?.[1] ?? ""
  );
}

const sessionId = crypto.randomUUID();
const origin = performance.now();
const started = Date.now();
// The session and configuration entries take the first IDs and go out with the first send. The
// install entry follows them in the first report a browser ever sends.
const INSTALL_ENTRY_ID = 2;
const FIRST_EVENT_ENTRY_ID = 3;
let entryId = FIRST_EVENT_ENTRY_ID;
// The session and configuration entries join each report until one carrying them has arrived, so
// a report that is discarded or fails leaves them for the next.
let openingSent = false;
// The enable entry goes out once a session. A batch reserves it by noting the generation it was
// taken in, so discarding that batch frees it at once, and only a report that arrives marks it
// as sent.
let enableSent = false;
let enableReservedIn: number | null = null;
let panelOpened = false;
// Made for the first report and saved only once that report arrives, so a browser whose reports
// were all dropped or failed has no install ID.
let unsavedInstallId = "";
// Sign-ins follow the same rule, once for each viewer key. The keys stay in memory and are never
// put in an entry, so a queued sign-in is matched to its key by entry ID.
const signedInKeys = new Set<string>();
const signInReservedIn = new Map<string, number>();
const signInKeyByEntryId = new Map<number, string>();
// Keys that have listed their assets, so choosing Share afterwards can still report the sign-in.
const listedKeys = new Set<string>();

const sharing = () => useMirisStore.getState().shareUsage === true;
const currentKey = () => useMirisStore.getState().viewerKey;

function discard() {
  pending = [];
  generation++;
}

// Entries held under one viewer key are not sent on the next key's setting. Entries recorded
// before any key was entered belong to no workspace, so they wait for the first one.
useMirisStore.subscribe((state, previous) => {
  if (state.viewerKey !== previous.viewerKey && previous.viewerKey) discard();
});

/** Records the person's answer, and drops anything not yet sent when it is no. */
export function setShareUsage(share: boolean) {
  if (!share) discard();
  useMirisStore.getState().setShareUsage(share);
  if (!share) return;
  trackEnable();
  const viewerKey = currentKey();
  if (listedKeys.has(viewerKey)) trackSignIn(viewerKey);
}

/**
 * Asks Miris where to report for `viewerKey`, once a session for each key, and only after the
 * person has chosen Share. Miris sends integrations their settings as the `client` kind of
 * `Miris-Config`. Only a key that has listed its assets is asked about: Miris answers no other.
 */
async function loadSettings(viewerKey: string) {
  if (!listedKeys.has(viewerKey)) return;
  let request = settingsRequests.get(viewerKey);
  if (!request) {
    const url = new URL(SETTINGS_URL);
    url.searchParams.set("viewerKey", viewerKey);
    request = fetch(url).then(
      (response) => readEndpoint(response.headers.get("Miris-Config")),
      () => "",
    );
    settingsRequests.set(viewerKey, request);
  }
  endpoints.set(viewerKey, await request);
}

function readEndpoint(header: string | null | undefined) {
  if (!header) return "";
  try {
    const config = JSON.parse(header);
    // Viewer endpoints send the streaming runtime's settings, which are not the plugin's.
    if (config.k !== "client") return "";
    const flags = config.flags ?? {};
    return flags.isAnalyticsEnabled
      ? String(flags.analyticsEndpoint ?? "")
      : "";
  } catch {
    return "";
  }
}

function entry(
  id: number,
  type: string,
  name: string,
  targetType: string,
  startTime: number,
  data: Entry,
): Entry {
  return {
    entryId: id,
    name,
    type,
    platform: "web",
    startTime,
    duration: 0,
    sessionId,
    targetId: targetType === "session" ? "" : INTEGRATION,
    targetType,
    data,
  };
}

// Built at send time, not queued, so discarding held entries or failing to send never loses them.
function openingEntries() {
  const saved = useMirisStore.getState().installId;
  if (!saved) unsavedInstallId ||= crypto.randomUUID();
  const opening = [
    entry(0, "session", "session", "session", 0, {
      absoluteStartTime: started,
    }),
    entry(1, "configuration", "configuration", "integration", 0, {
      integration: INTEGRATION,
      integrationVersion: MIRIS_PASCAL_PLUGIN_VERSION,
      host: INTEGRATION,
      hostVersion: HOST_VERSION,
      os: hostOs(),
      installId: saved || unsavedInstallId,
    }),
  ];
  if (!saved) {
    opening.push(
      entry(INSTALL_ENTRY_ID, "lifecycle", "install", "integration", 0, {}),
    );
  }
  return opening;
}

/** Records one entry. Entries before the person chooses Share are dropped, not held. */
export async function track(
  type: "lifecycle" | "interaction" | "error",
  name: string,
  data: Entry = {},
) {
  if (!sharing()) return;
  const startTime = Math.round(performance.now() - origin);
  pending.push(entry(entryId++, type, name, "integration", startTime, data));
  if (pending.length > MAX_PENDING_ENTRIES) release(pending.shift());
  await loadSettings(currentKey());
  await flush();
}

// An entry pushed out of a full queue, or in a report that failed, may be recorded again.
function release(evicted: Entry | undefined) {
  if (evicted?.name === "enable") enableReservedIn = null;
  const viewerKey = signInKeyByEntryId.get(evicted?.entryId as number);
  if (viewerKey !== undefined) signInReservedIn.delete(viewerKey);
}

/** The panel opening, once a session, whether sharing was already on or is turned on later. */
export function trackEnable() {
  panelOpened = true;
  if (enableSent || enableReservedIn === generation || !sharing()) return;
  enableReservedIn = generation;
  void track("lifecycle", "enable");
}

/**
 * A click in the panel, or on a stream when `streamViewerKey` is given. A stream can carry a
 * different viewer key from the panel's, and a click on one that does is not recorded: entries
 * are sent on the panel key's setting.
 */
export async function trackClick(
  control: string,
  view: string,
  streamViewerKey?: string,
) {
  if (streamViewerKey !== undefined && streamViewerKey !== currentKey()) return;
  await track("interaction", "click", { control, view });
}

/**
 * A failure while working with `viewerKey`. One that arrives after the key was changed is not
 * recorded: entries are sent on the current key's setting.
 */
export async function trackError(code: string, viewerKey: string) {
  if (viewerKey !== currentKey()) return;
  await track("error", "error", { code });
}

/** A viewer key listing its assets, once for each key in a session. */
export function trackSignIn(viewerKey: string) {
  listedKeys.add(viewerKey);
  // A listing can finish after the key was changed. Entries are sent on the current key's
  // setting, so a sign-in for any other key is not recorded.
  if (viewerKey !== currentKey()) return;
  // Typing a key over several edits drops what was held, the panel opening included.
  if (panelOpened) trackEnable();
  if (!sharing() || signedInKeys.has(viewerKey)) return;
  if (signInReservedIn.get(viewerKey) === generation) return;
  signInReservedIn.set(viewerKey, generation);
  signInKeyByEntryId.set(entryId, viewerKey);
  void track("lifecycle", "sign-in", {
    destination: "miris",
    method: "viewer-key",
  });
}

function flush() {
  if (!draining) {
    draining = true;
    drained = drain();
  }
  return drained;
}

// One at a time, in the order recorded: a small later batch would otherwise finish encoding
// first and go out ahead of the one that carries the session and configuration entries. A batch
// is taken only when its turn comes, so a request that stalls cannot pile up batches outside
// the cap on held entries.
async function drain() {
  try {
    for (;;) {
      const endpoint = endpoints.get(currentKey());
      if (endpoint === "" || !sharing()) discard();
      if (!endpoint || pending.length === 0) return;
      const batch = pending;
      pending = [];
      // A failed report must not stop the ones after it.
      await deliver(endpoint, batch, generation).catch(() => {});
    }
  } finally {
    draining = false;
  }
}

// The session and configuration entries are decided when a report's turn comes, so one queued
// behind a failed report still carries them. Only the events are split across reports, for the
// same reason: each part carries those entries until one of them has arrived.
async function deliver(
  endpoint: string,
  events: Entry[],
  batchGeneration: number,
): Promise<void> {
  if (batchGeneration !== generation) return;
  const unsent = events.filter((event) => !alreadySent(event));
  if (unsent.length === 0) return;
  const batch = openingSent ? unsent : [...openingEntries(), ...unsent];
  const separator = endpoint.includes("?") ? "&" : "?";
  // k is where the streaming runtime puts a viewer key; usage data never carries one.
  const url = `${endpoint}${separator}v=1&b=${crypto.randomUUID()}&k=&d=${await encode(batch)}`;
  if (url.length > MAX_URL_BYTES && unsent.length > 1) {
    const middle = unsent.length >> 1;
    await deliver(endpoint, unsent.slice(0, middle), batchGeneration);
    await deliver(endpoint, unsent.slice(middle), batchGeneration);
    return;
  }
  await send(url, batch, batchGeneration);
}

// A report in flight when sharing is turned off and on again can arrive after its enable and
// sign-in entries were recorded a second time.
function alreadySent(event: Entry) {
  if (event.name === "enable") return enableSent;
  const viewerKey = signInKeyByEntryId.get(event.entryId as number);
  return viewerKey !== undefined && signedInKeys.has(viewerKey);
}

async function send(url: string, batch: Entry[], batchGeneration: number) {
  // Discarded while it was being encoded: sharing was turned off, or the viewer key changed.
  if (batchGeneration !== generation) return;
  // The pixel sends no CORS headers, and a lost entry must never surface in the editor.
  const arrived = await fetch(url, { mode: "no-cors", keepalive: true }).then(
    () => true,
    () => false,
  );
  if (!arrived) {
    batch.forEach(release);
    return;
  }
  if (batch.some((sent) => sent.type === "session")) openingSent = true;
  if (unsavedInstallId && batch.some((sent) => sent.name === "install")) {
    useMirisStore.getState().setInstallId(unsavedInstallId);
    unsavedInstallId = "";
  }
  if (batch.some((sent) => sent.name === "enable")) enableSent = true;
  for (const sent of batch) {
    const viewerKey = signInKeyByEntryId.get(sent.entryId as number);
    if (viewerKey !== undefined) signedInKeys.add(viewerKey);
  }
}

// gzip, then unpadded base64url, as the SDK's CDN transport does.
async function encode(batch: Entry[]) {
  const gzip = new Blob([JSON.stringify(batch)])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(gzip).arrayBuffer());
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}
