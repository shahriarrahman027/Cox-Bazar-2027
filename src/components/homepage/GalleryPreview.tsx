"use client";

import React from "react";
import Image from "next/image";
import { Camera } from "lucide-react";
import { Reveal } from "@/components/ui/MotionPrimitives";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { GALLERY_PREVIEW } from "@/data/mockTripData";
import { useLocale } from "@/hooks/useLocale";
import { pickText } from "@/lib/utils";

export function GalleryPreview() {
  const { locale, messages } = useLocale();

  return (
    <section id="gallery" className="py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <Reveal>
            <SectionHeader
              eyebrow={messages.gallery.eyebrow}
              heading={messages.gallery.heading}
              subheading={messages.gallery.subheading}
            />
          </Reveal>
          <Reveal delay={0.1}>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#0B3C5D]/12 bg-[#FAF8F4] px-4 py-2 text-xs font-medium text-[#43566B] dark:border-white/12 dark:bg-[#0D1F31] dark:text-[#B1C2D4]">
              <Camera className="h-3.5 w-3.5 text-[#E06D3B] dark:text-[#F28C52]" />
              <span>{messages.gallery.placeholderNotice}</span>
            </p>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GALLERY_PREVIEW.map((item, idx) => {
            const isLead = item.aspect === "wide";
            return (
              <Reveal
                key={item.id}
                delay={idx * 0.05}
                className={isLead ? "sm:col-span-2 lg:col-span-2" : ""}
              >
                <figure className="group relative aspect-[16/10] h-full min-h-[240px] w-full overflow-hidden rounded-2xl bg-[#081B2E]">
                  <Image
                    src={item.image}
                    alt={pickText(item.imageAlt, locale)}
                    fill
                    sizes={
                      isLead
                        ? "(max-width: 1024px) 100vw, 66vw"
                        : "(max-width: 640px) 100vw, 33vw"
                    }
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#061524]/85 via-[#061524]/15 to-transparent opacity-90 transition-opacity duration-300 group-hover:opacity-100" />
                  <figcaption className="absolute inset-x-0 bottom-0 p-5 text-white">
                    <span className="inline-block rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-xs">
                      {pickText(item.category, locale)}
                    </span>
                    <p className="mt-2 text-lg font-bold">
                      {pickText(item.title, locale)}
                    </p>
                    <p className="text-xs text-white/75">
                      {pickText(item.location, locale)}
                    </p>
                  </figcaption>
                </figure>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
