import type {
  AdminAnnouncementDraft,
  ChecklistItem,
  FamilyMemberProfile,
  GpsMemberDemo,
  HotelSampleInfo,
  TicketAlertRule,
  TransportationSampleInfo,
  TripNotification,
} from "@/types/trip";

/**
 * Centralized Phase 2 frontend mock data for logistics, coordination, and interactive UI pages.
 * Clearly labeled as sample/demonstration data until Supabase is integrated in Phase 5.
 */

export const HOTEL_SAMPLE: HotelSampleInfo = {
  name: {
    bn: "স্যাম্পল কোস্টাল ফ্যামিলি রিসোর্ট (প্রস্তাবিত ধরন)",
    en: "Sample Coastal Family Resort (Proposed Tier)",
  },
  zone: {
    bn: "কলাতলী / মেরিন ড্রাইভ প্রবেশমুখ, কক্সবাজার",
    en: "Kolatoli / Marine Drive Entrance Zone, Cox's Bazar",
  },
  reservationStatus: {
    bn: "বুকিং এখনো চূড়ান্ত নয় (নমুনা তথ্য)",
    en: "Reservation Not Confirmed (Sample Data)",
  },
  checkInSample: {
    bn: "২৮ জানুয়ারি ২০২৭ • দুপুর ১২:০০ (সম্ভাব্য)",
    en: "28 January 2027 • 12:00 PM (Tentative)",
  },
  checkOutSample: {
    bn: "৩০ জানুয়ারি ২০২৭ • সকাল ১১:০০ (সম্ভাব্য)",
    en: "30 January 2027 • 11:00 AM (Tentative)",
  },
  roomPlanSummary: {
    bn: "৭ জন সদস্যের আরামের জন্য পাশাপাশি ২টি ফ্যামিলি স্যুইট অথবা ৩টি ডাবল/টুইন রুম নেওয়ার পরিকল্পনা রয়েছে।",
    en: "Proposed layout for 7 family members: either 2 interconnected family suites or 3 adjacent twin/double rooms.",
  },
  rooms: [
    {
      id: "room-1",
      roomType: {
        bn: "রুম ১: সিনিয়র ও পারিবারিক কক্ষ (নমুনা)",
        en: "Room 1: Senior Family Suite (Sample)",
      },
      occupants: 3,
      bedSetup: {
        bn: "১টি কিং বেড + ১টি সিঙ্গেল বেড",
        en: "1 King Bed + 1 Extra Single Bed",
      },
      notes: {
        bn: "লিফটের কাছে, শান্ত পরিবেশ ও সহজে প্রবেশযোগ্য।",
        en: "Near elevator, quiet corridor, easy ground/low-floor access.",
      },
    },
    {
      id: "room-2",
      roomType: {
        bn: "রুম ২: ডাবল শেয়ার্ড কক্ষ (নমুনা)",
        en: "Room 2: Shared Twin Room (Sample)",
      },
      occupants: 2,
      bedSetup: {
        bn: "২টি কুইন/টুইন বেড",
        en: "2 Twin / Queen Beds",
      },
      notes: {
        bn: "বারান্দাসহ খোলা বাতাসের কক্ষ।",
        en: "Balcony room with natural coastal breeze.",
      },
    },
    {
      id: "room-3",
      roomType: {
        bn: "রুম ৩: কোস্টাল শেয়ার্ড কক্ষ (নমুনা)",
        en: "Room 3: Coastal Shared Room (Sample)",
      },
      occupants: 2,
      bedSetup: {
        bn: "২টি টুইন বেড",
        en: "2 Twin Beds",
      },
      notes: {
        bn: "একই ফ্লোরে পাশাপাশি কক্ষ নিশ্চিত করার চেষ্টা।",
        en: "Targeted on the same floor adjacent to Room 1 & 2.",
      },
    },
  ],
  facilities: [
    { bn: "সকালের নাশতা অন্তর্ভুক্ত (প্রস্তাবিত)", en: "Complimentary breakfast (preferred)" },
    { bn: "২৪ ঘণ্টা লিফট ও জেনারেটর ব্যাকআপ", en: "24/7 elevator & power backup" },
    { bn: "সৈকত থেকে ৫–৮ মিনিট হাঁটা দূরত্ব", en: "5–8 min walk to shoreline" },
    { bn: "পরিবারবান্ধব নিরাপদ পরিবেশ ও সিসিটিভি", en: "Family-friendly & 24h security" },
    { bn: "ওয়াই-ফাই ও প্রাথমিক চিকিৎসা সহায়তা", en: "Wi-Fi & basic first-aid desk" },
    { bn: "গাড়ি পার্কিং ও লাগেজ রাখার সুবিধা", en: "Luggage storage & vehicle drop-off" },
  ],
  selectionNotes: [
    {
      bn: "হোটেল এখনো বুক করা হয়নি; চূড়ান্ত ভাড়া ও তারিখ নিশ্চিত হলেই প্রকৃত নাম যুক্ত হবে।",
      en: "No hotel has been booked yet; actual property details will replace this sample once confirmed.",
    },
    {
      bn: "বাজেটে ২–৩ রাতের আবাসনের জন্য মোট ৳২১,০০০ লক্ষ্য ধরা হয়েছে।",
      en: "Target accommodation allocation in the budget is ৳21,000 across 2–3 nights.",
    },
  ],
};

