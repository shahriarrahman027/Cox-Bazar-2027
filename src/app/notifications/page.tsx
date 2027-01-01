"use client";

import React, { useCallback, useState, useSyncExternalStore } from "react";
import { Bell, CheckCheck, Clock, Megaphone, Train, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  MOCK_NOTIFICATIONS,
  PLANNED_TICKET_ALERT_RULES,
} from "@/data/mockOperationsData";
import { useLocale } from "@/hooks/useLocale";
import { cn, pickText, toLocaleDigits } from "@/lib/utils";
import type { NotificationCategory } from "@/types/trip";

const STORAGE_KEY = "coxs-bazar-2027-read-notifications";
const NOTIF_EVENT = "coxs-bazar-notif-change";
const DEFAULT_READ_IDS = MOCK_NOTIFICATIONS.filter((n) => n.defaultRead).map(
  (n) => n.id
);

let cachedRaw: string | null = null;
let cachedReadIds: string[] = DEFAULT_READ_IDS;

function subscribeNotifs(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(NOTIF_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(NOTIF_EVENT, callback);
  };
}

function getReadSnapshot(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      cachedRaw = null;
      cachedReadIds = DEFAULT_READ_IDS;
      return DEFAULT_READ_IDS;
    }
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      const parsed = JSON.parse(raw);
      cachedReadIds = Array.isArray(parsed) ? parsed : DEFAULT_READ_IDS;
    }
    return cachedReadIds;
  } catch {
    return DEFAULT_READ_IDS;
  }
}

function getReadServerSnapshot(): string[] {
  return DEFAULT_READ_IDS;
}

const CAT_ICONS: Record<
  NotificationCategory,
  React.ComponentType<{ className?: string }>
> = {
  ticket: Train,
  announcement: Megaphone,
  family: Users,
};

