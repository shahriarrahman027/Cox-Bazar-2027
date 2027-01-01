"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  MapPin,
  Minus,
  Plus,
  Sparkles,
  Train,
  Users,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { DESTINATIONS_CATALOG } from "@/data/destinations";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import {
  ACCOMMODATION_TIER_LABELS,
  TRANSPORT_MODE_LABELS,
} from "@/lib/tripGenerator";
import {
  calculateDurationDays,
  cn,
  formatBdt,
  pickText,
  toLocaleDigits,
} from "@/lib/utils";
import type {
  AccommodationTier,
  DestinationId,
  TransportMode,
  TravelInterest,
} from "@/types/trip";

const tripSetupSchema = z
  .object({
    title: z.string().max(80),
    destinationId: z.enum(["coxs-bazar"]),
    departureCity: z.string().trim().min(2, "Departure city is required"),
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().min(1, "End date is required"),
    travelerCount: z.number().int().min(1).max(30),
    budgetType: z.enum(["per_person", "total"]),
    budgetAmount: z.number().min(1000, "Minimum budget is ৳1,000").max(10000000),
    transportMode: z.enum(["train", "bus", "flight", "private_car"]),
    transportSubOption: z.string().min(1),
    needsReturnBooking: z.boolean(),
    accommodationTier: z.enum(["resort", "hotel", "guesthouse", "villa"]),
    roomsNeeded: z.number().int().min(1).max(15),
    nearBeach: z.boolean(),
    interests: z
      .array(
        z.enum(["beach", "scenic", "hills", "food", "heritage", "relaxation"])
      )
      .min(1, "Select at least one interest"),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date must be on or after start date",
    path: ["endDate"],
  })
  .refine(
    (data) => calculateDurationDays(data.startDate, data.endDate) <= 30,
    {
      message: "Trip duration cannot exceed 30 days",
      path: ["endDate"],
    }
  );

type TripSetupValues = z.infer<typeof tripSetupSchema>;

const TRANSPORT_SUB_OPTIONS: Record<TransportMode, string[]> = {
  train: ["Snigdha (AC Chair)", "Shovon Chair", "AC Berth"],
  bus: ["AC Sleeper Coach", "Business Class AC", "Standard AC"],
  flight: ["Economy + 20kg Baggage", "Economy Light"],
  private_car: ["Noah / HiAce Microbus", "Private Sedan", "4x4 SUV"],
};

const INTEREST_OPTIONS: {
  key: TravelInterest;
  label: { bn: string; en: string };
}[] = [
  { key: "beach", label: { bn: "সমুদ্রসৈকত", en: "Beaches & Coast" } },
  { key: "scenic", label: { bn: "মেরিন ড্রাইভ ও দৃশ্য", en: "Scenic Drives" } },
  { key: "hills", label: { bn: "পাহাড় ও প্রকৃতি", en: "Hills & Nature" } },
  { key: "food", label: { bn: "সামুদ্রিক খাবার", en: "Seafood & Dining" } },
  { key: "heritage", label: { bn: "স্থানীয় বাজার ও ঐতিহ্য", en: "Markets & Heritage" } },
  { key: "relaxation", label: { bn: "বিশ্রাম ও অবসর", en: "Rest & Relaxation" } },
];

const DEPARTURE_PRESETS = ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna"];

