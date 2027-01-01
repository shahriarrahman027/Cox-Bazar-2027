import { getDestinationConfig } from "@/data/destinations";
import { addDaysIso, formatTripDate, toLocaleDigits } from "@/lib/utils";
import type {
  DestinationConfig,
  GeneratedBudgetCategory,
  GeneratedChecklistItem,
  GeneratedItineraryDay,
  GeneratedNotification,
  HotelCategory,
  LocalizedText,
  TicketAlertRule,
  TransportMode,
  Traveler,
  Trip,
} from "@/types/trip";

export const TRANSPORT_MODE_LABELS: Record<TransportMode, LocalizedText> = {
  train: { bn: "ট্রেন", en: "Train" },
  bus: { bn: "বাস", en: "Bus" },
  flight: { bn: "বিমান", en: "Plane" },
};

export const HOTEL_CATEGORY_LABELS: Record<HotelCategory, LocalizedText> = {
  budget: { bn: "বাজেট হোটেল / গেস্টহাউস", en: "Budget Hotel / Guesthouse" },
  standard: { bn: "স্ট্যান্ডার্ড ৩-স্টার হোটেল", en: "Standard 3-Star Hotel" },
  deluxe: { bn: "ডিলাক্স বুটিক হোটেল", en: "Deluxe Boutique Hotel" },
  luxury: { bn: "লাক্সারি বিচফ্রন্ট রিসোর্ট", en: "Luxury Beachfront Resort" },
};

export function generateTravelersForTrip(
  tripId: string,
  count: number,
  roomsNeeded: number
): Traveler[] {
  const safeCount = Math.max(1, Math.min(30, count));
  const safeRooms = Math.max(1, roomsNeeded);
  const demoZones: LocalizedText[] = [
    { bn: "হোটেল জোন (ডেমো)", en: "Hotel Zone (Demo)" },
    { bn: "লাবণী সৈকত (ডেমো)", en: "Laboni Shore (Demo)" },
    { bn: "সুগন্ধা পয়েন্ট (ডেমো)", en: "Sugandha Point (Demo)" },
    { bn: "কলাতলী রোড (ডেমো)", en: "Kolatoli Road (Demo)" },
  ];

  return Array.from({ length: safeCount }, (_, idx) => {
    const num = idx + 1;
    const roomIndex = (idx % safeRooms) + 1;
    const angle = (idx / safeCount) * Math.PI * 1.4;
    const mapX = Math.round(35 + Math.cos(angle) * 24 + (idx % 3) * 5);
    const mapY = Math.round(48 + Math.sin(angle) * 22);

    return {
      id: `${tripId}-t-${num}`,
      memberNumber: num,
      name: num === 1 ? "Traveler 1 (Organizer)" : `Traveler ${num}`,
      role: num === 1 ? "coordinator" : "member",
      note:
        num === 1
          ? { bn: "ট্রিপ সমন্বয় ও বুকিং", en: "Trip coordination & planning" }
          : { bn: "ভ্রমণসঙ্গী", en: "Trip member" },
      roomGroup: `Room ${roomIndex}`,
      sharingEnabled: num !== safeCount || safeCount === 1,
      zoneName: demoZones[idx % demoZones.length],
      lastUpdated: { bn: "ডেমো স্টেট", en: "Demo state" },
      mapX: Math.max(16, Math.min(82, mapX)),
      mapY: Math.max(18, Math.min(80, mapY)),
    };
  });
}

