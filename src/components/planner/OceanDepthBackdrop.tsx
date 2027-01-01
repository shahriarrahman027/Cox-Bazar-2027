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
 * Consistent photorealistic human scuba diver integrated with depth-adaptive
 * seawater lighting, subtle dive beam in deep zones, downward dive on Continue,
 * and upward swim on Back / upward swipe.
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
  const verticalTop =
    stepIndex === 0
      ? "58%"
      : stepIndex === 1
        ? "37%"
        : stepIndex === 2
          ? "41%"
          : "45%";

  const settledPitch = stepIndex === 0 ? 5 : 10;
  const surgeY = stepIndex === 0 && direction === -1 ? -26 : direction === 1 ? 38 : -34;
  const surgeRotate = direction === 1 ? 30 : -32;
  const torchOpacity = stepIndex >= 2 ? (stepIndex === 3 ? 0.52 : 0.22) : 0;

  // Progressive optical color/brightness attenuation matching seawater absorption per depth
  const depthFilter =
    stepIndex === 0
      ? "brightness(0.98) contrast(1.04) saturate(0.92)"
      : stepIndex === 1
        ? "brightness(0.86) contrast(1.02) saturate(0.74) sepia(0.08) hue-rotate(165deg)"
        : stepIndex === 2
          ? "brightness(0.62) contrast(0.96) saturate(0.62) sepia(0.18) hue-rotate(172deg)"
          : "brightness(0.4) contrast(1.05) saturate(0.45) sepia(0.24) hue-rotate(175deg)";

  return (
    <motion.div
      aria-hidden="true"
      animate={{ top: verticalTop }}
      transition={
        reducedMotion
          ? { duration: 0 }
          : { duration: 1.05, ease: [0.22, 1, 0.36, 1] }
      }
      className="pointer-events-none fixed left-1 z-[5] w-[150px] origin-center sm:left-5 sm:w-[205px] lg:left-[3%] lg:w-[235px] xl:left-[6%] xl:w-[255px]"
    >
      {/* Dive / Ascent Thrust Motion */}
      <motion.div
        key={`dive-impulse-${stepIndex}-${direction}`}
        initial={
          reducedMotion
            ? { x: 0, y: 0, rotate: settledPitch }
            : { x: 0, y: direction === 1 ? -16 : 20, rotate: surgeRotate }
        }
        animate={
          reducedMotion
            ? { x: 0, y: 0, rotate: settledPitch }
            : {
                x: [0, 12, 0],
                y: [direction === 1 ? -16 : 20, surgeY, 0],
                rotate: [surgeRotate, settledPitch + (direction === 1 ? 6 : -6), settledPitch],
              }
        }
        transition={
          reducedMotion
            ? { duration: 0 }
            : { duration: 1.1, times: [0, 0.38, 1], ease: [0.22, 1, 0.36, 1] }
        }
      >
        {/* Subtle Buoyancy Float & Natural Water Refraction */}
        <motion.div
          animate={
            reducedMotion
              ? { y: 0, rotate: 0, scaleY: 1 }
              : { y: [0, -7, 0], rotate: [0, -1.8, 0], scaleY: [1, 1.015, 1] }
          }
          transition={
            reducedMotion
              ? { duration: 0 }
              : { duration: 4.4, repeat: Infinity, ease: "easeInOut" }
          }
          className="relative"
        >
          {/* Diffused Underwater Dive Beam in Deep & Abyssal Stages */}
          <div
            className="pointer-events-none absolute left-[82%] top-[24%] h-24 w-44 origin-left transition-opacity duration-700 sm:w-56"
            style={{
              opacity: torchOpacity,
              backgroundImage:
                "linear-gradient(90deg, rgba(214,238,246,0.34) 0%, rgba(166,214,232,0.1) 50%, rgba(166,214,232,0) 100%)",
              clipPath: "polygon(0% 36%, 100% 0%, 100% 100%, 0% 54%)",
              filter: "blur(4px)",
            }}
          />

          {/* Photorealistic Human Scuba Diver */}
          <div
            className="relative w-full transition-[filter] duration-700"
            style={{
              filter: `${depthFilter} drop-shadow(0 10px 18px rgba(1, 8, 16, 0.45))`,
            }}
          >
            <Image
              src="/images/scuba-diver.png"
              alt="Human scuba diver gliding underwater"
              width={640}
              height={304}
              preload
              sizes="(max-width: 640px) 150px, (max-width: 1024px) 205px, 255px"
              className="h-auto w-full object-contain select-none"
            />
          </div>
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
