import React from "react";
import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  eyebrow: string;
  heading: string;
  subheading?: string;
  align?: "left" | "center";
  className?: string;
}

export function SectionHeader({
  eyebrow,
  heading,
  subheading,
  align = "left",
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "max-w-2xl",
        align === "center" && "mx-auto text-center",
        className
      )}
    >
      <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#0D9488] dark:text-[#2DD4BF]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#E06D3B] dark:bg-[#F28C52]" />
        {eyebrow}
      </p>
      <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#081B2E] dark:text-[#F3F7FB] sm:text-4xl">
        {heading}
      </h2>
      {subheading ? (
        <p className="mt-4 text-base leading-relaxed text-[#43566B] dark:text-[#B1C2D4] sm:text-lg">
          {subheading}
        </p>
      ) : null}
    </div>
  );
}
