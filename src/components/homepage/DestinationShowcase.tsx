"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { Reveal } from "@/components/ui/MotionPrimitives";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DESTINATIONS_CATALOG } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { pickText } from "@/lib/utils";

export function DestinationShowcase() {
  const { locale, messages } = useLocale();

  return (
    <section className="border-y border-[#0B3C5D]/8 bg-[#F3ECE1]/55 py-20 dark:border-white/8 dark:bg-[#0A1B2B] sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeader
            eyebrow={messages.destinations.eyebrow}
            heading={messages.destinations.heading}
            subheading={messages.destinations.subheading}
          />
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {DESTINATIONS_CATALOG.map((dest, idx) => {
            const isAvailable = dest.status === "available";
            return (
              <Reveal key={dest.id} delay={idx * 0.05}>
                <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#0B3C5D]/10 bg-white shadow-xs transition-all hover:shadow-md dark:border-white/10 dark:bg-[#0D1F31]">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#081B2E]">
                    <Image
                      src={dest.heroImage}
                      alt={pickText(dest.heroAlt, locale)}
                      fill
                      sizes="(max-width: 768px) 100vw, 25vw"
                      className={`object-cover ${!isAvailable ? "opacity-75 grayscale-[25%]" : ""}`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#081B2E]/75 via-transparent to-transparent" />
                    <div className="absolute left-3 top-3">
                      <StatusBadge
                        label={
                          isAvailable
                            ? locale === "bn"
                              ? "সক্রিয় গন্তব্য"
                              : "Available Now"
                            : locale === "bn"
                              ? "শীঘ্রই আসছে"
                              : "Coming Soon"
                        }
                        variant={isAvailable ? "target" : "tentative"}
                        className="bg-white/92 dark:bg-[#081B2E]/90"
                      />
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0D9488] dark:text-[#2DD4BF]">
                        {pickText(dest.region, locale)}
                      </p>
                      <h3 className="mt-1 text-lg font-bold text-[#081B2E] dark:text-white">
                        {pickText(dest.name, locale)}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                        {pickText(dest.description, locale)}
                      </p>
                    </div>

                    <div className="mt-5 border-t border-[#0B3C5D]/8 pt-4 dark:border-white/10">
                      {isAvailable ? (
                        <Link
                          href={`/plan?destination=${dest.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E06D3B] hover:underline dark:text-[#F28C52]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            {locale === "bn"
                              ? "এই গন্তব্যে ট্রিপ তৈরি করুন"
                              : "Plan trip here"}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#8297ad]">
                          <Clock className="h-3.5 w-3.5" />
                          {locale === "bn"
                            ? "রোডম্যাপে যুক্ত"
                            : "Queued in roadmap"}
                        </span>
                      )}
                    </div>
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
