import type {
  BudgetCategory,
  DestinationHighlight,
  FamilyHighlight,
  GalleryPreviewItem,
  ItineraryPreviewDay,
  TripMetadata,
} from "@/types/trip";

/**
 * Centralized mock data for Cox's Bazar 2027.
 * Structured so future Supabase queries (Phase 5) can replace these static exports cleanly.
 */
export const TRIP_METADATA: TripMetadata = {
  name: {
    bn: "কক্সবাজার ২০২৭",
    en: "Cox's Bazar 2027",
  },
  tagline: {
    bn: "সাতটি প্রাণ। একটি গন্তব্য।",
    en: "Seven Souls. One Destination.",
  },
  destination: {
    bn: "কক্সবাজার, বাংলাদেশ",
    en: "Cox's Bazar, Bangladesh",
  },
  departureCity: {
    bn: "ঢাকা, বাংলাদেশ",
    en: "Dhaka, Bangladesh",
  },
  departureIsoDate: "2027-01-27T00:00:00+06:00",
  displayDate: {
    bn: "২৭ জানুয়ারি ২০২৭",
    en: "27 January 2027",
  },
  memberCount: 7,
  targetPerPersonBdt: 10000,
  totalTargetBudgetBdt: 70000,
  plannedDurationDays: 4,
};

