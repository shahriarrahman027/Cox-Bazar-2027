"use client";

import React from "react";
import { motion } from "framer-motion";

interface OceanDepthBackdropProps {
  /** Active depth index: 0 (Surface) -> 1 (Shallow) -> 2 (Deep) -> 3 (Abyss) */
  stepIndex: number;
  reducedMotion: boolean;
}

const SHALLOW_BUBBLES = [
  { left: "8%", top: "68%", size: 10, duration: "6.5s", delay: "0s", drift: "10px" },
  { left: "16%", top: "82%", size: 6, duration: "8s", delay: "1.2s", drift: "-8px" },
  { left: "24%", top: "55%", size: 14, duration: "7.2s", delay: "0.6s", drift: "14px" },
  { left: "34%", top: "76%", size: 8, duration: "6.8s", delay: "2.1s", drift: "-10px" },
  { left: "46%", top: "85%", size: 11, duration: "7.8s", delay: "0.9s", drift: "9px" },
  { left: "58%", top: "62%", size: 7, duration: "6.2s", delay: "1.8s", drift: "-12px" },
  { left: "69%", top: "78%", size: 15, duration: "8.4s", delay: "0.3s", drift: "11px" },
  { left: "78%", top: "58%", size: 9, duration: "7.1s", delay: "2.6s", drift: "-7px" },
  { left: "87%", top: "74%", size: 12, duration: "6.9s", delay: "1.5s", drift: "12px" },
  { left: "93%", top: "86%", size: 6, duration: "7.5s", delay: "0.4s", drift: "-9px" },
] as const;

const DEEP_PARTICLES = [
  { left: "7%", top: "24%", size: 3, duration: "9s", delay: "0s", dx: "12px", dy: "-16px" },
  { left: "14%", top: "58%", size: 4, duration: "11s", delay: "1.4s", dx: "-14px", dy: "-20px" },
  { left: "22%", top: "40%", size: 2.5, duration: "8.5s", delay: "0.7s", dx: "16px", dy: "-12px" },
  { left: "31%", top: "72%", size: 3.5, duration: "10.2s", delay: "2.1s", dx: "-10px", dy: "-22px" },
  { left: "41%", top: "30%", size: 4, duration: "9.4s", delay: "1.1s", dx: "18px", dy: "-15px" },
  { left: "52%", top: "64%", size: 2.5, duration: "11.5s", delay: "0.4s", dx: "-16px", dy: "-18px" },
  { left: "61%", top: "46%", size: 3.5, duration: "8.8s", delay: "2.4s", dx: "12px", dy: "-24px" },
  { left: "70%", top: "22%", size: 3, duration: "10.6s", delay: "1.8s", dx: "-12px", dy: "-14px" },
  { left: "79%", top: "54%", size: 4.5, duration: "9.8s", delay: "0.9s", dx: "14px", dy: "-20px" },
  { left: "86%", top: "78%", size: 3, duration: "11.2s", delay: "2.9s", dx: "-18px", dy: "-16px" },
  { left: "92%", top: "36%", size: 3.5, duration: "9.2s", delay: "1.5s", dx: "10px", dy: "-18px" },
  { left: "26%", top: "86%", size: 3, duration: "10.4s", delay: "0.2s", dx: "15px", dy: "-15px" },
] as const;

