"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Bus,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Crown,
  Lock,
  MapPin,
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
  const { theme, setTheme } = useTheme();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const p = messages.planner;

  const [stepIndex, setStepIndex] = useState<number>(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isFinalHold, setIsFinalHold] = useState<boolean>(false);
  const [isSettlingRopeHold, setIsSettlingRopeHold] = useState<boolean>(false);
  const [showReview, setShowReview] = useState<boolean>(false);
  const [accountNoticeVisible, setAccountNoticeVisible] = useState<boolean>(false);
  const [formData, setFormData] = useState<PlannerFormState>(INITIAL_PLANNER_STATE);
  const [errors, setErrors] = useState<StepErrors>({});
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

  const progressPercent = showReview ? 100 : (stepIndex + 1) * 25;

  const stepOfText = p.stepOf
    .replace("{current}", toLocaleDigits(stepIndex + 1, locale))
    .replace("{total}", toLocaleDigits(4, locale));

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
      className="relative flex h-dvh w-full flex-col justify-center overflow-hidden pt-16 pb-4 sm:pt-20 sm:pb-6"
    >
      {/* Minimal Floating Top Bar (Brand + Language + Theme only) */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-4 lg:px-8">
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

      {/* Persistent Three.js Freediver Stage */}
      <FreediverSceneCanvas
        stepIndex={stepIndex}
        direction={direction}
        isFinalHold={isFinalHold}
        onFinalHoldSettled={handleFinalHoldSettled}
        reducedMotion={prefersReducedMotion}
      />

      {/* Foreground Content Integrated Right of Diver Space */}
      <div className="relative z-10 mx-auto flex max-h-[calc(100dvh-5.5rem)] w-full max-w-lg flex-col px-4 sm:px-6 md:ml-auto md:mr-[6%] md:max-w-xl lg:mr-[9%]">
        <div
          ref={cardScrollRef}
          className="overflow-y-auto rounded-3xl bg-[#041826]/44 p-5 text-white shadow-[0_16px_48px_rgba(1,8,16,0.34)] backdrop-blur-md sm:p-7"
        >
          {/* Minimal Integrated Depth Progress Rail */}
          <div className="mb-5 border-b border-white/14 pb-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/14 px-2.5 py-0.5 text-xs font-semibold text-[#D9EEF4]">
                  <Waves className="h-3.5 w-3.5" />
                  <span className="font-mono-tabular">{depthInfo.depth}</span>
                </span>
                <span className="text-xs font-semibold text-white/95 sm:text-sm">
                  {depthInfo.label}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="text-[#D4E6F1]">{stepOfText}</span>
                <span className="rounded-full bg-white/14 px-2 py-0.5 font-mono-tabular text-[#D9EEF4]">
                  {toLocaleDigits(progressPercent, locale)}%
                </span>
              </div>
            </div>

            {/* Sleek 4-Step Hairline Depth Track */}
            <div className="mt-3 grid grid-cols-4 gap-2.5">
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
                      "group flex flex-col gap-1.5 text-left transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                      canClick ? "cursor-pointer" : "cursor-default"
                    )}
                  >
                    <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/20">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          isActive || isCompleted ? "w-full bg-[#9BD2E0]" : "w-0"
                        )}
                      />
                    </div>
                    <div className="hidden items-center gap-1 text-[11px] font-medium sm:flex">
                      {isCompleted ? (
                        <Check className="h-3 w-3 shrink-0 text-[#B8DFE8]" />
                      ) : null}
                      <span
                        className={cn(
                          "truncate transition-colors",
                          isActive
                            ? "font-semibold text-white"
                            : isCompleted
                              ? "text-[#D4E8F2]"
                              : "text-white/55"
                        )}
                      >
                        {p.depthZones[key].stepTitle}
                      </span>
                    </div>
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
              >
                {/* Step Header */}
                <div className="mb-5 drop-shadow-[0_1px_8px_rgba(1,8,16,0.55)]">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#B8DFE8]">
                    {p.eyebrow} • {stepOfText}
                  </p>
                  <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    {depthInfo.stepTitle}
                  </h1>
                  <p className={cn("mt-1.5 text-sm leading-relaxed", mutedTextClass)}>
                    {depthInfo.stepSubtitle}
                  </p>
                </div>

                {/* STEP 1: Destination & Dates */}
                {stepIndex === 0 && (
                  <div className="space-y-5">
                    <div>
                      <span className={cn("block text-xs font-semibold", labelTextClass)}>
                        {p.step1.destinationLabel}
                      </span>
                      <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl border border-white/25 bg-[#031422]/42 px-4 py-3.5 text-white backdrop-blur-md">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#9BD2E0]/20 text-[#D9EEF4]">
                            <MapPin className="h-5 w-5" />
                          </span>
                          <div>
                            <p className="text-base font-bold">
                              {p.step1.destinationName}
                            </p>
                            <p className="text-xs text-[#C4D7E5]">
                              {p.step1.destinationRegion}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#9BD2E0]/25 text-[#D9EEF4]">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-[#D4E6F1] drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]">
                        {p.step1.destinationOnlyNote}
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="departureDate"
                          className={cn("block text-xs font-semibold", labelTextClass)}
                        >
                          {p.step1.departureDateLabel}{" "}
                          <span className="text-[#F28C52]">*</span>
                        </label>
                        <div className="relative mt-1.5">
                          <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B8DFE8]" />
                          <input
                            id="departureDate"
                            type="date"
                            required
                            value={formData.departureDate}
                            onChange={(e) => {
                              const nextDeparture = e.target.value;
                              clearFieldError("departureDate");
                              clearFieldError("returnDate");
                              setFormData((prev) => ({
                                ...prev,
                                departureDate: nextDeparture,
                              }));
                            }}
                            style={{ colorScheme: "dark" }}
                            className={cn(
                              "w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-sm font-medium outline-none focus:ring-2",
                              inputBaseClass
                            )}
                          />
                        </div>
                        {errors.departureDate ? (
                          <p role="alert" className={cn("mt-1.5 text-xs font-medium", errorTextClass)}>
                            {errors.departureDate}
                          </p>
                        ) : null}
                      </div>

                      <div>
                        <label
                          htmlFor="returnDate"
                          className={cn("block text-xs font-semibold", labelTextClass)}
                        >
                          {p.step1.returnDateLabel}{" "}
                          <span className="text-[#F28C52]">*</span>
                        </label>
                        <div className="relative mt-1.5">
                          <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B8DFE8]" />
                          <input
                            id="returnDate"
                            type="date"
                            required
                            min={formData.departureDate || undefined}
                            value={formData.returnDate}
                            onChange={(e) => {
                              const nextReturn = e.target.value;
                              clearFieldError("returnDate");
                              setFormData((prev) => ({
                                ...prev,
                                returnDate: nextReturn,
                              }));
                            }}
                            style={{ colorScheme: "dark" }}
                            className={cn(
                              "w-full rounded-xl border py-2.5 pl-10 pr-3.5 text-sm font-medium outline-none focus:ring-2",
                              inputBaseClass
                            )}
                          />
                        </div>
                        {errors.returnDate ? (
                          <p role="alert" className={cn("mt-1.5 text-xs font-medium", errorTextClass)}>
                            {errors.returnDate}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {durationDays !== null ? (
                      <div className="rounded-xl border border-white/22 bg-[#031422]/40 px-4 py-2.5 text-xs font-semibold text-[#D9EEF4] backdrop-blur-md">
                        {p.step1.durationPreview
                          .replace("{days}", toLocaleDigits(durationDays, locale))
                          .replace(
                            "{nights}",
                            toLocaleDigits(Math.max(0, durationDays - 1), locale)
                          )}
                      </div>
                    ) : null}
                  </div>
                )}

                {/* STEP 2: Travelers */}
                {stepIndex === 1 && (
                  <div className="space-y-6">
                    <div>
                      <span className={cn("block text-xs font-semibold", labelTextClass)}>
                        {p.step2.travelTypeLabel}{" "}
                        <span className="text-[#F28C52]">*</span>
                      </span>
                      <div className="mt-2 grid gap-3 sm:grid-cols-3">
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
                                "flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                                selected
                                  ? "border-white/70 bg-white/18 text-white shadow-md"
                                  : "border-white/18 bg-white/7 text-white/90 hover:border-white/35 hover:bg-white/12"
                              )}
                            >
                              <div className="flex w-full items-center justify-between">
                                <span
                                  className={cn(
                                    "flex h-9 w-9 items-center justify-center rounded-xl",
                                    selected
                                      ? "bg-[#9BD2E0] text-[#052334]"
                                      : "bg-white/12 text-[#B8DFE8]"
                                  )}
                                >
                                  <Icon className="h-4 w-4" />
                                </span>
                                {selected ? (
                                  <Check className="h-4 w-4 text-[#B8DFE8]" />
                                ) : null}
                              </div>
                              <p className="mt-3 text-sm font-bold">{copy.title}</p>
                              <p className="mt-1 text-xs leading-relaxed text-[#C4D7E5]">
                                {copy.desc}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                      {errors.travelType ? (
                        <p role="alert" className={cn("mt-2 text-xs font-medium", errorTextClass)}>
                          {errors.travelType}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="travelersCount"
                        className={cn("block text-xs font-semibold", labelTextClass)}
                      >
                        {p.step2.travelersLabel}{" "}
                        <span className="text-[#F28C52]">*</span>
                      </label>
                      <div className="mt-2 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => adjustTravelers(-1)}
                          disabled={formData.travelType === "solo"}
                          aria-label={locale === "bn" ? "সংখ্যা কমান" : "Decrease travelers"}
                          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="h-4 w-4" />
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
                              "font-mono-tabular w-full rounded-xl border px-4 py-2.5 text-center text-base font-bold outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-70",
                              inputBaseClass
                            )}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => adjustTravelers(1)}
                          disabled={formData.travelType === "solo"}
                          aria-label={locale === "bn" ? "সংখ্যা বাড়ান" : "Increase travelers"}
                          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      {formData.travelType === "solo" ? (
                        <p className="mt-1.5 text-xs text-[#B8DFE8]">
                          {p.step2.soloLockedHint}
                        </p>
                      ) : null}
                      {errors.travelersCount ? (
                        <p role="alert" className={cn("mt-1.5 text-xs font-medium", errorTextClass)}>
                          {errors.travelersCount}
                        </p>
                      ) : null}
                    </div>
                  </div>
                )}

                {/* STEP 3: Travel Preferences */}
                {stepIndex === 2 && (
                  <div className="space-y-6">
                    <div>
                      <span className={cn("block text-xs font-semibold", labelTextClass)}>
                        {p.step3.transportLabel}{" "}
                        <span className="text-[#F28C52]">*</span>
                      </span>
                      <div className="mt-2 grid gap-3 sm:grid-cols-3">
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
                                "flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                                selected
                                  ? "border-white/70 bg-white/18 text-white shadow-md"
                                  : "border-white/18 bg-white/7 text-white/90 hover:border-white/35 hover:bg-white/12"
                              )}
                            >
                              <div className="flex w-full items-center justify-between">
                                <span
                                  className={cn(
                                    "flex h-9 w-9 items-center justify-center rounded-xl",
                                    selected
                                      ? "bg-[#9BD2E0] text-[#041E35]"
                                      : "bg-white/12 text-[#B8DFE8]"
                                  )}
                                >
                                  <Icon className="h-4 w-4" />
                                </span>
                                {selected ? (
                                  <Check className="h-4 w-4 text-[#B8DFE8]" />
                                ) : null}
                              </div>
                              <p className="mt-3 text-sm font-bold">{copy.title}</p>
                              <p className="mt-1 text-xs leading-relaxed text-[#C4D7E5]">
                                {copy.desc}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                      {errors.transport ? (
                        <p role="alert" className={cn("mt-2 text-xs font-medium", errorTextClass)}>
                          {errors.transport}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <span className={cn("block text-xs font-semibold", labelTextClass)}>
                        {p.step3.hotelLabel}{" "}
                        <span className="text-[#F28C52]">*</span>
                      </span>
                      <div className="mt-2 grid gap-3 sm:grid-cols-3">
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
                                "flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                                selected
                                  ? "border-white/70 bg-white/18 text-white shadow-md"
                                  : "border-white/18 bg-white/7 text-white/90 hover:border-white/35 hover:bg-white/12"
                              )}
                            >
                              <div className="flex w-full items-center justify-between">
                                <span
                                  className={cn(
                                    "flex h-9 w-9 items-center justify-center rounded-xl",
                                    selected
                                      ? "bg-[#9BD2E0] text-[#041E35]"
                                      : "bg-white/12 text-[#B8DFE8]"
                                  )}
                                >
                                  <Icon className="h-4 w-4" />
                                </span>
                                {selected ? (
                                  <Check className="h-4 w-4 text-[#B8DFE8]" />
                                ) : null}
                              </div>
                              <p className="mt-3 text-sm font-bold">{copy.title}</p>
                              <p className="mt-1 text-xs leading-relaxed text-[#C4D7E5]">
                                {copy.desc}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                      {errors.hotelPreference ? (
                        <p role="alert" className={cn("mt-2 text-xs font-medium", errorTextClass)}>
                          {errors.hotelPreference}
                        </p>
                      ) : null}
                    </div>
                  </div>
                )}

                {/* STEP 4: Budget & Additional Preferences */}
                {stepIndex === 3 && (
                  <div className="space-y-5">
                    <div>
                      <label
                        htmlFor="totalBudget"
                        className={cn("block text-xs font-semibold", labelTextClass)}
                      >
                        {p.step4.budgetLabel}{" "}
                        <span className="text-[#F28C52]">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <Wallet className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#B8DFE8]" />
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
                            "font-mono-tabular w-full rounded-xl border py-3 pl-10 pr-4 text-base font-bold outline-none focus:ring-2",
                            inputBaseClass
                          )}
                        />
                      </div>
                      {perPersonEstimate !== null ? (
                        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-semibold text-[#D9EEF4]">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>
                            {p.step4.perPersonEstimate.replace(
                              "{amount}",
                              formatBdt(perPersonEstimate, locale)
                            )}
                          </span>
                        </p>
                      ) : null}
                      {errors.totalBudget ? (
                        <p role="alert" className={cn("mt-1.5 text-xs font-medium", errorTextClass)}>
                          {errors.totalBudget}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <label
                        htmlFor="additionalNotes"
                        className={cn("block text-xs font-semibold", labelTextClass)}
                      >
                        {p.step4.notesLabel}
                      </label>
                      <textarea
                        id="additionalNotes"
                        rows={3}
                        placeholder={p.step4.notesPlaceholder}
                        value={formData.additionalNotes}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            additionalNotes: e.target.value,
                          }))
                        }
                        className={cn(
                          "mt-1.5 w-full resize-none rounded-xl border px-4 py-3 text-sm leading-relaxed outline-none focus:ring-2",
                          inputBaseClass
                        )}
                      />
                    </div>
                  </div>
                )}

                {/* Navigation Controls */}
                <div className="mt-6 flex items-center justify-between gap-3 border-t border-current/12 pt-4">
                  {stepIndex > 0 ? (
                    <button
                      type="button"
                      onClick={handleBack}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/18 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>{p.back}</span>
                    </button>
                  ) : (
                    <span />
                  )}

                  <button
                    type="submit"
                    disabled={isSettlingRopeHold}
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-2 rounded-full px-7 py-3 text-sm font-bold text-white shadow-lg transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F9AD7F] disabled:cursor-wait disabled:opacity-75",
                      isSurface
                        ? "bg-[#E06D3B] hover:bg-[#cc5d2d]"
                        : "bg-[#156E84] hover:bg-[#11596B]"
                    )}
                  >
                    <span>
                      {isSettlingRopeHold
                        ? locale === "bn"
                          ? "গভীরে স্থির হচ্ছেন..."
                          : "Holding the dive line..."
                        : stepIndex === 3
                          ? p.reviewAction
                          : p.continue}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </motion.form>
            ) : (
              /* Final Step Review / Continue-to-Account State */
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
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-3 py-1 text-xs font-semibold text-[#D9EEF4]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{p.review.badge}</span>
                </div>

                <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {p.review.title}
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-[#C4D7E5]">
                  {p.review.subtitle}
                </p>

                <dl className="mt-6 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/14 bg-white/6 p-3.5">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#B8DFE8]">
                      {p.review.destination}
                    </dt>
                    <dd className="mt-1 text-sm font-bold text-white">
                      {p.step1.destinationName}
                    </dd>
                  </div>

                  <div className="rounded-2xl border border-white/14 bg-white/6 p-3.5">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#B8DFE8]">
                      {p.review.dates}
                    </dt>
                    <dd className="mt-1 text-sm font-bold text-white">
                      {formatTripDate(formData.departureDate, locale)} →{" "}
                      {formatTripDate(formData.returnDate, locale)}
                      {durationDays !== null ? (
                        <span className="ml-1.5 text-xs font-medium text-[#C4D7E5]">
                          ({toLocaleDigits(durationDays, locale)}{" "}
                          {locale === "bn" ? "দিন" : "d"})
                        </span>
                      ) : null}
                    </dd>
                  </div>

                  <div className="rounded-2xl border border-white/14 bg-white/6 p-3.5">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#B8DFE8]">
                      {p.review.travelers}
                    </dt>
                    <dd className="mt-1 text-sm font-bold text-white">
                      {toLocaleDigits(formData.travelersCount, locale)}{" "}
                      {p.step2.travelersUnit} •{" "}
                      {formData.travelType
                        ? p.step2.travelTypes[formData.travelType].title
                        : "—"}
                    </dd>
                  </div>

                  <div className="rounded-2xl border border-white/14 bg-white/6 p-3.5">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#B8DFE8]">
                      {p.review.transport} &amp; {p.review.hotel}
                    </dt>
                    <dd className="mt-1 text-sm font-bold text-white">
                      {formData.transport
                        ? p.step3.transports[formData.transport].title
                        : "—"}{" "}
                      •{" "}
                      {formData.hotelPreference
                        ? p.step3.hotels[formData.hotelPreference].title
                        : "—"}
                    </dd>
                  </div>

                  <div className="rounded-2xl border border-white/14 bg-white/6 p-3.5 sm:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#B8DFE8]">
                          {p.review.budget}
                        </dt>
                        <dd className="font-mono-tabular mt-1 text-lg font-bold text-white">
                          {validBudget !== null
                            ? formatBdt(validBudget, locale)
                            : "—"}
                        </dd>
                      </div>
                      {perPersonEstimate !== null ? (
                        <div className="text-right">
                          <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#C4D7E5]">
                            {p.review.perPerson}
                          </span>
                          <span className="font-mono-tabular text-sm font-bold text-[#B8DFE8]">
                            {formatBdt(perPersonEstimate, locale)}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/14 bg-white/6 p-3.5 sm:col-span-2">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-[#B8DFE8]">
                      {p.review.notes}
                    </dt>
                    <dd className="mt-1 text-sm text-[#E2EEF7]">
                      {formData.additionalNotes.trim() || p.review.noNotes}
                    </dd>
                  </div>
                </dl>

                {/* Continue-to-Account Placeholder Gate */}
                <div className="mt-6 rounded-2xl border border-white/18 bg-[#041524]/48 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-[#B8DFE8]">
                      <Lock className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-white">
                        {p.review.accountCardTitle}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-[#C4D7E5] sm:text-sm">
                        {p.review.accountCardBody}
                      </p>
                    </div>
                  </div>

                  {accountNoticeVisible ? (
                    <div
                      role="status"
                      className="mt-4 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-xs leading-relaxed text-[#E6F2F6]"
                    >
                      {p.review.accountPendingNotice}
                    </div>
                  ) : null}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleBack}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/18"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>{p.editAgain}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAccountNoticeVisible(true)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#E06D3B] px-6 py-3 text-sm font-bold text-white shadow-lg transition-all hover:bg-[#cc5d2d]"
                    >
                      <span>{p.review.continueToAccount}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