export const FEATURED_DESTINATIONS: DestinationHighlight[] = [
  {
    id: "inani",
    slug: "inani-beach",
    name: {
      bn: "ইনানী সমুদ্রসৈকত",
      en: "Inani Coral Beach",
    },
    region: {
      bn: "উখিয়া উপকূল",
      en: "Ukhia Coastline",
    },
    category: "beach",
    summary: {
      bn: "স্বচ্ছ নীল জলের পাশে ছড়ানো কালো প্রবাল পাথর আর শান্ত সকাল—পরিবারের সবাই মিলে হাঁটার জন্য অনন্য।",
      en: "Volcanic coral boulders meeting calm turquoise water—an unhurried coastal stretch ideal for a morning family walk.",
    },
    bestTime: {
      bn: "সকালের ভাটা ও সূর্যাস্ত",
      en: "Morning low tide & sunset",
    },
    distanceNote: {
      bn: "শহর থেকে প্রায় ২৮ কিমি দক্ষিণে",
      en: "~28 km south of town",
    },
    highlights: [
      { bn: "প্রবাল পাথরের সারি ও স্বচ্ছ জল", en: "Natural coral rock formations" },
      { bn: "মূল শহরের তুলনায় শান্ত পরিবেশ", en: "Quieter shoreline than central beach" },
      { bn: "পরিবারের গ্রুপ ছবির সেরা স্থান", en: "Ideal morning family photo spot" },
    ],
    image: "/images/dest-inani.jpg",
    imageAlt: {
      bn: "ইনানী সমুদ্রসৈকতের প্রবাল পাথর ও স্বচ্ছ নীল জল",
      en: "Coral boulders and clear turquoise water at Inani Beach",
    },
    status: "tentative",
  },
  {
    id: "marine-drive",
    slug: "marine-drive",
    name: {
      bn: "মেরিন ড্রাইভ রোড",
      en: "Marine Drive",
    },
    region: {
      bn: "উপকূলীয় সড়ক",
      en: "Coastal Highway",
    },
    category: "scenic",
    summary: {
      bn: "একপাশে সবুজ পাহাড় আর অন্যপাশে বঙ্গোপসাগরের ঢেউ—সাতজনের রিজার্ভ গাড়িতে ভ্রমণের মূল আকর্ষণ।",
      en: "Lush green hills on one side and the open Bay of Bengal on the other—the signature coastal drive for all seven of us.",
    },
    bestTime: {
      bn: "বিকেলের সোনালি আলো",
      en: "Late afternoon golden hour",
    },
    distanceNote: {
      bn: "কলাতলী থেকে টেকনাফগামী রুট",
      en: "Kolatoli toward Teknaf route",
    },
    highlights: [
      { bn: "পাহাড় ও সমুদ্রের সমান্তরাল দৃশ্য", en: "Parallel hill and ocean views" },
      { bn: "পথে রাস্তার ধারে তাজা ডাব ও চা বিরতি", en: "Scenic coconut water & tea stops" },
      { bn: "বয়স্ক ও ছোটদের জন্য আরামদায়ক ভ্রমণ", en: "Effortless sightseeing from reserved vehicle" },
    ],
    image: "/images/dest-marine-drive.jpg",
    imageAlt: {
      bn: "পাহাড় ও সমুদ্রের মাঝখান দিয়ে বয়ে যাওয়া কক্সবাজার মেরিন ড্রাইভ",
      en: "Cox's Bazar Marine Drive curving between green hills and the ocean",
    },
    status: "tentative",
  },
  {
    id: "himchari",
    slug: "himchari",
    name: {
      bn: "হিমছড়ি পাহাড় ও ভিউপয়েন্ট",
      en: "Himchari Cliffs & Viewpoint",
    },
    region: {
      bn: "হিমছড়ি জাতীয় উদ্যান",
      en: "Himchari National Park",
    },
    category: "hills",
    summary: {
      bn: "সবুজ পাহাড়ের চূড়া থেকে বিস্তৃত সমুদ্রতট দেখা আর বিকেলের শীতল বাতাসে পারিবারিক ছবি তোলার দারুণ স্থান।",
      en: "Panoramic clifftop views over the endless shoreline, cool coastal breeze, and effortless family photo spots.",
    },
    bestTime: {
      bn: "বিকেল ৩টা – ৫টা",
      en: "3:00 PM – 5:00 PM",
    },
    distanceNote: {
      bn: "শহর থেকে প্রায় ১২ কিমি দক্ষিণে",
      en: "~12 km south of town",
    },
    highlights: [
      { bn: "পাহাড়ের ওপর থেকে দিগন্তবিস্তৃত সমুদ্র", en: "Elevated Bay of Bengal panorama" },
      { bn: "শীতের মৌসুমে আরামদায়ক আবহাওয়া", en: "Cool winter hillside breeze" },
      { bn: "মেরিন ড্রাইভ পথেই সহজ বিরতি", en: "Easy stop along Marine Drive" },
    ],
    image: "/images/dest-himchari.jpg",
    imageAlt: {
      bn: "হিমছড়ি পাহাড় থেকে বঙ্গোপসাগরের বিস্তৃত দৃশ্য",
      en: "View of the Bay of Bengal from Himchari green cliffs",
    },
    status: "tentative",
  },
  {
    id: "laboni-sugandha",
    slug: "laboni-sugandha",
    name: {
      bn: "লাবণী ও সুগন্ধা সৈকত",
      en: "Laboni & Sugandha Shore",
    },
    region: {
      bn: "কক্সবাজার মূল শহর",
      en: "Cox's Bazar Central",
    },
    category: "beach",
    summary: {
      bn: "প্রথম সন্ধ্যার সূর্যাস্ত, সাম্পান নৌকার সারি, আর হোটেল থেকে হাঁটা দূরত্বে সহজ-সুন্দর পারিবারিক সময়।",
      en: "First-evening sunset, traditional wooden sampan boats along the shore, and relaxed family time close to stay.",
    },
    bestTime: {
      bn: "সূর্যোদয় ও সূর্যাস্ত",
      en: "Sunrise & twilight",
    },
    distanceNote: {
      bn: "প্রস্তাবিত হোটেল জোনের সন্নিকটে",
      en: "Near proposed hotel zone",
    },
    highlights: [
      { bn: "হোটেল থেকে হাঁটা দূরত্ব", en: "Walkable from proposed hotel zone" },
      { bn: "সৈকত-তীরে সাম্পান নৌকার দৃশ্য", en: "Traditional wooden sampan boats" },
      { bn: "কাছাকাছি খাবার ও চায়ের দোকান", en: "Nearby seafood and tea spots" },
    ],
    image: "/images/dest-laboni-beach.jpg",
    imageAlt: {
      bn: "গোধূলি আলোয় লাবণী সৈকতে ঐতিহ্যবাহী সাম্পান নৌকা",
      en: "Traditional wooden sampan boats at Laboni Beach during dusk",
    },
    status: "tentative",
  },
  {
    id: "kolatoli-sunset",
    slug: "kolatoli-twilight",
    name: {
      bn: "কলাতলী ও প্যাঁচার দ্বীপ উপকূল",
      en: "Kolatoli & Pechar Dwip Coast",
    },
    region: {
      bn: "দক্ষিণ উপকূলীয় অঞ্চল",
      en: "Southern Coastal Stretch",
    },
    category: "scenic",
    summary: {
      bn: "দিন ২-এর শেষে নিরিবিলি সূর্যাস্ত উপভোগ এবং সমুদ্রের পাড়ে পরিবারের সবার একসাথে সন্ধ্যার আড্ডার সম্ভাব্য স্থান।",
      en: "Quiet sunset stretch planned for Day 2 evening to unwind together away from busy crowds.",
    },
    bestTime: {
      bn: "বিকেল ৫টা – সন্ধ্যা ৬টা",
      en: "5:00 PM – 6:15 PM",
    },
    distanceNote: {
      bn: "হিমছড়ি ও ইনানীর মধ্যবর্তী পথ",
      en: "Between Himchari & Inani",
    },
    highlights: [
      { bn: "শান্ত ও প্রশস্ত বালুচর", en: "Wide, peaceful sandy shoreline" },
      { bn: "সন্ধ্যার লালচে-সোনালি আকাশ", en: "Warm golden-hour horizon" },
      { bn: "পারিবারিক আড্ডা ও চা বিরতি", en: "Calm space for evening family chat" },
    ],
    image: "/images/gallery-family-evening.jpg",
    imageAlt: {
      bn: "সন্ধ্যায় শান্ত সমুদ্রতটে সাতটি চেয়ার ও লণ্ঠনের আলো",
      en: "Quiet coastal twilight with seven beach chairs by the shore",
    },
    status: "tentative",
  },
  {
    id: "burmese-market",
    slug: "local-market-heritage",
    name: {
      bn: "বার্মিজ মার্কেট ও স্থানীয় শুঁটকি বাজার",
      en: "Burmese Market & Local Crafts",
    },
    region: {
      bn: "টেকপাড়া / মূল শহর",
      en: "Main Town Area",
    },
    category: "heritage",
    summary: {
      bn: "ফেরার দিন সকালে পরিবারের সদস্য ও আত্মীয়দের জন্য স্থানীয় আচার, বাদাম, হাতের কাজ ও স্মারক কেনাকাটার সংক্ষিপ্ত বিরতি।",
      en: "Optional final-morning stop for coastal spices, dried seafood, local crafts, and family souvenirs before heading back.",
    },
    bestTime: {
      bn: "সকাল ১০টা – দুপুর ১২টা",
      en: "10:00 AM – 12:00 PM",
    },
    distanceNote: {
      bn: "মূল শহরের কেন্দ্রস্থল",
      en: "Central town district",
    },
    highlights: [
      { bn: "স্থানীয় আচার ও স্মারক সামগ্রী", en: "Local pickles, nuts & coastal crafts" },
      { bn: "সহজ ইজিবাইক যোগাযোগ", en: "Quick local transfer from hotels" },
      { bn: "ফেরার আগে হালকা কেনাকাটা", en: "Short stop before return departure" },
    ],
    image: "/images/hero-coxs-bazar.jpg",
    imageAlt: {
      bn: "কক্সবাজার উপকূলের সূর্যাস্ত দৃশ্য",
      en: "Cox's Bazar coastal horizon",
    },
    status: "tentative",
  },
];

