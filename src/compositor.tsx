"use client";

import { Scene as CoreScene } from "@miris-inc/core";
import type { MirisBackend } from "@miris-inc/three";
import { useScene } from "@pascal-app/core";
import { OVERLAY_LAYER, SCENE_LAYER } from "@pascal-app/viewer";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { Camera, RenderTarget, Scene } from "three";
import { mirisInstance } from "./runtime";
import { MIRIS_STREAM_KIND } from "./schema";

type HostRenderer = Parameters<MirisBackend["compositeInto"]>[0];

/**
 * Mounted once per Pascal viewer: ticks Miris streaming each frame, names Pascal's camera as the
 * streaming view, and composites streams into Pascal's scene pass so its post-processing treats
 * them like any other geometry.
 */
export default function MirisCompositor() {
  const renderer = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  // The Miris runtime (and its wasm) starts with the project's first stream, not with the plugin.
  const hasStreams = useScene((state) =>
    Object.values(state.nodes).some(
      (node) => (node.type as string) === MIRIS_STREAM_KIND,
    ),
  );
  const [backend, setBackend] = useState<MirisBackend | null>(null);
  const cameraRef = useRef<Camera>(camera);
  cameraRef.current = camera;

  useEffect(() => {
    if (!hasStreams) return;
    let disposed = false;
    let ready: MirisBackend | null = null;
    mirisInstance()
      .then((miris) => miris.initializeBackend())
      .then((started) => {
        if (disposed) return;
        // Set before the first frame a stream draws in: the backend's fallback would otherwise
        // render the scene again inside Pascal's pass.
        started.setHostComposites(renderer as unknown as HostRenderer, true);
        ready = started;
        setBackend(started);
      })
      .catch((error: unknown) => {
        console.error("[miris] the renderer could not start", error);
      });

    const previousOnAfterRender = scene.onAfterRender;
    scene.onAfterRender = function (this: Scene, ...args) {
      previousOnAfterRender.apply(this, args);
      const [hostRenderer, renderedScene, renderedCamera, target] =
        args as unknown as [HostRenderer, Scene, Camera, RenderTarget | null];
      // Only Pascal's scene pass: its camera, its layers (the overlay and zone passes render the
      // same scene through the same camera with other layers), and its own target.
      if (!ready || renderedCamera !== cameraRef.current || !target) return;
      const { layers } = renderedCamera;
      if (!layers.isEnabled(SCENE_LAYER) || layers.isEnabled(OVERLAY_LAYER))
        return;
      ready.compositeInto(hostRenderer, renderedScene, renderedCamera, target);
    };

    return () => {
      disposed = true;
      scene.onAfterRender = previousOnAfterRender;
      setBackend(null);
      ready?.setHostComposites(renderer as unknown as HostRenderer, false);
      ready?.releaseRenderer(renderer as unknown as HostRenderer, scene);
    };
  }, [hasStreams, renderer, scene]);

  useEffect(() => {
    if (!backend) return;
    const hostRenderer = renderer as unknown as HostRenderer;
    backend.setStreamingCamera(hostRenderer, camera);
    return () => {
      if (backend.streamingCameraFor(hostRenderer) === camera) {
        backend.setStreamingCamera(hostRenderer, null);
      }
    };
  }, [backend, renderer, camera]);

  // At the default priority, between Pascal's camera controls (-1) and its post-processing render
  // (1), so streaming sees this frame's camera. A positive priority would also take over R3F's
  // render loop, which is Pascal's. The core scene exists once the first stream joins this scene. It asks for a frame while data
  // arrives, for a host that renders on demand.
  useFrame(() => {
    if (CoreScene.forKey(scene)?.update()) invalidate();
  });

  return null;
}
