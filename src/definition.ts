import type { NodeDefinition, ParametricDescriptor } from "@pascal-app/core";
import { buildStreamFloorplan } from "./floorplan";
import { streamFootprintSize } from "./footprint";
import { MIRIS_ICON } from "./icon";
import { MIRIS_STREAM_KIND, MirisStreamNode } from "./schema";
import { mountedStreams } from "./store";

const QUARTER_TURNS = 4;

const parametrics: ParametricDescriptor<MirisStreamNode> = {
  groups: [
    {
      label: "Placement",
      // Rotation is Pascal's rotate handle; its vec3 field reads in lengths, not angles.
      fields: [{ key: "position", kind: "vec3" }],
    },
  ],
  trailingSection: () => import("./inspector"),
  // Loaded on click: this module is imported eagerly.
  actions: [
    {
      label: "Frame stream",
      enabledIf: (node) => mountedStreams.has(node.id),
      onClick: (node) => {
        const stream = mountedStreams.get(node.id);
        if (!stream) return;
        void import("./camera").then(({ frameStream }) => frameStream(stream));
        void import("./telemetry").then(({ trackClick }) =>
          trackClick("frame-stream", "inspector", node.viewerKey),
        );
      },
    },
  ],
};

/**
 * The `miris:stream` node kind: a custom renderer, since a stream is a live object rather than
 * geometry Pascal builds. Placement goes through the panel and Pascal's Move tool.
 */
export const mirisStreamDefinition: NodeDefinition<typeof MirisStreamNode> = {
  kind: MIRIS_STREAM_KIND,
  schemaVersion: 1,
  schema: MirisStreamNode,
  category: "furnish",
  snapProfile: "item",
  bake: "strip",

  defaults: () => ({
    object: "node",
    parentId: null,
    visible: true,
    metadata: {},
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    assetId: "",
    viewerKey: "",
  }),

  capabilities: {
    movable: { axes: ["x", "y", "z"], gridSnap: true },
    rotatable: {
      axes: ["y"],
      snapAngles: Array.from(
        { length: QUARTER_TURNS },
        (_, i) => (i * Math.PI * 2) / QUARTER_TURNS,
      ),
    },
    selectable: { hitVolume: "bbox" },
    duplicable: true,
    deletable: true,
    groupable: true,
    // Opts streams into Pascal's own resting rules: lifted onto slabs, and moved onto and off
    // the tops of tables and shelves. Streams never block other placements.
    floorPlaced: {
      footprint: (node) => {
        const stream = node as unknown as MirisStreamNode;
        return {
          dimensions: streamFootprintSize(mountedStreams.get(stream.id)),
          rotation: stream.rotation,
        };
      },
    },
  },

  parametrics,
  renderer: { kind: "parametric", module: () => import("./renderer") },
  floorplan: buildStreamFloorplan,

  presentation: {
    label: "Miris stream",
    description: "A streamed Miris 3D asset, depth-tested against the scene.",
    icon: MIRIS_ICON,
    paletteSection: "furnish",
    hidden: true,
  },

  mcp: {
    description:
      "A streamed Miris 3D asset. Set assetId to the Miris asset ID and viewerKey to a viewer key that opens it; position and rotation place it in the level.",
  },
};
