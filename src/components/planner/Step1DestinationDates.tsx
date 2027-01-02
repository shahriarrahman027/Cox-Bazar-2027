"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  MapPin,
  RotateCcw,
} from "lucide-react";
import { cn, formatTripDate, toLocaleDigits } from "@/lib/utils";
import type { Locale } from "@/types/trip";

export interface Step1Copy {
  destinationLabel: string;
  destinationName: string;
  destinationRegion: string;
  destinationBadge: string;
  destinationCoastTag: string;
  destinationDesc: string;
  destinationOnlyNote: string;
  comingSoonLabel: string;
  comingSoonPlaces: readonly string[];
  datesSectionLabel: string;
  departureDateLabel: string;
  returnDateLabel: string;
  selectDatePlaceholder: string;
  pickDepartureHint: string;
  pickReturnHint: string;
  rangeReadyHint: string;
  clearDates: string;
  prevMonth: string;
  nextMonth: string;
  unavailableLabel: string;
  durationPreview: string;
}

interface Step1DestinationDatesProps {
  locale: Locale;
  copy: Step1Copy;
  departureDate: string;
  returnDate: string;
  durationDays: number | null;
  departureError?: string;
  returnError?: string;
  onDatesChange: (nextDeparture: string, nextReturn: string) => void;
}

const emptySubscribe = () => () => {};

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

function parseMonthYearFromIso(iso: string): { year: number; month: number } | null {
  if (!iso) return null;
  const parts = iso.split("-");
  if (parts.length !== 3) return null;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 0 || month > 11) {
    return null;
  }
  return { year, month };
}

