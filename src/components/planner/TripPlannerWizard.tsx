"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Bus,
  Check,
  CheckCircle2,
  Compass,
  Crown,
  Lock,
  Minus,
  Monitor,
  Moon,
  Plane,
  Plus,
  Sparkles,
  Sun,
  Train,
  User,
  Users,
  UsersRound,
  Wallet,
  Waves,
} from "lucide-react";
import { Step1DestinationDates } from "@/components/planner/Step1DestinationDates";
import { CoastalStatusBar } from "@/components/planner/CoastalStatusBar";
import {
  createTelemetryStore,
  UnderwaterHud,
} from "@/components/planner/UnderwaterHud";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { useLocale } from "@/hooks/useLocale";

const FreediverSceneCanvas = dynamic(
  () =>
    import("@/components/planner/FreediverSceneCanvas").then(
      (mod) => mod.FreediverSceneCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[#13222d]"
      />
    ),
  }
);
import {
  calculateDurationDays,
  cn,
  formatBdt,
  formatTripDate,
  toLocaleDigits,
} from "@/lib/utils";

type TravelType = "family" | "friends" | "solo";
type TransportOption = "train" | "bus" | "plane";
type HotelOption = "budget" | "standard" | "premium";

interface PlannerFormState {
  destination: "coxs-bazar";
  departureDate: string;
  returnDate: string;
  travelersCount: string;
  travelType: TravelType | "";
  transport: TransportOption | "";
  hotelPreference: HotelOption | "";
  totalBudget: string;
  additionalNotes: string;
}

type ValidationField =
  | "departureDate"
  | "returnDate"
  | "travelersCount"
  | "travelType"
  | "transport"
  | "hotelPreference"
  | "totalBudget";

type StepErrors = Partial<Record<ValidationField, string>>;

const INITIAL_PLANNER_STATE: PlannerFormState = {
  destination: "coxs-bazar",
  departureDate: "",
  returnDate: "",
  travelersCount: "",
  travelType: "",
  transport: "",
  hotelPreference: "",
  totalBudget: "",
  additionalNotes: "",
};

const DEPTH_KEYS = ["surface", "shallow", "deep", "abyss"] as const;
const emptySubscribe = () => () => {};

function validatePlannerStep(
  data: PlannerFormState,
  index: number,
  validation: {
    departureRequired: string;
    returnRequired: string;
    returnBeforeDeparture: string;
    travelersRequired: string;
    travelTypeRequired: string;
    transportRequired: string;
    hotelRequired: string;
    budgetRequired: string;
  }
): StepErrors {
  const nextErrors: StepErrors = {};

  if (index === 0) {
    if (!data.departureDate) {
      nextErrors.departureDate = validation.departureRequired;
    }
    if (!data.returnDate) {
      nextErrors.returnDate = validation.returnRequired;
    } else if (data.departureDate && data.returnDate < data.departureDate) {
      nextErrors.returnDate = validation.returnBeforeDeparture;
    }
  }

  if (index === 1) {
    const parsed = Number(data.travelersCount);
    if (
      !data.travelersCount.trim() ||
      !Number.isInteger(parsed) ||
      parsed < 1 ||
      parsed > 30
    ) {
      nextErrors.travelersCount = validation.travelersRequired;
    }
    if (!data.travelType) {
      nextErrors.travelType = validation.travelTypeRequired;
    }
  }

  if (index === 2) {
    if (!data.transport) {
      nextErrors.transport = validation.transportRequired;
    }
    if (!data.hotelPreference) {
      nextErrors.hotelPreference = validation.hotelRequired;
    }
  }

  if (index === 3) {
    const parsedBudget = Number(data.totalBudget);
    if (
      !data.totalBudget.trim() ||
      !Number.isFinite(parsedBudget) ||
      parsedBudget < 1000
    ) {
      nextErrors.totalBudget = validation.budgetRequired;
    }
  }

  return nextErrors;
}

