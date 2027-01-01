"use client";

import React from "react";
import Image from "next/image";
import { Clock, MapPin } from "lucide-react";
import { Reveal } from "@/components/ui/MotionPrimitives";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FEATURED_DESTINATIONS } from "@/data/mockTripData";
import { useLocale } from "@/hooks/useLocale";
import { pickText } from "@/lib/utils";

export function FeaturedDestinations() {
  const { locale, messages } = useLocale();

  return (
    <section
      id="destinations"
      className="border-y border-[#0B3C5D]/8 bg-[#F3ECE1]/55 py-20 dark:border-white/8 dark:bg-[#0A1B2B] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <Reveal>
            <SectionHeader
              eyebrow={messages.destinations.eyebrow}
              heading={messages.destinations.heading}
              subheading={messages.destinations.subheading}
            />
          </Reveal>
          <Reveal delay={0.1}>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#0B3C5D]/12 bg-white/80 px-4 py-2 text-xs font-medium text-[#43566B] dark:border-white/12 dark:bg-[#0D1F31] dark:text-[#B1C2D4]">
              <MapPin className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
              <span>{messages.destinations.phaseNote}</span>
            </p>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {FEATURED_DESTINATIONS.map((dest, idx) => (
            <Reveal key={dest.id} delay={idx * 0.07}>
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#0B3C5D]/10 bg-white shadow-xs transition-all duration-300 hover:shadow-lg dark:border-white/10 dark:bg-[#0D1F31]">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#081B2E]">
                  <Image
                    src={dest.image}
                    alt={pickText(dest.imageAlt, locale)}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#081B2E]/65 via-transparent to-transparent" />
                  <div className="absolute left-4 top-4">
                    <StatusBadge
                      label={messages.destinations.statusTentative}
                      variant="tentative"
                      className="bg-white/90 backdrop-blur-xs dark:bg-[#081B2E]/85"
                    />
                  </div>
                  <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-xs font-medium text-white/95">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#5EEAD4]" />
                      {pickText(dest.region, locale)}
                    </span>
                    <span className="rounded-full bg-[#081B2E]/60 px-2.5 py-0.5 backdrop-blur-xs">
                      {pickText(dest.distanceNote, locale)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h3 className="text-xl font-bold text-[#081B2E] dark:text-[#F3F7FB]">
                      {pickText(dest.name, locale)}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                      {pickText(dest.summary, locale)}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center gap-2 border-t border-[#0B3C5D]/8 pt-4 text-xs text-[#43566B] dark:border-white/10 dark:text-[#9BB0C5]">
                    <Clock className="h-3.5 w-3.5 text-[#E06D3B] dark:text-[#F28C52]" />
                    <span className="font-semibold">
                      {messages.destinations.bestTimeLabel}:
                    </span>
                    <span>{pickText(dest.bestTime, locale)}</span>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
