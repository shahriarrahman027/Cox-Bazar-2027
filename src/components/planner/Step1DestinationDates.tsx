"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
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

  const weekdayLabels = useMemo(() => {
    const fmt = new Intl.DateTimeFormat(localeCode, { weekday: "narrow" });
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2027, 0, 3 + i)));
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

    if (iso < departureDate) {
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
    <div className="space-y-3">
      {/* 1. Compact Destination Selection Tile */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-white/85">
            {copy.destinationLabel}
          </span>
          <span className="text-[10px] text-white/55">{copy.destinationOnlyNote}</span>
        </div>

        <div
          aria-label={copy.destinationName}
          className="group mt-1.5 flex items-center gap-3 rounded-xl border border-[#9BD2E0]/45 bg-white/8 p-2 transition-colors hover:border-[#9BD2E0]/75"
        >
          <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg">
            <Image
              src="/images/hero-coxs-bazar.jpg"
              alt={copy.destinationName}
              fill
              priority
              sizes="80px"
              className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-bold text-white">{copy.destinationName}</p>
              <span className="shrink-0 rounded-full bg-[#158A96]/30 px-1.5 py-0.5 text-[9px] font-semibold text-[#CBEAF0]">
                {copy.destinationCoastTag}
              </span>
            </div>
            <p className="truncate text-[11px] text-white/65">{copy.destinationRegion}</p>
          </div>

          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#158A96] text-white">
            <Check className="h-3 w-3" strokeWidth={2.8} />
          </span>
        </div>

        {/* Non-selectable Upcoming Destinations */}
        <p
          aria-label={copy.comingSoonLabel}
          className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] text-white/45"
        >
          <span className="inline-flex items-center gap-1">
            <Lock className="h-2.5 w-2.5" />
            <span>{copy.comingSoonLabel}:</span>
          </span>
          {copy.comingSoonPlaces.map((place, idx) => (
            <span key={place} aria-disabled="true" className="select-none">
              {place}
              {idx < copy.comingSoonPlaces.length - 1 ? " ·" : ""}
            </span>
          ))}
        </p>
      </div>

      {/* 2. Slim Date-Range Selector & Minimalist Calendar */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-white/85">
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
              className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#B8DFE8] transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9BD2E0]/60"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>{copy.clearDates}</span>
            </button>
          ) : (
            <span className="text-[10px] text-white/60">
              {activeField === "return" && departureDate
                ? copy.pickReturnHint
                : copy.pickDepartureHint}
            </span>
          )}
        </div>

        {/* Compact Departure / Return Split Bar */}
        <div
          className={cn(
            "mt-1.5 grid grid-cols-2 overflow-hidden rounded-xl border bg-[#031422]/45 transition-colors",
            hasRangeError ? "border-[#FCA5A5]/65" : "border-white/20"
          )}
        >
          <button
            type="button"
            id="departureDateTrigger"
            onClick={() => setActiveField("departure")}
            aria-pressed={activeField === "departure"}
            className={cn(
              "flex min-h-10 cursor-pointer items-center gap-2 border-r border-white/12 px-2.5 py-1.5 text-left transition-colors focus:outline-none focus-visible:bg-white/10",
              activeField === "departure" ? "bg-white/12" : "hover:bg-white/6"
            )}
          >
            <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-[#9BD2E0]" />
            <div className="min-w-0">
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-white/60">
                {copy.departureDateLabel}
              </span>
              <span
                className={cn(
                  "block truncate text-xs font-semibold",
                  departureDate ? "text-white" : "text-white/45"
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
              "flex min-h-10 cursor-pointer items-center gap-2 px-2.5 py-1.5 text-left transition-colors focus:outline-none focus-visible:bg-white/10",
              activeField === "return" ? "bg-white/12" : "hover:bg-white/6"
            )}
          >
            <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-[#F28C52]" />
            <div className="min-w-0">
              <span className="block text-[9px] font-semibold uppercase tracking-wider text-white/60">
                {copy.returnDateLabel}
              </span>
              <span
                className={cn(
                  "block truncate text-xs font-semibold",
                  returnDate ? "text-white" : "text-white/45"
                )}
              >
                {returnDate
                  ? formatTripDate(returnDate, locale)
                  : copy.selectDatePlaceholder}
              </span>
            </div>
          </button>
        </div>

        {(departureError || returnError) && (
          <div className="mt-1 flex flex-col gap-0.5">
            {departureError ? (
              <p role="alert" className="text-[11px] font-medium text-[#FCA5A5]">
                {departureError}
              </p>
            ) : null}
            {returnError ? (
              <p role="alert" className="text-[11px] font-medium text-[#FCA5A5]">
                {returnError}
              </p>
            ) : null}
          </div>
        )}

        {/* Compact Month Calendar */}
        <div className="mt-1.5 rounded-xl border border-white/15 bg-[#031422]/38 px-2 py-2">
          <div className="mb-1 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              disabled={!canGoPrevMonth}
              aria-label={copy.prevMonth}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-25"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <span className="text-xs font-semibold text-white">{monthTitle}</span>

            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label={copy.nextMonth}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/12"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mb-0.5 grid grid-cols-7 text-center text-[10px] font-medium text-white/50">
            {weekdayLabels.map((wd, idx) => (
              <span key={idx} className="py-0.5">
                {wd}
              </span>
            ))}
          </div>

          <div
            className="grid grid-cols-7 gap-y-0.5"
            onMouseLeave={() => setHoveredDate(null)}
          >
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <span key={`empty-${idx}`} aria-hidden="true" className="h-7" />;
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
                    "relative flex h-7 items-center justify-center",
                    inRange && "bg-[#9BD2E0]/18",
                    isStart && hasFullSpan && "rounded-l-full bg-[#9BD2E0]/18",
                    (isEnd || isRangeEndPreview) && hasFullSpan && "rounded-r-full bg-[#9BD2E0]/18"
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
                      "font-mono-tabular relative z-10 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[11px] font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9BD2E0]",
                      isPast
                        ? "cursor-not-allowed text-white/25 line-through"
                        : isStart || isEnd
                          ? "bg-[#E06D3B] font-bold text-white shadow-xs dark:bg-[#F28C52] dark:text-[#07131F]"
                          : isRangeEndPreview
                            ? "border border-dashed border-[#F28C52] bg-[#E06D3B]/30 text-white"
                            : inRange
                              ? "text-white hover:bg-white/14"
                              : "text-white/88 hover:bg-white/14"
                    )}
                  >
                    {toLocaleDigits(cell.day, locale)}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Concise Duration Pill */}
        {durationDays !== null ? (
          <div className="mt-1.5 flex items-center gap-1.5 rounded-lg border border-[#9BD2E0]/30 bg-[#0B3C5D]/40 px-2.5 py-1 text-[11px] font-medium text-[#D9EEF4]">
            <Check className="h-3 w-3 shrink-0 text-[#5EEAD4]" />
            <span>
              {copy.durationPreview
                .replace("{days}", toLocaleDigits(durationDays, locale))
                .replace("{nights}", toLocaleDigits(Math.max(0, durationDays - 1), locale))}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