export const ITINERARY_PREVIEW: ItineraryPreviewDay[] = [
  {
    dayNumber: 0,
    dayLabel: { bn: "রাত্রিযাত্রা", en: "Night Departure" },
    dateLabel: { bn: "২৭ জানুয়ারি ২০২৭", en: "27 Jan 2027" },
    title: {
      bn: "ঢাকা থেকে কক্সবাজার অভিমুখে যাত্রা",
      en: "Departure from Dhaka to Cox's Bazar",
    },
    summary: {
      bn: "কমলাপুর/বিমানবন্দর স্টেশন থেকে রাতের ট্রেন অথবা এসি কোচে একসঙ্গে যাত্রা শুরু। টিকিট ও সময়সূচি পরবর্তীতে চূড়ান্ত হবে।",
      en: "Evening departure together from Dhaka via intercity train or coach. Train schedule and seat allocation to be confirmed later.",
    },
    keyStops: [
      { bn: "ঢাকা স্টেশন মিলনস্থল", en: "Dhaka station meetup" },
      { bn: "রাতের যাত্রা ও বিশ্রাম", en: "Overnight scenic transit" },
    ],
    slots: [
      {
        id: "d0-s1",
        timeRange: { bn: "রাত ০৯:১৫ – ১০:০০ (সম্ভাব্য)", en: "9:15 PM – 10:00 PM (Tentative)" },
        title: { bn: "স্টেশনে ৭ জনের একত্রিত হওয়া", en: "All 7 Members Meet at Dhaka Station" },
        location: { bn: "কমলাপুর / বিমানবন্দর স্টেশন (নমুনা)", en: "Kamalapur / Airport Station (Sample)" },
        type: "transit",
        notes: {
          bn: "লাগেজ সংখ্যা যাচাই, সবার টিকিট ও এনআইডি নিশ্চিত করে প্ল্যাটফর্মে প্রবেশ।",
          en: "Verify luggage count, digital tickets, and IDs before boarding together.",
        },
        status: "tentative",
      },
      {
        id: "d0-s2",
        timeRange: { bn: "রাত ১০:৩০ – ভোর (সম্ভাব্য)", en: "10:30 PM – Dawn (Tentative)" },
        title: { bn: "রাতের ট্রেন বা এসি কোচে যাত্রা ও বিশ্রাম", en: "Overnight Rail / Coach Journey" },
        location: { bn: "ঢাকা → কক্সবাজার রুট", en: "Dhaka → Cox's Bazar Corridor" },
        type: "rest",
        notes: {
          bn: "হালকা রাতের খাবার, পানি এবং ভোরের আগে পর্যাপ্ত ঘুম।",
          en: "Light evening snacks, hydration, and overnight rest ahead of arrival.",
        },
        status: "tentative",
      },
    ],
    status: "tentative",
  },
  {
    dayNumber: 1,
    dayLabel: { bn: "দিন ০১", en: "Day 01" },
    dateLabel: { bn: "২৮ জানুয়ারি ২০২৭", en: "28 Jan 2027" },
    title: {
      bn: "আগমন, বিশ্রাম ও প্রথম সূর্যাস্ত",
      en: "Arrival, Check-in & First Sunset",
    },
    summary: {
      bn: "সকালে পৌঁছে হোটেলে চেক-ইন, দুপুরের খাবার ও পর্যাপ্ত বিশ্রাম। বিকেলে সুগন্ধা ও লাবণী সৈকতে সবার প্রথম সূর্যাস্ত দর্শন।",
      en: "Morning arrival, hotel check-in, unhurried lunch and rest. Afternoon stroll to Sugandha & Laboni Beach for our first sunset together.",
    },
    keyStops: [
      { bn: "চেক-ইন ও বিশ্রাম", en: "Check-in & rest" },
      { bn: "লাবণী সৈকতে সূর্যাস্ত", en: "Laboni Beach sunset" },
      { bn: "সামুদ্রিক খাবার ডিনার", en: "Family seafood dinner" },
    ],
    slots: [
      {
        id: "d1-s1",
        timeRange: { bn: "সকাল ০৭:৩০ – ০৯:৩০ (সম্ভাব্য)", en: "7:30 AM – 9:30 AM (Tentative)" },
        title: { bn: "কক্সবাজারে আগমন ও সকালের নাশতা", en: "Morning Arrival & Breakfast" },
        location: { bn: "কক্সবাজার স্টেশন / হোটেল জোন", en: "Cox's Bazar Station / Hotel Zone" },
        type: "meal",
        notes: {
          bn: "স্টেশন থেকে রিজার্ভ গাড়ি বা ২টি ইজিবাইকে হোটেলে পৌঁছে নাশতা।",
          en: "Transfer from station to hotel area and enjoy a relaxed coastal breakfast.",
        },
        status: "tentative",
      },
      {
        id: "d1-s2",
        timeRange: { bn: "দুপুর ১২:০০ – বিকাল ০৩:৩০", en: "12:00 PM – 3:30 PM" },
        title: { bn: "রুম চেক-ইন, দুপুরের খাবার ও দুপুরের বিশ্রাম", en: "Room Check-in, Lunch & Afternoon Rest" },
        location: { bn: "প্রস্তাবিত হোটেল জোন", en: "Proposed Hotel Zone" },
        type: "rest",
        notes: {
          bn: "রাতের যাত্রার ক্লান্তি দূর করতে বয়স্ক ও সবার জন্য বাধ্যতামূলক বিশ্রামের সময়।",
          en: "Dedicated rest block after overnight travel so everyone feels refreshed.",
        },
        status: "tentative",
      },
      {
        id: "d1-s3",
        timeRange: { bn: "বিকাল ০৪:১৫ – সন্ধ্যা ০৬:১৫", en: "4:15 PM – 6:15 PM" },
        title: { bn: "লাবণী ও সুগন্ধা সৈকতে প্রথম সূর্যাস্ত", en: "First Sunset at Laboni & Sugandha" },
        location: { bn: "লাবণী ও সুগন্ধা সমুদ্রসৈকত", en: "Laboni & Sugandha Beach" },
        type: "sightseeing",
        notes: {
          bn: "হাঁটা ও সাম্পান নৌকা দেখা, সূর্যাস্তের আলোয় পারিবারিক ছবি।",
          en: "Gentle beachfront walk, wooden sampan views, and golden-hour family photos.",
        },
        status: "tentative",
      },
      {
        id: "d1-s4",
        timeRange: { bn: "রাত ০৮:০০ – ০৯:৩০", en: "8:00 PM – 9:30 PM" },
        title: { bn: "সাতজনের পারিবারিক রাতের খাবার", en: "Seven-Member Seafood Dinner" },
        location: { bn: "কলাতলী / স্থানীয় রেস্তোরাঁ", en: "Kolatoli Family Restaurant" },
        type: "meal",
        notes: {
          bn: "সবার পছন্দ অনুযায়ী তাজা সামুদ্রিক মাছ ও সাধারণ খাবার।",
          en: "Shared dinner accommodating both seafood lovers and mild preferences.",
        },
        status: "tentative",
      },
    ],
    status: "tentative",
  },
  {
    dayNumber: 2,
    dayLabel: { bn: "দিন ০২", en: "Day 02" },
    dateLabel: { bn: "২৯ জানুয়ারি ২০২৭", en: "29 Jan 2027" },
    title: {
      bn: "মেরিন ড্রাইভ, হিমছড়ি ও ইনানী",
      en: "Marine Drive, Himchari & Inani",
    },
    summary: {
      bn: "একটি রিজার্ভড গাড়িতে সাতজন মিলে মেরিন ড্রাইভ ভ্রমণ। পথে হিমছড়ি ভিউপয়েন্ট ও ইনানীর প্রবাল পাথরে দীর্ঘ সময় কাটানো।",
      en: "Reserved family vehicle along Marine Drive with unhurried stops at Himchari cliffs and Inani's coral shoreline.",
    },
    keyStops: [
      { bn: "হিমছড়ি ভিউপয়েন্ট", en: "Himchari viewpoint" },
      { bn: "ইনানী প্রবাল সৈকত", en: "Inani coral boulders" },
      { bn: "প্যাঁচার দ্বীপ সূর্যাস্ত", en: "Coastal sunset stop" },
    ],
    slots: [
      {
        id: "d2-s1",
        timeRange: { bn: "সকাল ০৮:০০ – ০৯:০০", en: "8:00 AM – 9:00 AM" },
        title: { bn: "হোটেলে সকালের নাশতা ও প্রস্তুতি", en: "Breakfast & Daypack Prep" },
        location: { bn: "হোটেল ডাইনিং", en: "Hotel Dining Area" },
        type: "meal",
        notes: {
          bn: "পানি, সানস্ক্রিন, টুপি ও পাওয়ার ব্যাংক সাথে নেওয়া।",
          en: "Pack water bottles, sunscreen, sun hats, and power bank.",
        },
        status: "tentative",
      },
      {
        id: "d2-s2",
        timeRange: { bn: "সকাল ০৯:৩০ – দুপুর ১২:৩০", en: "9:30 AM – 12:30 PM" },
        title: { bn: "মেরিন ড্রাইভ ধরে ইনানী প্রবাল সৈকত", en: "Marine Drive to Inani Coral Beach" },
        location: { bn: "উখিয়া / ইনানী উপকূল", en: "Marine Drive → Inani Beach" },
        type: "sightseeing",
        notes: {
          bn: "সকালের ভাটায় প্রবাল পাথর দেখা ও সমুদ্রের ধারে শান্ত হাঁটা।",
          en: "Explore volcanic coral rocks during calm morning tide.",
        },
        status: "tentative",
      },
      {
        id: "d2-s3",
        timeRange: { bn: "দুপুর ০১:০০ – বিকাল ০৩:০০", en: "1:00 PM – 3:00 PM" },
        title: { bn: "উপকূলীয় দুপুরের খাবার ও ছায়াঘেরা বিশ্রাম", en: "Coastal Lunch & Shaded Break" },
        location: { bn: "ইনানী / রেজুখাল এলাকা", en: "Inani / Reju Khal Dining Stop" },
        type: "meal",
        notes: {
          bn: "দুপুরের কড়া রোদে আরাম করে খাওয়া ও বিশ্রাম।",
          en: "Unhurried midday meal away from peak sun.",
        },
        status: "tentative",
      },
      {
        id: "d2-s4",
        timeRange: { bn: "বিকাল ০৩:৩০ – সন্ধ্যা ০৬:০০", en: "3:30 PM – 6:00 PM" },
        title: { bn: "হিমছড়ি ভিউপয়েন্ট ও প্যাঁচার দ্বীপ সূর্যাস্ত", en: "Himchari Cliffs & Sunset Stop" },
        location: { bn: "হিমছড়ি জাতীয় উদ্যান ও উপকূল", en: "Himchari & Pechar Dwip" },
        type: "sightseeing",
        notes: {
          bn: "পাহাড় ও সমুদ্রের দৃশ্য উপভোগ করে সূর্যাস্তের পর হোটেলে ফেরা।",
          en: "Panoramic hilltop view followed by coastal sunset on the drive back.",
        },
        status: "tentative",
      },
    ],
    status: "tentative",
  },
  {
    dayNumber: 3,
    dayLabel: { bn: "দিন ০৩", en: "Day 03" },
    dateLabel: { bn: "৩০ জানুয়ারি ২০২৭", en: "30 Jan 2027" },
    title: {
      bn: "সকালের সমুদ্র, কেনাকাটা ও প্রত্যাবর্তন",
      en: "Morning Shore, Local Market & Return",
    },
    summary: {
      bn: "সকালে শান্ত সৈকতে চায়ের আড্ডা, বার্মিজ মার্কেটে পরিবারের জন্য স্মারক কেনাকাটা এবং বিকেল বা রাতে ঢাকার পথে যাত্রা।",
      en: "Quiet morning tea by the waves, souvenir shopping at the local market, and evening journey back toward Dhaka.",
    },
    keyStops: [
      { bn: "ভোরের সমুদ্রস্নান", en: "Early morning beach walk" },
      { bn: "স্মারক ও শুঁটকি বাজার", en: "Local souvenir market" },
      { bn: "ঢাকা প্রত্যাবর্তন", en: "Return trip to Dhaka" },
    ],
    slots: [
      {
        id: "d3-s1",
        timeRange: { bn: "সকাল ০৭:০০ – ০৯:৩০", en: "7:00 AM – 9:30 AM" },
        title: { bn: "সকালের সৈকত ও সমুদ্রতীরে চা", en: "Early Shoreline Walk & Tea" },
        location: { bn: "কলাতলী / সুগন্ধা সৈকত", en: "Kolatoli / Sugandha Shore" },
        type: "sightseeing",
        notes: {
          bn: "কক্সবাজারের শেষ সকাল একসাথে শান্তভাবে উপভোগ।",
          en: "Final unhurried morning together along the quiet shoreline.",
        },
        status: "tentative",
      },
      {
        id: "d3-s2",
        timeRange: { bn: "সকাল ১০:৩০ – দুপুর ০১:০০", en: "10:30 AM – 1:00 PM" },
        title: { bn: "হোটেল চেক-আউট ও বার্মিজ মার্কেট", en: "Check-out & Local Souvenir Market" },
        location: { bn: "প্রস্তাবিত হোটেল ও টেকপাড়া", en: "Hotel & Burmese Market" },
        type: "stay",
        notes: {
          bn: "ব্যাগ গুছিয়ে চেক-আউট এবং পরিবারের জন্য আচার ও স্মারক সংগ্রহ।",
          en: "Pack bags, check out smoothly, and pick up local souvenirs.",
        },
        status: "tentative",
      },
      {
        id: "d3-s3",
        timeRange: { bn: "বিকাল / সন্ধ্যা (সম্ভাব্য)", en: "Afternoon / Evening (Tentative)" },
        title: { bn: "ঢাকা অভিমুখে ফিরতি যাত্রা", en: "Return Journey to Dhaka" },
        location: { bn: "কক্সবাজার স্টেশন → ঢাকা", en: "Cox's Bazar → Dhaka" },
        type: "transit",
        notes: {
          bn: "চূড়ান্ত ট্রেন বা কোচের সময় অনুযায়ী স্টেশনে উপস্থিতি ও প্রত্যাবর্তন।",
          en: "Board return train or coach according to confirmed ticket timing.",
        },
        status: "tentative",
      },
    ],
    status: "tentative",
  },
];

