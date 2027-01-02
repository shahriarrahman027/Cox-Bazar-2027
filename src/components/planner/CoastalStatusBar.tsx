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
  Moon,
  Sun,
  Sunrise,
  Sunset,
  Thermometer,
} from "lucide-react";
import type { Locale } from "@/types/trip";
import { cn, toLocaleDigits } from "@/lib/utils";

export interface CoastalInfoCopy {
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
          // Keep existing cached weather if a background refresh fails intermittently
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

  const isLoading = !weatherState || weatherState.destination !== destination;
  const isError = !isLoading && weatherState.status === "error";
  const weatherConditionKey = resolveWeatherConditionKey(weatherState?.weatherCode ?? null);
  const weatherIsDay = weatherState?.isDay ?? true;

  return (
    <aside
      aria-label={`${dhaka.dayDate} · ${copy.todayWeather}`}
      className={cn(
        "pointer-events-none fixed inset-x-3 bottom-2 z-20 flex items-center justify-between gap-3 select-none md:inset-x-auto md:top-13 md:right-5 md:bottom-auto md:flex-col md:items-end md:gap-1 lg:right-7 xl:right-8",
        "[text-shadow:0_1px_10px_rgba(3,16,30,0.78),0_1px_3px_rgba(3,16,30,0.62)]",
        className
      )}
    >
      {/* Extreme Top-Right Date, Time & Bangladesh Time-of-Day */}
      <div className="flex flex-col items-start md:items-end">
        <div className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-white/95 sm:text-xs">
          <TimePeriodIcon
            period={dhaka.period}
            className="h-3.5 w-3.5 shrink-0 text-[#FDE68A] dark:text-[#BAE6FD]"
          />
          <span>{periodLabel}</span>
          <span aria-hidden="true" className="text-white/45">
            ·
          </span>
          <span className="text-white/90">{dhaka.dayDate}</span>
        </div>
        <div className="mt-0.5 flex items-baseline gap-1.5">
          <time className="text-sm font-semibold tabular-nums tracking-tight text-white sm:text-[15px]">
            {dhaka.time}
          </time>
          <span className="text-[10px] font-semibold tracking-wider text-[#BAE6FD]/90 uppercase">
            {copy.timezoneNote}
          </span>
        </div>
      </div>

      {/* Compact Today's Coastal Weather */}
      <div className="flex flex-col items-end text-right">
        <span className="text-[10px] font-medium tracking-wide text-[#BAE6FD]/90">
          {copy.todayWeather}
        </span>

        {isLoading ? (
          <span className="mt-0.5 text-[11px] text-white/75">{copy.loadingWeather}</span>
        ) : isError || weatherState.temperatureC === null ? (
          <span className="mt-0.5 text-[11px] text-white/75">{copy.weatherUnavailable}</span>
        ) : (
          <div className="mt-0.5 flex items-center justify-end gap-1.5 text-xs text-white/95">
            <WeatherConditionIcon
              condition={weatherConditionKey}
              isDay={weatherIsDay}
              className="h-3.5 w-3.5 shrink-0 text-[#E0F2FE]"
            />
            <span className="font-semibold tabular-nums">
              {toLocaleDigits(String(weatherState.temperatureC), locale)}°C
            </span>
            <span className="text-white/85">{copy.weatherConditions[weatherConditionKey]}</span>
            {weatherState.feelsLikeC !== null && (
              <span className="hidden items-center gap-0.5 text-[10.5px] text-white/70 lg:inline-flex">
                <span aria-hidden="true">·</span>
                <Thermometer className="h-2.5 w-2.5 text-[#BAE6FD]/80" />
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
