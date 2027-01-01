"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, ClipboardList, Layers, Sparkles } from "lucide-react";
import { Reveal } from "@/components/ui/MotionPrimitives";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { useLocale } from "@/hooks/useLocale";

const STEP_ICONS = [ClipboardList, Sparkles, Layers];

export function PlatformOverview() {
  const { locale, messages } = useLocale();

  return (
    <section id="how-it-works" className="py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <Reveal>
            <SectionHeader
              eyebrow={messages.platformOverview.eyebrow}
              heading={messages.platformOverview.heading}
              subheading={messages.platformOverview.subheading}
            />
          </Reveal>
          <Reveal delay={0.1}>
            <Link
              href="/plan"
              className="inline-flex items-center gap-2 rounded-full bg-[#0B3C5D] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0e4d77] dark:bg-[#0D9488] dark:hover:bg-[#0b7f75]"
            >
              <span>{messages.hero.primaryCta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {messages.platformOverview.steps.map((step, idx) => {
            const Icon = STEP_ICONS[idx] ?? Sparkles;
            return (
              <Reveal key={idx} delay={idx * 0.06}>
                <article className="flex h-full flex-col rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs transition-all hover:-translate-y-1 hover:shadow-md dark:border-white/10 dark:bg-[#0D1F31]">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D9488]/12 text-[#0D9488] dark:bg-[#2DD4BF]/15 dark:text-[#2DD4BF]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-[#081B2E] dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                    {step.desc}
                  </p>
                </article>
              </Reveal>
            );
          })}
        </div>

        <div className="mt-8 rounded-2xl border border-[#0B3C5D]/10 bg-[#EDF5F9] px-5 py-4 text-xs text-[#33485E] dark:border-white/10 dark:bg-[#0A1D2F] dark:text-[#B1C2D4]">
          {locale === "bn"
            ? "প্রতিটি ট্রিপের নিজস্ব তারিখ, বাজেট, ভ্রমণসঙ্গী, সূচি এবং চেকলিস্ট রয়েছে—একই ব্রাউজারে একাধিক স্বাধীন ট্রিপ তৈরি ও পরিবর্তন করা যায়।"
            : "Every trip maintains its own independent dates, budget, traveler list, itinerary, and checklist—switch freely across multiple trips in one workspace."}
        </div>
      </div>
    </section>
  );
}
