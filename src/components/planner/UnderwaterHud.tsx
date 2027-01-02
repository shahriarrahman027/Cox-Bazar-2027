"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Compass, Droplets, Fish, Sun, Waves } from "lucide-react";
import type { Locale } from "@/types/trip";
import type {
  DiverScreenAnchor,
  FreediverTelemetry,
} from "@/features/planner3d/FreediverSceneController";
import type { NearbySpeciesKey } from "@/features/planner3d/MarineLifeSystem";
import { STEP_TARGET_DEPTHS } from "@/features/planner3d/OceanEnvironment";
import { cn, toLocaleDigits } from "@/lib/utils";

type HudCategoryKey =
  | "oceanPhysics"
  | "marineLife"
  | "depthEcology"
  | "freedivingScience";

type DepthZoneKey = "surface" | "shallow" | "open" | "deep" | "ropeHold";
type HudSide = "right" | "left";

export interface UnderwaterHudCopy {
  depthLabel: string;
  depthUnit: string;
  categories: Record<HudCategoryKey, string>;
  speciesFacts: Record<NearbySpeciesKey, string[]>;
  depthFacts: Record<DepthZoneKey, string[]>;
}

export interface TelemetryStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => FreediverTelemetry;
  getServerSnapshot: () => FreediverTelemetry;
  update: (next: FreediverTelemetry) => void;
  subscribeAnchor: (listener: (anchor: DiverScreenAnchor) => void) => () => void;
  getAnchorSnapshot: () => DiverScreenAnchor;
  updateAnchor: (anchor: DiverScreenAnchor) => void;
}

