export type Locale = "bn" | "en";

export interface LocalizedText {
  bn: string;
  en: string;
}

export type ConfirmationStatus = "confirmed" | "tentative" | "target" | "demo";

export type DestinationId = "coxs-bazar" | "saint-martin" | "sylhet" | "sajek";

export type TransportMode = "train" | "bus" | "flight" | "private_car";

export type AccommodationTier = "resort" | "hotel" | "guesthouse" | "villa";

export type BudgetType = "per_person" | "total";

export type TravelInterest =
  | "beach"
  | "scenic"
  | "hills"
  | "food"
  | "heritage"
  | "relaxation";

export interface Traveler {
  id: string;
  memberNumber: number;
  name: string;
  role: "coordinator" | "member";
  note: LocalizedText;
  roomGroup: string;
  sharingEnabled: boolean;
  zoneName: LocalizedText;
  lastUpdated: LocalizedText;
  mapX: number;
  mapY: number;
}

export interface TripTransportPreference {
  mode: TransportMode;
  subOption: string;
  needsReturnBooking: boolean;
}

export interface TripAccommodationPreference {
  tier: AccommodationTier;
  roomsNeeded: number;
  nearBeach: boolean;
}

export interface Trip {
  id: string;
  title: string;
  destinationId: DestinationId;
  departureCity: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  durationDays: number;
  travelerCount: number;
  budgetType: BudgetType;
  budgetAmount: number;
  totalBudgetBdt: number;
  perPersonBudgetBdt: number;
  transportPreference: TripTransportPreference;
  accommodationPreference: TripAccommodationPreference;
  interests: TravelInterest[];
  travelers: Traveler[];
  isSample?: boolean;
  createdAt: string;
}

export interface DestinationAttraction {
  id: string;
  slug: string;
  name: LocalizedText;
  region: LocalizedText;
  category: "beach" | "scenic" | "hills" | "heritage";
  matchingInterests: TravelInterest[];
  summary: LocalizedText;
  bestTime: LocalizedText;
  distanceNote: LocalizedText;
  highlights: LocalizedText[];
  image: string;
  imageAlt: LocalizedText;
}

export interface DestinationGalleryItem {
  id: string;
  title: LocalizedText;
  category: LocalizedText;
  categoryKey: "sunset" | "nature" | "coastal" | "journey" | "heritage";
  location: LocalizedText;
  image: string;
  imageAlt: LocalizedText;
}

export interface DestinationConfig {
  id: DestinationId;
  status: "available" | "coming_soon";
  name: LocalizedText;
  region: LocalizedText;
  tagline: LocalizedText;
  description: LocalizedText;
  heroImage: string;
  heroAlt: LocalizedText;
  supportedModes: TransportMode[];
  attractions: DestinationAttraction[];
  gallery: DestinationGalleryItem[];
  recommendedStopsPool: {
    interest: TravelInterest;
    title: LocalizedText;
    location: LocalizedText;
    notes: LocalizedText;
    type: "sightseeing" | "meal" | "rest";
  }[];
}

export interface GeneratedItinerarySlot {
  id: string;
  timeRange: LocalizedText;
  title: LocalizedText;
  location: LocalizedText;
  type: "transit" | "sightseeing" | "meal" | "rest" | "stay";
  notes: LocalizedText;
  status: ConfirmationStatus;
}

export interface GeneratedItineraryDay {
  dayNumber: number;
  dayLabel: LocalizedText;
  dateLabel: LocalizedText;
  title: LocalizedText;
  summary: LocalizedText;
  slots: GeneratedItinerarySlot[];
  status: ConfirmationStatus;
}

export interface GeneratedBudgetCategory {
  id: string;
  label: LocalizedText;
  description: LocalizedText;
  estimatedAmountBdt: number;
  sharePercent: number;
  colorToken: "ocean" | "turquoise" | "sunset" | "navy" | "sand" | "slate";
}

export type ChecklistCategoryKey =
  | "documents"
  | "clothing"
  | "electronics"
  | "essentials"
  | "tasks";

export interface GeneratedChecklistItem {
  id: string;
  category: ChecklistCategoryKey;
  label: LocalizedText;
  note: LocalizedText;
  defaultChecked?: boolean;
}

export type NotificationCategory = "ticket" | "announcement" | "traveler";

export interface GeneratedNotification {
  id: string;
  category: NotificationCategory;
  title: LocalizedText;
  body: LocalizedText;
  timestamp: LocalizedText;
  defaultRead: boolean;
}

export interface TicketAlertRule {
  id: string;
  timingLabel: LocalizedText;
  description: LocalizedText;
  channelNote: LocalizedText;
}
