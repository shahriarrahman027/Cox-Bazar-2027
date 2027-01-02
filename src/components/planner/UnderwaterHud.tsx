"use client";

import React, { useSyncExternalStore } from "react";
import type { Locale } from "@/types/trip";
import type {
  DiverClipName,
  FreediverTelemetry,
} from "@/features/planner3d/FreediverSceneController";
import { STEP_TARGET_DEPTHS } from "@/features/planner3d/OceanEnvironment";
import { cn, toLocaleDigits } from "@/lib/utils";

export interface UnderwaterHudCopy {
  depthLabel: string;
  depthUnit: string;
  visibilityLabel: string;
  visibilityClear: string;
  visibilityRange: string;
  stages: {
    surface: string;
    shallow: string;
    open: string;
    deep: string;
    complete: string;
  };
  statuses: {
    preparing: string;
    enteringWater: string;
    exploring: string;
    descending: string;
    holdingRope: string;
    ascending: string;
    returningSurface: string;
  };
}

export interface TelemetryStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => FreediverTelemetry;
  getServerSnapshot: () => FreediverTelemetry;
  update: (next: FreediverTelemetry) => void;
}

export const INITIAL_HUD_TELEMETRY: FreediverTelemetry = {
  depthMeters: 0,
  targetDepthMeters: 0,
  visibilityMeters: null,
  activeClip: "SurfaceFloat",
  stepIndex: 0,
  direction: 1,
  isFinalHold: false,
};

export function createTelemetryStore(): TelemetryStore {
  let snapshot: FreediverTelemetry = INITIAL_HUD_TELEMETRY;
  const listeners = new Set<() => void>();
  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => INITIAL_HUD_TELEMETRY,
    update: (next) => {
      snapshot = next;
      listeners.forEach((listener) => listener());
    },
  };
}

type StageKey = keyof UnderwaterHudCopy["stages"];
type StatusKey = keyof UnderwaterHudCopy["statuses"];

const STAGE_ORDER: readonly StageKey[] = [
  "surface",
  "shallow",
  "open",
  "deep",
  "complete",
];

const MAX_DIVE_DEPTH = STEP_TARGET_DEPTHS[3]; // 15.5m

function resolveJourneyStatusKey(
  activeClip: DiverClipName | null,
  depthMeters: number,
  targetDepthMeters: number,
  direction: 1 | -1,
  isFinalHold: boolean,
  isSettlingRopeHold: boolean
): StatusKey {
  if (isFinalHold || isSettlingRopeHold || activeClip === "RopeHoldEntry" || activeClip === "RopeHoldIdle") {
    return "holdingRope";
  }
  if (activeClip === "SurfaceReturn") {
    return "returningSurface";
  }
  if (activeClip === "DuckDive") {
    return "enteringWater";
  }
  if (activeClip === "AscentTurn" || activeClip === "UnderwaterAscent") {
    return "ascending";
  }
  if (activeClip === "DeepDescent" || (direction === 1 && targetDepthMeters - depthMeters > 0.35)) {
    return Math.abs(targetDepthMeters - depthMeters) > 0.35 ? "descending" : "exploring";
  }
  if (activeClip === "UnderwaterSwim") {
    return "exploring";
  }
  if (depthMeters < 0.25) {
    return "preparing";
  }
  return direction === -1 ? "ascending" : "exploring";
}

function resolveStageIndex(
  depthMeters: number,
  stepIndex: number,
  isFinalHold: boolean,
  showReview: boolean
): number {
  if (showReview || (isFinalHold && depthMeters >= MAX_DIVE_DEPTH - 0.6)) {
    return 4; // Journey Complete
  }
  if (depthMeters >= 11.8 || (stepIndex === 3 && depthMeters >= 10.5)) {
    return 3; // Deep Water
  }
  if (depthMeters >= 6.4 || (stepIndex === 2 && depthMeters >= 5.5)) {
    return 2; // Open Water
  }
  if (depthMeters >= 1.2 || stepIndex === 1) {
    return 1; // Shallow Water
  }
  return 0; // Surface
}