export default function PlanTripPage() {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const { createTrip } = useTrips();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TripSetupValues>({
    resolver: zodResolver(tripSetupSchema),
    defaultValues: {
      title: "",
      destinationId: "coxs-bazar",
      departureCity: "Dhaka",
      startDate: "2027-02-10",
      endDate: "2027-02-13",
      travelerCount: 2,
      budgetType: "per_person",
      budgetAmount: 10000,
      transportMode: "train",
      transportSubOption: "Snigdha (AC Chair)",
      needsReturnBooking: true,
      accommodationTier: "hotel",
      roomsNeeded: 1,
      nearBeach: true,
      interests: ["beach", "scenic", "food"],
    },
  });

  const watchedMode = useWatch({ control, name: "transportMode" });
  const watchedTravelers = useWatch({ control, name: "travelerCount" });
  const watchedBudgetType = useWatch({ control, name: "budgetType" });
  const watchedBudgetAmount = useWatch({ control, name: "budgetAmount" }) || 0;
  const watchedStart = useWatch({ control, name: "startDate" });
  const watchedEnd = useWatch({ control, name: "endDate" });
  const watchedInterests = useWatch({ control, name: "interests" });
  const watchedTier = useWatch({ control, name: "accommodationTier" });
  const watchedRooms = useWatch({ control, name: "roomsNeeded" });

  const durationDays = calculateDurationDays(watchedStart, watchedEnd);
  const computedTotal =
    watchedBudgetType === "total"
      ? watchedBudgetAmount
      : watchedBudgetAmount * Math.max(1, watchedTravelers);
  const computedPerPerson =
    watchedBudgetType === "per_person"
      ? watchedBudgetAmount
      : Math.round(watchedBudgetAmount / Math.max(1, watchedTravelers));

  const onSubmit = (values: TripSetupValues) => {
    const destName =
      locale === "bn" ? "কক্সবাজার" : "Cox's Bazar";
    const resolvedTitle =
      values.title.trim() ||
      (locale === "bn"
        ? `${values.departureCity} থেকে ${destName} (${toLocaleDigits(values.travelerCount, "bn")} জন)`
        : `${destName} from ${values.departureCity} (${values.travelerCount} Travelers)`);

    createTrip({
      title: resolvedTitle,
      destinationId: values.destinationId as DestinationId,
      departureCity: values.departureCity,
      startDate: values.startDate,
      endDate: values.endDate,
      travelerCount: values.travelerCount,
      budgetType: values.budgetType,
      budgetAmount: values.budgetAmount,
      transportMode: values.transportMode,
      transportSubOption: values.transportSubOption,
      needsReturnBooking: values.needsReturnBooking,
      accommodationTier: values.accommodationTier,
      roomsNeeded: values.roomsNeeded,
      nearBeach: values.nearBeach,
      interests: values.interests,
    });

    router.push("/dashboard");
  };

  return (
    <>
      <PageHeader
        eyebrow={locale === "bn" ? "নতুন যাত্রা তৈরি করুন" : "Trip Setup Wizard"}
        title={messages.nav.plan}
        description={
          locale === "bn"
            ? "আপনার গন্তব্য, তারিখ, ভ্রমণসঙ্গী, বাজেট ও পছন্দ দিন—আমরা সাথে সাথেই আপনার জন্য একটি ব্যক্তিগত ট্রিপ ওয়ার্কস্পেস তৈরি করে দেব।"
            : "Enter your destination, dates, group size, budget, and preferences to generate a personalized multi-module trip workspace."
        }
        breadcrumbLabel={messages.nav.plan}
        badgeLabel={
          locale === "bn" ? "কক্সবাজার সমর্থিত" : "Cox's Bazar Supported"
        }
        badgeVariant="target"
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid gap-8 lg:grid-cols-12"
          noValidate
        >
          {/* Left Form Column */}
          <div className="space-y-8 lg:col-span-8">
            {/* 1. Destination & Route */}
            <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
                <MapPin className="h-5 w-5 text-[#0D9488]" />
                {locale === "bn"
                  ? "১. গন্তব্য ও যাত্রা শুরুর শহর"
                  : "1. Destination & Departure"}
              </h2>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {DESTINATIONS_CATALOG.map((dest) => {
                  const available = dest.status === "available";
                  return (
                    <div
                      key={dest.id}
                      onClick={() => {
                        if (available) {
                          setValue("destinationId", "coxs-bazar", {
                            shouldValidate: true,
                          });
                        }
                      }}
                      className={cn(
                        "rounded-2xl border p-4 transition-all",
                        available
                          ? "cursor-pointer border-[#0D9488] bg-[#EDF5F9] ring-2 ring-[#0D9488]/25 dark:border-[#2DD4BF] dark:bg-[#0A1D2F]"
                          : "cursor-not-allowed border-[#0B3C5D]/10 bg-[#FAF8F4]/70 opacity-65 dark:border-white/10 dark:bg-[#07131F]"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#081B2E] dark:text-white">
                          {pickText(dest.name, locale)}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                            available
                              ? "bg-[#0D9488] text-white"
                              : "bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300"
                          )}
                        >
                          {available
                            ? locale === "bn"
                              ? "নির্বাচিত"
                              : "Selected"
                            : locale === "bn"
                              ? "শীঘ্রই আসছে"
                              : "Coming Soon"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#43566B] dark:text-[#9BB0C5]">
                        {pickText(dest.region, locale)}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="trip-title"
                    className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                  >
                    {locale === "bn"
                      ? "ট্রিপের নাম (ঐচ্ছিক)"
                      : "Trip Title (Optional)"}
                  </label>
                  <input
                    id="trip-title"
                    type="text"
                    {...register("title")}
                    placeholder={
                      locale === "bn"
                        ? "যেমন: শীতকালীন কক্সবাজার ট্যুর"
                        : "e.g., Winter Cox's Bazar Escape"
                    }
                    className="mt-2 w-full rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#081B2E] focus:border-[#0D9488] focus:outline-none dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="departure-city"
                    className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                  >
                    {locale === "bn" ? "যাত্রা শুরুর শহর *" : "Departure City *"}
                  </label>
                  <input
                    id="departure-city"
                    type="text"
                    {...register("departureCity")}
                    className="mt-2 w-full rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#081B2E] focus:border-[#0D9488] focus:outline-none dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {DEPARTURE_PRESETS.map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() =>
                          setValue("departureCity", city, {
                            shouldValidate: true,
                          })
                        }
                        className="cursor-pointer rounded-full border border-[#0B3C5D]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#43566B] hover:border-[#0D9488] hover:text-[#081B2E] dark:border-white/12 dark:text-[#9BB0C5]"
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                  {errors.departureCity && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.departureCity.message}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* 2. Dates & Travelers */}
            <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
                <Calendar className="h-5 w-5 text-[#E06D3B]" />
                {locale === "bn"
                  ? "২. ভ্রমণের তারিখ ও যাত্রী সংখ্যা"
                  : "2. Dates & Travelers"}
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="start-date"
                    className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                  >
                    {locale === "bn" ? "শুরুর তারিখ *" : "Start Date *"}
                  </label>
                  <input
                    id="start-date"
                    type="date"
                    {...register("startDate")}
                    className="mt-2 w-full rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#081B2E] focus:border-[#0D9488] focus:outline-none dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="end-date"
                    className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                  >
                    {locale === "bn" ? "ফেরার তারিখ *" : "End Date *"}
                  </label>
                  <input
                    id="end-date"
                    type="date"
                    {...register("endDate")}
                    className="mt-2 w-full rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#081B2E] focus:border-[#0D9488] focus:outline-none dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                  />
                  {errors.endDate && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.endDate.message}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#081B2E] dark:text-white">
                    {locale === "bn" ? "ভ্রমণসঙ্গী সংখ্যা *" : "Travelers *"}
                  </label>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = Math.max(1, watchedTravelers - 1);
                        setValue("travelerCount", next, { shouldValidate: true });
                        setValue("roomsNeeded", Math.max(1, Math.ceil(next / 2)));
                      }}
                      aria-label="Decrease travelers"
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] text-[#081B2E] dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      {...register("travelerCount", { valueAsNumber: true })}
                      className="font-mono-tabular h-10 w-full rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] text-center text-sm font-bold text-[#081B2E] dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = Math.min(30, watchedTravelers + 1);
                        setValue("travelerCount", next, { shouldValidate: true });
                        setValue("roomsNeeded", Math.max(1, Math.ceil(next / 2)));
                      }}
                      aria-label="Increase travelers"
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] text-[#081B2E] dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Budget */}
            <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
                <Wallet className="h-5 w-5 text-[#0D9488]" />
                {locale === "bn" ? "৩. বাজেট পরিকল্পনা" : "3. Budget Target"}
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-semibold text-[#081B2E] dark:text-white">
                    {locale === "bn" ? "বাজেটের ধরন" : "Budget Type"}
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(
                      [
                        {
                          key: "per_person",
                          bn: "জনপ্রতি",
                          en: "Per Person",
                        },
                        { key: "total", bn: "মোট বাজেট", en: "Total Trip" },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() =>
                          setValue("budgetType", opt.key, {
                            shouldValidate: true,
                          })
                        }
                        className={cn(
                          "cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-bold transition-all",
                          watchedBudgetType === opt.key
                            ? "border-[#0B3C5D] bg-[#0B3C5D] text-white dark:border-[#0D9488] dark:bg-[#0D9488]"
                            : "border-[#0B3C5D]/15 bg-[#FAF8F4] text-[#43566B] dark:border-white/15 dark:bg-[#07131F] dark:text-[#B1C2D4]"
                        )}
                      >
                        {opt[locale]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="budget-amount"
                    className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                  >
                    {locale === "bn"
                      ? "পরিমাণ (টাকা ৳) *"
                      : "Amount (BDT ৳) *"}
                  </label>
                  <input
                    id="budget-amount"
                    type="number"
                    min={1000}
                    step={500}
                    {...register("budgetAmount", { valueAsNumber: true })}
                    className="font-mono-tabular mt-2 w-full rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] px-3.5 py-2.5 text-sm font-bold text-[#081B2E] focus:border-[#0D9488] focus:outline-none dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                  />
                  {errors.budgetAmount && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.budgetAmount.message}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* 4. Transportation & Conditional Fields */}
            <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
                <Train className="h-5 w-5 text-[#0B3C5D] dark:text-[#38BDF8]" />
                {locale === "bn"
                  ? "৪. যাতায়াত ও আবাসন পছন্দ"
                  : "4. Transport & Accommodation Preferences"}
              </h2>

              <div className="mt-5">
                <span className="block text-xs font-semibold text-[#081B2E] dark:text-white">
                  {locale === "bn"
                    ? "পছন্দের যাতায়াত মাধ্যম"
                    : "Preferred Transportation"}
                </span>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-4">
                  {(
                    Object.keys(TRANSPORT_MODE_LABELS) as TransportMode[]
                  ).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setValue("transportMode", mode, { shouldValidate: true });
                        setValue(
                          "transportSubOption",
                          TRANSPORT_SUB_OPTIONS[mode][0]
                        );
                      }}
                      className={cn(
                        "cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all",
                        watchedMode === mode
                          ? "border-[#0D9488] bg-[#0D9488] text-white"
                          : "border-[#0B3C5D]/15 bg-[#FAF8F4] text-[#43566B] dark:border-white/15 dark:bg-[#07131F] dark:text-[#B1C2D4]"
                      )}
                    >
                      {pickText(TRANSPORT_MODE_LABELS[mode], locale)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Conditional Sub-option based on selected Transport Mode */}
              <div className="mt-5 grid gap-5 rounded-2xl border border-[#0B3C5D]/10 bg-[#FAF8F4] p-4 dark:border-white/10 dark:bg-[#07131F] sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="transport-sub"
                    className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                  >
                    {locale === "bn"
                      ? `${TRANSPORT_MODE_LABELS[watchedMode].bn} শ্রেণি / ধরন`
                      : `${TRANSPORT_MODE_LABELS[watchedMode].en} Option`}
                  </label>
                  <select
                    id="transport-sub"
                    {...register("transportSubOption")}
                    className="mt-2 w-full rounded-xl border border-[#0B3C5D]/15 bg-white px-3 py-2.5 text-sm text-[#081B2E] dark:border-white/15 dark:bg-[#0D1F31] dark:text-white"
                  >
                    {TRANSPORT_SUB_OPTIONS[watchedMode].map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#081B2E] dark:text-white">
                    <input
                      type="checkbox"
                      {...register("needsReturnBooking")}
                      className="h-4 w-4 rounded accent-[#0D9488]"
                    />
                    <span>
                      {locale === "bn"
                        ? "ফিরতি যাত্রার টিকিট পরিকল্পনা যুক্ত রাখুন"
                        : "Include coordinated return booking"}
                    </span>
                  </label>
                </div>
              </div>

              {/* Accommodation Tier + Conditional Room Count */}
              <div className="mt-6">
                <span className="block text-xs font-semibold text-[#081B2E] dark:text-white">
                  {locale === "bn" ? "থাকার ধরন" : "Accommodation Preference"}
                </span>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-4">
                  {(
                    Object.keys(ACCOMMODATION_TIER_LABELS) as AccommodationTier[]
                  ).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() =>
                        setValue("accommodationTier", tier, {
                          shouldValidate: true,
                        })
                      }
                      className={cn(
                        "cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all",
                        watchedTier === tier
                          ? "border-[#0B3C5D] bg-[#0B3C5D] text-white dark:border-[#0D9488] dark:bg-[#0D9488]"
                          : "border-[#0B3C5D]/15 bg-[#FAF8F4] text-[#43566B] dark:border-white/15 dark:bg-[#07131F] dark:text-[#B1C2D4]"
                      )}
                    >
                      {pickText(ACCOMMODATION_TIER_LABELS[tier], locale)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid gap-5 rounded-2xl border border-[#0B3C5D]/10 bg-[#FAF8F4] p-4 dark:border-white/10 dark:bg-[#07131F] sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rooms-needed"
                    className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                  >
                    {locale === "bn" ? "প্রয়োজনীয় রুম সংখ্যা" : "Rooms Needed"}
                  </label>
                  <input
                    id="rooms-needed"
                    type="number"
                    min={1}
                    max={15}
                    {...register("roomsNeeded", { valueAsNumber: true })}
                    className="font-mono-tabular mt-2 w-full rounded-xl border border-[#0B3C5D]/15 bg-white px-3.5 py-2 text-sm font-bold text-[#081B2E] dark:border-white/15 dark:bg-[#0D1F31] dark:text-white"
                  />
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#081B2E] dark:text-white">
                    <input
                      type="checkbox"
                      {...register("nearBeach")}
                      className="h-4 w-4 rounded accent-[#0D9488]"
                    />
                    <span>
                      {locale === "bn"
                        ? "সৈকত থেকে হাঁটা দূরত্বে অগ্রাধিকার"
                        : "Prefer walking distance to shoreline"}
                    </span>
                  </label>
                </div>
              </div>
            </section>

            {/* 5. Travel Interests */}
            <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
                <Sparkles className="h-5 w-5 text-[#E06D3B]" />
                {locale === "bn" ? "৫. ভ্রমণের আগ্রহসমূহ *" : "5. Travel Interests *"}
              </h2>

              <Controller
                name="interests"
                control={control}
                render={({ field }) => (
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {INTEREST_OPTIONS.map((opt) => {
                      const active = field.value.includes(opt.key);
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? field.value.filter((i) => i !== opt.key)
                              : [...field.value, opt.key];
                            field.onChange(next);
                          }}
                          className={cn(
                            "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all",
                            active
                              ? "border-[#0D9488] bg-[#0D9488] text-white"
                              : "border-[#0B3C5D]/15 bg-[#FAF8F4] text-[#43566B] dark:border-white/15 dark:bg-[#07131F] dark:text-[#B1C2D4]"
                          )}
                        >
                          {active && <Check className="h-3.5 w-3.5" />}
                          <span>{pickText(opt.label, locale)}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              />
              {errors.interests && (
                <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                  {errors.interests.message}
                </p>
              )}
            </section>
          </div>

          {/* Right Live Preview & Submit Column */}
          <div className="lg:col-span-4">
            <div className="sticky top-28 rounded-3xl bg-[#081B2E] p-7 text-white shadow-xl dark:border dark:border-white/10 dark:bg-[#0D1F31]">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5EEAD4]">
                {locale === "bn" ? "লাইভ ট্রিপ প্রিভিউ" : "Live Trip Preview"}
              </p>
              <h3 className="mt-2 text-xl font-bold text-white">
                {locale === "bn" ? "কক্সবাজার ওয়ার্কস্পেস" : "Cox's Bazar Workspace"}
              </h3>

              <dl className="mt-6 space-y-4 border-y border-white/12 py-5 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-2 text-[#A6B8CA]">
                    <Calendar className="h-4 w-4 text-[#5EEAD4]" />
                    {locale === "bn" ? "সময়কাল" : "Duration"}
                  </dt>
                  <dd className="font-bold">
                    {toLocaleDigits(durationDays, locale)}{" "}
                    {locale === "bn" ? "দিন" : "Days"}
                  </dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-2 text-[#A6B8CA]">
                    <Users className="h-4 w-4 text-[#5EEAD4]" />
                    {locale === "bn" ? "যাত্রী ও রুম" : "Travelers & Rooms"}
                  </dt>
                  <dd className="font-bold">
                    {toLocaleDigits(watchedTravelers, locale)}{" "}
                    {locale === "bn" ? "জন" : "ppl"} •{" "}
                    {toLocaleDigits(watchedRooms, locale)}{" "}
                    {locale === "bn" ? "রুম" : "rm"}
                  </dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-2 text-[#A6B8CA]">
                    <Building2 className="h-4 w-4 text-[#5EEAD4]" />
                    {locale === "bn" ? "আবাসন" : "Stay"}
                  </dt>
                  <dd className="font-semibold">
                    {pickText(ACCOMMODATION_TIER_LABELS[watchedTier], locale)}
                  </dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-2 text-[#A6B8CA]">
                    <Wallet className="h-4 w-4 text-[#F9AD7F]" />
                    {locale === "bn" ? "মোট বাজেট" : "Total Budget"}
                  </dt>
                  <dd className="font-mono-tabular text-lg font-bold text-[#F9AD7F]">
                    {formatBdt(computedTotal, locale)}
                  </dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="text-xs text-[#A6B8CA]">
                    {locale === "bn" ? "জনপ্রতি হিসাব" : "Per Person"}
                  </dt>
                  <dd className="font-mono-tabular text-sm font-semibold text-white">
                    {formatBdt(computedPerPerson, locale)}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 text-xs text-[#A6B8CA]">
                {locale === "bn"
                  ? `নির্বাচিত আগ্রহ: ${toLocaleDigits(watchedInterests.length, "bn")}টি`
                  : `Selected interests: ${watchedInterests.length}`}
              </p>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#E06D3B] px-6 py-3.5 text-sm font-bold text-white shadow-lg transition-all hover:bg-[#cc5d2d] disabled:opacity-60"
              >
                <span>
                  {locale === "bn"
                    ? "ওয়ার্কস্পেস তৈরি করুন"
                    : "Generate Trip Workspace"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
