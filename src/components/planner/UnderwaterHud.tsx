"use client";

import React, { useEffect, useRef, useSyncExternalStore } from "react";
import { ArrowDown, Waves } from "lucide-react";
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

export interface DiverAnchorPoint {
  x: number;
  y: number;
  visible: boolean;
}

export interface TelemetryStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => FreediverTelemetry;
  getServerSnapshot: () => FreediverTelemetry;
  update: (next: FreediverTelemetry) => void;
  subscribeAnchor: (listener: (anchor: DiverAnchorPoint) => void) => () => void;
  getAnchorSnapshot: () => DiverAnchorPoint;
  updateAnchor: (x: number, y: number, visible: boolean) => void;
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

const INITIAL_ANCHOR_POINT: DiverAnchorPoint = {
  x: 0,
  y: 0,
  visible: false,
};

export function createTelemetryStore(): TelemetryStore {
  let snapshot: FreediverTelemetry = INITIAL_HUD_TELEMETRY;
  let anchorSnapshot: DiverAnchorPoint = INITIAL_ANCHOR_POINT;
  const listeners = new Set<() => void>();
  const anchorListeners = new Set<(anchor: DiverAnchorPoint) => void>();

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
    updateAnchor: (x, y, visible) => {
      anchorSnapshot = { x, y, visible };
      anchorListeners.forEach((listener) => listener(anchorSnapshot));
    },
  };
}

type StatusKey = keyof UnderwaterHudCopy["statuses"];

const MAX_DIVE_DEPTH = STEP_TARGET_DEPTHS[3]; // 15.5m

