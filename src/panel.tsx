"use client";

import { ActionButton, ActionGroup, useMovingNode } from "@pascal-app/editor";
import { AssetBrowser } from "./asset-browser";
import type { MirisAsset } from "./assets";
import { pickUpNewStream } from "./placement";
import { MIRIS_STREAM_KIND } from "./schema";
import { useMirisStore } from "./store";
import { MIRIS_PASCAL_PLUGIN_VERSION } from "./version";

const inputClass =
  "min-w-0 rounded-lg border border-sidebar-border bg-sidebar px-3 py-2 text-sm outline-none placeholder:text-sidebar-foreground/40 focus:ring-1";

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
  const pickAsset = (asset: MirisAsset) => {
    setAsset(asset.uuid, asset.name);
    placeStream();
  };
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
          onClick={placeStream}
        />
      </ActionGroup>
    </div>
  );
}
