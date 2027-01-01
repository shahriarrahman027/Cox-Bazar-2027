"use client";

import React from "react";
import { ArrowRight, Car, CheckCircle2, Info, Train } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { WorkspaceTripBar } from "@/components/layout/WorkspaceTripBar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getDestinationConfig } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import { TRANSPORT_MODE_LABELS } from "@/lib/tripGenerator";
import { formatTripDate, pickText, toLocaleDigits } from "@/lib/utils";

export default function TransportationPage() {
  const { locale, messages } = useLocale();
  const { activeTrip } = useTrips();
  const dest = getDestinationConfig(activeTrip.destinationId);

  const modeLabel = pickText(
    TRANSPORT_MODE_LABELS[activeTrip.transportPreference.mode],
    locale
  );

  const legs = [
    {
      key: "outbound",
      badge: `${activeTrip.departureCity} → ${pickText(dest.name, locale)}`,
      date: formatTripDate(activeTrip.startDate, locale),
      title:
        locale === "bn"
          ? `যাওয়ার যাত্রা (${modeLabel})`
          : `Outbound Journey (${modeLabel})`,
    },
    ...(activeTrip.transportPreference.needsReturnBooking
      ? [
          {
            key: "return",
            badge: `${pickText(dest.name, locale)} → ${activeTrip.departureCity}`,
            date: formatTripDate(activeTrip.endDate, locale),
            title:
              locale === "bn"
                ? `ফিরতি যাত্রা (${modeLabel})`
                : `Return Journey (${modeLabel})`,
          },
        ]
      : []),
  ];

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "যাতায়াত ও রুট" : "Transit & Corridor"}
        title={messages.nav.transportation}
        description={
          locale === "bn"
            ? `${activeTrip.departureCity} থেকে ${dest.name.bn} — ${toLocaleDigits(activeTrip.travelerCount, "bn")} জন যাত্রীর জন্য ${modeLabel} (${activeTrip.transportPreference.subOption}) পরিকল্পনা।`
            : `${activeTrip.departureCity} to ${dest.name.en} — ${modeLabel} (${activeTrip.transportPreference.subOption}) plan for ${activeTrip.travelerCount} traveler(s).`
        }
        breadcrumbLabel={messages.nav.transportation}
        badgeLabel={
          locale === "bn" ? "নমুনা সূচি (বুকিং অসম্পন্ন)" : "Sample Plan (Not Booked)"
        }
        badgeVariant="tentative"
      />

      <WorkspaceTripBar />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0B3C5D]/10 text-[#0B3C5D] dark:bg-[#38BDF8]/15 dark:text-[#7DD3FC]">
                <Train className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-[#081B2E] dark:text-white sm:text-xl">
                  {modeLabel} • {activeTrip.transportPreference.subOption}
                </h2>
                <p className="mt-1 text-sm text-[#43566B] dark:text-[#9BB0C5]">
                  {activeTrip.departureCity} ↔ {pickText(dest.name, locale)} (
                  {toLocaleDigits(activeTrip.travelerCount, locale)}{" "}
                  {locale === "bn" ? "টি আসন লক্ষ্য" : "seats target"})
                </p>
              </div>
            </div>
            <StatusBadge
              label={
                activeTrip.transportPreference.needsReturnBooking
                  ? locale === "bn"
                    ? "রাউন্ড-ট্রিপ পরিকল্পনা"
                    : "Round-Trip Planned"
                  : locale === "bn"
                    ? "একমুখী পরিকল্পনা"
                    : "One-Way Planned"
              }
              variant="target"
            />
          </div>
        </section>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {legs.map((leg) => (
            <section
              key={leg.key}
              className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]"
            >
              <div className="flex items-center justify-between border-b border-[#0B3C5D]/10 pb-4 dark:border-white/10">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-[#0B3C5D] dark:text-[#5EEAD4]">
                  <ArrowRight className="h-4 w-4 text-[#E06D3B]" />
                  {leg.badge}
                </span>
                <StatusBadge
                  label={locale === "bn" ? "নমুনা" : "Sample"}
                  variant="tentative"
                />
              </div>

              <h3 className="mt-4 text-lg font-bold text-[#081B2E] dark:text-white">
                {leg.title}
              </h3>

              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#43566B] dark:text-[#9BB0C5]">
                    {locale === "bn" ? "তারিখ" : "Travel Date"}
                  </dt>
                  <dd className="font-semibold text-[#081B2E] dark:text-white">
                    {leg.date}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#43566B] dark:text-[#9BB0C5]">
                    {locale === "bn" ? "শ্রেণি / ধরন" : "Preference"}
                  </dt>
                  <dd className="font-semibold text-[#081B2E] dark:text-white">
                    {activeTrip.transportPreference.subOption}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#43566B] dark:text-[#9BB0C5]">
                    {locale === "bn" ? "প্রয়োজনীয় আসন" : "Seats Needed"}
                  </dt>
                  <dd className="font-semibold text-[#081B2E] dark:text-white">
                    {toLocaleDigits(activeTrip.travelerCount, locale)}
                  </dd>
                </div>
              </dl>
            </section>
          ))}
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] lg:col-span-7">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
              <Car className="h-5 w-5 text-[#0D9488] dark:text-[#2DD4BF]" />
              {locale === "bn"
                ? "গন্তব্যে স্থানীয় যাতায়াত বিকল্প"
                : "Local Transport Options at Destination"}
            </h2>
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-[#0B3C5D]/8 bg-[#FAF8F4] p-4 dark:border-white/8 dark:bg-[#07131F]">
                <h3 className="text-base font-bold text-[#081B2E] dark:text-white">
                  {activeTrip.travelerCount <= 3
                    ? locale === "bn"
                      ? "প্রাইভেট কার / সিএনজি"
                      : "Private Sedan / Local Auto"
                    : locale === "bn"
                      ? "রিজার্ভড মাইক্রোবাস (নোয়াহ / হাইয়েস)"
                      : "Reserved Microbus (Noah / HiAce)"}
                </h3>
                <p className="mt-1 text-sm text-[#43566B] dark:text-[#B1C2D4]">
                  {locale === "bn"
                    ? `${toLocaleDigits(activeTrip.travelerCount, "bn")} জন যাত্রীর জন্য মেরিন ড্রাইভ, হিমছড়ি ও ইনানী ঘুরে দেখার উপযোগী পরিবহন।`
                    : `Sized for ${activeTrip.travelerCount} traveler(s) for Marine Drive, Himchari, and Inani excursions.`}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#0B3C5D]/10 bg-[#EDF5F9] p-6 dark:border-white/10 dark:bg-[#0A1D2F] lg:col-span-5">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
              <Info className="h-5 w-5 text-[#0B3C5D] dark:text-[#38BDF8]" />
              {locale === "bn" ? "যাত্রা নির্দেশনা" : "Transit Notes"}
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-[#33485E] dark:text-[#B1C2D4]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                <span>
                  {locale === "bn"
                    ? "সকল যাত্রীর জাতীয় পরিচয়পত্র ও ডিজিটাল টিকিট সাথে রাখুন।"
                    : "Carry photo ID and offline ticket copies for all travelers."}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                <span>
                  {locale === "bn"
                    ? "প্রকৃত টিকিট সংযুক্ত হলে এই পাতায় আসন ও সময়সূচি হালনাগাদ করা যাবে।"
                    : "Exact coach/seat numbers are placeholders until tickets are issued."}
                </span>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
