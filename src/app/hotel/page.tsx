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
import { StatusBadge } from "@/components/ui/StatusBadge";
import { HOTEL_SAMPLE } from "@/data/mockOperationsData";
import { useLocale } from "@/hooks/useLocale";
import { pickText, toLocaleDigits } from "@/lib/utils";

export default function HotelPage() {
  const { locale, messages } = useLocale();

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "আবাসন পরিকল্পনা" : "Accommodation Plan"}
        title={messages.nav.hotel}
        description={
          locale === "bn"
            ? "৭ জন সদস্যের আরামদায়ক থাকার জন্য প্রস্তাবিত হোটেল ধরণ, কক্ষ বিন্যাস ও সুবিধার নমুনা তথ্য। প্রকৃত হোটেল এখনো বুক করা হয়নি।"
            : "Proposed hotel tier, room configuration for seven travelers, and facility expectations. No booking has been confirmed yet."
        }
        breadcrumbLabel={messages.nav.hotel}
        badgeLabel={pickText(HOTEL_SAMPLE.reservationStatus, locale)}
        badgeVariant="tentative"
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Sample Property Banner */}
        <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#0B3C5D]/10 pb-6 dark:border-white/10">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0B3C5D]/10 text-[#0B3C5D] dark:bg-[#38BDF8]/15 dark:text-[#7DD3FC]">
                <Building2 className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-xl font-bold text-[#081B2E] dark:text-white sm:text-2xl">
                  {pickText(HOTEL_SAMPLE.name, locale)}
                </h2>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-[#43566B] dark:text-[#9BB0C5]">
                  <MapPin className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                  {pickText(HOTEL_SAMPLE.zone, locale)}
                </p>
              </div>
            </div>

            <StatusBadge
              label={pickText(HOTEL_SAMPLE.reservationStatus, locale)}
              variant="tentative"
            />
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#0B3C5D]/8 bg-[#FAF8F4] p-4 dark:border-white/8 dark:bg-[#07131F]">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0D9488] dark:text-[#2DD4BF]">
                <CalendarCheck className="h-4 w-4" />
                {locale === "bn" ? "চেক-ইন (নমুনা)" : "Sample Check-In"}
              </p>
              <p className="mt-2 text-base font-bold text-[#081B2E] dark:text-white">
                {pickText(HOTEL_SAMPLE.checkInSample, locale)}
              </p>
            </div>

            <div className="rounded-2xl border border-[#0B3C5D]/8 bg-[#FAF8F4] p-4 dark:border-white/8 dark:bg-[#07131F]">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E06D3B] dark:text-[#F28C52]">
                <CalendarCheck className="h-4 w-4" />
                {locale === "bn" ? "চেক-আউট (নমুনা)" : "Sample Check-Out"}
              </p>
              <p className="mt-2 text-base font-bold text-[#081B2E] dark:text-white">
                {pickText(HOTEL_SAMPLE.checkOutSample, locale)}
              </p>
            </div>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
            {pickText(HOTEL_SAMPLE.roomPlanSummary, locale)}
          </p>
        </section>

        {/* Room Plan Grid */}
        <section className="mt-10">
          <h2 className="text-xl font-bold text-[#081B2E] dark:text-white">
            {locale === "bn"
              ? "৭ জন সদস্যের প্রস্তাবিত রুম বিন্যাস (নমুনা)"
              : "Proposed Room Allocation for 7 Members (Sample)"}
          </h2>
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            {HOTEL_SAMPLE.rooms.map((room) => (
              <article
                key={room.id}
                className="flex flex-col justify-between rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D9488]/10 text-[#0D9488] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF]">
                      <BedDouble className="h-5 w-5" />
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F4] px-3 py-1 text-xs font-semibold text-[#081B2E] ring-1 ring-[#0B3C5D]/10 dark:bg-[#07131F] dark:text-white dark:ring-white/10">
                      <Users className="h-3.5 w-3.5 text-[#E06D3B]" />
                      {toLocaleDigits(room.occupants, locale)}{" "}
                      {locale === "bn" ? "জন" : "Guests"}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#081B2E] dark:text-white">
                    {pickText(room.roomType, locale)}
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                    {pickText(room.bedSetup, locale)}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                    {pickText(room.notes, locale)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Facilities & Notes */}
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]">
            <h3 className="text-lg font-bold text-[#081B2E] dark:text-white">
              {locale === "bn" ? "প্রত্যাশিত হোটেল সুবিধাবলি" : "Preferred Facilities"}
            </h3>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {HOTEL_SAMPLE.facilities.map((fac, i) => (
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
              {locale === "bn" ? "বুকিং সংক্রান্ত তথ্য" : "Booking Status Notes"}
            </h3>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#33485E] dark:text-[#B1C2D4]">
              {HOTEL_SAMPLE.selectionNotes.map((note, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E06D3B]" />
                  <span>{pickText(note, locale)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