export function Step1DestinationDates({
  locale,
  copy,
  departureDate,
  returnDate,
  durationDays,
  departureError,
  returnError,
  onDatesChange,
}: Step1DestinationDatesProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const todayIso = useMemo(() => (mounted ? getTodayIso() : ""), [mounted]);
  const minCalendarMonth = useMemo(() => {
    const parsed = parseMonthYearFromIso(todayIso);
    return parsed ?? { year: 2027, month: 0 };
  }, [todayIso]);

  const initialCursor = useMemo(() => {
    return parseMonthYearFromIso(departureDate) ?? minCalendarMonth;
  }, [departureDate, minCalendarMonth]);

  const [viewMonth, setViewMonth] = useState<{ year: number; month: number }>(initialCursor);
  const [activeField, setActiveField] = useState<"departure" | "return">(
    departureDate && !returnDate ? "return" : "departure"
  );
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  // Sync month view gently if user navigates back with an already-selected date in another month
  const [prevDepProp, setPrevDepProp] = useState<string>(departureDate);
  if (departureDate !== prevDepProp) {
    setPrevDepProp(departureDate);
    const parsed = parseMonthYearFromIso(departureDate);
    if (parsed && (parsed.year !== viewMonth.year || parsed.month !== viewMonth.month)) {
      setViewMonth(parsed);
    }
  }

  const localeCode = locale === "bn" ? "bn-BD" : "en-US";

  const monthTitle = useMemo(() => {
    const d = new Date(viewMonth.year, viewMonth.month, 1);
    const raw = new Intl.DateTimeFormat(localeCode, {
      month: "long",
      year: "numeric",
    }).format(d);
    return toLocaleDigits(raw, locale);
  }, [viewMonth.year, viewMonth.month, localeCode, locale]);

  // localized weekday column headers (Sun..Sat)
  const weekdayLabels = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(localeCode, { weekday: "narrow" });
    return Array.from({ length: 7 }, (_, i) => {
      // 2027-01-03 is a Sunday
      return fmt.format(new Date(2027, 0, 3 + i));
    });
  }, [localeCode]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewMonth.year, viewMonth.month, 1).getDay();
    const daysInMonth = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate();
    const cells: Array<{ iso: string; day: number } | null> = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        iso: toIsoDate(viewMonth.year, viewMonth.month, day),
        day,
      });
    }
    return cells;
  }, [viewMonth.year, viewMonth.month]);

  const canGoPrevMonth =
    viewMonth.year > minCalendarMonth.year ||
    (viewMonth.year === minCalendarMonth.year && viewMonth.month > minCalendarMonth.month);

  const shiftMonth = (delta: number) => {
    setViewMonth((prev) => {
      const nextDate = new Date(prev.year, prev.month + delta, 1);
      const next = { year: nextDate.getFullYear(), month: nextDate.getMonth() };
      if (
        next.year < minCalendarMonth.year ||
        (next.year === minCalendarMonth.year && next.month < minCalendarMonth.month)
      ) {
        return prev;
      }
      return next;
    });
  };

  const handleDayClick = (iso: string) => {
    if (iso < todayIso) return;

    if (activeField === "departure" || !departureDate) {
      if (returnDate && iso > returnDate) {
        onDatesChange(iso, "");
      } else {
        onDatesChange(iso, returnDate);
      }
      setActiveField("return");
      return;
    }

    // Picking return date
    if (iso < departureDate) {
      // Intuitive Airbnb behavior: clicking an earlier day restarts the range at that day
      onDatesChange(iso, "");
      setActiveField("return");
      return;
    }

    onDatesChange(departureDate, iso);
    setActiveField("departure");
    setHoveredDate(null);
  };

  const previewEnd =
    returnDate ||
    (activeField === "return" && departureDate && hoveredDate && hoveredDate >= departureDate
      ? hoveredDate
      : "");

  const hasRangeError = Boolean(departureError || returnError);

  return (
    <div className="space-y-4">
      {/* 1. Editorial Destination Visual Card (Cox's Bazar Centerpiece) */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B8DFE8] drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
            {copy.destinationLabel}
          </span>
          <span className="text-[11px] font-medium text-[#D4E6F1]/85">
            {copy.destinationOnlyNote}
          </span>
        </div>

        <div
          aria-label={copy.destinationName}
          className="group relative mt-2 overflow-hidden rounded-2xl border border-[#9BD2E0]/45 bg-[#031522]/60 shadow-[0_12px_32px_rgba(2,10,18,0.42)] transition-all duration-300 hover:border-[#9BD2E0]/75"
        >
          <div className="relative h-36 w-full sm:h-40">
            <Image
              src="/images/hero-coxs-bazar.jpg"
              alt={copy.destinationName}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 540px"
              className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#03111c]/95 via-[#041826]/48 to-[#041826]/20" />

            {/* Top Badges */}
            <div className="absolute inset-x-3.5 top-3 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#9BD2E0]/40 bg-[#041826]/72 px-2.5 py-1 text-[11px] font-semibold text-[#D9EEF4] backdrop-blur-md">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#158A96] text-white">
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
                <span>{copy.destinationBadge}</span>
              </span>

              <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#041826]/58 px-2.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md">
                <MapPin className="h-3 w-3 text-[#9BD2E0]" />
                <span>{copy.destinationCoastTag}</span>
              </span>
            </div>

            {/* Bottom Editorial Title & Short Description */}
            <div className="absolute inset-x-3.5 bottom-3">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  {copy.destinationName}
                </h2>
                <span className="text-xs font-medium text-[#B8DFE8]">
                  {copy.destinationRegion}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#E2EFF5]/90">
                {copy.destinationDesc}
              </p>
            </div>
          </div>
        </div>

        {/* Non-selectable Upcoming Destinations Strip */}
        <div
          aria-label={copy.comingSoonLabel}
          className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]"
        >
          <span className="inline-flex items-center gap-1 font-medium text-white/60">
            <Lock className="h-3 w-3" />
            <span>{copy.comingSoonLabel}:</span>
          </span>
          {copy.comingSoonPlaces.map((place) => (
            <span
              key={place}
              aria-disabled="true"
              className="cursor-not-allowed rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 text-white/48 select-none"
            >
              {place}
            </span>
          ))}
        </div>
      </div>

      {/* 2. Luxury Date-Range Selector & Interactive Calendar */}
      <div className="pt-0.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#B8DFE8] drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
            {copy.datesSectionLabel} <span className="text-[#F28C52]">*</span>
          </span>

          {departureDate || returnDate ? (
            <button
              type="button"
              onClick={() => {
                onDatesChange("", "");
                setActiveField("departure");
                setHoveredDate(null);
              }}
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#B8DFE8] transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9BD2E0]/60"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{copy.clearDates}</span>
            </button>
          ) : (
            <span className="text-[11px] text-[#C4D7E5]">
              {activeField === "return" && departureDate
                ? copy.pickReturnHint
                : copy.pickDepartureHint}
            </span>
          )}
        </div>

        {/* Dual Split Date Summary Pills */}
        <div
          className={cn(
            "mt-2 grid grid-cols-2 overflow-hidden rounded-2xl border bg-[#031422]/55 backdrop-blur-md transition-colors",
            hasRangeError ? "border-[#FCA5A5]/65" : "border-white/22"
          )}
        >
          <button
            type="button"
            id="departureDateTrigger"
            onClick={() => setActiveField("departure")}
            aria-pressed={activeField === "departure"}
            className={cn(
              "flex cursor-pointer items-center gap-2.5 border-r border-white/15 px-3.5 py-2.5 text-left transition-colors focus:outline-none focus-visible:bg-white/10",
              activeField === "departure" ? "bg-white/12" : "hover:bg-white/6"
            )}
          >
            <CalendarIcon className="h-4 w-4 shrink-0 text-[#9BD2E0]" />
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#B8DFE8]">
                {copy.departureDateLabel}
              </span>
              <span
                className={cn(
                  "block truncate text-xs font-bold sm:text-sm",
                  departureDate ? "text-white" : "text-white/50"
                )}
              >
                {departureDate
                  ? formatTripDate(departureDate, locale)
                  : copy.selectDatePlaceholder}
              </span>
            </div>
          </button>

          <button
            type="button"
            id="returnDateTrigger"
            onClick={() => setActiveField(departureDate ? "return" : "departure")}
            aria-pressed={activeField === "return"}
            className={cn(
              "flex cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left transition-colors focus:outline-none focus-visible:bg-white/10",
              activeField === "return" ? "bg-white/12" : "hover:bg-white/6"
            )}
          >
            <CalendarIcon className="h-4 w-4 shrink-0 text-[#F28C52]" />
            <div className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#B8DFE8]">
                {copy.returnDateLabel}
              </span>
              <span
                className={cn(
                  "block truncate text-xs font-bold sm:text-sm",
                  returnDate ? "text-white" : "text-white/50"
                )}
              >
                {returnDate
                  ? formatTripDate(returnDate, locale)
                  : copy.selectDatePlaceholder}
              </span>
            </div>
          </button>
        </div>

        {/* Inline Validation Alerts */}
        {(departureError || returnError) && (
          <div className="mt-1.5 flex flex-col gap-0.5">
            {departureError ? (
              <p role="alert" className="text-xs font-medium text-[#FCA5A5]">
                {departureError}
              </p>
            ) : null}
            {returnError ? (
              <p role="alert" className="text-xs font-medium text-[#FCA5A5]">
                {returnError}
              </p>
            ) : null}
          </div>
        )}

        {/* Interactive Coastal Calendar Surface */}
        <div className="mt-2.5 rounded-2xl border border-white/18 bg-[#031422]/46 p-3 backdrop-blur-md sm:p-3.5">
          {/* Month Header Controls */}
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              disabled={!canGoPrevMonth}
              aria-label={copy.prevMonth}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white transition-colors hover:bg-white/18 disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="text-xs font-bold tracking-wide text-white sm:text-sm">
              {monthTitle}
            </span>

            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label={copy.nextMonth}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white transition-colors hover:bg-white/18"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-semibold uppercase tracking-wider text-[#B8DFE8]/75">
            {weekdayLabels.map((wd, idx) => (
              <span key={idx} className="py-1">
                {wd}
              </span>
            ))}
          </div>

          {/* Day Cells */}
          <div
            className="grid grid-cols-7 gap-y-1"
            onMouseLeave={() => setHoveredDate(null)}
          >
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <span key={`empty-${idx}`} aria-hidden="true" className="h-8 sm:h-9" />;
              }

              const isPast = Boolean(todayIso && cell.iso < todayIso);
              const isStart = cell.iso === departureDate;
              const isEnd = cell.iso === returnDate;
              const isRangeEndPreview = Boolean(!returnDate && previewEnd && cell.iso === previewEnd);
              const inRange = Boolean(
                departureDate &&
                  previewEnd &&
                  cell.iso > departureDate &&
                  cell.iso < previewEnd
              );
              const hasFullSpan = Boolean(departureDate && previewEnd && previewEnd > departureDate);

              return (
                <div
                  key={cell.iso}
                  className={cn(
                    "relative flex h-8 items-center justify-center sm:h-9",
                    inRange && "bg-[#9BD2E0]/20",
                    isStart && hasFullSpan && "rounded-l-full bg-[#9BD2E0]/20",
                    (isEnd || isRangeEndPreview) && hasFullSpan && "rounded-r-full bg-[#9BD2E0]/20"
                  )}
                >
                  <button
                    type="button"
                    disabled={isPast}
                    onClick={() => handleDayClick(cell.iso)}
                    onMouseEnter={() => {
                      if (!isPast) setHoveredDate(cell.iso);
                    }}
                    aria-label={`${formatTripDate(cell.iso, locale)}${isPast ? ` (${copy.unavailableLabel})` : ""}`}
                    aria-pressed={isStart || isEnd}
                    className={cn(
                      "font-mono-tabular relative z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9BD2E0] sm:h-9 sm:w-9",
                      isPast
                        ? "cursor-not-allowed text-white/25 line-through"
                        : isStart || isEnd
                          ? "bg-[#E06D3B] font-bold text-white shadow-[0_2px_10px_rgba(224,109,59,0.45)] ring-2 ring-white/45 dark:bg-[#F28C52] dark:text-[#07131F]"
                          : isRangeEndPreview
                            ? "border border-dashed border-[#F28C52] bg-[#E06D3B]/35 text-white"
                            : inRange
                              ? "text-white hover:bg-white/15"
                              : "text-white/90 hover:bg-white/15"
                    )}
                  >
                    {toLocaleDigits(cell.day, locale)}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Positive Duration Feedback Banner */}
        {durationDays !== null ? (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#9BD2E0]/38 bg-[#0B3C5D]/45 px-3.5 py-2 text-xs font-semibold text-[#E4F4F8] backdrop-blur-md">
            <span className="inline-flex items-center gap-2">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#158A96] text-white">
                <Check className="h-2.5 w-2.5" strokeWidth={3} />
              </span>
              <span>
                {copy.durationPreview
                  .replace("{days}", toLocaleDigits(durationDays, locale))
                  .replace("{nights}", toLocaleDigits(Math.max(0, durationDays - 1), locale))}
              </span>
            </span>
            <span className="hidden text-[11px] font-medium text-[#B8DFE8] sm:inline">
              {copy.rangeReadyHint}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