export function generateTripItinerary(
  trip: Trip,
  destination: DestinationConfig
): GeneratedItineraryDay[] {
  const daysCount = Math.max(1, Math.min(14, trip.durationDays));
  const modeLabel = TRANSPORT_MODE_LABELS[trip.transportPreference.mode];
  const hotelLabel = HOTEL_CATEGORY_LABELS[trip.accommodationPreference.category];
  const preferredPool = destination.recommendedStopsPool.filter((stop) =>
    trip.interests.includes(stop.interest)
  );
  const pool =
    preferredPool.length > 0 ? preferredPool : destination.recommendedStopsPool;

  const days: GeneratedItineraryDay[] = [];

  for (let i = 0; i < daysCount; i++) {
    const dateIso = addDaysIso(trip.startDate, i);
    const dayNum = i + 1;
    const dayLabel: LocalizedText = {
      bn: `দিন ${toLocaleDigits(String(dayNum).padStart(2, "0"), "bn")}`,
      en: `Day ${String(dayNum).padStart(2, "0")}`,
    };
    const dateLabel: LocalizedText = {
      bn: formatTripDate(dateIso, "bn"),
      en: formatTripDate(dateIso, "en"),
    };

    if (daysCount === 1) {
      const topStop = pool[0];
      days.push({
        dayNumber: 1,
        dayLabel,
        dateLabel,
        title: {
          bn: `${trip.departureCity} থেকে ${destination.name.bn} একদিনের সফর`,
          en: `1-Day ${destination.name.en} Trip from ${trip.departureCity}`,
        },
        summary: {
          bn: `${modeLabel.bn} (${trip.transportPreference.subOption}) যোগে ${toLocaleDigits(trip.travelerCount, "bn")} জনের একদিনের ভ্রমণ।`,
          en: `Single-day ${modeLabel.en} (${trip.transportPreference.subOption}) trip for ${trip.travelerCount} traveler(s).`,
        },
        status: "tentative",
        slots: [
          {
            id: "d1-transit",
            timeRange: { bn: "সকাল (সম্ভাব্য)", en: "Morning (Tentative)" },
            title: {
              bn: `${trip.departureCity} থেকে ${destination.name.bn} আগমন`,
              en: `Arrive from ${trip.departureCity} via ${modeLabel.en}`,
            },
            location: { bn: trip.departureCity, en: trip.departureCity },
            type: "transit",
            notes: {
              bn: `${toLocaleDigits(trip.travelerCount, "bn")} জন যাত্রীর যাতায়াত।`,
              en: `Transit for ${trip.travelerCount} traveler(s).`,
            },
            status: "tentative",
          },
          {
            id: "d1-explore",
            timeRange: { bn: "দুপুর – বিকাল", en: "Afternoon" },
            title: topStop.title,
            location: topStop.location,
            type: topStop.type,
            notes: topStop.notes,
            status: "tentative",
          },
          {
            id: "d1-return",
            timeRange: { bn: "সন্ধ্যা / রাত (সম্ভাব্য)", en: "Evening (Tentative)" },
            title: {
              bn: `${trip.departureCity} অভিমুখে প্রত্যাবর্তন`,
              en: `Return to ${trip.departureCity}`,
            },
            location: destination.name,
            type: "transit",
            notes: {
              bn: "সন্ধ্যার সূর্যাস্তের পর ফেরার প্রস্তুতি।",
              en: "Depart back after sunset.",
            },
            status: "tentative",
          },
        ],
      });
    } else if (i === 0) {
      const firstHighlight = pool[0];
      days.push({
        dayNumber: dayNum,
        dayLabel,
        dateLabel,
        title: {
          bn: `${trip.departureCity} থেকে ${destination.name.bn} যাত্রা ও আগমন`,
          en: `Departure from ${trip.departureCity} & Arrival in ${destination.name.en}`,
        },
        summary: {
          bn: `${modeLabel.bn} (${trip.transportPreference.subOption}) যোগে ${toLocaleDigits(trip.travelerCount, "bn")} জনের যাত্রা শুরু, চেক-ইন এবং প্রথম সন্ধ্যার উপকূল ভ্রমণ।`,
          en: `Travel via ${modeLabel.en} (${trip.transportPreference.subOption}) for ${trip.travelerCount} traveler(s), check-in, and first coastal evening.`,
        },
        status: "tentative",
        slots: [
          {
            id: `d${dayNum}-transit`,
            timeRange: { bn: "যাত্রা শুরু (সম্ভাব্য)", en: "Departure Window (Tentative)" },
            title: {
              bn: `${trip.departureCity} থেকে ${destination.name.bn} যাত্রা`,
              en: `Transit: ${trip.departureCity} → ${destination.name.en}`,
            },
            location: { bn: trip.departureCity, en: trip.departureCity },
            type: "transit",
            notes: {
              bn: `${toLocaleDigits(trip.travelerCount, "bn")} জন যাত্রীর জন্য ${modeLabel.bn} পরিকল্পনা।`,
              en: `${modeLabel.en} corridor planned for ${trip.travelerCount} traveler(s).`,
            },
            status: "tentative",
          },
          {
            id: `d${dayNum}-checkin`,
            timeRange: { bn: "দুপুর ১২:৩০ – বিকাল ০৩:৩০", en: "12:30 PM – 3:30 PM" },
            title: {
              bn: "হোটেল চেক-ইন ও বিশ্রাম",
              en: "Hotel Check-in & Rest",
            },
            location: destination.name,
            type: "stay",
            notes: {
              bn: `${toLocaleDigits(trip.accommodationPreference.roomsNeeded, "bn")}টি রুম (${hotelLabel.bn}) এ বিশ্রাম।`,
              en: `Settle into ${trip.accommodationPreference.roomsNeeded} room(s) (${hotelLabel.en}).`,
            },
            status: "tentative",
          },
          {
            id: `d${dayNum}-evening`,
            timeRange: { bn: "বিকাল ০৪:৩০ – সন্ধ্যা ০৬:৩০", en: "4:30 PM – 6:30 PM" },
            title: firstHighlight.title,
            location: firstHighlight.location,
            type: firstHighlight.type,
            notes: firstHighlight.notes,
            status: "tentative",
          },
        ],
      });
    } else if (i === daysCount - 1) {
      const morningStop = pool[pool.length - 1];
      days.push({
        dayNumber: dayNum,
        dayLabel,
        dateLabel,
        title: {
          bn: `সকালের অবসর, চেক-আউট ও ${trip.departureCity} প্রত্যাবর্তন`,
          en: `Morning Leisure, Check-out & Return to ${trip.departureCity}`,
        },
        summary: {
          bn: "শেষ সকাল উপভোগ করে চেক-আউট এবং ফিরতি যাত্রার প্রস্তুতি।",
          en: "Final unhurried morning, check-out, and coordinated return journey.",
        },
        status: "tentative",
        slots: [
          {
            id: `d${dayNum}-morning`,
            timeRange: { bn: "সকাল ০৭:৩০ – ১০:০০", en: "7:30 AM – 10:00 AM" },
            title: morningStop.title,
            location: morningStop.location,
            type: morningStop.type,
            notes: morningStop.notes,
            status: "tentative",
          },
          {
            id: `d${dayNum}-checkout`,
            timeRange: { bn: "সকাল ১১:০০ – দুপুর ০১:০০", en: "11:00 AM – 1:00 PM" },
            title: { bn: "চেক-আউট ও দুপুরের খাবার", en: "Check-out & Farewell Lunch" },
            location: destination.name,
            type: "meal",
            notes: {
              bn: "ব্যাগ গুছিয়ে একসাথে দুপুরের খাবার গ্রহণ।",
              en: "Pack luggage, complete check-out, and enjoy lunch together.",
            },
            status: "tentative",
          },
          {
            id: `d${dayNum}-return`,
            timeRange: { bn: "বিকাল / সন্ধ্যা (সম্ভাব্য)", en: "Afternoon / Evening (Tentative)" },
            title: {
              bn: `${trip.departureCity} অভিমুখে ফিরতি যাত্রা`,
              en: `Return Journey to ${trip.departureCity}`,
            },
            location: {
              bn: `${destination.name.bn} → ${trip.departureCity}`,
              en: `${destination.name.en} → ${trip.departureCity}`,
            },
            type: "transit",
            notes: {
              bn: trip.transportPreference.needsReturnBooking
                ? "রিটার্ন টিকিট সংযুক্ত পরিকল্পনা।"
                : "ফিরতি যাত্রা নমনীয় রাখা হয়েছে।",
              en: trip.transportPreference.needsReturnBooking
                ? "Coordinated return booking included."
                : "Flexible return transit arrangement.",
            },
            status: "tentative",
          },
        ],
      });
    } else {
      const stopA = pool[i % pool.length];
      const stopB = pool[(i + 1) % pool.length];
      days.push({
        dayNumber: dayNum,
        dayLabel,
        dateLabel,
        title: {
          bn: `${stopA.title.bn} ও উপকূল আবিষ্কার`,
          en: `${stopA.title.en} & Coastal Discovery`,
        },
        summary: {
          bn: "আপনার নির্বাচিত আগ্রহ অনুযায়ী সকাল ও বিকেলের কার্যক্রম এবং দুপুরে বিশ্রাম।",
          en: "Balanced morning and afternoon exploration matched to your selected travel interests.",
        },
        status: "tentative",
        slots: [
          {
            id: `d${dayNum}-am`,
            timeRange: { bn: "সকাল ০৮:৩০ – দুপুর ১২:৩০", en: "8:30 AM – 12:30 PM" },
            title: stopA.title,
            location: stopA.location,
            type: stopA.type,
            notes: stopA.notes,
            status: "tentative",
          },
          {
            id: `d${dayNum}-lunch`,
            timeRange: { bn: "দুপুর ০১:০০ – বিকাল ০৩:০০", en: "1:00 PM – 3:00 PM" },
            title: { bn: "দুপুরের খাবার ও মধ্যাহ্ন বিশ্রাম", en: "Lunch & Midday Break" },
            location: destination.name,
            type: "meal",
            notes: {
              bn: "দুপুরের রোদ এড়িয়ে আরামদায়ক খাবার ও বিরতি।",
              en: "Unhurried lunch and recharge during peak midday hours.",
            },
            status: "tentative",
          },
          {
            id: `d${dayNum}-pm`,
            timeRange: { bn: "বিকাল ০৩:৩০ – সন্ধ্যা ০৬:১৫", en: "3:30 PM – 6:15 PM" },
            title: stopB.title,
            location: stopB.location,
            type: stopB.type,
            notes: stopB.notes,
            status: "tentative",
          },
        ],
      });
    }
  }

  return days;
}

