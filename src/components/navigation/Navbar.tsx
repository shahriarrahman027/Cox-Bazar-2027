"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  Compass,
  Menu,
  Monitor,
  Moon,
  Plus,
  Sun,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useLocale } from "@/hooks/useLocale";
import { useTrips, withTripQuery } from "@/hooks/useTrips";
import {
  COORDINATION_NAV_ROUTES,
  PLANNING_NAV_ROUTES,
  PLATFORM_NAV_ROUTES,
} from "@/lib/navigation";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function subscribeScroll(callback: () => void): () => void {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { locale, messages, setLocale } = useLocale();
  const { activeTrip } = useTrips();
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const scrolled = useSyncExternalStore(
    subscribeScroll,
    () => window.scrollY > 36,
    () => false
  );

  const solidNav = !isHome || scrolled;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setMoreOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMoreOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const topLevelLinks = [
    { href: "/", key: "home" as const },
    { href: "/dashboard", key: "dashboard" as const },
    { href: "/itinerary", key: "itinerary" as const },
    { href: "/budget", key: "budget" as const },
    { href: "/trips", key: "trips" as const },
  ];

  const workspaceDropdownRoutes = [
    ...PLANNING_NAV_ROUTES,
    ...COORDINATION_NAV_ROUTES,
  ];
  const moreActive = workspaceDropdownRoutes.some(
    (item) => pathname === item.href && !topLevelLinks.some((t) => t.href === item.href)
  );

  const themeOptions = [
    { key: "light", label: messages.theme.light, Icon: Sun },
    { key: "dark", label: messages.theme.dark, Icon: Moon },
    { key: "system", label: messages.theme.system, Icon: Monitor },
  ] as const;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        solidNav
          ? "border-b border-[#0B3C5D]/10 bg-[#FAF8F4]/92 py-3 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-[#07131F]/92"
          : "bg-gradient-to-b from-[#081B2E]/78 via-[#081B2E]/38 to-transparent py-4"
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          href="/"
          onClick={() => {
            setMoreOpen(false);
            setMobileOpen(false);
          }}
          className="group flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
        >
          <span
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-xl transition-colors",
              solidNav
                ? "bg-[#0B3C5D] text-white dark:bg-[#163654] dark:text-[#2DD4BF]"
                : "bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm"
            )}
          >
            <Compass className="h-5 w-5 transition-transform duration-500 group-hover:rotate-45" />
          </span>
          <div className="flex flex-col leading-tight">
            <span
              className={cn(
                "text-base font-bold tracking-tight transition-colors",
                solidNav ? "text-[#081B2E] dark:text-white" : "text-white"
              )}
            >
              {messages.brand.name}
            </span>
            <span
              className={cn(
                "hidden text-[11px] font-medium transition-colors sm:block",
                solidNav ? "text-[#43566B] dark:text-[#9BB0C5]" : "text-white/80"
              )}
            >
              {messages.brand.tagline}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {isHome ? (
            <>
              <a
                href="#top"
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
                  solidNav
                    ? "text-[#0B3C5D] hover:bg-[#0B3C5D]/6 dark:text-[#5EEAD4]"
                    : "text-white hover:bg-white/12"
                )}
              >
                {messages.nav.home}
              </a>
              <a
                href="#destinations"
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                  solidNav
                    ? "text-[#33485E] hover:bg-[#0B3C5D]/6 hover:text-[#081B2E] dark:text-[#C4D3E2] dark:hover:bg-white/8 dark:hover:text-white"
                    : "text-white/90 hover:bg-white/12 hover:text-white"
                )}
              >
                {messages.destinations.eyebrow}
              </a>
            </>
          ) : (
            <>
              {topLevelLinks.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={withTripQuery(item.href, activeTrip.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]",
                      active
                        ? solidNav
                          ? "bg-[#0B3C5D]/10 font-semibold text-[#0B3C5D] dark:bg-[#2DD4BF]/15 dark:text-[#5EEAD4]"
                          : "bg-white/20 font-semibold text-white"
                        : solidNav
                          ? "text-[#33485E] hover:bg-[#0B3C5D]/6 hover:text-[#081B2E] dark:text-[#C4D3E2] dark:hover:bg-white/8 dark:hover:text-white"
                          : "text-white/90 hover:bg-white/12 hover:text-white"
                    )}
                  >
                    {messages.nav[item.key]}
                  </Link>
                );
              })}

              {/* Workspace Modules Dropdown */}
              <div ref={dropdownRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMoreOpen((prev) => !prev)}
                  aria-expanded={moreOpen}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]",
                    moreActive || moreOpen
                      ? solidNav
                        ? "bg-[#0B3C5D]/10 font-semibold text-[#0B3C5D] dark:bg-[#2DD4BF]/15 dark:text-[#5EEAD4]"
                        : "bg-white/20 font-semibold text-white"
                      : solidNav
                        ? "text-[#33485E] hover:bg-[#0B3C5D]/6 hover:text-[#081B2E] dark:text-[#C4D3E2] dark:hover:bg-white/8 dark:hover:text-white"
                        : "text-white/90 hover:bg-white/12 hover:text-white"
                  )}
                >
                  <span>{messages.nav.moreHub}</span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 transition-transform duration-200",
                      moreOpen && "rotate-180"
                    )}
                  />
                </button>

                <AnimatePresence>
                  {moreOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 mt-2.5 w-[400px] rounded-2xl border border-[#0B3C5D]/12 bg-[#FAF8F4] p-4 shadow-xl dark:border-white/12 dark:bg-[#0D1F31]"
                    >
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0D9488] dark:text-[#2DD4BF]">
                            {messages.nav.groups.planning}
                          </p>
                          <div className="mt-2 space-y-1">
                            {PLANNING_NAV_ROUTES.map((item) => {
                              const active = pathname === item.href;
                              return (
                                <Link
                                  key={item.href}
                                  href={withTripQuery(item.href, activeTrip.id)}
                                  onClick={() => setMoreOpen(false)}
                                  className={cn(
                                    "block rounded-xl px-2.5 py-2 text-sm font-medium transition-colors",
                                    active
                                      ? "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                                      : "text-[#081B2E] hover:bg-[#0B3C5D]/8 dark:text-[#E2E8F0] dark:hover:bg-white/8"
                                  )}
                                >
                                  {messages.nav[item.key]}
                                </Link>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <p className="px-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E06D3B] dark:text-[#F28C52]">
                            {messages.nav.groups.coordination}
                          </p>
                          <div className="mt-2 space-y-1">
                            {COORDINATION_NAV_ROUTES.map((item) => {
                              const active = pathname === item.href;
                              return (
                                <Link
                                  key={item.href}
                                  href={withTripQuery(item.href, activeTrip.id)}
                                  onClick={() => setMoreOpen(false)}
                                  className={cn(
                                    "block rounded-xl px-2.5 py-2 text-sm font-medium transition-colors",
                                    active
                                      ? "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                                      : "text-[#081B2E] hover:bg-[#0B3C5D]/8 dark:text-[#E2E8F0] dark:hover:bg-white/8"
                                  )}
                                >
                                  {messages.nav[item.key]}
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          )}
        </nav>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {!isHome && (
            <Link
              href="/plan"
              className="hidden items-center gap-1 rounded-full bg-[#E06D3B] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#cc5d2d] sm:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{messages.nav.plan}</span>
            </Link>
          )}

          {/* Language Switcher */}
          <div
            role="group"
            aria-label={messages.language.label}
            className={cn(
              "inline-flex items-center rounded-full p-0.5 text-xs font-semibold transition-colors",
              solidNav
                ? "border border-[#0B3C5D]/12 bg-white/80 dark:border-white/12 dark:bg-[#0D1F31]"
                : "border border-white/25 bg-[#081B2E]/45 backdrop-blur-sm"
            )}
          >
            <button
              type="button"
              onClick={() => setLocale("bn")}
              aria-pressed={locale === "bn"}
              className={cn(
                "cursor-pointer rounded-full px-2.5 py-1 transition-all",
                locale === "bn"
                  ? "bg-[#0B3C5D] text-white shadow-xs dark:bg-[#0D9488]"
                  : solidNav
                    ? "text-[#43566B] hover:text-[#081B2E] dark:text-[#A6B8CA] dark:hover:text-white"
                    : "text-white/80 hover:text-white"
              )}
            >
              {messages.language.bn}
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              aria-pressed={locale === "en"}
              className={cn(
                "cursor-pointer rounded-full px-2.5 py-1 transition-all",
                locale === "en"
                  ? "bg-[#0B3C5D] text-white shadow-xs dark:bg-[#0D9488]"
                  : solidNav
                    ? "text-[#43566B] hover:text-[#081B2E] dark:text-[#A6B8CA] dark:hover:text-white"
                    : "text-white/80 hover:text-white"
              )}
            >
              {messages.language.en}
            </button>
          </div>

          {/* Theme Switcher */}
          <div
            role="group"
            aria-label={messages.theme.label}
            className={cn(
              "hidden items-center rounded-full p-0.5 transition-colors sm:inline-flex",
              solidNav
                ? "border border-[#0B3C5D]/12 bg-white/80 dark:border-white/12 dark:bg-[#0D1F31]"
                : "border border-white/25 bg-[#081B2E]/45 backdrop-blur-sm"
            )}
          >
            {themeOptions.map(({ key, label, Icon }) => {
              const active = mounted && theme === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTheme(key)}
                  aria-label={`${messages.theme.label}: ${label}`}
                  aria-pressed={active}
                  title={label}
                  className={cn(
                    "flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-all",
                    active
                      ? "bg-[#E06D3B] text-white shadow-xs dark:bg-[#F28C52] dark:text-[#07131F]"
                      : solidNav
                        ? "text-[#43566B] hover:text-[#081B2E] dark:text-[#A6B8CA] dark:hover:text-white"
                        : "text-white/80 hover:text-white"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={
              mobileOpen ? messages.nav.closeMenuLabel : messages.nav.menuLabel
            }
            className={cn(
              "flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition-colors lg:hidden",
              solidNav
                ? "border border-[#0B3C5D]/12 bg-white text-[#081B2E] dark:border-white/15 dark:bg-[#0D1F31] dark:text-white"
                : "border border-white/25 bg-[#081B2E]/45 text-white backdrop-blur-sm"
            )}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22 }}
            className="max-h-[82vh] overflow-y-auto border-b border-[#0B3C5D]/10 bg-[#FAF8F4] px-4 pb-6 pt-3 shadow-lg dark:border-white/10 dark:bg-[#07131F] lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="space-y-4">
              {isHome ? (
                <div className="grid grid-cols-1 gap-1">
                  <a
                    href="#top"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#081B2E] transition-colors hover:bg-[#0B3C5D]/8 dark:text-[#F3F7FB] dark:hover:bg-white/8"
                  >
                    {messages.nav.home}
                  </a>
                  <a
                    href="#destinations"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#081B2E] transition-colors hover:bg-[#0B3C5D]/8 dark:text-[#F3F7FB] dark:hover:bg-white/8"
                  >
                    {messages.destinations.eyebrow}
                  </a>
                </div>
              ) : (
                [
                  { title: messages.nav.groups.platform, items: PLATFORM_NAV_ROUTES },
                  { title: messages.nav.groups.planning, items: PLANNING_NAV_ROUTES },
                  { title: messages.nav.groups.coordination, items: COORDINATION_NAV_ROUTES },
                ].map((group) => (
                  <div key={group.title}>
                    <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0D9488] dark:text-[#2DD4BF]">
                      {group.title}
                    </p>
                    <div className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
                      {group.items.map((item) => {
                        const active = pathname === item.href;
                        return (
                          <Link
                            key={item.href}
                            href={withTripQuery(item.href, activeTrip.id)}
                            onClick={() => setMobileOpen(false)}
                            className={cn(
                              "rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                              active
                                ? "bg-[#0B3C5D] text-white dark:bg-[#0D9488]"
                                : "text-[#081B2E] hover:bg-[#0B3C5D]/8 dark:text-[#F3F7FB] dark:hover:bg-white/8"
                            )}
                          >
                            {messages.nav[item.key]}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </nav>

            <div className="mt-5 flex items-center justify-between border-t border-[#0B3C5D]/10 pt-4 dark:border-white/10 sm:hidden">
              <span className="text-xs font-medium text-[#43566B] dark:text-[#A6B8CA]">
                {messages.theme.label}
              </span>
              <div className="inline-flex items-center gap-1 rounded-full border border-[#0B3C5D]/12 bg-white p-0.5 dark:border-white/12 dark:bg-[#0D1F31]">
                {themeOptions.map(({ key, label, Icon }) => {
                  const active = mounted && theme === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTheme(key)}
                      aria-label={label}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
                        active
                          ? "bg-[#E06D3B] text-white dark:bg-[#F28C52] dark:text-[#07131F]"
                          : "text-[#43566B] dark:text-[#A6B8CA]"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
