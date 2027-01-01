"use client";

import { useCallback, useSyncExternalStore } from "react";
import { STARTER_SAMPLE_TRIP } from "@/data/destinations";
import { generateTravelersForTrip } from "@/lib/tripGenerator";
import { calculateDurationDays } from "@/lib/utils";
import type {
  AccommodationTier,
  BudgetType,
  DestinationId,
  TransportMode,
  TravelInterest,
  Traveler,
  Trip,
} from "@/types/trip";

const TRIPS_STORAGE_KEY = "tripcraft-trips-v1";
const ACTIVE_TRIP_KEY = "tripcraft-active-trip-id-v1";
const TRIPS_EVENT = "tripcraft-trips-change";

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
  endDate: string;
  travelerCount: number;
  budgetType: BudgetType;
  budgetAmount: number;
  transportMode: TransportMode;
  transportSubOption: string;
  needsReturnBooking: boolean;
  accommodationTier: AccommodationTier;
  roomsNeeded: number;
  nearBeach: boolean;
  interests: TravelInterest[];
}

export function useTrips() {
  const trips = useSyncExternalStore(
    subscribeTrips,
    getTripsSnapshot,
    getTripsServerSnapshot
  );

  const activeTripId = useSyncExternalStore(
    subscribeTrips,
    getActiveIdSnapshot,
    getActiveIdServerSnapshot
  );

  const activeTrip =
    trips.find((t) => t.id === activeTripId) ?? trips[0] ?? STARTER_SAMPLE_TRIP;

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
      const id = `trip-${Date.now()}`;
      const durationDays = calculateDurationDays(input.startDate, input.endDate);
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
        endDate: input.endDate,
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
          tier: input.accommodationTier,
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
      // Replace starter sample automatically if only starter sample existed, or keep alongside
      const withoutSample = current.filter((t) => !t.isSample);
      const nextTrips = [newTrip, ...withoutSample];
      persistTrips(nextTrips, newTrip.id);
      return newTrip;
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

  return {
    trips,
    activeTrip,
    createTrip,
    selectTrip,
    deleteTrip,
    updateTraveler,
  };
}
