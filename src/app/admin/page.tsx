"use client";

import React, { useState } from "react";
import {
  Bell,
  ImageIcon,
  Megaphone,
  ShieldAlert,
  Train,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  ADMIN_ANNOUNCEMENTS_MOCK,
  FAMILY_MEMBERS_PLACEHOLDER,
  PLANNED_TICKET_ALERT_RULES,
} from "@/data/mockOperationsData";
import { GALLERY_PREVIEW } from "@/data/mockTripData";
import { useLocale } from "@/hooks/useLocale";
import { cn, pickText, toLocaleDigits } from "@/lib/utils";

type AdminTab = "overview" | "members" | "announcements" | "tickets" | "gallery";

export default function AdminPage() {
  const { locale, messages } = useLocale();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftSubmitted, setDraftSubmitted] = useState(false);

  const tabs: {
    key: AdminTab;
    label: { bn: string; en: string };
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { key: "overview", label: { bn: "ওভারভিউ", en: "Overview" }, icon: ShieldAlert },
    { key: "members", label: { bn: "সদস্য ব্যবস্থাপনা", en: "Members" }, icon: Users },
    { key: "announcements", label: { bn: "ঘোষণা", en: "Announcements" }, icon: Megaphone },
    { key: "tickets", label: { bn: "টিকিট ও অ্যালার্ট", en: "Tickets & Alerts" }, icon: Train },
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
        eyebrow={locale === "bn" ? "সমন্বয়কারী কন্ট্রোল (প্রোটোটাইপ)" : "Coordinator Console (Prototype)"}
        title={messages.nav.admin}
        description={
          locale === "bn"
            ? "একজন ভ্রমণ সমন্বয়কারীর জন্য সদস্য, ঘোষণা, টিকিট মনিটরিং, নোটিফিকেশন ও গ্যালারি ব্যবস্থাপনার ফ্রন্টএন্ড ভিজ্যুয়াল প্রোটোটাইপ।"
            : "Visual frontend prototype for one trip coordinator to manage trip details, members, announcements, ticket monitoring, and gallery items."
        }
        breadcrumbLabel={messages.nav.admin}
        badgeLabel={locale === "bn" ? "ভিজ্যুয়াল প্রোটোটাইপ" : "Visual Prototype"}
        badgeVariant="tentative"
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Security Boundary Notice */}
        <div className="flex items-start gap-3 rounded-2xl border border-[#E06D3B]/35 bg-[#E06D3B]/10 p-4 text-sm text-[#081B2E] dark:border-[#F28C52]/35 dark:bg-[#F28C52]/12 dark:text-[#F3F7FB]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#E06D3B] dark:text-[#F28C52]" />
          <p className="text-xs leading-relaxed sm:text-sm">
            {locale === "bn"
              ? "নিরাপত্তা নোট: এটি কেবল ফ্রন্টএন্ড UI প্রোটোটাইপ। ক্লায়েন্ট-সাইড বাটনে প্রকৃত অ্যাডমিন অনুমতি নির্ধারিত হয় না—সুপাবেস Auth ও Row Level Security যুক্ত হওয়ার পর প্রকৃত অ্যাডমিন সুরক্ষা কার্যকর হবে।"
              : "Security Notice: This is a mock frontend prototype. Client-side routes or role labels never grant real authorization; true admin access control will be enforced server-side via Supabase Auth & RLS."}
          </p>
        </div>

        {/* Admin Tabs */}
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

        {/* Tab Panels */}
        <div className="mt-8">
          {tab === "overview" && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: { bn: "সদস্য প্রোফাইল", en: "Member Profiles" },
                  value: toLocaleDigits(FAMILY_MEMBERS_PLACEHOLDER.length, locale),
                  note: { bn: "নমুনা প্রোফাইল প্রস্তুত", en: "Placeholder profiles staged" },
                },
                {
                  label: { bn: "হোটেল ও ট্রেন অবস্থা", en: "Booking Status" },
                  value: locale === "bn" ? "সম্ভাব্য" : "Pending",
                  note: { bn: "এখনো চূড়ান্ত হয়নি", en: "Awaiting ticket & room lock" },
                },
                {
                  label: { bn: "পরিকল্পিত টিকিট অ্যালার্ট", en: "Ticket Alert Rules" },
                  value: toLocaleDigits(PLANNED_TICKET_ALERT_RULES.length, locale),
                  note: { bn: "১ দিন, ৩০ মি, ৫ মি, ওপেনিং", en: "1d, 30m, 5m, opening" },
                },
                {
                  label: { bn: "গ্যালারি ছবি", en: "Gallery Visuals" },
                  value: toLocaleDigits(GALLERY_PREVIEW.length, locale),
                  note: { bn: "প্রদর্শনী ছবি সক্রিয়", en: "Placeholder frames active" },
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
                      <th className="px-6 py-3.5">{locale === "bn" ? "সদস্য" : "Member"}</th>
                      <th className="px-6 py-3.5">{locale === "bn" ? "ভূমিকা" : "Role"}</th>
                      <th className="px-6 py-3.5">{locale === "bn" ? "রুম গ্রুপ" : "Room Group"}</th>
                      <th className="px-6 py-3.5">{locale === "bn" ? "অবস্থা" : "Status"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#0B3C5D]/8 dark:divide-white/8">
                    {FAMILY_MEMBERS_PLACEHOLDER.map((m) => (
                      <tr key={m.id}>
                        <td className="px-6 py-4 font-semibold text-[#081B2E] dark:text-white">
                          {pickText(m.displayName, locale)}
                        </td>
                        <td className="px-6 py-4 text-xs text-[#43566B] dark:text-[#B1C2D4]">
                          {pickText(m.role, locale)}
                        </td>
                        <td className="px-6 py-4 text-xs text-[#43566B] dark:text-[#B1C2D4]">
                          {pickText(m.roomGroup, locale)}
                        </td>
                        <td className="px-6 py-4">
                          <StatusBadge
                            label={locale === "bn" ? "নমুনা প্রোফাইল" : "Sample"}
                            variant="ocean"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {tab === "announcements" && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleDraftSubmit}
                className="rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] lg:col-span-5"
              >
                <h2 className="text-base font-bold text-[#081B2E] dark:text-white">
                  {locale === "bn"
                    ? "নতুন ঘোষণা খসড়া (ডেমো ফর্ম)"
                    : "Draft Announcement (Demo Form)"}
                </h2>
                <p className="mt-1 text-xs text-[#43566B] dark:text-[#9BB0C5]">
                  {locale === "bn"
                    ? "এটি ব্যাকএন্ডে সেভ হয় না—কেবল UI প্রদর্শনের জন্য।"
                    : "UI preview only; does not persist to a backend database yet."}
                </p>

                <label className="mt-4 block text-xs font-semibold text-[#081B2E] dark:text-white">
                  {locale === "bn" ? "ঘোষণার শিরোনাম" : "Announcement Title"}
                </label>
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => {
                    setDraftTitle(e.target.value);
                    setDraftSubmitted(false);
                  }}
                  placeholder={
                    locale === "bn"
                      ? "যেমন: রাত ৯টার মধ্যে ব্যাগ গোছানো..."
                      : "e.g., Confirm train seat preferences..."
                  }
                  className="mt-2 w-full rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#081B2E] focus:border-[#0D9488] focus:outline-none dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                />

                <button
                  type="submit"
                  className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#0B3C5D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0d4d78] dark:bg-[#0D9488]"
                >
                  <Megaphone className="h-3.5 w-3.5" />
                  <span>
                    {locale === "bn" ? "ডেমো খসড়া যাচাই" : "Preview Draft"}
                  </span>
                </button>

                {draftSubmitted && (
                  <p className="mt-3 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                    {locale === "bn"
                      ? "ডেমো প্রিভিউ সম্পন্ন হয়েছে (কোনো ডেটাবেজে সংরক্ষিত হয়নি)।"
                      : "Demo preview acknowledged (no backend database connected)."}
                  </p>
                )}
              </form>

              <div className="space-y-3 rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] lg:col-span-7">
                <h2 className="text-base font-bold text-[#081B2E] dark:text-white">
                  {locale === "bn" ? "বিদ্যমান নমুনা ঘোষণা" : "Staged Announcements"}
                </h2>
                {ADMIN_ANNOUNCEMENTS_MOCK.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0B3C5D]/8 bg-[#FAF8F4] p-4 dark:border-white/8 dark:bg-[#07131F]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#081B2E] dark:text-white">
                        {pickText(a.title, locale)}
                      </p>
                      <p className="mt-1 text-xs text-[#43566B] dark:text-[#9BB0C5]">
                        {pickText(a.audience, locale)} • {pickText(a.dateLabel, locale)}
                      </p>
                    </div>
                    <StatusBadge
                      label={pickText(a.status, locale)}
                      variant="tentative"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "tickets" && (
            <div className="grid gap-4 md:grid-cols-2">
              {PLANNED_TICKET_ALERT_RULES.map((rule) => (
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
                      label={locale === "bn" ? "পরিকল্পিত নিয়ম" : "Planned Rule"}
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
              {GALLERY_PREVIEW.map((item) => (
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
