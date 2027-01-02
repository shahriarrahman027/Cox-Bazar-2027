"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSun,
  MapPin,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
} from "lucide-react";
import type { Locale } from "@/types/trip";
import { cn, toLocaleDigits } from "@/lib/utils";

export interface CoastalInfoCopy {
  destinationName: string;
  timezoneNote: string;
  timePeriods: {
    morning: string;
    noon: string;
    afternoon: string;
    evening: string;
    night: string;
  };
  todayWeather: string;
  feelsLike: string;
  loadingWeather: string;
  weatherUnavailable: string;
  weatherConditions: {
    clear: string;
    partlyCloudy: string;
    cloudy: string;
    fog: string;
    drizzle: string;
    rain: string;
    showers: string;
    storm: string;
  };
}

type TimePeriodKey = keyof CoastalInfoCopy["timePeriods"];
type WeatherConditionKey = keyof CoastalInfoCopy["weatherConditions"];

interface Coordinates {
  lat: number;
  lon: number;
}

const DESTINATION_COORDS: Record<string, Coordinates> = {
  "coxs-bazar": { lat: 21.4272, lon: 92.0058 },
};

const WEATHER_REFRESH_MS = 15 * 60 * 1000;
const CLOCK_TICK_MS = 15 * 1000;
const BANGLADESH_TIMEZONE = "Asia/Dhaka";

interface WeatherState {
  destination: string;
  status: "ready" | "error";
  temperatureC: number | null;
  feelsLikeC: number | null;
  weatherCode: number | null;
  isDay: boolean;
}

interface DhakaDateTimeSnapshot {
  dayDate: string;
  time: string;
  period: TimePeriodKey;
}

function getDhakaPeriod(hour24: number): TimePeriodKey {
  if (hour24 >= 5 && hour24 <= 10) return "morning";
  if (hour24 >= 11 && hour24 <= 13) return "noon";
  if (hour24 >= 14 && hour24 <= 16) return "afternoon";
  if (hour24 >= 17 && hour24 <= 18) return "evening";
  return "night";
}

