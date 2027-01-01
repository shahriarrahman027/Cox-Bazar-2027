"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Info, Users, Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { WorkspaceTripBar } from "@/components/layout/WorkspaceTripBar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import { generateTripBudget } from "@/lib/tripGenerator";
import { cn, formatBdt, pickText, toLocaleDigits } from "@/lib/utils";

const BAR_COLORS = {
  ocean: "bg-[#0B3C5D] dark:bg-[#38BDF8]",
  navy: "bg-[#1E4E79] dark:bg-[#60A5FA]",
  sunset: "bg-[#E06D3B] dark:bg-[#F28C52]",
  turquoise: "bg-[#0D9488] dark:bg-[#2DD4BF]",
  sand: "bg-[#B88B4A] dark:bg-[#E6D5B8]",
  slate: "bg-[#64748B] dark:bg-[#94A3B8]",
} as const;

export default function BudgetPage() {
  const { locale, messages } = useLocale();
  const { activeTrip } = useTrips();
  const [viewMode, setViewMode] = useState<"group" | "perPerson">("group");

  const categories = useMemo(
    () => generateTripBudget(activeTrip),
    [activeTrip]
  );

  const divisor =
    viewMode === "group" ? 1 : Math.max(1, activeTrip.travelerCount);

  return (
    <>
      <PageHeader
        eyebrow={messages.budget.eyebrow}
        title={messages.budget.heading}
        description={messages.budget.subheading}
        breadcrumbLabel={messages.nav.budget}
        badgeLabel={messages.budget.estimatedTag}
        badgeVariant="target"
      />

      <WorkspaceTripBar />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-3xl bg-[#081B2E] p-7 text-white shadow-lg dark:border dark:border-white/10 dark:bg-[#0D1F31] lg:col-span-5">
            <StatusBadge
              label={messages.budget.estimatedTag}
              variant="target"
              className="border-[#2DD4BF]/40 bg-[#2DD4BF]/15 text-[#5EEAD4]"
            />

            <div className="mt-6 space-y-5 border-b border-white/12 pb-6">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#9BB0C5]">
                  {messages.budget.totalLabel}
                </p>
                <p className="font-mono-tabular mt-1 text-4xl font-bold text-white sm:text-5xl">
                  {formatBdt(activeTrip.totalBudgetBdt, locale)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#9BB0C5]">
                  {messages.budget.perPersonLabel} (
                  {toLocaleDigits(activeTrip.travelerCount, locale)}{" "}
                  {locale === "bn" ? "জন" : "Travelers"})
                </p>
                <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#F9AD7F]">
                  {formatBdt(activeTrip.perPersonBudgetBdt, locale)}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-[#CBD5E1]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#5EEAD4]" />
              <p>{messages.budget.disclaimer}</p>
            </div>
          </div>

          <div className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8 lg:col-span-7">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#0B3C5D]/10 pb-4 dark:border-white/10">
              <h2 className="text-lg font-bold text-[#081B2E] dark:text-white">
                {locale === "bn" ? "খাতভিত্তিক লক্ষ্য বিভাজন" : "Category Allocation"}
              </h2>

              <div className="inline-flex rounded-full border border-[#0B3C5D]/12 bg-[#FAF8F4] p-1 dark:border-white/12 dark:bg-[#07131F]">
                <button
                  type="button"
                  onClick={() => setViewMode("group")}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all",
                    viewMode === "group"
                      ? "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                      : "text-[#43566B] dark:text-[#9BB0C5]"
                  )}
                >
                  <Wallet className="h-3.5 w-3.5" />
                  <span>
                    {locale === "bn"
                      ? `মোট (${toLocaleDigits(activeTrip.travelerCount, "bn")} জন)`
                      : `Total (${activeTrip.travelerCount})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("perPerson")}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all",
                    viewMode === "perPerson"
                      ? "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                      : "text-[#43566B] dark:text-[#9BB0C5]"
                  )}
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>{locale === "bn" ? "জনপ্রতি (১ জন)" : "Per Person"}</span>
                </button>
              </div>
            </div>

            <div className="space-y-5">
              {categories.map((cat, idx) => {
                const shownAmount = Math.round(cat.estimatedAmountBdt / divisor);
                return (
                  <div key={cat.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#081B2E] dark:text-white sm:text-base">
                          {pickText(cat.label, locale)}
                        </h3>
                        <p className="text-xs text-[#43566B] dark:text-[#9BB0C5]">
                          {pickText(cat.description, locale)}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="font-mono-tabular text-sm font-bold text-[#081B2E] dark:text-white sm:text-base">
                          {formatBdt(shownAmount, locale)}
                        </span>
                        <span className="font-mono-tabular ml-2 text-xs text-[#64748B] dark:text-[#8297ad]">
                          ({toLocaleDigits(cat.sharePercent, locale)}%)
                        </span>
                      </div>
                    </div>

                    <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#0B3C5D]/8 dark:bg-white/10">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${cat.sharePercent}%` }}
                        transition={{ duration: 0.6, delay: idx * 0.04 }}
                        className={`h-full rounded-full ${BAR_COLORS[cat.colorToken]}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <section className="mt-10 overflow-hidden rounded-3xl border border-[#0B3C5D]/10 bg-white shadow-xs dark:border-white/10 dark:bg-[#0D1F31]">
          <div className="border-b border-[#0B3C5D]/10 px-6 py-4 dark:border-white/10">
            <h2 className="text-base font-bold text-[#081B2E] dark:text-white">
              {locale === "bn"
                ? "বিস্তারিত প্রাক্কলিত বাজেট সারণি"
                : "Detailed Target Budget Table"}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F4] text-xs uppercase text-[#43566B] dark:bg-[#07131F] dark:text-[#9BB0C5]">
                <tr>
                  <th className="px-6 py-3.5">{locale === "bn" ? "খাত" : "Category"}</th>
                  <th className="px-6 py-3.5">{locale === "bn" ? "বিবরণ" : "Scope"}</th>
                  <th className="px-6 py-3.5 text-right">{locale === "bn" ? "অনুপাত" : "Share"}</th>
                  <th className="px-6 py-3.5 text-right">{locale === "bn" ? "জনপ্রতি" : "Per Person"}</th>
                  <th className="px-6 py-3.5 text-right">{locale === "bn" ? "মোট লক্ষ্য" : "Group Target"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0B3C5D]/8 dark:divide-white/8">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#FAF8F4]/60 dark:hover:bg-white/3">
                    <td className="px-6 py-4 font-semibold text-[#081B2E] dark:text-white">
                      {pickText(cat.label, locale)}
                    </td>
                    <td className="px-6 py-4 text-xs text-[#43566B] dark:text-[#B1C2D4]">
                      {pickText(cat.description, locale)}
                    </td>
                    <td className="font-mono-tabular px-6 py-4 text-right text-[#43566B] dark:text-[#B1C2D4]">
                      {toLocaleDigits(cat.sharePercent, locale)}%
                    </td>
                    <td className="font-mono-tabular px-6 py-4 text-right text-[#081B2E] dark:text-white">
                      {formatBdt(
                        Math.round(
                          cat.estimatedAmountBdt /
                            Math.max(1, activeTrip.travelerCount)
                        ),
                        locale
                      )}
                    </td>
                    <td className="font-mono-tabular px-6 py-4 text-right font-bold text-[#081B2E] dark:text-white">
                      {formatBdt(cat.estimatedAmountBdt, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
