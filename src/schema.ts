import { BaseNode, nodeType, objectId } from "@pascal-app/core";
import { z } from "zod";

/** The node kind, namespaced by the plugin as Pascal requires. */
export const MIRIS_STREAM_KIND = "miris:stream";

/**
 * One streamed Miris asset placed in the scene. The viewer key is saved with the node, since a
 * viewer key and an asset ID are all a render needs; viewer keys are public by design.
 */
export const MirisStreamNode = BaseNode.extend({
  id: objectId("miris"),
  type: nodeType(MIRIS_STREAM_KIND),
  position: z.tuple([z.number(), z.number(), z.number()]).default([0, 0, 0]),
  rotation: z.tuple([z.number(), z.number(), z.number()]).default([0, 0, 0]),
  assetId: z.string().default(""),
  viewerKey: z.string().default(""),
});

export type MirisStreamNode = z.infer<typeof MirisStreamNode>;
