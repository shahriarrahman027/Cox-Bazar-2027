"use client";

import React from "react";
import Link from "next/link";
import { Calendar, Compass, MapPin, Users, Wallet } from "lucide-react";
import { TRIP_METADATA } from "@/data/mockTripData";
import { useLocale } from "@/hooks/useLocale";
import { ALL_ROUTES } from "@/lib/navigation";
import { formatBdt, pickText, toLocaleDigits } from "@/lib/utils";

export function Footer() {
  const { locale, messages } = useLocale();

  const planningLinks = ALL_ROUTES.slice(0, 7);
  const coordinationLinks = ALL_ROUTES.slice(7);

  return (
    <footer className="border-t border-[#0B3C5D]/10 bg-[#081B2E] text-[#E6EEF6] dark:border-white/10 dark:bg-[#040C14]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand */}
          <div className="lg:col-span-3">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D9488]/20 text-[#2DD4BF] ring-1 ring-[#2DD4BF]/30">
                <Compass className="h-5 w-5" />
              </span>
              <div>
                <p className="text-lg font-bold text-white">
                  {messages.brand.name}
                </p>
                <p className="text-xs text-[#9BB0C5]">{messages.brand.tagline}</p>
              </div>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#A6B8CA]">
              {messages.footer.about}
            </p>
          </div>

          {/* Planning Links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5EEAD4]">
              {messages.footer.navigationTitle}
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              {planningLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[#C4D3E2] transition-colors hover:text-white"
                  >
                    {messages.nav[item.key]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Coordination Links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5EEAD4]">
              {messages.footer.coordinationTitle}
            </h3>
            <ul className="mt-4 space-y-2 text-sm">
              {coordinationLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[#C4D3E2] transition-colors hover:text-white"
                  >
                    {messages.nav[item.key]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Trip Snapshot */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5EEAD4]">
              {messages.footer.tripSummaryTitle}
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#C4D3E2]">
              <li className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-[#F28C52]" />
                <span>
                  {pickText(TRIP_METADATA.departureCity, locale)} →{" "}
                  {pickText(TRIP_METADATA.destination, locale)}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 shrink-0 text-[#F28C52]" />
                <span>{pickText(TRIP_METADATA.displayDate, locale)}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Users className="h-4 w-4 shrink-0 text-[#F28C52]" />
                <span>
                  {toLocaleDigits(TRIP_METADATA.memberCount, locale)}{" "}
                  {locale === "bn" ? "জন সদস্য" : "Members"}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Wallet className="h-4 w-4 shrink-0 text-[#F28C52]" />
                <span>
                  {formatBdt(TRIP_METADATA.totalTargetBudgetBdt, locale)}{" "}
                  {locale === "bn" ? "(লক্ষ্য)" : "(Target)"}
                </span>
              </li>
            </ul>
          </div>

          {/* Phase Status */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5EEAD4]">
              {messages.footer.statusTitle}
            </h3>
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs font-semibold text-[#F9AD7F]">
                {messages.footer.statusPhase}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#A6B8CA]">
                {messages.footer.statusNotice}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-[#8297ad] sm:flex sm:items-center sm:justify-between sm:text-left">
          <p>{messages.footer.copyright}</p>
          <p className="font-mono-tabular mt-2 sm:mt-0">
            {locale === "bn"
              ? "ঢাকা → কক্সবাজার • ২৭.০১.২০২৭"
              : "DHAKA → COX'S BAZAR • 27.01.2027"}
          </p>
        </div>
      </div>
    </footer>
  );
}
