"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  Building2,
  CalendarRange,
  CheckSquare,
  Compass,
  ImageIcon,
  LayoutDashboard,
  MapPin,
  Navigation,
  Shield,
  Train,
  Users,
  Wallet,
} from "lucide-react";
import { Reveal } from "@/components/ui/MotionPrimitives";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { useLocale } from "@/hooks/useLocale";
import type { NavRouteItem } from "@/lib/navigation";
import { ALL_ROUTES } from "@/lib/navigation";

const ROUTE_META: Record<
  Exclude<NavRouteItem["key"], "home">,
  {
    icon: React.ComponentType<{ className?: string }>;
    desc: { bn: string; en: string };
  }
> = {
  dashboard: {
    icon: LayoutDashboard,
    desc: {
      bn: "কাউন্টডাউন, প্রস্তুতি অগ্রগতি, বাজেট ও গুরুত্বপূর্ণ ঘোষণা এক নজরে।",
      en: "Countdown, prep progress, budget snapshot, and key announcements.",
    },
  },
  itinerary: {
    icon: CalendarRange,
    desc: {
      bn: "রাত্রিযাত্রাসহ দিন ০১–০৩ এর সময়সূচি, খাবারের বিরতি ও বিশ্রাম।",
      en: "Day-by-day tentative timings, meals, transit, and rest periods.",
    },
  },
  budget: {
    icon: Wallet,
    desc: {
      bn: "৳৭০,০০০ মোট ও জনপ্রতি ৳১০,০০০ লক্ষ্য বাজেটের স্বচ্ছ হিসাব।",
      en: "Category breakdown of the ৳70,000 total / ৳10,000 per-person target.",
    },
  },
  destinations: {
    icon: MapPin,
    desc: {
      bn: "ইনানী, হিমছড়ি, মেরিন ড্রাইভ ও লাবণী সৈকতের তথ্য ও রুট প্রিভিউ।",
      en: "Inani, Himchari, Marine Drive, and coastal attractions with route view.",
    },
  },
  hotel: {
    icon: Building2,
    desc: {
      bn: "৭ জনের প্রস্তাবিত রুম পরিকল্পনা, সুবিধাবলি ও নমুনা চেক-ইন তথ্য।",
      en: "Sample family suite & room arrangement, amenities, and booking status.",
    },
  },
  transportation: {
    icon: Train,
    desc: {
      bn: "ঢাকা–কক্সবাজার ট্রেন যাত্রা, আসন পরিকল্পনা ও স্থানীয় পরিবহন।",
      en: "Intercity rail plan, ticket status, and local Marine Drive vehicles.",
    },
  },
  gallery: {
    icon: ImageIcon,
    desc: {
      bn: "উপকূলীয় আলোকচিত্র সংগ্রহ, ক্যাটাগরি ফিল্টার ও লাইটবক্স প্রিভিউ।",
      en: "Curated coastal visuals with category filters and lightbox view.",
    },
  },
  checklist: {
    icon: CheckSquare,
    desc: {
      bn: "নথিপত্র, পোশাক ও ইলেকট্রনিক্স প্যাকিং তালিকা (ব্রাউজারে সংরক্ষিত)।",
      en: "Interactive packing and prep checklist with local persistence.",
    },
  },
  members: {
    icon: Users,
    desc: {
      bn: "পরিবারের সাত সদস্যের নমুনা প্রোফাইল, দায়িত্ব ও রুম সমন্বয়।",
      en: "Seven family member placeholder profiles, roles, and coordination.",
    },
  },
  gps: {
    icon: Navigation,
    desc: {
      bn: "পরিবারের ঐচ্ছিক অবস্থান শেয়ারিং ইন্টারফেস (ডেমো প্রদর্শনী)।",
      en: "Voluntary family location sharing UI in clearly labeled demo mode.",
    },
  },
  notifications: {
    icon: Bell,
    desc: {
      bn: "ট্রেনের টিকিট অ্যালার্ট সময়সূচি ও ভ্রমণ ঘোষণা কেন্দ্র।",
      en: "Train ticket alert schedule (1d, 30m, 5m, opening) and trip alerts.",
    },
  },
  admin: {
    icon: Shield,
    desc: {
      bn: "সমন্বয়কারীর জন্য সদস্য, ঘোষণা ও টিকিট মনিটরিং প্রোটোটাইপ।",
      en: "Coordinator visual prototype for announcements, members & monitoring.",
    },
  },
};

export function HomeDirectory() {
  const { locale, messages } = useLocale();
  const directoryRoutes = ALL_ROUTES.filter((r) => r.key !== "home");

  return (
    <section className="border-y border-[#0B3C5D]/8 bg-[#F3ECE1]/55 py-20 dark:border-white/8 dark:bg-[#0A1B2B] sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeader
            eyebrow={messages.homeDirectory.eyebrow}
            heading={messages.homeDirectory.heading}
            subheading={messages.homeDirectory.subheading}
          />
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {directoryRoutes.map((route, idx) => {
            if (route.key === "home") return null;
            const meta = ROUTE_META[route.key];
            const Icon = meta?.icon ?? Compass;
            return (
              <Reveal key={route.href} delay={Math.min(idx * 0.03, 0.25)}>
                <Link
                  href={route.href}
                  className="group flex h-full flex-col justify-between rounded-2xl border border-[#0B3C5D]/10 bg-white p-5 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:border-[#0D9488]/40 hover:shadow-md dark:border-white/10 dark:bg-[#0D1F31] dark:hover:border-[#2DD4BF]/40"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B3C5D]/8 text-[#0B3C5D] transition-colors group-hover:bg-[#0D9488] group-hover:text-white dark:bg-[#163654] dark:text-[#5EEAD4] dark:group-hover:bg-[#0D9488] dark:group-hover:text-white">
                        <Icon className="h-5 w-5" />
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-[#64748B] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0D9488] dark:text-[#8297ad] dark:group-hover:text-[#2DD4BF]" />
                    </div>

                    <h3 className="mt-4 text-base font-bold text-[#081B2E] dark:text-[#F3F7FB]">
                      {messages.nav[route.key]}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#43566B] dark:text-[#B1C2D4]">
                      {meta.desc[locale]}
                    </p>
                  </div>

                  <p className="mt-4 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                    {messages.homeDirectory.openPage} →
                  </p>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
