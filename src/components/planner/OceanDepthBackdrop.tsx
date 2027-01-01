"use client";

import React, { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface OceanDepthBackdropProps {
  /** Active depth index: 0 (Surface) -> 1 (Shallow) -> 2 (Deep) -> 3 (Abyss) */
  stepIndex: number;
  /** Navigation direction: 1 (dive deeper) or -1 (ascend toward surface) */
  direction: 1 | -1;
  reducedMotion: boolean;
}

interface DepthSceneConfig {
  id: string;
  videoSrc: string;
  posterSrc: string;
  alt: string;
  objectPosition: string;
  topPercent: string;
  heightPercent: string;
  maskGradient: string;
}

/**
 * Overlapping real footage bands inside one 400%-height ocean column.
 * Overlapping edges + alpha masks let consecutive camera depths melt
 * continuously without hard horizontal seams.
 */
const DEPTH_SCENES: DepthSceneConfig[] = [
  {
    id: "surface",
    videoSrc: "/videos/ocean-surface.mp4",
    posterSrc: "/images/ocean-surface.jpg",
    alt: "Real ocean surface with sunlight reflections and moving waves",
    objectPosition: "center center",
    topPercent: "0%",
    heightPercent: "31%",
    maskGradient:
      "linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 66%, rgba(0,0,0,0) 100%)",
  },
  {
    id: "shallow",
    videoSrc: "/videos/ocean-shallow.mp4",
    posterSrc: "/images/ocean-shallow.jpg",
    alt: "Shallow underwater scene with natural sun rays and small schooling fish",
    objectPosition: "center center",
    topPercent: "20%",
    heightPercent: "36%",
    maskGradient:
      "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 20%, rgba(0,0,0,1) 76%, rgba(0,0,0,0) 100%)",
  },
  {
    id: "deep",
    videoSrc: "/videos/ocean-deep.mp4",
    posterSrc: "/images/ocean-deep.jpg",
    alt: "Deep pelagic blue underwater scene with schooling fish and natural light attenuation",
    objectPosition: "center center",
    topPercent: "45%",
    heightPercent: "36%",
    maskGradient:
      "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 20%, rgba(0,0,0,1) 76%, rgba(0,0,0,0) 100%)",
  },
  {
    id: "abyss",
    videoSrc: "/videos/ocean-abyss.mp4",
    posterSrc: "/images/ocean-abyss.jpg",
    alt: "Dark deep-sea water with drifting jellyfish and marine snow",
    objectPosition: "center 55%",
    topPercent: "70%",
    heightPercent: "30%",
    maskGradient:
      "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 26%, rgba(0,0,0,1) 100%)",
  },
];

function subscribeDesktop(callback: () => void): () => void {
  const mql = window.matchMedia("(min-width: 768px)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function DepthVideoScene({
  scene,
  index,
  activeStep,
  isDesktop,
  reducedMotion,
}: {
  scene: DepthSceneConfig;
  index: number;
  activeStep: number;
  isDesktop: boolean;
  reducedMotion: boolean;
}) {
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  const isActive = index === activeStep;
  const isAdjacent = Math.abs(index - activeStep) <= 1;

  const shouldMountVideo =
    !reducedMotion &&
    !videoFailed &&
    (isDesktop ? isAdjacent : index === activeStep || index === activeStep + 1);

  const parallaxOffset = reducedMotion
    ? 0
    : index < activeStep
      ? 26
      : index > activeStep
        ? -26
        : 0;

  return (
    <div
      className="absolute inset-x-0 overflow-hidden"
      style={{
        top: scene.topPercent,
        height: scene.heightPercent,
        maskImage: scene.maskGradient,
        WebkitMaskImage: scene.maskGradient,
      }}
    >
      <motion.div
        animate={{
          scale: reducedMotion ? 1 : isActive ? 1.02 : 1.08,
          y: parallaxOffset,
        }}
        transition={
          reducedMotion
            ? { duration: 0 }
            : { duration: 1.15, ease: [0.22, 1, 0.36, 1] }
        }
        className="relative h-full w-full will-change-transform"
      >
        <Image
          src={scene.posterSrc}
          alt={scene.alt}
          fill
          preload={index <= 1}
          quality={95}
          sizes="100vw"
          style={{ objectPosition: scene.objectPosition }}
          className="object-cover"
        />

        {shouldMountVideo && (
          <video
            autoPlay
            loop
            muted
            playsInline
            preload={isActive ? "auto" : "metadata"}
            poster={scene.posterSrc}
            onLoadedData={() => setVideoReady(true)}
            onCanPlay={() => setVideoReady(true)}
            onError={() => setVideoFailed(true)}
            style={{ objectPosition: scene.objectPosition }}
            className={cn(
              "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
              videoReady ? "opacity-100" : "opacity-0"
            )}
          >
            <source src={scene.videoSrc} type="video/mp4" />
          </video>
        )}
      </motion.div>
    </div>
  );
}

/**
 * Consistent backlit scuba diver character gliding smoothly through the water column,
 * pitching into dives when continuing deeper and ascending when going back.
 */
function ScubaDiver({
  stepIndex,
  direction,
  reducedMotion,
}: {
  stepIndex: number;
  direction: 1 | -1;
  reducedMotion: boolean;
}) {
  // Position diver in the sunlit water below the sky horizon on Step 1, then mid-water deeper down
  const verticalTop =
    stepIndex === 0
      ? "58%"
      : stepIndex === 1
        ? "36%"
        : stepIndex === 2
          ? "40%"
          : "44%";

  const settledPitch = stepIndex === 0 ? 6 : 12;
  const surgeY = stepIndex === 0 && direction === -1 ? -28 : direction === 1 ? 38 : -34;
  const surgeRotate = direction === 1 ? 28 : -30;
  const torchOpacity = stepIndex >= 2 ? (stepIndex === 3 ? 0.55 : 0.25) : 0;

  return (
    <motion.div
      aria-hidden="true"
      animate={{ top: verticalTop }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { duration: 1.05, ease: [0.22, 1, 0.36, 1] }
      }
      className="pointer-events-none fixed left-3 z-[5] origin-center scale-[0.68] sm:left-8 sm:scale-90 lg:left-[5%] xl:left-[8%] xl:scale-100"
    >
      {/* Subtle Dive Impulse (diver kicks ahead of camera follow) */}
      <motion.div
        key={`dive-impulse-${stepIndex}-${direction}`}
        initial={
          reducedMotion
            ? { y: 0, rotate: settledPitch }
            : { y: direction === 1 ? -18 : 22, rotate: surgeRotate }
        }
        animate={
          reducedMotion
            ? { y: 0, rotate: settledPitch }
            : {
                y: [direction === 1 ? -18 : 22, surgeY, 0],
                rotate: [surgeRotate, settledPitch + (direction === 1 ? 6 : -6), settledPitch],
              }
        }
        transition={
          reducedMotion
            ? { duration: 0 }
            : { duration: 1.1, times: [0, 0.38, 1], ease: [0.22, 1, 0.36, 1] }
        }
      >
        {/* Gentle Underwater Neutral-Buoyancy Float */}
        <motion.div
          animate={
            reducedMotion
              ? { y: 0, rotate: 0 }
              : { y: [0, -7, 0], rotate: [0, -2, 0] }
          }
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: 4.2, repeat: Infinity, ease: "easeInOut" }
          }
          className="relative"
        >
          {/* Natural water-diffused dive beam in deep & abyssal zones */}
          <div
            className="pointer-events-none absolute left-[76px] top-[14px] h-24 w-48 origin-left transition-opacity duration-700"
            style={{
              opacity: torchOpacity,
              backgroundImage:
                "linear-gradient(90deg, rgba(212,238,246,0.34) 0%, rgba(168,214,232,0.1) 48%, rgba(168,214,232,0) 100%)",
              clipPath: "polygon(0% 38%, 100% 0%, 100% 100%, 0% 52%)",
              filter: "blur(3px)",
            }}
          />

          {/* Photorealistic Backlit Diver Silhouette */}
          <svg
            width="108"
            height="64"
            viewBox="0 0 136 80"
            fill="none"
            className="drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
          >
            {/* Scuba Cylinder */}
            <rect
              x="44"
              y="18"
              width="34"
              height="12"
              rx="6"
              transform="rotate(9 44 18)"
              fill="#0C2233"
              stroke="rgba(210,232,242,0.32)"
              strokeWidth="1"
            />
            {/* Tank Valve & Regulator Hose */}
            <circle cx="80" cy="28" r="2.6" fill="#0F2D42" />
            <path
              d="M80 28 C88 26 94 27 97 32"
              stroke="rgba(190,220,234,0.35)"
              strokeWidth="1.4"
              fill="none"
            />
            {/* Head, Hood & Dive Mask */}
            <ellipse
              cx="94"
              cy="31"
              rx="9"
              ry="8"
              fill="#071624"
              stroke="rgba(210,232,242,0.28)"
              strokeWidth="0.9"
            />
            <path
              d="M99 28 L103 29.5 L102 33 L97.5 32.5 Z"
              fill="rgba(186,225,240,0.45)"
            />
            {/* Streamlined Torso & Wetsuit */}
            <path
              d="M86 35 C77 32 61 30 48 34 C44 35.5 44 42 50 44 C64 46 77 45 87 40 Z"
              fill="#071624"
              stroke="rgba(210,232,242,0.22)"
              strokeWidth="0.9"
            />
            {/* Tucked Forward Arm */}
            <path
              d="M83 41 C89 47 96 47 101 44"
              stroke="#071624"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Upper & Lower Legs + Swim Fins */}
            <path
              d="M48 38 C37 40 27 42 19 46"
              stroke="#071624"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <path
              d="M19 46 L4 52 L7 46 L19 44 Z"
              fill="#091D2E"
              stroke="rgba(210,232,242,0.2)"
              strokeWidth="0.8"
            />
            <path
              d="M50 42 C39 46 28 50 20 55"
              stroke="#05111C"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              d="M20 55 L4 63 L8 56 L20 53 Z"
              fill="#061421"
              stroke="rgba(210,232,242,0.16)"
              strokeWidth="0.8"
            />
          </svg>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/**
 * Renders one continuous 400%-tall vertical underwater film column with a
 * synchronized scuba diver descending as steps advance and ascending on Back/swipe up.
 */
