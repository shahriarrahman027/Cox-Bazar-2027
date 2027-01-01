/**
 * Articulated human freediver skeletal rig & volumetric underwater renderer.
 * Models shoulder, elbow, hip, knee, ankle, fin flex, and torso pike/roll
 * kinematics across surface treading, 90° head-first duck-dive entry, active
 * underwater swimming, and deep descent.
 */

export interface FreediverPoseParams {
  /** World vertical coordinate of diver hip center (0 = water surface) */
  diverWorldY: number;
  /** Vertical velocity (+ downward dive, - upward swim) */
  diverVelY: number;
  /** Smoothly interpolated biomechanical depth phase [0..3] */
  depthPhase: number;
  /** Duck-dive entry progress [0..1]: active when entering water from Step 1 -> Step 2 */
  duckDiveT: number;
  /** Continuous swimming stroke clock in radians */
  swimClock: number;
  /** Normalized ocean depth [0..1] for spectral light & color attenuation */
  depthNorm: number;
  /** Screen Y of the animated water surface wave line */
  waterlineScreenY: number;
  /** Total height reference in CSS px (~190–245px) */
  scalePx: number;
  /** Center X on canvas */
  screenX: number;
  /** Hip center Y on canvas */
  screenY: number;
  /** Global simulation time (for subtle water meniscus motion) */
  simTime: number;
}

interface Vec2 {
  x: number;
  y: number;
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

function limbEnd(origin: Vec2, angleRad: number, length: number): Vec2 {
  return {
    x: origin.x + Math.cos(angleRad) * length,
    y: origin.y + Math.sin(angleRad) * length,
  };
}

/**
 * Draws a tapered, shaded anatomical wetsuit limb segment between p1 and p2
 * with subtle top-lit catchlight so limbs read volumetrically instead of flat lines.
 */
function drawAnatomicalSegment(
  ctx: CanvasRenderingContext2D,
  p1: Vec2,
  p2: Vec2,
  r1: number,
  r2: number,
  baseColor: string,
  highlightColor: string,
  shadowColor: string
) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return;

  const angle = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(p1.x, p1.y);
  ctx.rotate(angle);

