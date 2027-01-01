"use client";

import React, { useState } from "react";
import { BedDouble, Check, Pencil, ShieldCheck, Users } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { WorkspaceTripBar } from "@/components/layout/WorkspaceTripBar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import { pickText, toLocaleDigits } from "@/lib/utils";

export default function MembersPage() {
  const { locale, messages } = useLocale();
  const { activeTrip, updateTraveler } = useTrips();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "ট্রিপ যাত্রী তালিকা" : "Trip Travelers"}
        title={messages.nav.members}
        description={
          locale === "bn"
            ? `${activeTrip.title} ট্রিপের ${toLocaleDigits(activeTrip.travelers.length, "bn")} জন যাত্রীর তালিকা, রুম গ্রুপিং ও ভূমিকা। নাম চাইলে সম্পাদনা করা যাবে।`
            : `Dynamic roster of ${activeTrip.travelers.length} traveler(s) on ${activeTrip.title}, including room allocation and customizable names.`
        }
        breadcrumbLabel={messages.nav.members}
        badgeLabel={`${toLocaleDigits(activeTrip.travelers.length, locale)} ${locale === "bn" ? "জন যাত্রী" : "Travelers"}`}
        badgeVariant="target"
      />

      <WorkspaceTripBar />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-start gap-3 rounded-2xl border border-[#0D9488]/25 bg-[#0D9488]/8 p-4 text-sm text-[#081B2E] dark:border-[#2DD4BF]/25 dark:bg-[#2DD4BF]/10 dark:text-[#E2E8F0]">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488] dark:text-[#2DD4BF]" />
          <p>
            {locale === "bn"
              ? "লোকাল ফ্রন্টএন্ড মোড: যাত্রীর সংখ্যা ও রুম বণ্টন আপনার ট্রিপ সেটআপ অনুযায়ী তৈরি হয়েছে। যেকোনো যাত্রীর নাম এখানে পরিবর্তন করে সংরক্ষণ করতে পারবেন।"
              : "Local Frontend Mode: Travelers are generated dynamically from your trip setup. You can rename any traveler locally in your browser."}
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {activeTrip.travelers.map((member) => {
            const isEditing = editingId === member.id;
            return (
              <article
                key={member.id}
                className="flex flex-col justify-between rounded-2xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs transition-shadow hover:shadow-md dark:border-white/10 dark:bg-[#0D1F31]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0B3C5D] text-sm font-bold text-white dark:bg-[#0D9488]">
                        {toLocaleDigits(
                          String(member.memberNumber).padStart(2, "0"),
                          locale
                        )}
                      </span>
                      <div>
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={draftName}
                              onChange={(e) => setDraftName(e.target.value)}
                              className="w-40 rounded-lg border border-[#0D9488] bg-[#FAF8F4] px-2.5 py-1 text-sm font-semibold text-[#081B2E] focus:outline-none dark:bg-[#07131F] dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (draftName.trim()) {
                                  updateTraveler(activeTrip.id, member.id, {
                                    name: draftName.trim(),
                                  });
                                }
                                setEditingId(null);
                              }}
                              aria-label="Save traveler name"
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-[#0D9488] text-white"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <h2 className="text-base font-bold text-[#081B2E] dark:text-white">
                              {member.name}
                            </h2>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(member.id);
                                setDraftName(member.name);
                              }}
                              aria-label="Edit traveler name"
                              className="cursor-pointer text-[#64748B] hover:text-[#0D9488]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        <p className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                          {member.role === "coordinator"
                            ? locale === "bn"
                              ? "ট্রিপ সমন্বয়কারী"
                              : "Trip Coordinator"
                            : locale === "bn"
                              ? "ভ্রমণসঙ্গী"
                              : "Traveler"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2.5 border-t border-[#0B3C5D]/8 pt-4 text-xs dark:border-white/10">
                    <div className="flex items-center gap-2 text-[#43566B] dark:text-[#B1C2D4]">
                      <Users className="h-3.5 w-3.5 shrink-0 text-[#0B3C5D] dark:text-[#38BDF8]" />
                      <span>{pickText(member.note, locale)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[#43566B] dark:text-[#B1C2D4]">
                      <BedDouble className="h-3.5 w-3.5 shrink-0 text-[#E06D3B] dark:text-[#F28C52]" />
                      <span>{member.roomGroup}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 rounded-xl bg-[#FAF8F4] px-3.5 py-2.5 text-xs text-[#33485E] dark:bg-[#07131F] dark:text-[#9BB0C5]">
                  <span>
                    {locale === "bn"
                      ? `যাত্রী #${toLocaleDigits(member.memberNumber, "bn")}`
                      : `Traveler #${member.memberNumber}`}
                  </span>
                  <StatusBadge
                    label={
                      member.role === "coordinator"
                        ? locale === "bn"
                          ? "সমন্বয়কারী"
                          : "Organizer"
                        : locale === "bn"
                          ? "সদস্য"
                          : "Member"
                    }
                    variant={member.role === "coordinator" ? "target" : "ocean"}
                  />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </>
  );
}
