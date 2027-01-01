"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  MapPin,
  Navigation,
  Power,
  Shield,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { GPS_DEMO_MEMBERS } from "@/data/mockOperationsData";
import { useLocale } from "@/hooks/useLocale";
import { cn, pickText } from "@/lib/utils";

export default function GpsSharingPage() {
  const { locale, messages } = useLocale();
  const [mySharingActive, setMySharingActive] = useState(true);

  const members = GPS_DEMO_MEMBERS.map((m) =>
    m.memberId === "member-3"
      ? {
          ...m,
          sharingEnabled: mySharingActive,
          zoneName: mySharingActive
            ? m.zoneName
            : { bn: "আপনি শেয়ারিং বন্ধ রেখেছেন", en: "Sharing paused by you" },
        }
      : m
  );

  const activeCount = members.filter((m) => m.sharingEnabled).length;

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "পারিবারিক সমন্বয় (ডেমো)" : "Family Coordination (Demo)"}
        title={messages.nav.gps}
        description={
          locale === "bn"
            ? "ভবিষ্যতে সফরের সময় সাতজন সদস্য স্বেচ্ছায় একে অপরের অবস্থান দেখতে পারবেন। নিচে ইন্টারফেসটির একটি নমুনা ডেমো প্রদর্শিত হচ্ছে।"
            : "Future mutual location sharing interface so our seven family members can locate each other when opted in. Currently running in a clearly labeled demonstration state."
        }
        breadcrumbLabel={messages.nav.gps}
        badgeLabel={locale === "bn" ? "ডেমো প্রদর্শনী (লাইভ GPS নয়)" : "Demonstration Mode (Not Live GPS)"}
        badgeVariant="tentative"
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Important Non-Live GPS Notice */}
        <div className="flex items-start gap-3 rounded-2xl border border-[#E06D3B]/35 bg-[#E06D3B]/10 p-4 text-sm text-[#081B2E] dark:border-[#F28C52]/35 dark:bg-[#F28C52]/12 dark:text-[#F3F7FB]">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E06D3B] dark:text-[#F28C52]" />
          <div>
            <p className="font-bold">
              {locale === "bn"
                ? "গুরুত্বপূর্ণ: এটি কেবল ডেমো ইন্টারফেস—বাস্তব জিপিএস ট্র্যাকিং চালু নেই"
                : "Important: Demonstration State Only — No Live GPS Active"}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
              {locale === "bn"
                ? "ব্রাউজারের লোকেশন পারমিশন এবং রিয়েল-টাইম সুপাবেস সিঙ্ক পরবর্তী ব্যাকএন্ড ধাপে যুক্ত হবে। অবস্থান শেয়ারিং সম্পূর্ণ ঐচ্ছিক এবং প্রতিটি সদস্য যেকোনো সময় বন্ধ করতে পারবেন।"
                : "Real browser geolocation permission and Supabase real-time sync will be connected in Phase 5. Sharing is strictly voluntary and controlled individually by each member."}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Demo Coastal Map Canvas */}
          <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0B3C5D]/10 pb-4 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Navigation className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                <h2 className="text-base font-bold text-[#081B2E] dark:text-white">
                  {locale === "bn"
                    ? "পারিবারিক অবস্থান মানচিত্র (নমুনা ডেমো)"
                    : "Family Zone Map (Demo Canvas)"}
                </h2>
              </div>
              <StatusBadge
                label={
                  locale === "bn"
                    ? `${activeCount} জন শেয়ারিং চালু (ডেমো)`
                    : `${activeCount} Sharing (Demo)`
                }
                variant="target"
              />
            </div>

            {/* Schematic Coastal Canvas */}
            <div className="relative mt-5 aspect-[16/11] w-full overflow-hidden rounded-2xl border border-[#0B3C5D]/15 bg-gradient-to-br from-[#DCEEF8] via-[#EDF5F9] to-[#E6D5B8]/60 dark:border-white/12 dark:from-[#081B2E] dark:via-[#0B2A42] dark:to-[#11273D]">
              {/* Stylized Coastline Band */}
              <div className="absolute inset-y-0 right-0 w-1/3 bg-[#0D9488]/15 dark:bg-[#2DD4BF]/12" />
              <span className="absolute right-4 top-4 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#0B3C5D] dark:bg-[#081B2E]/85 dark:text-[#5EEAD4]">
                {locale === "bn" ? "বঙ্গোপসাগর উপকূল (ডেমো)" : "Bay of Bengal Shore (Demo)"}
              </span>

              {members.map((m) =>
                m.sharingEnabled ? (
                  <div
                    key={m.id}
                    style={{ left: `${m.mapX}%`, top: `${m.mapY}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <div className="flex flex-col items-center">
                      <span
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-full border-2 border-white shadow-md",
                          m.memberId === "member-3"
                            ? "bg-[#E06D3B] text-white"
                            : "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                        )}
                      >
                        <MapPin className="h-4 w-4" />
                      </span>
                      <span className="mt-1 whitespace-nowrap rounded-md bg-white/92 px-2 py-0.5 text-[10px] font-bold text-[#081B2E] shadow-xs dark:bg-[#081B2E]/92 dark:text-white">
                        {pickText(m.displayName, locale)}
                      </span>
                    </div>
                  </div>
                ) : null
              )}
            </div>

            {/* Voluntary Control Bar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0B3C5D]/10 bg-[#FAF8F4] p-4 dark:border-white/10 dark:bg-[#07131F]">
              <div>
                <p className="text-sm font-bold text-[#081B2E] dark:text-white">
                  {locale === "bn"
                    ? "আপনার অবস্থান শেয়ারিং নিয়ন্ত্রণ (ডেমো)"
                    : "Your Sharing Control (Demo)"}
                </p>
                <p className="mt-0.5 text-xs text-[#43566B] dark:text-[#9BB0C5]">
                  {mySharingActive
                    ? locale === "bn"
                      ? "অবস্থা: পরিবারের ৭ জনের সাথে দৃশ্যমান (নমুনা)"
                      : "Status: Visible to 7 invited family members (Demo)"
                    : locale === "bn"
                      ? "অবস্থা: অবস্থান শেয়ারিং বন্ধ আছে"
                      : "Status: Location sharing is stopped"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setMySharingActive((prev) => !prev)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all",
                  mySharingActive
                    ? "bg-[#E06D3B] hover:bg-[#c85a2a]"
                    : "bg-[#0D9488] hover:bg-[#0a7a70]"
                )}
              >
                <Power className="h-3.5 w-3.5" />
                <span>
                  {mySharingActive
                    ? locale === "bn"
                      ? "শেয়ারিং বন্ধ করুন"
                      : "Stop Sharing"
                    : locale === "bn"
                      ? "শেয়ারিং চালু করুন"
                      : "Start Sharing"}
                </span>
              </button>
            </div>
          </section>

          {/* Member Status List & Permission Explanation */}
          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]">
              <h2 className="text-base font-bold text-[#081B2E] dark:text-white">
                {locale === "bn"
                  ? "সদস্যদের অবস্থান তালিকা (ডেমো)"
                  : "Member Sharing Status (Demo)"}
              </h2>

              <div className="mt-4 space-y-3">
                {members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#0B3C5D]/8 bg-[#FAF8F4] px-4 py-3 dark:border-white/8 dark:bg-[#07131F]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#081B2E] dark:text-white">
                        {pickText(m.displayName, locale)}
                      </p>
                      <p className="mt-0.5 text-xs text-[#43566B] dark:text-[#9BB0C5]">
                        {pickText(m.zoneName, locale)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          m.sharingEnabled
                            ? "bg-[#0D9488]/12 text-[#0A6E65] dark:bg-[#2DD4BF]/15 dark:text-[#5EEAD4]"
                            : "bg-slate-200/70 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                        )}
                      >
                        {m.sharingEnabled ? (
                          <Eye className="h-3 w-3" />
                        ) : (
                          <EyeOff className="h-3 w-3" />
                        )}
                        {m.sharingEnabled
                          ? locale === "bn"
                            ? "চালু"
                            : "On"
                          : locale === "bn"
                            ? "বন্ধ"
                            : "Off"}
                      </span>
                      <p className="mt-1 text-[10px] text-[#64748B] dark:text-[#8297ad]">
                        {pickText(m.lastUpdated, locale)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[#0B3C5D]/10 bg-[#EDF5F9] p-5 dark:border-white/10 dark:bg-[#0A1D2F]">
              <h3 className="inline-flex items-center gap-2 text-sm font-bold text-[#081B2E] dark:text-white">
                <Shield className="h-4 w-4 text-[#0B3C5D] dark:text-[#38BDF8]" />
                {locale === "bn"
                  ? "লোকেশন অনুমতি ও গোপনীয়তা নীতি"
                  : "Permission & Visibility Rules"}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#33485E] dark:text-[#B1C2D4]">
                {locale === "bn"
                  ? "ভবিষ্যতে সিস্টেমটি চালুর পর কেবল আপনার স্পষ্ট অনুমতির পরই ব্রাউজার লোকেশন গ্রহণ করা হবে এবং শুধু আমন্ত্রিত ৭ জন পরিবারের সদস্যই পারস্পরিক অবস্থান দেখতে পাবেন।"
                  : "Once connected in Phase 5, browser location is only requested with your explicit consent and shared exclusively among the 7 authenticated family members."}
              </p>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
