"use client";

import { ActionButton, ActionGroup, useMovingNode } from "@pascal-app/editor";
import { useEffect } from "react";
import { AssetBrowser } from "./asset-browser";
import type { MirisAsset } from "./assets";
import { pickUpNewStream } from "./placement";
import { MIRIS_STREAM_KIND } from "./schema";
import { useMirisStore } from "./store";
import { setShareUsage, trackClick, trackEnable } from "./telemetry";
import { MIRIS_PASCAL_PLUGIN_VERSION } from "./version";

const inputClass =
  "min-w-0 rounded-lg border border-sidebar-border bg-sidebar px-3 py-2 text-sm outline-none placeholder:text-sidebar-foreground/40 focus:ring-1";

const USAGE_DATA_URL =
  "https://github.com/Miris-Inc/miris-pascal/blob/main/USAGE_DATA.md";
const TELEMETRY_VIEW = "panel";

/** Picks up a new stream of the panel's asset. */
function placeStream() {
  if (!pickUpNewStream(useMirisStore.getState())) {
    console.info("[miris] select a level before placing a stream");
  }
}

/** The plugin's rail panel: the viewer key, the assets it opens, and an asset ID field. */
export default function MirisPanel() {
  const assetId = useMirisStore((state) => state.assetId);
  const viewerKey = useMirisStore((state) => state.viewerKey);
  const { setAsset, setViewerKey } = useMirisStore.getState();
  const shareUsage = useMirisStore((state) => state.shareUsage);
  const pickAsset = (asset: MirisAsset) => {
    void trackClick("pick-asset", TELEMETRY_VIEW);
    setAsset(asset.uuid, asset.name);
    placeStream();
  };
  useEffect(trackEnable, []);
  const placing = (useMovingNode()?.type as string) === MIRIS_STREAM_KIND;

  return (
    // Pascal's sidebar clips its content, so the panel scrolls itself.
    <div className="text-sidebar-foreground flex h-full min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
      <header className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-semibold">Miris</h2>
          <span
            aria-label={`Miris for Pascal version ${MIRIS_PASCAL_PLUGIN_VERSION}`}
            className="text-sidebar-foreground/50 text-xs tabular-nums"
          >
            v{MIRIS_PASCAL_PLUGIN_VERSION}
          </span>
        </div>
        <p className="text-sidebar-foreground/50 text-xs">
          Stream Miris assets into the scene. A viewer key and an asset ID are
          all a stream needs.
        </p>
      </header>

      {shareUsage === null && <UsagePrompt />}

      <label className="flex flex-col gap-1.5 text-xs">
        <span className="text-sidebar-foreground/70">Viewer key</span>
        <input
          autoComplete="off"
          className={inputClass}
          onChange={(event) => setViewerKey(event.target.value)}
          placeholder="Paste a viewer key from the Miris portal"
          spellCheck={false}
          type="password"
          value={viewerKey}
        />
      </label>

      <AssetBrowser
        onPick={pickAsset}
        selectedAssetId={assetId}
        viewerKey={viewerKey}
      />

      <label className="flex flex-col gap-1.5 text-xs">
        <span className="text-sidebar-foreground/70">Or paste an asset ID</span>
        <input
          autoComplete="off"
          className={inputClass}
          onChange={(event) => setAsset(event.target.value)}
          placeholder="The asset to stream"
          spellCheck={false}
          value={assetId}
        />
      </label>

      {/* ActionButton grows along its row; in this column it would fill the panel's height. */}
      <ActionGroup>
        <ActionButton
          disabled={!assetId}
          label={
            placing
              ? "Click a floor, table or shelf. Press Esc to cancel."
              : "Place stream"
          }
          onClick={() => {
            void trackClick("place-stream", TELEMETRY_VIEW);
            placeStream();
          }}
        />
      </ActionGroup>

      {shareUsage !== null && (
        <label className="text-sidebar-foreground/70 flex items-center gap-2 text-xs">
          <input
            checked={shareUsage}
            onChange={(event) => setShareUsage(event.target.checked)}
            type="checkbox"
          />
          <span>
            Share anonymous usage data. <UsageDataLink />
          </span>
        </label>
      )}
    </div>
  );
}

/** Asked once per browser. Nothing is sent until the person chooses Share. */
function UsagePrompt() {
  const buttonClass =
    "border-sidebar-border hover:bg-sidebar-accent/40 flex-1 rounded-lg border px-3 py-1.5";
  return (
    <section
      aria-label="Usage data"
      className="border-sidebar-border flex flex-col gap-2 rounded-lg border p-3 text-xs"
    >
      <h3 className="font-medium">Help make Miris better?</h3>
      <p className="text-sidebar-foreground/70">
        Share anonymous usage data with Miris. It never includes viewer keys,
        asset names or IDs, or anything about your project. <UsageDataLink />
      </p>
      <div className="flex gap-2">
        <button
          className={buttonClass}
          onClick={() => setShareUsage(true)}
          type="button"
        >
          Share
        </button>
        <button
          className={buttonClass}
          onClick={() => setShareUsage(false)}
          type="button"
        >
          Don't share
        </button>
      </div>
    </section>
  );
}

function UsageDataLink() {
  return (
    <a
      className="underline"
      href={USAGE_DATA_URL}
      rel="noreferrer"
      target="_blank"
    >
      What is sent
    </a>
  );
}
