"use client";

import React, { useEffect, useRef, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, Compass, Sparkles, Waves } from "lucide-react";
import type { Locale } from "@/types/trip";
import type {
  DiverScreenAnchor,
  FreediverTelemetry,
} from "@/features/planner3d/FreediverSceneController";
import type { NearbySpeciesKey } from "@/features/planner3d/MarineLifeSystem";
import { STEP_TARGET_DEPTHS } from "@/features/planner3d/OceanEnvironment";
import { cn, toLocaleDigits } from "@/lib/utils";

type DepthZoneKey = "surface" | "shallow" | "open" | "deep" | "ropeHold";
type HudSide = "right" | "left";

interface SpeciesCopy {
  name: string;
  fact: string;
}

export interface UnderwaterHudCopy {
  depthLabel: string;
  depthUnit: string;
  marineLifeBadge: string;
  discoveryLabel: string;
  discoveredLabel: string;
  speciesTotal: string;
  species: Record<NearbySpeciesKey, SpeciesCopy>;
  depthFacts: Record<DepthZoneKey, string[]>;
}

const SPECIES_THUMBNAILS: Record<NearbySpeciesKey, string> = {
  seaTurtle: "/images/species/seaTurtle.jpg",
  sardines: "/images/species/sardines.jpg",
  coastalFish: "/images/species/coastalFish.jpg",
  mackerel: "/images/species/mackerel.jpg",
  jellyfish: "/images/species/jellyfish.jpg",
  dolphins: "/images/species/dolphins.jpg",
  mantaRay: "/images/species/mantaRay.jpg",
  barracuda: "/images/species/barracuda.jpg",
  stingray: "/images/species/stingray.jpg",
  seabedLife: "/images/species/seabedLife.jpg",
};

export interface FreediverHudSnapshot extends FreediverTelemetry {
  discoveredSpecies: readonly NearbySpeciesKey[];
  depthFactZone: DepthZoneKey;
  depthFactIdx: number;
}

export interface TelemetryStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => FreediverHudSnapshot;
  getServerSnapshot: () => FreediverHudSnapshot;
  update: (next: FreediverTelemetry) => void;
  resetDiscoveries: () => void;
  subscribeAnchor: (listener: (anchor: DiverScreenAnchor) => void) => () => void;
  getAnchorSnapshot: () => DiverScreenAnchor;
  updateAnchor: (anchor: DiverScreenAnchor) => void;
}

export const INITIAL_HUD_TELEMETRY: FreediverHudSnapshot = {
  depthMeters: 0,
  targetDepthMeters: 0,
  visibilityMeters: null,
  activeClip: "SurfaceFloat",
  nearbySpecies: null,
  stepIndex: 0,
  direction: 1,
  isFinalHold: false,
  discoveredSpecies: [],
  depthFactZone: "surface",
  depthFactIdx: 0,
};

const INITIAL_ANCHOR_POINT: DiverScreenAnchor = {
  x: 0,
  y: 0,
  minX: 0,
  maxX: 0,
  minY: 0,
  maxY: 0,
  visible: false,
};

const ZONE_FACT_COUNT = 3;

export function createTelemetryStore(): TelemetryStore {
  let snapshot: FreediverHudSnapshot = INITIAL_HUD_TELEMETRY;
  let anchorSnapshot: DiverScreenAnchor = INITIAL_ANCHOR_POINT;
  const discovered: NearbySpeciesKey[] = [];
  const recentZoneIdx: Record<DepthZoneKey, number> = {
    surface: 0,
    shallow: -1,
    open: -1,
    deep: -1,
    ropeHold: -1,
  };
  const listeners = new Set<() => void>();
  const anchorListeners = new Set<(anchor: DiverScreenAnchor) => void>();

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
      if (next.nearbySpecies && !discovered.includes(next.nearbySpecies)) {
        discovered.push(next.nearbySpecies);
      }

      const nextZone = resolveDepthZone(next.depthMeters, next.isFinalHold);
      let nextIdx = snapshot.depthFactIdx;
      if (nextZone !== snapshot.depthFactZone) {
        nextIdx = (recentZoneIdx[nextZone] + 1) % ZONE_FACT_COUNT;
        recentZoneIdx[nextZone] = nextIdx;
      }

      snapshot = {
        ...next,
        discoveredSpecies: discovered.slice(),
        depthFactZone: nextZone,
        depthFactIdx: nextIdx,
      };
      listeners.forEach((listener) => listener());
    },
    resetDiscoveries: () => {
      discovered.length = 0;
      snapshot = {
        ...snapshot,
        discoveredSpecies: [],
      };
      listeners.forEach((listener) => listener());
    },
    subscribeAnchor: (listener) => {
      anchorListeners.add(listener);
      return () => {
        anchorListeners.delete(listener);
      };
    },
    getAnchorSnapshot: () => anchorSnapshot,
    updateAnchor: (anchor) => {
      anchorSnapshot = anchor;
      anchorListeners.forEach((listener) => listener(anchorSnapshot));
    },
  };
}

