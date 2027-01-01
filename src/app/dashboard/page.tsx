"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Navigation,
  Train,
  Users,
  Wallet,
} from "lucide-react";
import { CountdownTimer } from "@/components/homepage/CountdownTimer";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CHECKLIST_ITEMS, MOCK_NOTIFICATIONS } from "@/data/mockOperationsData";
import { ITINERARY_PREVIEW, TRIP_METADATA } from "@/data/mockTripData";
import { useLocale } from "@/hooks/useLocale";
import { formatBdt, pickText, toLocaleDigits } from "@/lib/utils";

const CHECKLIST_STORAGE_KEY = "coxs-bazar-2027-checklist";
const emptySubscribe = () => () => {};

function getChecklistCheckedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to defaults
  }
  return CHECKLIST_ITEMS.filter((item) => item.defaultChecked).map((i) => i.id);
}

const DEFAULT_IDS = CHECKLIST_ITEMS.filter((i) => i.defaultChecked).map((i) => i.id);

export default function DashboardPage() {
  const { locale, messages } = useLocale();

  const checkedIds = useSyncExternalStore(
    emptySubscribe,
    getChecklistCheckedIds,
    () => DEFAULT_IDS
  );

  const completedCount = checkedIds.length;
  const totalChecklist = CHECKLIST_ITEMS.length;
  const progressPercent = Math.round((completedCount / totalChecklist) * 100);

  const quickLinks = [
    { href: "/itinerary", label: messages.nav.itinerary, icon: Calendar },
    { href: "/budget", label: messages.nav.budget, icon: Wallet },
    { href: "/hotel", label: messages.nav.hotel, icon: Building2 },
    { href: "/transportation", label: messages.nav.transportation, icon: Train },
    { href: "/checklist", label: messages.nav.checklist, icon: CheckSquare },
    { href: "/members", label: messages.nav.members, icon: Users },
    { href: "/gps", label: messages.nav.gps, icon: Navigation },
    { href: "/notifications", label: messages.nav.notifications, icon: Bell },
  ];

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "সমন্বিত সারসংক্ষেপ" : "Trip Overview Hub"}
        title={messages.nav.dashboard}
        description={
          locale === "bn"
            ? "সাত সদস্যের কক্সবাজার ২০২৭ সফরের কাউন্টডাউন, বাজেট, প্রস্তুতি অগ্রগতি এবং গুরুত্বপূর্ণ আপডেট এক জায়গায়।"
            : "Central overview of countdown, target budget, preparation progress, upcoming activities, and family announcements."
        }
        breadcrumbLabel={messages.nav.dashboard}
        badgeLabel={locale === "bn" ? "ফ্রন্টএন্ড প্রোটোটাইপ (মক ডেটা)" : "Frontend Prototype (Mock Data)"}
        badgeVariant="ocean"
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Top Row: KPIs + Live Countdown */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#43566B] dark:text-[#9BB0C5]">
                  {locale === "bn" ? "যাত্রার তারিখ" : "Departure Date"}
                </span>
                <Calendar className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
              </div>
              <p className="mt-3 text-xl font-bold text-[#081B2E] dark:text-white">
                {pickText(TRIP_METADATA.displayDate, locale)}
              </p>
              <p className="mt-1 text-xs text-[#43566B] dark:text-[#9BB0C5]">
                {pickText(TRIP_METADATA.departureCity, locale)} →{" "}
                {pickText(TRIP_METADATA.destination, locale)}
              </p>
            </div>

            <div className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#43566B] dark:text-[#9BB0C5]">
                  {locale === "bn" ? "সদস্য সংখ্যা" : "Family Travelers"}
                </span>
                <Users className="h-4 w-4 text-[#E06D3B] dark:text-[#F28C52]" />
              </div>
              <p className="mt-3 text-xl font-bold text-[#081B2E] dark:text-white">
                {toLocaleDigits(TRIP_METADATA.memberCount, locale)}{" "}
                {locale === "bn" ? "জন সদস্য" : "Members"}
              </p>
              <Link
                href="/members"
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline dark:text-[#2DD4BF]"
              >
                <span>{locale === "bn" ? "প্রোফাইল দেখুন" : "View profiles"}</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#43566B] dark:text-[#9BB0C5]">
                  {locale === "bn" ? "লক্ষ্য বাজেট" : "Target Budget"}
                </span>
                <Wallet className="h-4 w-4 text-[#0B3C5D] dark:text-[#38BDF8]" />
              </div>
              <p className="font-mono-tabular mt-3 text-xl font-bold text-[#081B2E] dark:text-white">
                {formatBdt(TRIP_METADATA.totalTargetBudgetBdt, locale)}
              </p>
              <p className="mt-1 text-xs text-[#43566B] dark:text-[#9BB0C5]">
                {formatBdt(TRIP_METADATA.targetPerPersonBdt, locale)}{" "}
                {locale === "bn" ? "/ জনপ্রতি (প্রাক্কলিত)" : "/ person (estimated)"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#43566B] dark:text-[#9BB0C5]">
                  {locale === "bn" ? "প্রস্তুতি অগ্রগতি" : "Prep Progress"}
                </span>
                <CheckSquare className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
              </div>
              <p className="font-mono-tabular mt-3 text-xl font-bold text-[#081B2E] dark:text-white">
                {toLocaleDigits(progressPercent, locale)}%{" "}
                <span className="text-xs font-normal text-[#43566B] dark:text-[#9BB0C5]">
                  ({toLocaleDigits(completedCount, locale)}/{toLocaleDigits(totalChecklist, locale)})
                </span>
              </p>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#0B3C5D]/10 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-[#0D9488] transition-all duration-500 dark:bg-[#2DD4BF]"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <CountdownTimer />
          </div>
        </div>

        {/* Middle Row: Upcoming Activities + Announcements */}
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#0B3C5D]/10 pb-4 dark:border-white/10">
              <h2 className="text-lg font-bold text-[#081B2E] dark:text-white">
                {locale === "bn" ? "সম্ভাব্য ভ্রমণ ধাপসমূহ" : "Upcoming Tentative Milestones"}
              </h2>
              <Link
                href="/itinerary"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline dark:text-[#2DD4BF]"
              >
                <span>{locale === "bn" ? "পূর্ণ সূচি" : "Full itinerary"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-4 space-y-3.5">
              {ITINERARY_PREVIEW.map((day) => (
                <div
                  key={day.dayNumber}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-[#0B3C5D]/8 bg-[#FAF8F4] p-4 dark:border-white/8 dark:bg-[#07131F] sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#0B3C5D] px-2 py-0.5 text-[11px] font-bold text-white dark:bg-[#163654] dark:text-[#7DD3FC]">
                        {pickText(day.dayLabel, locale)}
                      </span>
                      <span className="text-xs text-[#43566B] dark:text-[#9BB0C5]">
                        {pickText(day.dateLabel, locale)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-[#081B2E] dark:text-white">
                      {pickText(day.title, locale)}
                    </p>
                  </div>
                  <StatusBadge
                    label={messages.itinerary.statusBadge}
                    variant="tentative"
                  />
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#0B3C5D]/10 pb-4 dark:border-white/10">
              <h2 className="text-lg font-bold text-[#081B2E] dark:text-white">
                {locale === "bn" ? "গুরুত্বপূর্ণ ঘোষণা ও অ্যালার্ট" : "Key Announcements & Alerts"}
              </h2>
              <Link
                href="/notifications"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] hover:underline dark:text-[#2DD4BF]"
              >
                <span>{locale === "bn" ? "সব দেখুন" : "View all"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-4 space-y-3.5">
              {MOCK_NOTIFICATIONS.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#0B3C5D]/8 bg-[#FAF8F4] p-4 dark:border-white/8 dark:bg-[#07131F]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E06D3B] dark:text-[#F28C52]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {pickText(item.timestamp, locale)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#081B2E] dark:text-white">
                    {pickText(item.title, locale)}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                    {pickText(item.body, locale)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Quick Navigation */}
        <section className="mt-10">
          <h2 className="text-lg font-bold text-[#081B2E] dark:text-white">
            {locale === "bn" ? "দ্রুত নেভিগেশন" : "Quick Navigation"}
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between rounded-xl border border-[#0B3C5D]/10 bg-white px-4 py-3.5 text-sm font-semibold text-[#081B2E] shadow-xs transition-all hover:border-[#0D9488]/40 hover:shadow-sm dark:border-white/10 dark:bg-[#0D1F31] dark:text-white"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                    <span>{item.label}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#64748B]" />
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