export function OceanDepthBackdrop({
  stepIndex,
  direction,
  reducedMotion,
}: OceanDepthBackdropProps) {
  const clampedStep = Math.max(0, Math.min(3, stepIndex));

  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia("(min-width: 768px)").matches,
    () => false
  );

  // Camera slightly lags the diver's kick by 0.08s so the diver leads and camera follows
  const cameraTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 1.15, delay: 0.07, ease: [0.22, 1, 0.36, 1] as const };

  const depthDarkeningOpacity =
    clampedStep === 0 ? 0.14 : clampedStep === 1 ? 0.24 : clampedStep === 2 ? 0.38 : 0.48;

  const surfaceCeilingGlow =
    clampedStep === 1 ? 0.28 : clampedStep === 2 ? 0.1 : 0;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#020812]"
    >
      {/* Continuous 4-Scene Ocean Descent Rig */}
      <motion.div
        animate={{ y: `-${clampedStep * 25}%` }}
        transition={cameraTransition}
        className="relative h-[400%] w-full will-change-transform"
        style={{
          backgroundImage:
            "linear-gradient(180deg, #1E576E 0%, #154B63 28%, #0C314A 54%, #05182B 78%, #020812 100%)",
        }}
      >
        {DEPTH_SCENES.map((scene, idx) => (
          <DepthVideoScene
            key={scene.id}
            scene={scene}
            index={idx}
            activeStep={clampedStep}
            isDesktop={isDesktop}
            reducedMotion={reducedMotion}
          />
        ))}
      </motion.div>

      {/* Receding Overhead Ocean Surface Light (gets farther/fainter as depth increases) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-32 transition-opacity duration-700"
        style={{
          opacity: surfaceCeilingGlow,
          backgroundImage:
            "radial-gradient(ellipse at 50% 0%, rgba(235,247,252,0.55) 0%, rgba(162,214,232,0.18) 45%, rgba(0,0,0,0) 80%)",
        }}
      />

      {/* Consistent Scuba Diver Character */}
      <ScubaDiver
        stepIndex={clampedStep}
        direction={direction}
        reducedMotion={reducedMotion}
      />

      {/* Gradual Optical Light Attenuation & Wide-Angle Vignette */}
      <motion.div
        animate={{ opacity: depthDarkeningOpacity }}
        transition={cameraTransition}
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 50% 44%, rgba(3,14,24,0.22) 0%, rgba(2,10,18,0.72) 68%, rgba(1,6,12,0.92) 100%)",
        }}
      />
    </div>
  );
}
