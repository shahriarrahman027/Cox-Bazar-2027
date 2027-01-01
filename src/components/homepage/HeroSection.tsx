"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  Calendar,
  Compass,
  Train,
  Wallet,
} from "lucide-react";
import { useLocale } from "@/hooks/useLocale";

export function HeroSection() {
  const { locale, messages } = useLocale();

  const quickOptions = [
    {
      icon: Calendar,
      label: locale === "bn" ? "তারিখ ও দিন" : "Dates & Duration",
    },
    {
      icon: Train,
      label: locale === "bn" ? "ট্রেন • বাস • বিমান" : "Train • Bus • Plane",
    },
    {
      icon: Wallet,
      label: locale === "bn" ? "নমনীয় বাজেট" : "Flexible Budget",
    },
    {
      icon: Building2,
      label: locale === "bn" ? "হোটেল ক্যাটাগরি" : "Hotel Tiers",
    },
  ];

  return (
    <section
      id="top"
      className="relative flex min-h-[86vh] items-center overflow-hidden bg-[#081B2E] pt-28 pb-16 sm:pt-32 sm:pb-20"
    >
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
        <div className="absolute inset-0 bg-gradient-to-t from-[#061524]/92 via-[#081B2E]/58 to-[#061524]/55" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Prominent Brand Pill */}
          <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-4 py-1.5 text-xs font-semibold tracking-wider text-white backdrop-blur-md">
            <Compass className="h-3.5 w-3.5 text-[#5EEAD4]" />
            <span>{messages.brand.name}</span>
            <span className="text-white/50">•</span>
            <span className="text-[#F9AD7F]">
              {locale === "bn" ? "কক্সবাজার" : "Cox's Bazar"}
            </span>
          </div>

          {/* Main Heading */}
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-6xl lg:text-[4.25rem] lg:leading-[1.12]">
            {messages.hero.title}
          </h1>

          {/* Concise One-line Subtitle */}
          <p className="mx-auto mt-5 max-w-xl text-base text-[#E2E8F0]/90 sm:text-lg">
            {messages.hero.description}
          </p>

          {/* Single Prominent CTA */}
          <div className="mt-9 flex justify-center">
            <Link
              href="/plan"
              className="inline-flex items-center gap-2.5 rounded-full bg-[#E06D3B] px-8 py-4 text-sm font-bold text-white shadow-xl transition-all hover:scale-[1.02] hover:bg-[#cc5d2d] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F9AD7F]"
            >
              <span>{messages.hero.primaryCta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Static Visual Options Strip */}
          <div className="mx-auto mt-14 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
            {quickOptions.map((opt) => {
              const Icon = opt.icon;
              return (
                <div
                  key={opt.label}
                  className="flex flex-col items-center gap-2 rounded-2xl border border-white/15 bg-white/8 px-3 py-4 text-white/90 backdrop-blur-sm"
                >
                  <Icon className="h-4 w-4 text-[#5EEAD4]" />
                  <span className="text-xs font-medium">{opt.label}</span>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
