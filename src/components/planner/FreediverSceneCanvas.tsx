"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  FreediverSceneController,
  type DiverClipName,
  type DiverScreenAnchor,
  type FreediverSceneStatus,
  type FreediverTelemetry,
} from "@/features/planner3d/FreediverSceneController";
import { STEP_TARGET_DEPTHS } from "@/features/planner3d/OceanEnvironment";

interface FreediverSceneCanvasProps {
  /** Active depth step: 0 (SurfaceFloat) -> 1 (DuckDive -> UnderwaterSwim) -> 2 (UnderwaterSwim) -> 3 (DeepDescent) */
  stepIndex: number;
  /** Navigation direction: 1 (dive deeper) or -1 (return upward) */
  direction: 1 | -1;
  /** Active after completing Step 4: diver approaches vertical rope, grabs it, pulls upright, and holds. */
  isFinalHold?: boolean;
  /** Called once the RopeHoldEntry transition finishes and settles into RopeHoldIdle. */
  onFinalHoldSettled?: () => void;
  /** Real-time telemetry updates synchronized to the Three.js scene loop (depth, clip, visibility). */
  onTelemetry?: (telemetry: FreediverTelemetry) => void;
  /** High-frequency screen-space projection + bounding silhouette of the freediver (direct DOM update). */
  onScreenAnchor?: (anchor: DiverScreenAnchor) => void;
  /** Current UI theme mode (true = dark/night, false = light/day). */
  isDark?: boolean;
  reducedMotion: boolean;
}

declare global {
  interface Window {
    __freediverController?: FreediverSceneController;
  }
}

export function FreediverSceneCanvas({
  stepIndex,
  direction,
  isFinalHold = false,
  onFinalHoldSettled,
  onTelemetry,
  onScreenAnchor,
  isDark = false,
  reducedMotion,
}: FreediverSceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<FreediverSceneController | null>(null);
  const initialPropsRef = useRef({
    stepIndex,
    isFinalHold,
    isDark,
    reducedMotion,
  });
  const onFinalHoldSettledRef = useRef(onFinalHoldSettled);
  const onTelemetryRef = useRef(onTelemetry);
  const onScreenAnchorRef = useRef(onScreenAnchor);
  useEffect(() => {
    onFinalHoldSettledRef.current = onFinalHoldSettled;
  }, [onFinalHoldSettled]);
  useEffect(() => {
    onTelemetryRef.current = onTelemetry;
  }, [onTelemetry]);
  useEffect(() => {
    onScreenAnchorRef.current = onScreenAnchor;
  }, [onScreenAnchor]);

  const [status, setStatus] = useState<FreediverSceneStatus>({
    ready: false,
    webglSupported: true,
    error: null,
    activeClip: null,
    loadedClips: [],
    boneCount: 0,
    triangleCount: 0,
  });

  // Mount WebGL controller once persistently (never reloads across step switches)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initialDark =
      initialPropsRef.current.isDark ||
      document.documentElement.classList.contains("dark");

    const controller = new FreediverSceneController({
      container,
      modelUrl: "/models/freediver.glb",
      dracoPath: "/draco/",
      initialStepIndex: initialPropsRef.current.stepIndex,
      initialFinalHold: initialPropsRef.current.isFinalHold,
      initialDarkMode: initialDark,
      reducedMotion: initialPropsRef.current.reducedMotion,
      onStatusChange: (next) => setStatus(next),
      onTelemetry: (next) => onTelemetryRef.current?.(next),
      onScreenAnchor: (anchor) => onScreenAnchorRef.current?.(anchor),
      onFinalHoldSettled: () => onFinalHoldSettledRef.current?.(),
    });

    controllerRef.current = controller;
    if (process.env.NODE_ENV !== "production") {
      window.__freediverController = controller;
    }

    return () => {
      if (window.__freediverController === controller) {
        delete window.__freediverController;
      }
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  // Update active animation clip when planner step changes
  useEffect(() => {
    controllerRef.current?.setStep(stepIndex, direction);
  }, [stepIndex, direction]);

  // Trigger or release the Step 4 final rope-hold interaction cleanly without remounting
  useEffect(() => {
    controllerRef.current?.setFinalHold(isFinalHold);
  }, [isFinalHold]);

  // If WebGL falls back while entering final hold or stepping without WebGL, keep summary & HUD synced
  useEffect(() => {
    if (!status.webglSupported || Boolean(status.error)) {
      const targetD = STEP_TARGET_DEPTHS[Math.max(0, Math.min(3, stepIndex))] ?? 0;
      const fallbackClip: DiverClipName = isFinalHold
        ? "RopeHoldIdle"
        : stepIndex === 0
          ? "SurfaceFloat"
          : stepIndex === 3
            ? "DeepDescent"
            : "UnderwaterSwim";
      onTelemetryRef.current?.({
        depthMeters: targetD,
        targetDepthMeters: targetD,
        visibilityMeters: stepIndex === 0 ? null : Math.round(24 - targetD * 0.6),
        activeClip: fallbackClip,
        nearbySpecies: null,
        stepIndex,
        direction,
        isFinalHold,
      });
      const fx = Math.round(window.innerWidth * 0.72);
      const fy = Math.round(window.innerHeight * 0.46);
      onScreenAnchorRef.current?.({
        x: fx,
        y: fy,
        minX: fx - 90,
        maxX: fx + 90,
        minY: fy - 110,
        maxY: fy + 110,
        visible: true,
      });
      if (isFinalHold) {
        onFinalHoldSettledRef.current?.();
      }
    }
  }, [isFinalHold, stepIndex, direction, status.webglSupported, status.error]);

  // Sync reduced motion changes
  useEffect(() => {
    controllerRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  // Sync light (day) / dark (night) theme immediately & smoothly
  useEffect(() => {
    controllerRef.current?.setDarkMode(isDark);
  }, [isDark]);

  const showFallback = !status.webglSupported || Boolean(status.error);

  return (
    <div
      aria-hidden="true"
      data-scene-ready={status.ready ? "true" : "false"}
      data-active-clip={status.activeClip ?? ""}
      data-loaded-clips={status.loadedClips.join(",")}
      data-bones={status.boneCount}
      data-triangles={status.triangleCount}
      data-final-hold={isFinalHold ? "true" : "false"}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0d2433] select-none"
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Graceful fallback surface if WebGL is unavailable or context is lost */}
      {showFallback && (
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#173042] via-[#112331] to-[#0b1822]"
          data-webgl-fallback="true"
        />
      )}
    </div>
  );
}

export type { DiverClipName, DiverScreenAnchor, FreediverTelemetry };
