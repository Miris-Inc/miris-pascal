import type { MirisStream, ReadyState } from "@miris-inc/three";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * The plugin's UI state, kept out of the scene graph as Pascal's plugin contract asks: the asset
 * the next placed stream opens, and each stream's ready state. The viewer key, the usage data
 * answer and the install ID are saved, per browser.
 */
type MirisStore = {
  assetId: string;
  assetName: string;
  viewerKey: string;
  readyStates: Record<string, ReadyState>;
  /** Null until the person answers the usage data prompt. */
  shareUsage: boolean | null;
  /** Random, so usage reports from one browser count together. Empty until the first report. */
  installId: string;
  setAsset: (assetId: string, assetName?: string) => void;
  setViewerKey: (viewerKey: string) => void;
  setReadyState: (nodeId: string, readyState: ReadyState | null) => void;
  setShareUsage: (shareUsage: boolean) => void;
  setInstallId: (installId: string) => void;
};

export const useMirisStore = create<MirisStore>()(
  persist(
    (set) => ({
      assetId: "",
      assetName: "",
      viewerKey: "",
      readyStates: {},
      shareUsage: null,
      installId: "",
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
      setShareUsage: (shareUsage) => set({ shareUsage }),
      setInstallId: (installId) => set({ installId }),
    }),
    {
      name: "miris-pascal",
      partialize: ({ viewerKey, shareUsage, installId }) => ({
        viewerKey,
        shareUsage,
        installId,
      }),
    },
  ),
);

/**
 * The live stream object behind each mounted node, for framing and the placement footprint.
 * Not reactive: an entry lives exactly as long as the node's renderer is mounted.
 */
export const mountedStreams = new Map<string, MirisStream>();
