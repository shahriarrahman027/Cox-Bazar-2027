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

// Deterministic CPU 2D value noise for natural asymmetric fractal coastal terrain (non-sine)
function cpuHash(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function cpuNoise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3.0 - 2.0 * fx);
  const uy = fy * fy * (3.0 - 2.0 * fy);
  const a = cpuHash(ix, iy);
  const b = cpuHash(ix + 1, iy);
  const c = cpuHash(ix, iy + 1);
  const d = cpuHash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function cpuRidgedFbm(x: number, y: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.55;
  let freq = 1.0;
  let weight = 1.0;
  for (let i = 0; i < octaves; i++) {
    const n = cpuNoise2(x * freq, y * freq);
    let signal = 1.0 - Math.abs(n * 2.0 - 1.0);
    signal = signal * signal * weight;
    weight = Math.min(1.0, Math.max(0.0, signal * 1.8));
    sum += signal * amp;
    freq *= 2.12;
    amp *= 0.48;
  }
  return sum;
}

// Eroded Himchari / Marine Drive coastal headland evaluator with terraced bluffs, ravines & broken tree canopy line
function evaluateHeadlandSilhouette(alpha: number, depthCross: number): { height: number; shoreShift: number } {
  const startEnv = THREE.MathUtils.smoothstep(alpha, 0.095, 0.24);
  const farEnv = 1.0 - THREE.MathUtils.smoothstep(alpha, 1.20, 1.40);
  const mask = startEnv * farEnv;

  // Domain-warped fractal coordinates prevent repetitive geometric arches
  const wx = alpha * 4.2 + cpuNoise2(alpha * 3.1, depthCross * 2.0) * 0.65;
  const wy = depthCross * 3.4 + cpuNoise2(alpha * 2.7 + 5.1, depthCross * 2.6) * 0.45;

  const macroRidge = cpuRidgedFbm(wx * 0.85 + 1.4, wy * 0.72 + 0.8, 4);
  const gullyCut = cpuNoise2(alpha * 11.5 + 2.3, depthCross * 6.2);
  const canopyRelief = (cpuNoise2(alpha * 38.0, depthCross * 24.0) - 0.5) * 0.26;

  // Foreground headland spur + eroded cliff face
  const foreRamp = THREE.MathUtils.smoothstep(depthCross, 0.075, 0.26);
  const midProfile = Math.exp(-Math.pow((depthCross - 0.44) / 0.23, 2.0));
  const foreCliff =
    (0.75 + 2.35 * macroRidge) * (0.68 + 0.32 * gullyCut) * midProfile * foreRamp;

  // Secondary distant coastal range receding hazily behind the front headland
  const backMacro = cpuRidgedFbm(alpha * 2.9 + 9.7, depthCross * 2.4 + 4.1, 4);
  const backProfile = Math.exp(-Math.pow((depthCross - 0.80) / 0.19, 2.0));
  const backRange = (1.15 + 2.65 * backMacro) * backProfile * THREE.MathUtils.smoothstep(alpha, 0.15, 0.36);

  // Subtle low coastal foothill terrace tapering into sandy coves
  const coveFoot =
    (0.18 + 0.42 * cpuNoise2(alpha * 8.4 + 1.2, 2.7)) *
    THREE.MathUtils.smoothstep(depthCross, 0.045, 0.20) *
    (1.0 - THREE.MathUtils.smoothstep(depthCross, 0.28, 0.52));

  const beachShelf = THREE.MathUtils.lerp(-0.20, 0.05, THREE.MathUtils.smoothstep(depthCross, 0.0, 0.075));
  const rawElev = beachShelf + (foreCliff + backRange + coveFoot + canopyRelief * foreRamp) * mask;

  // Organic curving coastline coves & promontories
  const shoreShift =
    ((cpuNoise2(alpha * 4.5 + 3.1, 1.4) - 0.5) * 3.8 + (cpuNoise2(alpha * 11.0, 4.2) - 0.5) * 1.1) * mask;

  return {
    height: WATER_SURFACE_Y + rawElev,
    shoreShift,
  };
}

