"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  Calendar,
  Compass,
  Layers,
  MapPin,
  Users,
  Wallet,
} from "lucide-react";
import { getDestinationConfig } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import { formatBdt, formatTripDate, pickText, toLocaleDigits } from "@/lib/utils";

export function HeroSection() {
  const { locale, messages } = useLocale();
  const { activeTrip, trips } = useTrips();
  const dest = getDestinationConfig(activeTrip.destinationId);

  return (
    <section
      id="top"
      className="relative flex min-h-[88vh] items-center overflow-hidden bg-[#081B2E] pt-24 pb-16 sm:pt-28 sm:pb-20"
    >
      {/* Background Photography */}
      <div className="absolute inset-0">
        <Image
          src="/images/hero-coxs-bazar.jpg"
          alt={
            locale === "bn"
              ? "কক্সবাজার সমুদ্রসৈকতে সোনালি গোধূলির সূর্যাস্ত"
              : "Golden hour sunset over Cox's Bazar sea beach"
          }
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#061524]/94 via-[#081B2E]/78 to-[#081B2E]/50" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061524]/88 via-transparent to-[#061524]/50" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Editorial Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-medium text-[#F5EFE6] backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-[#F28C52]" />
              <span>{messages.hero.eyebrow}</span>
            </div>

            <h1
              className={
                locale === "en"
                  ? "font-editorial mt-5 text-4xl font-bold tracking-tight text-white sm:text-6xl lg:text-[3.75rem] lg:leading-[1.08]"
                  : "mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.14]"
              }
            >
              {messages.hero.title}
            </h1>

            <p className="mt-3 text-lg font-medium text-[#F9AD7F] sm:text-xl">
              {messages.hero.tagline}
            </p>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#E2E8F0] sm:text-lg">
              {messages.hero.description}
            </p>

            {/* Primary Platform CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/plan"
                className="inline-flex items-center gap-2 rounded-full bg-[#E06D3B] px-7 py-3.5 text-sm font-bold text-white shadow-lg transition-all hover:bg-[#cc5d2d] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F9AD7F]"
              >
                <span>{messages.hero.primaryCta}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>{messages.hero.secondaryCta}</span>
              </Link>
            </div>
          </motion.div>

          {/* Right Dynamic Active Trip Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="rounded-3xl border border-white/20 bg-[#081B2E]/72 p-6 text-white shadow-2xl backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-3.5">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#5EEAD4]">
                  <Compass className="h-4 w-4" />
                  {locale === "bn" ? "সক্রিয় ওয়ার্কস্পেস" : "Active Workspace"}
                </span>
                <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-[11px] font-medium text-white/90">
                  {toLocaleDigits(trips.length, locale)}{" "}
                  {locale === "bn" ? "টি সংরক্ষিত ট্রিপ" : "Saved Trip(s)"}
                </span>
              </div>

              <div className="mt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-white">
                    {activeTrip.title}
                  </h2>
                  {activeTrip.isSample && (
                    <span className="rounded-full border border-[#F9AD7F]/40 bg-[#F9AD7F]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#F9AD7F]">
                      {locale === "bn" ? "নমুনা" : "Sample"}
                    </span>
                  )}
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-2xl border border-white/10 bg-white/8 p-3">
                    <dt className="flex items-center gap-1.5 text-white/65">
                      <MapPin className="h-3.5 w-3.5 text-[#5EEAD4]" />
                      {locale === "bn" ? "রুট" : "Route"}
                    </dt>
                    <dd className="mt-1 font-semibold text-white">
                      {activeTrip.departureCity} → {pickText(dest.name, locale)}
                    </dd>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/8 p-3">
                    <dt className="flex items-center gap-1.5 text-white/65">
                      <Calendar className="h-3.5 w-3.5 text-[#5EEAD4]" />
                      {locale === "bn" ? "তারিখ" : "Dates"}
                    </dt>
                    <dd className="mt-1 font-semibold text-white">
                      {formatTripDate(activeTrip.startDate, locale)}
                    </dd>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/8 p-3">
                    <dt className="flex items-center gap-1.5 text-white/65">
                      <Users className="h-3.5 w-3.5 text-[#5EEAD4]" />
                      {locale === "bn" ? "ভ্রমণসঙ্গী" : "Travelers"}
                    </dt>
                    <dd className="mt-1 font-semibold text-white">
                      {toLocaleDigits(activeTrip.travelerCount, locale)}{" "}
                      {locale === "bn" ? "জন" : "Travelers"}
                    </dd>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/8 p-3">
                    <dt className="flex items-center gap-1.5 text-white/65">
                      <Wallet className="h-3.5 w-3.5 text-[#5EEAD4]" />
                      {locale === "bn" ? "লক্ষ্য বাজেট" : "Target Budget"}
                    </dt>
                    <dd className="font-mono-tabular mt-1 font-semibold text-[#F9AD7F]">
                      {formatBdt(activeTrip.totalBudgetBdt, locale)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4">
                  <Link
                    href="/trips"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5EEAD4] hover:underline"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>
                      {locale === "bn" ? "সব ট্রিপ দেখুন" : "Manage all trips"}
                    </span>
                  </Link>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1 text-xs font-bold text-white hover:text-[#F9AD7F]"
                  >
                    <span>
                      {locale === "bn" ? "ওয়ার্কস্পেসে যান" : "Go to workspace"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="mt-12 hidden justify-center lg:flex">
          <a
            href="#how-it-works"
            className="inline-flex items-center gap-2 text-xs font-medium tracking-wider text-white/70 transition-colors hover:text-white"
          >
            <span>{messages.hero.scrollHint}</span>
            <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
          </a>
        </div>
      </div>
    </section>
  );
}