function formatDhakaDateTime(now: Date, locale: Locale): DhakaDateTimeSnapshot {
  const intlLocale = locale === "bn" ? "bn-BD" : "en-US";

  const datePart = new Intl.DateTimeFormat(intlLocale, {
    timeZone: BANGLADESH_TIMEZONE,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(now);

  const timePart = new Intl.DateTimeFormat(intlLocale, {
    timeZone: BANGLADESH_TIMEZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(now);

  const hourParts = new Intl.DateTimeFormat("en-US", {
    timeZone: BANGLADESH_TIMEZONE,
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);
  const hourStr = hourParts.find((part) => part.type === "hour")?.value ?? "12";
  const hour24 = Number.parseInt(hourStr, 10);

  return {
    dayDate: toLocaleDigits(datePart, locale),
    time: toLocaleDigits(timePart, locale),
    period: getDhakaPeriod(Number.isFinite(hour24) ? hour24 : 12),
  };
}

function TimePeriodIcon({
  period,
  className,
}: {
  period: TimePeriodKey;
  className?: string;
}) {
  switch (period) {
    case "morning":
      return <Sunrise className={className} />;
    case "noon":
    case "afternoon":
      return <Sun className={className} />;
    case "evening":
      return <Sunset className={className} />;
    case "night":
      return <Moon className={className} />;
  }
}

function getPeriodTone(period: TimePeriodKey): {
  iconClass: string;
  dotClass: string;
} {
  switch (period) {
    case "morning":
      return {
        iconClass: "text-[#D97706] dark:text-[#FDE68A]",
        dotClass: "bg-[#F59E0B] dark:bg-[#FBBF24]",
      };
    case "noon":
    case "afternoon":
      return {
        iconClass: "text-[#D97706] dark:text-[#FCD34D]",
        dotClass: "bg-[#F59E0B] dark:bg-[#F59E0B]",
      };
    case "evening":
      return {
        iconClass: "text-[#EA580C] dark:text-[#FDBA74]",
        dotClass: "bg-[#F97316] dark:bg-[#FB923C]",
      };
    case "night":
      return {
        iconClass: "text-[#0369A1] dark:text-[#BAE6FD]",
        dotClass: "bg-[#0284C7] dark:bg-[#7DD3FC]",
      };
  }
}

function resolveWeatherConditionKey(code: number | null): WeatherConditionKey {
  if (code === 0) return "clear";
  if (code === 1 || code === 2) return "partlyCloudy";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if (code !== null && code >= 51 && code <= 57) return "drizzle";
  if (code !== null && code >= 61 && code <= 67) return "rain";
  if (code !== null && code >= 80 && code <= 82) return "showers";
  if (code !== null && code >= 95) return "storm";
  return "partlyCloudy";
}

function getWeatherAccentClass(condition: WeatherConditionKey, isDay: boolean): string {
  switch (condition) {
    case "clear":
      return isDay
        ? "text-[#D97706] dark:text-[#FDE047]"
        : "text-[#0369A1] dark:text-[#BAE6FD]";
    case "partlyCloudy":
      return isDay
        ? "text-[#D97706] dark:text-[#FDE68A]"
        : "text-[#475569] dark:text-[#CBD5E1]";
    case "cloudy":
    case "fog":
      return "text-[#475569] dark:text-[#CBD5E1]";
    case "drizzle":
    case "rain":
    case "showers":
      return "text-[#0284C7] dark:text-[#7DD3FC]";
    case "storm":
      return "text-[#1D4ED8] dark:text-[#93C5FD]";
  }
}

function WeatherConditionIcon({
  condition,
  isDay,
  className,
}: {
  condition: WeatherConditionKey;
  isDay: boolean;
  className?: string;
}) {
  switch (condition) {
    case "clear":
      return isDay ? <Sun className={className} /> : <Moon className={className} />;
    case "partlyCloudy":
      return isDay ? <CloudSun className={className} /> : <CloudMoon className={className} />;
    case "cloudy":
      return <Cloud className={className} />;
    case "fog":
      return <CloudFog className={className} />;
    case "drizzle":
      return <CloudDrizzle className={className} />;
    case "rain":
    case "showers":
      return <CloudRain className={className} />;
    case "storm":
      return <CloudLightning className={className} />;
  }
}

let cachedBucket = 0;
function subscribeClock(listener: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }
  const updateBucket = () => {
    cachedBucket = Math.floor(Date.now() / CLOCK_TICK_MS);
    listener();
  };
  let timer = window.setInterval(() => {
    if (!document.hidden) {
      updateBucket();
    }
  }, CLOCK_TICK_MS);

  const onVisibilityChange = () => {
    if (!document.hidden) {
      updateBucket();
    }
  };
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    window.clearInterval(timer);
    timer = 0;
    document.removeEventListener("visibilitychange", onVisibilityChange);
  };
}

function getClockSnapshot(): number {
  const bucket = Math.floor(Date.now() / CLOCK_TICK_MS);
  if (bucket !== cachedBucket) {
    cachedBucket = bucket;
  }
  return cachedBucket;
}

interface CoastalStatusBarProps {
  destination: string;
  locale: Locale;
  copy: CoastalInfoCopy;
  className?: string;
}

export function CoastalStatusBar({
  destination,
  locale,
  copy,
  className,
}: CoastalStatusBarProps) {
  const clockBucket = useSyncExternalStore(
    subscribeClock,
    getClockSnapshot,
    () => -1
  );
  const [weatherState, setWeatherState] = useState<WeatherState | null>(null);

  useEffect(() => {
    const coords = DESTINATION_COORDS[destination] ?? DESTINATION_COORDS["coxs-bazar"];
    let activeController: AbortController | null = null;
    let lastFetchedAt = 0;
    let isDisposed = false;

    const loadWeather = async () => {
      if (isDisposed || document.hidden) return;
      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;

      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}` +
          `&current=temperature_2m,apparent_temperature,weather_code,is_day&timezone=Asia%2FDhaka`;
        const response = await fetch(url, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Weather status ${response.status}`);
        }
        const json = (await response.json()) as {
          current?: {
            temperature_2m?: number;
            apparent_temperature?: number;
            weather_code?: number;
            is_day?: number;
          };
        };

        const current = json.current;
        if (!current || typeof current.temperature_2m !== "number") {
          throw new Error("Incomplete weather payload");
        }

        lastFetchedAt = Date.now();
        if (!isDisposed) {
          setWeatherState({
            destination,
            status: "ready",
            temperatureC: Math.round(current.temperature_2m),
            feelsLikeC:
              typeof current.apparent_temperature === "number"
                ? Math.round(current.apparent_temperature)
                : null,
            weatherCode: typeof current.weather_code === "number" ? current.weather_code : null,
            isDay: current.is_day !== 0,
          });
        }
      } catch (err) {
        if (controller.signal.aborted || isDisposed) return;
        setWeatherState((prev) => {
          if (prev && prev.destination === destination && prev.status === "ready") {
            return prev;
          }
          return {
            destination,
            status: "error",
            temperatureC: null,
            feelsLikeC: null,
            weatherCode: null,
            isDay: true,
          };
        });
        void err;
      }
    };

    void loadWeather();

    const intervalId = window.setInterval(() => {
      if (!document.hidden) {
        void loadWeather();
      }
    }, WEATHER_REFRESH_MS);

    const handleVisibility = () => {
      if (!document.hidden && Date.now() - lastFetchedAt >= WEATHER_REFRESH_MS) {
        void loadWeather();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      isDisposed = true;
      activeController?.abort();
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [destination]);

  if (clockBucket < 0) {
    return null;
  }

  const now = new Date();
  const dhaka = formatDhakaDateTime(now, locale);
  const periodLabel = copy.timePeriods[dhaka.period];
  const periodTone = getPeriodTone(dhaka.period);

  const isLoading = !weatherState || weatherState.destination !== destination;
  const isError = !isLoading && weatherState.status === "error";
  const weatherConditionKey = resolveWeatherConditionKey(weatherState?.weatherCode ?? null);
  const weatherIsDay = weatherState?.isDay ?? true;
  const weatherAccentClass = getWeatherAccentClass(weatherConditionKey, weatherIsDay);

  return (
    <aside
      aria-label={`${dhaka.dayDate} · ${copy.destinationName} · ${copy.todayWeather}`}
      className={cn(
        "pointer-events-none fixed inset-x-3 bottom-2 z-20 select-none md:inset-x-auto md:top-13 md:right-5 md:bottom-auto lg:right-7 xl:right-8",
        "flex items-center justify-between gap-3 rounded-2xl border backdrop-blur-md transition-colors duration-300",
        "border-[#0B4F6C]/15 bg-white/74 px-3 py-2 text-[#082438] shadow-[0_8px_22px_rgba(8,36,56,0.12)]",
        "dark:border-[#7DD3FC]/16 dark:bg-[#041826]/54 dark:text-[#F1F8FC] dark:shadow-[0_10px_28px_rgba(1,8,16,0.36)]",
        "md:min-w-[216px] md:flex-col md:items-end md:gap-2 md:px-3.5 md:py-2.5",
        className
      )}
    >
      {/* Bangladesh Local Date, Time & Contextual Period */}
      <div className="flex flex-col items-start md:w-full md:items-end">
        <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-[#164E63]/90 dark:text-white/88">
          <span
            aria-hidden="true"
            className={cn("h-1.5 w-1.5 rounded-full", periodTone.dotClass)}
          />
          <TimePeriodIcon
            period={dhaka.period}
            className={cn("h-3.5 w-3.5 shrink-0", periodTone.iconClass)}
          />
          <span>{periodLabel}</span>
          <span aria-hidden="true" className="text-[#082438]/30 dark:text-white/35">
            ·
          </span>
          <span className="text-[#0B3C5D]/85 dark:text-white/80">{dhaka.dayDate}</span>
        </div>

        <div className="mt-0.5 flex items-baseline gap-1.5 md:justify-end">
          <time className="text-[15px] leading-tight font-semibold tabular-nums tracking-tight text-[#062033] dark:text-white sm:text-[17px]">
            {dhaka.time}
          </time>
          <span className="text-[9.5px] font-semibold tracking-[0.12em] text-[#0284C7] uppercase dark:text-[#7DD3FC]/90">
            {copy.timezoneNote}
          </span>
        </div>
      </div>

      {/* Hairline Separator */}
      <div
        aria-hidden="true"
        className="h-7 w-px shrink-0 bg-[#082438]/12 dark:bg-white/14 md:h-px md:w-full"
      />

      {/* Integrated Live Weather for Selected Destination */}
      <div className="flex flex-col items-end text-right md:w-full">
        <div className="flex items-center justify-end gap-1.5 text-[10px] tracking-wide">
          <span className="inline-flex items-center gap-1 font-semibold text-[#082438] dark:text-white/92">
            <MapPin className="h-2.5 w-2.5 text-[#0284C7] dark:text-[#7DD3FC]" />
            {copy.destinationName}
          </span>
          <span aria-hidden="true" className="text-[#082438]/25 dark:text-white/30">
            ·
          </span>
          <span className="font-medium text-[#0369A1] dark:text-[#BAE6FD]/85">
            {copy.todayWeather}
          </span>
        </div>

        {isLoading ? (
          <span className="mt-1 text-[11px] text-[#0B3C5D]/65 dark:text-white/70">
            {copy.loadingWeather}
          </span>
        ) : isError || weatherState.temperatureC === null ? (
          <span className="mt-1 text-[11px] text-[#0B3C5D]/65 dark:text-white/70">
            {copy.weatherUnavailable}
          </span>
        ) : (
          <div className="mt-1 flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5">
            <div className="flex items-center gap-1.5">
              <WeatherConditionIcon
                condition={weatherConditionKey}
                isDay={weatherIsDay}
                className={cn("h-4 w-4 shrink-0", weatherAccentClass)}
              />
              <span className="text-sm leading-none font-semibold tabular-nums text-[#062033] dark:text-white sm:text-[15px]">
                {toLocaleDigits(String(weatherState.temperatureC), locale)}°C
              </span>
              <span className="text-[11.5px] font-medium text-[#0E3A54] dark:text-white/88">
                {copy.weatherConditions[weatherConditionKey]}
              </span>
            </div>

            {weatherState.feelsLikeC !== null && (
              <span className="hidden items-center gap-0.5 text-[10.5px] text-[#164E63]/75 dark:text-white/70 sm:inline-flex">
                <Thermometer className="h-2.5 w-2.5 text-[#0284C7]/80 dark:text-[#BAE6FD]/75" />
                {copy.feelsLike.replace(
                  "{temp}",
                  toLocaleDigits(String(weatherState.feelsLikeC), locale)
                )}
              </span>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
