"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Check, Clock, Compass, Map, MapPin, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { WorkspaceTripBar } from "@/components/layout/WorkspaceTripBar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getDestinationConfig } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import { cn, pickText } from "@/lib/utils";
import type { DestinationAttraction } from "@/types/trip";

type FilterCategory = "all" | DestinationAttraction["category"];

export default function DestinationsPage() {
  const { locale, messages } = useLocale();
  const { activeTrip } = useTrips();
  const destConfig = getDestinationConfig(activeTrip.destinationId);

  const [filter, setFilter] = useState<FilterCategory>("all");
  const [activeId, setActiveId] = useState<string>(
    destConfig.attractions[0]?.id ?? ""
  );

  const filters: { key: FilterCategory; label: { bn: string; en: string } }[] = [
    { key: "all", label: { bn: "সব গন্তব্য", en: "All Spots" } },
    { key: "beach", label: { bn: "সমুদ্রসৈকত", en: "Beaches" } },
    { key: "scenic", label: { bn: "সৈকত ও সড়ক", en: "Scenic Route" } },
    { key: "hills", label: { bn: "পাহাড়", en: "Hills" } },
    { key: "heritage", label: { bn: "বাজার ও ঐতিহ্য", en: "Markets" } },
  ];

  const filtered =
    filter === "all"
      ? destConfig.attractions
      : destConfig.attractions.filter((d) => d.category === filter);

  const activeSpot =
    destConfig.attractions.find((d) => d.id === activeId) ??
    destConfig.attractions[0];

  return (
    <>
      <PageHeader
        eyebrow={pickText(destConfig.name, locale)}
        title={messages.nav.destinations}
        description={pickText(destConfig.description, locale)}
        breadcrumbLabel={messages.nav.destinations}
        badgeLabel={messages.destinations.statusTentative}
        badgeVariant="tentative"
      />

      <WorkspaceTripBar />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {filters.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={cn(
                  "cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm",
                  filter === item.key
                    ? "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                    : "border border-[#0B3C5D]/15 bg-white text-[#43566B] hover:text-[#081B2E] dark:border-white/15 dark:bg-[#0D1F31] dark:text-[#B1C2D4]"
                )}
              >
                {pickText(item.label, locale)}
              </button>
            ))}
          </div>

          <p className="inline-flex items-center gap-2 text-xs text-[#43566B] dark:text-[#9BB0C5]">
            <Map className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
            <span>{messages.destinations.phaseNote}</span>
          </p>
        </div>

        {activeSpot && (
          <section className="mt-8 overflow-hidden rounded-3xl border border-[#0B3C5D]/10 bg-white shadow-xs dark:border-white/10 dark:bg-[#0D1F31]">
            <div className="grid lg:grid-cols-12">
              <div className="relative flex min-h-[250px] flex-col justify-between bg-gradient-to-br from-[#081B2E] via-[#0B3C5D] to-[#0D9488]/80 p-6 text-white lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold">
                    <Compass className="h-3.5 w-3.5 text-[#5EEAD4]" />
                    {locale === "bn"
                      ? "OpenStreetMap / MapLibre মানচিত্র প্রিভিউ"
                      : "OpenStreetMap / MapLibre Route Preview"}
                  </span>
                </div>

                <div className="my-6 flex flex-wrap items-center gap-2.5">
                  {destConfig.attractions.map((spot) => {
                    const selected = spot.id === activeSpot.id;
                    return (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={() => setActiveId(spot.id)}
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all",
                          selected
                            ? "bg-[#E06D3B] text-white shadow-md"
                            : "border border-white/25 bg-white/10 text-white/90 hover:bg-white/20"
                        )}
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>{pickText(spot.name, locale)}</span>
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs leading-relaxed text-white/80">
                  {messages.destinations.phaseNote}
                </p>
              </div>

              <div className="flex flex-col justify-between p-6 lg:col-span-5">
                <div>
                  <StatusBadge
                    label={messages.destinations.statusTentative}
                    variant="tentative"
                  />
                  <h2 className="mt-3 text-xl font-bold text-[#081B2E] dark:text-white">
                    {pickText(activeSpot.name, locale)}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                    {pickText(activeSpot.region, locale)} •{" "}
                    {pickText(activeSpot.distanceNote, locale)}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                    {pickText(activeSpot.summary, locale)}
                  </p>

                  <ul className="mt-4 space-y-1.5">
                    {activeSpot.highlights.map((h, i) => (
                      <li
                        key={i}
                        className="flex items-center gap-2 text-xs text-[#081B2E] dark:text-[#D5E1EC]"
                      >
                        <Check className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                        <span>{pickText(h, locale)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-[#0B3C5D]/10 pt-4 text-xs text-[#43566B] dark:border-white/10 dark:text-[#9BB0C5]">
                  <Clock className="h-3.5 w-3.5 text-[#E06D3B]" />
                  <span className="font-semibold">
                    {messages.destinations.bestTimeLabel}:
                  </span>
                  <span>{pickText(activeSpot.bestTime, locale)}</span>
                </div>
              </div>
            </div>
          </section>
        )}

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((spot) => {
            const matchesInterest = spot.matchingInterests.some((i) =>
              activeTrip.interests.includes(i)
            );
            return (
              <article
                key={spot.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#0B3C5D]/10 bg-white shadow-xs transition-all hover:shadow-lg dark:border-white/10 dark:bg-[#0D1F31]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#081B2E]">
                  <Image
                    src={spot.image}
                    alt={pickText(spot.imageAlt, locale)}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#081B2E]/65 via-transparent to-transparent" />
                  <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                    {matchesInterest && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#0D9488] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        <Sparkles className="h-3 w-3" />
                        {locale === "bn" ? "পছন্দের সাথে মিল" : "Matches Interest"}
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-white">
                    <span className="font-medium">{pickText(spot.region, locale)}</span>
                    <span className="rounded-full bg-[#081B2E]/65 px-2.5 py-0.5">
                      {pickText(spot.distanceNote, locale)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <h3 className="text-lg font-bold text-[#081B2E] dark:text-white">
                      {pickText(spot.name, locale)}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                      {pickText(spot.summary, locale)}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#0B3C5D]/8 pt-4 text-xs dark:border-white/10">
                    <span className="inline-flex items-center gap-1.5 text-[#43566B] dark:text-[#9BB0C5]">
                      <Clock className="h-3.5 w-3.5 text-[#E06D3B]" />
                      {pickText(spot.bestTime, locale)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveId(spot.id)}
                      className="cursor-pointer font-semibold text-[#0D9488] hover:underline dark:text-[#2DD4BF]"
                    >
                      {locale === "bn" ? "রুট প্রিভিউ" : "Inspect stop"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </>
  );
}
