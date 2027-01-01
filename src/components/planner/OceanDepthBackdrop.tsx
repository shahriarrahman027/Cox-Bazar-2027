"use client";

import React from "react";
import { motion } from "framer-motion";

interface OceanDepthBackdropProps {
  /** Active depth index: 0 (Surface) -> 1 (Shallow) -> 2 (Deep) -> 3 (Abyss) */
  stepIndex: number;
  reducedMotion: boolean;
}

interface FishSpec {
  id: string;
  top: string;
  staticLeft: string;
  direction: "right" | "left";
  size: number;
  opacity: number;
  blur?: string;
  color: string;
  duration: string;
  delay: string;
  flexDuration: string;
  variant: "slender" | "reef";
}

function FishSilhouette({
  fish,
  reducedMotion,
}: {
  fish: FishSpec;
  reducedMotion: boolean;
}) {
  const swimClass = reducedMotion
    ? ""
    : fish.direction === "right"
      ? "ocean-swim-right"
      : "ocean-swim-left";

  const height = Math.round(fish.size * 0.46);

  return (
    <div
      className={`absolute ${swimClass}`}
      style={
        {
          top: fish.top,
          left: reducedMotion ? fish.staticLeft : 0,
          opacity: fish.opacity,
          filter: fish.blur,
          "--swim-duration": fish.duration,
          "--swim-delay": fish.delay,
        } as React.CSSProperties
      }
    >
      <div
        className="ocean-fish-body"
        style={
          {
            "--flex-duration": fish.flexDuration,
          } as React.CSSProperties
        }
      >
        <svg
          width={fish.size}
          height={height}
          viewBox="0 0 64 30"
          fill="none"
          style={{
            transform: fish.direction === "left" ? "scaleX(-1)" : undefined,
          }}
        >
          {fish.variant === "slender" ? (
            <path
              d="M62 15C54 10 44 8 33 9C24 10 17 12.5 11 14L2 8.5L5.5 15L2 21.5L11 16C17 17.5 24 20 33 21C44 22 54 20 62 15Z"
              fill={fish.color}
            />
          ) : (
            <path
              d="M61 15C54 8.5 44 5 34 6C25 7 18 10.5 12 13L3 7L6.5 15L3 23L12 17C18 19.5 25 23 34 24C44 25 54 21.5 61 15Z"
              fill={fish.color}
            />
          )}
        </svg>
      </div>
    </div>
  );
}

const SURFACE_FISH: FishSpec[] = [
  {
    id: "surf-1",
    top: "84%",
    staticLeft: "22%",
    direction: "right",
    size: 20,
    opacity: 0.24,
    color: "#0C3446",
    duration: "26s",
    delay: "-9s",
    flexDuration: "0.75s",
    variant: "slender",
  },
  {
    id: "surf-2",
    top: "89%",
    staticLeft: "68%",
    direction: "left",
    size: 16,
    opacity: 0.2,
    color: "#0D3A4D",
    duration: "31s",
    delay: "-18s",
    flexDuration: "0.7s",
    variant: "slender",
  },
];