export const TRANSPORTATION_SAMPLE: TransportationSampleInfo = {
  primaryMode: {
    bn: "ঢাকা ↔ কক্সবাজার আন্তঃনগর ট্রেন (অগ্রাধিকার) / এসি কোচ",
    en: "Dhaka ↔ Cox's Bazar Intercity Train (Preferred) / AC Coach",
  },
  routeSummary: {
    bn: "কমলাপুর / ঢাকা বিমানবন্দর রেলওয়ে স্টেশন → কক্সবাজার আইকনিক স্টেশন",
    en: "Kamalapur / Airport Railway Station → Cox's Bazar Iconic Station",
  },
  ticketStatus: {
    bn: "টিকিট বিক্রি এখনো শুরু হয়নি • অ্যালার্ট নির্ধারিত",
    en: "Ticket Window Not Open Yet • Monitoring Planned",
  },
  outboundSample: {
    trainOrCoach: {
      bn: "প্রস্তাবিত রাতের আন্তঃনগর ট্রেন (নমুনা)",
      en: "Proposed Overnight Intercity Train (Sample)",
    },
    departureStation: {
      bn: "ঢাকা রেলওয়ে স্টেশন (কমলাপুর)",
      en: "Dhaka Railway Station (Kamalapur)",
    },
    departureWindow: {
      bn: "২৭ জানুয়ারি ২০২৭ • রাত ১০:৩০ (নমুনা সময়)",
      en: "27 January 2027 • ~10:30 PM (Sample Window)",
    },
    arrivalWindow: {
      bn: "২৮ জানুয়ারি ২০২৭ • সকাল ০৭:০০ (নমুনা সময়)",
      en: "28 January 2027 • ~07:00 AM (Sample Window)",
    },
    seatPlan: {
      bn: "একই কোচে পাশাপাশি ৭টি আসন (শোভন চেয়ার / স্নিগ্ধা — প্রাপ্যতা সাপেক্ষে)",
      en: "7 adjacent seats in the same coach (Shovon Chair / Snigdha subject to availability)",
    },
  },
  returnSample: {
    trainOrCoach: {
      bn: "প্রস্তাবিত ফেরার ট্রেন বা বিকেলের কোচ (নমুনা)",
      en: "Proposed Return Intercity Train / Coach (Sample)",
    },
    departureStation: {
      bn: "কক্সবাজার রেলওয়ে স্টেশন",
      en: "Cox's Bazar Railway Station",
    },
    departureWindow: {
      bn: "৩০ জানুয়ারি ২০২৭ • দুপুর/বিকেল (নমুনা সময়)",
      en: "30 January 2027 • Afternoon/Evening (Sample Window)",
    },
    arrivalWindow: {
      bn: "৩০–৩১ জানুয়ারি • রাতের মধ্যে ঢাকা (নমুনা)",
      en: "30–31 January • Night arrival in Dhaka (Sample)",
    },
    seatPlan: {
      bn: "৭ জন সদস্যের জন্য একসঙ্গে রিটার্ন আসন সংগ্রহের লক্ষ্য",
      en: "Coordinated 7-seat group return booking target",
    },
  },
  localTransports: [
    {
      id: "microbus",
      vehicle: { bn: "রিজার্ভড হাইয়েস / নোয়াহ মাইক্রোবাস", en: "Reserved Family Microbus" },
      purpose: {
        bn: "দিন ০২-এ মেরিন ড্রাইভ, হিমছড়ি ও ইনানী পুরো দিনের ভ্রমণ",
        en: "Full-day Day 02 Marine Drive, Himchari & Inani scenic loop",
      },
      capacityNote: {
        bn: "৭ জন ও ব্যাগের জন্য আরামদায়ক আসন",
        en: "Comfortable seating for all 7 plus daypacks",
      },
    },
    {
      id: "easybike",
      vehicle: { bn: "ইজিবাইক / সিএনজি (স্থানীয় যাতায়াত)", en: "E-Bike / CNG (Local Hops)" },
      purpose: {
        bn: "স্টেশন থেকে হোটেল এবং শহরের বাজার/সৈকত যাতায়াত",
        en: "Station-to-hotel transfers and short town market trips",
      },
      capacityNote: {
        bn: "২টি যানে ৩+৪ জন ভাগ হয়ে যাতায়াত",
        en: "Split cleanly across 2 vehicles (3 + 4 members)",
      },
    },
  ],
  instructions: [
    {
      bn: "টিকিট ওপেন হওয়ার ১০ দিন আগে থেকেই রেলওয়ে অ্যাপ/পোর্টালে ৭টি আসনের প্রস্তুতি নেওয়া হবে।",
      en: "Railway portal readiness for 7 seats will be prepared ahead of the 10-day booking window.",
    },
    {
      bn: "যাত্রার কমপক্ষে ৪৫ মিনিট আগে স্টেশনে উপস্থিত থাকার পরিকল্পনা।",
      en: "Plan to arrive at Dhaka station at least 45 minutes prior to departure.",
    },
    {
      bn: "সিনিয়র সদস্যদের সুবিধার জন্য নিচের বা জানালার দিকের সহজ আসন অগ্রাধিকার পাবে।",
      en: "Accessible aisle/window seats will be prioritized for senior family members.",
    },
  ],
};

