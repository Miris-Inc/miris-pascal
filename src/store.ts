import type { MirisStream, ReadyState } from "@miris-inc/three";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * The plugin's UI state, kept out of the scene graph as Pascal's plugin contract asks: the asset
 * the next placed stream opens, and each stream's ready state. Only the viewer key is saved, per
 * browser.
 */
type MirisStore = {
  assetId: string;
  assetName: string;
  viewerKey: string;
  readyStates: Record<string, ReadyState>;
  setAsset: (assetId: string, assetName?: string) => void;
  setViewerKey: (viewerKey: string) => void;
  setReadyState: (nodeId: string, readyState: ReadyState | null) => void;
};

export const useMirisStore = create<MirisStore>()(
  persist(
    (set) => ({
      assetId: "",
      assetName: "",
      viewerKey: "",
      readyStates: {},
      setAsset: (assetId, assetName = "") =>
        set({ assetId: assetId.trim(), assetName }),
      setViewerKey: (viewerKey) => set({ viewerKey: viewerKey.trim() }),
      setReadyState: (nodeId, readyState) =>
        set(({ readyStates }) => {
          const next = { ...readyStates };
          if (readyState === null) delete next[nodeId];
          else next[nodeId] = readyState;
          return { readyStates: next };
        }),
    }),
    {
      name: "miris-pascal",
      partialize: ({ viewerKey }) => ({ viewerKey }),
    },
  ),
);

/**
 * The live stream object behind each mounted node, for framing and the placement footprint.
 * Not reactive: an entry lives exactly as long as the node's renderer is mounted.
 */
export const mountedStreams = new Map<string, MirisStream>();
