"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { Reveal } from "@/components/ui/MotionPrimitives";
import { COXS_BAZAR_CONFIG } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { pickText } from "@/lib/utils";

export function DestinationShowcase() {
  const { locale, messages } = useLocale();
  const spots = COXS_BAZAR_CONFIG.attractions.slice(0, 4);

  return (
    <section className="bg-[#FAF8F4] py-16 dark:bg-[#07131F] sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#0D9488] dark:text-[#2DD4BF]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E06D3B]" />
                {messages.destinations.eyebrow}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#081B2E] dark:text-white sm:text-3xl">
                {messages.destinations.heading}
              </h2>
            </div>

            <Link
              href="/plan"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#E06D3B] transition-colors hover:text-[#c85a2a] dark:text-[#F28C52]"
            >
              <span>{messages.hero.primaryCta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {spots.map((spot, idx) => (
            <Reveal key={spot.id} delay={idx * 0.05}>
              <Link
                href="/plan"
                className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-[#081B2E] shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <Image
                  src={spot.image}
                  alt={pickText(spot.imageAlt, locale)}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#061524]/90 via-[#061524]/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5EEAD4]">
                    <MapPin className="h-3 w-3" />
                    {pickText(spot.region, locale)}
                  </p>
                  <h3 className="mt-1 text-lg font-bold">
                    {pickText(spot.name, locale)}
                  </h3>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
