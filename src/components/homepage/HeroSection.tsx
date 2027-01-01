"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, Calendar, MapPin, Users } from "lucide-react";
import { CountdownTimer } from "@/components/homepage/CountdownTimer";
import { useLocale } from "@/hooks/useLocale";

export function HeroSection() {
  const { locale, messages } = useLocale();

  return (
    <section
      id="top"
      className="relative flex min-h-[92vh] items-center overflow-hidden bg-[#081B2E] pt-24 pb-16 sm:pt-28 sm:pb-20"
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
        {/* Scrim for guaranteed contrast and coastal depth */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#061524]/92 via-[#081B2E]/72 to-[#081B2E]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#061524]/85 via-transparent to-[#061524]/50" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-end gap-10 lg:grid-cols-12 lg:gap-12">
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
                  ? "font-editorial mt-5 text-4xl font-bold tracking-tight text-white sm:text-6xl lg:text-[4rem] lg:leading-[1.06]"
                  : "mt-5 text-4xl font-bold tracking-tight text-white sm:text-6xl lg:text-[3.85rem] lg:leading-[1.12]"
              }
            >
              {messages.hero.title}
            </h1>

            <p className="mt-3 text-xl font-medium text-[#F9AD7F] sm:text-2xl">
              {messages.hero.tagline}
            </p>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#E2E8F0] sm:text-lg">
              {messages.hero.description}
            </p>

            {/* Quick Facts Strip */}
            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <Calendar className="h-4 w-4 shrink-0 text-[#5EEAD4]" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-white/70">
                    {messages.hero.dateLabel}
                  </p>
                  <p className="text-sm font-semibold text-white">
                    {messages.hero.dateValue}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <MapPin className="h-4 w-4 shrink-0 text-[#5EEAD4]" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-white/70">
                    {messages.hero.departureLabel}
                  </p>
                  <p className="text-sm font-semibold text-white">
                    {messages.hero.departureValue}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <Users className="h-4 w-4 shrink-0 text-[#5EEAD4]" />
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-white/70">
                    {messages.hero.membersLabel}
                  </p>
                  <p className="text-sm font-semibold text-white">
                    {messages.hero.membersValue}
                  </p>
                </div>
              </div>
            </div>

            {/* CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/itinerary"
                className="inline-flex items-center gap-2 rounded-full bg-[#E06D3B] px-6 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:bg-[#cc5d2d] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F9AD7F]"
              >
                <span>{messages.hero.primaryCta}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>{messages.hero.secondaryCta}</span>
              </Link>
            </div>
          </motion.div>

          {/* Right Countdown Column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <CountdownTimer />
          </motion.div>
        </div>

        {/* Scroll Hint */}
        <div className="mt-12 hidden justify-center lg:flex">
          <a
            href="#overview"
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