/** Build a curved fractured multi-ridge coastal headland terrain along the right Step 1 horizon. */
function createCoastalHeadlandGeometry(): THREE.BufferGeometry {
  const segA = 200;
  const segR = 38;
  const alphaMin = 0.07;
  const alphaMax = 1.42;
  const radiusNear = 51.5;
  const radiusDepth = 13.5;

  const vertCount = (segA + 1) * (segR + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const depthLayerAttr = new Float32Array(vertCount);
  const alphaAttr = new Float32Array(vertCount);
  const indices: number[] = [];

  const samplePos = (alpha: number, depthCross: number, out: THREE.Vector3) => {
    const { height, shoreShift } = evaluateHeadlandSilhouette(alpha, depthCross);
    const r = radiusNear + depthCross * radiusDepth + shoreShift * (1.0 - depthCross * 0.45);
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
      alphaAttr[ptr] = alpha;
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
  geo.setAttribute("aAlpha", new THREE.BufferAttribute(alphaAttr, 1));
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

  // Day (Light Mode: photorealistic Cox's Bazar daytime sky texture + golden sun & atmospheric halo)
  // Night (Dark Mode: starry midnight indigo sky + crisp realistic moon with maria + silver halo)
  vec3 evalThemeAboveSky(
    vec3 dir,
    vec3 celestialDir,
    sampler2D daySkyTex,
    float hasDaySkyTex,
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

    // --- LIGHT MODE: PHOTOREALISTIC BRIGHT SUNNY DAYTIME SKY ---
    vec3 dayCol = vec3(0.0);
    if (nightMix < 0.999) {
      vec3 analyticDay = mix(dayHoriz, dayMid, skyLow);
      analyticDay = mix(analyticDay, dayZenith, skyHigh);

      if (hasDaySkyTex > 0.5 && yPos > 0.001) {
        // Project sky dome seamlessly onto panoramic coastal daytime photograph with delicate horizon haze match
        float az = atan(-dir.z, -dir.x);
        float texU = az / 1.48 + 0.52 + time * 0.00055;
        float texV = clamp(pow(clamp(yPos / 0.25, 0.0, 1.0), 0.80), 0.004, 0.996);
        vec3 photoSky = texture2D(daySkyTex, vec2(texU, texV)).rgb;

        // Soft horizon blend right at waterline so ocean fog & photographic sky horizon merge invisibly
        float horizMelt = smoothstep(0.0, 0.012, yPos);
        dayCol = mix(dayHoriz, photoSky, horizMelt);
      } else {
        dayCol = analyticDay;
      }

      // Gentle warm golden-amber atmospheric halo around the sun (mix prevents cold blue-white clipping)
      float skyMask = smoothstep(-0.02, 0.18, dir.y);
      float outerHalo = pow(celCos, 22.0) * skyMask;
      float midHalo = pow(celCos, 125.0) * skyMask;
      dayCol = mix(dayCol, vec3(1.0, 0.90, 0.56), clamp(outerHalo * 0.34, 0.0, 0.55));
      dayCol = mix(dayCol, vec3(1.0, 0.80, 0.34), clamp(midHalo * 0.62, 0.0, 0.78));

      if (includeDiscAndStars) {
        // Preserved warm amber inner glow + crisp golden-yellow solar disc (never pure cold white)
        float innerGlow = pow(celCos, 480.0) * skyMask;
        dayCol = mix(dayCol, vec3(1.0, 0.75, 0.22), clamp(innerGlow * 0.90, 0.0, 0.92));

        float sunHorizonVis = smoothstep(-0.015, 0.015, dir.y);
        float sunDisc = smoothstep(0.99958, 0.99980, celCos) * sunHorizonVis;
        float sunCore = smoothstep(0.99978, 0.99996, celCos);
        vec3 sunLimbCol = vec3(1.0, 0.78, 0.20);
        vec3 sunCenterCol = vec3(1.0, 0.92, 0.44);
        vec3 sunDiscCol = mix(sunLimbCol, sunCenterCol, sunCore);
        dayCol = mix(dayCol, sunDiscCol, sunDisc);
      }
    }

    // --- DARK MODE: REALISTIC MOONLIT NIGHT ---
    vec3 nightCol = vec3(0.0);
    if (nightMix > 0.001) {
      nightCol = mix(nightHoriz, nightMid, skyLow);
      nightCol = mix(nightCol, nightZenith, skyHigh);

      // Subtle night cloud wisps for moonlit depth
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

      // Subtle cool silver-blue moonlight atmospheric halo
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
  uniform sampler2D uDaySkyTex;
  uniform float uHasDaySkyTex;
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

  vec3 blendCoastalHillReflection(vec3 reflDir, vec3 skyRefl) {
    if (reflDir.x >= -0.05 || reflDir.y < 0.0) return skyRefl;
    float alpha = atan(-reflDir.z, -reflDir.x);
    float ridge = (0.036 + 0.018 * noise2(vec2(alpha * 5.2, 1.3))) * smoothstep(0.095, 0.24, alpha);
    if (ridge <= 0.001) return skyRefl;
    float hillMask = (1.0 - smoothstep(ridge * 0.42, ridge * 1.15, reflDir.y)) * smoothstep(0.09, 0.24, alpha);
    vec3 dayHillRefl = mix(vec3(0.18, 0.24, 0.16), uSkyHorizon * 0.84, 0.42);
    vec3 nightHillRefl = mix(vec3(0.02, 0.05, 0.06), uNightHorizon * 0.72, 0.40);
    vec3 hillReflCol = mix(dayHillRefl, nightHillRefl, uNightMix);
    return mix(skyRefl, hillReflCol, clamp(hillMask * 0.72, 0.0, 1.0));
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
      R.y = max(R.y, 0.002);
      vec3 skyRefl = evalThemeAboveSky(
        normalize(R),
        celDir,
        uDaySkyTex,
        uHasDaySkyTex,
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
      skyRefl = blendCoastalHillReflection(R, skyRefl);

      float scatter = pow(clamp(dot(V, -celDir) * 0.5 + 0.5, 0.0, 1.0), 2.0) * vCrest;
      float nearCaustic = 0.5 + 0.5 * sin(vWorldPos.x * 3.4 + uTime * 1.1) * cos(vWorldPos.z * 3.8 - uTime * 0.9);
      float nearMask = 1.0 - smoothstep(2.5, 11.0, camDist);
      float causticBoost = mix(0.18, 0.04, uNightMix);
      vec3 bodyWater = mix(
        uWaterDeep,
        uWaterShallow,
        clamp(0.40 + scatter * 0.46 + NoV * 0.28 + nearCaustic * nearMask * causticBoost, 0.0, 1.0)
      );

      vec3 Hcel = normalize(celDir + V);
      float ndhCel = max(dot(N, Hcel), 0.0);
      float trailBroad = pow(ndhCel, 46.0) * mix(0.32, 0.16, uNightMix);
      float trailMid = pow(ndhCel, 190.0) * mix(0.76, 0.36, uNightMix);
      float trailCrisp = pow(ndhCel, 860.0) * mix(2.20, 1.05, uNightMix);

      vec3 Htop = normalize(sunDir + V);
      float glintTop = pow(max(dot(N, Htop), 0.0), 420.0) * mix(0.48, 0.16, uNightMix);

      vec3 dayGlintCol = vec3(1.0, 0.85, 0.42);
      vec3 nightGlintCol = vec3(0.72, 0.85, 1.0);
      vec3 celGlint = mix(dayGlintCol, nightGlintCol, uNightMix) * (trailBroad + trailMid + trailCrisp * 0.72 + glintTop);

      outColor = mix(bodyWater, skyRefl, clamp(fresnel * 0.92 + 0.05, 0.0, 1.0)) + celGlint;
      outAlpha = clamp(0.19 + fresnel * 0.81 + (trailBroad + trailMid + trailCrisp) * 0.20, 0.19, 0.98);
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
    if (aboveWater) {
      float horizonMelt = smoothstep(42.0, 68.0, camDist);
      fogFactor = max(fogFactor, horizonMelt);
    }
    outColor = mix(outColor, uFogColor, clamp(fogFactor, 0.0, 1.0));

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
  uniform sampler2D uDaySkyTex;
  uniform float uHasDaySkyTex;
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
      uDaySkyTex,
      uHasDaySkyTex,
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

const HILL_VERTEX_SHADER = /* glsl */ `
  attribute float aDepthLayer;
  attribute float aAlpha;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vDepthLayer;
  varying float vAlpha;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vDepthLayer = aDepthLayer;
    vAlpha = aAlpha;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const HILL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uWaterY;
  uniform float uHillVisibility;
  uniform float uNightMix;
  uniform sampler2D uHillTex;
  uniform float uHasHillTex;
  uniform vec3 uSkyCelestialDir;
  uniform vec3 uSkyHorizon;
  uniform vec3 uNightHorizon;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vDepthLayer;
  varying float vAlpha;

  ${SKY_SHARED_GLSL}

  // Seam-free photographic hillside sampling with multi-scale blending so zero tile borders appear
  vec3 samplePhotorealHill(vec2 baseUv, vec2 macroNoiseUv) {
    float blendMask = smoothstep(0.32, 0.68, noise2(macroNoiseUv));
    vec3 sampA = texture2D(uHillTex, baseUv).rgb;
    vec3 sampB = texture2D(uHillTex, baseUv * 0.64 + vec2(0.37, 0.29)).rgb;
    return mix(sampA, sampB, blendMask);
  }

  void main() {
    if (uHillVisibility <= 0.005) discard;

    float elev = vWorldPos.y - uWaterY;
    float waterClip = smoothstep(-0.14, 0.04, elev);
    if (waterClip <= 0.005) discard;

    vec3 celDir = normalize(uSkyCelestialDir);
    vec3 baseN = normalize(vNormal);

    // Subtle organic foliage crown break-up along ridge crests so the terrain never looks like smooth plastic
    float crestRough = fbm3(vec2(vAlpha * 58.0, vDepthLayer * 14.0));
    float gx = fbm3(vec2(vAlpha * 95.0 + 0.12, vWorldPos.y * 2.2)) - crestRough;
    float gz = fbm3(vec2(vAlpha * 95.0, vWorldPos.y * 2.2 + 0.12)) - crestRough;
    vec3 N = normalize(baseN + vec3(gx * 0.85, 0.12, gz * 0.85));

    // Real Cox's Bazar Himchari foliage photo + desaturated natural fallback
    vec2 hillUv = vec2(vAlpha * 5.8 + vDepthLayer * 0.65, elev * 0.44 + vDepthLayer * 0.55);
    vec3 photoAlbedo = uHasHillTex > 0.5
      ? samplePhotorealHill(hillUv, vec2(vAlpha * 6.5, vDepthLayer * 4.5))
      : mix(vec3(0.14, 0.18, 0.10), vec3(0.28, 0.34, 0.19), crestRough);

    // Desaturated earthy sandstone bluff patches on steep coastal cuts + warm sandy beach edge at waterline
    float slopeSteep = 1.0 - clamp(baseN.y, 0.0, 1.0);
    float macroPatch = noise2(vec2(vAlpha * 14.0, vDepthLayer * 9.0));
    float rockMask = smoothstep(0.24, 0.52, slopeSteep + macroPatch * 0.12) * smoothstep(0.14, 0.55, elev);
    float beachMask = 1.0 - smoothstep(0.01, 0.24 + macroPatch * 0.08, elev);

    vec3 earthBluff = vec3(0.46, 0.38, 0.28);
    vec3 sandWet = vec3(0.36, 0.31, 0.24);
    vec3 sandDry = vec3(0.66, 0.59, 0.47);
    vec3 shoreDay = mix(sandWet, sandDry, smoothstep(0.0, 0.14, elev));

    // Keep photo colors true-to-life (natural olive-forest contrast, zero neon tinting)
    vec3 albedoDay = mix(photoAlbedo, earthBluff, rockMask * 0.42);
    albedoDay = mix(albedoDay, shoreDay, beachMask);

    // Gentle surf foam line right where waves touch the sandy base
    float surfBand = exp(-pow((elev - 0.025) / 0.032, 2.0)) * (0.45 + 0.55 * noise2(vec2(vAlpha * 42.0, 1.7)));
    albedoDay = mix(albedoDay, vec3(0.84, 0.87, 0.88), clamp(surfBand * 0.55, 0.0, 0.55));

    // Night mode moonlit palette (preserved compatible with Dark Mode)
    float luma = dot(photoAlbedo, vec3(0.299, 0.587, 0.114));
    vec3 vegNight = vec3(luma * 0.10, luma * 0.17, luma * 0.16);
    vec3 sandNight = vec3(0.10, 0.12, 0.15);
    vec3 albedoNight = mix(vegNight, sandNight, beachMask * 0.72);

    // Directional lighting balanced cleanly because Himchari photo already contains natural micro-shadows
    float ndl = max(dot(N, celDir), 0.0);
    float wrapCel = clamp(dot(N, celDir) * 0.45 + 0.55, 0.0, 1.0);
    vec3 dayLight = vec3(1.12, 1.03, 0.82) * (ndl * 0.58 + wrapCel * 0.56)
                  + vec3(0.32, 0.50, 0.72) * (0.42 + 0.18 * clamp(N.y, 0.0, 1.0));
    vec3 litDay = albedoDay * dayLight;

    vec3 nightLight = vec3(0.56, 0.70, 0.92) * (ndl * 0.88 + wrapCel * 0.28)
                    + vec3(0.06, 0.11, 0.20) * (0.52 + 0.20 * clamp(N.y, 0.0, 1.0));
    vec3 litNight = albedoNight * nightLight;

    vec3 litCol = mix(litDay, litNight, uNightMix);
    litCol *= mix(1.0, 0.88, smoothstep(0.42, 0.76, vDepthLayer));

    // Authentic tropical coastal atmospheric haze (hides distant edges & blends into daytime sky horizon)
    vec3 viewDir = normalize(vWorldPos - cameraPosition);
    float celGlow = pow(max(dot(viewDir, celDir), 0.0), 10.0);
    vec3 dayHazeCol = uSkyHorizon + vec3(0.18, 0.15, 0.07) * celGlow;
    vec3 nightHazeCol = uNightHorizon + vec3(0.05, 0.08, 0.13) * celGlow;
    vec3 hazeCol = mix(dayHazeCol, nightHazeCol, uNightMix);

    float ridgeDepthHaze = mix(mix(0.22, 0.24, uNightMix), mix(0.56, 0.54, uNightMix), smoothstep(0.28, 0.86, vDepthLayer));
    float lowMist = exp(-max(0.0, elev) * 1.95) * mix(0.16, 0.18, uNightMix);
    float aerialFactor = clamp(ridgeDepthHaze + lowMist, 0.0, 0.76);

    vec3 finalCol = mix(litCol, hazeCol, aerialFactor);
    gl_FragColor = vec4(finalCol, waterClip * uHillVisibility);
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
    float surfaceMask = smoothstep(uWaterY - 0.01, uWaterY - 0.16, vWorldPos.y);
    if (surfaceMask <= 0.002) discard;

    float edgeX = sin(vUv.x * 3.14159265);
    float edgeY = smoothstep(0.0, 0.34, vUv.y) * (1.0 - smoothstep(0.84, 1.0, vUv.y));

    float b1 = 0.5 + 0.5 * sin(vUv.x * 13.0 + uTime * 0.46 + vUv.y * 1.8);
    float b2 = 0.5 + 0.5 * sin(vUv.x * 23.0 - uTime * 0.62 - vUv.y * 1.3 + 1.1);
    float b3 = 0.5 + 0.5 * sin(vUv.x * 37.0 + uTime * 0.78 + vUv.y * 2.5 + 2.4);
    float rays = pow(b1 * 0.48 + b2 * 0.34 + b3 * 0.18, 1.95);

    float camDist = length(vWorldPos - cameraPosition);
    float camNearFade = smoothstep(1.3, 3.0, camDist);
    float depthFade = exp(-max(0.0, uWaterY - vWorldPos.y) * 0.118);

    float alpha = edgeX * edgeX * edgeY * rays * surfaceMask * camNearFade * depthFade * uOpacityScale;
    gl_FragColor = vec4(uShaftColor, clamp(alpha, 0.0, 0.165));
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

  private readonly hillGeo: THREE.BufferGeometry;
  private readonly hillMat: THREE.ShaderMaterial;
  private readonly hillMesh: THREE.Mesh;

  private readonly shaftGeo: THREE.PlaneGeometry;
  private readonly shaftMat: THREE.ShaderMaterial;
  private readonly shaftGroup: THREE.Group;

  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly fog: THREE.FogExp2;

  private readonly fallbackTex: THREE.DataTexture;
  private skyTex: THREE.Texture | null = null;
  private hillTex: THREE.Texture | null = null;
  private isDisposed = false;

  public readonly causticsUniforms: OceanCausticsUniforms = {
    uTime: { value: 0 },
    uWaterY: { value: WATER_SURFACE_Y },
    uSunDir: { value: new THREE.Vector3(-0.34, 0.92, 0.14).normalize() },
    uCausticStrength: { value: 0.54 },
    uCameraDepth: { value: 0.0 },
    uCausticColor: { value: new THREE.Color(0xbef0be) },
  };

  // Visible daytime sun / night moon celestial direction in open Step 1 sky
  private readonly skyCelestialDir = new THREE.Vector3(-0.9958, 0.0885, 0.025).normalize();

  // --- DAYTIME (LIGHT MODE) PALETTE calibrated to coastal-day-sky.jpg ---
  private readonly cDayHoriz = new THREE.Color(0xbce3f7);
  private readonly cDayMid = new THREE.Color(0x4b99d8);
  private readonly cDayZenith = new THREE.Color(0x1b6bc2);
  private readonly cDayWaterShallow = new THREE.Color(0x17a1b3);
  private readonly cDayWaterDeep = new THREE.Color(0x0a5373);
  private readonly cDayAboveFog = new THREE.Color(0xbce3f7);
  private readonly cDayShallowFog = new THREE.Color(0x157888);
  private readonly cDayMidFog = new THREE.Color(0x0c4f6e);
  private readonly cDayAbyssFog = new THREE.Color(0x072942);
  private readonly cDayTopShallow = new THREE.Color(0x32b2bc);
  private readonly cDayTopDeep = new THREE.Color(0x135982);
  private readonly cDayMidShallow = new THREE.Color(0x137082);
  private readonly cDayMidDeep = new THREE.Color(0x0a3756);
  private readonly cDayBotShallow = new THREE.Color(0x08384d);
  private readonly cDayBotDeep = new THREE.Color(0x041a2b);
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

  // --- NIGHTTIME (DARK MODE) PALETTE ---
  private readonly cNightHoriz = new THREE.Color(0x0d1b2d);
  private readonly cNightMid = new THREE.Color(0x061022);
  private readonly cNightZenith = new THREE.Color(0x020612);
  private readonly cNightWaterShallow = new THREE.Color(0x06293d);
  private readonly cNightWaterDeep = new THREE.Color(0x02121f);
  private readonly cNightAboveFog = new THREE.Color(0x0d1b2d);
  private readonly cNightShallowFog = new THREE.Color(0x072638);
  private readonly cNightMidFog = new THREE.Color(0x041727);
  private readonly cNightAbyssFog = new THREE.Color(0x020b15);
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

  // Scratch Color buffers (zero allocations during update)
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

    this.fog = new THREE.FogExp2(initialDarkMode ? 0x0d1b2d : 0xbce3f7, 0.011);
    this.scene.fog = this.fog;
    this.scene.background = (initialDarkMode ? this.cNightAboveFog : this.cDayAboveFog).clone();

    this.fallbackTex = new THREE.DataTexture(new Uint8Array([120, 175, 225, 255]), 1, 1);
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
        uDaySkyTex: { value: this.fallbackTex },
        uHasDaySkyTex: { value: 0.0 },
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

    this.hillGeo = createCoastalHeadlandGeometry();
    this.hillMat = new THREE.ShaderMaterial({
      vertexShader: HILL_VERTEX_SHADER,
      fragmentShader: HILL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: true,
      depthTest: true,
      fog: false,
      uniforms: {
        uWaterY: { value: WATER_SURFACE_Y },
        uHillVisibility: { value: 1.0 },
        uNightMix: { value: this.nightMix },
        uHillTex: { value: this.fallbackTex },
        uHasHillTex: { value: 0.0 },
        uSkyCelestialDir: { value: this.skyCelestialDir },
        uSkyHorizon: { value: this.cDayHoriz },
        uNightHorizon: { value: this.cNightHoriz },
      },
    });
    this.hillMesh = new THREE.Mesh(this.hillGeo, this.hillMat);
    this.hillMesh.frustumCulled = false;
    this.hillMesh.renderOrder = -2;
    this.scene.add(this.hillMesh);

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
        uDaySkyTex: { value: this.fallbackTex },
        uHasDaySkyTex: { value: 0.0 },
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

    // Load local photorealistic coastal sky & Himchari hillside textures asynchronously (non-blocking)
    // Keep NoColorSpace because display-calibrated ShaderMaterials output directly without toneMapping/sRGB conversion
    const texLoader = new THREE.TextureLoader();
    texLoader.load("/textures/coastal-day-sky.jpg", (tex) => {
      if (this.isDisposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.NoColorSpace;
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      this.skyTex = tex;
      this.skyMat.uniforms.uDaySkyTex.value = tex;
      this.skyMat.uniforms.uHasDaySkyTex.value = 1.0;
      this.waterMat.uniforms.uDaySkyTex.value = tex;
      this.waterMat.uniforms.uHasDaySkyTex.value = 1.0;
    });

    texLoader.load("/textures/coxs-coastal-hill.jpg", (tex) => {
      if (this.isDisposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.NoColorSpace;
      tex.wrapS = THREE.MirroredRepeatWrapping;
      tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = 4;
      this.hillTex = tex;
      this.hillMat.uniforms.uHillTex.value = tex;
      this.hillMat.uniforms.uHasHillTex.value = 1.0;
    });

    this.shaftGeo = new THREE.PlaneGeometry(7.8, 12.2, 1, 1);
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
      { pos: [-1.1, WATER_SURFACE_Y - 5.6, -1.8], rotY: 0.28, rotZ: 0.30 },
      { pos: [-2.4, WATER_SURFACE_Y - 5.8, 0.9], rotY: -0.42, rotZ: 0.28 },
      { pos: [0.3, WATER_SURFACE_Y - 5.5, -2.9], rotY: 0.78, rotZ: 0.32 },
      { pos: [-3.2, WATER_SURFACE_Y - 5.9, -1.4], rotY: -0.10, rotZ: 0.27 },
      { pos: [-0.6, WATER_SURFACE_Y - 5.7, 1.8], rotY: 0.56, rotZ: 0.29 },
      { pos: [-1.9, WATER_SURFACE_Y - 6.0, -3.5], rotY: -0.68, rotZ: 0.31 },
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
      `${prevCacheKey ? prevCacheKey() : ""}_ocean_caustics_v3_${suffix}`;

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

             vec3 absorb = exp(-vec3(0.11, 0.036, 0.016) * min(oceanSubDepth, 16.0) * 0.28);
             outgoingLight *= mix(vec3(1.0), absorb, oceanSubMask * 0.85);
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
    this.hillMat.uniforms.uNightMix.value = nm;
    this.shaftMat.uniforms.uTime.value = t;
    this.causticsUniforms.uTime.value = t;

    this.waterMesh.position.set(camera.position.x, 0, camera.position.z);
    (this.waterMat.uniforms.uPatchCenterXZ.value as THREE.Vector2).set(camera.position.x, camera.position.z);
    this.skyMesh.position.copy(camera.position);

    const camSubDepth = Math.max(0.0, WATER_SURFACE_Y - camera.position.y);
    const depthNorm = THREE.MathUtils.clamp(diverDepthMeters / 15.5, 0.0, 1.0);
    const shallowToDeep = THREE.MathUtils.smoothstep(depthNorm, 0.14, 1.0);
    const aboveBlend = THREE.MathUtils.clamp((camera.position.y - (WATER_SURFACE_Y - 0.16)) / 0.30, 0.0, 1.0);

    const hillVis = THREE.MathUtils.smoothstep(aboveBlend, 0.02, 0.42);
    this.hillMat.uniforms.uHillVisibility.value = hillVis;
    this.hillMesh.visible = hillVis > 0.005;

    this.causticsUniforms.uCameraDepth.value = camSubDepth;
    const dayCaustics = THREE.MathUtils.lerp(0.56, 0.07, shallowToDeep);
    const nightCaustics = THREE.MathUtils.lerp(0.14, 0.015, shallowToDeep);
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

    if (depthNorm < 0.56) {
      const k = THREE.MathUtils.clamp(depthNorm / 0.56, 0.0, 1.0);
      this.workFogDay.copy(this.cDayShallowFog).lerp(this.cDayMidFog, k);
      this.workFogNight.copy(this.cNightShallowFog).lerp(this.cNightMidFog, k);
    } else {
      const k = THREE.MathUtils.clamp((depthNorm - 0.56) / 0.44, 0.0, 1.0);
      this.workFogDay.copy(this.cDayMidFog).lerp(this.cDayAbyssFog, k);
      this.workFogNight.copy(this.cNightMidFog).lerp(this.cNightAbyssFog, k);
    }

    this.workFogDay.lerp(this.cDayAboveFog, aboveBlend);
    this.workFogNight.lerp(this.cNightAboveFog, aboveBlend);
    this.fog.color.copy(this.workFogDay).lerp(this.workFogNight, nm);

    const underFogDensity = THREE.MathUtils.lerp(0.026, 0.056, shallowToDeep);
    this.fog.density = THREE.MathUtils.lerp(underFogDensity, 0.0085, aboveBlend);
    this.waterMat.uniforms.uFogDensity.value = this.fog.density;
    (this.scene.background as THREE.Color).copy(this.fog.color);

    const underVisibility = THREE.MathUtils.lerp(1.0, 0.34, aboveBlend);
    const shaftDepthFade = 1.0 - THREE.MathUtils.smoothstep(diverDepthMeters, 2.8, 13.8);
    const modeShaftMult = THREE.MathUtils.lerp(reducedMotion ? 0.11 : 0.165, reducedMotion ? 0.032 : 0.048, nm);
    this.shaftMat.uniforms.uOpacityScale.value = underVisibility * (0.20 + 0.80 * shaftDepthFade) * modeShaftMult;
    (this.shaftMat.uniforms.uShaftColor.value as THREE.Color)
      .copy(this.workDayCol.copy(this.cDayShaftShallow).lerp(this.cDayShaftDeep, shallowToDeep))
      .lerp(this.workNightCol.copy(this.cNightShaftShallow).lerp(this.cNightShaftDeep, shallowToDeep), nm);
    this.shaftGroup.visible = this.shaftMat.uniforms.uOpacityScale.value > 0.003;
    this.shaftGroup.position.set(camera.position.x * 0.48, 0, camera.position.z * 0.38);

    const dayEnv = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.68, 0.38, shallowToDeep), 0.98, aboveBlend);
    const nightEnv = THREE.MathUtils.lerp(THREE.MathUtils.lerp(0.36, 0.22, shallowToDeep), 0.48, aboveBlend);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(dayEnv, nightEnv, nm);

    this.sunLight.position.copy(this.sunPosUnder).lerp(this.sunPosSurface, aboveBlend);
    this.fillLight.position.copy(this.fillPosUnder).lerp(this.fillPosSurface, aboveBlend);

    if (aboveBlend > 0.05) {
      this.workDayCol.copy(this.cDaySunShallow).lerp(this.cDaySunSurface, aboveBlend);
      this.workNightCol.copy(this.cNightMoonShallow).lerp(this.cNightMoonSurface, aboveBlend);
      this.sunLight.color.copy(this.workDayCol).lerp(this.workNightCol, nm);
      const daySunInt = THREE.MathUtils.lerp(1.96, 2.48, aboveBlend);
      const nightSunInt = THREE.MathUtils.lerp(0.88, 1.18, aboveBlend);
      this.sunLight.intensity = THREE.MathUtils.lerp(daySunInt, nightSunInt, nm);

      this.workDayCol.copy(this.cDayHemiSkyShallow).lerp(this.cDayHemiSkySurface, aboveBlend);
      this.workNightCol.copy(this.cNightHemiSkyShallow).lerp(this.cNightHemiSkySurface, aboveBlend);
      this.hemiLight.color.copy(this.workDayCol).lerp(this.workNightCol, nm);

      this.workDayGround.copy(this.cDayHemiGroundShallow).lerp(this.cDayHemiGroundSurface, aboveBlend);
      this.workNightGround.copy(this.cNightHemiGroundShallow).lerp(this.cNightHemiGroundSurface, aboveBlend);
      this.hemiLight.groundColor.copy(this.workDayGround).lerp(this.workNightGround, nm);

      this.hemiLight.intensity = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.90, 1.08, aboveBlend),
        THREE.MathUtils.lerp(0.46, 0.58, aboveBlend),
        nm
      );
      this.fillLight.intensity = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.80, 1.06, aboveBlend),
        THREE.MathUtils.lerp(0.44, 0.56, aboveBlend),
        nm
      );
    } else {
      this.workDayCol.copy(this.cDaySunShallow).lerp(this.cDaySunDeep, shallowToDeep);
      this.workNightCol.copy(this.cNightMoonShallow).lerp(this.cNightMoonDeep, shallowToDeep);
      this.sunLight.color.copy(this.workDayCol).lerp(this.workNightCol, nm);
      this.sunLight.intensity = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(1.96, 1.20, shallowToDeep),
        THREE.MathUtils.lerp(0.88, 0.58, shallowToDeep),
        nm
      );

      this.workDayCol.copy(this.cDayHemiSkyShallow).lerp(this.cDayHemiSkyDeep, shallowToDeep);
      this.workNightCol.copy(this.cNightHemiSkyShallow).lerp(this.cNightHemiSkyDeep, shallowToDeep);
      this.hemiLight.color.copy(this.workDayCol).lerp(this.workNightCol, nm);

      this.workDayGround.copy(this.cDayHemiGroundShallow).lerp(this.cDayHemiGroundDeep, shallowToDeep);
      this.workNightGround.copy(this.cNightHemiGroundShallow).lerp(this.cNightHemiGroundDeep, shallowToDeep);
      this.hemiLight.groundColor.copy(this.workDayGround).lerp(this.workNightGround, nm);

      this.hemiLight.intensity = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.90, 0.64, shallowToDeep),
        THREE.MathUtils.lerp(0.46, 0.34, shallowToDeep),
        nm
      );
      this.fillLight.intensity = THREE.MathUtils.lerp(
        THREE.MathUtils.lerp(0.78, 0.56, shallowToDeep),
        THREE.MathUtils.lerp(0.42, 0.32, shallowToDeep),
        nm
      );
    }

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
    this.scene.remove(this.hillMesh);
    this.scene.remove(this.shaftGroup);
    this.scene.remove(this.hemiLight);
    this.scene.remove(this.sunLight);
    this.scene.remove(this.fillLight);
    this.scene.remove(this.rimLight);

    this.waterGeo.dispose();
    this.waterMat.dispose();
    this.skyGeo.dispose();
    this.skyMat.dispose();
    this.hillGeo.dispose();
    this.hillMat.dispose();
    this.shaftGeo.dispose();
    this.shaftMat.dispose();

    this.fallbackTex.dispose();
    this.skyTex?.dispose();
    this.hillTex?.dispose();
    this.skyTex = null;
    this.hillTex = null;
  }
}
