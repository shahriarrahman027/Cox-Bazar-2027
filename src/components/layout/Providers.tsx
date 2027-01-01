"use client";

import React from "react";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "next-themes";
import { LocaleProvider } from "@/hooks/useLocale";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <LocaleProvider>
        <MotionConfig reducedMotion="user">{children}</MotionConfig>
      </LocaleProvider>
    </ThemeProvider>
  );
}