const MAX_DIVE_DEPTH = STEP_TARGET_DEPTHS[3]; // 15.5m
const SWIM_DURATION_MS = 1050;
const DEPTH_SCALE_TICKS = [0, 0.25, 0.5, 0.75, 1] as const;

function resolveHudSide(stepIndex: number, isFinalHold: boolean): HudSide {
  // Meaningful alternation:
  // Step 1 Surface -> RIGHT | Step 2 Shallow -> LEFT | Step 3 Open -> RIGHT | Step 4 Deep -> LEFT | Rope Hold -> RIGHT
  if (isFinalHold) return "right";
  return stepIndex % 2 === 0 ? "right" : "left";
}

function resolveDepthZone(depthMeters: number, isFinalHold: boolean): DepthZoneKey {
  if (isFinalHold) return "ropeHold";
  if (depthMeters < 1.25) return "surface";
  if (depthMeters < 6.4) return "shallow";
  if (depthMeters < 11.4) return "open";
  return "deep";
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

function computeTargetPosition(
  side: HudSide,
  anchor: DiverScreenAnchor,
  hudW: number,
  hudH: number,
  vw: number,
  vh: number,
  depthMeters: number,
  isFinalHold: boolean
): { x: number; y: number } {
  const margin = vw >= 768 ? 22 : 12;

  if (vw >= 768) {
    // Keep strictly clear of narrow left form card + top-right Date/Time/Weather
    const formClearRight = vw >= 1280 ? 444 : vw >= 1024 ? 424 : 394;
    const minLeft = Math.min(formClearRight, Math.max(margin, vw - hudW - margin));
    const maxLeft = Math.max(minLeft, vw - hudW - margin);
    const minTop = 170;
    const maxTop = Math.max(minTop, vh - hudH - 26);

    if (side === "right") {
      const roomPastFullBody = vw - margin - (anchor.maxX + 18) >= hudW;
      let targetLeft: number;
      let targetTop: number;

      if (roomPastFullBody) {
        targetLeft = anchor.maxX + 18;
        targetTop = anchor.y - hudH * 0.56;
      } else if (depthMeters < 1.2) {
        // Horizontal SurfaceFloat: above-right of torso/hips without blocking head or fins
        targetLeft = Math.max(anchor.x + 16, Math.min(anchor.x + 128, vw - 270 - hudW));
        targetTop = Math.min(anchor.minY - hudH - 12, anchor.y - hudH - 96);
        targetTop =
          targetLeft + hudW > vw - 252
            ? Math.max(minTop, targetTop)
            : Math.max(88, targetTop);
      } else if (isFinalHold) {
        // Upright RopeHold: open ocean right behind back/hips, clear of vertical rope on front
        targetLeft = Math.max(anchor.x + 36, maxLeft - 8);
        targetTop = Math.max(minTop + 22, anchor.y - hudH * 0.25);
      } else {
        // Angled underwater swim: hug right edge beside torso cleanly away from fins
        targetLeft = Math.max(anchor.x + 36, maxLeft - 8);
        targetTop = anchor.y - hudH * 0.14;
      }

      return {
        x: Math.max(minLeft, Math.min(maxLeft, targetLeft)),
        y: Math.max(
          targetLeft + hudW > vw - 258 ? minTop : 86,
          Math.min(maxTop, targetTop)
        ),
      };
    }

    // LEFT side: wide open ocean corridor between left form card and diver body
    const rawLeft = Math.min(anchor.minX - 20, anchor.x - 104) - hudW;
    const rawTop = anchor.y - hudH * 0.56;
    return {
      x: Math.max(minLeft, Math.min(maxLeft, rawLeft)),
      y: Math.max(92, Math.min(maxTop, rawTop)),
    };
  }

  // Mobile (< 768px): diver sits in lower ocean window beneath compact stacked form
  const minLeft = margin;
  const maxLeft = Math.max(margin, vw - hudW - margin);
  const mobileFormClearTop = Math.round(vh * 0.49);
  const minTop = Math.max(mobileFormClearTop, 92);
  const maxTop = Math.max(minTop, vh - hudH - 68);

  const rawLeft =
    side === "right"
      ? Math.max(anchor.x + 12, anchor.maxX - hudW * 0.25)
      : Math.min(anchor.minX - hudW + 6, anchor.x - hudW - 12);
  const rawTop = anchor.y - hudH - 18;

  return {
    x: Math.max(minLeft, Math.min(maxLeft, rawLeft)),
    y: Math.max(minTop, Math.min(maxTop, rawTop)),
  };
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

  const liveDepth = telemetry.depthMeters;
  const effectiveHold = isFinalHold || isSettlingRopeHold || showReview || telemetry.isFinalHold;
  const activeStep = telemetry.stepIndex ?? stepIndex;
  const targetSide = resolveHudSide(activeStep, effectiveHold);
  const depthZone = resolveDepthZone(liveDepth, effectiveHold);
  const nearbySpecies = depthZone === "surface" ? null : telemetry.nearbySpecies;
  const discoveredSpecies = telemetry.discoveredSpecies;

  const factZone = effectiveHold ? "ropeHold" : telemetry.depthFactZone;
  const depthFactList = copy.depthFacts[factZone] ?? [];
  const depthFactText =
    depthFactList[telemetry.depthFactIdx % Math.max(1, depthFactList.length)] ?? "";

  const hudRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef({ w: 248, h: 108 });
  const latestAnchorRef = useRef<DiverScreenAnchor>(INITIAL_ANCHOR_POINT);
  const latestSceneRef = useRef({
    side: targetSide,
    depthMeters: liveDepth,
    isFinalHold: effectiveHold,
    direction: telemetry.direction ?? direction,
    reducedMotion,
  });

  useEffect(() => {
    latestSceneRef.current = {
      side: targetSide,
      depthMeters: liveDepth,
      isFinalHold: effectiveHold,
      direction: telemetry.direction ?? direction,
      reducedMotion,
    };
  }, [targetSide, liveDepth, effectiveHold, telemetry.direction, direction, reducedMotion]);

  // Fish-like curved arc swim state (direct DOM transform, zero React rerenders per frame)
  const motionRef = useRef({
    initialized: false,
    side: targetSide as HudSide,
    currentX: 0,
    currentY: 0,
    swimActive: false,
    swimStartMs: 0,
    fromX: 0,
    fromY: 0,
    arcDir: -1 as -1 | 1,
    rafId: 0,
  });

  useEffect(() => {
    const m = motionRef.current;
    if (m.side === targetSide) return;

    const prevSide = m.side;
    m.side = targetSide;

    if (reducedMotion || !m.initialized || !latestAnchorRef.current.visible) {
      m.swimActive = false;
      return;
    }

    m.fromX = m.currentX;
    m.fromY = m.currentY;
    m.swimStartMs = performance.now();
    m.swimActive = true;
    m.arcDir =
      prevSide === "right" && targetSide === "left"
        ? -1
        : (latestSceneRef.current.direction === -1 ? -1 : 1);
  }, [targetSide, reducedMotion]);

  useEffect(() => {
    const el = hudRef.current;
    if (!el || typeof window === "undefined") return;

    const motionState = motionRef.current;
    let isDisposed = false;

    const updateFrame = (nowMs: number) => {
      if (isDisposed) return;

      const anchor = latestAnchorRef.current;
      if (!anchor.visible) {
        el.style.opacity = "0";
        motionState.rafId = 0;
        return;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const { w: hudW, h: hudH } = sizeRef.current;
      const scene = latestSceneRef.current;

      const target = computeTargetPosition(
        scene.side,
        anchor,
        hudW,
        hudH,
        vw,
        vh,
        scene.depthMeters,
        scene.isFinalHold
      );

      if (!motionState.initialized || scene.reducedMotion) {
        motionState.initialized = true;
        motionState.swimActive = false;
        motionState.currentX = target.x;
        motionState.currentY = target.y;
        el.style.transform = `translate3d(${motionState.currentX.toFixed(1)}px, ${motionState.currentY.toFixed(1)}px, 0)`;
        el.style.opacity = "1";
        motionState.rafId = 0;
        return;
      }

      let nextX = motionState.currentX;
      let nextY = motionState.currentY;
      let bankDeg = 0;

      if (motionState.swimActive) {
        const u = Math.max(0, Math.min(1, (nowMs - motionState.swimStartMs) / SWIM_DURATION_MS));
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * u);
        const arcEnv = Math.sin(Math.PI * u);

        const baseX = motionState.fromX + (target.x - motionState.fromX) * ease;
        const baseY = motionState.fromY + (target.y - motionState.fromY) * ease;

        // Curved fish-like arc around the diver + restrained lateral swim sway
        const arcAmp = vw >= 768 ? 88 : 42;
        const tailWave = Math.sin(u * Math.PI * 2.5) * arcEnv * (vw >= 768 ? 7.5 : 4.2);
        const rawCurvedY = baseY + motionState.arcDir * arcEnv * arcAmp + tailWave;

        const minYBound = vw >= 768 ? 84 : Math.round(vh * 0.48);
        const maxYBound = Math.max(minYBound, vh - hudH - (vw >= 768 ? 22 : 66));

        nextX = baseX;
        nextY = Math.max(minYBound, Math.min(maxYBound, rawCurvedY));

        const dx = target.x - motionState.fromX;
        bankDeg =
          arcEnv * (dx >= 0 ? 4.4 : -4.4) +
          Math.sin(u * Math.PI * 2.5) * arcEnv * 1.35;

        motionState.currentX = nextX;
        motionState.currentY = nextY;

        if (u >= 1) {
          motionState.swimActive = false;
        }
      } else {
        motionState.currentX += (target.x - motionState.currentX) * 0.16;
        motionState.currentY += (target.y - motionState.currentY) * 0.16;
        const floatY = Math.sin(nowMs * 0.0018) * 2.2;
        nextX = motionState.currentX;
        nextY = motionState.currentY + floatY;
        bankDeg = Math.cos(nowMs * 0.0018) * 0.42;
      }

      el.style.transform = `translate3d(${nextX.toFixed(1)}px, ${nextY.toFixed(1)}px, 0) rotate(${bankDeg.toFixed(2)}deg)`;
      el.style.opacity = "1";

      if (!document.hidden && !scene.reducedMotion && latestAnchorRef.current.visible) {
        motionState.rafId = requestAnimationFrame(updateFrame);
      } else {
        motionState.rafId = 0;
      }
    };

    const ensureLoopRunning = () => {
      if (isDisposed || document.hidden || latestSceneRef.current.reducedMotion) return;
      if (motionState.rafId === 0) {
        motionState.rafId = requestAnimationFrame(updateFrame);
      }
    };

    const handleAnchor = (anchor: DiverScreenAnchor) => {
      latestAnchorRef.current = anchor;
      if (!anchor.visible) {
        el.style.opacity = "0";
        return;
      }
      if (latestSceneRef.current.reducedMotion || !motionState.initialized) {
        updateFrame(performance.now());
      }
      ensureLoopRunning();
    };

    const measure = () => {
      sizeRef.current = {
        w: el.offsetWidth || 248,
        h: el.offsetHeight || 108,
      };
      if (latestAnchorRef.current.visible) {
        updateFrame(performance.now());
      }
    };

    measure();
    handleAnchor(store.getAnchorSnapshot());

    const unsubscribe = store.subscribeAnchor(handleAnchor);
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(el);
    window.addEventListener("resize", measure, { passive: true });
    document.addEventListener("visibilitychange", ensureLoopRunning);

    return () => {
      isDisposed = true;
      if (motionState.rafId !== 0) {
        cancelAnimationFrame(motionState.rafId);
        motionState.rafId = 0;
      }
      unsubscribe();
      resizeObserver.disconnect();
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", ensureLoopRunning);
    };
  }, [store, targetSide, reducedMotion]);

  const depthFraction = Math.max(0, Math.min(1, liveDepth / MAX_DIVE_DEPTH));
  const isRightSide = targetSide === "right";
  const speciesEntry = nearbySpecies ? copy.species[nearbySpecies] : null;
  const discoveredCount = discoveredSpecies.length;
  const formattedCount = toLocaleDigits(String(discoveredCount), locale);

  return (
    <div
      ref={hudRef}
      role="status"
      aria-live="polite"
      data-hud-side={targetSide}
      data-nearby-species={nearbySpecies ?? "none"}
      data-discovered-count={discoveredCount}
      aria-label={`${copy.depthLabel}: ${formatDepthDisplay(liveDepth, copy.depthUnit, locale)} · ${speciesEntry ? `${speciesEntry.name} — ${speciesEntry.fact}` : depthFactText}`}
      style={{ opacity: 0, transform: "translate3d(-9999px, -9999px, 0)" }}
      className={cn(
        "pointer-events-none fixed top-0 left-0 z-10 flex w-[212px] flex-col gap-2 select-none will-change-transform sm:w-[258px]",
        "origin-center rounded-2xl border px-3 py-2.5 backdrop-blur-md transition-[opacity,background-color,border-color,color] duration-300",
        // Light mode: dark navy typography & natural cyan/blue accents on soft translucent light surface
        // Dark mode: soft white typography & restrained cyan illumination on dark translucent surface
        "border-[#0B4F6C]/18 bg-white/76 text-[#082438] shadow-[0_8px_24px_rgba(8,36,56,0.16)]",
        "dark:border-[#7DD3FC]/18 dark:bg-[#051B2C]/56 dark:text-[#F1F8FC] dark:shadow-[0_10px_28px_rgba(1,8,16,0.44)]",
        isRightSide
          ? "items-start border-l-[2.5px] border-l-[#0284C7] text-left dark:border-l-[#38BDF8]"
          : "items-end border-r-[2.5px] border-r-[#0284C7] text-right dark:border-r-[#38BDF8]"
      )}
    >
      {/* A. Depth Indicator + D. Unique Species Discovery Counter */}
      <div
        className={cn(
          "flex w-full items-center justify-between gap-2",
          isRightSide ? "flex-row" : "flex-row-reverse"
        )}
      >
        <div
          className={cn(
            "flex items-center gap-1.5",
            isRightSide ? "flex-row" : "flex-row-reverse"
          )}
        >
          {liveDepth < 0.25 ? (
            <Waves className="h-3.5 w-3.5 shrink-0 text-[#0284C7] dark:text-[#7DD3FC]" />
          ) : (
            <ArrowDown
              className={cn(
                "h-3.5 w-3.5 shrink-0 text-[#0284C7] transition-transform duration-300 dark:text-[#7DD3FC]",
                (telemetry.direction ?? direction) === -1 && !effectiveHold ? "rotate-180" : ""
              )}
            />
          )}
          <span className="text-[14px] leading-none font-bold tabular-nums tracking-tight text-[#062033] dark:text-white sm:text-[15px]">
            {formatDepthDisplay(liveDepth, copy.depthUnit, locale)}
          </span>
        </div>

        {/* Discovery Counter */}
        <motion.div
          key={discoveredCount}
          initial={
            reducedMotion || discoveredCount === 0
              ? false
              : { scale: 1.18 }
          }
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 380, damping: 22 }}
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums",
            "bg-[#0284C7]/10 text-[#0369A1] dark:bg-[#38BDF8]/14 dark:text-[#BAE6FD]"
          )}
        >
          <Sparkles className="h-2.5 w-2.5 text-[#0891B2] dark:text-[#5EEAD4]" />
          <span>
            {formattedCount}/{copy.speciesTotal}
          </span>
          <span className="hidden font-medium text-[#164E63]/80 sm:inline dark:text-white/75">
            {copy.discoveredLabel}
          </span>
        </motion.div>
      </div>

      {/* Compact Visual Depth Scale */}
      <div aria-hidden="true" className="relative flex w-full items-center pt-0.5 pb-1">
        <div className="relative h-[3px] w-full rounded-full bg-[#082438]/12 dark:bg-white/14">
          <div
            style={{ width: `${Math.max(4, depthFraction * 100)}%` }}
            className={cn(
              "h-full rounded-full bg-gradient-to-r from-[#0284C7] to-[#06B6D4] dark:from-[#38BDF8] dark:to-[#5EEAD4]",
              reducedMotion ? "transition-none" : "transition-[width] duration-300 ease-out"
            )}
          />
          {DEPTH_SCALE_TICKS.map((tick) => (
            <span
              key={tick}
              style={{ left: `${tick * 100}%` }}
              className="absolute top-1/2 h-1.5 w-px -translate-x-1/2 -translate-y-1/2 bg-[#082438]/25 dark:bg-white/25"
            />
          ))}
          <span
            style={{ left: `${Math.max(2, Math.min(98, depthFraction * 100))}%` }}
            className={cn(
              "absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border shadow-xs",
              "border-white bg-[#0284C7] dark:border-[#051B2C] dark:bg-[#7DD3FC]",
              reducedMotion ? "transition-none" : "transition-[left] duration-300 ease-out"
            )}
          />
        </div>
      </div>

      {/* B. Creature Spotlight (only when a real marine creature in scene is nearby) */}
      <AnimatePresence mode="wait" initial={false}>
        {nearbySpecies && speciesEntry && (
          <motion.div
            key={`${nearbySpecies}:${locale}`}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
            transition={{ duration: reducedMotion ? 0 : 0.25, ease: "easeOut" }}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5",
              "bg-[#0284C7]/8 dark:bg-white/8",
              isRightSide ? "flex-row text-left" : "flex-row-reverse text-right"
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={SPECIES_THUMBNAILS[nearbySpecies]}
              alt={speciesEntry.name}
              width={40}
              height={40}
              className="h-9 w-9 shrink-0 rounded-lg object-cover ring-1 ring-[#0284C7]/25 dark:ring-[#7DD3FC]/30 sm:h-10 sm:w-10"
            />

            <div className="min-w-0 flex-1">
              <div
                className={cn(
                  "flex items-center gap-1.5",
                  isRightSide ? "justify-start" : "justify-end"
                )}
              >
                <span className="truncate text-[11.5px] font-semibold leading-tight text-[#062033] dark:text-white">
                  {speciesEntry.name}
                </span>
                <span className="shrink-0 rounded-full bg-[#0284C7]/12 px-1.5 py-0.5 text-[8.5px] font-semibold tracking-wider text-[#0369A1] uppercase dark:bg-[#38BDF8]/18 dark:text-[#BAE6FD]">
                  {copy.marineLifeBadge}
                </span>
              </div>
              <p className="mt-0.5 text-[10.5px] leading-snug text-[#164E63]/92 dark:text-white/82">
                {speciesEntry.fact}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* C. One-Line Ocean Discovery */}
      <div
        className={cn(
          "flex w-full items-start gap-1.5 border-t pt-1.5",
          "border-[#082438]/10 dark:border-white/12",
          isRightSide ? "flex-row text-left" : "flex-row-reverse text-right"
        )}
      >
        <Compass className="mt-0.5 h-3 w-3 shrink-0 text-[#0284C7] dark:text-[#7DD3FC]" />
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={`${factZone}:${telemetry.depthFactIdx}:${locale}`}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.22 }}
            className="text-[11px] leading-[1.35] font-medium text-[#0E3A54] dark:text-[#E0F2FE]"
          >
            {depthFactText}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