export function generateTripBudget(trip: Trip): GeneratedBudgetCategory[] {
  const weights: Record<string, number> = {
    transport: trip.transportPreference.mode === "flight" ? 42 : 28,
    accommodation:
      trip.accommodationPreference.category === "luxury"
        ? 36
        : trip.accommodationPreference.category === "deluxe"
          ? 32
          : 26,
    food: trip.interests.includes("food") ? 22 : 18,
    localTransport: 10,
    activities: 6,
    misc: 6,
  };

  const sumWeights = Object.values(weights).reduce((acc, v) => acc + v, 0);
  const normalize = (key: keyof typeof weights) =>
    Math.round((weights[key] / sumWeights) * 100);

  const pTransport = normalize("transport");
  const pAccom = normalize("accommodation");
  const pFood = normalize("food");
  const pLocal = normalize("localTransport");
  const pAct = normalize("activities");
  const pMisc = Math.max(2, 100 - (pTransport + pAccom + pFood + pLocal + pAct));

  const calc = (pct: number) => Math.round((trip.totalBudgetBdt * pct) / 100);

  return [
    {
      id: "transport",
      label: { bn: "আন্তঃজেলা যাতায়াত", en: "Intercity Travel" },
      description: {
        bn: `${TRANSPORT_MODE_LABELS[trip.transportPreference.mode].bn} (${toLocaleDigits(trip.travelerCount, "bn")} জন)`,
        en: `${TRANSPORT_MODE_LABELS[trip.transportPreference.mode].en} (${trip.travelerCount} traveler(s))`,
      },
      estimatedAmountBdt: calc(pTransport),
      sharePercent: pTransport,
      colorToken: "ocean",
    },
    {
      id: "accommodation",
      label: { bn: "আবাসন ও রুম", en: "Accommodation" },
      description: {
        bn: `${HOTEL_CATEGORY_LABELS[trip.accommodationPreference.category].bn} • ${toLocaleDigits(trip.accommodationPreference.roomsNeeded, "bn")}টি রুম`,
        en: `${HOTEL_CATEGORY_LABELS[trip.accommodationPreference.category].en} • ${trip.accommodationPreference.roomsNeeded} room(s)`,
      },
      estimatedAmountBdt: calc(pAccom),
      sharePercent: pAccom,
      colorToken: "navy",
    },
    {
      id: "food",
      label: { bn: "খাবার ও ডাইনিং", en: "Meals & Dining" },
      description: {
        bn: `${toLocaleDigits(trip.durationDays, "bn")} দিনের সকাল-দুপুর-রাতের খাবার`,
        en: `Daily meals & coastal dining across ${trip.durationDays} day(s)`,
      },
      estimatedAmountBdt: calc(pFood),
      sharePercent: pFood,
      colorToken: "sunset",
    },
    {
      id: "local-transport",
      label: { bn: "স্থানীয় পরিবহন", en: "Local Transport" },
      description: {
        bn: "রিজার্ভ গাড়ি, মেরিন ড্রাইভ ও স্থানীয় যাতায়াত",
        en: "Sightseeing vehicle & short local transfers",
      },
      estimatedAmountBdt: calc(pLocal),
      sharePercent: pLocal,
      colorToken: "turquoise",
    },
    {
      id: "activities",
      label: { bn: "ভ্রমণ ও এন্ট্রি টিকিট", en: "Activities & Entry" },
      description: {
        bn: "পার্ক এন্ট্রি, দর্শনীয় স্থান ও অন্যান্য কার্যক্রম",
        en: "Attraction entries & selected activities",
      },
      estimatedAmountBdt: calc(pAct),
      sharePercent: pAct,
      colorToken: "sand",
    },
    {
      id: "misc",
      label: { bn: "জরুরি ও বিবিধ", en: "Buffer & Misc" },
      description: {
        bn: "ওষুধ, পানি ও অপ্রত্যাশিত জরুরি তহবিল",
        en: "Medical essentials, water & contingency buffer",
      },
      estimatedAmountBdt: calc(pMisc),
      sharePercent: pMisc,
      colorToken: "slate",
    },
  ];
}

