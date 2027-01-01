"use client";

import React, { useEffect, useRef } from "react";
import {
  drawPhotographicFreediver,
  loadFreediverAtlas,
} from "@/components/planner/freediverRig";

interface OceanDepthBackdropProps {
  /** Active depth index: 0 (Surface) -> 1 (Head-first Dive) -> 2 (Underwater Swim) -> 3 (Deep Descent) */
  stepIndex: number;
  /** Navigation direction: 1 (dive deeper) or -1 (swim up toward surface) */
  direction: 1 | -1;
  reducedMotion: boolean;
}

interface SuspendedSpeck {
  x: number;
  worldY: number;
  z: number;
  size: number;
  alpha: number;
  vy: number;
  vx: number;
  kind: "particulate" | "deepOrg";
  phase: number;
}

interface PhysicalBubble {
  x: number; // world x in CSS px fraction
  worldY: number;
  r: number;
  vy: number;
  vx: number;
  life: number;
  maxLife: number;
  wobblePhase: number;
}

interface SplashDroplet {
  x: number;
  yOffset: number; // relative to waterline (negative = above water in air)
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

interface SurfaceWavePulse {
  x: number;
  radius: number;
  alpha: number;
}

const TOTAL_WORLD_DEPTH = 2150;
// Step 0 (56): waist 56px below waterline -> waterline crosses chest/collarbone naturally!
// Step 1 (580): shallow dive just beneath surface
// Step 2 (1280): active underwater swimming
// Step 3 (2000): deep pelagic descent
const STEP_DEPTH_WORLD_Y = [56, 580, 1280, 2000] as const;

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

// Restrained Beer-Lambert seawater spectral absorption matching bay_of_bengal_split_horizon
function sampleWaterTopColor(depthNorm: number): string {
  if (depthNorm < 0.34) {
    return lerpColor([16, 82, 102], [14, 72, 94], depthNorm / 0.34);
  }
  if (depthNorm < 0.68) {
    return lerpColor([14, 72, 94], [8, 38, 62], (depthNorm - 0.34) / 0.34);
  }
  return lerpColor([8, 38, 62], [3, 12, 22], (depthNorm - 0.68) / 0.32);
}

function sampleWaterBottomColor(depthNorm: number): string {
  if (depthNorm < 0.34) {
    return lerpColor([10, 56, 76], [9, 48, 68], depthNorm / 0.34);
  }
  if (depthNorm < 0.68) {
    return lerpColor([9, 48, 68], [4, 22, 40], (depthNorm - 0.34) / 0.34);
  }
  return lerpColor([4, 22, 40], [1, 5, 11], (depthNorm - 0.68) / 0.32);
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

function createSuspendedParticles(): SuspendedSpeck[] {
  const list: SuspendedSpeck[] = [];
  let seed = 7331;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 88; i++) {
    const wy = 40 + rand() * 2350;
    const isDeepOrg = wy > 1550 && rand() < 0.25;
    list.push({
      x: rand(),
      worldY: wy,
      z: 0.45 + rand() * 0.78,
      size: isDeepOrg ? 1.4 + rand() * 1.8 : 0.8 + rand() * 1.5,
      alpha: isDeepOrg ? 0.24 + rand() * 0.28 : 0.14 + rand() * 0.22,
      vy: -(1.5 + rand() * 3.5),
      vx: (rand() - 0.5) * 0.003,
      kind: isDeepOrg ? "deepOrg" : "particulate",
      phase: rand() * Math.PI * 2,
    });
  }
  return list;
}

/**
 * Unified ocean depth scene paired with the 12-bone photographic freediver rig,
 * split-horizon ocean surface photography, restrained daylight refraction, and
 * physical water-entry splashes, ripples, and hydrodynamic bubbles.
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
  const duckEntryClockRef = useRef<number>(-1);

  useEffect(() => {
    const prev = prevStepRef.current;
    const next = clamp(stepIndex, 0, 3);
    prevStepRef.current = next;
    targetStepRef.current = next;
    directionRef.current = direction;
    reducedMotionRef.current = reducedMotion;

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

    const diverAtlas = loadFreediverAtlas(() => {
      if (reducedMotionRef.current) tick(performance.now());
    });

    const particles = createSuspendedParticles();
    const bubbles: PhysicalBubble[] = [];
    const droplets: SplashDroplet[] = [];
    const wavePulses: SurfaceWavePulse[] = [];

    const initStep = clamp(targetStepRef.current, 0, 3);
    let diverWorldY = STEP_DEPTH_WORLD_Y[initStep];
    let diverVelY = 0;
    let cameraY = STEP_DEPTH_WORLD_Y[initStep];
    let cameraVelY = 0;
    let simTime = 0;
    let swimClock = 0;
    let finBubbleTimer = 0;
    let breathTimer = 0;
    let prevCrossedHead = initStep > 0;
    let prevCrossedFin = initStep > 0;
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

    const spawnEntrySplash = (originX: number, strength: number, w: number) => {
      wavePulses.push({ x: originX, radius: 14, alpha: 0.45 * strength });
      const count = Math.round(6 * strength);
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
        const speed = (55 + Math.random() * 95) * strength;
        droplets.push({
          x: originX + (Math.random() - 0.5) * 18,
          yOffset: -2,
          vx: Math.cos(angle) * speed * 0.45,
          vy: Math.sin(angle) * speed,
          r: 1.0 + Math.random() * 1.4,
          alpha: 0.55 + Math.random() * 0.25,
        });
      }
      // Subsurface entry air pocket bubbles pulled under by breaking surface tension
      for (let i = 0; i < 4; i++) {
        bubbles.push({
          x: (originX + (Math.random() - 0.5) * 26) / w,
          worldY: 8 + Math.random() * 20,
          r: 1.1 + Math.random() * 1.8,
          vy: -(32 + Math.random() * 34),
          vx: (Math.random() - 0.5) * 0.012,
          life: 0,
          maxLife: 2.2 + Math.random() * 1.2,
          wobblePhase: Math.random() * Math.PI * 2,
        });
      }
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

        let diverGoalY: number = rawTargetY;
        if (duckEntryClockRef.current >= 0) {
          duckEntryClockRef.current += dt;
          const tEntry = duckEntryClockRef.current / 1.75;
          if (tEntry >= 1) {
            duckEntryClockRef.current = -1;
            duckDiveT = 0;
          } else {
            duckDiveT = tEntry;
            // Let 90° waist pike + leg lift execute visibly at surface (0..0.36) before plunging deep
            const plungeWeight = clamp((tEntry - 0.36) / 0.64, 0, 1);
            const smoothPlunge = plungeWeight * plungeWeight * (3 - 2 * plungeWeight);
            diverGoalY = lerp(STEP_DEPTH_WORLD_Y[0] + 22, rawTargetY, smoothPlunge);
          }
        }

        const diverForce = (diverGoalY - diverWorldY) * 14.0 - diverVelY * 5.9;
        diverVelY += diverForce * dt;
        diverWorldY += diverVelY * dt;

        const cameraForce = (diverWorldY - cameraY) * 7.6 - cameraVelY * 4.8;
        cameraVelY += cameraForce * dt;
        cameraY += cameraVelY * dt;

        const effort = clamp(Math.abs(diverVelY) / 160, 0, 2.0);
        swimClock += dt * (2.5 + effort * 3.2);
      }

      const depthNorm = clamp(cameraY / TOTAL_WORLD_DEPTH, 0, 1);
      const depthPhase = depthYToPhase(diverWorldY);

      // Anchor waterline at ~48% viewport height at Step 1 (`cameraY = 56`, `worldY = 0`)
      const waterlineScreenY = h * 0.48 - cameraY;

      // 1. Continuous Seawater Depth Column
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, sampleWaterTopColor(depthNorm));
      bgGrad.addColorStop(1, sampleWaterBottomColor(depthNorm));
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Restrained Split-Horizon Natural Ocean Surface Photo (horizon ~52% height)
      const surfaceH = Math.max(h * 0.98, 660);
      const surfaceTopScreenY = waterlineScreenY - surfaceH * 0.52;
      if (surfaceTopScreenY + surfaceH > -40 && surfaceLoaded && surfacePhoto.naturalWidth > 0) {
        ctx.save();
        const surfaceAlpha = clamp(1 - depthNorm * 1.45, 0, 1);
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

        // Seamless bottom optical transition into deep continuous water
        const fadeMask = ctx.createLinearGradient(
          0,
          surfaceTopScreenY + surfaceH * 0.62,
          0,
          surfaceTopScreenY + surfaceH
        );
        fadeMask.addColorStop(0, "rgba(12, 62, 82, 0)");
        fadeMask.addColorStop(1, sampleWaterTopColor(depthNorm));
        ctx.globalAlpha = 1;
        ctx.fillStyle = fadeMask;
        ctx.fillRect(0, surfaceTopScreenY + surfaceH * 0.62, w, surfaceH * 0.39);
        ctx.restore();
      }

      // 3. Restrained Underwater Subsurface Refraction (active ONLY once submerged in Step 2 -> faint in Step 3)
      if (depthNorm > 0.12 && depthNorm < 0.72) {
        const subStrength =
          clamp((depthNorm - 0.12) / 0.16, 0, 1) * clamp(1 - (depthNorm - 0.12) / 0.6, 0, 1);
        if (subStrength > 0.02) {
          const sunOriginY = clamp(waterlineScreenY, -220, h * 0.25);
          ctx.save();
          ctx.globalCompositeOperation = "screen";
          for (let r = 0; r < 3; r++) {
            const baseX = w * (0.2 + r * 0.26) + Math.sin(simTime * 0.4 + r) * 18;
            const beamTop = 44 + r * 14;
            const beamBot = 175 + r * 30;
            const beamLen = h * 0.78;
            const alpha = 0.042 * subStrength;
            const grad = ctx.createLinearGradient(baseX, sunOriginY, baseX + 55, sunOriginY + beamLen);
            grad.addColorStop(0, `rgba(224, 242, 248, ${alpha})`);
            grad.addColorStop(0.55, `rgba(168, 214, 232, ${alpha * 0.35})`);
            grad.addColorStop(1, "rgba(140, 198, 220, 0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(baseX - beamTop * 0.5, sunOriginY);
            ctx.lineTo(baseX + beamTop * 0.5, sunOriginY);
            ctx.lineTo(baseX + 65 + beamBot * 0.5, sunOriginY + beamLen);
            ctx.lineTo(baseX + 65 - beamBot * 0.5, sunOriginY + beamLen);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // 4. Subtle Animated Surface Wave Line + Expanding Entry Ripples
      if (waterlineScreenY > -40 && waterlineScreenY < h + 40) {
        const surfVis = clamp(1 - depthNorm * 1.5, 0, 1);
        ctx.save();
        ctx.strokeStyle = `rgba(226, 243, 250, ${0.28 * surfVis})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 22) {
          // Localized surface wave disturbance from active pulses
          let pulseBump = 0;
          for (const wp of wavePulses) {
            const dist = Math.abs(x - wp.x);
            if (Math.abs(dist - wp.radius) < 28) {
              pulseBump += Math.cos(((dist - wp.radius) / 28) * Math.PI * 0.5) * 4.5 * wp.alpha;
            }
          }
          const wy =
            waterlineScreenY +
            Math.sin(x * 0.016 + simTime * 2.0) * 3.4 +
            Math.cos(x * 0.029 - simTime * 1.4) * 2.0 -
            pulseBump;
          if (x === 0) ctx.moveTo(x, wy);
          else ctx.lineTo(x, wy);
        }
        ctx.stroke();

        // Update & draw horizontal elliptical entry ripple rings
        for (let i = wavePulses.length - 1; i >= 0; i--) {
          const wp = wavePulses[i];
          if (!isReduced) {
            wp.radius += 72 * dt;
            wp.alpha -= 0.28 * dt;
          }
          if (wp.alpha <= 0.01) {
            wavePulses.splice(i, 1);
            continue;
          }
          ctx.strokeStyle = `rgba(232, 246, 252, ${wp.alpha * surfVis})`;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.ellipse(wp.x, waterlineScreenY, wp.radius, Math.max(2, wp.radius * 0.08), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 5. Render Photorealistic Articulated Freediver
      const diverScale = w < 640 ? 0.48 : w < 1024 ? 0.55 : 0.62;
      const diverAnchorX =
        (w < 640 ? w * 0.24 : w < 1024 ? w * 0.22 : w * 0.21) +
        Math.sin(simTime * 0.65) * (isReduced ? 0 : 4);
      const diverWaistScreenY = h * 0.48 + (diverWorldY - cameraY);

      const diverPose = drawPhotographicFreediver(ctx, diverAtlas, {
        diverWorldY,
        diverVelY,
        depthPhase,
        duckDiveT,
        swimClock,
        depthNorm,
        waterlineScreenY,
        scale: diverScale,
        screenX: diverAnchorX,
        screenY: diverWaistScreenY,
        simTime,
      });

      // Physical Water Entry / Emergence Interaction Detection
      if (!isReduced && diverAtlas.ready) {
        const headSubmerged = diverPose.headPos.y > waterlineScreenY + 4;
        const finSubmerged = diverPose.finNearTip.y > waterlineScreenY + 4;

        if (headSubmerged !== prevCrossedHead) {
          prevCrossedHead = headSubmerged;
          if (waterlineScreenY > -40 && waterlineScreenY < h + 40) {
            spawnEntrySplash(diverPose.headPos.x, 0.9, w);
          }
        }
        if (finSubmerged !== prevCrossedFin && Math.abs(diverVelY) > 40) {
          prevCrossedFin = finSubmerged;
          if (waterlineScreenY > -40 && waterlineScreenY < h + 40) {
            spawnEntrySplash(diverPose.finNearTip.x, 0.75, w);
          }
        }

        // Physical bubbles spawned ONLY from brisk limb/fin turbulence or controlled underwater exhalation
        const speedMag = Math.abs(diverVelY);
        const isSwimmingUnderwater = diverPose.headPos.y > waterlineScreenY + 18 && depthNorm > 0.14;
        if (isSwimmingUnderwater && (speedMag > 40 || depthPhase >= 1.5)) {
          finBubbleTimer += dt * (1 + clamp(speedMag / 160, 0, 1.5));
          if (finBubbleTimer > 0.22) {
            finBubbleTimer = 0;
            const tip = Math.random() < 0.5 ? diverPose.finNearTip : diverPose.finFarTip;
            bubbles.push({
              x: tip.x / w,
              worldY: tip.y - h * 0.48 + cameraY,
              r: 0.9 + Math.random() * 1.4,
              vy: -(24 + Math.random() * 28),
              vx: (Math.random() - 0.5) * 0.008,
              life: 0,
              maxLife: 2.0 + Math.random() * 1.5,
              wobblePhase: Math.random() * Math.PI * 2,
            });
          }

          breathTimer += dt;
          if (breathTimer > 1.4) {
            breathTimer = 0;
            // Small realistic release of micro-bubbles from mask/mouth
            for (let b = 0; b < 3; b++) {
              bubbles.push({
                x: (diverPose.headPos.x + (Math.random() - 0.5) * 8) / w,
                worldY: diverPose.headPos.y - h * 0.48 + cameraY + b * 4,
                r: 1.2 + Math.random() * 1.6,
                vy: -(40 + Math.random() * 22),
                vx: (Math.random() - 0.5) * 0.005,
                life: 0,
                maxLife: 3.4 + Math.random(),
                wobblePhase: Math.random() * Math.PI * 2,
              });
            }
          }
          if (bubbles.length > 36) bubbles.splice(0, bubbles.length - 36);
        }
      }

      // 6. Natural Suspended Particulate & Deep Water Micro-Organisms
      for (const p of particles) {
        if (!isReduced) {
          p.worldY += p.vy * dt;
          p.x += p.vx * dt;
          if (p.x < 0) p.x += 1;
          if (p.x > 1) p.x -= 1;
        }
        const screenY = (p.worldY - cameraY) * p.z + h * 0.48;
        if (screenY < -20 || screenY > h + 20) continue;
        if (screenY < waterlineScreenY + 4) continue;
        const px = p.x * w + Math.sin(simTime * 0.7 + p.phase) * 2.5;

        if (p.kind === "deepOrg") {
          const pulse = 0.5 + 0.5 * Math.sin(simTime * 1.2 + p.phase);
          const alpha = p.alpha * pulse * clamp((depthNorm - 0.55) / 0.35, 0, 1);
          if (alpha > 0.02) {
            const g = ctx.createRadialGradient(px, screenY, 0, px, screenY, p.size * 3.5);
            g.addColorStop(0, `rgba(170, 224, 232, ${alpha})`);
            g.addColorStop(1, "rgba(120, 194, 212, 0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(px, screenY, p.size * 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.fillStyle = `rgba(212, 232, 242, ${p.alpha * (1 - depthNorm * 0.42)})`;
          ctx.beginPath();
          ctx.arc(px, screenY, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 7. Physical Hydrodynamic Bubbles
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        if (!isReduced) {
          b.life += dt;
          b.worldY += b.vy * dt;
          b.x += b.vx * dt;
        }
        if (b.life >= b.maxLife || b.worldY <= 4) {
          bubbles.splice(i, 1);
          continue;
        }
        const by = b.worldY - cameraY + h * 0.48;
        if (by < waterlineScreenY + 2) continue;
        const bx = b.x * w + Math.sin(b.life * 4.2 + b.wobblePhase) * 3.5;
        const fade = (1 - b.life / b.maxLife) * 0.42;
        ctx.strokeStyle = `rgba(226, 244, 252, ${fade})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(bx, by, b.r + b.life * 0.18, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 8. Surface Splash Droplets (gravity-driven arcs at water entry!)
      for (let i = droplets.length - 1; i >= 0; i--) {
        const d = droplets[i];
        if (!isReduced) {
          d.vy += 380 * dt;
          d.x += d.vx * dt;
          d.yOffset += d.vy * dt;
          d.alpha -= 0.45 * dt;
        }
        if (d.yOffset > 6 || d.alpha <= 0.02) {
          droplets.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(232, 246, 252, ${d.alpha})`;
        ctx.beginPath();
        ctx.arc(d.x, waterlineScreenY + d.yOffset, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 9. Restrained Depth Optical Attenuation Vignette
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.46, w * 0.24, w * 0.5, h * 0.46, Math.max(w, h) * 0.82);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, `rgba(1, 7, 14, ${0.14 + depthNorm * 0.44})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      if (!isReduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    renderOnceRef.current = () => tick(performance.now());
    tick(performance.now());

    surfacePhoto.onload = () => {
      surfaceLoaded = true;
      if (reducedMotionRef.current) tick(performance.now());
    };

    return () => {
      cancelAnimationFrame(rafId);
      renderOnceRef.current = null;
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
