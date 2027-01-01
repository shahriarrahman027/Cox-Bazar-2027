"use client";

import React from "react";
import { CalendarDays, Compass, Users, Wallet } from "lucide-react";
import { Reveal } from "@/components/ui/MotionPrimitives";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { useLocale } from "@/hooks/useLocale";

export function TripOverview() {
  const { messages } = useLocale();

  const items = [
    {
      key: "members",
      icon: Users,
      title: messages.overview.cards.membersTitle,
      desc: messages.overview.cards.membersDesc,
      accent:
        "bg-[#0B3C5D]/10 text-[#0B3C5D] dark:bg-[#38BDF8]/15 dark:text-[#7DD3FC]",
    },
    {
      key: "date",
      icon: CalendarDays,
      title: messages.overview.cards.dateTitle,
      desc: messages.overview.cards.dateDesc,
      accent:
        "bg-[#0D9488]/10 text-[#0D9488] dark:bg-[#2DD4BF]/15 dark:text-[#5EEAD4]",
    },
    {
      key: "budget",
      icon: Wallet,
      title: messages.overview.cards.budgetTitle,
      desc: messages.overview.cards.budgetDesc,
      accent:
        "bg-[#E06D3B]/12 text-[#C85625] dark:bg-[#F28C52]/15 dark:text-[#F9AD7F]",
    },
    {
      key: "duration",
      icon: Compass,
      title: messages.overview.cards.durationTitle,
      desc: messages.overview.cards.durationDesc,
      accent:
        "bg-[#E6D5B8]/60 text-[#6D4F28] dark:bg-[#F5EFE6]/12 dark:text-[#E6D5B8]",
    },
  ];

  return (
    <section id="overview" className="py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeader
            eyebrow={messages.overview.eyebrow}
            heading={messages.overview.heading}
            subheading={messages.overview.subheading}
          />
        </Reveal>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.key} delay={idx * 0.06}>
                <article className="group flex h-full flex-col rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-md dark:border-white/10 dark:bg-[#0D1F31]">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-[#081B2E] dark:text-[#F3F7FB]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                    {item.desc}
                  </p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