export default function NotificationsPage() {
  const { locale, messages } = useLocale();
  const [filter, setFilter] = useState<"all" | NotificationCategory>("all");

  const readIds = useSyncExternalStore(
    subscribeNotifs,
    getReadSnapshot,
    getReadServerSnapshot
  );

  const saveReadIds = useCallback((next: string[]) => {
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedReadIds = next;
    } catch {
      // Ignore storage failures
    }
    window.dispatchEvent(new Event(NOTIF_EVENT));
  }, []);

  const toggleRead = (id: string) => {
    const exists = readIds.includes(id);
    const next = exists ? readIds.filter((r) => r !== id) : [...readIds, id];
    saveReadIds(next);
  };

  const markAllRead = () => {
    saveReadIds(MOCK_NOTIFICATIONS.map((n) => n.id));
  };

  const unreadCount = MOCK_NOTIFICATIONS.filter(
    (n) => !readIds.includes(n.id)
  ).length;

  const filtered =
    filter === "all"
      ? MOCK_NOTIFICATIONS
      : MOCK_NOTIFICATIONS.filter((n) => n.category === filter);

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "সতর্কতা ও ঘোষণা" : "Alerts & Updates"}
        title={messages.nav.notifications}
        description={
          locale === "bn"
            ? "ট্রেনের টিকিট খোলার আসন্ন সতর্কতা সময়সূচি এবং পরিবারের জন্য সকল ঘোষণা।"
            : "Notification center for planned train ticket opening alerts, trip announcements, and family coordination updates."
        }
        breadcrumbLabel={messages.nav.notifications}
        badgeLabel={
          locale === "bn"
            ? `${toLocaleDigits(unreadCount, locale)}টি অপঠিত`
            : `${unreadCount} Unread`
        }
        badgeVariant={unreadCount > 0 ? "tentative" : "target"}
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Notification Feed */}
          <section className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "all", bn: "সকল", en: "All" },
                    { key: "ticket", bn: "ট্রেন টিকিট", en: "Ticket Alerts" },
                    { key: "announcement", bn: "ঘোষণা", en: "Announcements" },
                    { key: "family", bn: "পরিবার", en: "Family Updates" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={cn(
                      "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                      filter === tab.key
                        ? "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                        : "border border-[#0B3C5D]/15 bg-white text-[#43566B] dark:border-white/15 dark:bg-[#0D1F31] dark:text-[#B1C2D4]"
                    )}
                  >
                    {tab[locale]}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#0D9488] hover:underline dark:text-[#2DD4BF]"
              >
                <CheckCheck className="h-4 w-4" />
                <span>
                  {locale === "bn" ? "সব পঠিত হিসেবে চিহ্নিত করুন" : "Mark all read"}
                </span>
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {filtered.map((item) => {
                const isRead = readIds.includes(item.id);
                const Icon = CAT_ICONS[item.category];
                return (
                  <article
                    key={item.id}
                    className={cn(
                      "rounded-2xl border p-5 transition-all",
                      isRead
                        ? "border-[#0B3C5D]/8 bg-white/80 dark:border-white/8 dark:bg-[#0D1F31]/70"
                        : "border-[#0D9488]/35 bg-white shadow-xs dark:border-[#2DD4BF]/35 dark:bg-[#0D1F31]"
                    )}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <span
                          className={cn(
                            "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                            isRead
                              ? "bg-[#0B3C5D]/8 text-[#43566B] dark:bg-white/10 dark:text-[#9BB0C5]"
                              : "bg-[#E06D3B]/15 text-[#E06D3B] dark:bg-[#F28C52]/20 dark:text-[#F9AD7F]"
                          )}
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            {!isRead && (
                              <span className="h-2 w-2 rounded-full bg-[#E06D3B]" />
                            )}
                            <span className="text-xs font-medium text-[#64748B] dark:text-[#9BB0C5]">
                              {pickText(item.timestamp, locale)}
                            </span>
                          </div>
                          <h2 className="mt-1 text-base font-bold text-[#081B2E] dark:text-white">
                            {pickText(item.title, locale)}
                          </h2>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                            {pickText(item.body, locale)}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleRead(item.id)}
                        className="shrink-0 cursor-pointer rounded-full border border-[#0B3C5D]/12 px-3 py-1 text-[11px] font-semibold text-[#0B3C5D] hover:bg-[#0B3C5D]/6 dark:border-white/15 dark:text-[#7DD3FC]"
                      >
                        {isRead
                          ? locale === "bn"
                            ? "অপঠিত করুন"
                            : "Mark unread"
                          : locale === "bn"
                            ? "পঠিত"
                            : "Mark read"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Planned Train Ticket Alert Schedule */}
          <section className="lg:col-span-5">
            <div className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]">
              <div className="flex items-center justify-between gap-2 border-b border-[#0B3C5D]/10 pb-4 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-[#E06D3B] dark:text-[#F28C52]" />
                  <h2 className="text-base font-bold text-[#081B2E] dark:text-white">
                    {locale === "bn"
                      ? "পরিকল্পিত ট্রেন টিকিট অ্যালার্ট"
                      : "Planned Train Ticket Alerts"}
                  </h2>
                </div>
                <StatusBadge
                  label={locale === "bn" ? "ভবিষ্যৎ সূচি" : "Future Plan"}
                  variant="tentative"
                />
              </div>

              <p className="mt-4 text-xs leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                {locale === "bn"
                  ? "এটি ভবিষ্যতে টিকিট ছাড়ার আগে ৪ ধাপে অ্যালার্ট পাঠানোর ডিজাইন রূপরেখা (এখনো লাইভ শিডিউল চালু নয়)।"
                  : "Planned 4-stage notification milestones ahead of train ticket opening (visual blueprint only; real push scheduling connects in Phase 5)."}
              </p>

              <div className="mt-5 space-y-3.5">
                {PLANNED_TICKET_ALERT_RULES.map((rule) => (
                  <div
                    key={rule.id}
                    className="rounded-2xl border border-[#0B3C5D]/8 bg-[#FAF8F4] p-4 dark:border-white/8 dark:bg-[#07131F]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B3C5D] dark:text-[#5EEAD4]">
                        <Clock className="h-3.5 w-3.5 text-[#E06D3B]" />
                        {pickText(rule.timingLabel, locale)}
                      </span>
                      <span className="rounded-full bg-[#0D9488]/12 px-2.5 py-0.5 text-[10px] font-semibold text-[#0A6E65] dark:bg-[#2DD4BF]/15 dark:text-[#5EEAD4]">
                        {pickText(rule.channelNote, locale)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                      {pickText(rule.description, locale)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