export const CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: "doc-nid",
    category: "documents",
    label: { bn: "জাতীয় পরিচয়পত্র (NID) / জন্ম নিবন্ধন কপি", en: "National ID (NID) / Birth Certificate copy" },
    note: { bn: "হোটেল চেক-ইন ও ট্রেন ভ্রমণের জন্য বাধ্যতামূলক", en: "Required for hotel check-in and train verification" },
    defaultChecked: true,
  },
  {
    id: "doc-tickets",
    category: "documents",
    label: { bn: "ট্রেনের ই-টিকিট প্রিন্ট ও পিডিএফ", en: "Train e-ticket PDF & printed backup" },
    note: { bn: "টিকিট নিশ্চিত হলে ফোনে সেভ রাখুন", en: "Save offline copy once tickets are issued" },
  },
  {
    id: "doc-emergency",
    category: "documents",
    label: { bn: "জরুরি যোগাযোগ ও হোটেলের ঠিকানা কার্ড", en: "Emergency contacts & hotel address note" },
    note: { bn: "সবার কাছে লিখিত বা ফোনে থাকা ভালো", en: "Useful if mobile data is weak" },
  },
  {
    id: "cloth-light-jacket",
    category: "clothing",
    label: { bn: "জানুয়ারির শীতের জন্য হালকা জ্যাকেট/শাল", en: "Light jacket or shawl for January sea breeze" },
    note: { bn: "রাতে ট্রেনে ও ভোরের সৈকতে ঠান্ডা বাতাস থাকবে", en: "Overnight train & early beach mornings can feel chilly" },
    defaultChecked: true,
  },
  {
    id: "cloth-beach",
    category: "clothing",
    label: { bn: "আরামদায়ক সুতি পোশাক ও অতিরিক্ত সেট", en: "Breathable cotton outfits & spare sets" },
    note: { bn: "৩–৪ দিনের উপযোগী হালকা পোশাক", en: "Pack light outfits for 3–4 coastal days" },
  },
  {
    id: "cloth-footwear",
    category: "clothing",
    label: { bn: "সৈকতের স্যান্ডেল ও হাঁটার জুতা", en: "Beach sandals & comfortable walking shoes" },
    note: { bn: "ইনানীর পাথর ও হিমছড়ির সিঁড়ির জন্য গ্রিপওয়ালা জুতা", en: "Good grip helps at Inani boulders and Himchari stairs" },
  },
  {
    id: "elec-powerbank",
    category: "electronics",
    label: { bn: "পাওয়ার ব্যাংক ও চার্জিং ক্যাবল", en: "Power bank & charging cables" },
    note: { bn: "মেরিন ড্রাইভে সারাদিন ফোনের চার্জ ধরে রাখতে", en: "Essential during full-day Marine Drive outing" },
    defaultChecked: true,
  },
  {
    id: "elec-camera",
    category: "electronics",
    label: { bn: "ফোন/ক্যামেরা মেমোরি ও লেন্স ক্লিনার", en: "Phone/camera storage & microfiber cloth" },
    note: { bn: "সমুদ্রের লবণাক্ত বাতাস থেকে লেন্স পরিষ্কার রাখতে", en: "Handy against coastal sea spray" },
  },
  {
    id: "ess-sunscreen",
    category: "essentials",
    label: { bn: "সানস্ক্রিন, সানগ্লাস ও ক্যাপ/ছাতা", en: "Sunscreen, sunglasses & sun hat" },
    note: { bn: "দুপুরের রোদ থেকে সুরক্ষার জন্য", en: "Protection for midday coastal sun" },
  },
  {
    id: "ess-meds",
    category: "essentials",
    label: { bn: "ব্যক্তিগত ওষুধ ও প্রাথমিক চিকিৎসা কিট", en: "Personal prescriptions & basic first-aid kit" },
    note: { bn: "মোশন সিকনেস, ব্যথানাশক ও ওরস্যালাইনসহ", en: "Include motion-sickness tablets, band-aids, ORS" },
  },
  {
    id: "task-tickets",
    category: "tasks",
    label: { bn: "যাত্রার ১০ দিন আগে ট্রেন টিকিট বুকিং", en: "Book train tickets when 10-day window opens" },
    note: { bn: "পরিবারের সমন্বয়কের তত্ত্বাবধানে", en: "Coordinated by family trip organizer" },
  },
  {
    id: "task-hotel",
    category: "tasks",
    label: { bn: "৩টি রুম / ২টি ফ্যামিলি স্যুইট চূড়ান্ত করা", en: "Finalize 3 rooms or 2 family suites" },
    note: { bn: "সদস্যদের অনুমোদনের পর বুকিং", en: "Confirm after family alignment on budget" },
  },
];

