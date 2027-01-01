"use client";

import React, {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useState,
  useSyncExternalStore,
} from "react";
import { useSearchParams } from "next/navigation";
import { STARTER_SAMPLE_TRIP } from "@/data/destinations";
import { generateTravelersForTrip } from "@/lib/tripGenerator";
import { addDaysIso } from "@/lib/utils";
import type {
  BudgetType,
  DestinationId,
  HotelCategory,
  TransportMode,
  TravelInterest,
  Traveler,
  Trip,
} from "@/types/trip";

const TRIPS_STORAGE_KEY = "coxs-bazar-planner-trips-v1";
const ACTIVE_TRIP_KEY = "coxs-bazar-planner-active-id-v1";
const TRIPS_EVENT = "coxs-bazar-planner-trips-change";

const DEFAULT_TRIPS: Trip[] = [STARTER_SAMPLE_TRIP];

let cachedTripsRaw: string | null = null;
let cachedTrips: Trip[] = DEFAULT_TRIPS;

function subscribeTrips(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(TRIPS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(TRIPS_EVENT, callback);
  };
}

function getTripsSnapshot(): Trip[] {
  try {
    const raw = window.localStorage.getItem(TRIPS_STORAGE_KEY);
    if (raw === null) {
      cachedTripsRaw = null;
      cachedTrips = DEFAULT_TRIPS;
      return DEFAULT_TRIPS;
    }
    if (raw !== cachedTripsRaw) {
      cachedTripsRaw = raw;
      const parsed = JSON.parse(raw);
      cachedTrips =
        Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_TRIPS;
    }
    return cachedTrips;
  } catch {
    return DEFAULT_TRIPS;
  }
}

function getTripsServerSnapshot(): Trip[] {
  return DEFAULT_TRIPS;
}

function getActiveIdSnapshot(): string {
  try {
    return window.localStorage.getItem(ACTIVE_TRIP_KEY) ?? STARTER_SAMPLE_TRIP.id;
  } catch {
    return STARTER_SAMPLE_TRIP.id;
  }
}

function getActiveIdServerSnapshot(): string {
  return STARTER_SAMPLE_TRIP.id;
}

export interface CreateTripInput {
  title: string;
  destinationId: DestinationId;
  departureCity: string;
  startDate: string;
  durationDays: number;
  travelerCount: number;
  budgetType: BudgetType;
  budgetAmount: number;
  transportMode: TransportMode;
  transportSubOption: string;
  needsReturnBooking: boolean;
  hotelCategory: HotelCategory;
  roomsNeeded: number;
  nearBeach: boolean;
  interests: TravelInterest[];
}

interface TripsContextValue {
  trips: Trip[];
  activeTrip: Trip;
  createTrip: (input: CreateTripInput) => Trip;
  updateTrip: (tripId: string, input: CreateTripInput) => Trip | null;
  selectTrip: (tripId: string) => void;
  deleteTrip: (tripId: string) => void;
  updateTraveler: (
    tripId: string,
    travelerId: string,
    patch: Partial<Traveler>
  ) => void;
}

const TripsContext = createContext<TripsContextValue | undefined>(undefined);

function UrlTripSync({
  onTripIdChange,
}: {
  onTripIdChange: (tripId: string | null) => void;
}) {
  const searchParams = useSearchParams();
  const tripParam = searchParams.get("trip");

  React.useEffect(() => {
    onTripIdChange(tripParam);
  }, [tripParam, onTripIdChange]);

  return null;
}

function buildTravelersUpdate(
  existing: Traveler[],
  tripId: string,
  travelerCount: number,
  roomsNeeded: number
): Traveler[] {
  const generated = generateTravelersForTrip(tripId, travelerCount, roomsNeeded);
  return generated.map((gen, idx) => {
    const prev = existing[idx];
    if (!prev) return gen;
    return {
      ...gen,
      name: prev.name,
      sharingEnabled: prev.sharingEnabled,
    };
  });
}

