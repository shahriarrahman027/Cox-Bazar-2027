"use client";

import React from "react";
import { Calendar, CheckCircle2 } from "lucide-react";
import { Reveal } from "@/components/ui/MotionPrimitives";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ITINERARY_PREVIEW } from "@/data/mockTripData";
import { useLocale } from "@/hooks/useLocale";
import { pickText } from "@/lib/utils";

export function ItineraryPreview() {
  const { locale, messages } = useLocale();

  return (
    <section id="itinerary" className="py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Sticky Header Column */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <Reveal>
                <SectionHeader
                  eyebrow={messages.itinerary.eyebrow}
                  heading={messages.itinerary.heading}
                  subheading={messages.itinerary.subheading}
                />
                <div className="mt-6 rounded-2xl border border-[#0B3C5D]/10 bg-[#EDF5F9] p-4 text-xs leading-relaxed text-[#0B3C5D] dark:border-white/10 dark:bg-[#0D1F31] dark:text-[#B1C2D4]">
                  {messages.itinerary.phaseNote}
                </div>
              </Reveal>
            </div>
          </div>

          {/* Timeline Column */}
          <div className="lg:col-span-7">
            <div className="relative space-y-6 before:absolute before:bottom-6 before:left-5 before:top-6 before:w-px before:bg-[#0B3C5D]/15 dark:before:bg-white/15 sm:before:left-6">
              {ITINERARY_PREVIEW.map((day, idx) => (
                <Reveal key={day.dayNumber} delay={idx * 0.06}>
                  <article className="relative pl-14 sm:pl-16">
                    {/* Node */}
                    <span className="absolute left-2.5 top-6 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#0D9488] bg-[#FAF8F4] dark:border-[#2DD4BF] dark:bg-[#07131F] sm:left-3.5">
                      <span className="h-2 w-2 rounded-full bg-[#E06D3B] dark:bg-[#F28C52]" />
                    </span>

                    <div className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs transition-shadow hover:shadow-md dark:border-white/10 dark:bg-[#0D1F31]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="rounded-lg bg-[#0B3C5D] px-2.5 py-1 text-xs font-bold text-white dark:bg-[#163654] dark:text-[#7DD3FC]">
                            {pickText(day.dayLabel, locale)}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#43566B] dark:text-[#9BB0C5]">
                            <Calendar className="h-3.5 w-3.5" />
                            {pickText(day.dateLabel, locale)}
                          </span>
                        </div>
                        <StatusBadge
                          label={messages.itinerary.statusBadge}
                          variant="tentative"
                        />
                      </div>

                      <h3 className="mt-4 text-lg font-bold text-[#081B2E] dark:text-[#F3F7FB] sm:text-xl">
                        {pickText(day.title, locale)}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                        {pickText(day.summary, locale)}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {day.keyStops.map((stop, stopIdx) => (
                          <span
                            key={stopIdx}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF8F4] px-3 py-1 text-xs font-medium text-[#081B2E] ring-1 ring-[#0B3C5D]/10 dark:bg-[#07131F] dark:text-[#D5E1EC] dark:ring-white/10"
                          >
                            <CheckCircle2 className="h-3 w-3 text-[#0D9488] dark:text-[#2DD4BF]" />
                            {pickText(stop, locale)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
