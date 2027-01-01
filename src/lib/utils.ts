import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Locale, LocalizedText } from "@/types/trip";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const BENGALI_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toLocaleDigits(value: number | string, locale: Locale): string {
  const str = String(value);
  if (locale === "en") return str;
  return str.replace(/\d/g, (digit) => BENGALI_DIGITS[Number(digit)] ?? digit);
}

export function formatBdt(amount: number, locale: Locale): string {
  // Format with en-IN for consistent South Asian grouping across Node and browser ICU,
  // then convert digits deterministically to avoid SSR/client hydration mismatches.
  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(amount);
  return `৳${toLocaleDigits(formatted, locale)}`;
}

export function pickText(text: LocalizedText, locale: Locale): string {
  return text[locale];
}
