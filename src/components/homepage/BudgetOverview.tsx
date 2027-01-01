"use client";

import React from "react";
import { motion } from "framer-motion";
import { Info } from "lucide-react";
import { Reveal } from "@/components/ui/MotionPrimitives";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { BUDGET_CATEGORIES, TRIP_METADATA } from "@/data/mockTripData";
import { useLocale } from "@/hooks/useLocale";
import { formatBdt, pickText, toLocaleDigits } from "@/lib/utils";

const BAR_COLORS = {
  ocean: "bg-[#0B3C5D] dark:bg-[#38BDF8]",
  navy: "bg-[#1E4E79] dark:bg-[#60A5FA]",
  sunset: "bg-[#E06D3B] dark:bg-[#F28C52]",
  turquoise: "bg-[#0D9488] dark:bg-[#2DD4BF]",
  sand: "bg-[#B88B4A] dark:bg-[#E6D5B8]",
  slate: "bg-[#64748B] dark:bg-[#94A3B8]",
} as const;

export function BudgetOverview() {
  const { locale, messages } = useLocale();

  return (
    <section
      id="budget"
      className="border-y border-[#0B3C5D]/8 bg-[#F3ECE1]/55 py-20 dark:border-white/8 dark:bg-[#0A1B2B] sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeader
            eyebrow={messages.budget.eyebrow}
            heading={messages.budget.heading}
            subheading={messages.budget.subheading}
          />
        </Reveal>

        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          {/* Summary Target Card */}
          <Reveal className="lg:col-span-5">
            <div className="flex h-full flex-col justify-between rounded-3xl bg-[#081B2E] p-7 text-white shadow-lg dark:border dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
              <div>
                <StatusBadge
                  label={messages.budget.estimatedTag}
                  variant="target"
                  className="border-[#2DD4BF]/40 bg-[#2DD4BF]/15 text-[#5EEAD4]"
                />

                <div className="mt-6 grid grid-cols-1 gap-6 border-b border-white/12 pb-6 sm:grid-cols-2 lg:grid-cols-1">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-[#9BB0C5]">
                      {messages.budget.totalLabel}
                    </p>
                    <p className="font-mono-tabular mt-1.5 text-4xl font-bold text-white sm:text-5xl">
                      {formatBdt(TRIP_METADATA.totalTargetBudgetBdt, locale)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-[#9BB0C5]">
                      {messages.budget.perPersonLabel} (
                      {toLocaleDigits(TRIP_METADATA.memberCount, locale)}{" "}
                      {locale === "bn" ? "জন" : "Members"})
                    </p>
                    <p className="font-mono-tabular mt-1.5 text-2xl font-bold text-[#F9AD7F] sm:text-3xl">
                      {formatBdt(TRIP_METADATA.targetPerPersonBdt, locale)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-[#CBD5E1]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#5EEAD4]" />
                <p>{messages.budget.disclaimer}</p>
              </div>
            </div>
          </Reveal>

          {/* Breakdown List */}
          <Reveal delay={0.08} className="lg:col-span-7">
            <div className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
              <div className="space-y-5">
                {BUDGET_CATEGORIES.map((cat, idx) => (
                  <div key={cat.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#081B2E] dark:text-[#F3F7FB] sm:text-base">
                          {pickText(cat.label, locale)}
                        </h3>
                        <p className="text-xs text-[#43566B] dark:text-[#9BB0C5]">
                          {pickText(cat.description, locale)}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-mono-tabular text-sm font-bold text-[#081B2E] dark:text-white sm:text-base">
                          {formatBdt(cat.estimatedAmountBdt, locale)}
                        </span>
                        <span className="font-mono-tabular ml-2 text-xs text-[#64748B] dark:text-[#8297ad]">
                          ({toLocaleDigits(cat.sharePercent, locale)}%)
                        </span>
                      </div>
                    </div>

                    <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#0B3C5D]/8 dark:bg-white/10">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${cat.sharePercent}%` }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{
                          duration: 0.7,
                          delay: idx * 0.05,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`h-full rounded-full ${BAR_COLORS[cat.colorToken]}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
