"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useLocale } from "@/hooks/useLocale";

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  breadcrumbLabel: string;
  badgeLabel?: string;
  badgeVariant?: "tentative" | "target" | "ocean";
  rightSlot?: React.ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  breadcrumbLabel,
  badgeLabel,
  badgeVariant = "ocean",
  rightSlot,
}: PageHeaderProps) {
  const { messages } = useLocale();

  return (
    <section className="relative overflow-hidden border-b border-[#0B3C5D]/10 bg-gradient-to-b from-[#EDF5F9] via-[#FAF8F4] to-[#FAF8F4] pt-28 pb-12 dark:border-white/10 dark:from-[#0A1D2F] dark:via-[#07131F] dark:to-[#07131F] sm:pt-32 sm:pb-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex items-center gap-1.5 text-xs font-medium text-[#43566B] dark:text-[#9BB0C5]"
        >
          <Link
            href="/"
            className="transition-colors hover:text-[#081B2E] dark:hover:text-white"
          >
            {messages.nav.home}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-60" />
          <span className="text-[#0B3C5D] dark:text-[#5EEAD4]">
            {breadcrumbLabel}
          </span>
        </nav>

        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#0D9488] dark:text-[#2DD4BF]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E06D3B] dark:bg-[#F28C52]" />
                {eyebrow}
              </p>
              {badgeLabel ? (
                <StatusBadge label={badgeLabel} variant={badgeVariant} />
              ) : null}
            </div>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#081B2E] dark:text-[#F3F7FB] sm:text-4xl lg:text-[2.75rem]">
              {title}
            </h1>
            <p className="mt-3.5 text-base leading-relaxed text-[#43566B] dark:text-[#B1C2D4] sm:text-lg">
              {description}
            </p>
          </div>

          {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
        </div>
      </div>
    </section>
  );
}
