"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getDestinationConfig } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { useTrips, withTripQuery } from "@/hooks/useTrips";
import {
  cn,
  formatBdt,
  formatTripDate,
  pickText,
  toLocaleDigits,
} from "@/lib/utils";

export default function TripsPage() {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const { trips, activeTrip, selectTrip, deleteTrip } = useTrips();

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "মাল্টি-ট্রিপ ম্যানেজার" : "Multi-Trip Manager"}
        title={messages.nav.trips}
        description={
          locale === "bn"
            ? "আপনার তৈরি করা সকল স্বাধীন ট্রিপ দেখুন, সম্পাদনা করুন অথবা নতুন একটি ট্রিপ পরিকল্পনা শুরু করুন।"
            : "Switch between your independent trip plans, edit saved configurations, or create a brand-new journey."
        }
        breadcrumbLabel={messages.nav.trips}
        rightSlot={
          <Link
            href="/plan"
            className="inline-flex items-center gap-2 rounded-full bg-[#E06D3B] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#cc5d2d]"
          >
            <Plus className="h-4 w-4" />
            <span>{messages.nav.plan}</span>
          </Link>
        }
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {trips.map((trip) => {
            const dest = getDestinationConfig(trip.destinationId);
            const isActive = trip.id === activeTrip.id;
            return (
              <article
                key={trip.id}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-xs transition-all dark:bg-[#0D1F31]",
                  isActive
                    ? "border-[#0D9488] ring-2 ring-[#0D9488]/20 dark:border-[#2DD4BF]"
                    : "border-[#0B3C5D]/10 dark:border-white/10"
                )}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                      <MapPin className="h-3.5 w-3.5" />
                      {trip.departureCity} → {pickText(dest.name, locale)}
                    </span>

                    {isActive ? (
                      <StatusBadge
                        label={locale === "bn" ? "সক্রিয়" : "Active"}
                        variant="target"
                      />
                    ) : trip.isSample ? (
                      <StatusBadge
                        label={locale === "bn" ? "নমুনা" : "Sample"}
                        variant="tentative"
                      />
                    ) : null}
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-[#081B2E] dark:text-white">
                    {trip.title}
                  </h2>

                  <dl className="mt-4 space-y-2 text-xs text-[#43566B] dark:text-[#B1C2D4]">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-[#0B3C5D] dark:text-[#38BDF8]" />
                      <span>
                        {formatTripDate(trip.startDate, locale)} –{" "}
                        {formatTripDate(trip.endDate, locale)} (
                        {toLocaleDigits(trip.durationDays, locale)}{" "}
                        {locale === "bn" ? "দিন" : "days"})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-[#E06D3B]" />
                      <span>
                        {toLocaleDigits(trip.travelerCount, locale)}{" "}
                        {locale === "bn" ? "জন যাত্রী" : "travelers"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Wallet className="h-3.5 w-3.5 text-[#0D9488]" />
                      <span className="font-mono-tabular font-semibold text-[#081B2E] dark:text-white">
                        {formatBdt(trip.totalBudgetBdt, locale)} (
                        {formatBdt(trip.perPersonBudgetBdt, locale)} /{" "}
                        {locale === "bn" ? "জন" : "person"})
                      </span>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 flex items-center justify-between gap-2 border-t border-[#0B3C5D]/10 pt-4 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      selectTrip(trip.id);
                      router.push(withTripQuery("/dashboard", trip.id));
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0B3C5D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0e4e78] dark:bg-[#0D9488]"
                  >
                    {isActive && <CheckCircle2 className="h-3.5 w-3.5" />}
                    <span>
                      {isActive
                        ? locale === "bn"
                          ? "ওয়ার্কস্পেস দেখুন"
                          : "Open Workspace"
                        : locale === "bn"
                          ? "নির্বাচন ও খুলুন"
                          : "Activate & Open"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/plan?edit=${encodeURIComponent(trip.id)}`}
                      aria-label={locale === "bn" ? "ট্রিপ সম্পাদনা করুন" : "Edit trip"}
                      title={locale === "bn" ? "সম্পাদনা" : "Edit"}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[#0B3C5D]/15 text-[#0B3C5D] transition-colors hover:bg-[#0B3C5D]/8 dark:border-white/15 dark:text-[#7DD3FC] dark:hover:bg-white/10"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Link>

                    {!trip.isSample && (
                      <button
                        type="button"
                        onClick={() => deleteTrip(trip.id)}
                        aria-label={locale === "bn" ? "ট্রিপ মুছুন" : "Delete trip"}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-red-200 text-red-600 transition-colors hover:bg-red-50 dark:border-red-900/40 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </>
  );
}