const SHALLOW_FISH: FishSpec[] = [
  // Small shallow school swimming right
  { id: "sh-s1", top: "24%", staticLeft: "18%", direction: "right", size: 22, opacity: 0.36, color: "#093244", duration: "24s", delay: "-6s", flexDuration: "0.8s", variant: "reef" },
  { id: "sh-s2", top: "27%", staticLeft: "22%", direction: "right", size: 18, opacity: 0.32, color: "#0B3A4E", duration: "24.8s", delay: "-6.6s", flexDuration: "0.75s", variant: "reef" },
  { id: "sh-s3", top: "22%", staticLeft: "24%", direction: "right", size: 15, opacity: 0.26, blur: "blur-[0.4px]", color: "#0F455C", duration: "25.4s", delay: "-7.1s", flexDuration: "0.7s", variant: "slender" },
  { id: "sh-s4", top: "29%", staticLeft: "20%", direction: "right", size: 16, opacity: 0.28, color: "#0C3B50", duration: "24.3s", delay: "-5.8s", flexDuration: "0.78s", variant: "reef" },
  // Second distant group swimming left
  { id: "sh-g1", top: "68%", staticLeft: "72%", direction: "left", size: 26, opacity: 0.32, color: "#082C3D", duration: "30s", delay: "-14s", flexDuration: "0.95s", variant: "slender" },
  { id: "sh-g2", top: "71%", staticLeft: "76%", direction: "left", size: 20, opacity: 0.26, blur: "blur-[0.5px]", color: "#0D3D52", duration: "30.8s", delay: "-14.7s", flexDuration: "0.88s", variant: "slender" },
  { id: "sh-g3", top: "65%", staticLeft: "75%", direction: "left", size: 18, opacity: 0.24, blur: "blur-[0.5px]", color: "#0F4258", duration: "31.2s", delay: "-15.2s", flexDuration: "0.85s", variant: "slender" },
  // Solitary shallow reef fish
  { id: "sh-i1", top: "48%", staticLeft: "82%", direction: "left", size: 30, opacity: 0.38, color: "#082838", duration: "27s", delay: "-20s", flexDuration: "1.05s", variant: "reef" },
  { id: "sh-i2", top: "84%", staticLeft: "36%", direction: "right", size: 24, opacity: 0.28, color: "#092D3F", duration: "34s", delay: "-22s", flexDuration: "0.95s", variant: "slender" },
];

const DEEP_FISH: FishSpec[] = [
  // Mid-water pelagic trio
  { id: "dp-s1", top: "32%", staticLeft: "26%", direction: "right", size: 28, opacity: 0.26, blur: "blur-[0.6px]", color: "#061E31", duration: "35s", delay: "-12s", flexDuration: "1.15s", variant: "slender" },
  { id: "dp-s2", top: "36%", staticLeft: "30%", direction: "right", size: 22, opacity: 0.22, blur: "blur-[0.8px]", color: "#08243A", duration: "36s", delay: "-12.9s", flexDuration: "1.05s", variant: "slender" },
  { id: "dp-s3", top: "30%", staticLeft: "29%", direction: "right", size: 19, opacity: 0.19, blur: "blur-[0.9px]", color: "#0A2A42", duration: "36.5s", delay: "-13.4s", flexDuration: "1.0s", variant: "slender" },
  // Quiet solitary deep swimmers
  { id: "dp-i1", top: "74%", staticLeft: "68%", direction: "left", size: 34, opacity: 0.24, blur: "blur-[0.7px]", color: "#051929", duration: "42s", delay: "-25s", flexDuration: "1.25s", variant: "slender" },
  { id: "dp-i2", top: "58%", staticLeft: "14%", direction: "right", size: 24, opacity: 0.2, blur: "blur-[0.8px]", color: "#072136", duration: "39s", delay: "-31s", flexDuration: "1.15s", variant: "reef" },
];

const ABYSS_FISH: FishSpec[] = [
  { id: "ab-1", top: "38%", staticLeft: "62%", direction: "left", size: 32, opacity: 0.18, blur: "blur-[1px]", color: "#03101D", duration: "48s", delay: "-19s", flexDuration: "1.45s", variant: "slender" },
  { id: "ab-2", top: "72%", staticLeft: "28%", direction: "right", size: 22, opacity: 0.15, blur: "blur-[1px]", color: "#041322", duration: "54s", delay: "-36s", flexDuration: "1.35s", variant: "slender" },
];