export const FAMILY_MEMBERS_PLACEHOLDER: FamilyMemberProfile[] = [
  {
    id: "member-1",
    memberNumber: 1,
    displayName: { bn: "সদস্য ০১ (সিনিয়র অভিভাবক - বাবা)", en: "Member 01 (Senior Guardian - Father)" },
    role: { bn: "পারিবারিক প্রধান ও পরামর্শদাতা", en: "Family Elder & Trip Advisor" },
    ageGroup: { bn: "সিনিয়র (নমুনা প্রোফাইল)", en: "Senior (Placeholder Profile)" },
    roomGroup: { bn: "ফ্যামিলি স্যুইট এ (নমুনা)", en: "Family Suite A (Sample)" },
    responsibility: { bn: "ভ্রমণের গতি ও সবার স্বস্তি নিশ্চিত করা", en: "Pace comfort & daily guidance" },
    comfortNote: { bn: "সকালে হালকা নাশতা ও দুপুরে বিশ্রাম পছন্দ করেন", en: "Prefers unhurried mornings and afternoon rest" },
    initials: "০১",
    accentColor: "bg-[#0B3C5D] text-white",
  },
  {
    id: "member-2",
    memberNumber: 2,
    displayName: { bn: "সদস্য ০২ (সিনিয়র অভিভাবক - মা)", en: "Member 02 (Senior Guardian - Mother)" },
    role: { bn: "খাবার ও পারিবারিক তত্ত্বাবধান", en: "Dining & Comfort Coordinator" },
    ageGroup: { bn: "সিনিয়র (নমুনা প্রোফাইল)", en: "Senior (Placeholder Profile)" },
    roomGroup: { bn: "ফ্যামিলি স্যুইট এ (নমুনা)", en: "Family Suite A (Sample)" },
    responsibility: { bn: "ওষুধ, পারিবারিক খাবার ও সময়মতো প্রস্তুতি", en: "Medical kit & shared meal choices" },
    comfortNote: { bn: "সন্ধ্যায় সমুদ্রের পাড়ে চায়ের আড্ডা পছন্দ", en: "Enjoys twilight coastal walks & tea" },
    initials: "০২",
    accentColor: "bg-[#0D9488] text-white",
  },
  {
    id: "member-3",
    memberNumber: 3,
    displayName: { bn: "সদস্য ০৩ (ভ্রমণ সমন্বয়কারী)", en: "Member 03 (Trip Coordinator)" },
    role: { bn: "টিকিট, হোটেল ও প্ল্যাটফর্ম সমন্বয়ক", en: "Bookings, Route & Hub Lead" },
    ageGroup: { bn: "প্রাপ্তবয়স্ক (নমুনা প্রোফাইল)", en: "Adult (Placeholder Profile)" },
    roomGroup: { bn: "শেয়ার্ড রুম বি (নমুনা)", en: "Shared Room B (Sample)" },
    responsibility: { bn: "ট্রেন টিকিট, হোটেল যোগাযোগ ও বাজেট ট্র্যাকিং", en: "Ticket alerts, hotel coordination & budget" },
    comfortNote: { bn: "সবার সমন্বয় ও রুট ম্যাপ পরিচালনা", en: "Handles logistics and navigation" },
    initials: "০৩",
    accentColor: "bg-[#E06D3B] text-white",
  },
  {
    id: "member-4",
    memberNumber: 4,
    displayName: { bn: "সদস্য ০৪ (সহ-সমন্বয়ক ও অর্থ)", en: "Member 04 (Co-Organizer & Finance)" },
    role: { bn: "বাজেট ও স্থানীয় পরিবহন সমন্বয়", en: "Budget Split & Local Transport" },
    ageGroup: { bn: "প্রাপ্তবয়স্ক (নমুনা প্রোফাইল)", en: "Adult (Placeholder Profile)" },
    roomGroup: { bn: "শেয়ার্ড রুম বি (নমুনা)", en: "Shared Room B (Sample)" },
    responsibility: { bn: "মেরিন ড্রাইভ গাড়ি ঠিক করা ও দৈনিক হিসাব", en: "Marine Drive vehicle booking & ledger" },
    comfortNote: { bn: "খরচের স্বচ্ছ হিসাব রাখা", en: "Keeps shared trip expenses transparent" },
    initials: "০৪",
    accentColor: "bg-[#1E4E79] text-white",
  },
  {
    id: "member-5",
    memberNumber: 5,
    displayName: { bn: "সদস্য ০৫ (ফটোগ্রাফি ও স্মৃতি)", en: "Member 05 (Memories & Media)" },
    role: { bn: "পারিবারিক ছবি ও ভিডিও সংগ্রাহক", en: "Family Photography & Stories" },
    ageGroup: { bn: "তরুণ (নমুনা প্রোফাইল)", en: "Young Adult (Placeholder Profile)" },
    roomGroup: { bn: "শেয়ার্ড রুম সি (নমুনা)", en: "Shared Room C (Sample)" },
    responsibility: { bn: "সবার গ্রুপ ছবি তোলা ও গ্যালারি সাজানো", en: "Capturing moments & curating the gallery" },
    comfortNote: { bn: "ভোর ও সূর্যাস্তের ছবি তুলতে আগ্রহী", en: "Early riser for sunrise photography" },
    initials: "০৫",
    accentColor: "bg-[#0F766E] text-white",
  },
  {
    id: "member-6",
    memberNumber: 6,
    displayName: { bn: "সদস্য ০৬ (গন্তব্য ও প্যাকিং সহায়ক)", en: "Member 06 (Packing & Route Helper)" },
    role: { bn: "চেকলিস্ট ও ব্যাগ সমন্বয়", en: "Checklist & Gear Helper" },
    ageGroup: { bn: "তরুণ (নমুনা প্রোফাইল)", en: "Young Adult (Placeholder Profile)" },
    roomGroup: { bn: "শেয়ার্ড রুম সি (নমুনা)", en: "Shared Room C (Sample)" },
    responsibility: { bn: "লাগেজ সংখ্যা গোনা ও জরুরি সামগ্রী তদারকি", en: "Luggage count & shared supplies" },
    comfortNote: { bn: "ইনানীর প্রবাল পাথর ঘুরে দেখতে আগ্রহী", en: "Excited for Inani coral shore exploration" },
    initials: "০৬",
    accentColor: "bg-[#B85B2E] text-white",
  },
  {
    id: "member-7",
    memberNumber: 7,
    displayName: { bn: "সদস্য ০৭ (সর্বকনিষ্ঠ ভ্রমণসঙ্গী)", en: "Member 07 (Youngest Traveler)" },
    role: { bn: "উৎসাহ ও আনন্দ দূত", en: "Family Joy & Beach Explorer" },
    ageGroup: { bn: "কিশোর/তরুণ (নমুনা প্রোফাইল)", en: "Youth (Placeholder Profile)" },
    roomGroup: { bn: "ফ্যামিলি স্যুইট এ (নমুনা)", en: "Family Suite A (Sample)" },
    responsibility: { bn: "সবার জন্য স্ন্যাকস ও সৈকত খেলায় অংশ নেওয়া", en: "Snacks buddy & beach walks" },
    comfortNote: { bn: "সকালে বালুচরে হাঁটা ও সমুদ্র দেখা", en: "Loves shoreline games & sea breeze" },
    initials: "০৭",
    accentColor: "bg-[#334155] text-white",
  },
];

