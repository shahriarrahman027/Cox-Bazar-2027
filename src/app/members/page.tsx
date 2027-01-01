"use client";

import React from "react";
import { BedDouble, ShieldCheck, Sparkles, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { FAMILY_MEMBERS_PLACEHOLDER } from "@/data/mockOperationsData";
import { useLocale } from "@/hooks/useLocale";
import { pickText } from "@/lib/utils";

export default function MembersPage() {
  const { locale, messages } = useLocale();

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "সাতটি প্রাণ" : "The Seven Travelers"}
        title={messages.nav.members}
        description={
          locale === "bn"
            ? "আমাদের পরিবারের সাত সদস্যের ভূমিকা, রুম গ্রুপিং ও ভ্রমণ সমন্বয়ের নমুনা প্রোফাইল। কোনো ব্যক্তিগত তথ্য প্রকাশ্যে প্রদর্শিত হচ্ছে না।"
            : "Placeholder profiles for our seven invited family members—roles, room groups, and comfort notes. Real member profiles remain private until authentication is connected."
        }
        breadcrumbLabel={messages.nav.members}
        badgeLabel={
          locale === "bn" ? "কাল্পনিক নমুনা প্রোফাইল" : "Placeholder Profiles"
        }
        badgeVariant="ocean"
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Privacy Notice */}
        <div className="flex items-start gap-3 rounded-2xl border border-[#0D9488]/25 bg-[#0D9488]/8 p-4 text-sm text-[#081B2E] dark:border-[#2DD4BF]/25 dark:bg-[#2DD4BF]/10 dark:text-[#E2E8F0]">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488] dark:text-[#2DD4BF]" />
          <p>
            {locale === "bn"
              ? "গোপনীয়তা নোট: নিরাপত্তা ও ব্যক্তিগত তথ্য সুরক্ষার জন্য এখানে কেবল কাল্পনিক নমুনা প্রোফাইল দেখানো হয়েছে। প্রকৃত নাম, ফোন নম্বর বা ব্যক্তিগত তথ্য সার্ভার-সাইড প্রমাণীকরণের পর যুক্ত হবে।"
              : "Privacy Notice: Fictional placeholder profiles are shown here. Actual member names, contact details, and private preferences will only appear behind authenticated family access in Phase 5."}
          </p>
        </div>

        {/* 7 Member Cards */}
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FAMILY_MEMBERS_PLACEHOLDER.map((member) => (
            <article
              key={member.id}
              className="flex flex-col justify-between rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs transition-shadow hover:shadow-md dark:border-white/10 dark:bg-[#0D1F31]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${member.accentColor}`}
                    >
                      {member.initials}
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-[#081B2E] dark:text-white">
                        {pickText(member.displayName, locale)}
                      </h2>
                      <p className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                        {pickText(member.role, locale)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5 border-t border-[#0B3C5D]/8 pt-4 text-xs dark:border-white/10">
                  <div className="flex items-center gap-2 text-[#43566B] dark:text-[#B1C2D4]">
                    <Users className="h-3.5 w-3.5 shrink-0 text-[#0B3C5D] dark:text-[#38BDF8]" />
                    <span>{pickText(member.ageGroup, locale)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#43566B] dark:text-[#B1C2D4]">
                    <BedDouble className="h-3.5 w-3.5 shrink-0 text-[#E06D3B] dark:text-[#F28C52]" />
                    <span>{pickText(member.roomGroup, locale)}</span>
                  </div>
                  <div className="flex items-start gap-2 text-[#43566B] dark:text-[#B1C2D4]">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0D9488] dark:text-[#2DD4BF]" />
                    <span>{pickText(member.responsibility, locale)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 rounded-xl bg-[#FAF8F4] px-3.5 py-2.5 text-xs text-[#33485E] dark:bg-[#07131F] dark:text-[#9BB0C5]">
                <span>{pickText(member.comfortNote, locale)}</span>
                <StatusBadge
                  label={locale === "bn" ? "নমুনা" : "Sample"}
                  variant="ocean"
                  className="shrink-0"
                />
              </div>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