export function TripPlannerWizard() {
  const { locale, messages, setLocale } = useLocale();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const isDarkTheme = mounted && resolvedTheme === "dark";
  const p = messages.planner;

  const [stepIndex, setStepIndex] = useState<number>(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isFinalHold, setIsFinalHold] = useState<boolean>(false);
  const [isSettlingRopeHold, setIsSettlingRopeHold] = useState<boolean>(false);
  const [showReview, setShowReview] = useState<boolean>(false);
  const [accountNoticeVisible, setAccountNoticeVisible] = useState<boolean>(false);
  const [formData, setFormData] = useState<PlannerFormState>(INITIAL_PLANNER_STATE);
  const [errors, setErrors] = useState<StepErrors>({});
  const [telemetryStore] = useState(createTelemetryStore);
  const touchStartRef = useRef<{ x: number; y: number; ignore: boolean } | null>(null);
  const cardScrollRef = useRef<HTMLDivElement | null>(null);
  const settleTimerRef = useRef<number | null>(null);

  const handleFinalHoldSettled = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    setIsSettlingRopeHold(false);
    setShowReview(true);
  }, []);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };
  }, []);

  const isSurface = stepIndex === 0;
  const activeDepthKey = DEPTH_KEYS[stepIndex];
  const depthInfo = p.depthZones[activeDepthKey];

  const clearFieldError = (field: ValidationField) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const advanceStep = useCallback(() => {
    if (showReview || isSettlingRopeHold) return;
    const stepErrors = validatePlannerStep(formData, stepIndex, p.validation);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }

    setErrors({});
    setDirection(1);

    if (stepIndex < 3) {
      setIsFinalHold(false);
      setStepIndex((prev) => prev + 1);
    } else {
      setAccountNoticeVisible(false);
      setIsFinalHold(true);
      if (prefersReducedMotion) {
        setIsSettlingRopeHold(false);
        setShowReview(true);
      } else {
        setIsSettlingRopeHold(true);
        if (settleTimerRef.current !== null) {
          window.clearTimeout(settleTimerRef.current);
        }
        // Fallback safety guard aligned with 3.2s RopeHoldEntry + crossfade
        settleTimerRef.current = window.setTimeout(() => {
          settleTimerRef.current = null;
          setIsSettlingRopeHold(false);
          setShowReview(true);
        }, 4200);
      }
    }
  }, [showReview, isSettlingRopeHold, stepIndex, formData, p.validation, prefersReducedMotion]);

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    advanceStep();
  };

  const handleBack = useCallback(() => {
    setErrors({});
    setDirection(-1);
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    if (showReview || isSettlingRopeHold || isFinalHold) {
      setIsSettlingRopeHold(false);
      setIsFinalHold(false);
      setShowReview(false);
      setAccountNoticeVisible(false);
      return;
    }
    if (stepIndex > 0) {
      setStepIndex((prev) => prev - 1);
    }
  }, [showReview, isSettlingRopeHold, isFinalHold, stepIndex]);

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    const target = e.target as HTMLElement | null;
    const tag = target?.tagName;
    const ignore =
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      Boolean(target?.closest("input, textarea, select"));
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, ignore };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || start.ignore) return;
    const touch = e.changedTouches[0];
    if (!touch) return;

    const deltaY = touch.clientY - start.y;
    const deltaX = touch.clientX - start.x;

    if (Math.abs(deltaY) < 64 || Math.abs(deltaY) <= Math.abs(deltaX) * 1.4) {
      return;
    }

    const scroller = cardScrollRef.current;
    if (scroller && scroller.scrollHeight > scroller.clientHeight + 4) {
      const atTop = scroller.scrollTop <= 2;
      const atBottom =
        scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2;
      if (deltaY > 0 && !atTop) return;
      if (deltaY < 0 && !atBottom) return;
    }

    if (deltaY < -64) {
      handleBack();
    } else if (deltaY > 64 && !showReview) {
      advanceStep();
    }
  };

  const handleJumpToStep = (targetIndex: number) => {
    if (targetIndex > stepIndex && !showReview) return;
    if (targetIndex === stepIndex && !showReview && !isSettlingRopeHold) return;
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
    setErrors({});
    setDirection(targetIndex < stepIndex || showReview ? -1 : 1);
    setIsSettlingRopeHold(false);
    setIsFinalHold(false);
    setShowReview(false);
    setAccountNoticeVisible(false);
    setStepIndex(targetIndex);
  };

  const handleSelectTravelType = (nextType: TravelType) => {
    clearFieldError("travelType");
    if (nextType === "solo") {
      clearFieldError("travelersCount");
      setFormData((prev) => ({
        ...prev,
        travelType: nextType,
        travelersCount: "1",
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        travelType: nextType,
      }));
    }
  };

  const adjustTravelers = (delta: number) => {
    if (formData.travelType === "solo") return;
    clearFieldError("travelersCount");
    const current = Number(formData.travelersCount);
    const base = Number.isInteger(current) && current >= 1 ? current : 0;
    const next = Math.min(30, Math.max(1, base + delta));
    setFormData((prev) => ({ ...prev, travelersCount: String(next) }));
  };

  const hasValidDates =
    Boolean(formData.departureDate) &&
    Boolean(formData.returnDate) &&
    formData.returnDate >= formData.departureDate;

  const durationDays = hasValidDates
    ? calculateDurationDays(formData.departureDate, formData.returnDate)
    : null;

  const parsedTravelers = Number(formData.travelersCount);
  const validTravelers =
    Number.isInteger(parsedTravelers) && parsedTravelers >= 1
      ? parsedTravelers
      : null;

  const parsedBudget = Number(formData.totalBudget);
  const validBudget =
    Number.isFinite(parsedBudget) && parsedBudget >= 1000 ? parsedBudget : null;

  const perPersonEstimate =
    validBudget !== null && validTravelers !== null
      ? Math.round(validBudget / validTravelers)
      : null;

  const labelTextClass = "text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]";
  const mutedTextClass = "text-[#D4E6F1]";
  const errorTextClass = "text-[#FCA5A5]";
  const inputBaseClass =
    "border-white/25 bg-[#031422]/45 text-white placeholder:text-white/55 backdrop-blur-md focus:border-[#9BD2E0] focus:ring-[#9BD2E0]/25";

  const slideVariants = {
    enter: (dir: 1 | -1) =>
      prefersReducedMotion
        ? { opacity: 1, y: 0 }
        : { opacity: 0, y: dir === 1 ? 36 : -36 },
    center: { opacity: 1, y: 0 },
    exit: (dir: 1 | -1) =>
      prefersReducedMotion
        ? { opacity: 1, y: 0 }
        : { opacity: 0, y: dir === 1 ? -28 : 28 },
  };

  const travelTypeCards: {
    key: TravelType;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: "family", Icon: UsersRound },
    { key: "friends", Icon: Users },
    { key: "solo", Icon: User },
  ];

  const transportCards: {
    key: TransportOption;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: "train", Icon: Train },
    { key: "bus", Icon: Bus },
    { key: "plane", Icon: Plane },
  ];

  const hotelCards: {
    key: HotelOption;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: "budget", Icon: Compass },
    { key: "standard", Icon: Building2 },
    { key: "premium", Icon: Crown },
  ];

  const themeOptions = [
    { key: "light", label: messages.theme.light, Icon: Sun },
    { key: "dark", label: messages.theme.dark, Icon: Moon },
    { key: "system", label: messages.theme.system, Icon: Monitor },
  ] as const;

  return (
    <section
      aria-label={p.pageTitle}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative flex h-dvh w-full flex-col justify-start overflow-x-hidden overflow-y-hidden pt-13 pb-2.5 sm:pt-15 sm:pb-4 md:justify-center"
    >
      {/* Minimal Floating Top Bar (Brand + Language + Theme only) */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex w-full items-center justify-between gap-2 px-3 py-2.5 sm:px-5 sm:py-3 md:px-5 lg:px-7 xl:px-8">
        <Link
          href="/"
          aria-label={messages.brand.name}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#061524]/42 px-3 py-1.5 text-xs font-bold tracking-tight text-white backdrop-blur-md transition-colors hover:bg-[#061524]/58 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:gap-2.5 sm:px-3.5 sm:text-sm"
        >
          <Compass className="h-4 w-4 shrink-0 text-[#9BD2E0]" />
          <span className="truncate">{messages.brand.name}</span>
        </Link>

        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          {/* Language Selector */}
          <div
            role="group"
            aria-label={messages.language.label}
            className="inline-flex items-center rounded-full border border-white/25 bg-[#061524]/42 p-0.5 text-[11px] font-semibold backdrop-blur-md sm:text-xs"
          >
            <button
              type="button"
              onClick={() => setLocale("bn")}
              aria-pressed={locale === "bn"}
              className={cn(
                "cursor-pointer rounded-full px-2 py-0.5 transition-all sm:px-2.5 sm:py-1",
                locale === "bn"
                  ? "bg-[#0B3C5D] text-white shadow-xs dark:bg-[#0D9488]"
                  : "text-white/80 hover:text-white"
              )}
            >
              {messages.language.bn}
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              aria-pressed={locale === "en"}
              className={cn(
                "cursor-pointer rounded-full px-2 py-0.5 transition-all sm:px-2.5 sm:py-1",
                locale === "en"
                  ? "bg-[#0B3C5D] text-white shadow-xs dark:bg-[#0D9488]"
                  : "text-white/80 hover:text-white"
              )}
            >
              {messages.language.en}
            </button>
          </div>

          {/* Theme Mode Controls */}
          <div
            role="group"
            aria-label={messages.theme.label}
            className="inline-flex items-center rounded-full border border-white/25 bg-[#061524]/42 p-0.5 backdrop-blur-md"
          >
            {themeOptions.map(({ key, label, Icon }) => {
              const active = mounted && theme === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTheme(key)}
                  aria-label={`${messages.theme.label}: ${label}`}
                  aria-pressed={active}
                  title={label}
                  className={cn(
                    "flex h-6 w-6 cursor-pointer items-center justify-center rounded-full transition-all sm:h-7 sm:w-7",
                    active
                      ? "bg-[#E06D3B] text-white shadow-xs dark:bg-[#F28C52] dark:text-[#07131F]"
                      : "text-white/80 hover:text-white"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Top-Right Bangladesh Date/Time & Today's Live Weather */}
      <CoastalStatusBar
        destination={formData.destination || "coxs-bazar"}
        locale={locale}
        copy={p.coastalInfo}
      />

      {/* Persistent Three.js Freediver Stage */}
      <FreediverSceneCanvas
        stepIndex={stepIndex}
        direction={direction}
        isFinalHold={isFinalHold}
        onFinalHoldSettled={handleFinalHoldSettled}
        onTelemetry={telemetryStore.update}
        onScreenAnchor={telemetryStore.updateAnchor}
        isDark={isDarkTheme}
        reducedMotion={prefersReducedMotion}
      />

      {/* Compact Underwater Instrument HUD (synchronized with real scene depth & status) */}
      <UnderwaterHud
        store={telemetryStore}
        stepIndex={stepIndex}
        direction={direction}
        isFinalHold={isFinalHold}
        isSettlingRopeHold={isSettlingRopeHold}
        showReview={showReview}
        locale={locale}
        copy={p.hud}
        reducedMotion={prefersReducedMotion}
      />

      {/* Narrow, Minimal Left Panel on Desktop/Tablet, Compact Top Panel on Mobile */}
      <div className="relative z-10 mx-auto flex max-h-[60dvh] w-full max-w-[23.5rem] flex-col px-3 sm:max-h-[62dvh] md:mx-0 md:mr-auto md:max-h-[calc(100dvh-4.5rem)] md:w-[22.5rem] md:pl-5 md:pr-0 lg:w-[24rem] lg:pl-7 xl:w-[25rem] xl:pl-8">
        <div
          className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/16 bg-[#041826]/38 p-3.5 text-white shadow-[0_12px_36px_rgba(1,8,16,0.28)] backdrop-blur-md sm:p-4"
        >
          {/* Minimal Integrated Depth Progress Rail */}
          <div className="mb-2.5 shrink-0 border-b border-white/12 pb-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-semibold text-[#D9EEF4]">
                  <Waves className="h-3 w-3" />
                  <span className="font-mono-tabular">{depthInfo.depth}</span>
                </span>
                <span className="truncate text-[11px] font-medium text-white/85">
                  {depthInfo.label}
                </span>
              </div>

              <span className="shrink-0 font-mono-tabular text-[11px] font-semibold text-[#B8DFE8]">
                {toLocaleDigits(stepIndex + 1, locale)}/{toLocaleDigits(4, locale)}
              </span>
            </div>

            {/* Minimal 4-Step Progress Track */}
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {DEPTH_KEYS.map((key, idx) => {
                const isCompleted = idx < stepIndex || showReview;
                const isActive = idx === stepIndex && !showReview;
                const canClick = idx < stepIndex || showReview;
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={!canClick}
                    onClick={() => handleJumpToStep(idx)}
                    aria-label={`${p.depthZones[key].stepTitle} (${p.depthZones[key].depth})`}
                    aria-current={isActive ? "step" : undefined}
                    className={cn(
                      "h-[3px] w-full overflow-hidden rounded-full bg-white/18 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                      canClick ? "cursor-pointer hover:bg-white/30" : "cursor-default"
                    )}
                  >
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        isActive || isCompleted ? "w-full bg-[#9BD2E0]" : "w-0"
                      )}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait" custom={direction}>
            {!showReview ? (
              <motion.form
                key={`step-${stepIndex}`}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={
                  prefersReducedMotion
                    ? { duration: 0.01 }
                    : { duration: 0.56, ease: [0.22, 1, 0.36, 1] }
                }
                onSubmit={handleContinue}
                noValidate
                className="flex min-h-0 flex-1 flex-col"
              >
                <div ref={cardScrollRef} className="min-h-0 flex-1 overflow-y-auto pr-0.5">
                  {/* Minimal Step Title */}
                  <div className="mb-2.5">
                    <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
                      {depthInfo.stepTitle}
                    </h1>
                    <p className={cn("mt-0.5 text-xs leading-snug", mutedTextClass)}>
                      {depthInfo.stepSubtitle}
                    </p>
                  </div>

                {/* STEP 1: Destination & Dates */}
                {stepIndex === 0 && (
                  <Step1DestinationDates
                    locale={locale}
                    copy={p.step1}
                    departureDate={formData.departureDate}
                    returnDate={formData.returnDate}
                    durationDays={durationDays}
                    departureError={errors.departureDate}
                    returnError={errors.returnDate}
                    onDatesChange={(nextDeparture, nextReturn) => {
                      clearFieldError("departureDate");
                      clearFieldError("returnDate");
                      setFormData((prev) => ({
                        ...prev,
                        departureDate: nextDeparture,
                        returnDate: nextReturn,
                      }));
                    }}
                  />
                )}

                {/* STEP 2: Travelers */}
                {stepIndex === 1 && (
                  <div className="space-y-3.5">
                    <div>
                      <span className={cn("block text-[11px] font-semibold", labelTextClass)}>
                        {p.step2.travelTypeLabel}{" "}
                        <span className="text-[#F28C52]">*</span>
                      </span>
                      <div className="mt-1.5 grid grid-cols-3 gap-2">
                        {travelTypeCards.map(({ key, Icon }) => {
                          const selected = formData.travelType === key;
                          const copy = p.step2.travelTypes[key];
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handleSelectTravelType(key)}
                              aria-pressed={selected}
                              className={cn(
                                "flex min-h-11 cursor-pointer flex-col items-start gap-1 rounded-xl border px-2.5 py-2 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                                selected
                                  ? "border-[#9BD2E0]/75 bg-white/16 text-white"
                                  : "border-white/15 bg-white/6 text-white/85 hover:border-white/30 hover:bg-white/10"
                              )}
                            >
                              <div className="flex w-full items-center justify-between gap-1">
                                <Icon
                                  className={cn(
                                    "h-4 w-4",
                                    selected ? "text-[#9BD2E0]" : "text-white/70"
                                  )}
                                />
                                {selected ? (
                                  <Check className="h-3.5 w-3.5 text-[#9BD2E0]" />
                                ) : null}
                              </div>
                              <p className="text-xs font-semibold">{copy.title}</p>
                            </button>
                          );
                        })}
                      </div>
                      {formData.travelType ? (
                        <p className="mt-1 text-[11px] text-white/65">
                          {p.step2.travelTypes[formData.travelType].desc}
                        </p>
                      ) : null}
                      {errors.travelType ? (
                        <p role="alert" className={cn("mt-1 text-[11px] font-medium", errorTextClass)}>
                          {errors.travelType}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="travelersCount"
                        className={cn("block text-[11px] font-semibold", labelTextClass)}
                      >
                        {p.step2.travelersLabel}{" "}
                        <span className="text-[#F28C52]">*</span>
                      </label>
                      <div className="mt-1.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => adjustTravelers(-1)}
                          disabled={formData.travelType === "solo"}
                          aria-label={locale === "bn" ? "সংখ্যা কমান" : "Decrease travelers"}
                          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/18 bg-white/8 text-white transition-colors hover:bg-white/16 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <div className="relative flex-1">
                          <input
                            id="travelersCount"
                            type="number"
                            min={1}
                            max={30}
                            inputMode="numeric"
                            placeholder={p.step2.travelersPlaceholder}
                            value={formData.travelersCount}
                            disabled={formData.travelType === "solo"}
                            onChange={(e) => {
                              clearFieldError("travelersCount");
                              setFormData((prev) => ({
                                ...prev,
                                travelersCount: e.target.value,
                              }));
                            }}
                            className={cn(
                              "font-mono-tabular h-9 w-full rounded-xl border px-3 text-center text-sm font-bold outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-70",
                              inputBaseClass
                            )}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => adjustTravelers(1)}
                          disabled={formData.travelType === "solo"}
                          aria-label={locale === "bn" ? "সংখ্যা বাড়ান" : "Increase travelers"}
                          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/18 bg-white/8 text-white transition-colors hover:bg-white/16 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {formData.travelType === "solo" ? (
                        <p className="mt-1 text-[11px] text-[#B8DFE8]">
                          {p.step2.soloLockedHint}
                        </p>
                      ) : null}
                      {errors.travelersCount ? (
                        <p role="alert" className={cn("mt-1 text-[11px] font-medium", errorTextClass)}>
                          {errors.travelersCount}
                        </p>
                      ) : null}
                    </div>
                  </div>
                )}

                {/* STEP 3: Travel Preferences */}
                {stepIndex === 2 && (
                  <div className="space-y-3.5">
                    <div>
                      <span className={cn("block text-[11px] font-semibold", labelTextClass)}>
                        {p.step3.transportLabel}{" "}
                        <span className="text-[#F28C52]">*</span>
                      </span>
                      <div className="mt-1.5 grid grid-cols-3 gap-2">
                        {transportCards.map(({ key, Icon }) => {
                          const selected = formData.transport === key;
                          const copy = p.step3.transports[key];
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => {
                                clearFieldError("transport");
                                setFormData((prev) => ({
                                  ...prev,
                                  transport: key,
                                }));
                              }}
                              aria-pressed={selected}
                              className={cn(
                                "flex min-h-11 cursor-pointer flex-col items-start gap-1 rounded-xl border px-2.5 py-2 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                                selected
                                  ? "border-[#9BD2E0]/75 bg-white/16 text-white"
                                  : "border-white/15 bg-white/6 text-white/85 hover:border-white/30 hover:bg-white/10"
                              )}
                            >
                              <div className="flex w-full items-center justify-between gap-1">
                                <Icon
                                  className={cn(
                                    "h-4 w-4",
                                    selected ? "text-[#9BD2E0]" : "text-white/70"
                                  )}
                                />
                                {selected ? (
                                  <Check className="h-3.5 w-3.5 text-[#9BD2E0]" />
                                ) : null}
                              </div>
                              <p className="text-xs font-semibold">{copy.title}</p>
                            </button>
                          );
                        })}
                      </div>
                      {formData.transport ? (
                        <p className="mt-1 text-[11px] text-white/65">
                          {p.step3.transports[formData.transport].desc}
                        </p>
                      ) : null}
                      {errors.transport ? (
                        <p role="alert" className={cn("mt-1 text-[11px] font-medium", errorTextClass)}>
                          {errors.transport}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <span className={cn("block text-[11px] font-semibold", labelTextClass)}>
                        {p.step3.hotelLabel}{" "}
                        <span className="text-[#F28C52]">*</span>
                      </span>
                      <div className="mt-1.5 grid grid-cols-3 gap-2">
                        {hotelCards.map(({ key, Icon }) => {
                          const selected = formData.hotelPreference === key;
                          const copy = p.step3.hotels[key];
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => {
                                clearFieldError("hotelPreference");
                                setFormData((prev) => ({
                                  ...prev,
                                  hotelPreference: key,
                                }));
                              }}
                              aria-pressed={selected}
                              className={cn(
                                "flex min-h-11 cursor-pointer flex-col items-start gap-1 rounded-xl border px-2.5 py-2 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                                selected
                                  ? "border-[#9BD2E0]/75 bg-white/16 text-white"
                                  : "border-white/15 bg-white/6 text-white/85 hover:border-white/30 hover:bg-white/10"
                              )}
                            >
                              <div className="flex w-full items-center justify-between gap-1">
                                <Icon
                                  className={cn(
                                    "h-4 w-4",
                                    selected ? "text-[#9BD2E0]" : "text-white/70"
                                  )}
                                />
                                {selected ? (
                                  <Check className="h-3.5 w-3.5 text-[#9BD2E0]" />
                                ) : null}
                              </div>
                              <p className="text-xs font-semibold">{copy.title}</p>
                            </button>
                          );
                        })}
                      </div>
                      {formData.hotelPreference ? (
                        <p className="mt-1 text-[11px] text-white/65">
                          {p.step3.hotels[formData.hotelPreference].desc}
                        </p>
                      ) : null}
                      {errors.hotelPreference ? (
                        <p role="alert" className={cn("mt-1 text-[11px] font-medium", errorTextClass)}>
                          {errors.hotelPreference}
                        </p>
                      ) : null}
                    </div>
                  </div>
                )}

                {/* STEP 4: Budget & Additional Preferences */}
                {stepIndex === 3 && (
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="totalBudget"
                        className={cn("block text-[11px] font-semibold", labelTextClass)}
                      >
                        {p.step4.budgetLabel}{" "}
                        <span className="text-[#F28C52]">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <Wallet className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#B8DFE8]" />
                        <input
                          id="totalBudget"
                          type="number"
                          min={1000}
                          step={500}
                          inputMode="numeric"
                          required
                          placeholder={p.step4.budgetPlaceholder}
                          value={formData.totalBudget}
                          onChange={(e) => {
                            clearFieldError("totalBudget");
                            setFormData((prev) => ({
                              ...prev,
                              totalBudget: e.target.value,
                            }));
                          }}
                          className={cn(
                            "font-mono-tabular h-9 w-full rounded-xl border pl-9 pr-3 text-sm font-bold outline-none focus:ring-2",
                            inputBaseClass
                          )}
                        />
                      </div>
                      {perPersonEstimate !== null ? (
                        <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-[#9BD2E0]/25 bg-white/8 px-2.5 py-1 text-[11px] font-medium text-[#D9EEF4]">
                          <Sparkles className="h-3 w-3 shrink-0" />
                          <span>
                            {p.step4.perPersonEstimate.replace(
                              "{amount}",
                              formatBdt(perPersonEstimate, locale)
                            )}
                          </span>
                        </p>
                      ) : null}
                      {errors.totalBudget ? (
                        <p role="alert" className={cn("mt-1 text-[11px] font-medium", errorTextClass)}>
                          {errors.totalBudget}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="additionalNotes"
                        className={cn("block text-[11px] font-semibold", labelTextClass)}
                      >
                        {p.step4.notesLabel}
                      </label>
                      <textarea
                        id="additionalNotes"
                        rows={2}
                        placeholder={p.step4.notesPlaceholder}
                        value={formData.additionalNotes}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            additionalNotes: e.target.value,
                          }))
                        }
                        className={cn(
                          "mt-1.5 w-full resize-none rounded-xl border px-3 py-2 text-xs leading-relaxed outline-none focus:ring-2",
                          inputBaseClass
                        )}
                      />
                    </div>
                  </div>
                )}
                </div>

                {/* Pinned Compact Bottom Navigation */}
                <div className="mt-2.5 flex shrink-0 items-center justify-between gap-2 border-t border-white/12 pt-2.5">
                  {stepIndex > 0 ? (
                    <button
                      type="button"
                      onClick={handleBack}
                      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/8 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/16 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>{p.back}</span>
                    </button>
                  ) : (
                    <span />
                  )}

                  <button
                    type="submit"
                    disabled={isSettlingRopeHold}
                    className={cn(
                      "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold text-white shadow-md transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F9AD7F] disabled:cursor-wait disabled:opacity-75 sm:text-sm",
                      isSurface
                        ? "bg-[#E06D3B] hover:bg-[#cc5d2d]"
                        : "bg-[#156E84] hover:bg-[#11596B]"
                    )}
                  >
                    <span>
                      {isSettlingRopeHold
                        ? locale === "bn"
                          ? "স্থির হচ্ছেন..."
                          : "Settling..."
                        : stepIndex === 3
                          ? p.reviewAction
                          : p.continue}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.form>
            ) : (
              /* Final Step Review / Continue-to-Account Minimal Summary */
              <motion.div
                key="review-state"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={
                  prefersReducedMotion
                    ? { duration: 0.01 }
                    : { duration: 0.56, ease: [0.22, 1, 0.36, 1] }
                }
                className="flex min-h-0 flex-1 flex-col"
              >
                <div ref={cardScrollRef} className="min-h-0 flex-1 overflow-y-auto pr-0.5">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#158A96]/25 px-2 py-0.5 text-[10px] font-semibold text-[#CBEAF0]">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>{p.review.badge}</span>
                    </span>
                  </div>

                  <h1 className="mt-1.5 text-lg font-bold tracking-tight text-white sm:text-xl">
                    {p.review.title}
                  </h1>
                  <p className="mt-0.5 text-xs leading-snug text-white/68">
                    {p.review.subtitle}
                  </p>

                  {/* Sleek Divide Ledger */}
                  <dl className="mt-2.5 divide-y divide-white/10 rounded-xl border border-white/14 bg-white/5 px-3 py-1">
                    <div className="flex items-center justify-between gap-2 py-1.5 text-xs">
                      <dt className="text-white/60">{p.review.destination}</dt>
                      <dd className="font-semibold text-white">{p.step1.destinationName}</dd>
                    </div>

                    <div className="flex items-center justify-between gap-2 py-1.5 text-xs">
                      <dt className="text-white/60">{p.review.dates}</dt>
                      <dd className="text-right font-semibold text-white">
                        {formatTripDate(formData.departureDate, locale)} →{" "}
                        {formatTripDate(formData.returnDate, locale)}
                        {durationDays !== null ? (
                          <span className="ml-1 text-[11px] text-white/60">
                            ({toLocaleDigits(durationDays, locale)}
                            {locale === "bn" ? "দি" : "d"})
                          </span>
                        ) : null}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between gap-2 py-1.5 text-xs">
                      <dt className="text-white/60">{p.review.travelers}</dt>
                      <dd className="font-semibold text-white">
                        {toLocaleDigits(formData.travelersCount, locale)} {p.step2.travelersUnit} ·{" "}
                        {formData.travelType
                          ? p.step2.travelTypes[formData.travelType].title
                          : "—"}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between gap-2 py-1.5 text-xs">
                      <dt className="text-white/60">{p.review.transport}</dt>
                      <dd className="font-semibold text-white">
                        {formData.transport
                          ? p.step3.transports[formData.transport].title
                          : "—"}{" "}
                        ·{" "}
                        {formData.hotelPreference
                          ? p.step3.hotels[formData.hotelPreference].title
                          : "—"}
                      </dd>
                    </div>

                    <div className="flex items-center justify-between gap-2 py-1.5 text-xs">
                      <dt className="text-white/60">{p.review.budget}</dt>
                      <dd className="font-mono-tabular font-bold text-white">
                        {validBudget !== null ? formatBdt(validBudget, locale) : "—"}
                        {perPersonEstimate !== null ? (
                          <span className="ml-1.5 text-[11px] font-medium text-[#B8DFE8]">
                            ({formatBdt(perPersonEstimate, locale)})
                          </span>
                        ) : null}
                      </dd>
                    </div>

                    {formData.additionalNotes.trim() ? (
                      <div className="py-1.5 text-xs">
                        <dt className="text-[10px] text-white/55">{p.review.notes}</dt>
                        <dd className="mt-0.5 line-clamp-2 text-white/85">
                          {formData.additionalNotes.trim()}
                        </dd>
                      </div>
                    ) : null}
                  </dl>

                  {/* Minimal Account Gate Note */}
                  <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-white/14 bg-[#031422]/40 p-2.5">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B8DFE8]" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white">
                        {p.review.accountCardTitle}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-white/65">
                        {p.review.accountCardBody}
                      </p>
                    </div>
                  </div>

                  {accountNoticeVisible ? (
                    <div
                      role="status"
                      className="mt-2 rounded-xl border border-white/20 bg-white/10 px-2.5 py-2 text-[11px] leading-snug text-[#E6F2F6]"
                    >
                      {p.review.accountPendingNotice}
                    </div>
                  ) : null}
                </div>

                {/* Pinned Compact Bottom Actions */}
                <div className="mt-2.5 flex shrink-0 items-center justify-between gap-2 border-t border-white/12 pt-2.5">
                  <button
                    type="button"
                    onClick={handleBack}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/8 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/16"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{p.editAgain}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAccountNoticeVisible(true)}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#E06D3B] px-4 py-1.5 text-xs font-bold text-white shadow-md transition-all hover:bg-[#cc5d2d] sm:text-sm"
                  >
                    <span>{p.review.continueToAccount}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
