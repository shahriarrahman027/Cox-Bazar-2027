"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Compass, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function subscribeReducedMotion(callback: () => void): () => void {
  const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

const HERO_SLIDES = [
  {
    id: "coxs-bazar",
    src: "/images/hero-coxs-bazar.jpg",
    alt: {
      bn: "কক্সবাজার সমুদ্রসৈকতে সোনালি গোধূলি",
      en: "Cox's Bazar golden sunset shoreline",
    },
  },
  {
    id: "sajek",
    src: "/images/bd-sajek.jpg",
    alt: {
      bn: "সাজেক ভ্যালির পাহাড় ও ভোরের মেঘ",
      en: "Sajek Valley mountain ridges above morning clouds",
    },
  },
  {
    id: "sundarbans",
    src: "/images/bd-sundarbans.jpg",
    alt: {
      bn: "সুন্দরবনের শান্ত নদী ও ম্যানগ্রোভ বন",
      en: "Sundarbans emerald river and mangrove forest",
    },
  },
  {
    id: "sylhet",
    src: "/images/bd-sylhet.jpg",
    alt: {
      bn: "সিলেটের সবুজ চা বাগান ও পাহাড়",
      en: "Sylhet lush green terraced tea gardens",
    },
  },
] as const;

export function HeroSection() {
  const { locale, messages, setLocale } = useLocale();
  const { theme, setTheme } = useTheme();
  const [slideIndex, setSlideIndex] = useState(0);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[slideIndex];
  const nextSlide = HERO_SLIDES[(slideIndex + 1) % HERO_SLIDES.length];

  const themeOptions = [
    { key: "light", label: messages.theme.light, Icon: Sun },
    { key: "dark", label: messages.theme.dark, Icon: Moon },
    { key: "system", label: messages.theme.system, Icon: Monitor },
  ] as const;

  return (
    <section
      id="top"
      className="relative flex h-dvh min-h-[560px] w-full items-center justify-center overflow-hidden bg-[#061524]"
    >
      {/* Full-Screen Crossfading Bangladesh Travel Slideshow */}
      <div aria-hidden="true" className="absolute inset-0 bg-[#061524]">
        <AnimatePresence mode="sync" initial={false}>
          <motion.div
            key={currentSlide.id}
            initial={{
              opacity: 0,
              scale: prefersReducedMotion ? 1 : 1.05,
            }}
            animate={{
              opacity: 1,
              scale: 1,
            }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: {
                duration: prefersReducedMotion ? 0.25 : 1.35,
                ease: "easeInOut",
              },
              scale: {
                duration: prefersReducedMotion ? 0 : 6.2,
                ease: "easeOut",
              },
            }}
            className="absolute inset-0 will-change-[opacity,transform]"
          >
            <Image
              src={currentSlide.src}
              alt={currentSlide.alt[locale]}
              fill
              preload={slideIndex === 0}
              quality={95}
              sizes="100vw"
              className="object-cover object-center"
            />
          </motion.div>
        </AnimatePresence>

        {/* Preload immediate next slide cleanly for zero-flash crossfade */}
        <div className="pointer-events-none absolute inset-0 opacity-0">
          <Image
            src={nextSlide.src}
            alt=""
            fill
            quality={95}
            sizes="100vw"
            className="object-cover object-center"
          />
        </div>
      </div>

      {/* Subtle Dark Overlay for Crisp Readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at center, rgba(6, 21, 36, 0.64) 0%, rgba(6, 21, 36, 0.42) 55%, rgba(6, 21, 36, 0.34) 100%)",
        }}
      />

      {/* Minimal Top-Right Corner Controls: Language + Theme Mode */}
      <div className="absolute right-4 top-4 z-20 flex items-center gap-2 sm:right-6 sm:top-6 lg:right-8">
        {/* Language Switcher */}
        <div
          role="group"
          aria-label={messages.language.label}
          className="inline-flex items-center rounded-full border border-white/25 bg-[#061524]/45 p-0.5 text-xs font-semibold backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setLocale("bn")}
            aria-pressed={locale === "bn"}
            className={cn(
              "cursor-pointer rounded-full px-2.5 py-1 transition-all",
              locale === "bn"
                ? "bg-[#0B3C5D] text-white shadow-xs dark:bg-[#0D9488]"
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
          className="inline-flex items-center rounded-full border border-white/25 bg-[#061524]/45 p-0.5 backdrop-blur-md"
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
                    : "text-white/80 hover:text-white"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Centered Foreground Brand, Heading & CTA (preserved verbatim) */}
      <div className="relative z-10 mx-auto w-full max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-[#061524]/65 px-4 py-1.5 text-xs font-semibold tracking-wider text-white backdrop-blur-md">
            <Compass className="h-3.5 w-3.5 text-[#5EEAD4]" />
            <span>{messages.brand.name}</span>
          </div>

          <h1
            className={
              locale === "en"
                ? "font-editorial mt-6 text-4xl font-bold tracking-tight text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.6)] sm:text-6xl lg:text-[4.25rem] lg:leading-[1.08]"
                : "mt-6 text-4xl font-bold tracking-tight text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.6)] sm:text-6xl lg:text-[4.25rem] lg:leading-[1.15]"
            }
          >
            {messages.hero.title}
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/95 drop-shadow-[0_1px_8px_rgba(0,0,0,0.65)] sm:text-lg">
            {messages.hero.description}
          </p>

          <div className="mt-9 flex justify-center">
            <Link
              href="/plan"
              className="inline-flex items-center gap-2.5 rounded-full bg-[#E06D3B] px-8 py-4 text-sm font-bold text-white shadow-xl transition-all hover:scale-[1.02] hover:bg-[#cc5d2d] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F9AD7F]"
            >
              <span>{messages.hero.primaryCta}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
