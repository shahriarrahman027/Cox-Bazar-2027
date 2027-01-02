import * as THREE from "three";

export const WATER_SURFACE_Y = 0.095;

export const STEP_TARGET_DEPTHS = [0.0, 4.2, 9.2, 15.5] as const;

export interface WaveSample {
  y: number;
  normalX: number;
  normalZ: number;
}

const SWELL_COMPONENTS = [
  { dx: 0.86 / Math.hypot(0.86, 0.51), dz: 0.51 / Math.hypot(0.86, 0.51), k: 0.78, w: 0.92, p: 0.0, a: 0.022 },
  { dx: -0.54 / Math.hypot(-0.54, 0.84), dz: 0.84 / Math.hypot(-0.54, 0.84), k: 1.38, w: 1.24, p: 1.4, a: 0.013 },
  { dx: 0.28 / Math.hypot(0.28, -0.96), dz: -0.96 / Math.hypot(0.28, -0.96), k: 2.45, w: 1.58, p: 2.7, a: 0.006 },
  { dx: -0.92 / Math.hypot(-0.92, -0.39), dz: -0.39 / Math.hypot(-0.92, -0.39), k: 4.10, w: 1.95, p: 0.8, a: 0.003 },
] as const;

/** Evaluate the exact ocean swell height and surface normal slope at world (x, z) for wave-synced floating objects. */
export function evaluateOceanSwell(
  x: number,
  z: number,
  time: number,
  patchCenterX: number,
  patchCenterZ: number,
  out: WaveSample
): WaveSample {
  const dist = Math.hypot(x - patchCenterX, z - patchCenterZ);
  const tFade = Math.min(1, Math.max(0, (dist - 26.0) / 36.0));
  const farFade = 1.0 - tFade * tFade * (3.0 - 2.0 * tFade);

  let y = WATER_SURFACE_Y;
  let dhdx = 0;
  let dhdz = 0;

  for (const s of SWELL_COMPONENTS) {
    const ph = (x * s.dx + z * s.dz) * s.k - time * s.w + s.p;
    const amp = s.a * farFade;
    y += amp * Math.sin(ph);
    const dAmp = amp * s.k * Math.cos(ph);
    dhdx += s.dx * dAmp;
    dhdz += s.dz * dAmp;
  }

  out.y = y;
  out.normalX = -dhdx;
  out.normalZ = -dhdz;
  return out;
}

export interface OceanCausticsUniforms {
  uTime: { value: number };
  uWaterY: { value: number };
  uSunDir: { value: THREE.Vector3 };
  uCausticStrength: { value: number };
  uCameraDepth: { value: number };
  uCausticColor: { value: THREE.Color };
}

// Coastal headland silhouette preserved for Dark Mode moonlit coastline horizon
function evaluateHeadlandSilhouette(alpha: number, depthCross: number): { height: number; shoreShift: number } {
  const startEnv = THREE.MathUtils.smoothstep(alpha, 0.095, 0.25);
  const farEnv = 1.0 - THREE.MathUtils.smoothstep(alpha, 1.18, 1.38);
  const mask = startEnv * farEnv;

  const ridgeA = Math.sin((alpha - 0.10) * 5.2) * 0.5 + 0.5;
  const ridgeB = Math.sin((alpha - 0.10) * 11.4 + 0.9) * 0.5 + 0.5;
  const ridgeC = Math.sin((alpha - 0.10) * 23.0 + 2.1) * 0.5 + 0.5;
  const spur = Math.sin((alpha - 0.10) * 17.5 - 0.6) * 0.5 + 0.5;

  const foreRamp = THREE.MathUtils.smoothstep(depthCross, 0.06, 0.34);
  const midCrest = Math.exp(-Math.pow((depthCross - 0.46) / 0.26, 2.0));
  const backRidge = Math.exp(-Math.pow((depthCross - 0.80) / 0.20, 2.0));

  const mainHeight = (1.35 + 1.55 * ridgeA + 0.62 * ridgeB + 0.24 * ridgeC) * midCrest * foreRamp;
  const backdropHeight =
    (1.95 + 1.65 * (1.0 - ridgeA * 0.65) + 0.72 * ridgeB) *
    backRidge *
    THREE.MathUtils.smoothstep(alpha, 0.16, 0.38);
  const footSlope =
    (0.28 + 0.32 * spur) *
    THREE.MathUtils.smoothstep(depthCross, 0.03, 0.22) *
    (1.0 - THREE.MathUtils.smoothstep(depthCross, 0.32, 0.56));

  const shoreShelf = THREE.MathUtils.lerp(-0.22, 0.05, THREE.MathUtils.smoothstep(depthCross, 0.0, 0.065));
  const rawElev = shoreShelf + (mainHeight + backdropHeight + footSlope) * mask;

  const shoreShift = (Math.sin(alpha * 7.8) * 1.15 + Math.cos(alpha * 15.2 + 0.6) * 0.48) * mask;

  return {
    height: WATER_SURFACE_Y + rawElev,
    shoreShift,
  };
}

