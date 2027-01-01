# Cox's Bazar 2027 — Seven Souls. One Destination.

A dedicated, frontend-first family travel platform built for our seven-member winter journey from **Dhaka** to **Cox's Bazar, Bangladesh** on **27 January 2027**.

---

## Trip Snapshot

| Detail | Value |
| --- | --- |
| **Project Name** | Cox's Bazar 2027 (`কক্সবাজার ২০২৭`) |
| **Tagline** | Seven Souls. One Destination. (`সাতটি প্রাণ। একটি গন্তব্য।`) |
| **Departure City** | Dhaka, Bangladesh |
| **Destination** | Cox's Bazar, Bangladesh |
| **Target Trip Date** | 27 January 2027 (Bangladesh Time, UTC+6) |
| **Travelers** | 7 Family Members |
| **Target Budget** | ৳10,000 per person • ৳70,000 total (estimated target) |

---

## Tech Stack

- **Framework:** Next.js (App Router) + React + TypeScript
- **Styling:** Tailwind CSS v4 with custom Cox's Bazar coastal design tokens
- **Animations:** Framer Motion (respecting `prefers-reduced-motion`)
- **Icons:** Lucide React
- **Theme:** `next-themes` (Light, Dark, and System preference)
- **Localization:** Bengali (`bn`, default) & English (`en`) via centralized JSON dictionaries (`messages/bn.json`, `messages/en.json`)

> **Frontend-First Notice:** Backend services (Supabase, real authentication, storage, and live GPS sharing) are intentionally deferred until the full frontend is reviewed and approved. All itinerary, budget, and destination data currently come from centralized mock data (`src/data/mockTripData.ts`) and are clearly labeled as tentative/estimated.

---

## Project Structure

```text
Cox-Bazar-2027/
├── messages/
│   ├── bn.json               # Bengali UI copy (default)
│   └── en.json               # English UI copy
├── public/
│   └── images/               # Curated Cox's Bazar editorial imagery
├── src/
│   ├── app/
│   │   ├── globals.css       # Tailwind v4 setup & coastal color tokens
│   │   ├── layout.tsx        # Root layout, Google Fonts, Providers
│   │   └── page.tsx          # Public homepage
│   ├── components/
│   │   ├── homepage/         # Hero, Countdown, Overview, Destinations, Itinerary, Budget, Gallery, Highlights
│   │   ├── layout/           # Providers, Footer
│   │   ├── navigation/       # Responsive Navbar with language & theme switchers
│   │   └── ui/               # Reusable primitives (SectionHeader, StatusBadge, Reveal)
│   ├── data/
│   │   └── mockTripData.ts   # Centralized typed mock data
│   ├── hooks/
│   │   ├── useCountdown.ts   # Live hydration-safe countdown to 27 Jan 2027
│   │   └── useLocale.tsx     # Bilingual state with localStorage persistence
│   ├── lib/
│   │   ├── i18n.ts           # Dictionary lookup
│   │   └── utils.ts          # Classname, BDT currency, & Bengali numeral helpers
│   └── types/
│       └── trip.ts           # Shared TypeScript interfaces
├── .env.example
├── .gitignore
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── postcss.config.mjs
└── tsconfig.json
```

---

## Local Development

```bash
# Install dependencies
npm install

# Run the development server
npm run dev

# Run ESLint & TypeScript checks
npm run lint
npm run typecheck

# Create a production build
npm run build
```

Open [http://localhost:3000](http://localhost:3000) to inspect the application.

---

## Development Roadmap

- **Phase 1 — Foundation (Current):** Project initialization, design system, bilingual & theme foundation, responsive homepage, live countdown, GitHub-ready docs.
- **Phase 2 — Core Public Pages:** Dedicated Itinerary, Budget, Hotel, Transportation, Destinations, Gallery, and Checklist pages.
- **Phase 3 — Interactive Experiences:** MapLibre GL JS + OpenStreetMap integration, Member Dashboard, Mutual GPS Sharing UI (demo state), Notification Center, Admin UI.
- **Phase 4 — Complete Frontend Review:** Visual polish, responsive & accessibility audits, testing.
- **Phase 5 — Backend Integration:** Supabase Auth, Postgres, RLS, Storage, real-time location sharing, and notifications.
- **Phase 6 — Launch:** Security review, final verification, GitHub & Vercel deployment.
