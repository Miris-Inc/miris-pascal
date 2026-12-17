import type {
  AnyNode,
  AnyNodeId,
  FloorplanGeometry,
  FloorplanPoint,
  GeometryContext,
} from "@pascal-app/core";
import { nodeLevelFrame } from "@pascal-app/core/procedural-items";
import { streamFootprintSize } from "./footprint";
import type { MirisStreamNode } from "./schema";
import { mountedStreams } from "./store";

const FOOTPRINT_COLOR = "#6d5dfc";
const FOOTPRINT_FILL_OPACITY = 0.15;
const DEFAULT_SELECTED_STROKE = "#3b82f6";
const STROKE_WIDTH_METERS = 0.012;
const SELECTED_STROKE_WIDTH_METERS = 0.035;

/**
 * The stream's footprint in the level's plan, as Pascal's items draw theirs: its size where it
 * rests, placed through any table or shelf it stands on.
 */
export function buildStreamFloorplan(
  node: MirisStreamNode,
  ctx: GeometryContext,
): FloorplanGeometry | null {
  const nodes: Record<string, AnyNode> = {
    [node.id]: node as unknown as AnyNode,
  };
  let id = node.parentId;
  while (id && !(id in nodes)) {
    const parent = ctx.resolve(id as AnyNodeId);
    if (!parent) return null;
    nodes[id] = parent;
    if (parent.type === "level") break;
    id = parent.parentId;
  }
  const { position, axes } = nodeLevelFrame(node.id, nodes);
  const yaw = Math.atan2(axes[2][0], axes[2][2]);
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);

  const [width, , depth] = streamFootprintSize(mountedStreams.get(node.id));
  const corners: [number, number][] = [
    [-width / 2, -depth / 2],
    [width / 2, -depth / 2],
    [width / 2, depth / 2],
    [-width / 2, depth / 2],
  ];
  // The plan's y is the level's z; the rotation matches the one Pascal's item footprint uses.
  const points: FloorplanPoint[] = corners.map(([x, z]) => [
    position[0] + x * cos + z * sin,
    position[2] - x * sin + z * cos,
  ]);

  const selected = ctx.viewState?.selected || ctx.viewState?.highlighted;
  return {
    kind: "polygon",
    points,
    fill: FOOTPRINT_COLOR,
    fillOpacity: FOOTPRINT_FILL_OPACITY,
    stroke: selected
      ? (ctx.viewState?.palette?.selectedStroke ?? DEFAULT_SELECTED_STROKE)
      : FOOTPRINT_COLOR,
    strokeWidth: selected ? SELECTED_STROKE_WIDTH_METERS : STROKE_WIDTH_METERS,
  };
}
