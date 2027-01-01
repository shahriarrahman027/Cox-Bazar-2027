"use client";

import React, { useMemo, useState } from "react";
import {
  BedDouble,
  Calendar,
  Clock,
  Coffee,
  Compass,
  MapPin,
  Train,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { WorkspaceTripBar } from "@/components/layout/WorkspaceTripBar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getDestinationConfig } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import { generateTripItinerary } from "@/lib/tripGenerator";
import { cn, pickText } from "@/lib/utils";
import type { GeneratedItinerarySlot } from "@/types/trip";

const SLOT_ICONS: Record<
  GeneratedItinerarySlot["type"],
  React.ComponentType<{ className?: string }>
> = {
  transit: Train,
  sightseeing: Compass,
  meal: Coffee,
  rest: BedDouble,
  stay: BedDouble,
};

const SLOT_LABELS: Record<
  GeneratedItinerarySlot["type"],
  { bn: string; en: string }
> = {
  transit: { bn: "যাত্রা", en: "Transit" },
  sightseeing: { bn: "ভ্রমণ", en: "Sightseeing" },
  meal: { bn: "খাবার বিরতি", en: "Meal Break" },
  rest: { bn: "বিশ্রাম", en: "Rest Period" },
  stay: { bn: "অবস্থান / চেক-ইন", en: "Stay / Check-in" },
};

export default function ItineraryPage() {
  const { locale, messages } = useLocale();
  const { activeTrip } = useTrips();
  const dest = getDestinationConfig(activeTrip.destinationId);

  const days = useMemo(
    () => generateTripItinerary(activeTrip, dest),
    [activeTrip, dest]
  );

  const [selectedDay, setSelectedDay] = useState<number | "all">("all");
  const visibleDays =
    selectedDay === "all"
      ? days
      : days.filter((d) => d.dayNumber === selectedDay);

  return (
    <>
      <PageHeader
        eyebrow={messages.itinerary.eyebrow}
        title={messages.itinerary.heading}
        description={messages.itinerary.subheading}
        breadcrumbLabel={messages.nav.itinerary}
        badgeLabel={messages.itinerary.statusBadge}
        badgeVariant="tentative"
      />

      <WorkspaceTripBar />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0B3C5D]/10 pb-6 dark:border-white/10">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedDay("all")}
              className={cn(
                "cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm",
                selectedDay === "all"
                  ? "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                  : "border border-[#0B3C5D]/15 bg-white text-[#43566B] hover:text-[#081B2E] dark:border-white/15 dark:bg-[#0D1F31] dark:text-[#B1C2D4]"
              )}
            >
              {locale === "bn" ? "সকল দিন" : "All Days"}
            </button>
            {days.map((day) => (
              <button
                key={day.dayNumber}
                type="button"
                onClick={() => setSelectedDay(day.dayNumber)}
                className={cn(
                  "cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm",
                  selectedDay === day.dayNumber
                    ? "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                    : "border border-[#0B3C5D]/15 bg-white text-[#43566B] hover:text-[#081B2E] dark:border-white/15 dark:bg-[#0D1F31] dark:text-[#B1C2D4]"
                )}
              >
                {pickText(day.dayLabel, locale)}
              </button>
            ))}
          </div>

          <p className="text-xs text-[#43566B] dark:text-[#9BB0C5]">
            {messages.itinerary.phaseNote}
          </p>
        </div>

        <div className="mt-10 space-y-10">
          {visibleDays.map((day) => (
            <section
              key={day.dayNumber}
              className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#0B3C5D]/10 pb-5 dark:border-white/10">
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-[#0B3C5D] px-3 py-1 text-xs font-bold text-white dark:bg-[#163654] dark:text-[#7DD3FC]">
                      {pickText(day.dayLabel, locale)}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#43566B] dark:text-[#9BB0C5]">
                      <Calendar className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                      {pickText(day.dateLabel, locale)}
                    </span>
                  </div>
                  <h2 className="mt-3 text-xl font-bold text-[#081B2E] dark:text-white sm:text-2xl">
                    {pickText(day.title, locale)}
                  </h2>
                  <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                    {pickText(day.summary, locale)}
                  </p>
                </div>

                <StatusBadge
                  label={messages.itinerary.statusBadge}
                  variant="tentative"
                />
              </div>

              <div className="relative mt-6 space-y-5 before:absolute before:bottom-4 before:left-4 before:top-4 before:w-px before:bg-[#0B3C5D]/15 dark:before:bg-white/15">
                {day.slots.map((slot) => {
                  const Icon = SLOT_ICONS[slot.type];
                  return (
                    <div key={slot.id} className="relative pl-12">
                      <span className="absolute left-1.5 top-4 flex h-6 w-6 items-center justify-center rounded-full border border-[#0D9488]/40 bg-[#EDF5F9] text-[#0D9488] dark:border-[#2DD4BF]/40 dark:bg-[#07131F] dark:text-[#2DD4BF]">
                        <Icon className="h-3.5 w-3.5" />
                      </span>

                      <div className="rounded-2xl border border-[#0B3C5D]/8 bg-[#FAF8F4] p-4 dark:border-white/8 dark:bg-[#07131F] sm:p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E06D3B] dark:text-[#F28C52]">
                            <Clock className="h-3.5 w-3.5" />
                            {pickText(slot.timeRange, locale)}
                          </span>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#43566B] ring-1 ring-[#0B3C5D]/10 dark:bg-[#0D1F31] dark:text-[#B1C2D4] dark:ring-white/10">
                            {pickText(SLOT_LABELS[slot.type], locale)}
                          </span>
                        </div>

                        <h3 className="mt-2 text-base font-bold text-[#081B2E] dark:text-white">
                          {pickText(slot.title, locale)}
                        </h3>
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#0B3C5D] dark:text-[#7DD3FC]">
                          <MapPin className="h-3.5 w-3.5" />
                          {pickText(slot.location, locale)}
                        </p>
                        <p className="mt-2 text-sm leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                          {pickText(slot.notes, locale)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