export const GPS_DEMO_MEMBERS: GpsMemberDemo[] = [
  {
    id: "gps-1",
    memberId: "member-1",
    displayName: { bn: "সদস্য ০১ (বাবা)", en: "Member 01 (Father)" },
    role: { bn: "নমুনা ডেমো অবস্থা", en: "Demo State" },
    sharingEnabled: true,
    zoneName: { bn: "সুগন্ধা সৈকত হাঁটার পথ (ডেমো)", en: "Sugandha Beach Walk (Demo)" },
    lastUpdated: { bn: "২ মিনিট আগে (নমুনা)", en: "2 mins ago (Sample)" },
    mapX: 62,
    mapY: 38,
  },
  {
    id: "gps-2",
    memberId: "member-2",
    displayName: { bn: "সদস্য ০২ (মা)", en: "Member 02 (Mother)" },
    role: { bn: "নমুনা ডেমো অবস্থা", en: "Demo State" },
    sharingEnabled: true,
    zoneName: { bn: "প্রস্তাবিত হোটেল লবি (ডেমো)", en: "Proposed Hotel Zone (Demo)" },
    lastUpdated: { bn: "৪ মিনিট আগে (নমুনা)", en: "4 mins ago (Sample)" },
    mapX: 34,
    mapY: 46,
  },
  {
    id: "gps-3",
    memberId: "member-3",
    displayName: { bn: "সদস্য ০৩ (সমন্বয়কারী)", en: "Member 03 (Coordinator)" },
    role: { bn: "আপনার ডেমো কন্ট্রোল", en: "Your Demo Control" },
    sharingEnabled: true,
    zoneName: { bn: "প্রস্তাবিত হোটেল লবি (ডেমো)", en: "Proposed Hotel Zone (Demo)" },
    lastUpdated: { bn: "এইমাত্র (নমুনা)", en: "Just now (Sample)" },
    mapX: 39,
    mapY: 51,
  },
  {
    id: "gps-4",
    memberId: "member-4",
    displayName: { bn: "সদস্য ০৪", en: "Member 04" },
    role: { bn: "নমুনা ডেমো অবস্থা", en: "Demo State" },
    sharingEnabled: true,
    zoneName: { bn: "কলাতলী পয়েন্ট (ডেমো)", en: "Kolatoli Point (Demo)" },
    lastUpdated: { bn: "৭ মিনিট আগে (নমুনা)", en: "7 mins ago (Sample)" },
    mapX: 48,
    mapY: 67,
  },
  {
    id: "gps-5",
    memberId: "member-5",
    displayName: { bn: "সদস্য ০৫", en: "Member 05" },
    role: { bn: "শেয়ারিং বন্ধ আছে", en: "Sharing Paused" },
    sharingEnabled: false,
    zoneName: { bn: "অবস্থান গোপন রাখা হয়েছে", en: "Location hidden by member" },
    lastUpdated: { bn: "শেয়ার করা হয়নি", en: "Not sharing" },
    mapX: 20,
    mapY: 25,
  },
  {
    id: "gps-6",
    memberId: "member-6",
    displayName: { bn: "সদস্য ০৬", en: "Member 06" },
    role: { bn: "নমুনা ডেমো অবস্থা", en: "Demo State" },
    sharingEnabled: true,
    zoneName: { bn: "প্রস্তাবিত হোটেল লবি (ডেমো)", en: "Proposed Hotel Zone (Demo)" },
    lastUpdated: { bn: "৫ মিনিট আগে (নমুনা)", en: "5 mins ago (Sample)" },
    mapX: 31,
    mapY: 53,
  },
  {
    id: "gps-7",
    memberId: "member-7",
    displayName: { bn: "সদস্য ০৭", en: "Member 07" },
    role: { bn: "নমুনা ডেমো অবস্থা", en: "Demo State" },
    sharingEnabled: true,
    zoneName: { bn: "লাবণী সৈকত তীর (ডেমো)", en: "Laboni Shoreline (Demo)" },
    lastUpdated: { bn: "১ মিনিট আগে (নমুনা)", en: "1 min ago (Sample)" },
    mapX: 72,
    mapY: 28,
  },
];