/** Build curved coastal headland geometry for Dark Mode moonlit coastline horizon. */
function createNightHeadlandGeometry(): THREE.BufferGeometry {
  const segA = 160;
  const segR = 32;
  const alphaMin = 0.07;
  const alphaMax = 1.40;
  const radiusNear = 52.0;
  const radiusDepth = 12.0;

  const vertCount = (segA + 1) * (segR + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const depthLayerAttr = new Float32Array(vertCount);
  const indices: number[] = [];

  const samplePos = (alpha: number, depthCross: number, out: THREE.Vector3) => {
    const { height, shoreShift } = evaluateHeadlandSilhouette(alpha, depthCross);
    const r = radiusNear + depthCross * radiusDepth + shoreShift * (1.0 - depthCross * 0.5);
    out.set(-Math.cos(alpha) * r, height, -Math.sin(alpha) * r);
    return out;
  };

  const pC = new THREE.Vector3();
  const pR = new THREE.Vector3();
  const pL = new THREE.Vector3();
  const pF = new THREE.Vector3();
  const pB = new THREE.Vector3();
  const tU = new THREE.Vector3();
  const tV = new THREE.Vector3();
  const nVec = new THREE.Vector3();

  const epsA = (alphaMax - alphaMin) / segA;
  const epsD = 1.0 / segR;

  let ptr = 0;
  for (let i = 0; i <= segA; i++) {
    const u = i / segA;
    const alpha = THREE.MathUtils.lerp(alphaMin, alphaMax, u);
    for (let j = 0; j <= segR; j++) {
      const v = j / segR;
      samplePos(alpha, v, pC);

      positions[ptr * 3] = pC.x;
      positions[ptr * 3 + 1] = pC.y;
      positions[ptr * 3 + 2] = pC.z;

      samplePos(alpha + epsA * 0.5, v, pR);
      samplePos(alpha - epsA * 0.5, v, pL);
      samplePos(alpha, Math.min(1.0, v + epsD * 0.5), pB);
      samplePos(alpha, Math.max(0.0, v - epsD * 0.5), pF);

      tU.subVectors(pR, pL);
      tV.subVectors(pB, pF);
      nVec.crossVectors(tV, tU).normalize();
      if (nVec.y < 0) nVec.negate();

      normals[ptr * 3] = nVec.x;
      normals[ptr * 3 + 1] = nVec.y;
      normals[ptr * 3 + 2] = nVec.z;

      uvs[ptr * 2] = u;
      uvs[ptr * 2 + 1] = v;
      depthLayerAttr[ptr] = v;
      ptr++;
    }
  }

  const rowStride = segR + 1;
  for (let i = 0; i < segA; i++) {
    for (let j = 0; j < segR; j++) {
      const a = i * rowStride + j;
      const b = (i + 1) * rowStride + j;
      const c = (i + 1) * rowStride + (j + 1);
      const d = i * rowStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute("aDepthLayer", new THREE.BufferAttribute(depthLayerAttr, 1));
  geo.setIndex(indices);
  return geo;
}

const SKY_SHARED_GLSL = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      v += a * noise2(p);
      p = rot * p * 2.06;
      a *= 0.5;
    }
    return v;
  }

  float evalStarLayer(vec2 sphereUv, float scale, float seedOffset, float threshold) {
    vec2 grid = sphereUv * scale;
    vec2 id = floor(grid);
    vec2 gv = fract(grid) - 0.5;
    float rnd = hash21(id + seedOffset);
    if (rnd < threshold) return 0.0;
    vec2 starOff = vec2(hash21(id + 11.7 + seedOffset), hash21(id + 37.3 + seedOffset)) - 0.5;
    float d = length(gv - starOff * 0.62);
    float core = exp(-d * d * 190.0);
    float mag = smoothstep(threshold, 1.0, rnd);
    return core * mag;
  }

  // Exact panorama UV projection calibrated to coastal-bay-panorama.jpg (horizon at v = 0.353)
  vec2 coastalBayUv(vec3 dir) {
    float az = atan(-dir.z, -dir.x);
    float u = az * 0.96 + 0.45;
    float v = clamp(0.353 + (dir.y + 0.0124) * 2.95, 0.02, 0.995);
    return vec2(u, v);
  }

  // Day (Light Mode: photorealistic tropical coastal bay panorama + preserved golden-yellow sun & halo)
  // Night (Dark Mode: preserved starry midnight sky + crisp realistic moon with maria + silver halo)
  vec3 evalThemeAboveSky(
    vec3 dir,
    vec3 celestialDir,
    sampler2D bayTex,
    float hasBayTex,
    vec3 dayHoriz,
    vec3 dayMid,
    vec3 dayZenith,
    vec3 nightHoriz,
    vec3 nightMid,
    vec3 nightZenith,
    float nightMix,
    float time,
    bool includeDiscAndStars
  ) {
    float yPos = max(dir.y, 0.0);
    float skyLow = smoothstep(0.0, 0.018, yPos);
    float skyHigh = pow(clamp(yPos * 6.5, 0.0, 1.0), 0.72);
    float celCos = max(dot(dir, celestialDir), 0.0);

    // --- LIGHT MODE: PHOTOREALISTIC TROPICAL COASTAL BAY PANORAMA + GOLDEN SUN ---
    vec3 dayCol = vec3(0.0);
    if (nightMix < 0.999) {
      vec3 analyticDay = mix(dayHoriz, dayMid, skyLow);
      analyticDay = mix(analyticDay, dayZenith, skyHigh);

      if (hasBayTex > 0.5) {
        vec2 panoUv = coastalBayUv(dir);
        vec3 panoSample = texture2D(bayTex, panoUv).rgb;
        // Blend smoothly to deep azure sky only at very steep overhead angles above the panorama frame
        float upperSkyCap = smoothstep(0.16, 0.34, dir.y);
        dayCol = mix(panoSample, dayZenith, upperSkyCap);
      } else {
        dayCol = analyticDay;
      }

      // Continuous photographic atmospheric scattering around distant coastal sun (no hard circular border)
      float ang2 = max(0.0, 1.0 - celCos) * 2.0;
      float skyMask = smoothstep(-0.025, 0.16, dir.y);
      float wideScatter = exp(-ang2 * 44.0) * skyMask;
      float softHalo = exp(-ang2 * 380.0) * skyMask;

      dayCol = mix(dayCol, vec3(0.96, 0.94, 0.84), clamp(wideScatter * 0.24, 0.0, 0.34));
      dayCol = mix(dayCol, vec3(1.0, 0.95, 0.78), clamp(softHalo * 0.56, 0.0, 0.72));

      if (includeDiscAndStars) {
        float sunVis = smoothstep(-0.015, 0.025, dir.y);
        float solarGlow = exp(-ang2 * 3800.0) * sunVis;
        float solarHeart = exp(-ang2 * 22000.0) * sunVis;
        dayCol = mix(dayCol, vec3(1.0, 0.955, 0.80), clamp(solarGlow * 0.82, 0.0, 0.90));
        dayCol += vec3(0.24, 0.21, 0.13) * solarHeart;
      }
    }

    // --- DARK MODE: REALISTIC MOONLIT NIGHT (UNCHANGED) ---
    vec3 nightCol = vec3(0.0);
    if (nightMix > 0.001) {
      nightCol = mix(nightHoriz, nightMid, skyLow);
      nightCol = mix(nightCol, nightZenith, skyHigh);

      float cloudMask = 0.0;
      if (yPos > 0.004) {
        vec2 cloudUv = dir.xz / (yPos + 0.060);
        vec2 windShift = vec2(time * 0.0026, time * 0.0012);
        float cBase = fbm3(cloudUv * vec2(0.46, 1.02) + windShift + vec2(3.1, -1.7));
        float cloudDetail = fbm3(cloudUv * vec2(1.05, 1.95) - windShift * 0.60 + vec2(-2.2, 4.4));
        float density = cBase * 0.70 + cloudDetail * 0.30;
        float horizonFade = smoothstep(0.006, 0.036, yPos);
        float nearCelClear = 1.0 - smoothstep(0.994, 0.9996, celCos) * 0.65;
        cloudMask = smoothstep(0.665, 0.875, density) * horizonFade * nearCelClear;
      }

      float skyMask = smoothstep(-0.02, 0.18, dir.y);
      nightCol += vec3(0.07, 0.12, 0.21) * pow(celCos, 24.0) * skyMask;
      nightCol += vec3(0.24, 0.32, 0.44) * pow(celCos, 190.0) * skyMask;

      if (includeDiscAndStars && yPos > 0.004) {
        vec2 sphUv = vec2(atan(dir.z, dir.x), asin(clamp(dir.y, -1.0, 1.0)));
        float s1 = evalStarLayer(sphUv, 82.0, 0.0, 0.80);
        float s2 = evalStarLayer(sphUv, 54.0, 29.4, 0.88);
        float twinkle = 0.82 + 0.18 * sin(time * 1.3 + sphUv.x * 19.0 + sphUv.y * 31.0);
        float starHorizFade = smoothstep(0.005, 0.032, yPos);
        float moonGlareDim = 1.0 - smoothstep(0.985, 0.999, celCos);
        float starCloudDim = 1.0 - clamp(cloudMask * 1.25, 0.0, 1.0);
        float starBright = (s1 * 0.52 + s2 * 0.92) * twinkle * starHorizFade * moonGlareDim * starCloudDim;
        nightCol += vec3(0.84, 0.91, 1.0) * starBright;
      }

      if (cloudMask > 0.001) {
        vec3 nCloud = mix(vec3(0.04, 0.07, 0.12), vec3(0.20, 0.28, 0.38), pow(celCos, 16.0));
        nightCol = mix(nightCol, nCloud, cloudMask * 0.26);
      }

      if (includeDiscAndStars) {
        float moonEdge = smoothstep(0.99974, 0.99982, celCos);
        if (moonEdge > 0.001) {
          vec3 moonRight = normalize(cross(vec3(0.0, 1.0, 0.0), celestialDir));
          vec3 moonUp = normalize(cross(celestialDir, moonRight));
          vec2 moonLocal = vec2(dot(dir, moonRight), dot(dir, moonUp)) / 0.021;
          float r2 = clamp(dot(moonLocal, moonLocal), 0.0, 1.0);
          float limb = mix(0.66, 1.0, sqrt(max(0.0, 1.0 - r2)));
          float maria = fbm3(moonLocal * 2.4 + vec2(1.4, -0.8));
          vec3 moonSurface = mix(vec3(0.62, 0.68, 0.78), vec3(0.96, 0.98, 1.0), smoothstep(0.32, 0.72, maria));
          nightCol = mix(nightCol, moonSurface * limb * 1.18, moonEdge * smoothstep(-0.01, 0.015, dir.y));
        }
      }
    }

    return mix(dayCol, nightCol, nightMix);
  }
`;

const WATER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPatchCenterXZ;

  varying vec3 vWorldPos;
  varying vec3 vWaveNormal;
  varying float vCrest;

  vec3 evalSwell(vec2 p, out vec3 nOut) {
    vec2 d1 = normalize(vec2(0.86, 0.51));
    vec2 d2 = normalize(vec2(-0.54, 0.84));
    vec2 d3 = normalize(vec2(0.28, -0.96));
    vec2 d4 = normalize(vec2(-0.92, -0.39));

    float dist = length(p - uPatchCenterXZ);
    float farFade = 1.0 - smoothstep(26.0, 62.0, dist);

    float ph1 = dot(p, d1) * 0.78 - uTime * 0.92;
    float ph2 = dot(p, d2) * 1.38 - uTime * 1.24 + 1.4;
    float ph3 = dot(p, d3) * 2.45 - uTime * 1.58 + 2.7;
    float ph4 = dot(p, d4) * 4.10 - uTime * 1.95 + 0.8;

    float a1 = 0.022 * farFade;
    float a2 = 0.013 * farFade;
    float a3 = 0.006 * farFade;
    float a4 = 0.003 * farFade;

    float y =
      a1 * sin(ph1) +
      a2 * sin(ph2) +
      a3 * sin(ph3) +
      a4 * sin(ph4);

    vec2 xzShift =
      d1 * (a1 * 0.55 * cos(ph1)) +
      d2 * (a2 * 0.50 * cos(ph2)) +
      d3 * (a3 * 0.40 * cos(ph3));

    float dhdx =
      d1.x * (a1 * 0.78 * cos(ph1)) +
      d2.x * (a2 * 1.38 * cos(ph2)) +
      d3.x * (a3 * 2.45 * cos(ph3)) +
      d4.x * (a4 * 4.10 * cos(ph4));

    float dhdz =
      d1.y * (a1 * 0.78 * cos(ph1)) +
      d2.y * (a2 * 1.38 * cos(ph2)) +
      d3.y * (a3 * 2.45 * cos(ph3)) +
      d4.y * (a4 * 4.10 * cos(ph4));

    nOut = normalize(vec3(-dhdx, 1.0, -dhdz));
    return vec3(p.x + xzShift.x, WATER_SURFACE_Y_PLACEHOLDER + y, p.y + xzShift.y);
  }

  void main() {
    vec4 baseWorld = modelMatrix * vec4(position, 1.0);
    vec3 wNorm;
    vec3 displaced = evalSwell(baseWorld.xz, wNorm);
    vWorldPos = displaced;
    vWaveNormal = wNorm;
    vCrest = clamp((displaced.y - (WATER_SURFACE_Y_PLACEHOLDER)) * 24.0 + 0.5, 0.0, 1.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(displaced, 1.0);
  }
`.replaceAll("WATER_SURFACE_Y_PLACEHOLDER", WATER_SURFACE_Y.toFixed(4));

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uNightMix;
  uniform sampler2D uBayTex;
  uniform float uHasBayTex;
  uniform vec3 uSunDir;
  uniform vec3 uSkyCelestialDir;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyZenith;
  uniform vec3 uNightHorizon;
  uniform vec3 uNightMid;
  uniform vec3 uNightZenith;
  uniform vec3 uWaterShallow;
  uniform vec3 uWaterDeep;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uWaterY;

  varying vec3 vWorldPos;
  varying vec3 vWaveNormal;
  varying float vCrest;

  ${SKY_SHARED_GLSL}

  vec3 evalCapillaryNormal(vec2 p, float camDist) {
    float detailFade = 1.0 - smoothstep(5.5, 38.0, camDist);
    if (detailFade <= 0.001) return vec3(0.0, 1.0, 0.0);

    vec2 r1 = normalize(vec2(0.76, -0.65));
    vec2 r2 = normalize(vec2(-0.42, 0.91));
    vec2 r3 = normalize(vec2(0.95, 0.31));
    vec2 r4 = normalize(vec2(-0.83, -0.56));

    float f1 = dot(p, r1) * 7.2 + uTime * 2.05;
    float f2 = dot(p, r2) * 11.8 - uTime * 2.55;
    float f3 = dot(p, r3) * 18.5 + uTime * 3.10;
    float f4 = dot(p, r4) * 29.0 - uTime * 3.70;

    vec2 grad =
      r1 * (0.045 * cos(f1)) +
      r2 * (0.032 * cos(f2)) +
      r3 * (0.020 * cos(f3)) +
      r4 * (0.011 * cos(f4));

    grad *= detailFade;
    return normalize(vec3(-grad.x, 1.0, -grad.y));
  }

  vec3 blendNightHillReflection(vec3 reflDir, vec3 skyRefl) {
    if (uNightMix <= 0.005 || reflDir.x >= -0.05 || reflDir.y < 0.0) return skyRefl;
    float alpha = atan(-reflDir.z, -reflDir.x);
    float ridge = (0.038 + 0.018 * sin(alpha * 5.2)) * smoothstep(0.095, 0.25, alpha);
    if (ridge <= 0.001) return skyRefl;
    float hillMask = (1.0 - smoothstep(ridge * 0.45, ridge * 1.15, reflDir.y)) * smoothstep(0.09, 0.24, alpha);
    vec3 nightHillRefl = mix(vec3(0.02, 0.05, 0.06), uNightHorizon * 0.72, 0.40);
    return mix(skyRefl, nightHillRefl, clamp(hillMask * 0.76 * uNightMix, 0.0, 1.0));
  }

  void main() {
    vec3 toCam = cameraPosition - vWorldPos;
    float camDist = length(toCam);
    vec3 V = toCam / max(camDist, 0.0001);

    vec3 capN = evalCapillaryNormal(vWorldPos.xz, camDist);
    vec3 N = normalize(vWaveNormal + vec3(capN.x * 0.45, 0.0, capN.z * 0.45));

    bool aboveWater = cameraPosition.y > (uWaterY - 0.02);
    vec3 sunDir = normalize(uSunDir);
    vec3 celDir = normalize(uSkyCelestialDir);

    vec3 outColor;
    float outAlpha;

    if (aboveWater) {
      float NoV = clamp(dot(N, V), 0.001, 1.0);
      float fresnel = 0.02 + 0.98 * pow(1.0 - NoV, 5.0);

      vec3 R = reflect(-V, N);
      R.y = max(R.y, 0.001);
      vec3 skyRefl = evalThemeAboveSky(
        normalize(R),
        celDir,
        uBayTex,
        uHasBayTex,
        uSkyHorizon,
        uSkyMid,
        uSkyZenith,
        uNightHorizon,
        uNightMid,
        uNightZenith,
        uNightMix,
        uTime,
        false
      );
      skyRefl = blendNightHillReflection(R, skyRefl);

      // Day: vivid tropical turquoise bay lagoon toward coastal bay right & deeper sapphire ocean toward left
      vec3 viewRay = -V;
      float bayTurquoiseShift = smoothstep(-0.18, 0.34, atan(-viewRay.z, -viewRay.x));
      float scatter = pow(clamp(dot(V, -celDir) * 0.5 + 0.5, 0.0, 1.0), 2.0) * vCrest;
      float nearCaustic = 0.5 + 0.5 * sin(vWorldPos.x * 3.4 + uTime * 1.1) * cos(vWorldPos.z * 3.8 - uTime * 0.9);
      float nearMask = 1.0 - smoothstep(2.5, 11.0, camDist);
      float causticBoost = mix(0.18, 0.04, uNightMix);
      float shallowWeight = clamp(
        0.34 + bayTurquoiseShift * (0.28 * (1.0 - uNightMix)) + scatter * 0.40 + NoV * 0.28 + nearCaustic * nearMask * causticBoost,
        0.0,
        1.0
      );
      vec3 bodyWater = mix(uWaterDeep, uWaterShallow, shallowWeight);

      vec3 Hcel = normalize(celDir + V);
      float ndhCel = max(dot(N, Hcel), 0.0);
      float trailBroad = pow(ndhCel, 46.0) * mix(0.32, 0.16, uNightMix);
      float trailMid = pow(ndhCel, 190.0) * mix(0.76, 0.36, uNightMix);
      float trailCrisp = pow(ndhCel, 860.0) * mix(2.20, 1.05, uNightMix);

      vec3 Htop = normalize(sunDir + V);
      float glintTop = pow(max(dot(N, Htop), 0.0), 420.0) * mix(0.48, 0.16, uNightMix);

      vec3 dayGlintCol = vec3(1.0, 0.93, 0.76);
      vec3 nightGlintCol = vec3(0.72, 0.85, 1.0);
      vec3 celGlint = mix(dayGlintCol, nightGlintCol, uNightMix) * (trailBroad + trailMid + trailCrisp * 0.72 + glintTop);

      outColor = mix(bodyWater, skyRefl, clamp(fresnel * 0.92 + 0.05, 0.0, 1.0)) + celGlint;
      outAlpha = clamp(0.19 + fresnel * 0.81 + (trailBroad + trailMid + trailCrisp) * 0.20, 0.19, 0.98);

      // Seamless far-distance integration: Light Mode waves melt into the bay horizon; Dark Mode uses night horizon fog
      if (uNightMix < 0.999 && uHasBayTex > 0.5) {
        vec2 panoBayUv = coastalBayUv(viewRay);
        vec3 panoSeaCol = texture2D(uBayTex, panoBayUv).rgb;
        float bayMelt = smoothstep(26.0, 62.0, camDist);
        outColor = mix(outColor, mix(panoSeaCol, outColor, uNightMix), bayMelt * (1.0 - uNightMix));
        outAlpha = mix(outAlpha, 1.0, bayMelt * (1.0 - uNightMix));
      }
    } else {
      vec3 Ndown = -N;
      float cosTheta = clamp(dot(Ndown, V), 0.0, 1.0);
      float snellWindow = smoothstep(0.56, 0.84, cosTheta);

      vec3 daySnellTop = vec3(0.82, 0.97, 1.0);
      vec3 nightSnellTop = vec3(0.20, 0.34, 0.48);
      vec3 snellTop = mix(daySnellTop, nightSnellTop, uNightMix);

      vec3 refractedSky = mix(uWaterShallow * mix(1.42, 1.12, uNightMix), snellTop, pow(snellWindow, 1.12));
      float depthFade = exp(-max(0.0, uWaterY - cameraPosition.y) * 0.105);
      refractedSky *= mix(0.28, 1.0, depthFade);

      vec3 H = normalize(vec3(sunDir.x, -sunDir.y, sunDir.z) + V);
      float glitter = pow(max(dot(Ndown, H), 0.0), 150.0) * mix(0.85, 0.32, uNightMix) * snellWindow * depthFade;

      vec3 tirColor = mix(uWaterDeep * 0.88, uWaterShallow * 0.74, vCrest * 0.5);
      outColor = mix(tirColor, refractedSky, snellWindow) + mix(vec3(0.95, 0.99, 1.0), vec3(0.68, 0.82, 0.98), uNightMix) * glitter;
      outAlpha = mix(0.92, 0.60, snellWindow * depthFade);
    }

    float fogFactor = 1.0 - exp(-(uFogDensity * uFogDensity) * (camDist * camDist));
    // Apply fog fully underwater and in Dark Mode; keep Light Mode far bay crisp into the coastal panorama
    float fogApply = aboveWater ? uNightMix : 1.0;
    outColor = mix(outColor, uFogColor, clamp(fogFactor * fogApply, 0.0, 1.0));

    gl_FragColor = vec4(outColor, outAlpha);
  }
`;

const BACKDROP_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = wp.xyz - cameraPosition;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const BACKDROP_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uNightMix;
  uniform sampler2D uBayTex;
  uniform float uHasBayTex;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyZenith;
  uniform vec3 uNightHorizon;
  uniform vec3 uNightMid;
  uniform vec3 uNightZenith;
  uniform vec3 uColTop;
  uniform vec3 uColMid;
  uniform vec3 uColAbyss;
  uniform vec3 uSunDir;
  uniform vec3 uSkyCelestialDir;
  uniform float uAboveWaterBlend;

  varying vec3 vWorldDir;

  ${SKY_SHARED_GLSL}

  void main() {
    vec3 dir = normalize(vWorldDir);

    vec3 skyCol = evalThemeAboveSky(
      dir,
      normalize(uSkyCelestialDir),
      uBayTex,
      uHasBayTex,
      uSkyHorizon,
      uSkyMid,
      uSkyZenith,
      uNightHorizon,
      uNightMid,
      uNightZenith,
      uNightMix,
      uTime,
      true
    );

    vec3 underCol = dir.y >= 0.0
      ? mix(uColMid, uColTop, pow(clamp(dir.y, 0.0, 1.0), 0.70))
      : mix(uColMid, uColAbyss, pow(clamp(-dir.y, 0.0, 1.0), 0.68));
    underCol += uColTop * mix(0.32, 0.14, uNightMix) * pow(max(dot(dir, normalize(uSunDir)), 0.0), 7.0) * smoothstep(-0.1, 0.62, dir.y);

    vec3 finalCol = mix(underCol, skyCol, uAboveWaterBlend * smoothstep(-0.04, 0.04, dir.y));
    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

const NIGHT_HILL_VERTEX_SHADER = /* glsl */ `
  attribute float aDepthLayer;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vDepthLayer;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vDepthLayer = aDepthLayer;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// Preserved Dark Mode moonlit coastal hillside shader (never shown in Light Mode)
const NIGHT_HILL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uWaterY;
  uniform float uNightHillVis;
  uniform vec3 uSkyCelestialDir;
  uniform vec3 uNightHorizon;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vDepthLayer;

  ${SKY_SHARED_GLSL}

  void main() {
    if (uNightHillVis <= 0.005) discard;

    float elev = vWorldPos.y - uWaterY;
    float waterClip = smoothstep(-0.14, 0.04, elev);
    if (waterClip <= 0.005) discard;

    vec3 celDir = normalize(uSkyCelestialDir);
    vec3 baseN = normalize(vNormal);

    float clumpMacro = fbm3(vWorldPos.xz * 0.34);
    float clumpMicro = fbm3(vWorldPos.xz * 1.15 + vec2(clumpMacro * 1.7));

    float gx = fbm3(vWorldPos.xz * 1.15 + vec2(0.08, 0.0)) - clumpMicro;
    float gz = fbm3(vWorldPos.xz * 1.15 + vec2(0.0, 0.08)) - clumpMicro;
    vec3 N = normalize(baseN + vec3(gx * 2.2, 0.14, gz * 2.2));

    float beachMask = 1.0 - smoothstep(0.02, 0.34 + clumpMacro * 0.12, elev);
    vec3 vegNight = mix(vec3(0.018, 0.042, 0.036), vec3(0.055, 0.105, 0.095), clumpMacro);
    vec3 sandNight = vec3(0.11, 0.13, 0.16);
    vec3 albedoNight = mix(vegNight, sandNight, beachMask * 0.7);

    float ndl = max(dot(N, celDir), 0.0);
    float wrapCel = clamp(dot(N, celDir) * 0.55 + 0.45, 0.0, 1.0);
    float canopyAO = mix(0.62, 1.10, clumpMicro);

    vec3 nightLight = vec3(0.56, 0.70, 0.92) * (ndl * 0.88 + wrapCel * 0.28)
                    + vec3(0.06, 0.11, 0.20) * (0.52 + 0.20 * clamp(N.y, 0.0, 1.0));
    vec3 litCol = albedoNight * nightLight * canopyAO;
    litCol *= mix(1.0, 0.86, smoothstep(0.42, 0.74, vDepthLayer));

    vec3 viewDir = normalize(vWorldPos - cameraPosition);
    float celGlow = pow(max(dot(viewDir, celDir), 0.0), 10.0);
    vec3 hazeCol = uNightHorizon + vec3(0.05, 0.08, 0.13) * celGlow;

    float baseHaze = mix(0.18, 0.48, smoothstep(0.32, 0.88, vDepthLayer));
    float lowMist = exp(-max(0.0, elev) * 2.15) * 0.18;
    float aerialFactor = clamp(baseHaze + lowMist, 0.0, 0.68);

    vec3 finalCol = mix(litCol, hazeCol, aerialFactor);
    gl_FragColor = vec4(finalCol, waterClip * uNightHillVis);
  }
`;

const SHAFTS_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SHAFTS_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaterY;
  uniform float uOpacityScale;
  uniform vec3 uShaftColor;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    float subDepth = max(0.0, uWaterY - vWorldPos.y);
    float surfaceMask = smoothstep(uWaterY - 0.01, uWaterY - 0.16, vWorldPos.y);
    if (surfaceMask <= 0.002) discard;

    // Rays progressively thin, soften, and attenuate continuously as they penetrate deeper
    float depthFrac = clamp(subDepth / 15.0, 0.0, 1.0);
    float edgeSin = max(0.0, sin(vUv.x * 3.14159265));
    float beamThinPower = mix(1.75, 4.4, depthFrac);
    float edgeX = pow(edgeSin, beamThinPower);
    float edgeY = smoothstep(0.0, 0.30, vUv.y) * (1.0 - smoothstep(0.86, 1.0, vUv.y));

    float b1 = 0.5 + 0.5 * sin(vUv.x * 13.0 + uTime * 0.46 + vUv.y * 1.8);
    float b2 = 0.5 + 0.5 * sin(vUv.x * 23.0 - uTime * 0.62 - vUv.y * 1.3 + 1.1);
    float b3 = 0.5 + 0.5 * sin(vUv.x * 37.0 + uTime * 0.78 + vUv.y * 2.5 + 2.4);
    float raySharpness = mix(1.85, 0.85, depthFrac);
    float rays = pow(b1 * 0.48 + b2 * 0.34 + b3 * 0.18, raySharpness);

    float camDist = length(vWorldPos - cameraPosition);
    float camNearFade = smoothstep(1.3, 3.0, camDist);
    float depthFade = exp(-subDepth * 0.175);

    float alpha = edgeX * edgeY * rays * surfaceMask * camNearFade * depthFade * uOpacityScale;
    gl_FragColor = vec4(uShaftColor, clamp(alpha, 0.0, 0.175));
  }
`;

export class OceanEnvironment {
  private readonly scene: THREE.Scene;

  private readonly waterGeo: THREE.PlaneGeometry;
  private readonly waterMat: THREE.ShaderMaterial;
  private readonly waterMesh: THREE.Mesh;

  private readonly skyGeo: THREE.SphereGeometry;
  private readonly skyMat: THREE.ShaderMaterial;
  private readonly skyMesh: THREE.Mesh;

  private readonly nightHillGeo: THREE.BufferGeometry;
  private readonly nightHillMat: THREE.ShaderMaterial;
  private readonly nightHillMesh: THREE.Mesh;

  private readonly shaftGeo: THREE.PlaneGeometry;
  private readonly shaftMat: THREE.ShaderMaterial;
  private readonly shaftGroup: THREE.Group;

  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly fog: THREE.FogExp2;

  private readonly fallbackTex: THREE.DataTexture;
  private bayTex: THREE.Texture | null = null;
  private isDisposed = false;

  public readonly causticsUniforms: OceanCausticsUniforms = {
    uTime: { value: 0 },
    uWaterY: { value: WATER_SURFACE_Y },
    uSunDir: { value: new THREE.Vector3(-0.36, 0.93, 0.016).normalize() },
    uCausticStrength: { value: 0.54 },
    uCameraDepth: { value: 0.0 },
    uCausticColor: { value: new THREE.Color(0xbef0be) },
  };

  // Golden sun (Light Mode) / Moon (Dark Mode) in the open left-center coastal bay sky
  private readonly skyCelestialDir = new THREE.Vector3(-0.9954, 0.0865, 0.042).normalize();

  // --- DAYTIME (LIGHT MODE) PALETTE matched to tropical coastal bay ---
  private readonly cDayHoriz = new THREE.Color(0xb2dff7);
  private readonly cDayMid = new THREE.Color(0x3a8fd6);
  private readonly cDayZenith = new THREE.Color(0x145fc0);
  private readonly cDayWaterShallow = new THREE.Color(0x12a4b0);
  private readonly cDayWaterDeep = new THREE.Color(0x074f78);
  private readonly cDayAboveFog = new THREE.Color(0xb2dff7);
  private readonly cDayShallowFog = new THREE.Color(0x168d98);
  private readonly cDayMidFog = new THREE.Color(0x0c557a);
  private readonly cDayDeepFog = new THREE.Color(0x063154);
  private readonly cDayAbyssFog = new THREE.Color(0x021426);
  private readonly cDayTopShallow = new THREE.Color(0x32b2bc);
  private readonly cDayTopDeep = new THREE.Color(0x0a3e63);
  private readonly cDayMidShallow = new THREE.Color(0x137082);
  private readonly cDayMidDeep = new THREE.Color(0x062540);
  private readonly cDayBotShallow = new THREE.Color(0x08384d);
  private readonly cDayBotDeep = new THREE.Color(0x021120);
  private readonly cDaySunSurface = new THREE.Color(0xffefbf);
  private readonly cDaySunShallow = new THREE.Color(0xdaf5d4);
  private readonly cDaySunDeep = new THREE.Color(0x529dc9);
  private readonly cDayHemiSkySurface = new THREE.Color(0xe6f6ff);
  private readonly cDayHemiGroundSurface = new THREE.Color(0x1b6d7c);
  private readonly cDayHemiSkyShallow = new THREE.Color(0x78d6e2);
  private readonly cDayHemiGroundShallow = new THREE.Color(0x0b3246);
  private readonly cDayHemiSkyDeep = new THREE.Color(0x30749c);
  private readonly cDayHemiGroundDeep = new THREE.Color(0x051828);
  private readonly cDayRimShallow = new THREE.Color(0xcdeeb8);
  private readonly cDayRimDeep = new THREE.Color(0x63add6);
  private readonly cDayShaftShallow = new THREE.Color(0xebfade);
  private readonly cDayShaftDeep = new THREE.Color(0x5aaad4);
  private readonly cDayCausticShallow = new THREE.Color(0xbef0be);
  private readonly cDayCausticDeep = new THREE.Color(0x68d4e6);
  private readonly cNightCaustic = new THREE.Color(0x62b4d6);

  // --- NIGHTTIME (DARK MODE) PALETTE (preserved) ---
  private readonly cNightHoriz = new THREE.Color(0x0d1b2d);
  private readonly cNightMid = new THREE.Color(0x061022);
  private readonly cNightZenith = new THREE.Color(0x020612);
  private readonly cNightWaterShallow = new THREE.Color(0x06293d);
  private readonly cNightWaterDeep = new THREE.Color(0x02121f);
  private readonly cNightAboveFog = new THREE.Color(0x0d1b2d);
  private readonly cNightShallowFog = new THREE.Color(0x072638);
  private readonly cNightMidFog = new THREE.Color(0x041727);
  private readonly cNightDeepFog = new THREE.Color(0x02101d);
  private readonly cNightAbyssFog = new THREE.Color(0x010811);
  private readonly cNightTopShallow = new THREE.Color(0x0d4259);
  private readonly cNightTopDeep = new THREE.Color(0x062238);
  private readonly cNightMidShallow = new THREE.Color(0x062639);
  private readonly cNightMidDeep = new THREE.Color(0x031322);
  private readonly cNightBotShallow = new THREE.Color(0x031521);
  private readonly cNightBotDeep = new THREE.Color(0x010912);
  private readonly cNightMoonSurface = new THREE.Color(0xa6c4e4);
  private readonly cNightMoonShallow = new THREE.Color(0x5f8cb0);
  private readonly cNightMoonDeep = new THREE.Color(0x2e5274);
  private readonly cNightHemiSkySurface = new THREE.Color(0x3a5d82);
  private readonly cNightHemiGroundSurface = new THREE.Color(0x082230);
  private readonly cNightHemiSkyShallow = new THREE.Color(0x1f4964);
  private readonly cNightHemiGroundShallow = new THREE.Color(0x041621);
  private readonly cNightHemiSkyDeep = new THREE.Color(0x112b42);
  private readonly cNightHemiGroundDeep = new THREE.Color(0x020a14);
  private readonly cNightRimShallow = new THREE.Color(0x588eb4);
  private readonly cNightRimDeep = new THREE.Color(0x2e5d84);
  private readonly cNightShaftShallow = new THREE.Color(0x63a6c8);
  private readonly cNightShaftDeep = new THREE.Color(0x2c5c82);

  private readonly workFogDay = new THREE.Color();
  private readonly workFogNight = new THREE.Color();
  private readonly workDayCol = new THREE.Color();
  private readonly workNightCol = new THREE.Color();
  private readonly workDayGround = new THREE.Color();
  private readonly workNightGround = new THREE.Color();
  private readonly workWaterShallow = new THREE.Color();
  private readonly workWaterDeep = new THREE.Color();

  private readonly sunPosSurface = new THREE.Vector3(-2.6, 7.8, 1.4);
  private readonly sunPosUnder = new THREE.Vector3(2.8, 8.4, -3.2);
  private readonly fillPosSurface = new THREE.Vector3(3.8, 2.2, 1.5);
  private readonly fillPosUnder = new THREE.Vector3(-3.2, 1.2, 2.6);

  private nightMix: number;
  private targetNightMix: number;
  private elapsedTime = 0;

  constructor(scene: THREE.Scene, initialDarkMode = false) {
    this.scene = scene;
    this.nightMix = initialDarkMode ? 1.0 : 0.0;
    this.targetNightMix = this.nightMix;

    this.fog = new THREE.FogExp2(initialDarkMode ? 0x0d1b2d : 0xb2dff7, 0.011);
    this.scene.fog = this.fog;
    this.scene.background = (initialDarkMode ? this.cNightAboveFog : this.cDayAboveFog).clone();

    this.fallbackTex = new THREE.DataTexture(new Uint8Array([92, 162, 224, 255]), 1, 1);
    this.fallbackTex.needsUpdate = true;

    this.skyGeo = new THREE.SphereGeometry(72, 32, 20);
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: BACKDROP_VERTEX_SHADER,
      fragmentShader: BACKDROP_FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uNightMix: { value: this.nightMix },
        uBayTex: { value: this.fallbackTex },
        uHasBayTex: { value: 0.0 },
        uSkyHorizon: { value: this.cDayHoriz },
        uSkyMid: { value: this.cDayMid },
        uSkyZenith: { value: this.cDayZenith },
        uNightHorizon: { value: this.cNightHoriz },
        uNightMid: { value: this.cNightMid },
        uNightZenith: { value: this.cNightZenith },
        uColTop: { value: this.cDayTopShallow.clone() },
        uColMid: { value: this.cDayMidShallow.clone() },
        uColAbyss: { value: this.cDayBotShallow.clone() },
        uSunDir: { value: this.causticsUniforms.uSunDir.value },
        uSkyCelestialDir: { value: this.skyCelestialDir },
        uAboveWaterBlend: { value: 1.0 },
      },
    });
    this.skyMesh = new THREE.Mesh(this.skyGeo, this.skyMat);
    this.skyMesh.frustumCulled = false;
    this.skyMesh.renderOrder = -10;
    this.scene.add(this.skyMesh);

    // Coastal silhouette mesh active only in Dark Mode to retain night environment unchanged
    this.nightHillGeo = createNightHeadlandGeometry();
    this.nightHillMat = new THREE.ShaderMaterial({
      vertexShader: NIGHT_HILL_VERTEX_SHADER,
      fragmentShader: NIGHT_HILL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: true,
      depthTest: true,
      fog: false,
      uniforms: {
        uWaterY: { value: WATER_SURFACE_Y },
        uNightHillVis: { value: this.nightMix },
        uSkyCelestialDir: { value: this.skyCelestialDir },
        uNightHorizon: { value: this.cNightHoriz },
      },
    });
    this.nightHillMesh = new THREE.Mesh(this.nightHillGeo, this.nightHillMat);
    this.nightHillMesh.frustumCulled = false;
    this.nightHillMesh.renderOrder = -2;
    this.scene.add(this.nightHillMesh);

    this.waterGeo = new THREE.PlaneGeometry(140, 140, 140, 140);
    this.waterGeo.rotateX(-Math.PI * 0.5);
    this.waterMat = new THREE.ShaderMaterial({
      vertexShader: WATER_VERTEX_SHADER,
      fragmentShader: WATER_FRAGMENT_SHADER,
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uNightMix: { value: this.nightMix },
        uBayTex: { value: this.fallbackTex },
        uHasBayTex: { value: 0.0 },
        uPatchCenterXZ: { value: new THREE.Vector2(0, 0) },
        uSunDir: { value: this.causticsUniforms.uSunDir.value },
        uSkyCelestialDir: { value: this.skyCelestialDir },
        uSkyHorizon: { value: this.cDayHoriz },
        uSkyMid: { value: this.cDayMid },
        uSkyZenith: { value: this.cDayZenith },
        uNightHorizon: { value: this.cNightHoriz },
        uNightMid: { value: this.cNightMid },
        uNightZenith: { value: this.cNightZenith },
        uWaterShallow: { value: this.workWaterShallow.copy(this.cDayWaterShallow) },
        uWaterDeep: { value: this.workWaterDeep.copy(this.cDayWaterDeep) },
        uFogColor: { value: this.fog.color },
        uFogDensity: { value: 0.011 },
        uWaterY: { value: WATER_SURFACE_Y },
      },
    });
    this.waterMesh = new THREE.Mesh(this.waterGeo, this.waterMat);
    this.waterMesh.frustumCulled = false;
    this.waterMesh.renderOrder = 2;
    this.scene.add(this.waterMesh);

    // Load photorealistic tropical coastal bay panorama (NoColorSpace matches display-calibrated ShaderMaterials)
    const texLoader = new THREE.TextureLoader();
    texLoader.load("/textures/coastal-bay-panorama.jpg", (tex) => {
      if (this.isDisposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.NoColorSpace;
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = 4;
      this.bayTex = tex;
      this.skyMat.uniforms.uBayTex.value = tex;
      this.skyMat.uniforms.uHasBayTex.value = 1.0;
      this.waterMat.uniforms.uBayTex.value = tex;
      this.waterMat.uniforms.uHasBayTex.value = 1.0;
    });

    this.shaftGeo = new THREE.PlaneGeometry(7.8, 17.6, 1, 1);
    this.shaftMat = new THREE.ShaderMaterial({
      vertexShader: SHAFTS_VERTEX_SHADER,
      fragmentShader: SHAFTS_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uWaterY: { value: WATER_SURFACE_Y },
        uOpacityScale: { value: 0.05 },
        uShaftColor: { value: this.cDayShaftShallow.clone() },
      },
    });

    this.shaftGroup = new THREE.Group();
    const shaftSpecs = [
      { pos: [-1.1, WATER_SURFACE_Y - 8.4, -1.8], rotY: 0.28, rotZ: 0.30 },
      { pos: [-2.4, WATER_SURFACE_Y - 8.6, 0.9], rotY: -0.42, rotZ: 0.28 },
      { pos: [0.3, WATER_SURFACE_Y - 8.3, -2.9], rotY: 0.78, rotZ: 0.32 },
      { pos: [-3.2, WATER_SURFACE_Y - 8.7, -1.4], rotY: -0.10, rotZ: 0.27 },
      { pos: [-0.6, WATER_SURFACE_Y - 8.5, 1.8], rotY: 0.56, rotZ: 0.29 },
      { pos: [-1.9, WATER_SURFACE_Y - 8.8, -3.5], rotY: -0.68, rotZ: 0.31 },
    ] as const;

    for (const s of shaftSpecs) {
      const m = new THREE.Mesh(this.shaftGeo, this.shaftMat);
      m.position.set(s.pos[0], s.pos[1], s.pos[2]);
      m.rotation.set(-0.08, s.rotY, s.rotZ);
      m.renderOrder = 1;
      this.shaftGroup.add(m);
    }
    this.scene.add(this.shaftGroup);

    this.hemiLight = new THREE.HemisphereLight(0xe6f6ff, 0x1b6d7c, 1.08);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffefbf, 2.48);
    this.sunLight.position.copy(this.sunPosSurface);
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x7ad2e2, 1.04);
    this.fillLight.position.copy(this.fillPosSurface);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0xcdeeb8, 1.15);
    this.rimLight.position.set(-2.4, 2.8, 1.8);
    this.scene.add(this.rimLight);
  }

  public setDarkMode(isDark: boolean, snap = false) {
    this.targetNightMix = isDark ? 1.0 : 0.0;
    if (snap) {
      this.nightMix = this.targetNightMix;
    }
  }

  public applyUnderwaterShaderToMaterial(
    material: THREE.Material,
    options?: {
      cacheKeySuffix?: string;
      vertexCommon?: string;
      vertexBeforeBegin?: string;
      vertexUniforms?: Record<string, THREE.IUniform>;
    }
  ) {
    if (material.userData.__oceanShaderApplied) return;
    material.userData.__oceanShaderApplied = true;

    const uniforms = this.causticsUniforms;
    const prevCacheKey = material.customProgramCacheKey?.bind(material);
    const suffix = options?.cacheKeySuffix ?? "base";
    material.customProgramCacheKey = () =>
      `${prevCacheKey ? prevCacheKey() : ""}_ocean_caustics_v4_${suffix}`;

    material.onBeforeCompile = (shader) => {
      shader.uniforms.uOceanTime = uniforms.uTime;
      shader.uniforms.uOceanWaterY = uniforms.uWaterY;
      shader.uniforms.uOceanSunDir = uniforms.uSunDir;
      shader.uniforms.uOceanCausticStrength = uniforms.uCausticStrength;
      shader.uniforms.uOceanCamDepth = uniforms.uCameraDepth;
      shader.uniforms.uOceanCausticColor = uniforms.uCausticColor;
      if (options?.vertexUniforms) {
        for (const [k, u] of Object.entries(options.vertexUniforms)) {
          shader.uniforms[k] = u;
        }
      }

      const extraPars = [
        options?.vertexBeforeBegin ? "uniform float uOceanTime;" : "",
        options?.vertexCommon ?? "",
        "varying vec3 vOceanWorldPos;",
        "varying vec3 vOceanWorldNormal;",
      ]
        .filter(Boolean)
        .join("\n");

      let vert = shader.vertexShader.replace(
        "#include <common>",
        `#include <common>
         ${extraPars}`
      );

      if (options?.vertexBeforeBegin) {
        vert = vert.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           ${options.vertexBeforeBegin}`
        );
      }

      shader.vertexShader = vert.replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
         vec4 oceanWp = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           oceanWp = instanceMatrix * oceanWp;
         #endif
         oceanWp = modelMatrix * oceanWp;
         vOceanWorldPos = oceanWp.xyz;
         vec3 oceanWn = objectNormal;
         #ifdef USE_INSTANCING
           oceanWn = mat3(instanceMatrix) * oceanWn;
         #endif
         vOceanWorldNormal = normalize(mat3(modelMatrix) * oceanWn);`
      );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
           uniform float uOceanTime;
           uniform float uOceanWaterY;
           uniform vec3 uOceanSunDir;
           uniform float uOceanCausticStrength;
           uniform float uOceanCamDepth;
           uniform vec3 uOceanCausticColor;
           varying vec3 vOceanWorldPos;
           varying vec3 vOceanWorldNormal;

           float sampleCausticField(vec2 p, float t) {
             vec2 a = p * 2.05 + vec2(t * 0.40, -t * 0.29);
             vec2 b = p * 3.15 + vec2(-t * 0.35, t * 0.46);
             float w1 = sin(a.x + sin(a.y * 1.28 + t * 0.68)) * cos(a.y - cos(a.x * 1.12 - t * 0.58));
             float w2 = sin(b.x * 0.92 - cos(b.y * 1.22 + t * 0.76)) * cos(b.y * 1.08 + sin(b.x * 1.18 - t * 0.48));
             float ridge = clamp((1.0 - abs(w1)) * 0.55 + (1.0 - abs(w2)) * 0.45, 0.0, 1.0);
             return pow(ridge, 3.0) * 0.65 + pow(ridge, 6.0) * 0.35;
           }`
        )
        .replace(
          "#include <opaque_fragment>",
          `float oceanSubDepth = max(0.0, uOceanWaterY - vOceanWorldPos.y);
           float oceanSubMask = smoothstep(0.0, 0.055, oceanSubDepth);
           if (oceanSubMask > 0.001) {
             vec3 sDir = normalize(uOceanSunDir);
             vec3 nrm = normalize(vOceanWorldNormal);
             float upFacing = smoothstep(-0.15, 0.72, dot(nrm, sDir));

             vec2 cUv = vOceanWorldPos.xz - sDir.xz * (oceanSubDepth / max(0.25, sDir.y));
             float causticVal = sampleCausticField(cUv, uOceanTime);
             float depthDecay = exp(-oceanSubDepth * 0.105);

             vec3 causticLight = uOceanCausticColor * (causticVal * upFacing * depthDecay * uOceanCausticStrength);
             outgoingLight += causticLight * oceanSubMask;

             // Realistic Jerlov coastal wavelength absorption (red & orange attenuate rapidly; blue penetrates deepest)
             vec3 spectralK = vec3(0.185, 0.058, 0.022);
             vec3 absorb = exp(-spectralK * min(oceanSubDepth, 20.0));
             float camProx = 1.0 - smoothstep(2.0, 6.8, length(vOceanWorldPos - cameraPosition));
             vec3 finalAbsorb = mix(absorb, max(absorb, vec3(0.24, 0.56, 0.78)), camProx * 0.45);
             outgoingLight *= mix(vec3(1.0), finalAbsorb, oceanSubMask * 0.90);
           }
           #include <opaque_fragment>`
        );
    };

    material.needsUpdate = true;
  }

  public update(dt: number, camera: THREE.PerspectiveCamera, diverDepthMeters: number, reducedMotion: boolean) {
    if (!reducedMotion) {
      this.elapsedTime += dt;
    }

    if (reducedMotion || dt <= 0) {
      this.nightMix = this.targetNightMix;
    } else {
      const mixAlpha = 1 - Math.exp(-7.0 * Math.min(dt, 0.08));
      this.nightMix += (this.targetNightMix - this.nightMix) * mixAlpha;
    }

    const nm = THREE.MathUtils.clamp(this.nightMix, 0, 1);
    const t = this.elapsedTime;
    this.waterMat.uniforms.uTime.value = t;
    this.waterMat.uniforms.uNightMix.value = nm;
    this.skyMat.uniforms.uTime.value = t;
    this.skyMat.uniforms.uNightMix.value = nm;
    this.shaftMat.uniforms.uTime.value = t;
    this.causticsUniforms.uTime.value = t;

    this.waterMesh.position.set(camera.position.x, 0, camera.position.z);
    (this.waterMat.uniforms.uPatchCenterXZ.value as THREE.Vector2).set(camera.position.x, camera.position.z);
    this.skyMesh.position.copy(camera.position);

    const camSubDepth = Math.max(0.0, WATER_SURFACE_Y - camera.position.y);
    const d = THREE.MathUtils.clamp(diverDepthMeters, 0.0, 18.5);
    const tShallowMid = THREE.MathUtils.smoothstep(d, 0.0, 7.2);
    const tMidDeep = THREE.MathUtils.smoothstep(d, 4.5, 13.0);
    const tDeepAbyss = THREE.MathUtils.smoothstep(d, 10.2, 17.5);
    const shallowToDeep = THREE.MathUtils.smoothstep(d, 1.5, 15.8);
    const aboveBlend = THREE.MathUtils.clamp((camera.position.y - (WATER_SURFACE_Y - 0.16)) / 0.30, 0.0, 1.0);

    // Light Mode uses photorealistic panorama bay; Dark Mode retains its moonlit headland horizon
    const nightHillVis = THREE.MathUtils.smoothstep(aboveBlend, 0.02, 0.42) * nm;
    this.nightHillMat.uniforms.uNightHillVis.value = nightHillVis;
    this.nightHillMesh.visible = nightHillVis > 0.005;

    // Continuous exponential Beer-Lambert caustic fade (never abruptly cut off)
    this.causticsUniforms.uCameraDepth.value = camSubDepth;
    const dayCaustics = 0.58 * Math.exp(-d * 0.135);
    const nightCaustics = 0.14 * Math.exp(-d * 0.155);
    this.causticsUniforms.uCausticStrength.value = THREE.MathUtils.lerp(dayCaustics, nightCaustics, nm);
    this.causticsUniforms.uCausticColor.value
      .copy(this.cDayCausticShallow)
      .lerp(this.cDayCausticDeep, shallowToDeep)
      .lerp(this.cNightCaustic, nm);

    this.workWaterShallow.copy(this.cDayWaterShallow).lerp(this.cNightWaterShallow, nm);
    this.workWaterDeep.copy(this.cDayWaterDeep).lerp(this.cNightWaterDeep, nm);

    (this.skyMat.uniforms.uColTop.value as THREE.Color)
      .copy(this.workDayCol.copy(this.cDayTopShallow).lerp(this.cDayTopDeep, shallowToDeep))
      .lerp(this.workNightCol.copy(this.cNightTopShallow).lerp(this.cNightTopDeep, shallowToDeep), nm);

    (this.skyMat.uniforms.uColMid.value as THREE.Color)
      .copy(this.workDayCol.copy(this.cDayMidShallow).lerp(this.cDayMidDeep, shallowToDeep))
      .lerp(this.workNightCol.copy(this.cNightMidShallow).lerp(this.cNightMidDeep, shallowToDeep), nm);

    (this.skyMat.uniforms.uColAbyss.value as THREE.Color)
      .copy(this.workDayCol.copy(this.cDayBotShallow).lerp(this.cDayBotDeep, shallowToDeep))
      .lerp(this.workNightCol.copy(this.cNightBotShallow).lerp(this.cNightBotDeep, shallowToDeep), nm);

    this.skyMat.uniforms.uAboveWaterBlend.value = aboveBlend;

    // Continuous C^1 multi-stop spectral water gradient: turquoise -> blue -> deep blue -> very dark abyssal blue
    this.workFogDay
      .copy(this.cDayShallowFog)
      .lerp(this.cDayMidFog, tShallowMid)
      .lerp(this.cDayDeepFog, tMidDeep)
      .lerp(this.cDayAbyssFog, tDeepAbyss);
    this.workFogNight
      .copy(this.cNightShallowFog)
      .lerp(this.cNightMidFog, tShallowMid)
      .lerp(this.cNightDeepFog, tMidDeep)
      .lerp(this.cNightAbyssFog, tDeepAbyss);

    this.workFogDay.lerp(this.cDayAboveFog, aboveBlend);
    this.workFogNight.lerp(this.cNightAboveFog, aboveBlend);
    this.fog.color.copy(this.workFogDay).lerp(this.workFogNight, nm);

    // Smooth continuous exponential visibility decay with depth
    const underFogDensity = 0.021 + 0.044 * (1.0 - Math.exp(-d * 0.135));
    this.fog.density = THREE.MathUtils.lerp(underFogDensity, 0.0085, aboveBlend);
    this.waterMat.uniforms.uFogDensity.value = this.fog.density;
    (this.scene.background as THREE.Color).copy(this.fog.color);

    // Volumetric sunlight shafts weaken smoothly with depth via Beer-Lambert attenuation (no abrupt step cutoff)
    const underVisibility = THREE.MathUtils.lerp(1.0, 0.36, aboveBlend);
    const shaftExpDecay = Math.exp(-Math.max(0.0, camSubDepth) * 0.068);
    const modeShaftMult = THREE.MathUtils.lerp(reducedMotion ? 0.11 : 0.17, reducedMotion ? 0.032 : 0.048, nm);
    this.shaftMat.uniforms.uOpacityScale.value = underVisibility * shaftExpDecay * modeShaftMult;
    (this.shaftMat.uniforms.uShaftColor.value as THREE.Color)
      .copy(this.workDayCol.copy(this.cDayShaftShallow).lerp(this.cDayShaftDeep, shallowToDeep))
      .lerp(this.workNightCol.copy(this.cNightShaftShallow).lerp(this.cNightShaftDeep, shallowToDeep), nm);
    this.shaftGroup.visible = this.shaftMat.uniforms.uOpacityScale.value > 0.002;
    this.shaftGroup.position.set(camera.position.x * 0.48, 0, camera.position.z * 0.38);

    const dayEnv = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.70, 0.32, shallowToDeep), 0.98, aboveBlend);
    const nightEnv = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.36, 0.20, shallowToDeep), 0.48, aboveBlend);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(dayEnv, nightEnv, nm);

    this.sunLight.position.copy(this.sunPosUnder).lerp(this.sunPosSurface, aboveBlend);
    this.fillLight.position.copy(this.fillPosUnder).lerp(this.fillPosSurface, aboveBlend);

    // Continuous Beer-Lambert illumination across air-water boundary & full depth column (zero if/else discontinuities)
    const sunDepthAtten = Math.exp(-d * 0.046);
    this.workDayCol
      .copy(this.cDaySunShallow)
      .lerp(this.cDaySunDeep, shallowToDeep)
      .lerp(this.cDaySunSurface, aboveBlend);
    this.workNightCol
      .copy(this.cNightMoonShallow)
      .lerp(this.cNightMoonDeep, shallowToDeep)
      .lerp(this.cNightMoonSurface, aboveBlend);
    this.sunLight.color.copy(this.workDayCol).lerp(this.workNightCol, nm);
    this.sunLight.intensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(2.04 * sunDepthAtten, 2.48, aboveBlend),
      THREE.MathUtils.lerp(0.92 * sunDepthAtten, 1.18, aboveBlend),
      nm
    );

    this.workDayCol
      .copy(this.cDayHemiSkyShallow)
      .lerp(this.cDayHemiSkyDeep, shallowToDeep)
      .lerp(this.cDayHemiSkySurface, aboveBlend);
    this.workNightCol
      .copy(this.cNightHemiSkyShallow)
      .lerp(this.cNightHemiSkyDeep, shallowToDeep)
      .lerp(this.cNightHemiSkySurface, aboveBlend);
    this.hemiLight.color.copy(this.workDayCol).lerp(this.workNightCol, nm);

    this.workDayGround
      .copy(this.cDayHemiGroundShallow)
      .lerp(this.cDayHemiGroundDeep, shallowToDeep)
      .lerp(this.cDayHemiGroundSurface, aboveBlend);
    this.workNightGround
      .copy(this.cNightHemiGroundShallow)
      .lerp(this.cNightHemiGroundDeep, shallowToDeep)
      .lerp(this.cNightHemiGroundSurface, aboveBlend);
    this.hemiLight.groundColor.copy(this.workDayGround).lerp(this.workNightGround, nm);

    const hemiAtten = THREE.MathUtils.lerp(0.92, 0.56, shallowToDeep);
    this.hemiLight.intensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(hemiAtten, 1.08, aboveBlend),
      THREE.MathUtils.lerp(hemiAtten * 0.52, 0.58, aboveBlend),
      nm
    );
    this.fillLight.intensity = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.80, 0.54, shallowToDeep), 1.06, aboveBlend),
      THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.42, 0.30, shallowToDeep), 0.56, aboveBlend),
      nm
    );

    this.workDayCol.copy(this.cDayRimShallow).lerp(this.cDayRimDeep, shallowToDeep);
    this.workNightCol.copy(this.cNightRimShallow).lerp(this.cNightRimDeep, shallowToDeep);
    this.rimLight.color.copy(this.workDayCol).lerp(this.workNightCol, nm);
    this.rimLight.intensity = THREE.MathUtils.lerp(1.16, 0.72, nm);
  }

  public getFogColor(): THREE.Color {
    return this.fog.color;
  }

  public getFogDensity(): number {
    return this.fog.density;
  }

  public dispose() {
    this.isDisposed = true;
    this.scene.remove(this.waterMesh);
    this.scene.remove(this.skyMesh);
    this.scene.remove(this.nightHillMesh);
    this.scene.remove(this.shaftGroup);
    this.scene.remove(this.hemiLight);
    this.scene.remove(this.sunLight);
    this.scene.remove(this.fillLight);
    this.scene.remove(this.rimLight);

    this.waterGeo.dispose();
    this.waterMat.dispose();
    this.skyGeo.dispose();
    this.skyMat.dispose();
    this.nightHillGeo.dispose();
    this.nightHillMat.dispose();
    this.shaftGeo.dispose();
    this.shaftMat.dispose();

    this.fallbackTex.dispose();
    this.bayTex?.dispose();
    this.bayTex = null;
  }
}
