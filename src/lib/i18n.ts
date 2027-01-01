import bnMessages from "../../messages/bn.json";
import enMessages from "../../messages/en.json";
import type { Locale } from "@/types/trip";

export type Messages = typeof bnMessages;

const DICTIONARIES: Record<Locale, Messages> = {
  bn: bnMessages,
  en: enMessages,
};

export function getMessages(locale: Locale): Messages {
  return DICTIONARIES[locale] ?? bnMessages;
}
