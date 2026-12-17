import type { Object3D } from "three";

/** The size a stream stands in at before its bounds load: the renderer's anchor box. */
export const UNLOADED_STREAM_SIZE_METERS = 0.5;

/** The invisible box `@miris-inc/three` sizes to the asset's bounds, in the stream's own frame. */
const BOUNDS_SENTINEL_NAME = "__bounds_sentinel__";

/**
 * The size, in the node's frame, that Pascal fits a stream by when it rests on a floor, table or
 * shelf: the asset's bounds once Miris knows them, the anchor box until then.
 */
export function streamFootprintSize(
  stream: Object3D | undefined,
): [number, number, number] {
  const sentinel = stream?.getObjectByName(BOUNDS_SENTINEL_NAME);
  if (!sentinel) {
    return [
      UNLOADED_STREAM_SIZE_METERS,
      UNLOADED_STREAM_SIZE_METERS,
      UNLOADED_STREAM_SIZE_METERS,
    ];
  }
  return [sentinel.scale.x, sentinel.scale.y, sentinel.scale.z];
}