export function TripsProvider({ children }: { children: React.ReactNode }) {
  const [urlTripId, setUrlTripId] = useState<string | null>(null);

  const trips = useSyncExternalStore(
    subscribeTrips,
    getTripsSnapshot,
    getTripsServerSnapshot
  );

  const storedActiveId = useSyncExternalStore(
    subscribeTrips,
    getActiveIdSnapshot,
    getActiveIdServerSnapshot
  );

  const resolvedId = urlTripId || storedActiveId;
  const activeTrip =
    trips.find((t) => t.id === resolvedId) ?? trips[0] ?? STARTER_SAMPLE_TRIP;

  const persistTrips = useCallback((nextTrips: Trip[], nextActiveId?: string) => {
    try {
      const serialized = JSON.stringify(nextTrips);
      window.localStorage.setItem(TRIPS_STORAGE_KEY, serialized);
      cachedTripsRaw = serialized;
      cachedTrips = nextTrips;
      if (nextActiveId) {
        window.localStorage.setItem(ACTIVE_TRIP_KEY, nextActiveId);
      }
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(TRIPS_EVENT));
  }, []);

  const createTrip = useCallback(
    (input: CreateTripInput): Trip => {
      const randomSuffix = Math.random().toString(36).slice(2, 6);
      const id = `trip-${Date.now().toString(36)}-${randomSuffix}`;
      const durationDays = Math.max(1, Math.min(30, input.durationDays));
      const endDate = addDaysIso(input.startDate, durationDays - 1);

      const totalBudgetBdt =
        input.budgetType === "total"
          ? Math.round(input.budgetAmount)
          : Math.round(input.budgetAmount * input.travelerCount);
      const perPersonBudgetBdt =
        input.budgetType === "per_person"
          ? Math.round(input.budgetAmount)
          : Math.round(input.budgetAmount / Math.max(1, input.travelerCount));

      const newTrip: Trip = {
        id,
        title: input.title.trim(),
        destinationId: input.destinationId,
        departureCity: input.departureCity.trim(),
        startDate: input.startDate,
        endDate,
        durationDays,
        travelerCount: input.travelerCount,
        budgetType: input.budgetType,
        budgetAmount: input.budgetAmount,
        totalBudgetBdt,
        perPersonBudgetBdt,
        transportPreference: {
          mode: input.transportMode,
          subOption: input.transportSubOption,
          needsReturnBooking: input.needsReturnBooking,
        },
        accommodationPreference: {
          category: input.hotelCategory,
          roomsNeeded: input.roomsNeeded,
          nearBeach: input.nearBeach,
        },
        interests: input.interests,
        travelers: generateTravelersForTrip(
          id,
          input.travelerCount,
          input.roomsNeeded
        ),
        isSample: false,
        createdAt: new Date().toISOString(),
      };

      const current = getTripsSnapshot();
      // Preserve all previously saved trips without overwriting or modifying any of them
      const nextTrips = [newTrip, ...current];
      persistTrips(nextTrips, newTrip.id);
      return newTrip;
    },
    [persistTrips]
  );

  const updateTrip = useCallback(
    (tripId: string, input: CreateTripInput): Trip | null => {
      const current = getTripsSnapshot();
      const target = current.find((t) => t.id === tripId);
      if (!target) return null;

      const durationDays = Math.max(1, Math.min(30, input.durationDays));
      const endDate = addDaysIso(input.startDate, durationDays - 1);

      const totalBudgetBdt =
        input.budgetType === "total"
          ? Math.round(input.budgetAmount)
          : Math.round(input.budgetAmount * input.travelerCount);
      const perPersonBudgetBdt =
        input.budgetType === "per_person"
          ? Math.round(input.budgetAmount)
          : Math.round(input.budgetAmount / Math.max(1, input.travelerCount));

      const updated: Trip = {
        ...target,
        title: input.title.trim(),
        destinationId: input.destinationId,
        departureCity: input.departureCity.trim(),
        startDate: input.startDate,
        endDate,
        durationDays,
        travelerCount: input.travelerCount,
        budgetType: input.budgetType,
        budgetAmount: input.budgetAmount,
        totalBudgetBdt,
        perPersonBudgetBdt,
        transportPreference: {
          mode: input.transportMode,
          subOption: input.transportSubOption,
          needsReturnBooking: input.needsReturnBooking,
        },
        accommodationPreference: {
          category: input.hotelCategory,
          roomsNeeded: input.roomsNeeded,
          nearBeach: input.nearBeach,
        },
        interests: input.interests,
        travelers: buildTravelersUpdate(
          target.travelers,
          tripId,
          input.travelerCount,
          input.roomsNeeded
        ),
        isSample: false,
      };

      const nextTrips = current.map((t) => (t.id === tripId ? updated : t));
      persistTrips(nextTrips, tripId);
      return updated;
    },
    [persistTrips]
  );

  const selectTrip = useCallback((tripId: string) => {
    try {
      window.localStorage.setItem(ACTIVE_TRIP_KEY, tripId);
    } catch {
      // Ignore storage errors
    }
    window.dispatchEvent(new Event(TRIPS_EVENT));
  }, []);

  const deleteTrip = useCallback(
    (tripId: string) => {
      const current = getTripsSnapshot();
      const remaining = current.filter((t) => t.id !== tripId);
      const nextTrips = remaining.length > 0 ? remaining : DEFAULT_TRIPS;
      const nextActive = nextTrips[0].id;
      persistTrips(nextTrips, nextActive);
    },
    [persistTrips]
  );

  const updateTraveler = useCallback(
    (tripId: string, travelerId: string, patch: Partial<Traveler>) => {
      const current = getTripsSnapshot();
      const nextTrips = current.map((trip) => {
        if (trip.id !== tripId) return trip;
        return {
          ...trip,
          travelers: trip.travelers.map((t) =>
            t.id === travelerId ? { ...t, ...patch } : t
          ),
        };
      });
      persistTrips(nextTrips);
    },
    [persistTrips]
  );

  return (
    <TripsContext.Provider
      value={{
        trips,
        activeTrip,
        createTrip,
        updateTrip,
        selectTrip,
        deleteTrip,
        updateTraveler,
      }}
    >
      <Suspense fallback={null}>
        <UrlTripSync onTripIdChange={setUrlTripId} />
      </Suspense>
      {children}
    </TripsContext.Provider>
  );
}

export function useTrips(): TripsContextValue {
  const ctx = useContext(TripsContext);
  if (!ctx) {
    throw new Error("useTrips must be used within a TripsProvider");
  }
  return ctx;
}

export function withTripQuery(href: string, tripId: string): string {
  if (href === "/" || href === "/plan" || href === "/trips") {
    return href;
  }
  return `${href}?trip=${encodeURIComponent(tripId)}`;
}
