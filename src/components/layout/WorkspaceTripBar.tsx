"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Calendar, Pencil, Plus, Users, Wallet } from "lucide-react";
import { getDestinationConfig } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { useTrips, withTripQuery } from "@/hooks/useTrips";
import { formatBdt, formatTripDate, pickText, toLocaleDigits } from "@/lib/utils";

export function WorkspaceTripBar() {
  const router = useRouter();
  const pathname = usePathname();
  const { locale } = useLocale();
  const { trips, activeTrip, selectTrip } = useTrips();
  const dest = getDestinationConfig(activeTrip.destinationId);

  const handleSwitch = (nextTripId: string) => {
    selectTrip(nextTripId);
    router.push(withTripQuery(pathname, nextTripId));
  };

  return (
    <div className="border-b border-[#0B3C5D]/10 bg-white/80 backdrop-blur-sm dark:border-white/10 dark:bg-[#0B1C2D]/90">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
          <span className="rounded-full bg-[#0D9488]/12 px-3 py-1 text-xs font-bold text-[#0A6E65] dark:bg-[#2DD4BF]/15 dark:text-[#5EEAD4]">
            {pickText(dest.name, locale)}
          </span>
          <span className="font-bold text-[#081B2E] dark:text-white">
            {activeTrip.title}
          </span>
          {activeTrip.isSample && (
            <span className="rounded-full border border-[#E06D3B]/35 bg-[#E06D3B]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#B84A1C] dark:border-[#F28C52]/35 dark:text-[#F9AD7F]">
              {locale === "bn" ? "নমুনা ট্রিপ" : "Sample"}
            </span>
          )}

          <span className="hidden items-center gap-1 text-xs text-[#43566B] dark:text-[#9BB0C5] md:inline-flex">
            <Calendar className="h-3.5 w-3.5 text-[#0D9488]" />
            {formatTripDate(activeTrip.startDate, locale)} –{" "}
            {formatTripDate(activeTrip.endDate, locale)}
          </span>

          <span className="hidden items-center gap-1 text-xs text-[#43566B] dark:text-[#9BB0C5] sm:inline-flex">
            <Users className="h-3.5 w-3.5 text-[#E06D3B]" />
            {toLocaleDigits(activeTrip.travelerCount, locale)}{" "}
            {locale === "bn" ? "জন" : "travelers"}
          </span>

          <span className="font-mono-tabular hidden items-center gap-1 text-xs text-[#43566B] dark:text-[#9BB0C5] lg:inline-flex">
            <Wallet className="h-3.5 w-3.5 text-[#0B3C5D] dark:text-[#38BDF8]" />
            {formatBdt(activeTrip.totalBudgetBdt, locale)}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {trips.length > 1 && (
            <select
              aria-label={locale === "bn" ? "ট্রিপ পরিবর্তন করুন" : "Switch active trip"}
              value={activeTrip.id}
              onChange={(e) => handleSwitch(e.target.value)}
              className="rounded-full border border-[#0B3C5D]/15 bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#081B2E] focus:border-[#0D9488] focus:outline-none dark:border-white/15 dark:bg-[#07131F] dark:text-white"
            >
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          )}

          <Link
            href="/trips"
            className="rounded-full border border-[#0B3C5D]/15 px-3 py-1.5 text-xs font-semibold text-[#0B3C5D] transition-colors hover:bg-[#0B3C5D]/6 dark:border-white/15 dark:text-[#7DD3FC] dark:hover:bg-white/8"
          >
            {locale === "bn"
              ? `সকল ট্রিপ (${toLocaleDigits(trips.length, locale)})`
              : `My Trips (${trips.length})`}
          </Link>

          <Link
            href={`/plan?edit=${encodeURIComponent(activeTrip.id)}`}
            className="inline-flex items-center gap-1 rounded-full border border-[#0B3C5D]/15 px-3 py-1.5 text-xs font-semibold text-[#0B3C5D] transition-colors hover:bg-[#0B3C5D]/6 dark:border-white/15 dark:text-[#7DD3FC] dark:hover:bg-white/8"
          >
            <Pencil className="h-3 w-3" />
            <span>{locale === "bn" ? "সম্পাদনা" : "Edit"}</span>
          </Link>

          <Link
            href="/plan"
            className="inline-flex items-center gap-1 rounded-full bg-[#E06D3B] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#cc5d2d]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{locale === "bn" ? "নতুন ট্রিপ" : "New Trip"}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
