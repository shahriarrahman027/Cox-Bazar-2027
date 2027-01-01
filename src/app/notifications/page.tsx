"use client";

import React, { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { Bell, CheckCheck, Clock, Megaphone, Train, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { WorkspaceTripBar } from "@/components/layout/WorkspaceTripBar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import { generateTripNotifications } from "@/lib/tripGenerator";
import { cn, pickText, toLocaleDigits } from "@/lib/utils";
import type { NotificationCategory } from "@/types/trip";

const NOTIF_EVENT = "tripcraft-notif-change";
const readCache = new Map<
  string,
  { raw: string | null; parsed: string[]; defaults: string[] }
>();

function subscribeNotifs(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(NOTIF_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(NOTIF_EVENT, callback);
  };
}

function readNotifSnapshot(tripId: string, defaults: string[]): string[] {
  const key = `tripcraft-notif-${tripId}`;
  try {
    const raw = window.localStorage.getItem(key);
    const existing = readCache.get(key);
    if (raw === null) {
      if (existing && existing.raw === null) return existing.defaults;
      readCache.set(key, { raw: null, parsed: defaults, defaults });
      return defaults;
    }
    if (existing && existing.raw === raw) return existing.parsed;
    const parsed = JSON.parse(raw);
    const result = Array.isArray(parsed) ? parsed : defaults;
    readCache.set(key, { raw, parsed: result, defaults });
    return result;
  } catch {
    return defaults;
  }
}

const CAT_ICONS: Record<
  NotificationCategory,
  React.ComponentType<{ className?: string }>
> = {
  ticket: Train,
  announcement: Megaphone,
  traveler: Users,
};

export default function NotificationsPage() {
  const { locale, messages } = useLocale();
  const { activeTrip } = useTrips();
  const [filter, setFilter] = useState<"all" | NotificationCategory>("all");

  const { notifications, alertRules } = useMemo(
    () => generateTripNotifications(activeTrip),
    [activeTrip]
  );

  const defaultReadIds = useMemo(
    () => notifications.filter((n) => n.defaultRead).map((n) => n.id),
    [notifications]
  );

  const getClientSnapshot = useCallback(
    () => readNotifSnapshot(activeTrip.id, defaultReadIds),
    [activeTrip.id, defaultReadIds]
  );
  const getServerSnapshot = useCallback(() => defaultReadIds, [defaultReadIds]);

  const readIds = useSyncExternalStore(
    subscribeNotifs,
    getClientSnapshot,
    getServerSnapshot
  );

  const saveReadIds = useCallback(
    (next: string[]) => {
      const key = `tripcraft-notif-${activeTrip.id}`;
      try {
        const serialized = JSON.stringify(next);
        window.localStorage.setItem(key, serialized);
        readCache.set(key, {
          raw: serialized,
          parsed: next,
          defaults: defaultReadIds,
        });
      } catch {
        // Ignore storage failures
      }
      window.dispatchEvent(new Event(NOTIF_EVENT));
    },
    [activeTrip.id, defaultReadIds]
  );

  const toggleRead = (id: string) => {
    const current = readNotifSnapshot(activeTrip.id, defaultReadIds);
    const exists = current.includes(id);
    const next = exists ? current.filter((r) => r !== id) : [...current, id];
    saveReadIds(next);
  };

  const markAllRead = () => {
    saveReadIds(notifications.map((n) => n.id));
  };

  const unreadCount = notifications.filter(
    (n) => !readIds.includes(n.id)
  ).length;

  const filtered =
    filter === "all"
      ? notifications
      : notifications.filter((n) => n.category === filter);

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "সতর্কতা ও ঘোষণা" : "Alerts & Updates"}
        title={messages.nav.notifications}
        description={
          locale === "bn"
            ? `${activeTrip.title} ট্রিপের বুকিং সতর্কতা ও আপডেট কেন্দ্র।`
            : `Notification center and planned booking alert milestones for ${activeTrip.title}.`
        }
        breadcrumbLabel={messages.nav.notifications}
        badgeLabel={
          locale === "bn"
            ? `${toLocaleDigits(unreadCount, locale)}টি অপঠিত`
            : `${unreadCount} Unread`
        }
        badgeVariant={unreadCount > 0 ? "tentative" : "target"}
      />

      <WorkspaceTripBar />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <section className="lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "all", bn: "সকল", en: "All" },
                    { key: "ticket", bn: "টিকিট ও যাত্রা", en: "Transit Alerts" },
                    { key: "announcement", bn: "ঘোষণা", en: "Announcements" },
                    { key: "traveler", bn: "সদস্য আপডেট", en: "Traveler Updates" },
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
                  {locale === "bn" ? "সব পঠিত চিহ্নিত করুন" : "Mark all read"}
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

          <section className="lg:col-span-5">
            <div className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]">
              <div className="flex items-center justify-between gap-2 border-b border-[#0B3C5D]/10 pb-4 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-[#E06D3B] dark:text-[#F28C52]" />
                  <h2 className="text-base font-bold text-[#081B2E] dark:text-white">
                    {locale === "bn"
                      ? "পরিকল্পিত বুকিং অ্যালার্ট"
                      : "Planned Booking Alerts"}
                  </h2>
                </div>
                <StatusBadge
                  label={locale === "bn" ? "ভবিষ্যৎ সূচি" : "Future Plan"}
                  variant="tentative"
                />
              </div>

              <div className="mt-5 space-y-3.5">
                {alertRules.map((rule) => (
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
