"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, MapPin } from "lucide-react";
import { Reveal } from "@/components/ui/MotionPrimitives";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { COXS_BAZAR_CONFIG } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { pickText } from "@/lib/utils";

export function DestinationShowcase() {
  const { locale, messages } = useLocale();
  const featuredSpots = COXS_BAZAR_CONFIG.attractions.slice(0, 4);

  return (
    <section className="border-y border-[#0B3C5D]/8 bg-[#F3ECE1]/55 py-20 dark:border-white/8 dark:bg-[#0A1B2B] sm:py-24">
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
            <Link
              href="/plan"
              className="inline-flex items-center gap-2 rounded-full bg-[#E06D3B] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#cc5d2d]"
            >
              <span>{messages.hero.primaryCta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {featuredSpots.map((spot, idx) => (
            <Reveal key={spot.id} delay={idx * 0.05}>
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#0B3C5D]/10 bg-white shadow-xs transition-all hover:shadow-md dark:border-white/10 dark:bg-[#0D1F31]">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#081B2E]">
                  <Image
                    src={spot.image}
                    alt={pickText(spot.imageAlt, locale)}
                    fill
                    sizes="(max-width: 768px) 100vw, 25vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#081B2E]/75 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-white">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <MapPin className="h-3 w-3 text-[#5EEAD4]" />
                      {pickText(spot.region, locale)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="text-base font-bold text-[#081B2E] dark:text-white">
                      {pickText(spot.name, locale)}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                      {pickText(spot.summary, locale)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-1.5 border-t border-[#0B3C5D]/8 pt-3 text-[11px] text-[#43566B] dark:border-white/10 dark:text-[#9BB0C5]">
                    <Clock className="h-3.5 w-3.5 text-[#E06D3B]" />
                    <span>{pickText(spot.bestTime, locale)}</span>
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