export const BUDGET_CATEGORIES: BudgetCategory[] = [
  {
    id: "transport",
    label: { bn: "আন্তঃজেলা যাতায়াত", en: "Intercity Travel" },
    description: {
      bn: "ঢাকা–কক্সবাজার–ঢাকা ট্রেন/কোচ টিকিট (৭ জন)",
      en: "Dhaka–Cox's Bazar round-trip train/coach (7 seats)",
    },
    estimatedAmountBdt: 21000,
    sharePercent: 30,
    colorToken: "ocean",
  },
  {
    id: "accommodation",
    label: { bn: "আবাসন ও হোটেল", en: "Accommodation" },
    description: {
      bn: "২–৩ রাতের পারিবারিক রুম (সম্ভাব্য হিসাব)",
      en: "2–3 nights family rooms (estimated target)",
    },
    estimatedAmountBdt: 21000,
    sharePercent: 30,
    colorToken: "navy",
  },
  {
    id: "food",
    label: { bn: "খাবার ও আড্ডা", en: "Meals & Dining" },
    description: {
      bn: "সকাল-দুপুর-রাতের খাবার ও বিকেলের চা-নাস্তা",
      en: "Daily meals, fresh seafood & beachside tea",
    },
    estimatedAmountBdt: 15400,
    sharePercent: 22,
    colorToken: "sunset",
  },
  {
    id: "local-transport",
    label: { bn: "স্থানীয় পরিবহন", en: "Local Transport" },
    description: {
      bn: "মেরিন ড্রাইভ রিজার্ভ গাড়ি ও অটো/ইজিবাইক",
      en: "Marine Drive reserved vehicle & local transfers",
    },
    estimatedAmountBdt: 7000,
    sharePercent: 10,
    colorToken: "turquoise",
  },
  {
    id: "activities",
    label: { bn: "ভ্রমণ ও এন্ট্রি টিকিট", en: "Activities & Entry" },
    description: {
      bn: "হিমছড়ি, ফটোগ্রাফি ও সমুদ্রতটের খরচ",
      en: "Park entry fees & shared family activities",
    },
    estimatedAmountBdt: 2800,
    sharePercent: 4,
    colorToken: "sand",
  },
  {
    id: "misc",
    label: { bn: "জরুরি ও বিবিধ", en: "Buffer & Misc" },
    description: {
      bn: "ওষুধ, পানি ও অপ্রত্যাশিত জরুরি তহবিল",
      en: "Medical essentials, water & contingency buffer",
    },
    estimatedAmountBdt: 2800,
    sharePercent: 4,
    colorToken: "slate",
  },
];