  // Tapered organic contour
  ctx.beginPath();
  ctx.moveTo(0, -r1);
  ctx.bezierCurveTo(len * 0.35, -r1 * 1.02, len * 0.7, -r2 * 1.04, len, -r2);
  ctx.arc(len, 0, r2, -Math.PI / 2, Math.PI / 2);
  ctx.bezierCurveTo(len * 0.7, r2 * 1.04, len * 0.35, r1 * 1.02, 0, r1);
  ctx.arc(0, 0, r1, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();

  const maxR = Math.max(r1, r2);
  const grad = ctx.createLinearGradient(0, -maxR, 0, maxR);
  grad.addColorStop(0, highlightColor);
  grad.addColorStop(0.32, baseColor);
  grad.addColorStop(1, shadowColor);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.restore();
}

/**
 * Draws a realistic curved, flexing long freediving fin blade attached at the ankle.
 */
function drawDivingFin(
  ctx: CanvasRenderingContext2D,
  ankle: Vec2,
  footAngle: number,
  flexOffset: number,
  length: number,
  baseColor: string,
  highlightColor: string,
  isFar: boolean
) {
  const heelDir = footAngle;
  ctx.save();
  ctx.translate(ankle.x, ankle.y);
  ctx.rotate(heelDir);
  if (isFar) ctx.globalAlpha *= 0.84;

  // Foot pocket
  ctx.fillStyle = baseColor;
  ctx.beginPath();
  ctx.moveTo(-2, -4.5);
  ctx.lineTo(length * 0.28, -3.5);
  ctx.lineTo(length * 0.28, 3.8);
  ctx.lineTo(-2, 4.5);
  ctx.closePath();
  ctx.fill();

  // Long tapered carbon blade flexing elastically with stroke velocity
  const tipY = flexOffset * length * 0.24;
  ctx.beginPath();
  ctx.moveTo(length * 0.22, -3.2);
  ctx.quadraticCurveTo(length * 0.62, -4.8 + tipY * 0.45, length, -6.2 + tipY);
  ctx.lineTo(length * 0.96, 5.2 + tipY);
  ctx.quadraticCurveTo(length * 0.6, 4.2 + tipY * 0.45, length * 0.22, 3.2);
  ctx.closePath();

  const bladeGrad = ctx.createLinearGradient(length * 0.2, -5, length, 5 + tipY);
  bladeGrad.addColorStop(0, baseColor);
  bladeGrad.addColorStop(0.55, highlightColor);
  bladeGrad.addColorStop(1, baseColor);
  ctx.fillStyle = bladeGrad;
  ctx.fill();
  ctx.restore();
}

export function drawRiggedFreediver(
  ctx: CanvasRenderingContext2D,
  params: FreediverPoseParams
): {
  headPos: Vec2;
  headAngle: number;
  waterIntersectionX: number | null;
} {
  const {
    diverVelY,
    depthPhase,
    duckDiveT,
    swimClock,
    depthNorm,
    waterlineScreenY,
    scalePx: L,
    screenX,
    screenY,
    simTime,
  } = params;

  // ---- 1. Compute Biomechanical Posture Across Phases 0 -> 1 -> 2 -> 3 ----
  // Canvas angle convention: 0 = +X (right), +PI/2 = +Y (downward), -PI/2 = -Y (upward).
  // Torso vector points FROM hips TOWARD head; Leg vector points FROM hips TOWARD fins.

  // Smooth phase weights
  const wSurface = 1 - smoothstep(0.05, 0.85, depthPhase);
  const wShallow = smoothstep(0.15, 0.95, depthPhase) * (1 - smoothstep(1.15, 1.95, depthPhase));
  const wSwim = smoothstep(1.15, 1.95, depthPhase) * (1 - smoothstep(2.15, 2.95, depthPhase));
  const wDeep = smoothstep(2.15, 2.95, depthPhase);

  // Duck-dive curves when actively entering water from Step 1 -> Step 2 (duckDiveT in 0..1)
  // 0.0..0.42: torso bends ~90 deg forward head-first while legs hold near horizontal/surface
  // 0.42..0.82: legs lift cleanly up above the surface and align vertically with descending torso
  // 0.82..1.00: streamlined vertical dive gliding into Step 2 shallow depth
  const activeDuck = clamp(duckDiveT, 0, 1);
  const duckWeight = Math.sin(activeDuck * Math.PI); // peaks cleanly during entry
  const pikeCurve =
    activeDuck < 0.45
      ? smoothstep(0.0, 0.42, activeDuck)
      : 1 - smoothstep(0.45, 0.85, activeDuck);

  // Upright at surface (-PI/2 = head straight UP), descending ~72 deg head-first in Step 2 (+1.22 rad),
  // leveling to ~26 deg athletic underwater swim in Step 3 (+0.45 rad), steeper ~54 deg descent in Step 4 (+0.94 rad)
  const ascending = diverVelY < -28;
  const ascentStrength = clamp(-diverVelY / 280, 0, 1);

  const surfaceTorsoAngle = -Math.PI / 2 + 0.12 + Math.sin(simTime * 1.4) * 0.03;
  const shallowDiveTorsoAngle = 1.18 + Math.sin(swimClock * 0.5) * 0.04; // ~68 deg downward
  const swimTorsoAngle = 0.42 + Math.sin(swimClock) * 0.04; // ~24 deg natural underwater swim
  const deepDescentTorsoAngle = 0.92 + Math.sin(swimClock) * 0.04; // ~53 deg deep descent

  let torsoAngle =
    wSurface * surfaceTorsoAngle +
    wShallow * shallowDiveTorsoAngle +
    wSwim * swimTorsoAngle +
    wDeep * deepDescentTorsoAngle;

  // Apply dynamic velocity pitch tilt (ascending tilts head smoothly UP; fast diving steepens nose-down)
  if (ascending) {
    torsoAngle = lerp(torsoAngle, -0.78 - ascentStrength * 0.35, ascentStrength * 0.88);
  } else if (diverVelY > 30 && depthPhase > 0.45) {
    const downBoost = clamp((diverVelY - 30) / 360, 0, 0.42);
    torsoAngle += downBoost;
  }

  // Override torso bend smoothly during the 90° duck-dive pike (hinging head-first down!)
  if (activeDuck > 0.01 && activeDuck < 0.99 && !ascending) {
    const duckTorsoTarget = lerp(0.15, 1.36, smoothstep(0.05, 0.55, activeDuck));
    torsoAngle = lerp(torsoAngle, duckTorsoTarget, clamp(duckWeight * 1.25, 0, 1));
  }

  // Leg base angle (away from torso direction: upright surface = +PI/2 straight down;
  // during duck-dive pike legs lag behind horizontal -> rise UP (-PI/2) above water before following straight behind torso!)
  const straightLegAxis = torsoAngle + Math.PI;
  let hipBaseAxis = straightLegAxis;
  if (activeDuck > 0.01 && activeDuck < 0.98 && !ascending) {
    // Wait until torso folds ~90 deg, then lift straight legs up overhead (-1.35 rad) into vertical entry
    const legLiftPhase = smoothstep(0.28, 0.65, activeDuck);
    const duckLegTarget = lerp(
      Math.PI * 0.48,
      -Math.PI * 0.54,
      legLiftPhase
    );
    const alignDone = smoothstep(0.68, 0.98, activeDuck);
    hipBaseAxis = lerp(
      lerp(straightLegAxis, duckLegTarget, pikeCurve * 0.85 + (1 - alignDone) * 0.35),
      straightLegAxis,
      alignDone
    );
  }

  // ---- 2. Joint Articulations (Shoulders, Elbows, Hips, Knees, Ankles) ----
  const isTreading = wSurface > 0.6 && activeDuck < 0.1;
  const swimEffort = clamp(1 - wSurface * 0.65 + clamp(Math.abs(diverVelY) / 280, 0, 0.6), 0.35, 1.6);

  // Leg kicks: smooth alternating bi-fin flutter kicks (zero kick stiffness!)
  const kickAmp = isTreading ? 0.16 : 0.3 * (1 - pikeCurve * 0.72) * swimEffort;
  const legSwingL = Math.sin(swimClock) * kickAmp;
  const legSwingR = Math.sin(swimClock + Math.PI) * kickAmp;

  // Knee bends naturally during backward recovery and straightens during power down-kick
  const kneeBendL = isTreading
    ? 0.38 + Math.sin(swimClock + 1.1) * 0.18
    : 0.24 + Math.max(0, -Math.cos(swimClock)) * 0.32 * (1 - pikeCurve * 0.85);
  const kneeBendR = isTreading
    ? 0.38 + Math.sin(swimClock + Math.PI + 1.1) * 0.18
    : 0.24 + Math.max(0, -Math.cos(swimClock + Math.PI)) * 0.32 * (1 - pikeCurve * 0.85);

  // Ankle & elastic fin blade whip
  const ankleFlexL = Math.cos(swimClock - 0.5) * 0.24 * (1 - pikeCurve * 0.8);
  const ankleFlexR = Math.cos(swimClock + Math.PI - 0.5) * 0.24 * (1 - pikeCurve * 0.8);

  // Arm swimming strokes (alternating underwater freestyle / breaststroke entry sweep)
  // During duck dive (activeDuck in 0.2..0.75): symmetric downward pull sweep to pull body under
  const armPullDuck = smoothstep(0.18, 0.72, activeDuck);
  const computeArmPose = (phaseOffset: number) => {
    if (isTreading) {
      // Gentle underwater sculling below waterline
      const scull = Math.sin(swimClock * 0.75 + phaseOffset) * 0.28;
      return {
        shoulder: torsoAngle + Math.PI * 0.76 + scull,
        elbowBend: -0.78 - Math.cos(swimClock * 0.75 + phaseOffset) * 0.2,
      };
    }
    if (activeDuck > 0.12 && activeDuck < 0.86 && !ascending) {
      // Streamlined forward reach -> powerful underwater breaststroke pull-down
      const sweep = lerp(-0.18, Math.PI * 0.78, armPullDuck);
      return {
        shoulder: torsoAngle + sweep,
        elbowBend: Math.sin(armPullDuck * Math.PI) * 0.45,
      };
    }
    // Natural alternating underwater swimming strokes (Steps 3, 4 & upward ascent)
    const cyc = (swimClock * 0.55 + phaseOffset) % (Math.PI * 2);
    // Smooth reach forward (0..PI) vs power pull under chest (PI..2PI)
    const strokeAngle = Math.sin(cyc) * 0.95 + Math.PI * 0.42;
    const bend = 0.25 + (0.5 - 0.5 * Math.cos(cyc)) * 0.85;
    return {
      shoulder: torsoAngle + strokeAngle,
      elbowBend: bend,
    };
  };

  const armFar = computeArmPose(Math.PI);
  const armNear = computeArmPose(0);

  // ---- 3. Compute World-to-Canvas Skeletal Joint Coordinates ----
  const hip: Vec2 = { x: screenX, y: screenY };
  const waistLen = L * 0.13;
  const chestLen = L * 0.18;
  const neckLen = L * 0.045;
  const upperArmLen = L * 0.145;
  const forearmLen = L * 0.135;
  const thighLen = L * 0.21;
  const shinLen = L * 0.2;
  const finLen = L * 0.21;

  // Spine curves slightly with swimming undulation
  const spineFlex = isTreading ? 0 : Math.sin(swimClock) * 0.06;
  const waist = limbEnd(hip, torsoAngle + spineFlex * 0.4, waistLen);
  const shoulder = limbEnd(waist, torsoAngle - spineFlex * 0.3, chestLen);
  const headAngle = torsoAngle - (isTreading ? 0.12 : 0.06);
  const neck = limbEnd(shoulder, headAngle, neckLen);
  const head = limbEnd(neck, headAngle, L * 0.055);

  // Far & Near Arm joints
  const elbowFar = limbEnd(shoulder, armFar.shoulder, upperArmLen);
  const handFar = limbEnd(elbowFar, armFar.shoulder + armFar.elbowBend, forearmLen);

  const elbowNear = limbEnd(shoulder, armNear.shoulder, upperArmLen);
  const handNear = limbEnd(elbowNear, armNear.shoulder + armNear.elbowBend, forearmLen);

  // Far & Near Leg joints (slightly bent toward natural anatomical knee direction)
  const kneeSign = 1; // knees bend naturally backward relative to chest side
  const thighAngleFar = hipBaseAxis + legSwingL;
  const kneeFar = limbEnd(hip, thighAngleFar, thighLen);
  const shinAngleFar = thighAngleFar + kneeSign * kneeBendL;
  const ankleFar = limbEnd(kneeFar, shinAngleFar, shinLen);

  const thighAngleNear = hipBaseAxis + legSwingR;
  const kneeNear = limbEnd(hip, thighAngleNear, thighLen);
  const shinAngleNear = thighAngleNear + kneeSign * kneeBendR;
  const ankleNear = limbEnd(kneeNear, shinAngleNear, shinLen);

  // ---- 4. Spectral Depth-Matched Palette Helper ----
  const shadeScale = clamp(1 - depthNorm * 0.58, 0.34, 1.0);
  const mixChannel = (r: number, g: number, b: number, tintFactor: number) => {
    const wr = lerp(r, 8, tintFactor) * shadeScale;
    const wg = lerp(g, 42, tintFactor) * shadeScale;
    const wb = lerp(b, 64, tintFactor) * (0.45 + 0.55 * shadeScale);
    return `rgb(${Math.round(wr)}, ${Math.round(wg)}, ${Math.round(wb)})`;
  };

  const renderDiverBody = (submergedTint: number) => {
    const suitBase = mixChannel(24, 34, 42, submergedTint);
    const suitHi = mixChannel(58, 78, 92, submergedTint);
    const suitShadow = mixChannel(8, 14, 20, submergedTint);

    const farBase = mixChannel(16, 24, 31, submergedTint + 0.14);
    const farHi = mixChannel(36, 52, 64, submergedTint + 0.14);
    const farShadow = mixChannel(5, 10, 15, submergedTint + 0.14);

    const skinBase = mixChannel(184, 134, 106, submergedTint * 0.88);
    const skinHi = mixChannel(215, 166, 136, submergedTint * 0.88);
    const skinShadow = mixChannel(112, 76, 58, submergedTint * 0.88);

    // 4a. Far Arm & Far Leg (drawn behind torso for real 3D overlap)
    drawDivingFin(
      ctx,
      ankleFar,
      shinAngleFar + ankleFlexL * 0.6,
      ankleFlexL,
      finLen,
      farBase,
      farHi,
      true
    );
    drawAnatomicalSegment(ctx, hip, kneeFar, L * 0.044, L * 0.032, farBase, farHi, farShadow);
    drawAnatomicalSegment(ctx, kneeFar, ankleFar, L * 0.031, L * 0.02, farBase, farHi, farShadow);

    drawAnatomicalSegment(ctx, shoulder, elbowFar, L * 0.03, L * 0.023, farBase, farHi, farShadow);
    drawAnatomicalSegment(ctx, elbowFar, handFar, L * 0.022, L * 0.016, farBase, farHi, farShadow);
    drawAnatomicalSegment(
      ctx,
      handFar,
      limbEnd(handFar, armFar.shoulder + armFar.elbowBend, L * 0.038),
      L * 0.016,
      L * 0.01,
      skinBase,
      skinHi,
      skinShadow
    );

    // 4b. Sculpted Torso (Hips -> Waist -> Broad Chest)
    drawAnatomicalSegment(ctx, hip, waist, L * 0.052, L * 0.045, suitBase, suitHi, suitShadow);
    drawAnatomicalSegment(ctx, waist, shoulder, L * 0.046, L * 0.064, suitBase, suitHi, suitShadow);

    // Weight belt detail on freediver waist
    ctx.save();
    ctx.translate(waist.x, waist.y);
    ctx.rotate(torsoAngle);
    ctx.fillStyle = mixChannel(48, 56, 62, submergedTint);
    ctx.fillRect(-L * 0.012, -L * 0.046, L * 0.024, L * 0.092);
    ctx.restore();

    // 4c. Neck, Head, Neoprene Hood/Hair, Dive Mask & Face Profile
    drawAnatomicalSegment(ctx, shoulder, neck, L * 0.034, L * 0.028, suitBase, suitHi, suitShadow);

    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(headAngle);

    // Lower face / jaw & cheek
    ctx.fillStyle = skinBase;
    ctx.beginPath();
    ctx.ellipse(L * 0.01, L * 0.018, L * 0.042, L * 0.036, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Hood / Skull silhouette
    ctx.fillStyle = suitBase;
    ctx.beginPath();
    ctx.ellipse(-L * 0.008, -L * 0.006, L * 0.048, L * 0.042, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Freediving low-volume tempered mask lens (facing chest side slightly downward in upright or forward)
    ctx.fillStyle = mixChannel(78, 138, 168, submergedTint * 0.4);
    ctx.strokeStyle = suitShadow;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(L * 0.026, L * 0.024, L * 0.016, L * 0.022, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 4d. Near Leg & Flexible Blade Fin
    drawDivingFin(
      ctx,
      ankleNear,
      shinAngleNear + ankleFlexR * 0.6,
      ankleFlexR,
      finLen,
      suitBase,
      suitHi,
      false
    );
    drawAnatomicalSegment(ctx, hip, kneeNear, L * 0.046, L * 0.034, suitBase, suitHi, suitShadow);
    drawAnatomicalSegment(ctx, kneeNear, ankleNear, L * 0.032, L * 0.021, suitBase, suitHi, suitShadow);

    // 4e. Near Arm (Upper Arm, Elbow, Forearm & Exposed Hand)
    drawAnatomicalSegment(ctx, shoulder, elbowNear, L * 0.032, L * 0.024, suitBase, suitHi, suitShadow);
    drawAnatomicalSegment(ctx, elbowNear, handNear, L * 0.023, L * 0.017, suitBase, suitHi, suitShadow);
    drawAnatomicalSegment(
      ctx,
      handNear,
      limbEnd(handNear, armNear.shoulder + armNear.elbowBend, L * 0.04),
      L * 0.017,
      L * 0.01,
      skinBase,
      skinHi,
      skinShadow
    );
  };

  // ---- 5. Waterline Split Clipping & Surface Meniscus Ripples ----
  // Compute wave-perturbed waterline near diver's X coordinate
  const waveY =
    waterlineScreenY +
    Math.sin(screenX * 0.018 + simTime * 2.1) * 4.2 +
    Math.cos(screenX * 0.031 - simTime * 1.5) * 2.4;

  // Check if any part of the diver intersects the waterline (Steps 1 & Step 2 duck-dive entry!)
  const minDiverY = Math.min(head.y, ankleNear.y, ankleFar.y) - L * 0.25;
  const maxDiverY = Math.max(head.y, ankleNear.y, ankleFar.y) + L * 0.25;
  const crossesSurface = minDiverY < waveY && maxDiverY > waveY && depthNorm < 0.35;

  if (crossesSurface) {
    // Above-water body section (sunlit air)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, ctx.canvas.width, waveY);
    ctx.clip();
    renderDiverBody(0.0);
    ctx.restore();

    // Below-water body section (refracted seawater tint attenuation)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, waveY, ctx.canvas.width, ctx.canvas.height - waveY);
    ctx.clip();
    renderDiverBody(0.45);
    ctx.restore();

    // Subtle organic water meniscus ripple lines hugging where the diver breaks the surface
    ctx.save();
    for (let r = 0; r < 2; r++) {
      const rippleW = (L * 0.16 + r * 14) * (1 + Math.sin(simTime * 2.6 + r) * 0.08);
      ctx.strokeStyle = `rgba(236, 248, 253, ${0.42 - r * 0.16})`;
      ctx.lineWidth = r === 0 ? 1.5 : 1.0;
      ctx.beginPath();
      ctx.ellipse(screenX + r * 3, waveY + r * 2.5, rippleW, 3.2 + r * 1.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Fully submerged (Steps 2->4 underwater descent)
    const underwaterTint = clamp(0.28 + depthNorm * 0.55, 0.28, 0.86);
    renderDiverBody(underwaterTint);
  }

  return {
    headPos: head,
    headAngle,
    waterIntersectionX: crossesSurface ? screenX : null,
  };
}