export function generateTripChecklist(trip: Trip): GeneratedChecklistItem[] {
  const modeLabel = TRANSPORT_MODE_LABELS[trip.transportPreference.mode];
  const hotelLabel = HOTEL_CATEGORY_LABELS[trip.accommodationPreference.category];
  const items: GeneratedChecklistItem[] = [
    {
      id: "doc-id",
      category: "documents",
      label: {
        bn: "সকল যাত্রীর জাতীয় পরিচয়পত্র (NID) / পাসপোর্ট কপি",
        en: "Valid Photo ID / NID for all travelers",
      },
      note: {
        bn: `${toLocaleDigits(trip.travelerCount, "bn")} জন যাত্রীর হোটেল চেক-ইন ও যাত্রার জন্য জরুরি`,
        en: `Required for ${trip.travelerCount} traveler(s) at hotel check-in and transit`,
      },
      defaultChecked: true,
    },
    {
      id: "doc-ticket",
      category: "documents",
      label: {
        bn: `${modeLabel.bn} টিকিট / বুকিং কপি`,
        en: `${modeLabel.en} booking & ticket confirmation`,
      },
      note: {
        bn: `${trip.departureCity} থেকে যাত্রার আগে অফলাইন কপি সেভ রাখুন`,
        en: `Keep offline copy ready before departing ${trip.departureCity}`,
      },
    },
    {
      id: "cloth-layers",
      category: "clothing",
      label: {
        bn: `${toLocaleDigits(trip.durationDays, "bn")} দিনের আরামদায়ক পোশাক ও হালকা জ্যাকেট`,
        en: `Breathable outfits for ${trip.durationDays} day(s) + light evening layer`,
      },
      note: {
        bn: "উপকূলীয় বাতাস ও রাতের যাত্রার জন্য আরামদায়ক পোশাক",
        en: "Comfortable daytime wear plus light protection for sea breeze",
      },
      defaultChecked: true,
    },
    {
      id: "cloth-shoes",
      category: "clothing",
      label: {
        bn: "সৈকতের স্যান্ডেল ও হাঁটার জুতা",
        en: "Beach sandals & comfortable walking shoes",
      },
      note: {
        bn: "বালুচর ও পাথুরে উপকূলে হাঁটার উপযোগী",
        en: "Useful for sandy shores and coastal trails",
      },
    },
    {
      id: "elec-power",
      category: "electronics",
      label: {
        bn: "পাওয়ার ব্যাংক ও চার্জিং ক্যাবল",
        en: "Power bank & charging cables",
      },
      note: {
        bn: "সারাদিন বাইরে ঘোরার সময় ফোন সচল রাখতে",
        en: "Keep phones charged during full-day excursions",
      },
      defaultChecked: true,
    },
    {
      id: "ess-sun",
      category: "essentials",
      label: {
        bn: "সানস্ক্রিন, সানগ্লাস ও ক্যাপ",
        en: "Sunscreen, sunglasses & sun hat",
      },
      note: {
        bn: "উপকূলীয় রোদ থেকে সুরক্ষার জন্য",
        en: "Essential coastal sun protection",
      },
    },
    {
      id: "ess-meds",
      category: "essentials",
      label: {
        bn: "ব্যক্তিগত ওষুধ ও প্রাথমিক চিকিৎসা কিট",
        en: "Personal medications & basic first-aid kit",
      },
      note: {
        bn: "মোশন সিকনেস ও জরুরি প্রাথমিক সামগ্রীসহ",
        en: "Include motion sickness relief and basic supplies",
      },
    },
    {
      id: "task-stay",
      category: "tasks",
      label: {
        bn: `${toLocaleDigits(trip.accommodationPreference.roomsNeeded, "bn")}টি রুম (${hotelLabel.bn}) নিশ্চিত করা`,
        en: `Confirm ${trip.accommodationPreference.roomsNeeded} room(s) (${hotelLabel.en})`,
      },
      note: {
        bn: `${formatTripDate(trip.startDate, "bn")} তারিখের আগেই বুকিং চূড়ান্ত করা`,
        en: `Finalize stay ahead of ${formatTripDate(trip.startDate, "en")}`,
      },
    },
  ];

  if (trip.interests.includes("hills")) {
    items.push({
      id: "gear-hills",
      category: "clothing",
      label: {
        bn: "পাহাড়ি সিঁড়ি ও ভিউপয়েন্টের জন্য গ্রিপওয়ালা জুতা",
        en: "Good-grip walking shoes for hill viewpoints",
      },
      note: {
        bn: "হিমছড়ি বা পাহাড়ি পথে নিরাপদ হাঁটার জন্য",
        en: "Recommended for cliff viewpoints and stairs",
      },
    });
  }

  return items;
}