export const INITIAL_HUD_TELEMETRY: FreediverTelemetry = {
  depthMeters: 0,
  targetDepthMeters: 0,
  visibilityMeters: null,
  activeClip: "SurfaceFloat",
  nearbySpecies: null,
  stepIndex: 0,
  direction: 1,
  isFinalHold: false,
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

export function createTelemetryStore(): TelemetryStore {
  let snapshot: FreediverTelemetry = INITIAL_HUD_TELEMETRY;
  let anchorSnapshot: DiverScreenAnchor = INITIAL_ANCHOR_POINT;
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
      snapshot = next;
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
const FACT_MIN_DWELL_MS = 7200;

function resolveHudSide(stepIndex: number, isFinalHold: boolean): HudSide {
  // Meaningful journey alternation:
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

function getZoneCategory(zone: DepthZoneKey): HudCategoryKey {
  switch (zone) {
    case "surface":
    case "shallow":
      return "oceanPhysics";
    case "open":
      return "depthEcology";
    case "deep":
    case "ropeHold":
      return "freedivingScience";
  }
}

interface SelectedFact {
  id: string;
  category: HudCategoryKey;
  species: NearbySpeciesKey | null;
  zone: DepthZoneKey;
  index: number;
}

function pickNextFact(
  zone: DepthZoneKey,
  species: NearbySpeciesKey | null,
  recentIds: string[],
  copy: UnderwaterHudCopy
): SelectedFact {
  const candidates: SelectedFact[] = [];

  if (species && copy.speciesFacts[species]?.length) {
    copy.speciesFacts[species].forEach((_, idx) => {
      candidates.push({
        id: `species:${species}:${idx}`,
        category: "marineLife",
        species,
        zone,
        index: idx,
      });
    });
  } else {
    const category = getZoneCategory(zone);
    const list = copy.depthFacts[zone] ?? [];
    list.forEach((_, idx) => {
      candidates.push({
        id: `zone:${zone}:${idx}`,
        category,
        species: null,
        zone,
        index: idx,
      });
    });
  }

  const unseen = candidates.filter((item) => !recentIds.includes(item.id));
  if (unseen.length > 0) return unseen[0];

  const leastRecent = candidates.reduce((best, item) => {
    const bestAge = recentIds.lastIndexOf(best.id);
    const itemAge = recentIds.lastIndexOf(item.id);
    return itemAge < bestAge ? item : best;
  }, candidates[0]);

  return leastRecent ?? {
    id: `zone:${zone}:0`,
    category: getZoneCategory(zone),
    species: null,
    zone,
    index: 0,
  };
}

function CategoryIcon({
  category,
  className,
}: {
  category: HudCategoryKey;
  className?: string;
}) {
  switch (category) {
    case "marineLife":
      return <Fish className={className} />;
    case "oceanPhysics":
      return <Sun className={className} />;
    case "depthEcology":
      return <Compass className={className} />;
    case "freedivingScience":
      return <Droplets className={className} />;
  }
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
    // Keep strictly clear of narrow left form card + right header/coastal bar
    const formClearRight = vw >= 1280 ? 444 : vw >= 1024 ? 424 : 394;
    const minLeft = Math.min(formClearRight, Math.max(margin, vw - hudW - margin));
    const maxLeft = Math.max(minLeft, vw - hudW - margin);
    const minTop = 166; // clear of top-right Language/Theme + CoastalStatusBar
    const maxTop = Math.max(minTop, vh - hudH - 26);

    if (side === "right") {
      const roomPastFullBody = vw - margin - (anchor.maxX + 18) >= hudW;
      let targetLeft: number;
      let targetTop: number;

      if (roomPastFullBody) {
        targetLeft = anchor.maxX + 18;
        targetTop = anchor.y - hudH * 0.56;
      } else if (depthMeters < 1.2) {
        // Horizontal SurfaceFloat: nest cleanly above-right of diver torso, left of coastal card if needed
        targetLeft = Math.max(anchor.x + 18, Math.min(anchor.x + 135, vw - 268 - hudW));
        targetTop = Math.min(anchor.minY - hudH - 12, anchor.y - hudH - 96);
        if (targetLeft + hudW > vw - 252) {
          targetTop = Math.max(minTop, targetTop);
        } else {
          targetTop = Math.max(88, targetTop);
        }
      } else if (isFinalHold) {
        // Vertical RopeHold: diver faces left toward the rope; open space is right of back/hips
        targetLeft = Math.max(anchor.x + 36, maxLeft - 8);
        targetTop = Math.max(minTop + 26, anchor.y - hudH * 0.25);
      } else {
        // Mid-water angled swim: pick clearest side-right beside chest/waist away from fins
        targetLeft = Math.max(anchor.x + 34, maxLeft - 8);
        targetTop = anchor.y - hudH * 0.12;
      }

      return {
        x: Math.max(minLeft, Math.min(maxLeft, targetLeft)),
        y: Math.max(
          targetLeft + hudW > vw - 258 ? minTop : 86,
          Math.min(maxTop, targetTop)
        ),
      };
    }

    // LEFT side: wide open ocean corridor between form panel right edge and diver silhouette left edge
    const rawLeft = Math.min(anchor.minX - 20, anchor.x - 102) - hudW;
    const rawTop = anchor.y - hudH * 0.58;
    return {
      x: Math.max(minLeft, Math.min(maxLeft, rawLeft)),
      y: Math.max(92, Math.min(maxTop, rawTop)),
    };
  }

  // Mobile (< 768px): diver sits below stacked top form card, above bottom CoastalStatusBar
  const minLeft = margin;
  const maxLeft = Math.max(margin, vw - hudW - margin);
  const mobileFormClearTop = Math.round(vh * 0.49);
  const minTop = Math.max(mobileFormClearTop, 92);
  const maxTop = Math.max(minTop, vh - hudH - 68);

  const rawLeft =
    side === "right"
      ? Math.max(anchor.x + 14, anchor.maxX - hudW * 0.25)
      : Math.min(anchor.minX - hudW + 6, anchor.x - hudW - 14);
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

  // Meaningful non-repetitive contextual fact selection
  const [selectedFact, setSelectedFact] = useState<SelectedFact>(() =>
    pickNextFact(depthZone, nearbySpecies, [], copy)
  );
  const factMetaRef = useRef({
    zone: depthZone,
    species: nearbySpecies,
    lastSwitchedAt: 0,
    recentIds: [selectedFact.id] as string[],
  });

  useEffect(() => {
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    const meta = factMetaRef.current;
    const zoneChanged = meta.zone !== depthZone;
    const speciesChanged = meta.species !== nearbySpecies;
    const elapsed = now - meta.lastSwitchedAt;

    if (!zoneChanged && !(speciesChanged && nearbySpecies !== null && elapsed >= FACT_MIN_DWELL_MS)) {
      return;
    }

    const next = pickNextFact(depthZone, nearbySpecies, meta.recentIds, copy);
    meta.zone = depthZone;
    meta.species = nearbySpecies;
    meta.lastSwitchedAt = now;
    meta.recentIds = [...meta.recentIds.slice(-7), next.id];
    setSelectedFact(next);
  }, [depthZone, nearbySpecies, copy]);

  const factText = useMemo(() => {
    if (selectedFact.species && copy.speciesFacts[selectedFact.species]?.length) {
      const list = copy.speciesFacts[selectedFact.species];
      return list[selectedFact.index % list.length];
    }
    const list = copy.depthFacts[selectedFact.zone] ?? [];
    return list[selectedFact.index % Math.max(1, list.length)] ?? "";
  }, [selectedFact, copy]);

  const hudRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef({ w: 236, h: 74 });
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

  // Fish-like curved arc swim state (zero React rerenders per frame)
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
    // Curve upward/dorsally on descent or moving right->left around head, underbelly arc when going back left->right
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
        motionRef.current.rafId = 0;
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

      const m = motionRef.current;
      if (!m.initialized || scene.reducedMotion) {
        m.initialized = true;
        m.swimActive = false;
        m.currentX = target.x;
        m.currentY = target.y;
        el.style.transform = `translate3d(${m.currentX.toFixed(1)}px, ${m.currentY.toFixed(1)}px, 0)`;
        el.style.opacity = "1";
        m.rafId = 0;
        return;
      }

      let nextX = m.currentX;
      let nextY = m.currentY;
      let bankDeg = 0;

      if (m.swimActive) {
        const u = Math.max(0, Math.min(1, (nowMs - m.swimStartMs) / SWIM_DURATION_MS));
        const ease = 0.5 - 0.5 * Math.cos(Math.PI * u);
        const arcEnv = Math.sin(Math.PI * u);

        const baseX = m.fromX + (target.x - m.fromX) * ease;
        const baseY = m.fromY + (target.y - m.fromY) * ease;

        // Curved fish-like detour around the diver + restrained lateral swim wave
        const arcAmp = vw >= 768 ? 86 : 44;
        const tailWave = Math.sin(u * Math.PI * 2.5) * arcEnv * (vw >= 768 ? 7.5 : 4.5);
        const rawCurvedY = baseY + m.arcDir * arcEnv * arcAmp + tailWave;

        const minYBound = vw >= 768 ? 84 : Math.round(vh * 0.48);
        const maxYBound = Math.max(minYBound, vh - hudH - (vw >= 768 ? 22 : 66));

        nextX = baseX;
        nextY = Math.max(minYBound, Math.min(maxYBound, rawCurvedY));

        const dx = target.x - m.fromX;
        bankDeg =
          arcEnv * (dx >= 0 ? 4.4 : -4.4) +
          Math.sin(u * Math.PI * 2.5) * arcEnv * 1.35;

        m.currentX = nextX;
        m.currentY = nextY;

        if (u >= 1) {
          m.swimActive = false;
        }
      } else {
        // Gentle follow smoothing + micro aquatic hover
        m.currentX += (target.x - m.currentX) * 0.16;
        m.currentY += (target.y - m.currentY) * 0.16;
        const floatY = Math.sin(nowMs * 0.0018) * 2.2;
        nextX = m.currentX;
        nextY = m.currentY + floatY;
        bankDeg = Math.cos(nowMs * 0.0018) * 0.45;
      }

      el.style.transform = `translate3d(${nextX.toFixed(1)}px, ${nextY.toFixed(1)}px, 0) rotate(${bankDeg.toFixed(2)}deg)`;
      el.style.opacity = "1";

      if (!document.hidden && !scene.reducedMotion && latestAnchorRef.current.visible) {
        m.rafId = requestAnimationFrame(updateFrame);
      } else {
        m.rafId = 0;
      }
    };

    const ensureLoopRunning = () => {
      if (isDisposed || document.hidden || latestSceneRef.current.reducedMotion) return;
      if (motionRef.current.rafId === 0) {
        motionRef.current.rafId = requestAnimationFrame(updateFrame);
      }
    };

    const handleAnchor = (anchor: DiverScreenAnchor) => {
      latestAnchorRef.current = anchor;
      if (!anchor.visible) {
        el.style.opacity = "0";
        return;
      }
      if (latestSceneRef.current.reducedMotion || !motionRef.current.initialized) {
        updateFrame(performance.now());
      }
      ensureLoopRunning();
    };

    const measure = () => {
      sizeRef.current = {
        w: el.offsetWidth || 236,
        h: el.offsetHeight || 74,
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
  const categoryLabel = copy.categories[selectedFact.category];

  return (
    <div
      ref={hudRef}
      role="status"
      aria-live="polite"
      data-hud-side={targetSide}
      data-fact-id={selectedFact.id}
      aria-label={`${categoryLabel} · ${formatDepthDisplay(liveDepth, copy.depthUnit, locale)} · ${factText}`}
      style={{ opacity: 0, transform: "translate3d(-9999px, -9999px, 0)" }}
      className={cn(
        "pointer-events-none fixed top-0 left-0 z-10 flex w-[212px] flex-col select-none will-change-transform sm:w-[244px]",
        "origin-center rounded-xl bg-[#041826]/30 px-3 py-2 backdrop-blur-[5px] transition-opacity duration-300",
        isRightSide
          ? "items-start border-l-2 border-[#7DD3FC]/75 text-left"
          : "items-end border-r-2 border-[#7DD3FC]/75 text-right",
        "[filter:drop-shadow(0_3px_14px_rgba(2,10,20,0.48))]"
      )}
    >
      {/* Top Category + Small Depth Reading */}
      <div
        className={cn(
          "flex w-full items-center justify-between gap-2 text-[10px] tracking-wide",
          isRightSide ? "flex-row" : "flex-row-reverse"
        )}
      >
        <span className="inline-flex items-center gap-1.5 font-semibold tracking-wider text-[#BAE6FD] uppercase">
          <CategoryIcon
            category={selectedFact.category}
            className="h-3 w-3 shrink-0 text-[#7DD3FC]"
          />
          <span className="truncate">{categoryLabel}</span>
        </span>

        <span className="inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums text-white/95">
          <Waves className="h-2.5 w-2.5 text-[#7DD3FC]" />
          {formatDepthDisplay(liveDepth, copy.depthUnit, locale)}
        </span>
      </div>

      {/* Contextual Scientific / Marine Fact */}
      <div className="mt-1.5 w-full overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={`${selectedFact.id}:${locale}`}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
            transition={{ duration: reducedMotion ? 0 : 0.28, ease: "easeOut" }}
            className="text-[11px] leading-[1.42] font-normal text-white/94 sm:text-[11.5px]"
          >
            {factText}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* Ultra-slim Depth Hairline */}
      <div
        aria-hidden="true"
        className={cn(
          "mt-1.5 h-[1.5px] w-18 overflow-hidden rounded-full bg-white/18",
          isRightSide ? "mr-auto" : "ml-auto"
        )}
      >
        <div
          style={{ width: `${Math.max(8, Math.min(100, depthFraction * 92 + 8))}%` }}
          className={cn(
            "h-full rounded-full bg-gradient-to-r from-[#7DD3FC] to-[#5EEAD4]",
            reducedMotion ? "transition-none" : "transition-[width] duration-300 ease-out"
          )}
        />
      </div>
    </div>
  );
}
