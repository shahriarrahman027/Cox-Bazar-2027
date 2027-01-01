"use client";

import React from "react";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "next-themes";
import { LocaleProvider } from "@/hooks/useLocale";
import { TripsProvider } from "@/hooks/useTrips";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <LocaleProvider>
        <TripsProvider>
          <MotionConfig reducedMotion="user">{children}</MotionConfig>
        </TripsProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