function resolveJourneyStatusKey(
  activeClip: DiverClipName | null,
  depthMeters: number,
  targetDepthMeters: number,
  direction: 1 | -1,
  isFinalHold: boolean,
  isSettlingRopeHold: boolean
): StatusKey {
  if (
    isFinalHold ||
    isSettlingRopeHold ||
    activeClip === "RopeHoldEntry" ||
    activeClip === "RopeHoldIdle"
  ) {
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
  if (
    activeClip === "DeepDescent" ||
    (direction === 1 && targetDepthMeters - depthMeters > 0.35)
  ) {
    return Math.abs(targetDepthMeters - depthMeters) > 0.35
      ? "descending"
      : "exploring";
  }
  if (activeClip === "UnderwaterSwim") {
    return "exploring";
  }
  if (depthMeters < 0.25) {
    return "preparing";
  }
  return direction === -1 ? "ascending" : "exploring";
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

  const hudRef = useRef<HTMLDivElement | null>(null);
  const sizeRef = useRef({ w: 158, h: 64 });
  const latestAnchorRef = useRef<DiverAnchorPoint>(INITIAL_ANCHOR_POINT);

  useEffect(() => {
    const el = hudRef.current;
    if (!el || typeof window === "undefined") return;

    const applyAnchorPosition = (anchor: DiverAnchorPoint) => {
      latestAnchorRef.current = anchor;
      if (!anchor.visible) {
        el.style.opacity = "0";
        return;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const { w: hudW, h: hudH } = sizeRef.current;

      let left: number;
      let top: number;

      if (vw >= 768) {
        // Keep safely right of the compact left form panel and below top-right date/weather
        const cardClearLeft = vw >= 1024 ? 388 : 374;
        const offsetRight = Math.min(204, vw * 0.145);
        const rawLeft = anchor.x - offsetRight - hudW;
        const maxLeft = Math.max(20, vw - hudW - 24);
        const minLeft = Math.min(cardClearLeft, maxLeft);
        left = Math.max(minLeft, Math.min(maxLeft, rawLeft));

        const rawTop = anchor.y - 140;
        top = Math.max(108, Math.min(vh - hudH - 24, rawTop));
      } else {
        // Compact mobile offset beside/above diver without colliding with bottom coastal bar
        const rawLeft = anchor.x - hudW - 14;
        const maxLeft = Math.max(14, vw - hudW - 14);
        left = Math.max(14, Math.min(maxLeft, rawLeft));

        const rawTop = anchor.y - 104;
        top = Math.max(92, Math.min(vh - hudH - 60, rawTop));
      }

      const xPx = Math.round(left * 10) / 10;
      const yPx = Math.round(top * 10) / 10;
      el.style.transform = `translate3d(${xPx}px, ${yPx}px, 0)`;
      el.style.opacity = "1";
    };

    const measure = () => {
      sizeRef.current = {
        w: el.offsetWidth || 158,
        h: el.offsetHeight || 64,
      };
      if (latestAnchorRef.current.visible) {
        applyAnchorPosition(latestAnchorRef.current);
      }
    };

    measure();
    applyAnchorPosition(store.getAnchorSnapshot());

    const unsubscribe = store.subscribeAnchor(applyAnchorPosition);
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(el);
    window.addEventListener("resize", measure, { passive: true });

    return () => {
      unsubscribe();
      resizeObserver.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [store]);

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

  const isComplete =
    showReview || (effectiveHold && liveDepth >= MAX_DIVE_DEPTH - 0.6);
  const depthFraction = Math.max(0, Math.min(1, liveDepth / MAX_DIVE_DEPTH));
  const journeyPct = isComplete
    ? 100
    : Math.max(
        6,
        Math.min(
          94,
          Math.max(depthFraction * 88, ((telemetry.stepIndex ?? stepIndex) / 3) * 84 + 6)
        )
      );

  const isActiveTransition =
    statusKey === "enteringWater" ||
    statusKey === "descending" ||
    statusKey === "ascending" ||
    statusKey === "returningSurface";

  return (
    <div
      ref={hudRef}
      role="status"
      aria-live="polite"
      aria-label={`${copy.depthLabel}: ${formatDepthDisplay(liveDepth, copy.depthUnit, locale)} · ${copy.statuses[statusKey]}`}
      style={{ opacity: 0, transform: "translate3d(-9999px, -9999px, 0)" }}
      className={cn(
        "pointer-events-none fixed top-0 left-0 z-10 flex w-fit min-w-[132px] max-w-[184px] flex-col items-end text-right select-none will-change-transform",
        "transition-opacity duration-300",
        "[filter:drop-shadow(0_2px_10px_rgba(3,16,30,0.72))]"
      )}
    >
      {/* Depth Metric */}
      <div className="flex items-center justify-end gap-1.5">
        {liveDepth < 0.25 ? (
          <Waves className="h-3.5 w-3.5 shrink-0 text-[#BAE6FD]" />
        ) : (
          <ArrowDown
            className={cn(
              "h-3.5 w-3.5 shrink-0 text-[#7DD3FC] transition-transform duration-300",
              statusKey === "ascending" || statusKey === "returningSurface"
                ? "rotate-180 text-[#99F6E4]"
                : ""
            )}
          />
        )}
        <span className="text-[10px] font-medium tracking-wider text-[#BAE6FD]/85 uppercase">
          {copy.depthLabel}
        </span>
        <span className="text-[17px] leading-none font-bold tabular-nums tracking-tight text-white sm:text-[19px]">
          {formatDepthDisplay(liveDepth, copy.depthUnit, locale)}
        </span>
      </div>

      {/* Contextual Status */}
      <div className="mt-1 flex items-center justify-end gap-1.5 text-[11px] font-medium text-white/90 sm:text-xs">
        <span
          aria-hidden="true"
          className={cn(
            "h-1.5 w-1.5 shrink-0 rounded-full",
            statusKey === "holdingRope"
              ? "bg-[#5EEAD4]"
              : isActiveTransition
                ? "bg-[#38BDF8]"
                : "bg-[#BAE6FD]",
            !reducedMotion && isActiveTransition ? "animate-pulse" : ""
          )}
        />
        <span>{copy.statuses[statusKey]}</span>
      </div>

      {/* Very Slim Journey Progress Indicator */}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(journeyPct)}
        aria-label={copy.statuses[statusKey]}
        className="mt-1.5 h-[2.5px] w-28 overflow-hidden rounded-full bg-white/25 sm:w-32"
      >
        <div
          style={{ width: `${journeyPct}%` }}
          className={cn(
            "h-full rounded-full bg-gradient-to-r from-[#7DD3FC] via-[#38BDF8] to-[#5EEAD4]",
            reducedMotion
              ? "transition-none"
              : "transition-[width] duration-300 ease-out"
          )}
        />
      </div>
    </div>
  );
}
