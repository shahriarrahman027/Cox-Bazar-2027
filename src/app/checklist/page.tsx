"use client";

import React, { useMemo, useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { WorkspaceTripBar } from "@/components/layout/WorkspaceTripBar";
import { useChecklist } from "@/hooks/useChecklist";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import { generateTripChecklist } from "@/lib/tripGenerator";
import { cn, pickText, toLocaleDigits } from "@/lib/utils";
import type { ChecklistCategoryKey } from "@/types/trip";

const CATEGORY_LABELS: Record<
  ChecklistCategoryKey,
  { bn: string; en: string }
> = {
  documents: { bn: "গুরুত্বপূর্ণ কাগজপত্র", en: "Documents" },
  clothing: { bn: "পোশাক ও জুতা", en: "Clothing & Footwear" },
  electronics: { bn: "ইলেকট্রনিক্স", en: "Electronics" },
  essentials: { bn: "ব্যক্তিগত ও জরুরি সামগ্রী", en: "Personal Essentials" },
  tasks: { bn: "ভ্রমণ প্রস্তুতি কাজ", en: "Preparation Tasks" },
};

export default function ChecklistPage() {
  const { locale, messages } = useLocale();
  const { activeTrip } = useTrips();
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "done">(
    "all"
  );

  const items = useMemo(() => generateTripChecklist(activeTrip), [activeTrip]);
  const { checkedIds, toggleItem, resetChecklist } = useChecklist(
    activeTrip.id,
    items
  );

  const totalCount = items.length;
  const completedCount = checkedIds.filter((id) =>
    items.some((item) => item.id === id)
  ).length;
  const percent = Math.round((completedCount / Math.max(1, totalCount)) * 100);

  const categories = Object.keys(CATEGORY_LABELS) as ChecklistCategoryKey[];

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "ট্রিপ প্যাকিং ও প্রস্তুতি" : "Packing & Prep"}
        title={messages.nav.checklist}
        description={
          locale === "bn"
            ? `${activeTrip.title} এর জন্য স্বয়ংক্রিয়ভাবে সাজানো চেকলিস্ট। প্রতিটি ট্রিপের টিক আলাদাভাবে ব্রাউজারে সংরক্ষিত থাকে।`
            : `Tailored packing & preparation list for ${activeTrip.title}. Saved independently per trip in your browser.`
        }
        breadcrumbLabel={messages.nav.checklist}
        badgeLabel={
          locale === "bn" ? "ট্রিপ-ভিত্তিক সংরক্ষণ" : "Per-Trip Persistence"
        }
        badgeVariant="target"
      />

      <WorkspaceTripBar />

      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488] dark:text-[#2DD4BF]">
                {locale === "bn" ? "সামগ্রিক প্রস্তুতি" : "Overall Progress"}
              </p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-[#081B2E] dark:text-white sm:text-3xl">
                {toLocaleDigits(completedCount, locale)} /{" "}
                {toLocaleDigits(totalCount, locale)}{" "}
                <span className="text-base font-medium text-[#43566B] dark:text-[#9BB0C5]">
                  ({toLocaleDigits(percent, locale)}%)
                </span>
              </p>
            </div>

            <button
              type="button"
              onClick={resetChecklist}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#0B3C5D]/15 bg-[#FAF8F4] px-4 py-2 text-xs font-semibold text-[#081B2E] transition-colors hover:bg-[#0B3C5D]/8 dark:border-white/15 dark:bg-[#07131F] dark:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{locale === "bn" ? "রিসেট করুন" : "Reset defaults"}</span>
            </button>
          </div>

          <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#0B3C5D]/10 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[#0D9488] transition-all duration-500 dark:bg-[#2DD4BF]"
              style={{ width: `${percent}%` }}
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {(
              [
                { key: "all", bn: "সকল আইটেম", en: "All Items" },
                { key: "pending", bn: "বাকি আছে", en: "Remaining" },
                { key: "done", bn: "সম্পন্ন", en: "Completed" },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setStatusFilter(f.key)}
                className={cn(
                  "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                  statusFilter === f.key
                    ? "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                    : "border border-[#0B3C5D]/12 bg-[#FAF8F4] text-[#43566B] dark:border-white/12 dark:bg-[#07131F] dark:text-[#B1C2D4]"
                )}
              >
                {f[locale]}
              </button>
            ))}
          </div>
        </section>

        <div className="mt-8 space-y-6">
          {categories.map((cat) => {
            const catItems = items.filter((item) => {
              if (item.category !== cat) return false;
              const isChecked = checkedIds.includes(item.id);
              if (statusFilter === "pending") return !isChecked;
              if (statusFilter === "done") return isChecked;
              return true;
            });

            if (catItems.length === 0) return null;

            return (
              <section
                key={cat}
                className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]"
              >
                <h2 className="text-lg font-bold text-[#081B2E] dark:text-white">
                  {pickText(CATEGORY_LABELS[cat], locale)}
                </h2>

                <div className="mt-4 divide-y divide-[#0B3C5D]/8 dark:divide-white/8">
                  {catItems.map((item) => {
                    const checked = checkedIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className="flex items-start gap-3.5 py-3.5 first:pt-1 last:pb-1"
                      >
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => toggleItem(item.id)}
                          className={cn(
                            "mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors",
                            checked
                              ? "border-[#0D9488] bg-[#0D9488] text-white dark:border-[#2DD4BF] dark:bg-[#2DD4BF] dark:text-[#07131F]"
                              : "border-[#0B3C5D]/30 bg-white dark:border-white/25 dark:bg-[#07131F]"
                          )}
                        >
                          {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        </button>
                        <div
                          className="flex-1 cursor-pointer"
                          onClick={() => toggleItem(item.id)}
                        >
                          <p
                            className={cn(
                              "text-sm font-semibold transition-colors",
                              checked
                                ? "text-[#64748B] line-through dark:text-[#8297ad]"
                                : "text-[#081B2E] dark:text-white"
                            )}
                          >
                            {pickText(item.label, locale)}
                          </p>
                          <p className="mt-0.5 text-xs text-[#43566B] dark:text-[#9BB0C5]">
                            {pickText(item.note, locale)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