export const MOCK_NOTIFICATIONS: TripNotification[] = [
  {
    id: "notif-1",
    category: "ticket",
    title: {
      bn: "রেলওয়ে টিকিট মনিটরিং প্রস্তুতি (নমুনা)",
      en: "Train Ticket Monitoring Plan Configured (Sample)",
    },
    body: {
      bn: "২৭ জানুয়ারি ২০২৭ যাত্রার জন্য টিকিট ছাড়ার ১ দিন আগে, ৩০ মিনিট আগে, ৫ মিনিট আগে ও ঠিক খোলার মুহূর্তে সতর্কবার্তা পাঠানোর পরিকল্পনা তৈরি আছে।",
      en: "Planned alert milestones are staged for 1 day, 30 min, 5 min, and exact opening time ahead of the 27 Jan 2027 booking window.",
    },
    timestamp: { bn: "আজ • নমুনা সতর্কতা", en: "Today • Sample Alert" },
    defaultRead: false,
  },
  {
    id: "notif-2",
    category: "announcement",
    title: {
      bn: "জনপ্রতি লক্ষ্য বাজেট ৳১০,০০০ নির্ধারিত",
      en: "Target Budget Aligned at ৳10,000 Per Person",
    },
    body: {
      bn: "৭ জন সদস্যের জন্য মোট লক্ষ্য বাজেট ৳৭০,০০০ ধরে যাতায়াত, আবাসন ও খাবারের প্রাথমিক বিভাজন সাজানো হয়েছে।",
      en: "Initial category breakdown for 7 travelers has been structured around a ৳70,000 total target.",
    },
    timestamp: { bn: "গতকাল • ঘোষণা", en: "Yesterday • Announcement" },
    defaultRead: false,
  },
  {
    id: "notif-3",
    category: "family",
    title: {
      bn: "ট্রাভেল চেকলিস্ট এখন ইন্টারেক্টিভ",
      en: "Interactive Travel Checklist Now Available",
    },
    body: {
      bn: "সকল সদস্য নথিপত্র, শীতের হালকা পোশাক ও পাওয়ার ব্যাংকের প্রস্তুতি চেকলিস্ট পাতায় টিক দিয়ে সংরক্ষণ করতে পারবেন।",
      en: "Family members can now check off documents, January evening layers, and electronics with local browser persistence.",
    },
    timestamp: { bn: "২ দিন আগে • পরিবার আপডেট", en: "2 days ago • Family Update" },
    defaultRead: true,
  },
  {
    id: "notif-4",
    category: "announcement",
    title: {
      bn: "হোটেল ও ট্রেন সময়সূচি এখনো সম্ভাব্য",
      en: "Hotel & Train Timings Remain Tentative",
    },
    body: {
      bn: "কোনো হোটেল বা ট্রেনের আসন এখনো বুক করা হয়নি। নিশ্চিত হওয়ার সাথে সাথেই ড্যাশবোর্ডে চূড়ান্ত তথ্য যুক্ত হবে।",
      en: "No rooms or train seats are booked yet. Confirmed details will replace sample entries as soon as finalized.",
    },
    timestamp: { bn: "৩ দিন আগে • ঘোষণা", en: "3 days ago • Announcement" },
    defaultRead: true,
  },
];

