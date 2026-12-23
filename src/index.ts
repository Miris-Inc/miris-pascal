import type { AnyNodeDefinition, Plugin } from "@pascal-app/core";
import type { EditorHostPanel } from "@pascal-app/editor";
import type { ViewerPresentationContribution } from "@pascal-app/viewer";
import { mirisStreamDefinition } from "./definition";
import { MIRIS_ICON } from "./icon";

const PLUGIN_ID = "miris:streams";

/**
 * The Miris plugin for the Pascal editor. Imported eagerly, on the server too, so it holds no
 * three.js or Miris runtime code.
 */
export const mirisPlugin: Plugin = {
  id: PLUGIN_ID,
  apiVersion: 1,
  nodes: [mirisStreamDefinition as unknown as AnyNodeDefinition],
};

export const mirisHostPanel: EditorHostPanel = {
  id: `${PLUGIN_ID}:panel`,
  pluginId: PLUGIN_ID,
  label: "Miris",
  icon: MIRIS_ICON,
  component: () => import("./panel"),
  summary: "Stream Miris 3D assets into the scene.",
  description:
    "Streams Miris 3D assets into the scene, placed and selected like any other object and depth-tested against it. A viewer key and an asset ID are all a stream needs.",
  creator: { name: "Miris", url: "https://miris.com" },
  pluginUrl: "https://github.com/Miris-Inc/miris-pascal",
  category: "Media",
  access: [
    {
      kind: "data",
      label: "Miris",
      detail:
        "Streams the assets you place from Miris, opened with the viewer key you give it. Viewer keys are saved with the project.",
    },
    {
      kind: "sharing",
      label: "Usage data",
      detail:
        "Sends anonymous usage data to Miris only if you choose Share in the Miris panel. You can turn it off there at any time.",
    },
  ],
  defaultInstalled: false,
};

/** Ticks streaming and composites streams into Pascal's scene pass, once per viewer. */
export const mirisPresentation: ViewerPresentationContribution = {
  id: `${PLUGIN_ID}:presentation`,
  pluginId: PLUGIN_ID,
  component: () => import("./compositor"),
};

export { MIRIS_PASCAL_PLUGIN_VERSION } from "./version";