const BIOLUM_MOTES = [
  { left: "10%", top: "26%", size: 6, color: "#2DD4BF", glow: "rgba(45,212,191,0.55)", duration: "4.6s", delay: "0s" },
  { left: "18%", top: "68%", size: 8, color: "#38BDF8", glow: "rgba(56,189,248,0.5)", duration: "5.4s", delay: "1.1s" },
  { left: "27%", top: "42%", size: 5, color: "#5EEAD4", glow: "rgba(94,234,212,0.55)", duration: "4.9s", delay: "2.2s" },
  { left: "35%", top: "78%", size: 7, color: "#818CF8", glow: "rgba(129,140,248,0.45)", duration: "6.1s", delay: "0.7s" },
  { left: "48%", top: "22%", size: 5, color: "#2DD4BF", glow: "rgba(45,212,191,0.5)", duration: "5.1s", delay: "1.7s" },
  { left: "58%", top: "64%", size: 9, color: "#38BDF8", glow: "rgba(56,189,248,0.52)", duration: "5.8s", delay: "0.4s" },
  { left: "67%", top: "38%", size: 6, color: "#5EEAD4", glow: "rgba(94,234,212,0.55)", duration: "4.8s", delay: "2.5s" },
  { left: "77%", top: "74%", size: 7, color: "#2DD4BF", glow: "rgba(45,212,191,0.55)", duration: "5.5s", delay: "1.4s" },
  { left: "86%", top: "48%", size: 8, color: "#818CF8", glow: "rgba(129,140,248,0.45)", duration: "6.4s", delay: "0.9s" },
  { left: "92%", top: "82%", size: 5, color: "#38BDF8", glow: "rgba(56,189,248,0.5)", duration: "5.2s", delay: "2.1s" },
] as const;

const PARALLAX_BUBBLES = [
  { left: "12%", top: "32%", size: 14, duration: "7.5s", delay: "0.2s", drift: "14px" },
  { left: "29%", top: "41%", size: 9, duration: "8.2s", delay: "1.5s", drift: "-10px" },
  { left: "74%", top: "36%", size: 12, duration: "6.8s", delay: "0.8s", drift: "12px" },
  { left: "88%", top: "44%", size: 8, duration: "7.9s", delay: "2.0s", drift: "-14px" },
  { left: "15%", top: "60%", size: 6, duration: "9.2s", delay: "0.5s", drift: "10px" },
  { left: "82%", top: "66%", size: 7, duration: "8.8s", delay: "1.9s", drift: "-12px" },
] as const;

/**
 * Renders one continuous 400%-tall vertical ocean environment and translates
 * the camera across 4 depth zones as the user steps forward or backward.
 */
