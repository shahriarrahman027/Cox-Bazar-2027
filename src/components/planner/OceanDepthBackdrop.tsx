"use client";

import React, { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface OceanDepthBackdropProps {
  /** Active depth index: 0 (Surface) -> 1 (Shallow) -> 2 (Deep) -> 3 (Abyss) */
  stepIndex: number;
  reducedMotion: boolean;
}

interface DepthSceneConfig {
  id: string;
  videoSrc: string;
  posterSrc: string;
  alt: string;
  objectPosition: string;
  topFeather?: string;
  bottomFeather?: string;
}

const DEPTH_SCENES: DepthSceneConfig[] = [
  {
    id: "surface",
    videoSrc: "/videos/ocean-surface.mp4",
    posterSrc: "/images/ocean-surface.jpg",
    alt: "Real ocean surface with sunlight reflections and moving waves",
    objectPosition: "center center",
    bottomFeather: "linear-gradient(180deg, rgba(16,46,64,0) 0%, rgba(16,46,64,0.85) 100%)",
  },
  {
    id: "shallow",
    videoSrc: "/videos/ocean-shallow.mp4",
    posterSrc: "/images/ocean-shallow.jpg",
    alt: "Shallow underwater scene with natural sun rays and small schooling fish",
    objectPosition: "center center",
    topFeather: "linear-gradient(180deg, rgba(16,46,64,0.85) 0%, rgba(16,46,64,0) 100%)",
    bottomFeather: "linear-gradient(180deg, rgba(11,37,58,0) 0%, rgba(11,37,58,0.88) 100%)",
  },
  {
    id: "deep",
    videoSrc: "/videos/ocean-deep.mp4",
    posterSrc: "/images/ocean-deep.jpg",
    alt: "Deep pelagic blue underwater scene with schooling fish and natural light attenuation",
    objectPosition: "center center",
    topFeather: "linear-gradient(180deg, rgba(11,37,58,0.88) 0%, rgba(11,37,58,0) 100%)",
    bottomFeather: "linear-gradient(180deg, rgba(3,12,24,0) 0%, rgba(3,12,24,0.92) 100%)",
  },
  {
    id: "abyss",
    videoSrc: "/videos/ocean-abyss.mp4",
    posterSrc: "/images/ocean-abyss.jpg",
    alt: "Dark deep-sea water with drifting jellyfish and marine snow",
    objectPosition: "center 55%",
    topFeather: "linear-gradient(180deg, rgba(3,12,24,0.92) 0%, rgba(3,12,24,0) 100%)",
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

  // On desktop, keep active + adjacent clips mounted so camera transitions show live motion.
  // On smaller mobile viewports, keep active & next depth ready while relying on crisp posters elsewhere.
  const shouldMountVideo =
    !reducedMotion &&
    !videoFailed &&
    (isDesktop ? isAdjacent : index === activeStep || index === activeStep + 1);

  const parallaxOffset = reducedMotion
    ? 0
    : index < activeStep
      ? 24
      : index > activeStep
        ? -24
        : 0;

  return (
    <div className="relative h-[25%] w-full overflow-hidden bg-[#04121F]">
      <motion.div
        animate={{
          scale: reducedMotion ? 1 : isActive ? 1.02 : 1.08,
          y: parallaxOffset,
        }}
        transition={
          reducedMotion
            ? { duration: 0 }
            : { duration: 1.08, ease: [0.22, 1, 0.36, 1] }
        }
        className="relative h-full w-full will-change-transform"
      >
        {/* Crisp Photographic Poster Layer (instant paint + fallback on error / reduced motion) */}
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

        {/* Real Muted Looping Stock Underwater Footage */}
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

      {/* Seamless Inter-Scene Seam Dissolves (no visible hard horizontal cut while diving) */}
      {scene.topFeather ? (
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-28"
          style={{ backgroundImage: scene.topFeather }}
        />
      ) : null}
      {scene.bottomFeather ? (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
          style={{ backgroundImage: scene.bottomFeather }}
        />
      ) : null}
    </div>
  );
}

/**
 * Renders one continuous 400%-tall vertical underwater film column combining
 * real ocean surface, shallow sunlit reef, pelagic deep blue, and abyssal footage.
 */
export function OceanDepthBackdrop({
  stepIndex,
  reducedMotion,
}: OceanDepthBackdropProps) {
  const clampedStep = Math.max(0, Math.min(3, stepIndex));

  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia("(min-width: 768px)").matches,
    () => false
  );

  const cameraTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 1.08, ease: [0.22, 1, 0.36, 1] as const };

  // Optical light attenuation increasing naturally with ocean depth
  const depthDarkeningOpacity =
    clampedStep === 0 ? 0.14 : clampedStep === 1 ? 0.24 : clampedStep === 2 ? 0.36 : 0.44;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#020912]"
    >
      {/* Continuous 4-Scene Ocean Descent Rig */}
      <motion.div
        animate={{ y: `-${clampedStep * 25}%` }}
        transition={cameraTransition}
        className="relative h-[400%] w-full will-change-transform"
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

      {/* Gradual Light Attenuation & Wide-Angle Optical Vignette */}
      <motion.div
        animate={{ opacity: depthDarkeningOpacity }}
        transition={cameraTransition}
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 50% 44%, rgba(3,14,24,0.25) 0%, rgba(2,10,18,0.72) 68%, rgba(1,6,12,0.92) 100%)",
        }}
      />
    </div>
  );
}