export const GALLERY_PREVIEW: GalleryPreviewItem[] = [
  {
    id: "gal-sunset",
    title: { bn: "সোনালি গোধূলির দিগন্ত", en: "Golden Hour Horizon" },
    category: { bn: "সূর্যাস্ত", en: "Sunset" },
    categoryKey: "sunset",
    location: { bn: "কক্সবাজার মূল সৈকত", en: "Cox's Bazar Main Beach" },
    image: "/images/hero-coxs-bazar.jpg",
    imageAlt: {
      bn: "কক্সবাজার সৈকতে সূর্যাস্তের সোনালি আলো",
      en: "Golden hour sunset over Cox's Bazar beach",
    },
    aspect: "wide",
  },
  {
    id: "gal-inani",
    title: { bn: "প্রবাল পাথরের সকাল", en: "Coral Morning" },
    category: { bn: "প্রকৃতি", en: "Nature" },
    categoryKey: "nature",
    location: { bn: "ইনানী সৈকত", en: "Inani Beach" },
    image: "/images/dest-inani.jpg",
    imageAlt: {
      bn: "ইনানী সৈকতের প্রবাল পাথর",
      en: "Coral rocks along Inani shoreline",
    },
    aspect: "standard",
  },
  {
    id: "gal-family",
    title: { bn: "সাতজনের সমুদ্র সন্ধ্যা", en: "Seven Souls Evening" },
    category: { bn: "পরিবার", en: "Family" },
    categoryKey: "family",
    location: { bn: "শান্ত উপকূল", en: "Quiet Shoreline" },
    image: "/images/gallery-family-evening.jpg",
    imageAlt: {
      bn: "সন্ধ্যায় সমুদ্রতটে সাতটি চেয়ার ও লণ্ঠনের আলো",
      en: "Seven beach chairs lit by warm lanterns at dusk",
    },
    aspect: "standard",
  },
  {
    id: "gal-drive",
    title: { bn: "পাহাড় ও সাগরের পথ", en: "Hills Meet the Sea" },
    category: { bn: "যাত্রা", en: "Journey" },
    categoryKey: "journey",
    location: { bn: "মেরিন ড্রাইভ", en: "Marine Drive" },
    image: "/images/dest-marine-drive.jpg",
    imageAlt: {
      bn: "মেরিন ড্রাইভ উপকূলীয় সড়ক",
      en: "Scenic Marine Drive coastal road",
    },
    aspect: "standard",
  },
  {
    id: "gal-himchari",
    title: { bn: "হিমছড়ি পাহাড়ের চূড়া", en: "Himchari Cliff Vista" },
    category: { bn: "প্রকৃতি", en: "Nature" },
    categoryKey: "nature",
    location: { bn: "হিমছড়ি জাতীয় উদ্যান", en: "Himchari National Park" },
    image: "/images/dest-himchari.jpg",
    imageAlt: {
      bn: "হিমছড়ি পাহাড় থেকে বঙ্গোপসাগরের বিস্তৃত দৃশ্য",
      en: "View of the Bay of Bengal from Himchari green cliffs",
    },
    aspect: "standard",
  },
  {
    id: "gal-sampan",
    title: { bn: "গোধূলির সাম্পান", en: "Sampans at Dusk" },
    category: { bn: "ঐতিহ্য", en: "Heritage" },
    categoryKey: "heritage",
    location: { bn: "লাবণী সৈকত", en: "Laboni Beach" },
    image: "/images/dest-laboni-beach.jpg",
    imageAlt: {
      bn: "লাবণী সৈকতে কাঠের সাম্পান নৌকা",
      en: "Wooden sampan boats on Laboni shore",
    },
    aspect: "standard",
  },
];

