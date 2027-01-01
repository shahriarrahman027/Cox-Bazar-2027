"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Compass, MapPin } from "lucide-react";
import { useLocale } from "@/hooks/useLocale";

export function HeroSection() {
  const { locale, messages } = useLocale();

  const collagePanels = [
    {
      id: "coxs-bazar",
      src: "/images/hero-coxs-bazar.jpg",
      label: messages.hero.destinations.coxsBazar,
      alt:
        locale === "bn"
          ? "কক্সবাজার সমুদ্রসৈকতে সোনালি গোধূলি"
          : "Cox's Bazar golden sunset shoreline",
      gridClass: "lg:col-span-7",
      sizes: "(max-width: 1024px) 50vw, 59vw",
      labelPos: "left-4 bottom-4 sm:left-6 sm:bottom-6",
    },
    {
      id: "sajek",
      src: "/images/bd-sajek.jpg",
      label: messages.hero.destinations.sajek,
      alt:
        locale === "bn"
          ? "সাজেক ভ্যালির পাহাড় ও ভোরের মেঘ"
          : "Sajek Valley mountain ridges above morning clouds",
      gridClass: "lg:col-span-5",
      sizes: "(max-width: 1024px) 50vw, 42vw",
      labelPos: "right-4 bottom-4 sm:right-6 sm:bottom-6",
    },
    {
      id: "sundarbans",
      src: "/images/bd-sundarbans.jpg",
      label: messages.hero.destinations.sundarbans,
      alt:
        locale === "bn"
          ? "সুন্দরবনের শান্ত নদী ও ম্যানগ্রোভ বন"
          : "Sundarbans emerald river and mangrove forest",
      gridClass: "lg:col-span-5",
      sizes: "(max-width: 1024px) 50vw, 42vw",
      labelPos: "left-4 bottom-4 sm:left-6 sm:bottom-6",
    },
    {
      id: "sylhet",
      src: "/images/bd-sylhet.jpg",
      label: messages.hero.destinations.sylhet,
      alt:
        locale === "bn"
          ? "সিলেটের সবুজ চা বাগান ও পাহাড়"
          : "Sylhet lush green terraced tea gardens",
      gridClass: "lg:col-span-7",
      sizes: "(max-width: 1024px) 50vw, 59vw",
      labelPos: "right-4 bottom-4 sm:right-6 sm:bottom-6",
    },
  ];

  return (
    <section
      id="top"
      className="relative flex min-h-[calc(100vh-4.5rem)] items-center justify-center overflow-hidden bg-[#061524] pt-24 pb-16 sm:pt-28 sm:pb-20"
    >
      {/* Crisp 4-Destination Bangladesh Collage Background */}
      <div
        aria-hidden="true"
        className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-1 bg-[#061524] lg:grid-cols-12"
      >
        {collagePanels.map((panel, index) => (
          <div
            key={panel.id}
            className={`relative overflow-hidden ${panel.gridClass}`}
          >
            <motion.div
              initial={{ opacity: 0.88, scale: 1.02 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                duration: 1.0,
                delay: index * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative h-full w-full"
            >
              <Image
                src={panel.src}
                alt={panel.alt}
                fill
                preload
                quality={95}
                sizes={panel.sizes}
                className="object-cover object-center"
              />
            </motion.div>

            {/* Clean edge tag identifying each Bangladeshi landscape */}
            <span
              className={`pointer-events-none absolute z-10 hidden items-center gap-1 rounded-full bg-[#061524]/75 px-2.5 py-1 text-[11px] font-medium tracking-wide text-white sm:inline-flex ${panel.labelPos}`}
            >
              <MapPin className="h-3 w-3 text-[#5EEAD4]" />
              <span>{panel.label}</span>
            </span>
          </div>
        ))}
      </div>

      {/* Balanced Center-Focus Scrim for Readability Without Muddying Photos */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at center, rgba(6, 21, 36, 0.64) 0%, rgba(6, 21, 36, 0.36) 52%, rgba(6, 21, 36, 0.22) 100%)",
        }}
      />

      {/* Centered Hero Content */}
      <div className="relative z-10 mx-auto w-full max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Brand Name Pill */}
          <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#061524]/65 px-4 py-1.5 text-xs font-semibold tracking-wider text-white backdrop-blur-md">
            <Compass className="h-3.5 w-3.5 text-[#5EEAD4]" />
            <span>{messages.brand.name}</span>
          </div>

          {/* Main Heading */}
          <h1
            className={
              locale === "en"
                ? "font-editorial mt-6 text-4xl font-bold tracking-tight text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.55)] sm:text-6xl lg:text-[4.25rem] lg:leading-[1.08]"
                : "mt-6 text-4xl font-bold tracking-tight text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.55)] sm:text-6xl lg:text-[4.25rem] lg:leading-[1.15]"
            }
          >
            {messages.hero.title}
          </h1>

          {/* Concise Subtitle */}
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/95 drop-shadow-[0_1px_8px_rgba(0,0,0,0.65)] sm:text-lg">
            {messages.hero.description}
          </p>

          {/* Single Primary CTA */}
          <div className="mt-9 flex justify-center">
            <Link
              href="/plan"
              className="inline-flex items-center gap-2.5 rounded-full bg-[#E06D3B] px-8 py-4 text-sm font-bold text-white shadow-xl transition-all hover:scale-[1.02] hover:bg-[#cc5d2d] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F9AD7F]"
            >
              <span>{messages.hero.primaryCta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
