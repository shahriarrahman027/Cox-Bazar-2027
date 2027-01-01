import type { DestinationConfig, DestinationId, Trip } from "@/types/trip";

export const COXS_BAZAR_CONFIG: DestinationConfig = {
  id: "coxs-bazar",
  name: {
    bn: "কক্সবাজার",
    en: "Cox's Bazar",
  },
  region: {
    bn: "চট্টগ্রাম বিভাগ, বাংলাদেশ",
    en: "Chattogram Division, Bangladesh",
  },
  tagline: {
    bn: "পৃথিবীর দীর্ঘতম প্রাকৃতিক সমুদ্রসৈকত ও মেরিন ড্রাইভ",
    en: "World's Longest Natural Sea Beach & Marine Drive",
  },
  description: {
    bn: "ইনানীর প্রবাল পাথর, হিমছড়ির সবুজ পাহাড়, মেরিন ড্রাইভের উপকূলীয় সড়ক এবং প্রশস্ত বালুচর—আপনার ভ্রমণের ধরন অনুযায়ী কক্সবাজার পরিকল্পনা করুন।",
    en: "Volcanic coral boulders at Inani, lush cliffs at Himchari, scenic Marine Drive, and expansive sandy shorelines tailored to your trip.",
  },
  heroImage: "/images/hero-coxs-bazar.jpg",
  heroAlt: {
    bn: "কক্সবাজার সমুদ্রসৈকতে সোনালি গোধূলির সূর্যাস্ত",
    en: "Golden hour sunset over Cox's Bazar sea beach",
  },
  supportedModes: ["train", "bus", "flight"],
  attractions: [
    {
      id: "inani",
      slug: "inani-beach",
      name: { bn: "ইনানী সমুদ্রসৈকত", en: "Inani Coral Beach" },
      region: { bn: "উখিয়া উপকূল", en: "Ukhia Coastline" },
      category: "beach",
      matchingInterests: ["beach", "scenic", "relaxation"],
      summary: {
        bn: "স্বচ্ছ নীল জলের পাশে ছড়ানো প্রবাল পাথর আর শান্ত সকাল—হাঁটা ও ছবি তোলার জন্য অনন্য।",
        en: "Volcanic coral boulders meeting calm turquoise water—a peaceful stretch ideal for morning walks and photography.",
      },
      bestTime: { bn: "সকালের ভাটা ও সূর্যাস্ত", en: "Morning low tide & sunset" },
      distanceNote: { bn: "শহর থেকে প্রায় ২৮ কিমি দক্ষিণে", en: "~28 km south of town" },
      highlights: [
        { bn: "প্রাকৃতিক প্রবাল পাথরের সারি", en: "Natural coral rock formations" },
        { bn: "মূল সৈকতের চেয়ে শান্ত পরিবেশ", en: "Calmer shoreline than central beach" },
        { bn: "ফটোগ্রাফির আদর্শ স্থান", en: "Scenic coastal photography spot" },
      ],
      image: "/images/dest-inani.jpg",
      imageAlt: {
        bn: "ইনানী সমুদ্রসৈকতের প্রবাল পাথর ও স্বচ্ছ জল",
        en: "Coral boulders and turquoise water at Inani Beach",
      },
    },
    {
      id: "marine-drive",
      slug: "marine-drive",
      name: { bn: "মেরিন ড্রাইভ রোড", en: "Marine Drive" },
      region: { bn: "উপকূলীয় সড়ক", en: "Coastal Highway" },
      category: "scenic",
      matchingInterests: ["scenic", "beach", "hills"],
      summary: {
        bn: "একপাশে সবুজ পাহাড় আর অন্যপাশে বঙ্গোপসাগরের ঢেউ—খোলা উপকূলীয় সড়ক ধরে স্মরণীয় যাত্রা।",
        en: "Green hills on one side and open Bay of Bengal waves on the other—the signature scenic coastal corridor.",
      },
      bestTime: { bn: "বিকেলের সোনালি আলো", en: "Late afternoon golden hour" },
      distanceNote: { bn: "কলাতলী থেকে টেকনাফগামী রুট", en: "Kolatoli toward Teknaf route" },
      highlights: [
        { bn: "পাহাড় ও সমুদ্রের সমান্তরাল দৃশ্য", en: "Parallel hill and ocean vistas" },
        { bn: "রাস্তার ধারে ডাব ও চা বিরতি", en: "Scenic coconut water & tea stops" },
        { bn: "আরামদায়ক ভ্রমণ পথ", en: "Accessible sightseeing corridor" },
      ],
      image: "/images/dest-marine-drive.jpg",
      imageAlt: {
        bn: "পাহাড় ও সমুদ্রের মাঝখানে কক্সবাজার মেরিন ড্রাইভ",
        en: "Cox's Bazar Marine Drive between green hills and ocean",
      },
    },
    {
      id: "himchari",
      slug: "himchari",
      name: { bn: "হিমছড়ি পাহাড় ও ভিউপয়েন্ট", en: "Himchari Cliffs & Viewpoint" },
      region: { bn: "হিমছড়ি জাতীয় উদ্যান", en: "Himchari National Park" },
      category: "hills",
      matchingInterests: ["hills", "scenic"],
      summary: {
        bn: "সবুজ পাহাড়ের চূড়া থেকে বিস্তৃত সমুদ্রতট দর্শন ও শীতল উপকূলীয় বাতাস উপভোগ।",
        en: "Panoramic clifftop views over the endless shoreline with cool coastal breezes.",
      },
      bestTime: { bn: "বিকেল ৩টা – ৫টা", en: "3:00 PM – 5:00 PM" },
      distanceNote: { bn: "শহর থেকে প্রায় ১২ কিমি দক্ষিণে", en: "~12 km south of town" },
      highlights: [
        { bn: "পাহাড়চূড়া থেকে বঙ্গোপসাগর দৃশ্য", en: "Elevated Bay of Bengal panorama" },
        { bn: "উপকূলীয় সবুজ পাহাড়ি পরিবেশ", en: "Lush hillside trails & viewpoints" },
        { bn: "মেরিন ড্রাইভের পথে সহজ বিরতি", en: "Convenient Marine Drive stop" },
      ],
      image: "/images/dest-himchari.jpg",
      imageAlt: {
        bn: "হিমছড়ি পাহাড় থেকে বঙ্গোপসাগরের দৃশ্য",
        en: "Bay of Bengal view from Himchari green cliffs",
      },
    },
    {
      id: "laboni-sugandha",
      slug: "laboni-sugandha",
      name: { bn: "লাবণী ও সুগন্ধা সৈকত", en: "Laboni & Sugandha Shore" },
      region: { bn: "কক্সবাজার মূল শহর", en: "Cox's Bazar Central" },
      category: "beach",
      matchingInterests: ["beach", "food", "relaxation"],
      summary: {
        bn: "প্রশস্ত বালুচর, ঐতিহ্যবাহী সাম্পান নৌকা এবং হোটেল জোন থেকে হাঁটা দূরত্বে সহজ-সুন্দর সূর্যাস্ত।",
        en: "Wide sandy shoreline, traditional wooden sampan boats, and easy twilight walks near the main hotel zone.",
      },
      bestTime: { bn: "সূর্যোদয় ও সূর্যাস্ত", en: "Sunrise & twilight" },
      distanceNote: { bn: "মূল হোটেল জোনের সন্নিকটে", en: "Adjacent to main hotel zone" },
      highlights: [
        { bn: "হোটেল এলাকা থেকে হাঁটা দূরত্ব", en: "Walkable from central stays" },
        { bn: "সৈকতে কাঠের সাম্পান নৌকা", en: "Traditional wooden sampan boats" },
        { bn: "কাছাকাছি সামুদ্রিক খাবার ও চা", en: "Nearby seafood & tea stalls" },
      ],
      image: "/images/dest-laboni-beach.jpg",
      imageAlt: {
        bn: "লাবণী সৈকতে ঐতিহ্যবাহী সাম্পান নৌকা",
        en: "Wooden sampan boats at Laboni Beach at dusk",
      },
    },
    {
      id: "kolatoli-twilight",
      slug: "kolatoli-twilight",
      name: { bn: "কলাতলী ও প্যাঁচার দ্বীপ উপকূল", en: "Kolatoli & Pechar Dwip Coast" },
      region: { bn: "দক্ষিণ উপকূলীয় অঞ্চল", en: "Southern Coastal Stretch" },
      category: "scenic",
      matchingInterests: ["relaxation", "beach", "food"],
      summary: {
        bn: "ভিড়ের বাইরে নিরিবিলি সূর্যাস্ত উপভোগ এবং সমুদ্রের ধারে সন্ধ্যার আড্ডার প্রশান্ত পরিবেশ।",
        en: "Quiet sunset stretch away from central crowds—perfect for unhurried evening conversations by the waves.",
      },
      bestTime: { bn: "বিকেল ৫টা – সন্ধ্যা ৬:১৫", en: "5:00 PM – 6:15 PM" },
      distanceNote: { bn: "হিমছড়ি ও ইনানীর মধ্যবর্তী", en: "Between Himchari & Inani" },
      highlights: [
        { bn: "প্রশস্ত ও নিরিবিলি বালুচর", en: "Wide, peaceful shoreline" },
        { bn: "গোধূলির সোনালি দিগন্ত", en: "Golden-hour ocean horizon" },
        { bn: "আড্ডা ও বিশ্রামের আদর্শ স্থান", en: "Calm evening hangout setting" },
      ],
      image: "/images/gallery-family-evening.jpg",
      imageAlt: {
        bn: "গোধূলি আলোয় শান্ত সমুদ্রসৈকত",
        en: "Quiet coastal beach chairs facing twilight waves",
      },
    },
    {
      id: "burmese-market",
      slug: "local-market-heritage",
      name: { bn: "বার্মিজ মার্কেট ও স্থানীয় বাজার", en: "Burmese Market & Local Crafts" },
      region: { bn: "মূল শহর / টেকপাড়া", en: "Main Town District" },
      category: "heritage",
      matchingInterests: ["heritage", "food"],
      summary: {
        bn: "স্থানীয় আচার, শুঁটকি, হাতে তৈরি সামগ্রী এবং ভ্রমণ স্মারক সংগ্রহের প্রাণবন্ত বাজার।",
        en: "Vibrant local market for coastal spices, dried seafood, handcrafted souvenirs, and regional treats.",
      },
      bestTime: { bn: "সকাল ১০টা – দুপুর ১২টা", en: "10:00 AM – 12:00 PM" },
      distanceNote: { bn: "মূল শহরের কেন্দ্রস্থল", en: "Central town district" },
      highlights: [
        { bn: "স্থানীয় আচার ও হস্তশিল্প", en: "Regional pickles & local crafts" },
        { bn: "সহজ স্থানীয় যাতায়াত", en: "Quick local transfer from hotels" },
        { bn: "ফেরার আগে স্মারক কেনাকাটা", en: "Great final-day shopping stop" },
      ],
      image: "/images/hero-coxs-bazar.jpg",
      imageAlt: {
        bn: "কক্সবাজার উপকূলের সূর্যাস্ত দৃশ্য",
        en: "Cox's Bazar coastal horizon",
      },
    },
  ],
  gallery: [
    {
      id: "gal-sunset",
      title: { bn: "সোনালি গোধূলির দিগন্ত", en: "Golden Hour Horizon" },
      category: { bn: "সূর্যাস্ত", en: "Sunset" },
      categoryKey: "sunset",
      location: { bn: "কক্সবাজার মূল সৈকত", en: "Cox's Bazar Main Beach" },
      image: "/images/hero-coxs-bazar.jpg",
      imageAlt: { bn: "কক্সবাজার সৈকতে সূর্যাস্ত", en: "Sunset over Cox's Bazar" },
    },
    {
      id: "gal-inani",
      title: { bn: "প্রবাল পাথরের সকাল", en: "Coral Morning" },
      category: { bn: "প্রকৃতি", en: "Nature" },
      categoryKey: "nature",
      location: { bn: "ইনানী সৈকত", en: "Inani Beach" },
      image: "/images/dest-inani.jpg",
      imageAlt: { bn: "ইনানী সৈকতের প্রবাল পাথর", en: "Coral rocks at Inani Beach" },
    },
    {
      id: "gal-coastal",
      title: { bn: "গোধূলির উপকূল আড্ডা", en: "Twilight Coastline Lounge" },
      category: { bn: "উপকূল", en: "Coastal" },
      categoryKey: "coastal",
      location: { bn: "নিরিবিলি উপকূল", en: "Quiet Shoreline" },
      image: "/images/gallery-family-evening.jpg",
      imageAlt: { bn: "সন্ধ্যায় সমুদ্রের পাড়ে চেয়ার ও লণ্ঠন", en: "Beach chairs at dusk" },
    },
    {
      id: "gal-drive",
      title: { bn: "পাহাড় ও সাগরের পথ", en: "Hills Meet the Sea" },
      category: { bn: "যাত্রা", en: "Journey" },
      categoryKey: "journey",
      location: { bn: "মেরিন ড্রাইভ", en: "Marine Drive" },
      image: "/images/dest-marine-drive.jpg",
      imageAlt: { bn: "মেরিন ড্রাইভ উপকূলীয় সড়ক", en: "Scenic Marine Drive road" },
    },
    {
      id: "gal-himchari",
      title: { bn: "হিমছড়ি পাহাড়ের চূড়া", en: "Himchari Cliff Vista" },
      category: { bn: "প্রকৃতি", en: "Nature" },
      categoryKey: "nature",
      location: { bn: "হিমছড়ি জাতীয় উদ্যান", en: "Himchari National Park" },
      image: "/images/dest-himchari.jpg",
      imageAlt: { bn: "হিমছড়ি থেকে সমুদ্র দৃশ্য", en: "Ocean view from Himchari" },
    },
    {
      id: "gal-sampan",
      title: { bn: "গোধূলির সাম্পান", en: "Sampans at Dusk" },
      category: { bn: "ঐতিহ্য", en: "Heritage" },
      categoryKey: "heritage",
      location: { bn: "লাবণী সৈকত", en: "Laboni Beach" },
      image: "/images/dest-laboni-beach.jpg",
      imageAlt: { bn: "লাবণী সৈকতে সাম্পান নৌকা", en: "Sampan boats at Laboni Beach" },
    },
  ],
  recommendedStopsPool: [
    {
      interest: "beach",
      title: { bn: "লাবণী ও সুগন্ধা সৈকতে সূর্যাস্ত ভ্রমণ", en: "Sunset Walk at Laboni & Sugandha" },
      location: { bn: "লাবণী ও সুগন্ধা সৈকত", en: "Laboni & Sugandha Beach" },
      notes: {
        bn: "বালুচরে হাঁটা, সাম্পান নৌকা দেখা এবং গোধূলির আলো উপভোগ।",
        en: "Unhurried shoreline stroll, wooden sampans, and golden-hour views.",
      },
      type: "sightseeing",
    },
    {
      interest: "scenic",
      title: { bn: "মেরিন ড্রাইভ হয়ে ইনানী প্রবাল সৈকত", en: "Marine Drive & Inani Coral Shore" },
      location: { bn: "মেরিন ড্রাইভ → ইনানী", en: "Marine Drive → Inani" },
      notes: {
        bn: "পাহাড় ও সমুদ্রের মধ্য দিয়ে যাত্রা এবং ইনানীর প্রবাল পাথরে সময় কাটানো।",
        en: "Coastal highway drive followed by exploring Inani's volcanic boulders.",
      },
      type: "sightseeing",
    },
    {
      interest: "hills",
      title: { bn: "হিমছড়ি পাহাড়ি ভিউপয়েন্ট ও উদ্যান", en: "Himchari National Park & Clifftops" },
      location: { bn: "হিমছড়ি", en: "Himchari" },
      notes: {
        bn: "সবুজ পাহাড়চূড়া থেকে বঙ্গোপসাগরের প্যানোরামিক দৃশ্য দেখা।",
        en: "Elevated coastal viewpoints overlooking the Bay of Bengal.",
      },
      type: "sightseeing",
    },
    {
      interest: "food",
      title: { bn: "স্থানীয় সামুদ্রিক খাবার ও কোস্টাল ডাইনিং", en: "Fresh Coastal Seafood Experience" },
      location: { bn: "কলাতলী / মেরিন ড্রাইভ ডাইনিং", en: "Kolatoli / Coastal Dining" },
      notes: {
        bn: "তাজা সামুদ্রিক মাছ ও স্থানীয় খাবারের স্বাদ উপভোগ।",
        en: "Shared meal featuring freshly grilled catch and coastal dishes.",
      },
      type: "meal",
    },
    {
      interest: "heritage",
      title: { bn: "বার্মিজ মার্কেট ও স্থানীয় স্মারক সংগ্রহ", en: "Burmese Market & Local Crafts" },
      location: { bn: "টেকপাড়া / মূল শহর", en: "Central Town Market" },
      notes: {
        bn: "আচার, হস্তশিল্প এবং ভ্রমণের স্মারক কেনাকাটা।",
        en: "Browse coastal handicrafts, pickles, and local souvenirs.",
      },
      type: "sightseeing",
    },
    {
      interest: "relaxation",
      title: { bn: "দুপুরের বিশ্রাম ও সমুদ্রতীরে নির্জন আড্ডা", en: "Midday Rest & Quiet Twilight Lounge" },
      location: { bn: "হোটেল জোন / প্যাঁচার দ্বীপ", en: "Stay Zone / Pechar Dwip" },
      notes: {
        bn: "কড়া রোদে বিশ্রাম এবং সন্ধ্যায় শান্ত সমুদ্রের পাশে চা ও গল্প।",
        en: "Shaded afternoon downtime followed by calm evening tea by the tide.",
      },
      type: "rest",
    },
  ],
};

