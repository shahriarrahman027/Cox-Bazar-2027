/**
 * 2.5D Photorealistic Freediver Skeletal Rig.
 * Loads 12 precision-segmented photographic wetsuit/skin/fin PNG sprites from a single
 * documentary photograph so shoulder, elbow, hip, knee, ankle, waist, and neck articulations
 * execute realistic human diving biomechanics with consistent identity across all 4 steps.
 */

export interface FreediverPoseParams {
  diverWorldY: number;
  diverVelY: number;
  depthPhase: number; // smoothly tracked [0..3]
  duckDiveT: number; // [0..1] during Step 1 -> Step 2 duck-dive entry
  swimClock: number;
  depthNorm: number; // [0..1]
  waterlineScreenY: number;
  scale: number; // visual scale (~0.45 mobile .. 0.62 desktop)
  screenX: number; // diver waist/pelvis X on screen
  screenY: number; // diver waist/pelvis Y on screen
  simTime: number;
}

export interface FreediverPoseResult {
  headPos: { x: number; y: number };
  headAngle: number;
  finNearTip: { x: number; y: number };
  finFarTip: { x: number; y: number };
  handNearTip: { x: number; y: number };
  crossesSurface: boolean;
}

interface PartMeta {
  src: string;
  w: number;
  h: number;
  px: number;
  py: number;
  restAngle: number;
  boneLen: number;
}

type PartKey =
  | "head"
  | "torso"
  | "far-upper-arm"
  | "far-forearm"
  | "near-upper-arm"
  | "near-forearm"
  | "far-thigh"
  | "far-shin"
  | "far-fin"
  | "near-thigh"
  | "near-shin"
  | "near-fin";

// Exact pixel-measured sprite pivots & rest angles (0.6x scale from 1344x756 master)
const PART_SPECS: Record<PartKey, PartMeta> = {
  head: { src: "/images/diver/head.png", w: 121, h: 113, px: 24.0, py: 70.8, restAngle: -0.25196, boneLen: 62.58 },
  torso: { src: "/images/diver/torso.png", w: 206, h: 102, px: 28.8, py: 67.2, restAngle: -0.27932, boneLen: 161.04 },
  "far-upper-arm": { src: "/images/diver/far-upper-arm.png", w: 104, h: 82, px: 20.4, py: 25.2, restAngle: 0.52114, boneLen: 74.72 },
  "far-forearm": { src: "/images/diver/far-forearm.png", w: 133, h: 99, px: 20.4, py: 19.2, restAngle: 0.4536, boneLen: 106.8 },
  "near-upper-arm": { src: "/images/diver/near-upper-arm.png", w: 56, h: 114, px: 24.0, py: 24.0, restAngle: 1.41942, boneLen: 71.62 },
  "near-forearm": { src: "/images/diver/near-forearm.png", w: 161, h: 148, px: 24.0, py: 20.4, restAngle: 0.73051, boneLen: 154.67 },
  "far-thigh": { src: "/images/diver/far-thigh.png", w: 143, h: 41, px: 123.6, py: 20.4, restAngle: 3.14159, boneLen: 104.4 },
  "far-shin": { src: "/images/diver/far-shin.png", w: 118, h: 85, px: 97.2, py: 63.6, restAngle: -2.7331, boneLen: 87.61 },
  "far-fin": { src: "/images/diver/far-fin.png", w: 194, h: 79, px: 178.8, py: 30.0, restAngle: 3.01189, boneLen: 167.0 },
  "near-thigh": { src: "/images/diver/near-thigh.png", w: 122, h: 66, px: 104.4, py: 18.0, restAngle: 2.82832, boneLen: 89.56 },
  "near-shin": { src: "/images/diver/near-shin.png", w: 138, h: 53, px: 117.6, py: 30.0, restAngle: -3.12969, boneLen: 100.81 },
  "near-fin": { src: "/images/diver/near-fin.png", w: 203, h: 110, px: 186.0, py: 31.2, restAngle: 2.82196, boneLen: 179.49 },
};

export interface FreediverAtlas {
  ready: boolean;
  images: Partial<Record<PartKey, HTMLImageElement>>;
  bufferCanvas: HTMLCanvasElement;
  bufferCtx: CanvasRenderingContext2D;
}