function getDepthAccentGradient(depthMeters: number, isComplete: boolean): string {
  if (isComplete) {
    return "from-[#0E7490] via-[#0D9488] to-[#14B8A6] dark:from-[#38BDF8] dark:via-[#2DD4BF] dark:to-[#5EEAD4]";
  }
  if (depthMeters < 3.0) {
    return "from-[#0891B2] to-[#06B6D4] dark:from-[#38BDF8] dark:to-[#67E8F9]";
  }
  if (depthMeters < 8.5) {
    return "from-[#0891B2] to-[#0284C7] dark:from-[#38BDF8] dark:to-[#0EA5E9]";
  }
  return "from-[#0284C7] to-[#1D4ED8] dark:from-[#38BDF8] dark:to-[#60A5FA]";
}

function formatDepthDisplay(depthMeters: number, unit: string, locale: Locale): string {
  const clamped = Math.max(0, Math.min(MAX_DIVE_DEPTH, depthMeters));
  const fixed = clamped.toFixed(1);
  const localized = toLocaleDigits(fixed, locale);
  if (clamped < 0.05) {
    return `${localized} ${unit}`;
  }
  return `-${localized} ${unit}`;
}

interface UnderwaterHudProps {
  store: TelemetryStore;
  stepIndex: number;
  direction: 1 | -1;
  isFinalHold: boolean;
  isSettlingRopeHold: boolean;
  showReview: boolean;
  locale: Locale;
  copy: UnderwaterHudCopy;
  reducedMotion: boolean;
}

