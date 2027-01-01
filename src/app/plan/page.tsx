"use client";

import React, { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  Clock,
  MapPin,
  Minus,
  Plane,
  Plus,
  Sparkles,
  Train,
  Users,
  Wallet,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { useLocale } from "@/hooks/useLocale";
import { useTrips } from "@/hooks/useTrips";
import {
  HOTEL_CATEGORY_LABELS,
  TRANSPORT_MODE_LABELS,
} from "@/lib/tripGenerator";
import {
  addDaysIso,
  cn,
  formatBdt,
  formatTripDate,
  pickText,
  toLocaleDigits,
} from "@/lib/utils";
import type {
  HotelCategory,
  TransportMode,
  TravelInterest,
  Trip,
} from "@/types/trip";

const tripSetupSchema = z.object({
  title: z.string().max(80),
  departureCity: z.string().trim().min(2, "Please enter a departure city"),
  startDate: z.string().min(1, "Please select a travel date"),
  durationDays: z
    .number({ message: "Please enter tour duration (1–14 days)" })
    .int()
    .min(1, "Minimum duration is 1 day")
    .max(14, "Maximum tour duration is 14 days"),
  travelerCount: z
    .number({ message: "Please enter number of travelers (1–30)" })
    .int()
    .min(1, "Minimum 1 traveler")
    .max(30, "Maximum 30 travelers"),
  budgetType: z.enum(["per_person", "total"], {
    message: "Please select per person or total budget",
  }),
  budgetAmount: z
    .number({ message: "Please enter a budget amount" })
    .min(1000, "Minimum budget is ৳1,000")
    .max(10000000),
  transportMode: z.enum(["train", "bus", "flight"], {
    message: "Please choose Train, Bus, or Plane",
  }),
  transportSubOption: z.string().min(1, "Please choose a class/option"),
  needsReturnBooking: z.boolean(),
  hotelCategory: z.enum(["budget", "standard", "deluxe", "luxury"], {
    message: "Please select a hotel category",
  }),
  roomsNeeded: z
    .number({ message: "Please enter number of rooms" })
    .int()
    .min(1, "Minimum 1 room")
    .max(15, "Maximum 15 rooms"),
  nearBeach: z.boolean(),
  interests: z
    .array(
      z.enum(["beach", "scenic", "hills", "food", "heritage", "relaxation"])
    )
    .min(1, "Please select at least one trip interest"),
});

type TripSetupValues = z.infer<typeof tripSetupSchema>;

const TRANSPORT_SUB_OPTIONS: Record<TransportMode, string[]> = {
  train: ["Snigdha (AC Chair)", "Shovon Chair", "AC Berth"],
  bus: ["AC Sleeper Coach", "Business Class AC", "Standard AC"],
  flight: ["Economy + 20kg Baggage", "Economy Light", "Business Class"],
};

const HOTEL_CATEGORY_HINTS: Record<HotelCategory, { bn: string; en: string }> = {
  budget: { bn: "সাশ্রয়ী ও পরিচ্ছন্ন কক্ষ", en: "Economical & essential stay" },
  standard: { bn: "আরামদায়ক ৩-স্টার মান", en: "Comfortable 3-star value" },
  deluxe: { bn: "প্রশস্ত কক্ষ ও বাড়তি সুবিধা", en: "Upgraded rooms & amenities" },
  luxury: { bn: "প্রিমিয়াম সমুদ্রমুখী রিসোর্ট", en: "Premium beachfront resort" },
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

const EMPTY_FORM_DEFAULTS: Partial<TripSetupValues> = {
  title: "",
  departureCity: "",
  startDate: "",
  durationDays: undefined,
  travelerCount: undefined,
  budgetType: undefined,
  budgetAmount: undefined,
  transportMode: undefined,
  transportSubOption: "",
  needsReturnBooking: false,
  hotelCategory: undefined,
  roomsNeeded: undefined,
  nearBeach: false,
  interests: [],
};

function getInitialValues(tripToEdit?: Trip): Partial<TripSetupValues> {
  if (!tripToEdit) return EMPTY_FORM_DEFAULTS;
  return {
    title: tripToEdit.title,
    departureCity: tripToEdit.departureCity,
    startDate: tripToEdit.startDate,
    durationDays: tripToEdit.durationDays,
    travelerCount: tripToEdit.travelerCount,
    budgetType: tripToEdit.budgetType,
    budgetAmount: tripToEdit.budgetAmount,
    transportMode: tripToEdit.transportPreference.mode,
    transportSubOption: tripToEdit.transportPreference.subOption,
    needsReturnBooking: tripToEdit.transportPreference.needsReturnBooking,
    hotelCategory: tripToEdit.accommodationPreference.category,
    roomsNeeded: tripToEdit.accommodationPreference.roomsNeeded,
    nearBeach: tripToEdit.accommodationPreference.nearBeach,
    interests: tripToEdit.interests,
  };
}

function PlanTripForm({ tripToEdit }: { tripToEdit?: Trip }) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const { createTrip, updateTrip } = useTrips();

  const isEditMode = Boolean(tripToEdit);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TripSetupValues>({
    resolver: zodResolver(tripSetupSchema),
    defaultValues: getInitialValues(tripToEdit),
  });

  const watchedMode = useWatch({ control, name: "transportMode" });
  const watchedTravelers = useWatch({ control, name: "travelerCount" });
  const watchedBudgetType = useWatch({ control, name: "budgetType" });
  const watchedBudgetAmount = useWatch({ control, name: "budgetAmount" });
  const watchedStart = useWatch({ control, name: "startDate" });
  const watchedDuration = useWatch({ control, name: "durationDays" });
  const watchedInterests = useWatch({ control, name: "interests" }) ?? [];
  const watchedCategory = useWatch({ control, name: "hotelCategory" });
  const watchedRooms = useWatch({ control, name: "roomsNeeded" });

  const hasValidSchedule =
    Boolean(watchedStart) &&
    typeof watchedDuration === "number" &&
    !Number.isNaN(watchedDuration) &&
    watchedDuration >= 1;

  const computedEndDate = hasValidSchedule
    ? addDaysIso(watchedStart, watchedDuration - 1)
    : null;

  const hasBudget =
    Boolean(watchedBudgetType) &&
    typeof watchedBudgetAmount === "number" &&
    !Number.isNaN(watchedBudgetAmount) &&
    watchedBudgetAmount > 0;

  const safeTravelers =
    typeof watchedTravelers === "number" &&
    !Number.isNaN(watchedTravelers) &&
    watchedTravelers >= 1
      ? watchedTravelers
      : null;

  const computedTotal =
    hasBudget && watchedBudgetType === "total"
      ? watchedBudgetAmount
      : hasBudget && watchedBudgetType === "per_person" && safeTravelers
        ? watchedBudgetAmount * safeTravelers
        : null;

  const computedPerPerson =
    hasBudget && watchedBudgetType === "per_person"
      ? watchedBudgetAmount
      : hasBudget && watchedBudgetType === "total" && safeTravelers
        ? Math.round(watchedBudgetAmount / safeTravelers)
        : null;

  const onSubmit = (values: TripSetupValues) => {
    const destName = locale === "bn" ? "কক্সবাজার" : "Cox's Bazar";
    const resolvedTitle =
      values.title.trim() ||
      (locale === "bn"
        ? `${values.departureCity} → ${destName} (${toLocaleDigits(values.travelerCount, "bn")} জন, ${toLocaleDigits(values.durationDays, "bn")} দিন)`
        : `${destName} from ${values.departureCity} (${values.travelerCount} Travelers, ${values.durationDays}d)`);

    const payload = {
      title: resolvedTitle,
      destinationId: "coxs-bazar" as const,
      departureCity: values.departureCity,
      startDate: values.startDate,
      durationDays: values.durationDays,
      travelerCount: values.travelerCount,
      budgetType: values.budgetType,
      budgetAmount: values.budgetAmount,
      transportMode: values.transportMode,
      transportSubOption: values.transportSubOption,
      needsReturnBooking: values.needsReturnBooking,
      hotelCategory: values.hotelCategory,
      roomsNeeded: values.roomsNeeded,
      nearBeach: values.nearBeach,
      interests: values.interests,
    };

    if (tripToEdit) {
      const updated = updateTrip(tripToEdit.id, payload);
      const targetId = updated?.id ?? tripToEdit.id;
      router.push(`/dashboard?trip=${encodeURIComponent(targetId)}`);
      return;
    }

    const created = createTrip(payload);
    router.push(`/dashboard?trip=${encodeURIComponent(created.id)}`);
  };

  return (
    <>
      <PageHeader
        eyebrow={
          isEditMode
            ? locale === "bn"
              ? "ট্রিপ সম্পাদনা"
              : "Edit Saved Trip"
            : locale === "bn"
              ? "নতুন কক্সবাজার ট্রিপ"
              : "New Cox's Bazar Trip"
        }
        title={
          isEditMode
            ? locale === "bn"
              ? "ট্রিপ তথ্য হালনাগাদ করুন"
              : "Edit Trip Configuration"
            : messages.nav.plan
        }
        description={
          isEditMode
            ? locale === "bn"
              ? "সংরক্ষিত ট্রিপের তথ্য পরিবর্তন করে আপনার ওয়ার্কস্পেস হালনাগাদ করুন।"
              : "Update your saved trip configuration and regenerate your workspace."
            : locale === "bn"
              ? "আপনার যাত্রার তারিখ, সময়কাল, ভ্রমণসঙ্গী, যাতায়াত, বাজেট ও হোটেল পছন্দ দিয়ে নতুন কক্সবাজার ওয়ার্কস্পেস তৈরি করুন।"
              : "Fill in your travel date, duration, travelers, transport, budget, and hotel category to generate a fresh Cox's Bazar workspace."
        }
        breadcrumbLabel={messages.nav.plan}
        badgeLabel={
          isEditMode
            ? locale === "bn"
              ? "সম্পাদনা মোড"
              : "Editing Mode"
            : locale === "bn"
              ? "নতুন ফর্ম"
              : "Fresh Setup"
        }
        badgeVariant={isEditMode ? "tentative" : "target"}
      />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid gap-8 lg:grid-cols-12"
          noValidate
        >
          <div className="space-y-8 lg:col-span-8">
            {/* 1. Trip Name & Departure */}
            <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
                <MapPin className="h-5 w-5 text-[#0D9488]" />
                {locale === "bn"
                  ? "১. ট্রিপের পরিচিতি ও যাত্রা শুরু"
                  : "1. Trip Identity & Departure"}
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="trip-title"
                    className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                  >
                    {locale === "bn"
                      ? "ট্রিপের নাম (ঐচ্ছিক)"
                      : "Trip Name (Optional)"}
                  </label>
                  <input
                    id="trip-title"
                    type="text"
                    {...register("title")}
                    placeholder={
                      locale === "bn"
                        ? "যেমন: শীতকালীন কক্সবাজার ট্রিপ"
                        : "e.g., Cox's Bazar Weekend"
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
                    placeholder={
                      locale === "bn" ? "যেমন: ঢাকা" : "e.g., Dhaka"
                    }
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

            {/* 2. Travel Date, Tour Duration & Travelers */}
            <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
                <Calendar className="h-5 w-5 text-[#E06D3B]" />
                {locale === "bn"
                  ? "২. ভ্রমণের তারিখ, সময়কাল ও যাত্রী সংখ্যা"
                  : "2. Travel Date, Tour Duration & Travelers"}
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="start-date"
                    className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                  >
                    {locale === "bn" ? "যাত্রার তারিখ *" : "Travel Date *"}
                  </label>
                  <input
                    id="start-date"
                    type="date"
                    {...register("startDate")}
                    className="mt-2 w-full rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] px-3.5 py-2.5 text-sm text-[#081B2E] focus:border-[#0D9488] focus:outline-none dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                  />
                  {errors.startDate && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.startDate.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="duration-days"
                    className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                  >
                    {locale === "bn" ? "সফরকাল (দিন) *" : "Tour Duration (Days) *"}
                  </label>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const curr =
                          typeof watchedDuration === "number" &&
                          !Number.isNaN(watchedDuration)
                            ? watchedDuration
                            : 2;
                        setValue("durationDays", Math.max(1, curr - 1), {
                          shouldValidate: true,
                        });
                      }}
                      aria-label="Decrease tour duration"
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] text-[#081B2E] dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      id="duration-days"
                      type="number"
                      min={1}
                      max={14}
                      placeholder={locale === "bn" ? "যেমন: ৩" : "e.g., 3"}
                      {...register("durationDays", {
                        setValueAs: (v) =>
                          v === "" || v === null ? undefined : Number(v),
                      })}
                      className="font-mono-tabular h-10 w-full rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] text-center text-sm font-bold text-[#081B2E] dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const curr =
                          typeof watchedDuration === "number" &&
                          !Number.isNaN(watchedDuration)
                            ? watchedDuration
                            : 0;
                        setValue("durationDays", Math.min(14, curr + 1), {
                          shouldValidate: true,
                        });
                      }}
                      aria-label="Increase tour duration"
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] text-[#081B2E] dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  {computedEndDate && (
                    <p className="mt-1.5 text-[11px] text-[#43566B] dark:text-[#9BB0C5]">
                      {locale === "bn" ? "ফেরা:" : "Ends:"}{" "}
                      {formatTripDate(computedEndDate, locale)}
                    </p>
                  )}
                  {errors.durationDays && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.durationDays.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="traveler-count"
                    className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                  >
                    {locale === "bn" ? "ভ্রমণসঙ্গী সংখ্যা *" : "Number of Travelers *"}
                  </label>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const curr = safeTravelers ?? 2;
                        const next = Math.max(1, curr - 1);
                        setValue("travelerCount", next, { shouldValidate: true });
                        if (!watchedRooms) {
                          setValue("roomsNeeded", Math.max(1, Math.ceil(next / 2)), {
                            shouldValidate: true,
                          });
                        }
                      }}
                      aria-label="Decrease travelers"
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] text-[#081B2E] dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      id="traveler-count"
                      type="number"
                      min={1}
                      max={30}
                      placeholder={locale === "bn" ? "যেমন: ২" : "e.g., 2"}
                      {...register("travelerCount", {
                        setValueAs: (v) =>
                          v === "" || v === null ? undefined : Number(v),
                      })}
                      className="font-mono-tabular h-10 w-full rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] text-center text-sm font-bold text-[#081B2E] dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const curr = safeTravelers ?? 0;
                        const next = Math.min(30, curr + 1);
                        setValue("travelerCount", next, { shouldValidate: true });
                        if (!watchedRooms) {
                          setValue("roomsNeeded", Math.max(1, Math.ceil(next / 2)), {
                            shouldValidate: true,
                          });
                        }
                      }}
                      aria-label="Increase travelers"
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#0B3C5D]/15 bg-[#FAF8F4] text-[#081B2E] dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  {errors.travelerCount && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.travelerCount.message}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* 3. Budget */}
            <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
                <Wallet className="h-5 w-5 text-[#0D9488]" />
                {locale === "bn" ? "৩. বাজেট (জনপ্রতি বা মোট)" : "3. Budget (Per Person or Total)"}
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <span className="block text-xs font-semibold text-[#081B2E] dark:text-white">
                    {locale === "bn" ? "বাজেটের ধরন *" : "Budget Type *"}
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(
                      [
                        { key: "per_person", bn: "জনপ্রতি", en: "Per Person" },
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
                  {errors.budgetType && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.budgetType.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="budget-amount"
                    className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                  >
                    {locale === "bn"
                      ? "পরিমাণ (টাকা ৳) *"
                      : "Budget Amount (BDT ৳) *"}
                  </label>
                  <input
                    id="budget-amount"
                    type="number"
                    min={1000}
                    step={500}
                    placeholder={locale === "bn" ? "যেমন: ১০০০০" : "e.g., 10000"}
                    {...register("budgetAmount", {
                      setValueAs: (v) =>
                        v === "" || v === null ? undefined : Number(v),
                    })}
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

            {/* 4. Transportation (Train / Bus / Plane) & Hotel Category */}
            <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
                <Train className="h-5 w-5 text-[#0B3C5D] dark:text-[#38BDF8]" />
                {locale === "bn"
                  ? "৪. যাতায়াত (ট্রেন/বাস/বিমান) ও হোটেল ক্যাটাগরি"
                  : "4. Transportation (Train/Bus/Plane) & Hotel Category"}
              </h2>

              <div className="mt-5">
                <span className="block text-xs font-semibold text-[#081B2E] dark:text-white">
                  {locale === "bn"
                    ? "যাতায়াতের মাধ্যম নির্বাচন করুন *"
                    : "Select Transportation *"}
                </span>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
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
                          TRANSPORT_SUB_OPTIONS[mode][0],
                          { shouldValidate: true }
                        );
                      }}
                      className={cn(
                        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold transition-all",
                        watchedMode === mode
                          ? "border-[#0D9488] bg-[#0D9488] text-white"
                          : "border-[#0B3C5D]/15 bg-[#FAF8F4] text-[#43566B] dark:border-white/15 dark:bg-[#07131F] dark:text-[#B1C2D4]"
                      )}
                    >
                      {mode === "flight" ? (
                        <Plane className="h-4 w-4" />
                      ) : (
                        <Train className="h-4 w-4" />
                      )}
                      <span>{pickText(TRANSPORT_MODE_LABELS[mode], locale)}</span>
                    </button>
                  ))}
                </div>
                {errors.transportMode && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.transportMode.message}
                  </p>
                )}
              </div>

              {/* Conditional Sub-Options appear once a mode is selected */}
              {watchedMode && (
                <div className="mt-4 grid gap-5 rounded-2xl border border-[#0B3C5D]/10 bg-[#FAF8F4] p-4 dark:border-white/10 dark:bg-[#07131F] sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="transport-sub"
                      className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                    >
                      {locale === "bn"
                        ? `${TRANSPORT_MODE_LABELS[watchedMode].bn} শ্রেণি / ধরন`
                        : `${TRANSPORT_MODE_LABELS[watchedMode].en} Class / Option`}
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
                          ? "ফিরতি যাত্রার পরিকল্পনা যুক্ত রাখুন"
                          : "Include return journey planning"}
                      </span>
                    </label>
                  </div>
                </div>
              )}

              {/* Preferred Hotel Category */}
              <div className="mt-6">
                <span className="block text-xs font-semibold text-[#081B2E] dark:text-white">
                  {locale === "bn"
                    ? "পছন্দের হোটেল ক্যাটাগরি *"
                    : "Preferred Hotel Category *"}
                </span>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                  {(
                    Object.keys(HOTEL_CATEGORY_LABELS) as HotelCategory[]
                  ).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setValue("hotelCategory", cat, { shouldValidate: true });
                        if (!watchedRooms && safeTravelers) {
                          setValue(
                            "roomsNeeded",
                            Math.max(1, Math.ceil(safeTravelers / 2)),
                            { shouldValidate: true }
                          );
                        }
                      }}
                      className={cn(
                        "cursor-pointer rounded-xl border p-3.5 text-left transition-all",
                        watchedCategory === cat
                          ? "border-[#0B3C5D] bg-[#0B3C5D] text-white dark:border-[#0D9488] dark:bg-[#0D9488]"
                          : "border-[#0B3C5D]/15 bg-[#FAF8F4] text-[#081B2E] dark:border-white/15 dark:bg-[#07131F] dark:text-white"
                      )}
                    >
                      <p className="text-xs font-bold">
                        {pickText(HOTEL_CATEGORY_LABELS[cat], locale)}
                      </p>
                      <p
                        className={cn(
                          "mt-0.5 text-[11px]",
                          watchedCategory === cat
                            ? "text-white/80"
                            : "text-[#43566B] dark:text-[#9BB0C5]"
                        )}
                      >
                        {pickText(HOTEL_CATEGORY_HINTS[cat], locale)}
                      </p>
                    </button>
                  ))}
                </div>
                {errors.hotelCategory && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                    {errors.hotelCategory.message}
                  </p>
                )}
              </div>

              <div className="mt-4 grid gap-5 rounded-2xl border border-[#0B3C5D]/10 bg-[#FAF8F4] p-4 dark:border-white/10 dark:bg-[#07131F] sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="rooms-needed"
                    className="block text-xs font-semibold text-[#081B2E] dark:text-white"
                  >
                    {locale === "bn" ? "প্রয়োজনীয় রুম সংখ্যা *" : "Rooms Needed *"}
                  </label>
                  <input
                    id="rooms-needed"
                    type="number"
                    min={1}
                    max={15}
                    placeholder={locale === "bn" ? "যেমন: ১" : "e.g., 1"}
                    {...register("roomsNeeded", {
                      setValueAs: (v) =>
                        v === "" || v === null ? undefined : Number(v),
                    })}
                    className="font-mono-tabular mt-2 w-full rounded-xl border border-[#0B3C5D]/15 bg-white px-3.5 py-2 text-sm font-bold text-[#081B2E] dark:border-white/15 dark:bg-[#0D1F31] dark:text-white"
                  />
                  {errors.roomsNeeded && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {errors.roomsNeeded.message}
                    </p>
                  )}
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
                        : "Prefer walking distance to beach"}
                    </span>
                  </label>
                </div>
              </div>
            </section>

            {/* 5. Travel Interests */}
            <section className="rounded-3xl border border-[#0B3C5D]/10 bg-white p-6 shadow-xs dark:border-white/10 dark:bg-[#0D1F31] sm:p-8">
              <h2 className="inline-flex items-center gap-2 text-lg font-bold text-[#081B2E] dark:text-white">
                <Sparkles className="h-5 w-5 text-[#E06D3B]" />
                {locale === "bn" ? "৫. ভ্রমণের আগ্রহ *" : "5. Trip Interests *"}
              </h2>

              <Controller
                name="interests"
                control={control}
                render={({ field }) => {
                  const selected = field.value ?? [];
                  return (
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      {INTEREST_OPTIONS.map((opt) => {
                        const active = selected.includes(opt.key);
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => {
                              const next = active
                                ? selected.filter((i) => i !== opt.key)
                                : [...selected, opt.key];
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
                  );
                }}
              />
              {errors.interests && (
                <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                  {errors.interests.message}
                </p>
              )}
            </section>
          </div>

          {/* Right Live Preview & Submit */}
          <div className="lg:col-span-4">
            <div className="sticky top-28 rounded-3xl bg-[#081B2E] p-7 text-white shadow-xl dark:border dark:border-white/10 dark:bg-[#0D1F31]">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5EEAD4]">
                {locale === "bn" ? "ট্রিপ প্রিভিউ" : "Trip Summary Preview"}
              </p>
              <h3 className="mt-2 text-xl font-bold text-white">
                {locale === "bn" ? "কক্সবাজার ওয়ার্কস্পেস" : "Cox's Bazar Workspace"}
              </h3>

              <dl className="mt-6 space-y-4 border-y border-white/12 py-5 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-2 text-[#A6B8CA]">
                    <Clock className="h-4 w-4 text-[#5EEAD4]" />
                    {locale === "bn" ? "সফরকাল" : "Duration"}
                  </dt>
                  <dd className="font-bold">
                    {typeof watchedDuration === "number" &&
                    !Number.isNaN(watchedDuration)
                      ? `${toLocaleDigits(watchedDuration, locale)} ${locale === "bn" ? "দিন" : "Days"}`
                      : "—"}
                  </dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-2 text-[#A6B8CA]">
                    <Users className="h-4 w-4 text-[#5EEAD4]" />
                    {locale === "bn" ? "যাত্রী ও রুম" : "Travelers & Rooms"}
                  </dt>
                  <dd className="font-bold">
                    {safeTravelers
                      ? `${toLocaleDigits(safeTravelers, locale)} ${locale === "bn" ? "জন" : "ppl"}`
                      : "—"}{" "}
                    •{" "}
                    {typeof watchedRooms === "number" &&
                    !Number.isNaN(watchedRooms)
                      ? `${toLocaleDigits(watchedRooms, locale)} ${locale === "bn" ? "রুম" : "rm"}`
                      : "—"}
                  </dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-2 text-[#A6B8CA]">
                    <Building2 className="h-4 w-4 text-[#5EEAD4]" />
                    {locale === "bn" ? "হোটেল" : "Hotel"}
                  </dt>
                  <dd className="text-right text-xs font-semibold">
                    {watchedCategory
                      ? pickText(HOTEL_CATEGORY_LABELS[watchedCategory], locale)
                      : "—"}
                  </dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-2 text-[#A6B8CA]">
                    <Wallet className="h-4 w-4 text-[#F9AD7F]" />
                    {locale === "bn" ? "মোট বাজেট" : "Total Budget"}
                  </dt>
                  <dd className="font-mono-tabular text-lg font-bold text-[#F9AD7F]">
                    {computedTotal !== null
                      ? formatBdt(computedTotal, locale)
                      : "—"}
                  </dd>
                </div>

                <div className="flex items-center justify-between">
                  <dt className="text-xs text-[#A6B8CA]">
                    {locale === "bn" ? "জনপ্রতি হিসাব" : "Per Person"}
                  </dt>
                  <dd className="font-mono-tabular text-sm font-semibold text-white">
                    {computedPerPerson !== null
                      ? formatBdt(computedPerPerson, locale)
                      : "—"}
                  </dd>
                </div>
              </dl>

              <p className="mt-4 text-xs text-[#A6B8CA]">
                {locale === "bn"
                  ? `আগ্রহ: ${toLocaleDigits(watchedInterests.length, "bn")}টি`
                  : `${watchedInterests.length} interest(s) selected`}
              </p>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#E06D3B] px-6 py-3.5 text-sm font-bold text-white shadow-lg transition-all hover:bg-[#cc5d2d] disabled:opacity-60"
              >
                <span>
                  {isEditMode
                    ? locale === "bn"
                      ? "পরিবর্তন সংরক্ষণ করুন"
                      : "Save Trip Changes"
                    : locale === "bn"
                      ? "আমার ওয়ার্কস্পেস তৈরি করুন"
                      : "Create My Trip Workspace"}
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

function PlanTripResolver() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const { trips } = useTrips();

  const tripToEdit = editId
    ? trips.find((t) => t.id === editId)
    : undefined;

  return <PlanTripForm key={tripToEdit?.id ?? "new"} tripToEdit={tripToEdit} />;
}

export default function PlanTripPage() {
  return (
    <Suspense fallback={null}>
      <PlanTripResolver />
    </Suspense>
  );
}
