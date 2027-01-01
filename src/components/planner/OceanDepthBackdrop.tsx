"use client";

import React, { useEffect, useRef } from "react";
import { drawRiggedFreediver } from "@/components/planner/freediverRig";

interface OceanDepthBackdropProps {
  /** Active depth index: 0 (0m Surface) -> 1 (-12m Shallow) -> 2 (-45m Deep) -> 3 (-120m Abyss) */
  stepIndex: number;
  /** Navigation direction: 1 (dive deeper) or -1 (swim back up) */
  direction: 1 | -1;
  reducedMotion: boolean;
}

interface WaterParticle {
  x: number; // normalized 0..1
  worldY: number; // 0..2400 ocean world units
  z: number; // parallax depth factor
  size: number;
  alpha: number;
  vy: number;
  vx: number;
  kind: "snow" | "bubble" | "biolum";
  phase: number;
}

interface OceanFish {
  x: number;
  worldY: number;
  z: number;
  scale: number;
  speed: number;
  phase: number;
  opacity: number;
}

interface BreathBubble {
  x: number;
  worldY: number;
  r: number;
  vy: number;
  vx: number;
  life: number;
  maxLife: number;
}

const TOTAL_WORLD_DEPTH = 2100;
// World Y coordinate of diver's hip center at each step (waterline = 0):
// Step 0 (44): hip 44px below waterline -> head/shoulders above water, waist/legs submerged!
// Step 1 (580): submerged shallow head-first dive
// Step 2 (1260): deeper pelagic swimming strokes
// Step 3 (1960): deep-sea descent
const STEP_DEPTH_WORLD_Y = [44, 580, 1260, 1960] as const;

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

function sampleWaterTopColor(depthNorm: number): string {
  if (depthNorm < 0.34) {
    return lerpColor([22, 86, 108], [20, 88, 114], depthNorm / 0.34);
  }
  if (depthNorm < 0.68) {
    return lerpColor([20, 88, 114], [10, 42, 70], (depthNorm - 0.34) / 0.34);
  }
  return lerpColor([10, 42, 70], [3, 12, 24], (depthNorm - 0.68) / 0.32);
}

function sampleWaterBottomColor(depthNorm: number): string {
  if (depthNorm < 0.34) {
    return lerpColor([14, 62, 82], [11, 50, 72], depthNorm / 0.34);
  }
  if (depthNorm < 0.68) {
    return lerpColor([11, 50, 72], [5, 22, 42], (depthNorm - 0.34) / 0.34);
  }
  return lerpColor([5, 22, 42], [1, 5, 11], (depthNorm - 0.68) / 0.32);
}

function depthYToPhase(wy: number): number {
  if (wy <= STEP_DEPTH_WORLD_Y[0]) return 0;
  if (wy <= STEP_DEPTH_WORLD_Y[1]) {
    return (wy - STEP_DEPTH_WORLD_Y[0]) / (STEP_DEPTH_WORLD_Y[1] - STEP_DEPTH_WORLD_Y[0]);
  }
  if (wy <= STEP_DEPTH_WORLD_Y[2]) {
    return 1 + (wy - STEP_DEPTH_WORLD_Y[1]) / (STEP_DEPTH_WORLD_Y[2] - STEP_DEPTH_WORLD_Y[1]);
  }
  if (wy <= STEP_DEPTH_WORLD_Y[3]) {
    return 2 + (wy - STEP_DEPTH_WORLD_Y[2]) / (STEP_DEPTH_WORLD_Y[3] - STEP_DEPTH_WORLD_Y[2]);
  }
  return 3;
}