export const FAMILY_HIGHLIGHTS: FamilyHighlight[] = [
  {
    id: "together",
    iconName: "heart",
    title: {
      bn: "সাতজনের একসঙ্গে পথচলা",
      en: "All Seven Under One Sky",
    },
    description: {
      bn: "ব্যস্ত জীবনের বাইরে এসে একই ছাদের নিচে তিন-চারটি দিন—সকালের চা থেকে রাতের গল্প, প্রতিটি মুহূর্ত সবার জন্য।",
      en: "Stepping away from daily routines for unhurried mornings, shared meals, and late-evening conversations by the tide.",
    },
    tag: { bn: "পারিবারিক বন্ধন", en: "Togetherness" },
  },
  {
    id: "rail-journey",
    iconName: "train",
    title: {
      bn: "ঢাকা থেকে উপকূলীয় যাত্রা",
      en: "Dhaka to the Coast",
    },
    description: {
      bn: "রাতের ট্রেন বা কোচে জানালা-পাশের গল্প, পথের নাশতা আর ভোরে সাগরের হাওয়ায় পৌঁছানোর অপেক্ষা।",
      en: "Overnight rail or coach camaraderie leaving Dhaka behind, waking up to coastal greenery and sea air.",
    },
    tag: { bn: "যাত্রা পরিকল্পনা", en: "Transit Plan" },
  },
  {
    id: "golden-coast",
    iconName: "sun",
    title: {
      bn: "সহজ ও স্বস্তিদায়ক গতি",
      en: "Designed for Comfort",
    },
    description: {
      bn: "তাড়াহুড়ো নয়—বয়স্ক ও ছোটদের সবার আরামের কথা মাথায় রেখে বিশ্রাম, খাবার ও ভ্রমণের ভারসাম্যপূর্ণ সূচি।",
      en: "Balanced around every family member's pace—plenty of rest breaks, shaded stops, and thoughtful scheduling.",
    },
    tag: { bn: "সবার উপযোগী", en: "All Ages" },
  },
  {
    id: "shared-hub",
    iconName: "compass",
    title: {
      bn: "এক প্ল্যাটফর্মে সব প্রস্তুতি",
      en: "One Shared Travel Hub",
    },
    description: {
      bn: "সম্ভাব্য সময়সূচি, বাজেট লক্ষ্য, প্যাকিং তালিকা ও ভবিষ্যতের সমন্বয়—সবার জন্য সহজ ও স্বচ্ছ পরিকল্পনা।",
      en: "Target budget, tentative itinerary, destination notes, and upcoming coordination tools crafted in one calm space.",
    },
    tag: { bn: "ডিজিটাল সঙ্গী", en: "Trip Hub" },
  },
];