export const DESTINATIONS_CATALOG: DestinationConfig[] = [COXS_BAZAR_CONFIG];

export function getDestinationConfig(id: DestinationId): DestinationConfig {
  return (
    DESTINATIONS_CATALOG.find((d) => d.id === id) ?? COXS_BAZAR_CONFIG
  );
}

/**
 * Default starter sample trip so routes render cleanly before a user submits Plan My Trip.
 */
export const STARTER_SAMPLE_TRIP: Trip = {
  id: "sample-coxs-bazar-trip",
  title: "Cox's Bazar Coastal Getaway (Sample)",
  destinationId: "coxs-bazar",
  departureCity: "Dhaka",
  startDate: "2027-02-12",
  endDate: "2027-02-14",
  durationDays: 3,
  travelerCount: 2,
  budgetType: "per_person",
  budgetAmount: 10000,
  totalBudgetBdt: 20000,
  perPersonBudgetBdt: 10000,
  transportPreference: {
    mode: "train",
    subOption: "Snigdha (AC Chair)",
    needsReturnBooking: true,
  },
  accommodationPreference: {
    category: "standard",
    roomsNeeded: 1,
    nearBeach: true,
  },
  interests: ["beach", "scenic", "food"],
  travelers: [
    {
      id: "sample-t1",
      memberNumber: 1,
      name: "Traveler 1 (Organizer)",
      role: "coordinator",
      note: { bn: "ট্রিপ সমন্বয়", en: "Trip organizer" },
      roomGroup: "Room 1",
      sharingEnabled: true,
      zoneName: { bn: "হোটেল জোন (ডেমো)", en: "Hotel Zone (Demo)" },
      lastUpdated: { bn: "এইমাত্র (ডেমো)", en: "Just now (Demo)" },
      mapX: 40,
      mapY: 48,
    },
    {
      id: "sample-t2",
      memberNumber: 2,
      name: "Traveler 2",
      role: "member",
      note: { bn: "ভ্রমণসঙ্গী", en: "Co-traveler" },
      roomGroup: "Room 1",
      sharingEnabled: true,
      zoneName: { bn: "লাবণী সৈকত (ডেমো)", en: "Laboni Shore (Demo)" },
      lastUpdated: { bn: "৩ মিনিট আগে (ডেমো)", en: "3 mins ago (Demo)" },
      mapX: 66,
      mapY: 32,
    },
  ],
  isSample: true,
  createdAt: "2027-01-01T00:00:00.000Z",
};
