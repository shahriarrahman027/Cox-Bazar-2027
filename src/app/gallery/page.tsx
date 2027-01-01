"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { Camera, ChevronLeft, ChevronRight, X } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { WorkspaceTripBar } from "@/components/layout/WorkspaceTripBar";
import { getDestinationConfig } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import { cn, pickText } from "@/lib/utils";
import type { DestinationGalleryItem } from "@/types/trip";

type CategoryFilter = "all" | DestinationGalleryItem["categoryKey"];

export default function GalleryPage() {
  const { locale, messages } = useLocale();
  const { activeTrip } = useTrips();
  const dest = getDestinationConfig(activeTrip.destinationId);

  const [filter, setFilter] = useState<CategoryFilter>("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filters: { key: CategoryFilter; label: { bn: string; en: string } }[] = [
    { key: "all", label: { bn: "সকল ছবি", en: "All Photos" } },
    { key: "sunset", label: { bn: "সূর্যাস্ত", en: "Sunset" } },
    { key: "nature", label: { bn: "প্রকৃতি", en: "Nature" } },
    { key: "coastal", label: { bn: "উপকূল", en: "Coastal" } },
    { key: "journey", label: { bn: "যাত্রা", en: "Journey" } },
    { key: "heritage", label: { bn: "ঐতিহ্য", en: "Heritage" } },
  ];

  const items =
    filter === "all"
      ? dest.gallery
      : dest.gallery.filter((item) => item.categoryKey === filter);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % items.length
        );
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, items.length]);

  const activeItem =
    lightboxIndex !== null && items[lightboxIndex] ? items[lightboxIndex] : null;

  return (
    <>
      <PageHeader
        eyebrow={pickText(dest.name, locale)}
        title={messages.gallery.heading}
        description={messages.gallery.subheading}
        breadcrumbLabel={messages.nav.gallery}
        badgeLabel={locale === "bn" ? "নমুনা গ্যালারি" : "Placeholder Visuals"}
        badgeVariant="ocean"
      />

      <WorkspaceTripBar />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setFilter(f.key);
                  setLightboxIndex(null);
                }}
                className={cn(
                  "cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-sm",
                  filter === f.key
                    ? "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                    : "border border-[#0B3C5D]/15 bg-white text-[#43566B] hover:text-[#081B2E] dark:border-white/15 dark:bg-[#0D1F31] dark:text-[#B1C2D4]"
                )}
              >
                {pickText(f.label, locale)}
              </button>
            ))}
          </div>

          <p className="inline-flex items-center gap-2 text-xs text-[#43566B] dark:text-[#9BB0C5]">
            <Camera className="h-4 w-4 text-[#E06D3B] dark:text-[#F28C52]" />
            <span>{messages.gallery.placeholderNotice}</span>
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              className="group relative aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-2xl bg-[#081B2E] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
            >
              <Image
                src={item.image}
                alt={pickText(item.imageAlt, locale)}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#061524]/85 via-[#061524]/15 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <span className="inline-block rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-xs">
                  {pickText(item.category, locale)}
                </span>
                <p className="mt-2 text-base font-bold">
                  {pickText(item.title, locale)}
                </p>
                <p className="text-xs text-white/75">
                  {pickText(item.location, locale)}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={pickText(activeItem.title, locale)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040C14]/92 p-4 backdrop-blur-sm"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-[#081B2E] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label={locale === "bn" ? "বন্ধ করুন" : "Close lightbox"}
              className="absolute right-4 top-4 z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white transition-colors hover:bg-black/75"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="relative aspect-[16/10] w-full bg-black">
              <Image
                src={activeItem.image}
                alt={pickText(activeItem.imageAlt, locale)}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 text-white">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#5EEAD4]">
                  {pickText(activeItem.category, locale)} •{" "}
                  {pickText(activeItem.location, locale)}
                </p>
                <p className="mt-1 text-lg font-bold">
                  {pickText(activeItem.title, locale)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null
                        ? null
                        : (prev - 1 + items.length) % items.length
                    )
                  }
                  aria-label={locale === "bn" ? "আগের ছবি" : "Previous image"}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 hover:bg-white/20"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((prev) =>
                      prev === null ? null : (prev + 1) % items.length
                    )
                  }
                  aria-label={locale === "bn" ? "পরের ছবি" : "Next image"}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 hover:bg-white/20"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
