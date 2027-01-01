"use client";

import React, { useEffect, useRef } from "react";

interface OceanDepthBackdropProps {
  /** Active depth index: 0 (0m Surface) -> 1 (-12m Shallow) -> 2 (-45m Deep) -> 3 (-120m Abyss) */
  stepIndex: number;
  /** Navigation direction: 1 (dive deeper) or -1 (swim back up) */
  direction: 1 | -1;
  reducedMotion: boolean;
}

interface WaterParticle {
  x: number; // normalized 0..1
  worldY: number; // 0..2700 ocean world units
  z: number; // parallax depth factor 0.4..1.25
  size: number;
  alpha: number;
  vy: number;
  vx: number;
  kind: "snow" | "bubble" | "biolum";
  phase: number;
}

interface OceanFish {
  x: number; // normalized -0.15..1.15
  worldY: number; // anchored world depth
  z: number;
  scale: number;
  speed: number; // normalized units/sec (+ right, - left)
  phase: number;
  opacity: number;
}

interface ExhaustBubble {
  x: number; // screen/world fractional x
  worldY: number;
  r: number;
  vy: number;
  vx: number;
  life: number;
  maxLife: number;
}

const TOTAL_WORLD_HEIGHT = 2500;
const STEP_DEPTH_WORLD_Y = [150, 760, 1460, 2140] as const;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerpColor(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): string {
  const k = clamp(t, 0, 1);
  const r = Math.round(lerp(c1[0], c2[0], k));
  const g = Math.round(lerp(c1[1], c2[1], k));
  const b = Math.round(lerp(c1[2], c2[2], k));
  return `rgb(${r}, ${g}, ${b})`;
}

// Color stops calibrated to real Beer-Lambert seawater absorption (red absorbs first -> slate-teal -> deep blue -> abyss)
function sampleWaterTopColor(depthNorm: number): string {
  if (depthNorm < 0.34) {
    return lerpColor([20, 82, 102], [22, 92, 118], depthNorm / 0.34);
  }
  if (depthNorm < 0.68) {
    return lerpColor([22, 92, 118], [10, 44, 72], (depthNorm - 0.34) / 0.34);
  }
  return lerpColor([10, 44, 72], [3, 13, 25], (depthNorm - 0.68) / 0.32);
}

function sampleWaterBottomColor(depthNorm: number): string {
  if (depthNorm < 0.34) {
    return lerpColor([14, 62, 82], [11, 52, 74], depthNorm / 0.34);
  }
  if (depthNorm < 0.68) {
    return lerpColor([11, 52, 74], [5, 24, 44], (depthNorm - 0.34) / 0.34);
  }
  return lerpColor([5, 24, 44], [1, 5, 11], (depthNorm - 0.68) / 0.32);
}

function createInitialParticles(): WaterParticle[] {
  const list: WaterParticle[] = [];
  // Deterministic pseudo-random helper for consistent distribution without hydration warnings
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 145; i++) {
    const wy = rand() * 2650;
    const isShallowBubble = wy < 1050 && rand() < 0.28;
    const isDeepBiolum = wy > 1680 && rand() < 0.34;
    list.push({
      x: rand(),
      worldY: wy,
      z: 0.42 + rand() * 0.85,
      size: isShallowBubble ? 1.8 + rand() * 3.4 : isDeepBiolum ? 1.6 + rand() * 2.4 : 0.9 + rand() * 2.0,
      alpha: isShallowBubble ? 0.28 + rand() * 0.32 : isDeepBiolum ? 0.35 + rand() * 0.45 : 0.16 + rand() * 0.32,
      vy: isShallowBubble ? -(14 + rand() * 22) : -(2 + rand() * 5),
      vx: (rand() - 0.5) * 0.004,
      kind: isShallowBubble ? "bubble" : isDeepBiolum ? "biolum" : "snow",
      phase: rand() * Math.PI * 2,
    });
  }
  return list;
}

