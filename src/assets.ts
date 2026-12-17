// The server the npm Miris SDK streams from; the SDK fixes it at build time.
const VIEWER_API_BASE_URL = "https://app.miris.com/viewer/v1";

/** One asset a viewer key opens, as the asset browser shows it. */
export type MirisAsset = {
  uuid: string;
  name: string;
  /** Signed, so it expires; a fresh listing signs it again. */
  thumbnailUrl: string;
};

export type AssetPage = { assets: MirisAsset[]; nextCursor: string | null };

const PAGE_SIZE = 48;

type ListedAsset = {
  id: string;
  name?: string;
  thumbnail?: { url?: string } | null;
};

type PageOptions = {
  cursor?: string | null;
  /** Matched against asset names by the API, across every asset the key opens. */
  search?: string;
  signal?: AbortSignal;
};

/** One page of the assets `viewerKey` opens, listed over REST as the player does. */
export async function fetchAssetPage(
  viewerKey: string,
  { cursor, search, signal }: PageOptions = {},
): Promise<AssetPage> {
  const url = new URL(`${VIEWER_API_BASE_URL}/asset`);
  url.searchParams.set("max", String(PAGE_SIZE));
  if (cursor) url.searchParams.set("cursor", cursor);
  if (search) url.searchParams.set("name", search);
  url.searchParams.set("viewerKey", viewerKey);

  // The URL carries the viewer key, so errors name the status, never the URL.
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`listing assets failed with HTTP ${response.status}`);
  }
  const body = (await response.json()) as {
    items?: ListedAsset[];
    next_cursor?: string | null;
  };
  return {
    assets: (body.items ?? []).map((item) => ({
      uuid: item.id,
      name: item.name ?? "",
      thumbnailUrl: item.thumbnail?.url ?? "",
    })),
    nextCursor: body.next_cursor || null,
  };
}
