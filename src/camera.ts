import { Stream as CoreStream } from "@miris-inc/core";
import type { MirisStream } from "@miris-inc/three";
import { emitter } from "@pascal-app/core";
import { Box3, Vector3 } from "three";

/**
 * Frames the editor camera on the asset's bounds through Pascal's own camera controls. Returns
 * false before the bounds are known.
 */
export function frameStream(stream: MirisStream): boolean {
  const bounds = CoreStream.forKey(stream)?.boundingBox;
  if (!bounds) return false;
  const box = new Box3(
    new Vector3(bounds.min.x, bounds.min.y, bounds.min.z),
    new Vector3(bounds.max.x, bounds.max.y, bounds.max.z),
  );
  if (box.isEmpty()) return false;
  emitter.emit("camera-controls:frame", {
    bounds: { min: box.min.toArray(), max: box.max.toArray() },
  });
  return true;
}
