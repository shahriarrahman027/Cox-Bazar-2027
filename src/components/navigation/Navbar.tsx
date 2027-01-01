"use client";

import React, { useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Compass, Menu, Monitor, Moon, Sun, X } from "lucide-react";
import { useTheme } from "next-themes";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function subscribeScroll(callback: () => void): () => void {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

export function Navbar() {
  const { locale, messages, setLocale } = useLocale();
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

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

  const navLinks = [
    { href: "#overview", label: messages.nav.overview },
    { href: "#destinations", label: messages.nav.destinations },
    { href: "#itinerary", label: messages.nav.itinerary },
    { href: "#budget", label: messages.nav.budget },
    { href: "#gallery", label: messages.nav.gallery },
    { href: "#highlights", label: messages.nav.highlights },
  ];

  const themeOptions = [
    { key: "light", label: messages.theme.light, Icon: Sun },
    { key: "dark", label: messages.theme.dark, Icon: Moon },
    { key: "system", label: messages.theme.system, Icon: Monitor },
  ] as const;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-[#0B3C5D]/10 bg-[#FAF8F4]/90 py-3 shadow-sm backdrop-blur-md dark:border-white/10 dark:bg-[#07131F]/90"
          : "bg-gradient-to-b from-[#081B2E]/75 via-[#081B2E]/35 to-transparent py-4"
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <a
          href="#top"
          className="group flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
        >
          <span
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-xl transition-colors",
              scrolled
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
                scrolled ? "text-[#081B2E] dark:text-white" : "text-white"
              )}
            >
              {messages.brand.name}
            </span>
            <span
              className={cn(
                "hidden text-[11px] font-medium transition-colors sm:block",
                scrolled
                  ? "text-[#43566B] dark:text-[#9BB0C5]"
                  : "text-white/80"
              )}
            >
              {messages.brand.tagline}
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]",
                scrolled
                  ? "text-[#33485E] hover:bg-[#0B3C5D]/6 hover:text-[#081B2E] dark:text-[#C4D3E2] dark:hover:bg-white/8 dark:hover:text-white"
                  : "text-white/90 hover:bg-white/12 hover:text-white"
              )}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Controls */}
        <div className="flex items-center gap-2">
          {/* Language Switcher */}
          <div
            role="group"
            aria-label={messages.language.label}
            className={cn(
              "inline-flex items-center rounded-full p-0.5 text-xs font-semibold transition-colors",
              scrolled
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
                  : scrolled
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
                  : scrolled
                    ? "text-[#43566B] hover:text-[#081B2E] dark:text-[#A6B8CA] dark:hover:text-white"
                    : "text-white/80 hover:text-white"
              )}
            >
              {messages.language.en}
            </button>
          </div>

          {/* Theme Switcher (Desktop) */}
          <div
            role="group"
            aria-label={messages.theme.label}
            className={cn(
              "hidden items-center rounded-full p-0.5 transition-colors sm:inline-flex",
              scrolled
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
                      : scrolled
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
              scrolled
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
            className="border-b border-[#0B3C5D]/10 bg-[#FAF8F4] px-4 pb-5 pt-3 shadow-lg dark:border-white/10 dark:bg-[#07131F] lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#081B2E] transition-colors hover:bg-[#0B3C5D]/8 dark:text-[#F3F7FB] dark:hover:bg-white/8"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="mt-4 flex items-center justify-between border-t border-[#0B3C5D]/10 pt-4 dark:border-white/10 sm:hidden">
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