export function OceanDepthBackdrop({
  stepIndex,
  reducedMotion,
}: OceanDepthBackdropProps) {
  const clampedStep = Math.max(0, Math.min(3, stepIndex));
  const cameraTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 1.05, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#020812]"
    >
      {/* Primary Continuous Vertical Ocean World (400% viewport height = 4 depth zones) */}
      <motion.div
        animate={{ y: `-${clampedStep * 25}%` }}
        transition={cameraTransition}
        className="relative h-[400%] w-full will-change-transform"
        style={{
          backgroundImage:
            "linear-gradient(180deg, #E8F6FD 0%, #BEE7F8 7.5%, #5AC5EA 14.5%, #179EC4 21%, #0E82A8 26.5%, #0D6B94 38%, #095078 50%, #073659 63%, #041F3B 75%, #031326 86%, #020914 100%)",
        }}
      >
        {/* ZONE 1 (0%–25%): Bright Ocean Surface, Sunlight & Continuous SVG Waves */}
        <div className="relative h-[25%] w-full overflow-hidden">
          {/* Warm Sunlight Radial Glow */}
          <div
            className="absolute -top-24 right-[-6%] h-[420px] w-[420px] rounded-full opacity-90 blur-2xl sm:h-[540px] sm:w-[540px]"
            style={{
              backgroundImage:
                "radial-gradient(circle, rgba(255,244,209,0.95) 0%, rgba(255,225,158,0.52) 38%, rgba(255,225,158,0) 72%)",
            }}
          />

          {/* Horizontal Sunlit Water Sparkles */}
          <div className="ocean-sun-glint absolute right-[12%] top-[53%] h-1.5 w-44 rounded-full bg-white/75 blur-[2px] sm:w-72" />
          <div className="ocean-sun-glint absolute right-[16%] top-[58%] h-1 w-32 rounded-full bg-[#FEF08A]/70 blur-[1px] sm:w-52" />
          <div className="ocean-sun-glint absolute right-[20%] top-[63%] h-1 w-20 rounded-full bg-white/60 blur-[1px] sm:w-36" />

          {/* Back Translucent Wave Layer */}
          <div className="absolute inset-x-0 bottom-[28%] h-24 overflow-hidden sm:h-32">
            <div className="ocean-wave-slow flex h-full w-[200%]">
              {[0, 1].map((idx) => (
                <svg
                  key={idx}
                  viewBox="0 0 1440 160"
                  preserveAspectRatio="none"
                  className="h-full w-1/2 shrink-0"
                >
                  <path
                    d="M0,74 C180,26 360,118 540,72 C720,26 900,116 1080,70 C1260,26 1350,96 1440,68 L1440,160 L0,160 Z"
                    fill="rgba(255, 255, 255, 0.34)"
                  />
                </svg>
              ))}
            </div>
          </div>

          {/* Front Primary Ocean Waterline Wave (fills seamlessly into Shallow Water below) */}
          <div className="absolute inset-x-0 bottom-0 h-[36%] overflow-hidden">
            <div className="ocean-wave-fast flex h-full w-[200%]">
              {[0, 1].map((idx) => (
                <svg
                  key={idx}
                  viewBox="0 0 1440 220"
                  preserveAspectRatio="none"
                  className="h-full w-1/2 shrink-0"
                >
                  <path
                    d="M0,56 C160,98 320,16 480,54 C640,92 800,18 960,56 C1120,94 1280,20 1440,56 L1440,220 L0,220 Z"
                    fill={`url(#surfaceWaterFill-${idx})`}
                  />
                  <path
                    d="M0,56 C160,98 320,16 480,54 C640,92 800,18 960,56 C1120,94 1280,20 1440,56"
                    fill="none"
                    stroke="rgba(255,255,255,0.68)"
                    strokeWidth="3.5"
                  />
                  <defs>
                    <linearGradient id={`surfaceWaterFill-${idx}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgba(34, 193, 219, 0.72)" />
                      <stop offset="55%" stopColor="rgba(16, 146, 184, 0.9)" />
                      <stop offset="100%" stopColor="#0E82A8" />
                    </linearGradient>
                  </defs>
                </svg>
              ))}
            </div>
          </div>
        </div>

        {/* ZONE 2 (25%–50%): Below Waterline — Shallow Turquoise Water, Surface Caustics & Bubbles */}
        <div className="relative h-[25%] w-full overflow-hidden">
          {/* Shimmering underside of the sunlit waterline seen from below */}
          <div
            className="absolute inset-x-0 top-0 h-28 opacity-80"
            style={{
              backgroundImage:
                "linear-gradient(180deg, rgba(165, 243, 252, 0.34) 0%, rgba(56, 189, 248, 0.14) 55%, rgba(14, 130, 168, 0) 100%)",
            }}
          />

          {/* Shallow Diagonal Sunbeams */}
          <div
            className="ocean-caustic-ray absolute -top-12 left-[14%] h-[92%] w-36 origin-top"
            style={{
              backgroundImage:
                "linear-gradient(180deg, rgba(186,230,253,0.34) 0%, rgba(56,189,248,0.1) 60%, rgba(14,116,144,0) 100%)",
              clipPath: "polygon(22% 0%, 62% 0%, 100% 100%, 0% 100%)",
            }}
          />
          <div
            className="ocean-caustic-ray absolute -top-10 left-[44%] h-[96%] w-48 origin-top"
            style={{
              animationDelay: "1.8s",
              backgroundImage:
                "linear-gradient(180deg, rgba(224,242,254,0.36) 0%, rgba(45,212,191,0.1) 58%, rgba(14,116,144,0) 100%)",
              clipPath: "polygon(28% 0%, 72% 0%, 100% 100%, 4% 100%)",
            }}
          />
          <div
            className="ocean-caustic-ray absolute -top-8 right-[12%] h-[88%] w-32 origin-top"
            style={{
              animationDelay: "3.2s",
              backgroundImage:
                "linear-gradient(180deg, rgba(186,230,253,0.28) 0%, rgba(56,189,248,0.08) 55%, rgba(14,116,144,0) 100%)",
              clipPath: "polygon(18% 0%, 68% 0%, 96% 100%, 0% 100%)",
            }}
          />

          {/* Shallow Bubbles */}
          {SHALLOW_BUBBLES.map((b, idx) => (
            <span
              key={idx}
              className="ocean-bubble absolute rounded-full border border-white/45 bg-white/15"
              style={
                {
                  left: b.left,
                  top: b.top,
                  width: b.size,
                  height: b.size,
                  "--bubble-duration": b.duration,
                  "--bubble-delay": b.delay,
                  "--bubble-drift": b.drift,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        {/* ZONE 3 (50%–75%): Deep Blue Water, Fading Light Rays & Suspended Particles */}
        <div className="relative h-[25%] w-full overflow-hidden">
          {/* Deeper, narrower volumetric light rays */}
          <div
            className="ocean-caustic-ray absolute -top-8 left-[24%] h-[85%] w-28 opacity-55"
            style={{
              animationDelay: "0.9s",
              backgroundImage:
                "linear-gradient(180deg, rgba(125,211,252,0.2) 0%, rgba(56,189,248,0.06) 55%, rgba(4,31,59,0) 100%)",
              clipPath: "polygon(30% 0%, 65% 0%, 100% 100%, 0% 100%)",
            }}
          />
          <div
            className="ocean-caustic-ray absolute -top-8 left-[58%] h-[82%] w-32 opacity-50"
            style={{
              animationDelay: "2.7s",
              backgroundImage:
                "linear-gradient(180deg, rgba(94,234,212,0.18) 0%, rgba(56,189,248,0.05) 55%, rgba(4,31,59,0) 100%)",
              clipPath: "polygon(28% 0%, 70% 0%, 96% 100%, 6% 100%)",
            }}
          />

          {/* Floating Marine Snow / Micro Particles */}
          {DEEP_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="ocean-particle absolute rounded-full bg-[#BAE6FD]/65"
              style={
                {
                  left: p.left,
                  top: p.top,
                  width: p.size,
                  height: p.size,
                  "--particle-duration": p.duration,
                  "--particle-delay": p.delay,
                  "--particle-dx": p.dx,
                  "--particle-dy": p.dy,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        {/* ZONE 4 (75%–100%): Deep Ocean Abyss, Very Low Light & Subtle Bioluminescence */}
        <div className="relative h-[25%] w-full overflow-hidden">
          {/* Very low ambient abyssal depth vignette */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at 50% 45%, rgba(13, 148, 136, 0.08) 0%, rgba(2, 9, 20, 0.65) 70%, rgba(1, 5, 12, 0.92) 100%)",
            }}
          />

          {/* Subtle Bioluminescent Motes */}
          {BIOLUM_MOTES.map((m, idx) => (
            <span
              key={idx}
              className="ocean-biolum absolute rounded-full"
              style={
                {
                  left: m.left,
                  top: m.top,
                  width: m.size,
                  height: m.size,
                  backgroundColor: m.color,
                  boxShadow: `0 0 ${m.size * 3}px ${m.size}px ${m.glow}`,
                  "--biolum-duration": m.duration,
                  "--biolum-delay": m.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </motion.div>

      {/* Secondary Foreground Parallax Particle Layer (shifts slightly faster for depth) */}
      <motion.div
        animate={{ y: `-${clampedStep * 27}%` }}
        transition={cameraTransition}
        className="absolute inset-x-0 top-0 h-[430%] w-full will-change-transform"
      >
        {PARALLAX_BUBBLES.map((b, idx) => (
          <span
            key={idx}
            className="ocean-bubble absolute rounded-full border border-white/25 bg-white/10 blur-[0.5px]"
            style={
              {
                left: b.left,
                top: b.top,
                width: b.size,
                height: b.size,
                "--bubble-duration": b.duration,
                "--bubble-delay": b.delay,
                "--bubble-drift": b.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </motion.div>
    </div>
  );
}
