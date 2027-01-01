"use client";

import React from "react";
import { ArrowRight, Car, CheckCircle2, Info, Train } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { TRANSPORTATION_SAMPLE } from "@/data/mockOperationsData";
import { useLocale } from "@/hooks/useLocale";
import { pickText } from "@/lib/utils";

export default function TransportationPage() {
  const { locale, messages } = useLocale();

  const legs = [
    {
      key: "outbound",
      badge: locale === "bn" ? "যাওয়া (ঢাকা → কক্সবাজার)" : "Outbound (Dhaka → Cox's Bazar)",
      data: TRANSPORTATION_SAMPLE.outboundSample,
    },
    {
      key: "return",
      badge: locale === "bn" ? "ফেরা (কক্সবাজার → ঢাকা)" : "Return (Cox's Bazar → Dhaka)",
      data: TRANSPORTATION_SAMPLE.returnSample,
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "রেল ও স্থানীয় পরিবহন" : "Rail & Local Transit"}
        title={messages.nav.transportation}
        description={
          locale === "bn"
            ? "ঢাকা–কক্সবাজার আন্তঃনগর ট্রেন যাত্রা, ৭ জন সদস্যের আসন পরিকল্পনা এবং কক্সবাজারে স্থানীয় পরিবহন ব্যবস্থার নমুনা রূপরেখা।"
            : "Dhaka–Cox's Bazar intercity rail corridor, 7-seat group planning, and local Marine Drive vehicle arrangements. All timings are sample estimates."
        }
        breadcrumbLabel={messages.nav.transportation}
        badgeLabel={pickText(TRANSPORTATION_SAMPLE.ticketStatus, locale)}
        badgeVariant="tentative"
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Primary Route Summary */}
        <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0B3C5D]/10 text-[#0B3C5D] dark:bg-[#38BDF8]/15 dark:text-[#7DD3FC]">
                <Train className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-[#081B2E] dark:text-white sm:text-xl">
                  {pickText(TRANSPORTATION_SAMPLE.primaryMode, locale)}
                </h2>
                <p className="mt-1 text-sm text-[#43566B] dark:text-[#9BB0C5]">
                  {pickText(TRANSPORTATION_SAMPLE.routeSummary, locale)}
                </p>
              </div>
            </div>
            <StatusBadge
              label={pickText(TRANSPORTATION_SAMPLE.ticketStatus, locale)}
              variant="tentative"
            />
          </div>
        </section>

        {/* Outbound & Return Cards */}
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
                  label={locale === "bn" ? "নমুনা সূচি" : "Sample"}
                  variant="tentative"
                />
              </div>

              <h3 className="mt-4 text-lg font-bold text-[#081B2E] dark:text-white">
                {pickText(leg.data.trainOrCoach, locale)}
              </h3>

              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex flex-col justify-between gap-1 sm:flex-row">
                  <dt className="text-[#43566B] dark:text-[#9BB0C5]">
                    {locale === "bn" ? "স্টেশন" : "Station"}
                  </dt>
                  <dd className="font-semibold text-[#081B2E] dark:text-white">
                    {pickText(leg.data.departureStation, locale)}
                  </dd>
                </div>
                <div className="flex flex-col justify-between gap-1 sm:flex-row">
                  <dt className="text-[#43566B] dark:text-[#9BB0C5]">
                    {locale === "bn" ? "ছাড়ার সময় (নমুনা)" : "Departure Window"}
                  </dt>
                  <dd className="font-semibold text-[#081B2E] dark:text-white">
                    {pickText(leg.data.departureWindow, locale)}
                  </dd>
                </div>
                <div className="flex flex-col justify-between gap-1 sm:flex-row">
                  <dt className="text-[#43566B] dark:text-[#9BB0C5]">
                    {locale === "bn" ? "পৌঁছানো (নমুনা)" : "Arrival Window"}
                  </dt>
                  <dd className="font-semibold text-[#081B2E] dark:text-white">
                    {pickText(leg.data.arrivalWindow, locale)}
                  </dd>
                </div>
              </dl>

              <div className="mt-5 rounded-xl bg-[#FAF8F4] p-4 text-xs leading-relaxed text-[#33485E] dark:bg-[#07131F] dark:text-[#B1C2D4]">
                <span className="font-semibold text-[#081B2E] dark:text-white">
                  {locale === "bn" ? "আসন পরিকল্পনা: " : "Seat Plan: "}
                </span>
                {pickText(leg.data.seatPlan, locale)}
              </div>
            </section>
          ))}
        </div>

        {/* Local Transport & Instructions */}
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] lg:col-span-7">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
              <Car className="h-5 w-5 text-[#0D9488] dark:text-[#2DD4BF]" />
              {locale === "bn" ? "স্থানীয় পরিবহন পরিকল্পনা" : "Local Coastal Transport"}
            </h2>
            <div className="mt-5 space-y-4">
              {TRANSPORTATION_SAMPLE.localTransports.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#0B3C5D]/8 bg-[#FAF8F4] p-4 dark:border-white/8 dark:bg-[#07131F]"
                >
                  <h3 className="text-base font-bold text-[#081B2E] dark:text-white">
                    {pickText(item.vehicle, locale)}
                  </h3>
                  <p className="mt-1 text-sm text-[#43566B] dark:text-[#B1C2D4]">
                    {pickText(item.purpose, locale)}
                  </p>
                  <p className="mt-2 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                    {pickText(item.capacityNote, locale)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#0B3C5D]/10 bg-[#EDF5F9] p-6 dark:border-white/10 dark:bg-[#0A1D2F] lg:col-span-5">
            <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
              <Info className="h-5 w-5 text-[#0B3C5D] dark:text-[#38BDF8]" />
              {locale === "bn" ? "ভ্রমণ নির্দেশিকা" : "Travel Instructions"}
            </h2>
            <ul className="mt-5 space-y-3.5 text-sm leading-relaxed text-[#33485E] dark:text-[#B1C2D4]">
              {TRANSPORTATION_SAMPLE.instructions.map((inst, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488] dark:text-[#2DD4BF]" />
                  <span>{pickText(inst, locale)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
