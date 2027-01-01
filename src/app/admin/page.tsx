"use client";

import React, { useMemo, useState } from "react";
import {
  Bell,
  ImageIcon,
  Megaphone,
  ShieldAlert,
  Train,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { WorkspaceTripBar } from "@/components/layout/WorkspaceTripBar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getDestinationConfig } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import { generateTripNotifications } from "@/lib/tripGenerator";
import { cn, formatBdt, pickText, toLocaleDigits } from "@/lib/utils";

type AdminTab = "overview" | "members" | "announcements" | "tickets" | "gallery";

export default function AdminPage() {
  const { locale, messages } = useLocale();
  const { activeTrip } = useTrips();
  const dest = getDestinationConfig(activeTrip.destinationId);
  const { alertRules } = useMemo(
    () => generateTripNotifications(activeTrip),
    [activeTrip]
  );

  const [tab, setTab] = useState<AdminTab>("overview");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftSubmitted, setDraftSubmitted] = useState(false);

  const tabs: {
    key: AdminTab;
    label: { bn: string; en: string };
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: "overview", label: { bn: "ওভারভিউ", en: "Overview" }, icon: ShieldAlert },
    { key: "members", label: { bn: "ভ্রমণসঙ্গী", en: "Travelers" }, icon: Users },
    { key: "announcements", label: { bn: "ঘোষণা", en: "Announcements" }, icon: Megaphone },
    { key: "tickets", label: { bn: "বুকিং অ্যালার্ট", en: "Booking Alerts" }, icon: Train },
    { key: "gallery", label: { bn: "গ্যালারি", en: "Gallery" }, icon: ImageIcon },
  ];

  const handleDraftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    setDraftSubmitted(true);
    setDraftTitle("");
  };

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "ট্রিপ সমন্বয়কারী প্যানেল" : "Trip Coordinator Console"}
        title={messages.nav.admin}
        description={
          locale === "bn"
            ? `${activeTrip.title} পরিচালনার জন্য সমন্বয়কারীর ভিজ্যুয়াল প্রোটোটাইপ (ফ্রন্টএন্ড মক ইন্টারফেস)।`
            : `Visual coordinator prototype for managing ${activeTrip.title} travelers, alerts, and trip visuals.`
        }
        breadcrumbLabel={messages.nav.admin}
        badgeLabel={locale === "bn" ? "ভিজ্যুয়াল প্রোটোটাইপ" : "Visual Prototype"}
        badgeVariant="tentative"
      />

      <WorkspaceTripBar />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-start gap-3 rounded-2xl border border-[#E06D3B]/35 bg-[#E06D3B]/10 p-4 text-sm text-[#081B2E] dark:border-[#F28C52]/35 dark:bg-[#F28C52]/12 dark:text-[#F3F7FB]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#E06D3B] dark:text-[#F28C52]" />
          <p className="text-xs leading-relaxed sm:text-sm">
            {locale === "bn"
              ? "নিরাপত্তা নোট: এটি কেবল ফ্রন্টএন্ড UI প্রোটোটাইপ। সুপাবেস Auth ও Row Level Security যুক্ত হওয়ার পর প্রকৃত সমন্বয়কারী অনুমতি কার্যকর হবে।"
              : "Security Notice: Frontend UI prototype only. Server-side permissions via Supabase Auth & RLS will enforce real coordinator access in Phase 5."}
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-2 border-b border-[#0B3C5D]/10 pb-4 dark:border-white/10">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm",
                  tab === item.key
                    ? "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                    : "border border-[#0B3C5D]/15 bg-white text-[#43566B] hover:text-[#081B2E] dark:border-white/15 dark:bg-[#0D1F31] dark:text-[#B1C2D4]"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{pickText(item.label, locale)}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-8">
          {tab === "overview" && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: { bn: "সক্রিয় যাত্রী", en: "Travelers" },
                  value: toLocaleDigits(activeTrip.travelers.length, locale),
                  note: { bn: "ট্রিপ সেটআপ অনুযায়ী", en: "Matched to trip config" },
                },
                {
                  label: { bn: "মোট লক্ষ্য বাজেট", en: "Target Budget" },
                  value: formatBdt(activeTrip.totalBudgetBdt, locale),
                  note: { bn: "প্রাক্কলিত লক্ষ্য", en: "Estimated target" },
                },
                {
                  label: { bn: "পরিকল্পিত অ্যালার্ট", en: "Alert Rules" },
                  value: toLocaleDigits(alertRules.length, locale),
                  note: { bn: "১ দিন, ৩০ মি, ৫ মি, ওপেনিং", en: "1d, 30m, 5m, opening" },
                },
                {
                  label: { bn: "গ্যালারি ছবি", en: "Gallery Items" },
                  value: toLocaleDigits(dest.gallery.length, locale),
                  note: dest.name,
                },
              ].map((stat, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#43566B] dark:text-[#9BB0C5]">
                    {pickText(stat.label, locale)}
                  </p>
                  <p className="font-mono-tabular mt-2 text-2xl font-bold text-[#081B2E] dark:text-white">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-xs text-[#0D9488] dark:text-[#2DD4BF]">
                    {pickText(stat.note, locale)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === "members" && (
            <section className="overflow-hidden rounded-2xl border border-[#0B3C5D]/10 bg-white shadow-xs dark:border-white/10 dark:bg-[#0D1F31]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FAF8F4] text-xs uppercase text-[#43566B] dark:bg-[#07131F] dark:text-[#9BB0C5]">
                    <tr>
                      <th className="px-6 py-3.5">{locale === "bn" ? "যাত্রী" : "Traveler"}</th>
                      <th className="px-6 py-3.5">{locale === "bn" ? "ভূমিকা" : "Role"}</th>
                      <th className="px-6 py-3.5">{locale === "bn" ? "রুম" : "Room"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0B3C5D]/8 dark:divide-white/8">
                    {activeTrip.travelers.map((t) => (
                      <tr key={t.id}>
                        <td className="px-6 py-4 font-semibold text-[#081B2E] dark:text-white">
                          {t.name}
                        </td>
                        <td className="px-6 py-4 text-xs text-[#43566B] dark:text-[#B1C2D4]">
                          {t.role === "coordinator"
                            ? locale === "bn"
                              ? "সমন্বয়কারী"
                              : "Coordinator"
                            : locale === "bn"
                              ? "সদস্য"
                              : "Member"}
                        </td>
                        <td className="px-6 py-4 text-xs text-[#43566B] dark:text-[#B1C2D4]">
                          {t.roomGroup}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {tab === "announcements" && (
            <form
              onSubmit={handleDraftSubmit}
              className="max-w-xl rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]"
            >
              <h2 className="text-base font-bold text-[#081B2E] dark:text-white">
                {locale === "bn"
                  ? "নতুন ঘোষণা খসড়া (ডেমো ফর্ম)"
                  : "Draft Announcement (Demo Form)"}
              </h2>
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => {
                  setDraftTitle(e.target.value);
                  setDraftSubmitted(false);
                }}
                placeholder={
                  locale === "bn"
                    ? "ট্রিপের সকল যাত্রীর জন্য ঘোষণা লিখুন..."
                    : "Write an update for travelers on this trip..."
                }
                className="mt-4 w-full rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#081B2E] focus:border-[#0D9488] focus:outline-none dark:border-white/15 dark:bg-[#07131F] dark:text-white"
              />
              <button
                type="submit"
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0B3C5D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0d4d78] dark:bg-[#0D9488]"
              >
                <Megaphone className="h-3.5 w-3.5" />
                <span>{locale === "bn" ? "ডেমো যাচাই" : "Preview Draft"}</span>
              </button>
              {draftSubmitted && (
                <p className="mt-3 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                  {locale === "bn"
                    ? "ডেমো প্রিভিউ সম্পন্ন (ব্যাকএন্ডে সংরক্ষিত হয়নি)।"
                    : "Demo preview acknowledged (no backend database connected)."}
                </p>
              )}
            </form>
          )}

          {tab === "tickets" && (
            <div className="grid gap-4 md:grid-cols-2">
              {alertRules.map((rule) => (
                <div
                  key={rule.id}
                  className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-[#081B2E] dark:text-white">
                      <Bell className="h-4 w-4 text-[#E06D3B]" />
                      {pickText(rule.timingLabel, locale)}
                    </span>
                    <StatusBadge
                      label={locale === "bn" ? "পরিকল্পিত" : "Planned"}
                      variant="target"
                    />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                    {pickText(rule.description, locale)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {tab === "gallery" && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {dest.gallery.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#0B3C5D]/10 bg-white p-4 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]"
                >
                  <div>
                    <p className="text-sm font-bold text-[#081B2E] dark:text-white">
                      {pickText(item.title, locale)}
                    </p>
                    <p className="mt-0.5 text-xs text-[#43566B] dark:text-[#9BB0C5]">
                      {pickText(item.category, locale)} • {pickText(item.location, locale)}
                    </p>
                  </div>
                  <StatusBadge
                    label={locale === "bn" ? "নমুনা" : "Sample"}
                    variant="ocean"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
