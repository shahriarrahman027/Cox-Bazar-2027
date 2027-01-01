import React from "react";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  label: string;
  variant?: "tentative" | "target" | "ocean";
  className?: string;
}

export function StatusBadge({
  label,
  variant = "tentative",
  className,
}: StatusBadgeProps) {
  const styles = {
    tentative:
      "border-[#E06D3B]/30 bg-[#E06D3B]/10 text-[#B84A1C] dark:border-[#F28C52]/30 dark:bg-[#F28C52]/15 dark:text-[#F9AD7F]",
    target:
      "border-[#0D9488]/30 bg-[#0D9488]/10 text-[#0A6E65] dark:border-[#2DD4BF]/30 dark:bg-[#2DD4BF]/15 dark:text-[#5EEAD4]",
    ocean:
      "border-[#0B3C5D]/20 bg-[#0B3C5D]/8 text-[#0B3C5D] dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/15 dark:text-[#7DD3FC]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        styles[variant],
        className
      )}
    >
      {label}
    </span>
  );
}