function createInitialParticles(): WaterParticle[] {
  const list: WaterParticle[] = [];
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 145; i++) {
    const wy = 15 + rand() * 2350;
    const isShallowBubble = wy < 900 && rand() < 0.28;
    const isDeepBiolum = wy > 1480 && rand() < 0.34;
    list.push({
      x: rand(),
      worldY: wy,
      z: 0.42 + rand() * 0.85,
      size: isShallowBubble ? 1.7 + rand() * 3.2 : isDeepBiolum ? 1.6 + rand() * 2.4 : 0.9 + rand() * 1.9,
      alpha: isShallowBubble ? 0.28 + rand() * 0.3 : isDeepBiolum ? 0.34 + rand() * 0.42 : 0.16 + rand() * 0.3,
      vy: isShallowBubble ? -(14 + rand() * 22) : -(2 + rand() * 4.5),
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

  // Shallow schooling group (~380..760)
  for (let i = 0; i < 11; i++) {
    list.push({
      x: 0.05 + rand() * 0.9,
      worldY: 360 + (i % 4) * 52 + rand() * 42,
      z: 0.65 + rand() * 0.38,
      scale: 0.42 + rand() * 0.35,
      speed: (0.018 + rand() * 0.015) * (i < 6 ? 1 : -1),
      phase: rand() * Math.PI * 2,
      opacity: 0.22 + rand() * 0.2,
    });
  }

  // Pelagic mid-water group (~1020..1460)
  for (let i = 0; i < 7; i++) {
    list.push({
      x: rand(),
      worldY: 1020 + rand() * 420,
      z: 0.52 + rand() * 0.42,
      scale: 0.5 + rand() * 0.42,
      speed: (0.011 + rand() * 0.012) * (i % 2 === 0 ? -1 : 1),
      phase: rand() * Math.PI * 2,
      opacity: 0.17 + rand() * 0.15,
    });
  }

  // Sparse deep-sea dwellers (~1740..2100)
  for (let i = 0; i < 3; i++) {
    list.push({
      x: rand(),
      worldY: 1740 + rand() * 340,
      z: 0.55 + rand() * 0.25,
      scale: 0.62 + rand() * 0.32,
      speed: (0.007 + rand() * 0.006) * (i % 2 === 0 ? 1 : -1),
      phase: rand() * Math.PI * 2,
      opacity: 0.14 + rand() * 0.1,
    });
  }

  return list;
}

/**
 * Renders ONE persistent underwater world paired with the articulated human freediver rig.
 * Surface -> 90° head-first duck dive -> underwater swimming strokes -> deep descent.
 */
export function OceanDepthBackdrop({
  stepIndex,
  direction,
  reducedMotion,
}: OceanDepthBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetStepRef = useRef(stepIndex);
  const prevStepRef = useRef(stepIndex);
  const directionRef = useRef(direction);
  const reducedMotionRef = useRef(reducedMotion);
  const renderOnceRef = useRef<(() => void) | null>(null);
  const duckEntryClockRef = useRef<number>(-1); // >= 0 during 0 -> 1 duck-dive sequence

  useEffect(() => {
    const prev = prevStepRef.current;
    const next = clamp(stepIndex, 0, 3);
    prevStepRef.current = next;
    targetStepRef.current = next;
    directionRef.current = direction;
    reducedMotionRef.current = reducedMotion;

    // Trigger authentic 90° head-first duck-dive sequence when diving into water from Step 1
    if (!reducedMotion && prev === 0 && next >= 1) {
      duckEntryClockRef.current = 0;
    } else if (next === 0) {
      duckEntryClockRef.current = -1;
    }

    if (reducedMotion) {
      renderOnceRef.current?.();
    }
  }, [stepIndex, direction, reducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const surfacePhoto = new window.Image();
    surfacePhoto.src = "/images/ocean-surface.jpg";
    let surfaceLoaded = false;
    surfacePhoto.onload = () => {
      surfaceLoaded = true;
    };

    const particles = createInitialParticles();
    const fishes = createInitialFish();
    const breathBubbles: BreathBubble[] = [];

    const initStep = clamp(targetStepRef.current, 0, 3);
    let diverWorldY = STEP_DEPTH_WORLD_Y[initStep];
    let diverVelY = 0;
    let cameraY = STEP_DEPTH_WORLD_Y[initStep];
    let cameraVelY = 0;
    let simTime = 0;
    let swimClock = 0;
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

      const rawTargetY = STEP_DEPTH_WORLD_Y[targetStepRef.current];
      let duckDiveT = 0;

      if (isReduced) {
        diverWorldY = rawTargetY;
        cameraY = rawTargetY;
        diverVelY = 0;
        cameraVelY = 0;
        duckDiveT = 0;
      } else {
        simTime += dt;

        // Coordinate duck-dive timing on Step 1 -> Step 2 entry (~1.65s sequence):
        // During first 0.55s, diver pauses near waterline to bend 90° head-first and lift legs up;
        // then plunges straight down while camera follows right behind him into shallow water!
        let diverGoalY: number = rawTargetY;
        if (duckEntryClockRef.current >= 0) {
          duckEntryClockRef.current += dt;
          const tEntry = duckEntryClockRef.current / 1.65;
          if (tEntry >= 1) {
            duckEntryClockRef.current = -1;
            duckDiveT = 0;
          } else {
            duckDiveT = tEntry;
            // Delay vertical plunge briefly (0..0.34) so jackknife + leg-lift reads clearly at surface!
            const plungeWeight = clamp((tEntry - 0.34) / 0.66, 0, 1);
            const smoothPlunge = plungeWeight * plungeWeight * (3 - 2 * plungeWeight);
            diverGoalY = lerp(STEP_DEPTH_WORLD_Y[0] + 18, rawTargetY, smoothPlunge);
          }
        }

        // Diver spring leads cleanly; camera follows with slightly softer spring so dive trails naturally
        const diverForce = (diverGoalY - diverWorldY) * 14.5 - diverVelY * 6.0;
        diverVelY += diverForce * dt;
        diverWorldY += diverVelY * dt;

        const cameraForce = (diverWorldY - cameraY) * 7.8 - cameraVelY * 4.8;
        cameraVelY += cameraForce * dt;
        cameraY += cameraVelY * dt;

        // Active stroke rate speeds up smoothly with vertical swimming speed
        const speedEffort = clamp(Math.abs(diverVelY) / 160, 0, 2.0);
        swimClock += dt * (2.6 + speedEffort * 3.4);
      }

      const depthNorm = clamp(cameraY / TOTAL_WORLD_DEPTH, 0, 1);
      const depthPhase = depthYToPhase(diverWorldY);

      // Anchor cameraY around 44% viewport height so worldY = 0 sits at (h*0.44 - cameraY)
      const waterlineScreenY = h * 0.44 - cameraY;

      // 1. Continuous Seawater Depth Gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, sampleWaterTopColor(depthNorm));
      bgGrad.addColorStop(1, sampleWaterBottomColor(depthNorm));
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Real Ocean Surface Photo aligned to waterlineScreenY (~46% horizon height of photo)
      const surfaceH = Math.max(h * 0.94, 620);
      const surfaceTopScreenY = waterlineScreenY - surfaceH * 0.46;
      if (surfaceTopScreenY + surfaceH > -40 && surfaceLoaded && surfacePhoto.naturalWidth > 0) {
        ctx.save();
        const surfaceAlpha = clamp(1 - depthNorm * 1.45, 0, 0.95);
        ctx.globalAlpha = surfaceAlpha;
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
          surfaceTopScreenY + surfaceH * 0.48,
          0,
          surfaceTopScreenY + surfaceH
        );
        fadeMask.addColorStop(0, "rgba(18, 72, 92, 0)");
        fadeMask.addColorStop(1, sampleWaterTopColor(depthNorm));
        ctx.globalAlpha = 1;
        ctx.fillStyle = fadeMask;
        ctx.fillRect(0, surfaceTopScreenY + surfaceH * 0.48, w, surfaceH * 0.53);
        ctx.restore();
      }

      // 3. Natural Sunlight Rays anchored to the receding ocean surface
      const rayStrength = clamp(1 - depthNorm * 1.25, 0, 1);
      if (rayStrength > 0.02) {
        const sunOriginY = clamp(waterlineScreenY, -240, h * 0.5);
        ctx.save();
        ctx.globalCompositeOperation = "screen";
        for (let r = 0; r < 5; r++) {
          const baseX = w * (0.14 + r * 0.17) + Math.sin(simTime * 0.45 + r) * 22;
          const beamWidthTop = 34 + (r % 2) * 24;
          const beamWidthBottom = 145 + r * 26;
          const beamLen = h * (0.92 - depthNorm * 0.35);
          const alpha = (0.08 - r * 0.008) * rayStrength;
          const grad = ctx.createLinearGradient(baseX, sunOriginY, baseX + 90, sunOriginY + beamLen);
          grad.addColorStop(0, `rgba(255, 250, 236, ${alpha * 1.25})`);
          grad.addColorStop(0.5, `rgba(202, 232, 242, ${alpha * 0.42})`);
          grad.addColorStop(1, "rgba(160, 210, 230, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(baseX - beamWidthTop * 0.5, sunOriginY);
          ctx.lineTo(baseX + beamWidthTop * 0.5, sunOriginY);
          ctx.lineTo(baseX + 105 + beamWidthBottom * 0.5, sunOriginY + beamLen);
          ctx.lineTo(baseX + 105 - beamWidthBottom * 0.5, sunOriginY + beamLen);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Subtle animated surface wave shimmer along waterline when surface is visible
      if (waterlineScreenY > -40 && waterlineScreenY < h + 40) {
        ctx.save();
        ctx.strokeStyle = `rgba(232, 246, 252, ${0.32 * clamp(1 - depthNorm * 1.5, 0, 1)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 24) {
          const wy =
            waterlineScreenY +
            Math.sin(x * 0.018 + simTime * 2.1) * 4.2 +
            Math.cos(x * 0.031 - simTime * 1.5) * 2.4;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();
        ctx.restore();
      }

      // 5. Persistent Ocean Fish at true world depths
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

      // 6. Articulated Skeletal Freediver (partially submerged -> 90° head dive -> swim -> deep descent)
      const diverScalePx = w < 640 ? 168 : w < 1024 ? 208 : 238;
      const diverAnchorX =
        (w < 640 ? w * 0.22 : w < 1024 ? w * 0.21 : w * 0.2) +
        Math.sin(simTime * 0.65) * (isReduced ? 0 : 5);
      const diverHipScreenY = h * 0.44 + (diverWorldY - cameraY);

      const diverPoseResult = drawRiggedFreediver(ctx, {
        diverWorldY,
        diverVelY,
        depthPhase,
        duckDiveT,
        swimClock,
        depthNorm,
        waterlineScreenY,
        scalePx: diverScalePx,
        screenX: diverAnchorX,
        screenY: diverHipScreenY,
        simTime,
      });

      // Soft dive beam in deep & abyssal waters projected from the diver's actual head pose
      if (depthNorm > 0.5 && diverPoseResult.headPos.y > waterlineScreenY + 12) {
        const beamStrength = clamp((depthNorm - 0.5) / 0.45, 0, 1) * 0.28;
        const hx = diverPoseResult.headPos.x;
        const hy = diverPoseResult.headPos.y;
        const ha = diverPoseResult.headAngle + 0.15;
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(ha);
        const beamLen = diverScalePx * 1.15;
        const beamGrad = ctx.createRadialGradient(8, 0, 4, beamLen * 0.65, 0, beamLen);
        beamGrad.addColorStop(0, `rgba(218, 240, 248, ${beamStrength})`);
        beamGrad.addColorStop(0.5, `rgba(162, 212, 230, ${beamStrength * 0.3})`);
        beamGrad.addColorStop(1, "rgba(162, 212, 230, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(4, -3);
        ctx.lineTo(beamLen, -beamLen * 0.34);
        ctx.lineTo(beamLen, beamLen * 0.38);
        ctx.lineTo(4, 3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Emit fine underwater bubbles only when the diver's head is actually submerged
      if (!isReduced && diverPoseResult.headPos.y > waterlineScreenY + 16) {
        const effort = clamp(Math.abs(diverVelY) / 160, 0, 2.0);
        bubbleTimer += dt * (1 + effort * 1.3);
        if (bubbleTimer > 0.26) {
          bubbleTimer = 0;
          const headWorldY = diverPoseResult.headPos.y - h * 0.44 + cameraY;
          breathBubbles.push({
            x: diverPoseResult.headPos.x / w,
            worldY: headWorldY,
            r: 1.5 + (breathBubbles.length % 3) * 0.85,
            vy: -(44 + (breathBubbles.length % 4) * 14),
            vx: 0.003 * Math.sin(simTime * 2),
            life: 0,
            maxLife: 4.2,
          });
          if (breathBubbles.length > 22) breathBubbles.shift();
        }
      }

      // 7. Continuous Floating Plankton, Bubbles & Deep Bioluminescence
      for (const p of particles) {
        if (!isReduced) {
          p.worldY += p.vy * dt;
          p.x += p.vx * dt;
          if (p.kind === "bubble" && p.worldY < 20) p.worldY = 880;
          if (p.x < 0) p.x += 1;
          if (p.x > 1) p.x -= 1;
        }

        const screenY = (p.worldY - cameraY) * p.z + h * 0.44;
        if (screenY < -20 || screenY > h + 20) continue;
        // Keep bubbles/plankton strictly underwater below waterline!
        if (screenY < waterlineScreenY + 4) continue;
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

      // Diver's rising underwater bubbles
      for (let i = breathBubbles.length - 1; i >= 0; i--) {
        const b = breathBubbles[i];
        if (!isReduced) {
          b.life += dt;
          b.worldY += b.vy * dt;
          b.x += b.vx * dt;
        }
        if (b.life >= b.maxLife || b.worldY <= 6) {
          breathBubbles.splice(i, 1);
          continue;
        }
        const by = b.worldY - cameraY + h * 0.44;
        if (by < waterlineScreenY + 2) continue;
        const bx = b.x * w + Math.sin(b.life * 3.5) * 5;
        const fade = (1 - b.life / b.maxLife) * 0.45;
        ctx.strokeStyle = `rgba(224, 244, 252, ${fade})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(bx, by, b.r + b.life * 0.35, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 8. Optical Edge Vignette
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.22, w * 0.5, h * 0.45, Math.max(w, h) * 0.8);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, `rgba(1, 7, 14, ${0.22 + depthNorm * 0.38})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      if (!isReduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    renderOnceRef.current = () => tick(performance.now());
    tick(performance.now());
    const onAssetLoad = () => {
      if (reducedMotionRef.current) tick(performance.now());
    };
    surfacePhoto.addEventListener("load", onAssetLoad);

    return () => {
      cancelAnimationFrame(rafId);
      renderOnceRef.current = null;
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
