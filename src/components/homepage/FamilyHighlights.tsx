"use client";

import React from "react";
import { Compass, Heart, Sun, Train } from "lucide-react";
import { Reveal } from "@/components/ui/MotionPrimitives";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { FAMILY_HIGHLIGHTS } from "@/data/mockTripData";
import { useLocale } from "@/hooks/useLocale";
import { pickText } from "@/lib/utils";

const ICONS = {
  heart: Heart,
  train: Train,
  sun: Sun,
  compass: Compass,
};

export function FamilyHighlights() {
  const { locale, messages } = useLocale();

  return (
    <section
      id="highlights"
      className="border-t border-[#0B3C5D]/8 bg-[#EDF5F9]/65 py-20 dark:border-white/8 dark:bg-[#0A1B2B] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeader
            align="center"
            eyebrow={messages.highlights.eyebrow}
            heading={messages.highlights.heading}
            subheading={messages.highlights.subheading}
          />
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {FAMILY_HIGHLIGHTS.map((item, idx) => {
            const Icon = ICONS[item.iconName];
            return (
              <Reveal key={item.id} delay={idx * 0.06}>
                <article className="flex h-full flex-col justify-between rounded-2xl border border-[#0B3C5D]/10 bg-white p-7 shadow-xs transition-all duration-300 hover:shadow-md dark:border-white/10 dark:bg-[#0D1F31]">
                  <div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D9488]/12 text-[#0D9488] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="rounded-full bg-[#FAF8F4] px-3 py-1 text-xs font-medium text-[#43566B] ring-1 ring-[#0B3C5D]/10 dark:bg-[#07131F] dark:text-[#9BB0C5] dark:ring-white/10">
                        {pickText(item.tag, locale)}
                      </span>
                    </div>

                    <h3 className="mt-5 text-xl font-bold text-[#081B2E] dark:text-[#F3F7FB]">
                      {pickText(item.title, locale)}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                      {pickText(item.description, locale)}
                    </p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
