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
}

// Coastal headland azimuth & silhouette evaluator shared between 3D terrain mesh and CPU normal derivation
function evaluateHeadlandSilhouette(alpha: number, depthCross: number): { height: number; shoreShift: number } {
  // Alpha increases rightward from straight ahead (-X) toward -Z; headland meets sea gently near +0.105 rad (~6 deg right)
  const startEnv = THREE.MathUtils.smoothstep(alpha, 0.095, 0.25);
  const farEnv = 1.0 - THREE.MathUtils.smoothstep(alpha, 1.18, 1.38);
  const mask = startEnv * farEnv;

  // Undulating multi-frequency coastal ridge (Himchari / Marine Drive style rolling hills)
  const ridgeA = Math.sin((alpha - 0.10) * 5.2) * 0.5 + 0.5;
  const ridgeB = Math.sin((alpha - 0.10) * 11.4 + 0.9) * 0.5 + 0.5;
  const ridgeC = Math.sin((alpha - 0.10) * 23.0 + 2.1) * 0.5 + 0.5;
  const spur = Math.sin((alpha - 0.10) * 17.5 - 0.6) * 0.5 + 0.5;

  // Fore-slope profile: beach/shore shelf -> steep green coastal escarpment -> rolling main ridge -> distant backdrop spur
  const foreRamp = THREE.MathUtils.smoothstep(depthCross, 0.06, 0.34);
  const midCrest = Math.exp(-Math.pow((depthCross - 0.46) / 0.26, 2.0));
  const backRidge = Math.exp(-Math.pow((depthCross - 0.80) / 0.20, 2.0));

  const mainHeight = (1.35 + 1.55 * ridgeA + 0.62 * ridgeB + 0.24 * ridgeC) * midCrest * foreRamp;
  const backdropHeight = (1.95 + 1.65 * (1.0 - ridgeA * 0.65) + 0.72 * ridgeB) * backRidge * THREE.MathUtils.smoothstep(alpha, 0.16, 0.38);
  const footSlope = (0.28 + 0.32 * spur) * THREE.MathUtils.smoothstep(depthCross, 0.03, 0.22) * (1.0 - THREE.MathUtils.smoothstep(depthCross, 0.32, 0.56));

  const shoreShelf = THREE.MathUtils.lerp(-0.22, 0.05, THREE.MathUtils.smoothstep(depthCross, 0.0, 0.065));
  const rawElev = shoreShelf + (mainHeight + backdropHeight + footSlope) * mask;

  // Organic curving cove shoreline indentation
  const shoreShift = (Math.sin(alpha * 7.8) * 1.15 + Math.cos(alpha * 15.2 + 0.6) * 0.48) * mask;

  return {
    height: WATER_SURFACE_Y + rawElev,
    shoreShift,
  };
}