export const PLANNED_TICKET_ALERT_RULES: TicketAlertRule[] = [
  {
    id: "rule-1d",
    timingLabel: { bn: "টিকিট ছাড়ার ১ দিন আগে", en: "1 Day Before Ticket Opening" },
    description: {
      bn: "৭ জন সদস্যের এনআইডি, যাত্রী তালিকা ও পেমেন্ট মাধ্যম প্রস্তুত রাখার স্মরণবার্তা।",
      en: "Reminder to prepare NID details, passenger names, and payment readiness for 7 seats.",
    },
    channelNote: { bn: "ভবিষ্যৎ পুশ + ইন-অ্যাপ অ্যালার্ট", en: "Planned Push + In-App Alert" },
    plannedActive: true,
  },
  {
    id: "rule-30m",
    timingLabel: { bn: "৩০ মিনিট আগে", en: "30 Minutes Before" },
    description: {
      bn: "রেলওয়ে পোর্টালে লগইন, সেশন যাচাই এবং পছন্দের ট্রেন/কোচ নির্ধারণের প্রস্তুতি।",
      en: "Sign into railway portal, verify session, and pre-select preferred intercity coach.",
    },
    channelNote: { bn: "ভবিষ্যৎ উচ্চ-অগ্রাধিকার সতর্কতা", en: "Planned High-Priority Alert" },
    plannedActive: true,
  },
  {
    id: "rule-5m",
    timingLabel: { bn: "৫ মিনিট আগে", en: "5 Minutes Before" },
    description: {
      bn: "রুট ও তারিখ নির্বাচন করে বুকিং কাউন্টডাউনে চূড়ান্ত অবস্থান নেওয়ার সংকেত।",
      en: "Final standby prompt with Dhaka–Cox's Bazar route and date staged.",
    },
    channelNote: { bn: "ভবিষ্যৎ তাৎক্ষণিক অ্যালার্ট", en: "Planned Immediate Alert" },
    plannedActive: true,
  },
  {
    id: "rule-0m",
    timingLabel: { bn: "ঠিক টিকিট খোলার সময়ে", en: "At Exact Opening Time" },
    description: {
      bn: "সকাল ৮:০০ টায় আসন নির্বাচন ও ৭টি টিকিট একসঙ্গে নিশ্চিত করার চূড়ান্ত নোটিফিকেশন।",
      en: "Go-live prompt at 8:00 AM to lock 7 adjacent seats together.",
    },
    channelNote: { bn: "ভবিষ্যৎ রিয়েল-টাইম ট্রিগার", en: "Planned Live Trigger" },
    plannedActive: true,
  },
];

export const ADMIN_ANNOUNCEMENTS_MOCK: AdminAnnouncementDraft[] = [
  {
    id: "adm-ann-1",
    title: {
      bn: "জানুয়ারি ২০২৭ সফরের রুম বিভাজন পর্যালোচনা",
      en: "Review room pairing for January 2027 stay",
    },
    audience: { bn: "সকল ৭ সদস্য", en: "All 7 Members" },
    status: { bn: "খসড়া (নমুনা)", en: "Draft (Sample)" },
    dateLabel: { bn: "২৭ জানুয়ারি সফর", en: "27 Jan Trip" },
  },
  {
    id: "adm-ann-2",
    title: {
      bn: "আন্তঃনগর ট্রেনের টিকিট সতর্কতা প্রস্তুতি",
      en: "Intercity train ticket alert readiness",
    },
    audience: { bn: "সমন্বয়কারী দল", en: "Coordinators" },
    status: { bn: "সক্রিয় পরিকল্পনা", en: "Planned Active" },
    dateLabel: { bn: "জানুয়ারি ১৭ (লক্ষ্য)", en: "17 Jan (Target)" },
  },
];