function createInitialFish(): OceanFish[] {
  const list: OceanFish[] = [];
  let seed = 9187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Shallow schooling group (~620..920)
  for (let i = 0; i < 11; i++) {
    list.push({
      x: 0.05 + rand() * 0.9,
      worldY: 540 + (i % 4) * 55 + rand() * 45,
      z: 0.65 + rand() * 0.4,
      scale: 0.45 + rand() * 0.38,
      speed: (0.018 + rand() * 0.016) * (i < 6 ? 1 : -1),
      phase: rand() * Math.PI * 2,
      opacity: 0.24 + rand() * 0.22,
    });
  }

  // Pelagic mid-water group (~1220..1620)
  for (let i = 0; i < 7; i++) {
    list.push({
      x: rand(),
      worldY: 1220 + rand() * 420,
      z: 0.5 + rand() * 0.45,
      scale: 0.52 + rand() * 0.46,
      speed: (0.011 + rand() * 0.012) * (i % 2 === 0 ? -1 : 1),
      phase: rand() * Math.PI * 2,
      opacity: 0.18 + rand() * 0.16,
    });
  }

  // Sparse deep-sea dwellers (~1920..2280)
  for (let i = 0; i < 3; i++) {
    list.push({
      x: rand(),
      worldY: 1940 + rand() * 340,
      z: 0.55 + rand() * 0.25,
      scale: 0.65 + rand() * 0.35,
      speed: (0.007 + rand() * 0.006) * (i % 2 === 0 ? 1 : -1),
      phase: rand() * Math.PI * 2,
      opacity: 0.14 + rand() * 0.1,
    });
  }

  return list;
}

/**
 * Renders ONE persistent, uninterrupted underwater ocean world on a crisp HiDPI canvas.
 * The real photographic diver actively kicks, flexes along her spine, exhales regulator
 * bubbles, and descends/ascends through true world coordinates while the ocean camera follows.
 */
