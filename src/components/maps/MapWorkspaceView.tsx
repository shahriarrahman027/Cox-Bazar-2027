"use client";

import React from "react";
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
import { WorkspaceTripBar } from "@/components/layout/WorkspaceTripBar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getDestinationConfig } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import { cn, pickText, toLocaleDigits } from "@/lib/utils";

export function MapWorkspaceView() {
  const { locale, messages } = useLocale();
  const { activeTrip, updateTraveler } = useTrips();
  const dest = getDestinationConfig(activeTrip.destinationId);

  const travelers = activeTrip.travelers;
  const leadTraveler = travelers[0];
  const mySharingActive = leadTraveler?.sharingEnabled ?? true;
  const activeCount = travelers.filter((t) => t.sharingEnabled).length;

  return (
    <>
      <PageHeader
        eyebrow={pickText(dest.name, locale)}
        title={messages.nav.map}
        description={
          locale === "bn"
            ? `${activeTrip.title} ট্রিপের ${toLocaleDigits(travelers.length, "bn")} জন ভ্রমণসঙ্গীর গন্তব্য মানচিত্র ও ঐচ্ছিক লোকেশন শেয়ারিং ডেমো।`
            : `Destination route overview and voluntary traveler location sharing demonstration for ${travelers.length} traveler(s) on ${activeTrip.title}.`
        }
        breadcrumbLabel={messages.nav.map}
        badgeLabel={
          locale === "bn"
            ? "ডেমো প্রদর্শনী (লাইভ GPS নয়)"
            : "Demonstration Mode (Not Live GPS)"
        }
        badgeVariant="tentative"
      />

      <WorkspaceTripBar />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-start gap-3 rounded-2xl border border-[#E06D3B]/35 bg-[#E06D3B]/10 p-4 text-sm text-[#081B2E] dark:border-[#F28C52]/35 dark:bg-[#F28C52]/12 dark:text-[#F3F7FB]">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E06D3B] dark:text-[#F28C52]" />
          <div>
            <p className="font-bold">
              {locale === "bn"
                ? "ডেমো স্টেট: বাস্তব জিপিএস বা MapLibre ম্যাপ এখনো সংযুক্ত নয়"
                : "Demonstration State Only — No Live GPS or Backend Sync"}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
              {locale === "bn"
                ? "OpenStreetMap টাইলসসহ MapLibre GL JS এবং রিয়েল-টাইম সুপাবেস লোকেশন শেয়ারিং পরবর্তী ধাপে যুক্ত হবে।"
                : "OpenStreetMap tiles via MapLibre GL JS and real-time Supabase location sharing will be connected in later phases."}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0B3C5D]/10 pb-4 dark:border-white/10">
              <div className="flex items-center gap-2">
                <Navigation className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                <h2 className="text-base font-bold text-[#081B2E] dark:text-white">
                  {pickText(dest.name, locale)}{" "}
                  {locale === "bn" ? "জোন ম্যাপ (ডেমো)" : "Zone Map (Demo)"}
                </h2>
              </div>
              <StatusBadge
                label={
                  locale === "bn"
                    ? `${toLocaleDigits(activeCount, "bn")}/${toLocaleDigits(travelers.length, "bn")} শেয়ারিং চালু`
                    : `${activeCount}/${travelers.length} Sharing`
                }
                variant="target"
              />
            </div>

            <div className="relative mt-5 aspect-[16/11] w-full overflow-hidden rounded-2xl border border-[#0B3C5D]/15 bg-gradient-to-br from-[#DCEEF8] via-[#EDF5F9] to-[#E6D5B8]/60 dark:border-white/12 dark:from-[#081B2E] dark:via-[#0B2A42] dark:to-[#11273D]">
              <div className="absolute inset-y-0 right-0 w-1/3 bg-[#0D9488]/15 dark:bg-[#2DD4BF]/12" />
              <span className="absolute right-4 top-4 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#0B3C5D] dark:bg-[#081B2E]/85 dark:text-[#5EEAD4]">
                {pickText(dest.name, locale)} ({locale === "bn" ? "ডেমো" : "Demo"})
              </span>

              {travelers.map((t) =>
                t.sharingEnabled ? (
                  <div
                    key={t.id}
                    style={{ left: `${t.mapX}%`, top: `${t.mapY}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <div className="flex flex-col items-center">
                      <span
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-full border-2 border-white shadow-md",
                          t.memberNumber === 1
                            ? "bg-[#E06D3B] text-white"
                            : "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                        )}
                      >
                        <MapPin className="h-4 w-4" />
                      </span>
                      <span className="mt-1 whitespace-nowrap rounded-md bg-white/92 px-2 py-0.5 text-[10px] font-bold text-[#081B2E] shadow-xs dark:bg-[#081B2E]/92 dark:text-white">
                        {t.name}
                      </span>
                    </div>
                  </div>
                ) : null
              )}
            </div>

            {leadTraveler && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#0B3C5D]/10 bg-[#FAF8F4] p-4 dark:border-white/10 dark:bg-[#07131F]">
                <div>
                  <p className="text-sm font-bold text-[#081B2E] dark:text-white">
                    {leadTraveler.name} —{" "}
                    {locale === "bn"
                      ? "শেয়ারিং নিয়ন্ত্রণ (ডেমো)"
                      : "Sharing Control (Demo)"}
                  </p>
                  <p className="mt-0.5 text-xs text-[#43566B] dark:text-[#9BB0C5]">
                    {mySharingActive
                      ? locale === "bn"
                        ? "অবস্থা: ট্রিপের সদস্যদের সাথে দৃশ্যমান (নমুনা)"
                        : "Status: Visible to trip members (Demo)"
                      : locale === "bn"
                        ? "অবস্থা: অবস্থান শেয়ারিং বন্ধ আছে"
                        : "Status: Location sharing paused"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    updateTraveler(activeTrip.id, leadTraveler.id, {
                      sharingEnabled: !mySharingActive,
                    })
                  }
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
            )}
          </section>

          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31]">
              <h2 className="text-base font-bold text-[#081B2E] dark:text-white">
                {locale === "bn"
                  ? "ভ্রমণসঙ্গীদের অবস্থান অবস্থা (ডেমো)"
                  : "Travelers Sharing Status (Demo)"}
              </h2>

              <div className="mt-4 max-h-[360px] space-y-3 overflow-y-auto pr-1">
                {travelers.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#0B3C5D]/8 bg-[#FAF8F4] px-4 py-3 dark:border-white/8 dark:bg-[#07131F]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#081B2E] dark:text-white">
                        {t.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#43566B] dark:text-[#9BB0C5]">
                        {t.sharingEnabled
                          ? pickText(t.zoneName, locale)
                          : locale === "bn"
                            ? "অবস্থান গোপন রাখা হয়েছে"
                            : "Location hidden"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateTraveler(activeTrip.id, t.id, {
                          sharingEnabled: !t.sharingEnabled,
                        })
                      }
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                        t.sharingEnabled
                          ? "bg-[#0D9488]/12 text-[#0A6E65] dark:bg-[#2DD4BF]/15 dark:text-[#5EEAD4]"
                          : "bg-slate-200/70 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                      )}
                    >
                      {t.sharingEnabled ? (
                        <Eye className="h-3 w-3" />
                      ) : (
                        <EyeOff className="h-3 w-3" />
                      )}
                      {t.sharingEnabled
                        ? locale === "bn"
                          ? "চালু"
                          : "On"
                        : locale === "bn"
                          ? "বন্ধ"
                          : "Off"}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[#0B3C5D]/10 bg-[#EDF5F9] p-5 dark:border-white/10 dark:bg-[#0A1D2F]">
              <h3 className="inline-flex items-center gap-2 text-sm font-bold text-[#081B2E] dark:text-white">
                <Shield className="h-4 w-4 text-[#0B3C5D] dark:text-[#38BDF8]" />
                {locale === "bn"
                  ? "ঐচ্ছিক শেয়ারিং ও গোপনীয়তা"
                  : "Voluntary Sharing & Privacy"}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#33485E] dark:text-[#B1C2D4]">
                {locale === "bn"
                  ? "ভবিষ্যতে প্রতিটি ট্রিপের সদস্যরা নিজেদের সম্মতিতে অবস্থান শেয়ার করতে ও যেকোনো সময় বন্ধ করতে পারবেন।"
                  : "In the connected backend phase, sharing requires explicit browser permission and stays scoped strictly to members of this trip."}
              </p>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