export function loadFreediverAtlas(onReady: () => void): FreediverAtlas {
  const bufferCanvas = document.createElement("canvas");
  bufferCanvas.width = 640;
  bufferCanvas.height = 640;
  const bufferCtx = bufferCanvas.getContext("2d")!;

  const atlas: FreediverAtlas = {
    ready: false,
    images: {},
    bufferCanvas,
    bufferCtx,
  };

  const keys = Object.keys(PART_SPECS) as PartKey[];
  let loadedCount = 0;

  for (const key of keys) {
    const img = new window.Image();
    img.src = PART_SPECS[key].src;
    img.onload = () => {
      atlas.images[key] = img;
      loadedCount += 1;
      if (loadedCount === keys.length) {
        atlas.ready = true;
        onReady();
      }
    };
  }

  return atlas;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function endPt(
  o: { x: number; y: number },
  angle: number,
  len: number
): { x: number; y: number } {
  return {
    x: o.x + Math.cos(angle) * len,
    y: o.y + Math.sin(angle) * len,
  };
}

/**
 * Computes articulated 12-bone kinematics and renders the photographic diver
 * into the offscreen buffer first so water clipping, refraction & spectral tint
 * apply uniformly across the entire human figure with zero overlapping seam darkening.
 */
export function drawPhotographicFreediver(
  targetCtx: CanvasRenderingContext2D,
  atlas: FreediverAtlas,
  params: FreediverPoseParams
): FreediverPoseResult {
  const {
    diverVelY,
    depthPhase,
    duckDiveT,
    swimClock,
    depthNorm,
    waterlineScreenY,
    scale: s,
    screenX,
    screenY,
    simTime,
  } = params;

  const defaultResult: FreediverPoseResult = {
    headPos: { x: screenX, y: screenY - 80 * s },
    headAngle: -1.3,
    finNearTip: { x: screenX, y: screenY + 140 * s },
    finFarTip: { x: screenX, y: screenY + 140 * s },
    handNearTip: { x: screenX + 20 * s, y: screenY },
    crossesSurface: false,
  };

  if (!atlas.ready) return defaultResult;

  // ---- 1. Biomechanical Phase Weights ----
  const wSurface = 1 - smoothstep(0.05, 0.85, depthPhase);
  const wShallow = smoothstep(0.15, 0.95, depthPhase) * (1 - smoothstep(1.15, 1.95, depthPhase));
  const wSwim = smoothstep(1.15, 1.95, depthPhase) * (1 - smoothstep(2.15, 2.95, depthPhase));
  const wDeep = smoothstep(2.15, 2.95, depthPhase);

  const activeDuck = clamp(duckDiveT, 0, 1);
  const duckWeight = Math.sin(activeDuck * Math.PI);
  const pikeCurve =
    activeDuck < 0.45
      ? smoothstep(0.0, 0.42, activeDuck)
      : 1 - smoothstep(0.45, 0.88, activeDuck);

  const ascending = diverVelY < -24;
  const ascentStrength = clamp(-diverVelY / 260, 0, 1);

  // ---- 2. Torso & Head Orientation (waist -> neck pivot) ----
  // Rest horizontal facing right = -0.28 rad. Upright surface = -1.42 rad (pointing UP).
  const torsoSurface = -1.42 + Math.sin(simTime * 1.15) * 0.03;
  const torsoShallow = 1.18 + Math.sin(swimClock * 0.5) * 0.04; // ~68° head-first dive
  const torsoSwim = 0.36 + Math.sin(swimClock) * 0.045; // ~21° athletic swim
  const torsoDeep = 0.92 + Math.sin(swimClock) * 0.04; // ~53° deep descent

  let torsoAngle =
    wSurface * torsoSurface +
    wShallow * torsoShallow +
    wSwim * torsoSwim +
    wDeep * torsoDeep;

  if (ascending) {
    torsoAngle = lerp(torsoAngle, -0.82 - ascentStrength * 0.35, ascentStrength * 0.9);
  } else if (diverVelY > 30 && depthPhase > 0.45) {
    torsoAngle += clamp((diverVelY - 30) / 360, 0, 0.36);
  }

  // Head-first 90° duck dive bending forward at the waist
  if (activeDuck > 0.01 && activeDuck < 0.99 && !ascending) {
    const duckTarget = lerp(0.18, 1.38, smoothstep(0.05, 0.56, activeDuck));
    torsoAngle = lerp(torsoAngle, duckTarget, clamp(duckWeight * 1.28, 0, 1));
  }

  // Head tilts naturally: levels forward to look at horizon while treading upright, aligns along dive when submerged
  const headOffset =
    wSurface * 0.48 +
    (1 - wSurface) * (ascending ? -0.14 : 0.06);
  const headAngle = torsoAngle + headOffset;

  // ---- 3. Leg Axis & Kicking Biomechanics ----
  // Straight leg rest vector points opposite torsoAngle (torsoAngle + PI)
  const straightLegAxis = torsoAngle + Math.PI;
  let hipBaseAxis = straightLegAxis;

  if (activeDuck > 0.01 && activeDuck < 0.98 && !ascending) {
    // Legs lag behind near horizontal/waterline while torso folds ~90°, then rise vertically UP (-PI/2) above water!
    const legLiftPhase = smoothstep(0.28, 0.66, activeDuck);
    const duckLegTarget = lerp(Math.PI * 0.48, -Math.PI * 0.54, legLiftPhase);
    const alignDone = smoothstep(0.7, 0.98, activeDuck);
    hipBaseAxis = lerp(
      lerp(straightLegAxis, duckLegTarget, pikeCurve * 0.88 + (1 - alignDone) * 0.32),
      straightLegAxis,
      alignDone
    );
  }

  const isTreading = wSurface > 0.55 && activeDuck < 0.1;
  const swimEffort = clamp(
    1 - wSurface * 0.65 + clamp(Math.abs(diverVelY) / 260, 0, 0.65),
    0.35,
    1.65
  );

  // Asymmetric organic flutter kick waves (slight frequency offset prevents robotic symmetry)
  const kickAmp = isTreading ? 0.14 : 0.28 * (1 - pikeCurve * 0.78) * swimEffort;
  const legSwingFar = Math.sin(swimClock * 1.02) * kickAmp;
  const legSwingNear = Math.sin(swimClock + Math.PI + 0.18) * kickAmp;

  // Knees flex naturally backward on up-recovery and extend straight through power kick
  const kneeBendFar = isTreading
    ? 0.34 + Math.sin(swimClock + 1.0) * 0.15
    : 0.16 + Math.max(0, -Math.cos(swimClock * 1.02)) * 0.34 * (1 - pikeCurve * 0.85);
  const kneeBendNear = isTreading
    ? 0.34 + Math.sin(swimClock + Math.PI + 1.0) * 0.15
    : 0.16 + Math.max(0, -Math.cos(swimClock + Math.PI + 0.18)) * 0.34 * (1 - pikeCurve * 0.85);

  // Elastic carbon fin lag opposite ankle kick velocity
  const ankleFlexFar = Math.cos(swimClock * 1.02 - 0.55) * 0.28 * (1 - pikeCurve * 0.82);
  const ankleFlexNear = Math.cos(swimClock + Math.PI - 0.38) * 0.28 * (1 - pikeCurve * 0.82);

  // ---- 4. Arm & Hand Swim Strokes (Shoulder + Elbow) ----
  const armPullDuck = smoothstep(0.18, 0.74, activeDuck);
  const computeArmAngles = (phaseOffset: number) => {
    if (isTreading) {
      // Calm underwater sculling beneath chest & waterline (never poking up in the sky!)
      const scull = Math.sin(swimClock * 0.72 + phaseOffset) * 0.22;
      return {
        upper: torsoAngle + 2.55 + scull, // pointing downward-forward into water
        forearm: torsoAngle + 1.65 - scull * 0.6,
      };
    }
    if (activeDuck > 0.12 && activeDuck < 0.86 && !ascending) {
      // Reach forward into water -> pull sweep past hips to propel diver down
      const sweepOffset = lerp(0.18, 2.35, armPullDuck);
      const elbowCurl = Math.sin(armPullDuck * Math.PI) * 0.55;
      return {
        upper: torsoAngle + sweepOffset,
        forearm: torsoAngle + sweepOffset - elbowCurl,
      };
    }
    // Natural alternating underwater stroke: reach forward -> bent-elbow pull under chest -> streamlined recovery
    const cyc = swimClock * 0.56 + phaseOffset;
    const armSweep = 1.15 + Math.sin(cyc) * 0.92;
    const elbowBend = -0.35 - (0.5 + 0.5 * Math.sin(cyc - 0.7)) * 0.72;
    return {
      upper: torsoAngle + armSweep,
      forearm: torsoAngle + armSweep + elbowBend,
    };
  };

  const armFar = computeArmAngles(Math.PI);
  const armNear = computeArmAngles(0);

  // ---- 5. Render Rig into Offscreen Buffer Canvas (no overlapping alpha seams!) ----
  const bufW = atlas.bufferCanvas.width;
  const bufH = atlas.bufferCanvas.height;
  const bCtx = atlas.bufferCtx;
  bCtx.clearRect(0, 0, bufW, bufH);

  // Center diver's waist inside buffer at (bufCx, bufCy)
  const bufWaist = { x: bufW * 0.5, y: bufH * 0.5 };
  const bodyFlex = isTreading ? 0 : Math.sin(swimClock) * 0.04;
  const tAng = torsoAngle + bodyFlex;

  const neck = endPt(bufWaist, tAng, PART_SPECS.torso.boneLen * s);
  const farSh = endPt(bufWaist, tAng + 0.189, 147.0 * s);
  const nearSh = endPt(bufWaist, tAng + 0.043, 133.2 * s);
  const farHip = endPt(bufWaist, tAng - 2.043, 24.6 * s);
  const nearHip = endPt(bufWaist, tAng + 2.728, 18.72 * s);

  const farElb = endPt(farSh, armFar.upper, PART_SPECS["far-upper-arm"].boneLen * s);
  const nearElb = endPt(nearSh, armNear.upper, PART_SPECS["near-upper-arm"].boneLen * s);

  const farThighAng = hipBaseAxis + legSwingFar;
  const farKnee = endPt(farHip, farThighAng, PART_SPECS["far-thigh"].boneLen * s);
  const farShinAng = farThighAng + kneeBendFar;
  const farAnk = endPt(farKnee, farShinAng, PART_SPECS["far-shin"].boneLen * s);

  const nearThighAng = hipBaseAxis + legSwingNear;
  const nearKnee = endPt(nearHip, nearThighAng, PART_SPECS["near-thigh"].boneLen * s);
  const nearShinAng = nearThighAng + kneeBendNear;
  const nearAnk = endPt(nearKnee, nearShinAng, PART_SPECS["near-shin"].boneLen * s);

  const drawPart = (key: PartKey, joint: { x: number; y: number }, angle: number) => {
    const img = atlas.images[key];
    const spec = PART_SPECS[key];
    if (!img) return;
    bCtx.save();
    bCtx.translate(joint.x, joint.y);
    bCtx.rotate(angle - spec.restAngle);
    bCtx.scale(s, s);
    bCtx.drawImage(img, -spec.px, -spec.py, spec.w, spec.h);
    bCtx.restore();
  };

  // Back-to-front anatomical Z-order
  drawPart("far-fin", farAnk, farShinAng + ankleFlexFar);
  drawPart("far-shin", farKnee, farShinAng);
  drawPart("far-thigh", farHip, farThighAng);
  drawPart("far-forearm", farElb, armFar.forearm);
  drawPart("far-upper-arm", farSh, armFar.upper);

  drawPart("head", neck, headAngle);
  drawPart("torso", bufWaist, tAng);

  drawPart("near-fin", nearAnk, nearShinAng + ankleFlexNear);
  drawPart("near-shin", nearKnee, nearShinAng);
  drawPart("near-thigh", nearHip, nearThighAng);
  drawPart("near-forearm", nearElb, armNear.forearm);
  drawPart("near-upper-arm", nearSh, armNear.upper);

  // Convert buffer anchor to screen coordinates so screenX/screenY maps directly to bufWaist
  const drawX = screenX - bufWaist.x;
  const drawY = screenY - bufWaist.y;

  const toScreen = (pt: { x: number; y: number }) => ({
    x: drawX + pt.x,
    y: drawY + pt.y,
  });

  const headPosScreen = toScreen(
    endPt(neck, headAngle, PART_SPECS.head.boneLen * s * 0.72)
  );
  const finNearTip = toScreen(
    endPt(nearAnk, nearShinAng + ankleFlexNear, PART_SPECS["near-fin"].boneLen * s)
  );
  const finFarTip = toScreen(
    endPt(farAnk, farShinAng + ankleFlexFar, PART_SPECS["far-fin"].boneLen * s)
  );
  const handNearTip = toScreen(
    endPt(nearElb, armNear.forearm, PART_SPECS["near-forearm"].boneLen * s * 0.88)
  );

  // ---- 6. Composite onto Main Ocean Canvas with Waterline Clipping & Optical Attenuation ----
  const waveY =
    waterlineScreenY +
    Math.sin(screenX * 0.016 + simTime * 2.0) * 3.4 +
    Math.cos(screenX * 0.029 - simTime * 1.4) * 2.0;

  const minY = Math.min(headPosScreen.y, finNearTip.y, finFarTip.y) - 42;
  const maxY = Math.max(headPosScreen.y, finNearTip.y, finFarTip.y) + 42;
  const crossesSurface = minY < waveY && maxY > waveY && depthNorm < 0.35;

  // Apply natural seawater absorption glaze onto buffer copy if submerged
  const paintSubmergedPass = (tintAlpha: number, clipYTop: number, clipYBot: number) => {
    targetCtx.save();
    targetCtx.beginPath();
    targetCtx.rect(0, clipYTop, targetCtx.canvas.width, Math.max(0, clipYBot - clipYTop));
    targetCtx.clip();

    // Soft underwater edge attenuation + seawater tint via filter (fallback-safe)
    const bright = Math.round(clamp(100 - depthNorm * 58 - tintAlpha * 16, 36, 102));
    const sat = Math.round(clamp(96 - depthNorm * 35, 55, 100));
    targetCtx.filter = `brightness(${bright}%) saturate(${sat}%)`;

    if (clipYTop >= waveY - 2 && depthNorm < 0.45) {
      // Subtle physical horizontal underwater wave refraction ripple across submerged limbs
      const stripH = 6;
      const startSy = Math.max(0, Math.floor(clipYTop - drawY));
      const endSy = Math.min(bufH, Math.ceil(clipYBot - drawY));
      for (let sy = startSy; sy < endSy; sy += stripH) {
        const sh = Math.min(stripH, endSy - sy);
        const dy = drawY + sy;
        const depthBelowSurf = Math.max(0, dy - waveY);
        const refractDx =
          Math.sin(depthBelowSurf * 0.08 + simTime * 3.6) *
          clamp(depthBelowSurf * 0.015, 0, 2.2);
        targetCtx.drawImage(
          atlas.bufferCanvas,
          0,
          sy,
          bufW,
          sh,
          drawX + refractDx,
          dy,
          bufW,
          sh
        );
      }
    } else {
      targetCtx.drawImage(atlas.bufferCanvas, drawX, drawY);
    }

    targetCtx.filter = "none";
    targetCtx.restore();
  };

  if (crossesSurface) {
    // Above water: clean natural daylight air pass
    targetCtx.save();
    targetCtx.beginPath();
    targetCtx.rect(0, 0, targetCtx.canvas.width, waveY);
    targetCtx.clip();
    targetCtx.drawImage(atlas.bufferCanvas, drawX, drawY);
    targetCtx.restore();

    // Below water: seawater refraction & light attenuation pass
    paintSubmergedPass(0.42, waveY, targetCtx.canvas.height);

    // Subtle waterline meniscus ring where diver's body meets surface
    targetCtx.save();
    for (let r = 0; r < 2; r++) {
      const rw = (28 + r * 14) * (1 + Math.sin(simTime * 2.4 + r) * 0.07);
      targetCtx.strokeStyle = `rgba(232, 246, 252, ${0.36 - r * 0.14})`;
      targetCtx.lineWidth = r === 0 ? 1.3 : 0.9;
      targetCtx.beginPath();
      targetCtx.ellipse(screenX + 4, waveY + r * 2, rw, 3.0 + r * 1.4, 0, 0, Math.PI * 2);
      targetCtx.stroke();
    }
    targetCtx.restore();
  } else {
    paintSubmergedPass(clamp(0.28 + depthNorm * 0.45, 0.28, 0.72), 0, targetCtx.canvas.height);
  }

  return {
    headPos: headPosScreen,
    headAngle,
    finNearTip,
    finFarTip,
    handNearTip,
    crossesSurface,
  };
}
