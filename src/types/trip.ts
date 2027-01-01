export type Locale = "bn" | "en";

export interface LocalizedText {
  bn: string;
  en: string;
}

export type ConfirmationStatus = "confirmed" | "tentative" | "target";

export interface TripMetadata {
  name: LocalizedText;
  tagline: LocalizedText;
  destination: LocalizedText;
  departureCity: LocalizedText;
  departureIsoDate: string;
  displayDate: LocalizedText;
  memberCount: number;
  targetPerPersonBdt: number;
  totalTargetBudgetBdt: number;
  plannedDurationDays: number;
}

export interface DestinationHighlight {
  id: string;
  slug: string;
  name: LocalizedText;
  region: LocalizedText;
  summary: LocalizedText;
  bestTime: LocalizedText;
  distanceNote: LocalizedText;
  image: string;
  imageAlt: LocalizedText;
  status: ConfirmationStatus;
}

export interface ItineraryPreviewDay {
  dayNumber: number;
  dayLabel: LocalizedText;
  dateLabel: LocalizedText;
  title: LocalizedText;
  summary: LocalizedText;
  keyStops: LocalizedText[];
  status: ConfirmationStatus;
}

export interface BudgetCategory {
  id: string;
  label: LocalizedText;
  description: LocalizedText;
  estimatedAmountBdt: number;
  sharePercent: number;
  colorToken: "ocean" | "turquoise" | "sunset" | "navy" | "sand" | "slate";
}

export interface GalleryPreviewItem {
  id: string;
  title: LocalizedText;
  category: LocalizedText;
  location: LocalizedText;
  image: string;
  imageAlt: LocalizedText;
  aspect: "wide" | "tall" | "standard";
}

export interface FamilyHighlight {
  id: string;
  iconName: "compass" | "train" | "sun" | "heart";
  title: LocalizedText;
  description: LocalizedText;
  tag: LocalizedText;
}