export function generateTripNotifications(
  trip: Trip
): { notifications: GeneratedNotification[]; alertRules: TicketAlertRule[] } {
  const dest = getDestinationConfig(trip.destinationId);
  const modeLabel = TRANSPORT_MODE_LABELS[trip.transportPreference.mode];
  const hotelLabel = HOTEL_CATEGORY_LABELS[trip.accommodationPreference.category];

  const notifications: GeneratedNotification[] = [
    {
      id: `${trip.id}-n1`,
      category: "announcement",
      title: {
        bn: `${trip.title} ওয়ার্কস্পেস তৈরি হয়েছে`,
        en: `Workspace generated for ${trip.title}`,
      },
      body: {
        bn: `${formatTripDate(trip.startDate, "bn")} – ${formatTripDate(trip.endDate, "bn")} (${toLocaleDigits(trip.travelerCount, "bn")} জন যাত্রী) জন্য ${dest.name.bn} পরিকল্পনা সাজানো হয়েছে।`,
        en: `Personalized ${dest.name.en} workspace ready for ${trip.travelerCount} traveler(s) from ${formatTripDate(trip.startDate, "en")} to ${formatTripDate(trip.endDate, "en")}.`,
      },
      timestamp: { bn: "সিস্টেম সারসংক্ষেপ", en: "Workspace Summary" },
      defaultRead: false,
    },
    {
      id: `${trip.id}-n2`,
      category: "ticket",
      title: {
        bn: `${modeLabel.bn} টিকিট প্রস্তুতি ও মনিটরিং (নমুনা)`,
        en: `${modeLabel.en} Booking Readiness (Sample)`,
      },
      body: {
        bn: `${trip.departureCity} থেকে ${toLocaleDigits(trip.travelerCount, "bn")}টি আসন (${trip.transportPreference.subOption}) সংগ্রহের জন্য আগাম প্রস্তুতি সতর্কতা।`,
        en: `Prepared reminders for booking ${trip.travelerCount} ${trip.transportPreference.subOption} seat(s) from ${trip.departureCity}.`,
      },
      timestamp: { bn: "পরিবহন সতর্কতা", en: "Transit Alert" },
      defaultRead: false,
    },
    {
      id: `${trip.id}-n3`,
      category: "traveler",
      title: {
        bn: `${toLocaleDigits(trip.accommodationPreference.roomsNeeded, "bn")}টি রুমের আবাসন বাজেট সমন্বয়`,
        en: `Accommodation plan aligned for ${trip.accommodationPreference.roomsNeeded} room(s)`,
      },
      body: {
        bn: `${hotelLabel.bn} ধরনের থাকার ব্যবস্থার জন্য বাজেট বরাদ্দ করা হয়েছে।`,
        en: `Estimated room allocation configured for ${hotelLabel.en}.`,
      },
      timestamp: { bn: "আবাসন আপডেট", en: "Stay Update" },
      defaultRead: true,
    },
  ];

  const alertRules: TicketAlertRule[] = [
    {
      id: "rule-1d",
      timingLabel: { bn: "বুকিং শুরুর ১ দিন আগে", en: "1 Day Before Booking Opens" },
      description: {
        bn: `${toLocaleDigits(trip.travelerCount, "bn")} জন যাত্রীর এনআইডি, নাম ও পেমেন্ট প্রস্তুতির স্মরণবার্তা।`,
        en: `Verify IDs and passenger info for ${trip.travelerCount} traveler(s).`,
      },
      channelNote: { bn: "পরিকল্পিত অ্যালার্ট", en: "Planned Alert" },
    },
    {
      id: "rule-30m",
      timingLabel: { bn: "৩০ মিনিট আগে", en: "30 Minutes Before" },
      description: {
        bn: `${modeLabel.bn} বুকিং পোর্টালে লগইন ও রুট (${trip.departureCity} → ${dest.name.bn}) নির্বাচনের প্রস্তুতি।`,
        en: `Sign into portal and stage ${trip.departureCity} → ${dest.name.en}.`,
      },
      channelNote: { bn: "পরিকল্পিত অ্যালার্ট", en: "Planned Alert" },
    },
    {
      id: "rule-5m",
      timingLabel: { bn: "৫ মিনিট আগে", en: "5 Minutes Before" },
      description: {
        bn: "তারিখ ও আসন পছন্দ চূড়ান্ত করে অপেক্ষা করার সংকেত।",
        en: `Final standby ahead of ${formatTripDate(trip.startDate, "en")} seat release.`,
      },
      channelNote: { bn: "পরিকল্পিত অ্যালার্ট", en: "Planned Alert" },
    },
    {
      id: "rule-0m",
      timingLabel: { bn: "ঠিক বুকিং খোলার মুহূর্তে", en: "At Exact Opening Time" },
      description: {
        bn: `${toLocaleDigits(trip.travelerCount, "bn")}টি আসন একসাথে নিশ্চিত করার চূড়ান্ত নোটিফিকেশন।`,
        en: `Live prompt to secure ${trip.travelerCount} seat(s) together.`,
      },
      channelNote: { bn: "ভবিষ্যৎ ট্রিগার", en: "Planned Trigger" },
    },
  ];

  return { notifications, alertRules };
}
