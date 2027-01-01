export type Locale = "bn" | "en";

export interface LocalizedText {
  bn: string;
  en: string;
}

export type ConfirmationStatus = "confirmed" | "tentative" | "target" | "demo";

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
  category: "beach" | "scenic" | "hills" | "heritage";
  summary: LocalizedText;
  bestTime: LocalizedText;
  distanceNote: LocalizedText;
  highlights: LocalizedText[];
  image: string;
  imageAlt: LocalizedText;
  status: ConfirmationStatus;
}

export interface ItineraryActivitySlot {
  id: string;
  timeRange: LocalizedText;
  title: LocalizedText;
  location: LocalizedText;
  type: "transit" | "sightseeing" | "meal" | "rest" | "stay";
  notes: LocalizedText;
  status: ConfirmationStatus;
}

export interface ItineraryPreviewDay {
  dayNumber: number;
  dayLabel: LocalizedText;
  dateLabel: LocalizedText;
  title: LocalizedText;
  summary: LocalizedText;
  keyStops: LocalizedText[];
  slots: ItineraryActivitySlot[];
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
  categoryKey: "sunset" | "nature" | "family" | "journey" | "heritage";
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

export interface HotelSampleInfo {
  name: LocalizedText;
  zone: LocalizedText;
  reservationStatus: LocalizedText;
  checkInSample: LocalizedText;
  checkOutSample: LocalizedText;
  roomPlanSummary: LocalizedText;
  rooms: {
    id: string;
    roomType: LocalizedText;
    occupants: number;
    bedSetup: LocalizedText;
    notes: LocalizedText;
  }[];
  facilities: LocalizedText[];
  selectionNotes: LocalizedText[];
}

export interface TransportationSampleInfo {
  primaryMode: LocalizedText;
  routeSummary: LocalizedText;
  ticketStatus: LocalizedText;
  outboundSample: {
    trainOrCoach: LocalizedText;
    departureStation: LocalizedText;
    departureWindow: LocalizedText;
    arrivalWindow: LocalizedText;
    seatPlan: LocalizedText;
  };
  returnSample: {
    trainOrCoach: LocalizedText;
    departureStation: LocalizedText;
    departureWindow: LocalizedText;
    arrivalWindow: LocalizedText;
    seatPlan: LocalizedText;
  };
  localTransports: {
    id: string;
    vehicle: LocalizedText;
    purpose: LocalizedText;
    capacityNote: LocalizedText;
  }[];
  instructions: LocalizedText[];
}

export type ChecklistCategoryKey =
  | "documents"
  | "clothing"
  | "electronics"
  | "essentials"
  | "tasks";

export interface ChecklistItem {
  id: string;
  category: ChecklistCategoryKey;
  label: LocalizedText;
  note: LocalizedText;
  defaultChecked?: boolean;
}

export interface FamilyMemberProfile {
  id: string;
  memberNumber: number;
  displayName: LocalizedText;
  role: LocalizedText;
  ageGroup: LocalizedText;
  roomGroup: LocalizedText;
  responsibility: LocalizedText;
  comfortNote: LocalizedText;
  initials: string;
  accentColor: string;
}

export interface GpsMemberDemo {
  id: string;
  memberId: string;
  displayName: LocalizedText;
  role: LocalizedText;
  sharingEnabled: boolean;
  zoneName: LocalizedText;
  lastUpdated: LocalizedText;
  mapX: number;
  mapY: number;
}

export type NotificationCategory = "ticket" | "announcement" | "family";

export interface TripNotification {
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
  plannedActive: boolean;
}

export interface AdminAnnouncementDraft {
  id: string;
  title: LocalizedText;
  audience: LocalizedText;
  status: LocalizedText;
  dateLabel: LocalizedText;
}