const SHALLOW_BUBBLES = [
  { left: "9%", top: "68%", size: 7, duration: "7.5s", delay: "-2s", drift: "9px" },
  { left: "17%", top: "82%", size: 4, duration: "8.8s", delay: "-4.2s", drift: "-6px" },
  { left: "26%", top: "58%", size: 9, duration: "8.1s", delay: "-1.6s", drift: "11px" },
  { left: "38%", top: "76%", size: 5, duration: "7.2s", delay: "-5.1s", drift: "-8px" },
  { left: "51%", top: "86%", size: 6, duration: "8.4s", delay: "-3.4s", drift: "7px" },
  { left: "63%", top: "64%", size: 4, duration: "6.9s", delay: "-2.8s", drift: "-9px" },
  { left: "74%", top: "79%", size: 8, duration: "9.2s", delay: "-6.3s", drift: "10px" },
  { left: "84%", top: "59%", size: 5, duration: "7.6s", delay: "-1.1s", drift: "-6px" },
  { left: "92%", top: "75%", size: 6, duration: "8.0s", delay: "-4.5s", drift: "8px" },
] as const;

const SHALLOW_PLANKTON = [
  { left: "12%", top: "30%", size: 2, duration: "9s", delay: "-3s", dx: "10px", dy: "-12px" },
  { left: "22%", top: "48%", size: 2.5, duration: "10s", delay: "-6s", dx: "-12px", dy: "-10px" },
  { left: "35%", top: "24%", size: 2, duration: "8.5s", delay: "-1s", dx: "8px", dy: "-14px" },
  { left: "49%", top: "40%", size: 2.5, duration: "11s", delay: "-4s", dx: "-10px", dy: "-12px" },
  { left: "64%", top: "26%", size: 2, duration: "9.4s", delay: "-7s", dx: "12px", dy: "-10px" },
  { left: "79%", top: "44%", size: 3, duration: "10.5s", delay: "-2s", dx: "-8px", dy: "-15px" },
  { left: "89%", top: "32%", size: 2, duration: "8.8s", delay: "-5s", dx: "9px", dy: "-11px" },
] as const;

const DEEP_MARINE_SNOW = [
  { left: "7%", top: "20%", size: 2, duration: "10s", delay: "-2s", dx: "10px", dy: "-14px" },
  { left: "15%", top: "56%", size: 3, duration: "12s", delay: "-6s", dx: "-11px", dy: "-16px" },
  { left: "23%", top: "38%", size: 2, duration: "9.5s", delay: "-3s", dx: "12px", dy: "-10px" },
  { left: "32%", top: "74%", size: 2.5, duration: "11.2s", delay: "-8s", dx: "-8px", dy: "-18px" },
  { left: "43%", top: "28%", size: 3, duration: "10.4s", delay: "-5s", dx: "14px", dy: "-12px" },
  { left: "53%", top: "64%", size: 2, duration: "12.5s", delay: "-1s", dx: "-12px", dy: "-15px" },
  { left: "62%", top: "46%", size: 2.5, duration: "9.8s", delay: "-7s", dx: "10px", dy: "-19px" },
  { left: "71%", top: "22%", size: 2, duration: "11.6s", delay: "-4s", dx: "-9px", dy: "-11px" },
  { left: "80%", top: "54%", size: 3, duration: "10.8s", delay: "-9s", dx: "11px", dy: "-16px" },
  { left: "87%", top: "78%", size: 2, duration: "12.2s", delay: "-6s", dx: "-14px", dy: "-13px" },
  { left: "93%", top: "36%", size: 2.5, duration: "10.2s", delay: "-3s", dx: "8px", dy: "-14px" },
  { left: "27%", top: "88%", size: 2, duration: "11.4s", delay: "-5s", dx: "12px", dy: "-12px" },
] as const;

const ABYSS_MARINE_SNOW = [
  { left: "11%", top: "22%", size: 2, duration: "13s", delay: "-4s", dx: "8px", dy: "-12px" },
  { left: "24%", top: "62%", size: 2.5, duration: "14s", delay: "-8s", dx: "-9px", dy: "-10px" },
  { left: "41%", top: "36%", size: 2, duration: "12s", delay: "-2s", dx: "7px", dy: "-14px" },
  { left: "58%", top: "74%", size: 2, duration: "15s", delay: "-9s", dx: "-8px", dy: "-12px" },
  { left: "75%", top: "28%", size: 2.5, duration: "13.5s", delay: "-5s", dx: "9px", dy: "-11px" },
  { left: "89%", top: "58%", size: 2, duration: "14.5s", delay: "-7s", dx: "-7px", dy: "-13px" },
] as const;