export function UnderwaterHud({
  store,
  stepIndex,
  direction,
  isFinalHold,
  isSettlingRopeHold,
  showReview,
  locale,
  copy,
  reducedMotion,
}: UnderwaterHudProps) {
  const telemetry = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot
  );

  // Use live Three.js controller depth/visibility when active; sync cleanly with props if scene falls back
  const liveDepth = telemetry.depthMeters;
  const effectiveClip = telemetry.activeClip;
  const effectiveHold = isFinalHold || telemetry.isFinalHold;
  const effectiveDirection = telemetry.direction ?? direction;

  const statusKey = resolveJourneyStatusKey(
    effectiveClip,
    liveDepth,
    telemetry.targetDepthMeters,
    effectiveDirection,
    effectiveHold,
    isSettlingRopeHold
  );

  const stageIndex = resolveStageIndex(
    liveDepth,
    telemetry.stepIndex ?? stepIndex,
    effectiveHold,
    showReview
  );
  const stageKey = STAGE_ORDER[stageIndex];
  const isComplete = stageIndex === 4;

  const depthFraction = Math.max(0, Math.min(1, liveDepth / MAX_DIVE_DEPTH));
  const depthPct = depthFraction * 100;

  // 5-stage progress bar maps 0..15.5m across segments 0..3 (80%), reaching 100% upon Journey Complete
  const journeyPct = isComplete
    ? 100
    : Math.max(6, Math.min(82, depthFraction * 80));

  const depthDisplay = formatDepthDisplay(liveDepth, copy.depthUnit, locale);
  const visibilityDisplay =
    telemetry.visibilityMeters === null
      ? copy.visibilityClear
      : copy.visibilityRange.replace(
          "{meters}",
          toLocaleDigits(telemetry.visibilityMeters, locale)
        );

  const isActiveTransition =
    statusKey === "enteringWater" ||
    statusKey === "descending" ||
    statusKey === "ascending" ||
    statusKey === "returningSurface";

  const accentGradient = getDepthAccentGradient(liveDepth, isComplete);

  return (
    <>
      {/* Desktop & Tablet Compact Dive-Instrument HUD (negative space right of form, clear of diver) */}
      <aside
        aria-label={copy.depthLabel}
        className={cn(
          "pointer-events-none fixed bottom-5 z-20 hidden w-[15.25rem] select-none rounded-2xl border p-3 backdrop-blur-md md:flex lg:w-[16rem]",
          "md:left-[24.25rem] lg:left-[26.1rem] xl:left-[27.25rem]",
          "border-[#0B3C5D]/16 bg-white/70 text-[#082B42] shadow-[0_10px_28px_rgba(7,35,56,0.12)]",
          "dark:border-white/14 dark:bg-[#041826]/62 dark:text-[#EDF7FA] dark:shadow-[0_12px_32px_rgba(1,8,16,0.36)]",
          !reducedMotion && "transition-colors duration-300"
        )}
      >
        <div className="flex w-full items-stretch gap-2.5">
          {/* Left Vertical Depth Scale */}
          <div className="flex w-7 shrink-0 items-stretch gap-1 py-0.5" aria-hidden="true">
            <div className="flex flex-col justify-between text-right font-mono-tabular text-[9px] leading-none text-[#1C4D6B]/65 dark:text-[#B8DFE8]/55">
              <span>{toLocaleDigits(0, locale)}</span>
              <span>{toLocaleDigits(5, locale)}</span>
              <span>{toLocaleDigits(10, locale)}</span>
              <span>{toLocaleDigits(15, locale)}</span>
            </div>

            <div className="relative my-0.5 w-1.5 rounded-full bg-[#0B3C5D]/14 dark:bg-white/14">
              <div
                style={{ height: `${depthPct}%` }}
                className={cn(
                  "w-full rounded-full bg-gradient-to-b",
                  accentGradient,
                  !reducedMotion && "transition-[height] duration-150 ease-out"
                )}
              />
              <span
                style={{ top: `calc(${depthPct}% - 4px)` }}
                className={cn(
                  "absolute -left-[2.5px] h-2.5 w-2.5 rounded-full border border-white/90 bg-[#0E7490] shadow-xs dark:border-[#041826] dark:bg-[#7DD3FC]",
                  isComplete && "bg-[#0D9488] dark:bg-[#5EEAD4]",
                  !reducedMotion && "transition-[top] duration-150 ease-out"
                )}
              />
            </div>
          </div>

          {/* Main Instrument Readouts */}
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
            {/* Contextual Journey Status */}
            <div className="flex items-center justify-between gap-1.5">
              <span className="inline-flex min-w-0 items-center gap-1.5 text-[10px] font-semibold tracking-tight text-[#0E5A75] dark:text-[#B8DFE8]">
                <span
                  className={cn(
                    "h-1.5 w-1.5 shrink-0 rounded-full",
                    isComplete
                      ? "bg-[#0D9488] dark:bg-[#5EEAD4]"
                      : isActiveTransition
                        ? "bg-[#0284C7] dark:bg-[#7DD3FC]"
                        : "bg-[#0891B2] dark:bg-[#67E8F9]",
                    isActiveTransition && !reducedMotion && "animate-pulse"
                  )}
                />
                <span className="truncate">{copy.statuses[statusKey]}</span>
              </span>
            </div>

            {/* Live Current Depth + Simulated Visibility */}
            <div className="flex items-end justify-between gap-2 border-y border-[#0B3C5D]/10 py-1.5 dark:border-white/10">
              <div className="min-w-0">
                <span className="block text-[9px] font-semibold uppercase tracking-wider text-[#1C4D6B]/68 dark:text-[#B8DFE8]/65">
                  {copy.depthLabel}
                </span>
                <span
                  data-hud-depth={liveDepth.toFixed(1)}
                  className="font-mono-tabular block text-xl font-bold leading-tight tracking-tight text-[#082B42] dark:text-white"
                >
                  {depthDisplay}
                </span>
              </div>

              <div className="shrink-0 text-right">
                <span className="block text-[9px] font-medium text-[#1C4D6B]/65 dark:text-[#B8DFE8]/60">
                  {copy.visibilityLabel}
                </span>
                <span className="font-mono-tabular block text-[11px] font-semibold text-[#0E7490] dark:text-[#7DD3FC]">
                  {visibilityDisplay}
                </span>
              </div>
            </div>

            {/* 5-Stage Depth Journey Progress */}
            <div>
              <div className="mb-1 flex items-center justify-between gap-1.5 text-[10px]">
                <span className="truncate font-semibold text-[#082B42]/90 dark:text-[#EDF7FA]/90">
                  {copy.stages[stageKey]}
                </span>
                <span className="font-mono-tabular shrink-0 text-[9px] font-medium text-[#1C4D6B]/70 dark:text-[#B8DFE8]/65">
                  {toLocaleDigits(stageIndex + 1, locale)}/{toLocaleDigits(5, locale)}
                </span>
              </div>

              <div className="relative flex items-center justify-between">
                <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-[#0B3C5D]/14 dark:bg-white/14" />
                <div
                  style={{ width: `${journeyPct}%` }}
                  className={cn(
                    "absolute left-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-gradient-to-r",
                    accentGradient,
                    !reducedMotion && "transition-[width] duration-200 ease-out"
                  )}
                />
                {STAGE_ORDER.map((sKey, idx) => {
                  const passed = idx < stageIndex;
                  const active = idx === stageIndex;
                  return (
                    <span
                      key={sKey}
                      title={copy.stages[sKey]}
                      className={cn(
                        "relative z-10 h-2 w-2 rounded-full border",
                        !reducedMotion && "transition-all duration-200",
                        active
                          ? "scale-115 border-white bg-[#0E7490] shadow-xs dark:border-[#041826] dark:bg-[#7DD3FC]"
                          : passed
                            ? "border-[#0E7490] bg-[#0E7490] dark:border-[#7DD3FC] dark:bg-[#7DD3FC]"
                            : "border-[#0B3C5D]/25 bg-white/80 dark:border-white/25 dark:bg-[#082234]"
                      )}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Bottom Strip (simplified readout without touching form or diver) */}
      <aside
        aria-label={copy.depthLabel}
        className={cn(
          "pointer-events-none fixed inset-x-3 bottom-2.5 z-20 mx-auto flex max-w-[23.5rem] select-none items-center justify-between gap-2.5 rounded-xl border px-3 py-1.5 backdrop-blur-md md:hidden",
          "border-[#0B3C5D]/16 bg-white/75 text-[#082B42] shadow-[0_8px_22px_rgba(7,35,56,0.14)]",
          "dark:border-white/14 dark:bg-[#041826]/68 dark:text-[#EDF7FA] dark:shadow-[0_8px_24px_rgba(1,8,16,0.36)]",
          !reducedMotion && "transition-colors duration-300"
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={cn(
              "h-1.5 w-1.5 shrink-0 rounded-full",
              isComplete
                ? "bg-[#0D9488] dark:bg-[#5EEAD4]"
                : isActiveTransition
                  ? "bg-[#0284C7] dark:bg-[#7DD3FC]"
                  : "bg-[#0891B2] dark:bg-[#67E8F9]",
              isActiveTransition && !reducedMotion && "animate-pulse"
            )}
          />
          <span
            data-hud-depth-mobile={liveDepth.toFixed(1)}
            className="font-mono-tabular shrink-0 text-xs font-bold"
          >
            {depthDisplay}
          </span>
          <span className="truncate text-[11px] font-medium text-[#1C4D6B]/85 dark:text-[#D4E6F1]">
            {copy.statuses[statusKey]}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1" aria-label={copy.stages[stageKey]}>
          {STAGE_ORDER.map((sKey, idx) => {
            const passed = idx < stageIndex;
            const active = idx === stageIndex;
            return (
              <span
                key={sKey}
                className={cn(
                  "h-1.5 rounded-full",
                  active
                    ? "w-3.5 bg-[#0E7490] dark:bg-[#7DD3FC]"
                    : passed
                      ? "w-1.5 bg-[#0E7490]/75 dark:bg-[#7DD3FC]/75"
                      : "w-1.5 bg-[#0B3C5D]/20 dark:bg-white/20",
                  !reducedMotion && "transition-all duration-200"
                )}
              />
            );
          })}
        </div>
      </aside>
    </>
  );
}
