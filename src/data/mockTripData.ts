import type {
  BudgetCategory,
  DestinationHighlight,
  FamilyHighlight,
  GalleryPreviewItem,
  ItineraryPreviewDay,
  TripMetadata,
} from "@/types/trip";

/**
 * Centralized Phase 1 mock data for Cox's Bazar 2027.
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
  // 27 January 2027, 00:00 Bangladesh Standard Time (UTC+6)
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
    summary: {
      bn: "একপাশে সবুজ পাহাড় আর অন্যপাশে বঙ্গোপসাগরের ঢেউ—সাতজনের খোলা জিপ বা মাইক্রোবাসে ভ্রমণের মূল আকর্ষণ।",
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
    image: "/images/dest-laboni-beach.jpg",
    imageAlt: {
      bn: "গোধূলি আলোয় লাবণী সৈকতে ঐতিহ্যবাহী সাম্পান নৌকা",
      en: "Traditional wooden sampan boats at Laboni Beach during dusk",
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
    location: { bn: "মেরিন ড্রাইভ", en: "Marine Drive" },
    image: "/images/dest-marine-drive.jpg",
    imageAlt: {
      bn: "মেরিন ড্রাইভ উপকূলীয় সড়ক",
      en: "Scenic Marine Drive coastal road",
    },
    aspect: "standard",
  },
  {
    id: "gal-sampan",
    title: { bn: "গোধূলির সাম্পান", en: "Sampans at Dusk" },
    category: { bn: "ঐতিহ্য", en: "Heritage" },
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