const SUBTLE_BIOLUM = [
  { left: "12%", top: "30%", size: 3.5, color: "rgba(186, 230, 238, 0.72)", glow: "rgba(125, 211, 224, 0.28)", duration: "5.2s", delay: "-1s" },
  { left: "21%", top: "72%", size: 4, color: "rgba(167, 226, 222, 0.65)", glow: "rgba(110, 206, 200, 0.24)", duration: "6.4s", delay: "-3.1s" },
  { left: "34%", top: "48%", size: 3, color: "rgba(191, 224, 240, 0.68)", glow: "rgba(135, 198, 232, 0.25)", duration: "5.8s", delay: "-2.2s" },
  { left: "49%", top: "24%", size: 3, color: "rgba(167, 226, 222, 0.6)", glow: "rgba(110, 206, 200, 0.22)", duration: "6.1s", delay: "-4.7s" },
  { left: "63%", top: "66%", size: 4.5, color: "rgba(186, 230, 238, 0.7)", glow: "rgba(125, 211, 224, 0.26)", duration: "6.8s", delay: "-0.8s" },
  { left: "77%", top: "40%", size: 3.5, color: "rgba(191, 224, 240, 0.64)", glow: "rgba(135, 198, 232, 0.22)", duration: "5.5s", delay: "-2.9s" },
  { left: "88%", top: "78%", size: 3, color: "rgba(167, 226, 222, 0.62)", glow: "rgba(110, 206, 200, 0.22)", duration: "6.2s", delay: "-1.9s" },
] as const;

const PARALLAX_PARTICLES = [
  { left: "14%", top: "33%", size: 8, duration: "8.2s", delay: "-2s", drift: "10px" },
  { left: "31%", top: "42%", size: 5, duration: "9.1s", delay: "-5s", drift: "-8px" },
  { left: "76%", top: "37%", size: 7, duration: "7.8s", delay: "-3s", drift: "9px" },
  { left: "87%", top: "45%", size: 5, duration: "8.6s", delay: "-6s", drift: "-10px" },
  { left: "18%", top: "61%", size: 4, duration: "10.2s", delay: "-4s", drift: "8px" },
  { left: "81%", top: "67%", size: 4, duration: "9.6s", delay: "-1s", drift: "-9px" },
] as const;