export function OceanDepthBackdrop({
  stepIndex,
  direction,
  reducedMotion,
}: OceanDepthBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetStepRef = useRef(stepIndex);
  const directionRef = useRef(direction);
  const reducedMotionRef = useRef(reducedMotion);
  const renderOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    targetStepRef.current = clamp(stepIndex, 0, 3);
    directionRef.current = direction;
    reducedMotionRef.current = reducedMotion;
    if (reducedMotion) {
      renderOnceRef.current?.();
    }
  }, [stepIndex, direction, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    // Load photorealistic diver matte & sunlit coastal ocean photo once
    const diverImg = new window.Image();
    diverImg.src = "/images/scuba-diver.png";
    let diverLoaded = false;
    diverImg.onload = () => {
      diverLoaded = true;
    };

    const surfacePhoto = new window.Image();
    surfacePhoto.src = "/images/ocean-surface.jpg";
    let surfaceLoaded = false;
    surfacePhoto.onload = () => {
      surfaceLoaded = true;
    };

    const particles = createInitialParticles();
    const fishes = createInitialFish();
    const exhaustBubbles: ExhaustBubble[] = [];

    // Continuous world-space physics state
    const initStep = clamp(targetStepRef.current, 0, 3);
    let diverWorldY = STEP_DEPTH_WORLD_Y[initStep];
    let diverVelY = 0;
    let cameraY = STEP_DEPTH_WORLD_Y[initStep];
    let cameraVelY = 0;
    let diverAngle = initStep === 0 ? 0.08 : 0.16;
    let simTime = 0;
    let kickPhase = 0;
    let bubbleTimer = 0;
    let lastTimestamp = performance.now();
    let rafId = 0;

    const handleResize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    const drawFish = (
      x: number,
      y: number,
      scale: number,
      speedSign: number,
      phase: number,
      opacity: number,
      depthNorm: number
    ) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(speedSign * scale, scale);
      const wag = Math.sin(phase) * 3.8;
      const tailWag = Math.sin(phase - 0.9) * 6.5;

      // Color attenuates naturally with water depth
      const fill =
        depthNorm < 0.45
          ? `rgba(10, 44, 62, ${opacity})`
          : depthNorm < 0.75
            ? `rgba(7, 29, 48, ${opacity * 0.92})`
            : `rgba(4, 15, 28, ${opacity * 0.85})`;

      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.quadraticCurveTo(10, -8, -6, -5 + wag * 0.25);
      ctx.quadraticCurveTo(-18, -2 + wag * 0.5, -24, -1 + tailWag * 0.45);
      ctx.lineTo(-33, -7 + tailWag);
      ctx.lineTo(-29, tailWag * 0.75);
      ctx.lineTo(-34, 7 + tailWag);
      ctx.lineTo(-24, 2 + tailWag * 0.45);
      ctx.quadraticCurveTo(-16, 4 + wag * 0.4, -5, 6 + wag * 0.2);
      ctx.quadraticCurveTo(11, 8, 22, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle dorsal light catch in sunlit upper water
      if (depthNorm < 0.5) {
        ctx.strokeStyle = `rgba(186, 224, 238, ${opacity * 0.35})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(18, -1.5);
        ctx.quadraticCurveTo(6, -6.5, -8, -4 + wag * 0.2);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawArticulatedDiver = (
      screenX: number,
      screenY: number,
      diverWidth: number,
      angle: number,
      phase: number,
      depthNorm: number
    ) => {
      if (!diverLoaded || diverImg.naturalWidth === 0) return;

      const aspect = diverImg.naturalHeight / diverImg.naturalWidth;
      const diverHeight = diverWidth * aspect;

      ctx.save();
      ctx.translate(screenX, screenY);
      ctx.rotate(angle);

      // Underwater flashlight/headlamp glow in deeper zones (depths 2 -> 3)
      if (depthNorm > 0.48) {
        const beamStrength = clamp((depthNorm - 0.48) / 0.48, 0, 1) * 0.34;
        const maskX = diverWidth * 0.42;
        const maskY = -diverHeight * 0.14;
        const beamGrad = ctx.createRadialGradient(
          maskX,
          maskY,
          4,
          maskX + diverWidth * 0.9,
          maskY + diverHeight * 0.08,
          diverWidth * 1.15
        );
        beamGrad.addColorStop(0, `rgba(218, 240, 248, ${beamStrength})`);
        beamGrad.addColorStop(0.45, `rgba(162, 212, 230, ${beamStrength * 0.32})`);
        beamGrad.addColorStop(1, "rgba(162, 212, 230, 0)");
        ctx.save();
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(maskX, maskY);
        ctx.lineTo(maskX + diverWidth * 1.35, maskY - diverHeight * 0.42);
        ctx.lineTo(maskX + diverWidth * 1.35, maskY + diverHeight * 0.52);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Draw articulated diver by smoothly flexing overlapping horizontal spine strips:
      // Head & tank (nx: 0.48..1.0) remain stable while hips -> knees -> fins (nx: 0..0.48)
      // execute a continuous traveling swimming wave! Plus gentle forearm stroke sway.
      const slices = 30;
      const srcW = diverImg.naturalWidth;
      const srcH = diverImg.naturalHeight;
      const sliceSrcW = srcW / slices;
      const sliceDstW = diverWidth / slices;

      for (let i = 0; i < slices; i++) {
        const nx = (i + 0.5) / slices; // 0 = fin tips, 1 = mask/head
        // Natural full-body swimming undulation propagating softly from torso (0.72) to fin tips (0.0)
        const waveWeight = nx < 0.72 ? Math.pow((0.72 - nx) / 0.72, 1.55) : 0;
        const spineWaveY =
          waveWeight * diverHeight * 0.145 * Math.sin(phase - (0.72 - nx) * 3.4);

        // Subtle counter-buoyancy micro-lift
        const torsoBreathY = Math.sin(phase * 0.5) * diverHeight * 0.015;
        const dy = spineWaveY + torsoBreathY;

        const sx = i * sliceSrcW;
        const sw = i === slices - 1 ? srcW - sx : sliceSrcW + 0.7;
        const dx = -diverWidth * 0.5 + i * sliceDstW;
        const dw = sliceDstW + 0.75;

        ctx.drawImage(
          diverImg,
          sx,
          0,
          sw,
          srcH,
          dx,
          -diverHeight * 0.5 + dy,
          dw,
          diverHeight
        );
      }

      // Realistic Beer-Lambert optical seawater tint glaze over the diver as she goes deeper
      if (depthNorm > 0.16) {
        const waterGlazeAlpha = clamp((depthNorm - 0.16) * 0.52, 0, 0.54);
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle =
          depthNorm < 0.62
            ? `rgba(14, 66, 90, ${waterGlazeAlpha})`
            : `rgba(4, 22, 40, ${waterGlazeAlpha})`;
        ctx.fillRect(
          -diverWidth * 0.55,
          -diverHeight * 0.65,
          diverWidth * 1.1,
          diverHeight * 1.3
        );
        ctx.globalCompositeOperation = "source-over";
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      const isReduced = reducedMotionRef.current;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w <= 0 || h <= 0) {
        if (!isReduced) rafId = requestAnimationFrame(tick);
        return;
      }

      const targetY = STEP_DEPTH_WORLD_Y[targetStepRef.current];

      if (isReduced) {
        diverWorldY = targetY;
        cameraY = targetY;
        diverVelY = 0;
        cameraVelY = 0;
        diverAngle = targetStepRef.current === 0 ? 0.08 : 0.16;
      } else {
        simTime += dt;

        // 1. Diver spring physics (kicks briskly toward next depth)
        const diverForce = (targetY - diverWorldY) * 14.5 - diverVelY * 6.2;
        diverVelY += diverForce * dt;
        diverWorldY += diverVelY * dt;

        // 2. Camera spring chases diver slightly behind so diver visibly leads downward/upward
        const cameraForce = (diverWorldY - cameraY) * 8.2 - cameraVelY * 5.0;
        cameraVelY += cameraForce * dt;
        cameraY += cameraVelY * dt;

        // 3. Natural pitch angle derived directly from swimming velocity
        const settledPitch = targetY < 260 ? 0.08 : 0.17;
        const speedPitch = clamp(diverVelY / 420, -0.58, 0.54);
        diverAngle = lerp(diverAngle, settledPitch + speedPitch, clamp(dt * 8, 0, 1));

        // 4. Kick speed increases naturally during active descents or ascents
        const kickEffort = clamp(Math.abs(diverVelY) / 170, 0, 2.2);
        kickPhase += dt * (3.1 + kickEffort * 3.8);

        // 5. Regulator exhaled micro-bubbles emitted in world coordinates
        bubbleTimer += dt * (1 + kickEffort * 1.4);
        if (bubbleTimer > 0.24) {
          bubbleTimer = 0;
          const diverSizeW = w < 640 ? 155 : w < 1024 ? 210 : 250;
          const diverAnchorX = w < 640 ? w * 0.24 : w < 1024 ? w * 0.22 : w * 0.21;
          const regX = diverAnchorX + Math.cos(diverAngle) * (diverSizeW * 0.42);
          const regWorldY =
            diverWorldY + Math.sin(diverAngle) * (diverSizeW * 0.42);
          exhaustBubbles.push({
            x: regX / w,
            worldY: regWorldY,
            r: 1.6 + (exhaustBubbles.length % 3) * 0.9,
            vy: -(48 + (exhaustBubbles.length % 4) * 14),
            vx: 0.004 * Math.sin(simTime * 2),
            life: 0,
            maxLife: 4.5,
          });
          if (exhaustBubbles.length > 24) {
            exhaustBubbles.shift();
          }
        }
      }

      const depthNorm = clamp(cameraY / TOTAL_WORLD_HEIGHT, 0, 1);

      // Viewport world offset: cameraY stays anchored around 44% of screen height
      const viewTopWorldY = cameraY - h * 0.44;

      // 1. Continuous Seawater Depth Gradient Canvas
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, sampleWaterTopColor(depthNorm));
      bgGrad.addColorStop(1, sampleWaterBottomColor(depthNorm));
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Real Ocean Surface Photo anchored at surface (y=0 when cameraY=150) receding overhead on dive
      const surfaceTopScreenY = STEP_DEPTH_WORLD_Y[0] - cameraY;
      const surfaceH = Math.max(h * 0.92, 620);
      if (surfaceTopScreenY + surfaceH > -40 && surfaceLoaded && surfacePhoto.naturalWidth > 0) {
        ctx.save();
        const surfaceAlpha = clamp(1 - depthNorm * 1.4, 0, 0.92);
        ctx.globalAlpha = surfaceAlpha;
        // Draw photographic ocean surface cover-scaled
        const imgAspect = surfacePhoto.naturalWidth / surfacePhoto.naturalHeight;
        const boxAspect = w / surfaceH;
        let dw = w;
        let dh = surfaceH;
        let dx = 0;
        let dy = surfaceTopScreenY;
        if (boxAspect > imgAspect) {
          dh = w / imgAspect;
          dy = surfaceTopScreenY - (dh - surfaceH) * 0.5;
        } else {
          dw = surfaceH * imgAspect;
          dx = (w - dw) * 0.5;
        }
        ctx.drawImage(surfacePhoto, dx, dy, dw, dh);

        // Feather bottom of surface photo naturally into continuous seawater column
        const fadeMask = ctx.createLinearGradient(
          0,
          surfaceTopScreenY + surfaceH * 0.45,
          0,
          surfaceTopScreenY + surfaceH
        );
        fadeMask.addColorStop(0, "rgba(18, 72, 92, 0)");
        fadeMask.addColorStop(1, sampleWaterTopColor(depthNorm));
        ctx.globalAlpha = 1;
        ctx.fillStyle = fadeMask;
        ctx.fillRect(
          0,
          surfaceTopScreenY + surfaceH * 0.45,
          w,
          surfaceH * 0.56
        );
        ctx.restore();
      }

      // 3. Natural Sunlight Rays anchored to the receding overhead ocean surface
      const rayStrength = clamp(1 - depthNorm * 1.25, 0, 1);
      if (rayStrength > 0.02) {
        const sunOriginY = Math.min(80, Math.max(-220, 140 - viewTopWorldY));
        const rayCount = 5;
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        for (let r = 0; r < rayCount; r++) {
          const baseX = w * (0.15 + r * 0.17) + Math.sin(simTime * 0.45 + r) * 24;
          const beamWidthTop = 36 + (r % 2) * 26;
          const beamWidthBottom = 150 + r * 28;
          const beamLen = h * (0.95 - depthNorm * 0.35);
          const alpha = (0.085 - r * 0.008) * rayStrength;
          const grad = ctx.createLinearGradient(baseX, sunOriginY, baseX + 90, sunOriginY + beamLen);
          grad.addColorStop(0, `rgba(255, 250, 236, ${alpha * 1.3})`);
          grad.addColorStop(0.5, `rgba(202, 232, 242, ${alpha * 0.45})`);
          grad.addColorStop(1, "rgba(160, 210, 230, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(baseX - beamWidthTop * 0.5, sunOriginY);
          ctx.lineTo(baseX + beamWidthTop * 0.5, sunOriginY);
          ctx.lineTo(baseX + 110 + beamWidthBottom * 0.5, sunOriginY + beamLen);
          ctx.lineTo(baseX + 110 - beamWidthBottom * 0.5, sunOriginY + beamLen);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Persistent Ocean Fish at true world depths
      for (const f of fishes) {
        if (!isReduced) {
          f.x += f.speed * dt;
          if (f.x > 1.15) f.x = -0.15;
          if (f.x < -0.15) f.x = 1.15;
        }
        const screenY = (f.worldY - cameraY) * f.z + h * 0.44;
        if (screenY < -60 || screenY > h + 60) continue;
        drawFish(
          f.x * w,
          screenY,
          f.scale * (w < 640 ? 0.8 : 1),
          f.speed >= 0 ? 1 : -1,
          simTime * 5.2 + f.phase,
          f.opacity,
          depthNorm
        );
      }

      // 5. Continuous Floating Plankton, Bubbles & Deep-Sea Bioluminescent Organisms
      for (const p of particles) {
        if (!isReduced) {
          p.worldY += p.vy * dt;
          p.x += p.vx * dt;
          if (p.kind === "bubble" && p.worldY < 180) p.worldY = 1040;
          if (p.x < 0) p.x += 1;
          if (p.x > 1) p.x -= 1;
        }

        const screenY = (p.worldY - cameraY) * p.z + h * 0.44;
        if (screenY < -20 || screenY > h + 20) continue;
        const px = p.x * w + Math.sin(simTime * 0.8 + p.phase) * (p.kind === "bubble" ? 6 : 3);

        if (p.kind === "bubble") {
          ctx.strokeStyle = `rgba(232, 246, 252, ${p.alpha})`;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.arc(px, screenY, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === "biolum") {
          const pulse = 0.55 + 0.45 * Math.sin(simTime * 1.4 + p.phase);
          const glowAlpha = p.alpha * pulse * clamp((depthNorm - 0.52) / 0.35, 0, 1);
          if (glowAlpha > 0.02) {
            const grad = ctx.createRadialGradient(px, screenY, 0, px, screenY, p.size * 5);
            grad.addColorStop(0, `rgba(176, 234, 238, ${glowAlpha})`);
            grad.addColorStop(0.35, `rgba(120, 206, 224, ${glowAlpha * 0.35})`);
            grad.addColorStop(1, "rgba(120, 206, 224, 0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(px, screenY, p.size * 5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = `rgba(214, 234, 244, ${p.alpha * (1 - depthNorm * 0.4)})`;
          ctx.beginPath();
          ctx.arc(px, screenY, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 6. Photorealistic Articulated Diver (physically moves through world space!)
      const diverSizeW = w < 640 ? 155 : w < 1024 ? 210 : 250;
      const diverScreenX =
        (w < 640 ? w * 0.24 : w < 1024 ? w * 0.22 : w * 0.21) +
        Math.sin(simTime * 0.7) * (isReduced ? 0 : 6);
      // Diver screen Y reflects true relative displacement (diverWorldY - cameraY) + subtle depth descent offset
      const depthStageBiasY = lerp(-h * 0.04, h * 0.08, depthNorm);
      const diverScreenY = h * 0.44 + (diverWorldY - cameraY) + depthStageBiasY;

      drawArticulatedDiver(
        diverScreenX,
        diverScreenY,
        diverSizeW,
        diverAngle,
        kickPhase,
        depthNorm
      );

      // 7. Diver Exhaled Regulator Bubbles rising naturally through world space
      for (let i = exhaustBubbles.length - 1; i >= 0; i--) {
        const b = exhaustBubbles[i];
        if (!isReduced) {
          b.life += dt;
          b.worldY += b.vy * dt;
          b.x += b.vx * dt;
        }
        if (b.life >= b.maxLife || b.worldY < 130) {
          exhaustBubbles.splice(i, 1);
          continue;
        }
        const by = h * 0.44 + (b.worldY - cameraY) + depthStageBiasY;
        const bx = b.x * w + Math.sin(b.life * 3.5) * 5;
        const fade = (1 - b.life / b.maxLife) * 0.45;
        ctx.strokeStyle = `rgba(224, 244, 252, ${fade})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(bx, by, b.r + b.life * 0.35, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 8. Soft Natural Underwater Edge Vignette
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.22, w * 0.5, h * 0.45, Math.max(w, h) * 0.8);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, `rgba(1, 7, 14, ${0.22 + depthNorm * 0.38})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      if (!isReduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    // Draw initial frame immediately and start animation loop if motion is allowed
    renderOnceRef.current = () => tick(performance.now());
    tick(performance.now());
    const onAssetLoad = () => {
      if (reducedMotionRef.current) tick(performance.now());
    };
    diverImg.addEventListener("load", onAssetLoad);
    surfacePhoto.addEventListener("load", onAssetLoad);

    return () => {
      cancelAnimationFrame(rafId);
      renderOnceRef.current = null;
      diverImg.removeEventListener("load", onAssetLoad);
      surfacePhoto.removeEventListener("load", onAssetLoad);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#020912]"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
