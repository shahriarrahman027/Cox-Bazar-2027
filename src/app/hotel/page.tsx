"use client";

import React from "react";
import {
  BedDouble,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Info,
  MapPin,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { WorkspaceTripBar } from "@/components/layout/WorkspaceTripBar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getDestinationConfig } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import { ACCOMMODATION_TIER_LABELS } from "@/lib/tripGenerator";
import { formatTripDate, pickText, toLocaleDigits } from "@/lib/utils";

export default function HotelPage() {
  const { locale, messages } = useLocale();
  const { activeTrip } = useTrips();
  const dest = getDestinationConfig(activeTrip.destinationId);

  const tierLabel = pickText(
    ACCOMMODATION_TIER_LABELS[activeTrip.accommodationPreference.tier],
    locale
  );
  const roomsNeeded = Math.max(1, activeTrip.accommodationPreference.roomsNeeded);

  // Distribute travelers evenly across requested rooms
  const rooms = Array.from({ length: roomsNeeded }, (_, idx) => {
    const baseGuests = Math.floor(activeTrip.travelerCount / roomsNeeded);
    const remainder = activeTrip.travelerCount % roomsNeeded;
    const guests = baseGuests + (idx < remainder ? 1 : 0);
    return {
      id: `room-${idx + 1}`,
      number: idx + 1,
      guests,
    };
  });

  const preferredFacilities = [
    {
      bn: activeTrip.accommodationPreference.nearBeach
        ? "সৈকত থেকে হাঁটা দূরত্বে অবস্থান (নির্বাচিত)"
        : "শান্ত পরিবেশ ও সহজ যাতায়াত এলাকা",
      en: activeTrip.accommodationPreference.nearBeach
        ? "Walking distance to shoreline (Preferred)"
        : "Quiet zone with convenient local access",
    },
    { bn: "সকালের নাশতা সুবিধা (প্রস্তাবিত)", en: "Complimentary breakfast (preferred)" },
    { bn: "২৪ ঘণ্টা নিরাপত্তা ও ফ্রন্ট ডেস্ক", en: "24/7 front desk & security" },
    { bn: "ওয়াই-ফাই ও পাওয়ার ব্যাকআপ", en: "Wi-Fi & power backup" },
  ];

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "আবাসন পরিকল্পনা" : "Accommodation Plan"}
        title={messages.nav.hotel}
        description={
          locale === "bn"
            ? `${activeTrip.title} ট্রিপের ${toLocaleDigits(activeTrip.travelerCount, "bn")} জন যাত্রীর জন্য ${tierLabel} পরিকল্পনা ও রুম বিন্যাস (নমুনা প্রস্তাবনা)।`
            : `Suggested ${tierLabel} setup and room allocation for ${activeTrip.travelerCount} traveler(s) on ${activeTrip.title}.`
        }
        breadcrumbLabel={messages.nav.hotel}
        badgeLabel={
          locale === "bn" ? "বুকিং চূড়ান্ত নয় (প্রস্তাবনা)" : "Not Booked (Sample Plan)"
        }
        badgeVariant="tentative"
      />

      <WorkspaceTripBar />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#0B3C5D]/10 pb-6 dark:border-white/10">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0B3C5D]/10 text-[#0B3C5D] dark:bg-[#38BDF8]/15 dark:text-[#7DD3FC]">
                <Building2 className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-xl font-bold text-[#081B2E] dark:text-white sm:text-2xl">
                  {tierLabel} — {pickText(dest.name, locale)}
                </h2>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-[#43566B] dark:text-[#9BB0C5]">
                  <MapPin className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                  {activeTrip.accommodationPreference.nearBeach
                    ? locale === "bn"
                      ? "উপকূলীয় বিচফ্রন্ট / কলাতলী জোন (প্রস্তাবিত)"
                      : "Beachfront / Kolatoli Shoreline Zone (Preferred)"
                    : pickText(dest.region, locale)}
                </p>
              </div>
            </div>

            <StatusBadge
              label={
                locale === "bn"
                  ? `${toLocaleDigits(roomsNeeded, "bn")}টি রুম প্রস্তাবিত`
                  : `${roomsNeeded} Room(s) Suggested`
              }
              variant="tentative"
            />
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#0B3C5D]/8 bg-[#FAF8F4] p-4 dark:border-white/8 dark:bg-[#07131F]">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0D9488] dark:text-[#2DD4BF]">
                <CalendarCheck className="h-4 w-4" />
                {locale === "bn" ? "চেক-ইন তারিখ" : "Check-In Date"}
              </p>
              <p className="mt-2 text-base font-bold text-[#081B2E] dark:text-white">
                {formatTripDate(activeTrip.startDate, locale)}
              </p>
            </div>

            <div className="rounded-2xl border border-[#0B3C5D]/8 bg-[#FAF8F4] p-4 dark:border-white/8 dark:bg-[#07131F]">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E06D3B] dark:text-[#F28C52]">
                <CalendarCheck className="h-4 w-4" />
                {locale === "bn" ? "চেক-আউট তারিখ" : "Check-Out Date"}
              </p>
              <p className="mt-2 text-base font-bold text-[#081B2E] dark:text-white">
                {formatTripDate(activeTrip.endDate, locale)}
              </p>
            </div>
          </div>
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-bold text-[#081B2E] dark:text-white">
            {locale === "bn"
              ? "রুম ও অতিথি বণ্টন (নমুনা)"
              : "Suggested Room Allocation (Sample)"}
          </h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <article
                key={room.id}
                className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D9488]/10 text-[#0D9488] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF]">
                    <BedDouble className="h-5 w-5" />
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F4] px-3 py-1 text-xs font-semibold text-[#081B2E] ring-1 ring-[#0B3C5D]/10 dark:bg-[#07131F] dark:text-white dark:ring-white/10">
                    <Users className="h-3.5 w-3.5 text-[#E06D3B]" />
                    {toLocaleDigits(room.guests, locale)}{" "}
                    {locale === "bn" ? "জন অতিথি" : "Guest(s)"}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-[#081B2E] dark:text-white">
                  {locale === "bn"
                    ? `রুম ${toLocaleDigits(room.number, "bn")} (${tierLabel})`
                    : `Room ${room.number} (${tierLabel})`}
                </h3>
                <p className="mt-2 text-xs text-[#43566B] dark:text-[#9BB0C5]">
                  {locale === "bn"
                    ? "প্রকৃত হোটেল বুকিং করার আগে নমুনা বিন্যাস হিসেবে ব্যবহৃত হচ্ছে।"
                    : "Placeholder allocation until actual property booking is confirmed."}
                </p>
              </article>
            ))}
          </div>
        </section>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]">
            <h3 className="text-lg font-bold text-[#081B2E] dark:text-white">
              {locale === "bn" ? "পছন্দের সুবিধাসমূহ" : "Preferred Amenities"}
            </h3>
            <ul className="mt-4 grid gap-3">
              {preferredFacilities.map((fac, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2.5 text-sm text-[#43566B] dark:text-[#B1C2D4]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488] dark:text-[#2DD4BF]" />
                  <span>{pickText(fac, locale)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-[#0B3C5D]/10 bg-[#EDF5F9] p-6 dark:border-white/10 dark:bg-[#0A1D2F]">
            <h3 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
              <Info className="h-5 w-5 text-[#0B3C5D] dark:text-[#38BDF8]" />
              {locale === "bn" ? "বুকিং অবস্থা" : "Reservation Notice"}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#33485E] dark:text-[#B1C2D4]">
              {locale === "bn"
                ? "এটি আপনার নির্বাচিত রুম সংখ্যা ও আবাসন ধরন অনুযায়ী স্বয়ংক্রিয়ভাবে তৈরি একটি প্রস্তাবনা। প্রকৃত হোটেলের নাম বা কনফার্মেশন নম্বর এখনো যুক্ত হয়নি।"
                : "This view is generated from your trip preferences. No real hotel reservation or external booking API is connected yet."}
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