/**
 * Renders one continuous 400%-tall realistic seawater column with natural sun
 * lighting, surface waves, shallow caustics, fading deep rays, marine life,
 * and abyssal low-light plankton across all 4 depth levels.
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
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#020912]"
    >
      {/* Primary Continuous Vertical Ocean World (400% height = 4 depth zones) */}
      <motion.div
        animate={{ y: `-${clampedStep * 25}%` }}
        transition={cameraTransition}
        className="relative h-[400%] w-full will-change-transform"
        style={{
          backgroundImage:
            "linear-gradient(180deg, #D9E6EE 0%, #C7DAE4 7%, #DCE6E7 14%, #2F7688 19.5%, #1E5D73 25.5%, #17526A 37%, #114059 50%, #0C2F47 63%, #082136 75%, #041322 87%, #020912 100%)",
        }}
      >
        {/* ZONE 1 (0%–25%): Bright Natural Coastal Ocean Surface & Sunlight */}
        <div className="relative h-[25%] w-full overflow-hidden">
          {/* Natural Warm-White Coastal Sun & Atmospheric Scatter */}
          <div
            className="absolute -top-20 right-[2%] h-[420px] w-[420px] rounded-full sm:h-[520px] sm:w-[520px]"
            style={{
              backgroundImage:
                "radial-gradient(circle, rgba(255,253,246,0.92) 0%, rgba(252,240,214,0.48) 28%, rgba(242,226,196,0.16) 52%, rgba(242,226,196,0) 74%)",
            }}
          />

          {/* Natural Specular Sun-Glitter Ripples on Horizon Water */}
          <div className="ocean-sun-glint absolute right-[13%] top-[61%] h-[2px] w-36 rounded-full bg-[#FFFDF7]/80 blur-[0.8px] sm:w-56" />
          <div
            className="ocean-sun-glint absolute right-[16%] top-[64.5%] h-[1.5px] w-24 rounded-full bg-[#FDF3DC]/75 blur-[0.6px] sm:w-44"
            style={{ animationDelay: "1.2s" }}
          />
          <div
            className="ocean-sun-glint absolute right-[19%] top-[68%] h-[1.5px] w-20 rounded-full bg-white/65 blur-[0.5px] sm:w-32"
            style={{ animationDelay: "2.4s" }}
          />
          <div
            className="ocean-sun-glint absolute right-[23%] top-[72%] h-[1px] w-14 rounded-full bg-[#FDF3DC]/60 blur-[0.5px] sm:w-24"
            style={{ animationDelay: "0.7s" }}
          />

          {/* Distant Soft Horizon Swell */}
          <div className="absolute inset-x-0 bottom-[32%] h-20 overflow-hidden sm:h-28">
            <div className="ocean-wave-slow flex h-full w-[200%]">
              {[0, 1].map((idx) => (
                <svg
                  key={idx}
                  viewBox="0 0 1440 140"
                  preserveAspectRatio="none"
                  className="h-full w-1/2 shrink-0"
                >
                  <path
                    d="M0,62 C220,44 420,78 640,60 C860,42 1080,76 1280,58 C1360,52 1405,58 1440,62 L1440,140 L0,140 Z"
                    fill="rgba(53, 121, 138, 0.36)"
                  />
                </svg>
              ))}
            </div>
          </div>

          {/* Mid Coastal Wave Swell */}
          <div className="absolute inset-x-0 bottom-[18%] h-24 overflow-hidden sm:h-32">
            <div className="ocean-wave-mid flex h-full w-[200%]">
              {[0, 1].map((idx) => (
                <svg
                  key={idx}
                  viewBox="0 0 1440 160"
                  preserveAspectRatio="none"
                  className="h-full w-1/2 shrink-0"
                >
                  <path
                    d="M0,58 C180,82 380,38 580,58 C780,78 980,40 1180,58 C1300,68 1380,48 1440,58 L1440,160 L0,160 Z"
                    fill="rgba(34, 102, 122, 0.56)"
                  />
                  <path
                    d="M0,58 C180,82 380,38 580,58 C780,78 980,40 1180,58 C1300,68 1380,48 1440,58"
                    fill="none"
                    stroke="rgba(255, 252, 245, 0.28)"
                    strokeWidth="1.5"
                  />
                </svg>
              ))}
            </div>
          </div>

          {/* Primary Foreground Waterline (blends seamlessly into Shallow Water below) */}
          <div className="absolute inset-x-0 bottom-0 h-[34%] overflow-hidden">
            <div className="ocean-wave-fast flex h-full w-[200%]">
              {[0, 1].map((idx) => (
                <svg
                  key={idx}
                  viewBox="0 0 1440 220"
                  preserveAspectRatio="none"
                  className="h-full w-1/2 shrink-0"
                >
                  <defs>
                    <linearGradient id={`seaWaterline-${idx}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgba(41, 114, 132, 0.84)" />
                      <stop offset="45%" stopColor="rgba(28, 92, 114, 0.94)" />
                      <stop offset="100%" stopColor="#1E5D73" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0,52 C200,72 360,34 540,52 C720,70 900,32 1080,50 C1240,66 1360,38 1440,52 L1440,220 L0,220 Z"
                    fill={`url(#seaWaterline-${idx})`}
                  />
                  <path
                    d="M0,52 C200,72 360,34 540,52 C720,70 900,32 1080,50 C1240,66 1360,38 1440,52"
                    fill="none"
                    stroke="rgba(255, 253, 247, 0.34)"
                    strokeWidth="1.4"
                  />
                </svg>
              ))}
            </div>
          </div>

          {/* Subtle baitfish visible just beneath surface wave line */}
          {SURFACE_FISH.map((fish) => (
            <FishSilhouette
              key={fish.id}
              fish={fish}
              reducedMotion={reducedMotion}
            />
          ))}
        </div>

        {/* ZONE 2 (25%–50%): Shallow Seawater — Natural Sun Rays, Caustics & Active Fish */}
        <div className="relative h-[25%] w-full overflow-hidden">
          {/* Natural Underside Light Refraction */}
          <div
            className="absolute inset-x-0 top-0 h-36"
            style={{
              backgroundImage:
                "linear-gradient(180deg, rgba(226, 240, 244, 0.24) 0%, rgba(168, 210, 224, 0.1) 50%, rgba(23, 82, 106, 0) 100%)",
            }}
          />

          {/* Soft Natural Water Caustic Pockets Near Surface */}
          <div
            className="ocean-caustic-ray absolute left-[8%] top-[2%] h-24 w-72 rounded-full blur-2xl"
            style={{
              backgroundImage:
                "radial-gradient(ellipse, rgba(247, 244, 232, 0.16) 0%, rgba(247, 244, 232, 0) 72%)",
            }}
          />
          <div
            className="ocean-caustic-ray absolute right-[14%] top-[4%] h-28 w-80 rounded-full blur-2xl"
            style={{
              animationDelay: "2.4s",
              backgroundImage:
                "radial-gradient(ellipse, rgba(255, 251, 238, 0.18) 0%, rgba(255, 251, 238, 0) 72%)",
            }}
          />

          {/* Natural Warm-White Volumetric Sunlight Shafts */}
          <div
            className="ocean-caustic-ray absolute -top-10 left-[14%] h-[92%] w-40 origin-top"
            style={{
              backgroundImage:
                "linear-gradient(180deg, rgba(255,252,244,0.18) 0%, rgba(206,229,238,0.06) 55%, rgba(17,64,89,0) 100%)",
              clipPath: "polygon(24% 0%, 60% 0%, 100% 100%, 0% 100%)",
            }}
          />
          <div
            className="ocean-caustic-ray absolute -top-8 left-[45%] h-[95%] w-52 origin-top"
            style={{
              animationDelay: "1.9s",
              backgroundImage:
                "linear-gradient(180deg, rgba(255,251,240,0.2) 0%, rgba(196,224,234,0.06) 56%, rgba(17,64,89,0) 100%)",
              clipPath: "polygon(30% 0%, 74% 0%, 100% 100%, 6% 100%)",
            }}
          />
          <div
            className="ocean-caustic-ray absolute -top-8 right-[10%] h-[88%] w-36 origin-top"
            style={{
              animationDelay: "3.4s",
              backgroundImage:
                "linear-gradient(180deg, rgba(255,252,244,0.14) 0%, rgba(196,224,234,0.04) 54%, rgba(17,64,89,0) 100%)",
              clipPath: "polygon(20% 0%, 68% 0%, 96% 100%, 0% 100%)",
            }}
          />

          {/* Shallow Fish & Small Schools */}
          {SHALLOW_FISH.map((fish) => (
            <FishSilhouette
              key={fish.id}
              fish={fish}
              reducedMotion={reducedMotion}
            />
          ))}

          {/* Fine Micro-Bubbles */}
          {SHALLOW_BUBBLES.map((b, idx) => (
            <span
              key={idx}
              className="ocean-bubble absolute rounded-full border border-white/35 bg-white/10"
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

          {/* Sunlit Floating Plankton */}
          {SHALLOW_PLANKTON.map((p, idx) => (
            <span
              key={idx}
              className="ocean-particle absolute rounded-full bg-[#F2F7F9]/55"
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

        {/* ZONE 3 (50%–75%): Deep Blue Pelagic Water — Fading Daylight Rays & Marine Snow */}
        <div className="relative h-[25%] w-full overflow-hidden">
          {/* Cooler, Weaker Deep Sunlight Shafts */}
          <div
            className="ocean-caustic-ray absolute -top-6 left-[25%] h-[78%] w-32 opacity-45"
            style={{
              animationDelay: "1.1s",
              backgroundImage:
                "linear-gradient(180deg, rgba(198,224,236,0.12) 0%, rgba(146,188,210,0.03) 55%, rgba(8,33,54,0) 100%)",
              clipPath: "polygon(32% 0%, 66% 0%, 100% 100%, 2% 100%)",
            }}
          />
          <div
            className="ocean-caustic-ray absolute -top-6 left-[59%] h-[75%] w-36 opacity-40"
            style={{
              animationDelay: "2.9s",
              backgroundImage:
                "linear-gradient(180deg, rgba(198,224,236,0.1) 0%, rgba(146,188,210,0.03) 52%, rgba(8,33,54,0) 100%)",
              clipPath: "polygon(28% 0%, 70% 0%, 96% 100%, 6% 100%)",
            }}
          />

          {/* Moderate Pelagic Fish Silhouettes */}
          {DEEP_FISH.map((fish) => (
            <FishSilhouette
              key={fish.id}
              fish={fish}
              reducedMotion={reducedMotion}
            />
          ))}

          {/* Floating Marine Snow & Plankton */}
          {DEEP_MARINE_SNOW.map((p, idx) => (
            <span
              key={idx}
              className="ocean-particle absolute rounded-full bg-[#D9E8F0]/40"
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

        {/* ZONE 4 (75%–100%): Deep Ocean Abyss — Very Low Light & Delicate Bioluminescence */}
        <div className="relative h-[25%] w-full overflow-hidden">
          {/* Natural Deep Light Attenuation Vignette */}
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at 50% 40%, rgba(10, 34, 54, 0.14) 0%, rgba(3, 12, 22, 0.62) 70%, rgba(1, 6, 12, 0.9) 100%)",
            }}
          />

          {/* Sparse Faint Deep-Sea Fish */}
          {ABYSS_FISH.map((fish) => (
            <FishSilhouette
              key={fish.id}
              fish={fish}
              reducedMotion={reducedMotion}
            />
          ))}

          {/* Abyssal Marine Snow */}
          {ABYSS_MARINE_SNOW.map((p, idx) => (
            <span
              key={idx}
              className="ocean-particle absolute rounded-full bg-[#C7DCE8]/28"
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

          {/* Ultra-Delicate Natural Bioluminescent Plankton Specks */}
          {SUBTLE_BIOLUM.map((m, idx) => (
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
                  boxShadow: `0 0 ${m.size * 2}px ${m.size * 0.6}px ${m.glow}`,
                  "--biolum-duration": m.duration,
                  "--biolum-delay": m.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </motion.div>

      {/* Subtle Parallax Water-Suspended Particulate Plane */}
      <motion.div
        animate={{ y: `-${clampedStep * 27}%` }}
        transition={cameraTransition}
        className="absolute inset-x-0 top-0 h-[430%] w-full will-change-transform"
      >
        {PARALLAX_PARTICLES.map((b, idx) => (
          <span
            key={idx}
            className="ocean-bubble absolute rounded-full border border-white/20 bg-white/8 blur-[0.6px]"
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

      {/* Natural Underwater Optical Edge Attenuation (active below waterline) */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          opacity: clampedStep === 0 ? 0 : clampedStep === 1 ? 0.35 : 0.65,
          backgroundImage:
            "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 44%, rgba(2,10,18,0.42) 100%)",
        }}
      />
    </div>
  );
}
