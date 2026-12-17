"use client";

import { HaveMetadata, HaveNothing, MirisStream } from "@miris-inc/three";
import {
  type AnyNodeId,
  useLiveNodeOverrides,
  useLiveTransforms,
  useRegistry,
} from "@pascal-app/core";
import { useNodeEvents } from "@pascal-app/viewer";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Group } from "three";
import { UNLOADED_STREAM_SIZE_METERS } from "./footprint";
import type { MirisStreamNode } from "./schema";
import { mountedStreams, useMirisStore } from "./store";

/** The click target that stands in for a stream with no bounds yet. */
const ANCHOR_COLOR = "#6d5dfc";
const ANCHOR_OPACITY = 0.35;

type Vec3 = [number, number, number];

/**
 * One Pascal node per stream. The node's group is the stream's parent, so Pascal's transform
 * drives where Miris draws it. Until the asset's bounds load, an anchor box keeps the node
 * clickable.
 */
export default function MirisStreamRenderer({
  node,
}: {
  node: MirisStreamNode;
}) {
  const ref = useRef<Group>(null!);
  const handlers = useNodeEvents(node as never, node.type as never);
  useRegistry(node.id as AnyNodeId, node.type, ref);

  // The move tool and the rotate handle write live transforms while a drag is in flight.
  const liveTransform = useLiveTransforms((state) =>
    state.get(node.id as AnyNodeId),
  );
  const liveOverride = useLiveNodeOverrides((state) =>
    state.overrides.get(node.id),
  );
  const position =
    liveTransform?.position ??
    (liveOverride?.position as Vec3 | undefined) ??
    node.position;
  const baseRotation =
    (liveOverride?.rotation as Vec3 | undefined) ?? node.rotation;
  const rotation: Vec3 =
    liveTransform?.rotation !== undefined
      ? [baseRotation[0], liveTransform.rotation, baseRotation[2]]
      : baseRotation;

  const { assetId, viewerKey } = node;
  const stream = useMemo(
    () =>
      assetId
        ? new MirisStream({ uuid: assetId, viewerKey: viewerKey || undefined })
        : null,
    [assetId, viewerKey],
  );
  const [readyState, setReadyState] = useState(
    stream?.readyState ?? HaveNothing,
  );

  useEffect(() => {
    if (!stream) return;
    mountedStreams.set(node.id, stream);
    return () => {
      if (mountedStreams.get(node.id) === stream)
        mountedStreams.delete(node.id);
      useMirisStore.getState().setReadyState(node.id, null);
    };
  }, [stream, node.id]);

  // readyState has no change event, so it is read each frame and published when it moves.
  useFrame(() => {
    if (!stream || stream.readyState === readyState) return;
    setReadyState(stream.readyState);
    useMirisStore.getState().setReadyState(node.id, stream.readyState);
  });

  // Hiding the node hides the stream through its opacity, keeping what it has loaded resident
  // rather than parking it, so showing it again is immediate.
  const hidden = node.visible === false;
  useEffect(() => {
    if (!stream) return;
    stream.opacity = hidden ? 0 : 1;
    stream.fetchMode = hidden ? "prefetch" : null;
  }, [stream, hidden]);

  const hasBounds = readyState >= HaveMetadata;

  return (
    <group
      position={position}
      ref={ref}
      rotation={rotation}
      visible={!hidden}
      {...handlers}
    >
      {stream && <primitive object={stream} />}
      {!hasBounds && (
        <mesh>
          <boxGeometry
            args={[
              UNLOADED_STREAM_SIZE_METERS,
              UNLOADED_STREAM_SIZE_METERS,
              UNLOADED_STREAM_SIZE_METERS,
            ]}
          />
          <meshBasicMaterial
            color={ANCHOR_COLOR}
            opacity={ANCHOR_OPACITY}
            transparent
          />
        </mesh>
      )}
    </group>
  );
}
