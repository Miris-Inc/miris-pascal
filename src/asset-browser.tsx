"use client";

import { useEffect, useRef, useState } from "react";
import { fetchAssetPage, type MirisAsset } from "./assets";
import { trackClick, trackError, trackSignIn } from "./telemetry";

/**
 * How long the viewer key and search must hold still before listing: a paste lands at once,
 * typing does not.
 */
const LIST_DELAY_MS = 600;

const TELEMETRY_VIEW = "panel";

type Listing = {
  state: "idle" | "loading" | "ready" | "failed";
  assets: MirisAsset[];
  nextCursor: string | null;
  loadingMore: boolean;
};

const EMPTY: Listing = {
  state: "idle",
  assets: [],
  nextCursor: null,
  loadingMore: false,
};

/**
 * The assets a viewer key opens, as a thumbnail grid, a page at a time. Picking one hands it to
 * `onPick`, which picks up a new stream of it.
 */
export function AssetBrowser({
  viewerKey,
  selectedAssetId,
  onPick,
}: {
  viewerKey: string;
  selectedAssetId: string;
  onPick: (asset: MirisAsset) => void;
}) {
  const [listing, setListing] = useState<Listing>(EMPTY);
  const [search, setSearch] = useState("");
  const query = search.trim();
  const [reloads, setReloads] = useState(0);
  // Aborted when the key or search changes, so a page for the old one never lands.
  const requests = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    requests.current = controller;
    if (!viewerKey) {
      setListing(EMPTY);
      return () => controller.abort();
    }
    setListing({ ...EMPTY, state: "loading" });
    const timer = setTimeout(() => {
      fetchAssetPage(viewerKey, { search: query, signal: controller.signal })
        .then(({ assets, nextCursor }) => {
          trackSignIn(viewerKey);
          setListing({
            state: "ready",
            assets,
            nextCursor,
            loadingMore: false,
          });
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted) return;
          console.warn("[miris] could not list the viewer key's assets", error);
          void trackError("assets-failed", viewerKey);
          setListing({ ...EMPTY, state: "failed" });
        });
    }, LIST_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [viewerKey, query, reloads]);

  const loadMore = () => {
    const controller = requests.current;
    if (!controller || !listing.nextCursor || listing.loadingMore) return;
    void trackClick("load-more", TELEMETRY_VIEW);
    setListing((current) => ({ ...current, loadingMore: true }));
    fetchAssetPage(viewerKey, {
      cursor: listing.nextCursor,
      search: query,
      signal: controller.signal,
    })
      .then(({ assets, nextCursor }) =>
        setListing((current) => ({
          ...current,
          assets: [...current.assets, ...assets],
          nextCursor,
          loadingMore: false,
        })),
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.warn("[miris] could not list more assets", error);
        void trackError("assets-more-failed", viewerKey);
        setListing((current) => ({ ...current, loadingMore: false }));
      });
  };

  if (listing.state === "idle") {
    return (
      <p className="text-sidebar-foreground/50 text-xs">
        Paste a viewer key to browse the assets it opens.
      </p>
    );
  }

  return (
    <section className="flex flex-col gap-2">
      <header className="flex items-center justify-between">
        <h3 className="text-sidebar-foreground/70 text-xs font-medium">
          Assets
          {listing.state === "ready" && (
            <span className="text-sidebar-foreground/40">
              {" "}
              {listing.assets.length}
              {listing.nextCursor ? "+" : ""}
            </span>
          )}
        </h3>
        <button
          className="text-sidebar-foreground/50 hover:text-sidebar-foreground text-xs disabled:opacity-40"
          disabled={listing.state === "loading"}
          onClick={() => {
            void trackClick("refresh", TELEMETRY_VIEW);
            setReloads((count) => count + 1);
          }}
          type="button"
        >
          Refresh
        </button>
      </header>

      {listing.state !== "failed" && (
        <input
          aria-label="Search assets"
          className="border-sidebar-border bg-sidebar placeholder:text-sidebar-foreground/40 min-w-0 rounded-lg border px-3 py-1.5 text-xs outline-none focus:ring-1"
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name"
          value={search}
        />
      )}

      {listing.state === "loading" && (
        <p className="text-sidebar-foreground/50 text-xs">Loading assets...</p>
      )}

      {listing.state === "failed" && (
        <p className="text-xs text-red-400">
          This viewer key could not list any assets. Check that it is correct
          and has not expired.
        </p>
      )}

      {listing.state === "ready" && listing.assets.length === 0 && (
        <p className="text-sidebar-foreground/50 text-xs">
          {query
            ? `No assets named like "${query}".`
            : "This viewer key opens no assets."}
        </p>
      )}

      {listing.assets.length > 0 && (
        <ul className="grid grid-cols-2 gap-2">
          {listing.assets.map((asset) => (
            <li key={asset.uuid}>
              <AssetCard
                asset={asset}
                onPick={onPick}
                selected={asset.uuid === selectedAssetId}
              />
            </li>
          ))}
        </ul>
      )}

      {listing.nextCursor && (
        <button
          className="border-sidebar-border hover:bg-sidebar-accent/40 rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40"
          disabled={listing.loadingMore}
          onClick={loadMore}
          type="button"
        >
          {listing.loadingMore ? "Loading..." : "Load more"}
        </button>
      )}
    </section>
  );
}

function AssetCard({
  asset,
  selected,
  onPick,
}: {
  asset: MirisAsset;
  selected: boolean;
  onPick: (asset: MirisAsset) => void;
}) {
  // The URL that failed, not just that one did: a refresh signs a new URL, which gets a try.
  const [failedThumbnailUrl, setFailedThumbnailUrl] = useState<string | null>(
    null,
  );
  const thumbnailFailed = failedThumbnailUrl === asset.thumbnailUrl;
  const name = asset.name || asset.uuid;
  return (
    <button
      className={`border-sidebar-border hover:bg-sidebar-accent/40 flex w-full flex-col overflow-hidden rounded-lg border text-left ${
        selected ? "ring-sidebar-ring ring-2" : ""
      }`}
      onClick={() => onPick(asset)}
      title={name}
      type="button"
    >
      <div className="bg-sidebar-accent/30 aspect-square w-full">
        {asset.thumbnailUrl && !thumbnailFailed ? (
          <img
            alt=""
            className="h-full w-full object-cover"
            draggable={false}
            loading="lazy"
            onError={() => setFailedThumbnailUrl(asset.thumbnailUrl)}
            src={asset.thumbnailUrl}
          />
        ) : (
          <div className="text-sidebar-foreground/30 flex h-full w-full items-center justify-center text-[10px]">
            No preview
          </div>
        )}
      </div>
      <span className="truncate px-2 py-1.5 text-xs">{name}</span>
    </button>
  );
}
