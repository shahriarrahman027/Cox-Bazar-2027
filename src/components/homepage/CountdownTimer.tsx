"use client";

import React from "react";
import { Clock } from "lucide-react";
import { useCountdown } from "@/hooks/useCountdown";
import { useLocale } from "@/hooks/useLocale";
import { toLocaleDigits } from "@/lib/utils";

interface CountdownTimerProps {
  targetIsoDate: string;
  subheading?: string;
}

export function CountdownTimer({
  targetIsoDate,
  subheading,
}: CountdownTimerProps) {
  const { locale, messages } = useLocale();
  const { ready, isDeparted, days, hours, minutes, seconds } =
    useCountdown(targetIsoDate);

  const units = [
    { key: "days", value: days, label: messages.countdown.days },
    { key: "hours", value: hours, label: messages.countdown.hours },
    { key: "minutes", value: minutes, label: messages.countdown.minutes },
    { key: "seconds", value: seconds, label: messages.countdown.seconds },
  ];

  return (
    <div className="rounded-3xl border border-white/20 bg-[#081B2E]/85 p-5 text-white shadow-xl backdrop-blur-md dark:border-white/12 dark:bg-[#0D1F31] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#5EEAD4]">
          <Clock className="h-3.5 w-3.5" />
          <span>{messages.countdown.heading}</span>
        </div>
        {subheading ? (
          <span className="text-xs text-white/75">{subheading}</span>
        ) : null}
      </div>

      {isDeparted ? (
        <div className="py-5 text-center">
          <p className="text-xl font-bold text-[#F9AD7F]">
            {messages.countdown.departedTitle}
          </p>
          <p className="mt-1 text-sm text-white/80">
            {messages.countdown.departedSubtitle}
          </p>
        </div>
      ) : (
        <div
          aria-live="off"
          aria-label={messages.countdown.heading}
          className="mt-4 grid grid-cols-4 gap-2.5 sm:gap-3.5"
        >
          {units.map((unit) => {
            const formatted = ready
              ? toLocaleDigits(String(unit.value).padStart(2, "0"), locale)
              : toLocaleDigits("--", locale);
            return (
              <div
                key={unit.key}
                className="flex flex-col items-center justify-center rounded-2xl border border-white/12 bg-white/8 px-2 py-3.5 sm:py-4"
              >
                <span className="font-mono-tabular text-2xl font-bold tracking-tight text-white sm:text-4xl">
                  {formatted}
                </span>
                <span className="mt-1 text-[11px] font-medium tracking-wide text-[#CBD5E1] sm:text-xs">
                  {unit.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