/** Build a curved multi-ridge coastal headland terrain along the right Step 1 horizon. */
function createCoastalHeadlandGeometry(): THREE.BufferGeometry {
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
      // Outward/sea-facing upward terrain normal (left = toward shore, right = rightward alpha, cross gives +Y sea-facing)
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
      // Counter-clockwise winding facing upward & sea-facing toward (+X, +Y, +Z) camera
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

const SKY_NOISE_GLSL = /* glsl */ `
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

  // Soft realistic coastal daytime sky + visible solar disc + wispy drifting clouds
  vec3 evalCoastalDaySky(vec3 dir, vec3 skySunDir, vec3 skyHoriz, vec3 skyMid, vec3 skyZenith, float time, bool includeSunDisc) {
    float yPos = max(dir.y, 0.0);
    float skyLow = smoothstep(0.0, 0.032, yPos);
    float skyHigh = pow(clamp(yPos * 5.2, 0.0, 1.0), 0.72);
    vec3 skyCol = mix(skyHoriz, skyMid, skyLow);
    skyCol = mix(skyCol, skyZenith, skyHigh);

    // Rayleigh / Mie solar scattering halo around the visible daytime sun
    float sunCos = max(dot(dir, skySunDir), 0.0);
    float horizonHalo = smoothstep(-0.04, 0.25, dir.y);
    skyCol += vec3(0.28, 0.25, 0.17) * pow(sunCos, 12.0) * horizonHalo;
    skyCol += vec3(0.55, 0.48, 0.34) * pow(sunCos, 96.0) * horizonHalo;

    // Subtle wispy coastal clouds projected in flat sky perspective
    if (yPos > 0.004) {
      vec2 cloudUv = dir.xz / (yPos + 0.055);
      vec2 windShift = vec2(time * 0.0028, time * 0.0014);
      float cBase = fbm3(cloudUv * vec2(0.42, 0.96) + windShift + vec2(3.1, -1.7));
      float cDetail = fbm3(cloudUv * vec2(0.92, 1.85) - windShift * 0.65 + vec2(-2.2, 4.4));
      float density = cBase * 0.68 + cDetail * 0.32;

      float cloudMask = smoothstep(0.555, 0.80, density);
      float horizonFade = smoothstep(0.006, 0.038, yPos);
      float sunNearSoft = 1.0 - smoothstep(0.996, 0.9997, sunCos) * 0.55;
      float alpha = cloudMask * horizonFade * sunNearSoft * 0.62;

      // Lit white cloud rims facing sun with soft azure-slate undersides
      float topShade = clamp(cDetail * 1.15 - 0.15 + pow(sunCos, 6.0) * 0.35, 0.0, 1.0);
      vec3 cloudDark = mix(vec3(0.68, 0.80, 0.90), skyHoriz, 0.22);
      vec3 cloudBright = vec3(0.99, 0.99, 0.98) + vec3(0.16, 0.13, 0.06) * pow(sunCos, 20.0);
      vec3 cloudCol = mix(cloudDark, cloudBright, topShade);
      skyCol = mix(skyCol, cloudCol, alpha);
    }

    // Crisp limb-softened bright sun disc & corona
    if (includeSunDisc) {
      float aureole = pow(sunCos, 420.0) * 0.95;
      float disc = smoothstep(0.99968, 0.99990, sunCos);
      vec3 sunLight = vec3(1.18, 1.12, 0.96) * aureole + vec3(1.65, 1.56, 1.34) * disc;
      skyCol += sunLight * smoothstep(-0.02, 0.015, dir.y);
    }

    return skyCol;
  }
`;

const WATER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPatchCenterXZ;

  varying vec3 vWorldPos;
  varying vec3 vWaveNormal;
  varying float vCrest;

  // Gerstner-inspired subtle directional coastal swell (gentle amplitude so SurfaceFloat waterline stays true)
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

    // Horizontal Gerstner pinch for sharper coastal crests & broad troughs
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
  uniform vec3 uSunDir;
  uniform vec3 uSkySunDir;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyZenith;
  uniform vec3 uWaterShallow;
  uniform vec3 uWaterDeep;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uWaterY;

  varying vec3 vWorldPos;
  varying vec3 vWaveNormal;
  varying float vCrest;

  ${SKY_NOISE_GLSL}

  // High-frequency analytical capillary ripples with distance fade to stay alias-free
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

  // Fast analytical reflection approximation of the right-hand coastal hill on waves
  vec3 blendCoastalHillReflection(vec3 reflDir, vec3 skyRefl) {
    if (reflDir.x >= -0.05 || reflDir.y < 0.0) return skyRefl;
    float alpha = atan(-reflDir.z, -reflDir.x);
    float ridge = (0.038 + 0.018 * sin(alpha * 5.2)) * smoothstep(0.095, 0.25, alpha);
    if (ridge <= 0.001) return skyRefl;
    float hillMask = (1.0 - smoothstep(ridge * 0.45, ridge * 1.15, reflDir.y)) * smoothstep(0.09, 0.24, alpha);
    vec3 hillReflCol = mix(vec3(0.16, 0.31, 0.21), uSkyHorizon * 0.72, 0.44);
    return mix(skyRefl, hillReflCol, clamp(hillMask * 0.76, 0.0, 1.0));
  }

  void main() {
    vec3 toCam = cameraPosition - vWorldPos;
    float camDist = length(toCam);
    vec3 V = toCam / max(camDist, 0.0001);

    vec3 capN = evalCapillaryNormal(vWorldPos.xz, camDist);
    vec3 N = normalize(vWaveNormal + vec3(capN.x * 0.45, 0.0, capN.z * 0.45));

    bool aboveWater = cameraPosition.y > (uWaterY - 0.02);
    vec3 sunDir = normalize(uSunDir);
    vec3 skySunDir = normalize(uSkySunDir);

    vec3 outColor;
    float outAlpha;

    if (aboveWater) {
      // Looking from air down into sunlit coastal ocean water
      float NoV = clamp(dot(N, V), 0.001, 1.0);
      float fresnel = 0.02 + 0.98 * pow(1.0 - NoV, 5.0);

      vec3 R = reflect(-V, N);
      R.y = max(R.y, 0.002);
      vec3 skyRefl = evalCoastalDaySky(normalize(R), skySunDir, uSkyHorizon, uSkyMid, uSkyZenith, uTime, false);
      skyRefl = blendCoastalHillReflection(R, skyRefl);

      // Subsurface sunlit turquoise water scatter + shallow caustic shimmer visible near camera
      float scatter = pow(clamp(dot(V, -skySunDir) * 0.5 + 0.5, 0.0, 1.0), 2.0) * vCrest;
      float nearCaustic = 0.5 + 0.5 * sin(vWorldPos.x * 3.4 + uTime * 1.1) * cos(vWorldPos.z * 3.8 - uTime * 0.9);
      float nearMask = 1.0 - smoothstep(2.5, 11.0, camDist);
      vec3 bodyWater = mix(uWaterDeep, uWaterShallow, clamp(0.38 + scatter * 0.48 + NoV * 0.28 + nearCaustic * nearMask * 0.14, 0.0, 1.0));

      // Shimmering sunlight reflection path across wave swells from the daytime sun
      vec3 Hsky = normalize(skySunDir + V);
      float ndhSky = max(dot(N, Hsky), 0.0);
      float sunTrailBroad = pow(ndhSky, 46.0) * 0.28;
      float sunTrailMid = pow(ndhSky, 190.0) * 0.65;
      float sunTrailCrisp = pow(ndhSky, 880.0) * 1.95;

      // Subtle overhead zenith wave glint near foreground diver
      vec3 Htop = normalize(sunDir + V);
      float glintTop = pow(max(dot(N, Htop), 0.0), 420.0) * 0.42;

      vec3 sunCol = vec3(1.0, 0.97, 0.89) * (sunTrailBroad + sunTrailMid + sunTrailCrisp + glintTop);

      outColor = mix(bodyWater, skyRefl, clamp(fresnel * 0.92 + 0.05, 0.0, 1.0)) + sunCol;
      // Clear near the diver when looking steeply down; smooth sky/sun reflection across distance
      outAlpha = clamp(0.19 + fresnel * 0.81 + (sunTrailBroad + sunTrailMid + sunTrailCrisp) * 0.22, 0.19, 0.98);
    } else {
      // Looking upward from underwater toward sunlit surface (Snell's window + total internal reflection)
      vec3 Ndown = -N;
      float cosTheta = clamp(dot(Ndown, V), 0.0, 1.0);
      float snellWindow = smoothstep(0.56, 0.84, cosTheta);

      vec3 refractedSky = mix(uWaterShallow * 1.38, vec3(0.78, 0.95, 0.99), pow(snellWindow, 1.12));
      float depthFade = exp(-max(0.0, uWaterY - cameraPosition.y) * 0.105);
      refractedSky *= mix(0.28, 1.0, depthFade);

      // Sun glitter dancing across the underside of ripples inside Snell's window
      vec3 H = normalize(vec3(sunDir.x, -sunDir.y, sunDir.z) + V);
      float glitter = pow(max(dot(Ndown, H), 0.0), 150.0) * 0.72 * snellWindow * depthFade;

      // Grazing angles outside Snell's window reflect the turquoise-blue water column seamlessly
      vec3 tirColor = mix(uWaterDeep * 0.88, uWaterShallow * 0.74, vCrest * 0.5);
      outColor = mix(tirColor, refractedSky, snellWindow) + vec3(0.92, 0.99, 1.0) * glitter;
      outAlpha = mix(0.92, 0.60, snellWindow * depthFade);
    }

    // Distance exponential fog + seamless far-horizon mist so ocean boundary melts invisibly into sky horizon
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
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyMid;
  uniform vec3 uSkyZenith;
  uniform vec3 uColTop;
  uniform vec3 uColMid;
  uniform vec3 uColAbyss;
  uniform vec3 uSunDir;
  uniform vec3 uSkySunDir;
  uniform float uAboveWaterBlend;

  varying vec3 vWorldDir;

  ${SKY_NOISE_GLSL}

  void main() {
    vec3 dir = normalize(vWorldDir);

    // Coastal above-water daytime sky, sun & subtle wispy clouds
    vec3 skyCol = evalCoastalDaySky(dir, normalize(uSkySunDir), uSkyHorizon, uSkyMid, uSkyZenith, uTime, true);

    // Underwater water-column depth gradient (bright sunlit top -> teal mid -> dark sapphire below)
    vec3 underCol = dir.y >= 0.0
      ? mix(uColMid, uColTop, pow(clamp(dir.y, 0.0, 1.0), 0.70))
      : mix(uColMid, uColAbyss, pow(clamp(-dir.y, 0.0, 1.0), 0.68));
    underCol += uColTop * 0.28 * pow(max(dot(dir, normalize(uSunDir)), 0.0), 7.0) * smoothstep(-0.1, 0.62, dir.y);

    vec3 finalCol = mix(underCol, skyCol, uAboveWaterBlend * smoothstep(-0.04, 0.04, dir.y));
    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

const HILL_VERTEX_SHADER = /* glsl */ `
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

const HILL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uWaterY;
  uniform float uHillVisibility;
  uniform vec3 uSkySunDir;
  uniform vec3 uSkyHorizon;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vDepthLayer;

  ${SKY_NOISE_GLSL}

  void main() {
    if (uHillVisibility <= 0.005) discard;

    float elev = vWorldPos.y - uWaterY;
    // Clip cleanly beneath submerged waterline base
    float waterClip = smoothstep(-0.14, 0.04, elev);
    if (waterClip <= 0.005) discard;

    vec3 sunDir = normalize(uSkySunDir);
    vec3 baseN = normalize(vNormal);

    // Multi-scale canopy & hill ridge FBM detail (gives natural tropical tree clusters, never smooth plastic)
    vec2 canopyUvA = vWorldPos.xz * 0.34;
    vec2 canopyUvB = vWorldPos.xz * 1.15;
    float clumpMacro = fbm3(canopyUvA);
    float clumpMicro = fbm3(canopyUvB + vec2(clumpMacro * 1.7));

    // Perturb terrain normal subtly with organic foliage crown bumps
    float gx = fbm3(canopyUvB + vec2(0.08, 0.0)) - clumpMicro;
    float gz = fbm3(canopyUvB + vec2(0.0, 0.08)) - clumpMicro;
    vec3 N = normalize(baseN + vec3(gx * 2.2, 0.14, gz * 2.2));

    // Coastal vegetation vs exposed sandstone bluff vs shoreline beach sand
    float slopeSteep = 1.0 - clamp(baseN.y, 0.0, 1.0);
    float rockMask = smoothstep(0.18, 0.42, slopeSteep + clumpMacro * 0.14) * smoothstep(0.12, 0.45, elev);
    float beachMask = 1.0 - smoothstep(0.02, 0.34 + clumpMacro * 0.12, elev);

    vec3 deepCanopy = vec3(0.09, 0.19, 0.09);
    vec3 midCanopy = vec3(0.18, 0.32, 0.13);
    vec3 sunlitCanopy = vec3(0.34, 0.48, 0.20);
    vec3 vegColor = mix(deepCanopy, midCanopy, smoothstep(0.28, 0.58, clumpMacro));
    vegColor = mix(vegColor, sunlitCanopy, smoothstep(0.55, 0.85, clumpMicro));

    vec3 bluffColor = vec3(0.38, 0.33, 0.26);
    vec3 sandWet = vec3(0.34, 0.30, 0.24);
    vec3 sandDry = vec3(0.62, 0.54, 0.41);
    vec3 shoreColor = mix(sandWet, sandDry, smoothstep(0.0, 0.18, elev));

    vec3 albedo = mix(vegColor, bluffColor, rockMask * 0.72);
    albedo = mix(albedo, shoreColor, beachMask);

    // Sunlit coastal lighting + cool sky ambient in ravines
    float ndl = max(dot(N, sunDir), 0.0);
    float wrapSun = clamp(dot(N, sunDir) * 0.55 + 0.45, 0.0, 1.0);
    float canopyAO = mix(0.56, 1.08, clumpMicro);

    vec3 sunTint = vec3(1.16, 1.08, 0.90) * (ndl * 0.92 + wrapSun * 0.28);
    vec3 skyFill = vec3(0.26, 0.44, 0.64) * (0.48 + 0.22 * clamp(N.y, 0.0, 1.0));
    vec3 litCol = albedo * (sunTint + skyFill) * canopyAO;

    // Subtle ridge crevice ambient darkening on distant backdrop saddle
    litCol *= mix(1.0, 0.84, smoothstep(0.42, 0.74, vDepthLayer));

    // Authentic coastal aerial haze: lush crisp greens on near headland, soft atmospheric blue haze on distant back ridge
    vec3 viewDir = normalize(vWorldPos - cameraPosition);
    float sunHazeGlow = pow(max(dot(viewDir, sunDir), 0.0), 10.0);
    vec3 hazeCol = uSkyHorizon + vec3(0.16, 0.14, 0.09) * sunHazeGlow;
    float baseHaze = mix(0.14, 0.46, smoothstep(0.32, 0.88, vDepthLayer));
    float lowMist = exp(-max(0.0, elev) * 1.95) * 0.18;
    float aerialFactor = clamp(baseHaze + lowMist, 0.0, 0.72);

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
    // Sunbeams originate cleanly beneath the water surface and never float above waves in air
    float surfaceMask = smoothstep(uWaterY - 0.01, uWaterY - 0.18, vWorldPos.y);
    if (surfaceMask <= 0.002) discard;

    // Soft lateral fade + upper/lower vertical taper
    float edgeX = sin(vUv.x * 3.14159265);
    float edgeY = smoothstep(0.0, 0.34, vUv.y) * (1.0 - smoothstep(0.84, 1.0, vUv.y));

    // Multi-frequency organic sunbeams shimmering in tune with coastal wave motion
    float b1 = 0.5 + 0.5 * sin(vUv.x * 13.0 + uTime * 0.46 + vUv.y * 1.8);
    float b2 = 0.5 + 0.5 * sin(vUv.x * 23.0 - uTime * 0.62 - vUv.y * 1.3 + 1.1);
    float b3 = 0.5 + 0.5 * sin(vUv.x * 37.0 + uTime * 0.78 + vUv.y * 2.5 + 2.4);
    float rays = pow(b1 * 0.48 + b2 * 0.34 + b3 * 0.18, 2.05);

    // Distance fade near camera lens + natural Beer-Lambert vertical depth attenuation
    float camDist = length(vWorldPos - cameraPosition);
    float camNearFade = smoothstep(1.3, 3.0, camDist);
    float depthFade = exp(-max(0.0, uWaterY - vWorldPos.y) * 0.125);

    float alpha = edgeX * edgeX * edgeY * rays * surfaceMask * camNearFade * depthFade * uOpacityScale;
    gl_FragColor = vec4(uShaftColor, clamp(alpha, 0.0, 0.105));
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

  // Refracted underwater sun direction (bent steeply downward through air-water interface from front-left sun)
  public readonly causticsUniforms: OceanCausticsUniforms = {
    uTime: { value: 0 },
    uWaterY: { value: WATER_SURFACE_Y },
    uSunDir: { value: new THREE.Vector3(-0.34, 0.92, 0.14).normalize() },
    uCausticStrength: { value: 0.42 },
    uCameraDepth: { value: 0.0 },
  };

  // Visible Step 1 daytime coastal sun (in open sky between form card & right-hand coastal hill)
  private readonly skySunDir = new THREE.Vector3(-0.9965, 0.0755, 0.025).normalize();

  // Calibrated coastal sky, sunny surface, turquoise shallow, pelagic mid, and deep sapphire tones
  private readonly cSkyHoriz = new THREE.Color(0xc2e2f2);
  private readonly cSkyMid = new THREE.Color(0x4f97cf);
  private readonly cSkyZenith = new THREE.Color(0x1b5da8);
  private readonly cShallowWater = new THREE.Color(0x1996a0);
  private readonly cDeepWater = new THREE.Color(0x093e56);

  private readonly cAboveFog = new THREE.Color(0xc2e2f2);
  private readonly cShallowFog = new THREE.Color(0x146d7a);
  private readonly cMidFog = new THREE.Color(0x0b4764);
  private readonly cAbyssFog = new THREE.Color(0x07263d);
  private readonly workFog = new THREE.Color();

  private readonly cTopShallow = new THREE.Color(0x2ca2ac);
  private readonly cTopDeep = new THREE.Color(0x114f74);
  private readonly cMidShallow = new THREE.Color(0x116676);
  private readonly cMidDeep = new THREE.Color(0x09314d);
  private readonly cBotShallow = new THREE.Color(0x083447);
  private readonly cBotDeep = new THREE.Color(0x041828);

  private readonly cSunSurface = new THREE.Color(0xfff7e6);
  private readonly cSunShallow = new THREE.Color(0xb0ebef);
  private readonly cSunDeep = new THREE.Color(0x4b93bf);

  private readonly cHemiSkySurface = new THREE.Color(0xdcf0fb);
  private readonly cHemiGroundSurface = new THREE.Color(0x196270);
  private readonly cHemiSkyShallow = new THREE.Color(0x6ecad6);
  private readonly cHemiGroundShallow = new THREE.Color(0x092c3e);
  private readonly cHemiSkyDeep = new THREE.Color(0x2b6b91);
  private readonly cHemiGroundDeep = new THREE.Color(0x041522);

  private readonly cRimShallow = new THREE.Color(0xa6e5f2);
  private readonly cRimDeep = new THREE.Color(0x5aa6d0);

  private readonly cShaftShallow = new THREE.Color(0xb6f1f0);
  private readonly cShaftDeep = new THREE.Color(0x4e9cc7);

  private readonly sunPosSurface = new THREE.Vector3(-2.6, 7.6, 1.4);
  private readonly sunPosUnder = new THREE.Vector3(2.8, 8.4, -3.2);
  private readonly fillPosSurface = new THREE.Vector3(3.8, 2.2, 1.5);
  private readonly fillPosUnder = new THREE.Vector3(-3.2, 1.2, 2.6);

  private elapsedTime = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // 1. Coastal atmospheric fog (updated continuously with depth & waterline crossing)
    this.fog = new THREE.FogExp2(0xb8dced, 0.011);
    this.scene.fog = this.fog;
    this.scene.background = this.cShallowFog.clone();

    // 2. Sunny Coastal Sky + Water-Column Backdrop Dome (tracks camera position)
    this.skyGeo = new THREE.SphereGeometry(72, 32, 20);
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: BACKDROP_VERTEX_SHADER,
      fragmentShader: BACKDROP_FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uSkyHorizon: { value: this.cSkyHoriz },
        uSkyMid: { value: this.cSkyMid },
        uSkyZenith: { value: this.cSkyZenith },
        uColTop: { value: this.cTopShallow.clone() },
        uColMid: { value: this.cMidShallow.clone() },
        uColAbyss: { value: this.cBotShallow.clone() },
        uSunDir: { value: this.causticsUniforms.uSunDir.value },
        uSkySunDir: { value: this.skySunDir },
        uAboveWaterBlend: { value: 1.0 },
      },
    });
    this.skyMesh = new THREE.Mesh(this.skyGeo, this.skyMat);
    this.skyMesh.frustumCulled = false;
    this.skyMesh.renderOrder = -10;
    this.scene.add(this.skyMesh);

    // 3. Natural Lush Green Coastal Headland along right-hand horizon (Step 1 surface only)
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
        uSkySunDir: { value: this.skySunDir },
        uSkyHorizon: { value: this.cSkyHoriz },
      },
    });
    this.hillMesh = new THREE.Mesh(this.hillGeo, this.hillMat);
    this.hillMesh.frustumCulled = false;
    this.hillMesh.renderOrder = -2;
    this.scene.add(this.hillMesh);

    // 4. Persistent Coastal Ocean Water Surface at y = WATER_SURFACE_Y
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
        uPatchCenterXZ: { value: new THREE.Vector2(0, 0) },
        uSunDir: { value: this.causticsUniforms.uSunDir.value },
        uSkySunDir: { value: this.skySunDir },
        uSkyHorizon: { value: this.cSkyHoriz },
        uSkyMid: { value: this.cSkyMid },
        uSkyZenith: { value: this.cSkyZenith },
        uWaterShallow: { value: this.cShallowWater },
        uWaterDeep: { value: this.cDeepWater },
        uFogColor: { value: this.workFog },
        uFogDensity: { value: 0.011 },
        uWaterY: { value: WATER_SURFACE_Y },
      },
    });
    this.waterMesh = new THREE.Mesh(this.waterGeo, this.waterMat);
    this.waterMesh.frustumCulled = false;
    this.waterMesh.renderOrder = 2;
    this.scene.add(this.waterMesh);

    // 5. Soft Volumetric Sunlight Penetration Shafts (aligned with refracted sun ray direction)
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
        uOpacityScale: { value: 0.04 },
        uShaftColor: { value: this.cShaftShallow.clone() },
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

    // 6. Physically Grounded Sunny Coastal & Underwater Lighting
    this.hemiLight = new THREE.HemisphereLight(0xdcf0fb, 0x196270, 0.98);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff7e6, 2.28);
    this.sunLight.position.copy(this.sunPosSurface);
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x70c7d6, 0.98);
    this.fillLight.position.copy(this.fillPosSurface);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0xa6e5f2, 1.15);
    this.rimLight.position.set(-2.4, 2.8, 1.8);
    this.scene.add(this.rimLight);
  }

  /**
   * Inject subtle sunlight caustics + physical Beer-Lambert underwater attenuation onto PBR materials.
   * Optional customVertexHook allows child props (e.g. vertical dive rope current sway) to modify `transformed` cleanly before world-pos projection.
   */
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
      `${prevCacheKey ? prevCacheKey() : ""}_ocean_caustics_v2_${suffix}`;

    material.onBeforeCompile = (shader) => {
      shader.uniforms.uOceanTime = uniforms.uTime;
      shader.uniforms.uOceanWaterY = uniforms.uWaterY;
      shader.uniforms.uOceanSunDir = uniforms.uSunDir;
      shader.uniforms.uOceanCausticStrength = uniforms.uCausticStrength;
      shader.uniforms.uOceanCamDepth = uniforms.uCameraDepth;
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
           varying vec3 vOceanWorldPos;
           varying vec3 vOceanWorldNormal;

           // Soft analytical cellular-wave caustic filament pattern (zero texture fetches)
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

             // Project sun ray from surface to submerged mesh point
             vec2 cUv = vOceanWorldPos.xz - sDir.xz * (oceanSubDepth / max(0.25, sDir.y));
             float causticVal = sampleCausticField(cUv, uOceanTime);
             float depthDecay = exp(-oceanSubDepth * 0.105);

             vec3 causticLight = vec3(0.46, 0.92, 0.94) * (causticVal * upFacing * depthDecay * uOceanCausticStrength);
             outgoingLight += causticLight * oceanSubMask;

             // Realistic subtle coastal RGB color absorption (red attenuates faster than blue-green)
             vec3 absorb = exp(-vec3(0.11, 0.036, 0.016) * min(oceanSubDepth, 16.0) * 0.28);
             outgoingLight *= mix(vec3(1.0), absorb, oceanSubMask * 0.85);
           }
           #include <opaque_fragment>`
        );
    };

    material.needsUpdate = true;
  }

  /**
   * Advance shader motion and smoothly adapt coastal surface lighting, fog, and attenuation with camera & diver depth.
   */
  public update(dt: number, camera: THREE.PerspectiveCamera, diverDepthMeters: number, reducedMotion: boolean) {
    if (!reducedMotion) {
      this.elapsedTime += dt;
    }

    const t = this.elapsedTime;
    this.waterMat.uniforms.uTime.value = t;
    this.skyMat.uniforms.uTime.value = t;
    this.shaftMat.uniforms.uTime.value = t;
    this.causticsUniforms.uTime.value = t;

    // Keep water plane centered beneath camera in XZ while staying pinned vertically at WATER_SURFACE_Y
    this.waterMesh.position.set(camera.position.x, 0, camera.position.z);
    (this.waterMat.uniforms.uPatchCenterXZ.value as THREE.Vector2).set(camera.position.x, camera.position.z);

    // Center sky & water-column dome on camera
    this.skyMesh.position.copy(camera.position);

    // Depth factor 0..1 across [0m surface .. 15.5m deep descent]
    const camSubDepth = Math.max(0.0, WATER_SURFACE_Y - camera.position.y);
    const depthNorm = THREE.MathUtils.clamp(diverDepthMeters / 15.5, 0.0, 1.0);
    const shallowToDeep = THREE.MathUtils.smoothstep(depthNorm, 0.14, 1.0);
    const aboveBlend = THREE.MathUtils.clamp((camera.position.y - (WATER_SURFACE_Y - 0.16)) / 0.30, 0.0, 1.0);

    // Headland stays cleanly in Step 1 above-water scene and hides completely once underwater
    const hillVis = THREE.MathUtils.smoothstep(aboveBlend, 0.02, 0.42);
    this.hillMat.uniforms.uHillVisibility.value = hillVis;
    this.hillMesh.visible = hillVis > 0.005;

    this.causticsUniforms.uCameraDepth.value = camSubDepth;
    this.causticsUniforms.uCausticStrength.value = THREE.MathUtils.lerp(0.46, 0.06, shallowToDeep);

    // Backdrop water column palette
    (this.skyMat.uniforms.uColTop.value as THREE.Color).copy(this.cTopShallow).lerp(this.cTopDeep, shallowToDeep);
    (this.skyMat.uniforms.uColMid.value as THREE.Color).copy(this.cMidShallow).lerp(this.cMidDeep, shallowToDeep);
    (this.skyMat.uniforms.uColAbyss.value as THREE.Color).copy(this.cBotShallow).lerp(this.cBotDeep, shallowToDeep);
    this.skyMat.uniforms.uAboveWaterBlend.value = aboveBlend;

    // Smoothly transition FogExp2 between clear coastal horizon haze (above surface) and turquoise -> cool blue -> deep sapphire
    if (depthNorm < 0.56) {
      const k = THREE.MathUtils.clamp(depthNorm / 0.56, 0.0, 1.0);
      this.workFog.copy(this.cShallowFog).lerp(this.cMidFog, k);
    } else {
      const k = THREE.MathUtils.clamp((depthNorm - 0.56) / 0.44, 0.0, 1.0);
      this.workFog.copy(this.cMidFog).lerp(this.cAbyssFog, k);
    }

    this.fog.color.copy(this.workFog).lerp(this.cAboveFog, aboveBlend);
    const underFogDensity = THREE.MathUtils.lerp(0.028, 0.056, shallowToDeep);
    this.fog.density = THREE.MathUtils.lerp(underFogDensity, 0.0085, aboveBlend);
    this.waterMat.uniforms.uFogDensity.value = this.fog.density;
    (this.scene.background as THREE.Color).copy(this.fog.color);

    // Volumetric sunlight rays: subtle near-surface water refraction at Step 1, strongest in sunlit shallow water, fading cleanly with depth
    const underVisibility = THREE.MathUtils.lerp(1.0, 0.28, aboveBlend);
    const shaftDepthFade = 1.0 - THREE.MathUtils.smoothstep(diverDepthMeters, 2.8, 13.8);
    this.shaftMat.uniforms.uOpacityScale.value = underVisibility * (0.18 + 0.82 * shaftDepthFade) * (reducedMotion ? 0.085 : 0.115);
    (this.shaftMat.uniforms.uShaftColor.value as THREE.Color).copy(this.cShaftShallow).lerp(this.cShaftDeep, shallowToDeep);
    this.shaftGroup.visible = this.shaftMat.uniforms.uOpacityScale.value > 0.003;
    this.shaftGroup.position.set(camera.position.x * 0.48, 0, camera.position.z * 0.38);

    // Synchronize IBL reflection intensity + 3-point sunny coastal & underwater lighting
    const underEnv = THREE.MathUtils.lerp(0.66, 0.36, shallowToDeep);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(underEnv, 0.94, aboveBlend);

    this.sunLight.position.copy(this.sunPosUnder).lerp(this.sunPosSurface, aboveBlend);
    this.fillLight.position.copy(this.fillPosUnder).lerp(this.fillPosSurface, aboveBlend);

    if (aboveBlend > 0.05) {
      this.sunLight.color.copy(this.cSunShallow).lerp(this.cSunSurface, aboveBlend);
      this.sunLight.intensity = THREE.MathUtils.lerp(1.85, 2.28, aboveBlend);
      this.hemiLight.color.copy(this.cHemiSkyShallow).lerp(this.cHemiSkySurface, aboveBlend);
      this.hemiLight.groundColor.copy(this.cHemiGroundShallow).lerp(this.cHemiGroundSurface, aboveBlend);
      this.hemiLight.intensity = THREE.MathUtils.lerp(0.86, 0.98, aboveBlend);
      this.fillLight.intensity = THREE.MathUtils.lerp(0.76, 1.02, aboveBlend);
    } else {
      this.sunLight.color.copy(this.cSunShallow).lerp(this.cSunDeep, shallowToDeep);
      this.sunLight.intensity = THREE.MathUtils.lerp(1.85, 1.14, shallowToDeep);
      this.hemiLight.color.copy(this.cHemiSkyShallow).lerp(this.cHemiSkyDeep, shallowToDeep);
      this.hemiLight.groundColor.copy(this.cHemiGroundShallow).lerp(this.cHemiGroundDeep, shallowToDeep);
      this.hemiLight.intensity = THREE.MathUtils.lerp(0.86, 0.62, shallowToDeep);
      this.fillLight.intensity = THREE.MathUtils.lerp(0.76, 0.54, shallowToDeep);
    }

    this.rimLight.color.copy(this.cRimShallow).lerp(this.cRimDeep, shallowToDeep);
    this.rimLight.intensity = THREE.MathUtils.lerp(1.12, 1.18, shallowToDeep);
  }

  public getFogColor(): THREE.Color {
    return this.fog.color;
  }

  public getFogDensity(): number {
    return this.fog.density;
  }

  public dispose() {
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
  }
}
