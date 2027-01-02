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
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyZenith;
  uniform vec3 uWaterShallow;
  uniform vec3 uWaterDeep;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uWaterY;

  varying vec3 vWorldPos;
  varying vec3 vWaveNormal;
  varying float vCrest;

  // High-frequency analytical capillary ripples with distance fade to stay alias-free
  vec3 evalCapillaryNormal(vec2 p, float camDist) {
    float detailFade = 1.0 - smoothstep(5.5, 36.0, camDist);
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

  void main() {
    vec3 toCam = cameraPosition - vWorldPos;
    float camDist = length(toCam);
    vec3 V = toCam / max(camDist, 0.0001);

    vec3 capN = evalCapillaryNormal(vWorldPos.xz, camDist);
    vec3 N = normalize(vWaveNormal + vec3(capN.x * 0.45, 0.0, capN.z * 0.45));

    bool aboveWater = cameraPosition.y > (uWaterY - 0.02);
    vec3 sunDir = normalize(uSunDir);

    vec3 outColor;
    float outAlpha;

    if (aboveWater) {
      // Looking from air down into coastal ocean water
      float NoV = clamp(dot(N, V), 0.001, 1.0);
      float fresnel = 0.02 + 0.98 * pow(1.0 - NoV, 5.0);

      vec3 R = reflect(-V, N);
      float skyT = clamp(R.y * 1.45, 0.0, 1.0);
      vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, pow(skyT, 0.72));

      // Seawater scatter + deeper trough variation
      float scatter = pow(clamp(dot(V, -sunDir) * 0.5 + 0.5, 0.0, 1.0), 2.2) * vCrest;
      vec3 bodyWater = mix(uWaterDeep, uWaterShallow, clamp(0.32 + scatter * 0.55 + NoV * 0.25, 0.0, 1.0));

      // Restrained natural sun sparkle on ripples
      vec3 H = normalize(sunDir + V);
      float ndh = max(dot(N, H), 0.0);
      float specBroad = pow(ndh, 90.0) * 0.22;
      float specCrisp = pow(ndh, 640.0) * 1.15;
      vec3 sunCol = vec3(1.0, 0.95, 0.86) * (specBroad + specCrisp);

      outColor = mix(bodyWater, skyRefl, clamp(fresnel * 0.92 + 0.04, 0.0, 1.0)) + sunCol;
      // Clear near the diver when looking down; increasingly opaque/reflective at grazing angles
      outAlpha = clamp(0.18 + fresnel * 0.82 + (specBroad + specCrisp) * 0.25, 0.18, 0.97);
    } else {
      // Looking upward from underwater toward surface (Snell's window + total internal reflection)
      vec3 Ndown = -N;
      float cosTheta = clamp(dot(Ndown, V), 0.0, 1.0);
      // Air/water critical angle cos(~48.6 deg) ~ 0.66
      float snellWindow = smoothstep(0.56, 0.84, cosTheta);

      vec3 refractedSky = mix(uWaterShallow * 1.35, vec3(0.74, 0.93, 0.97), pow(snellWindow, 1.15));
      float depthFade = exp(-max(0.0, uWaterY - cameraPosition.y) * 0.11);
      refractedSky *= mix(0.28, 1.0, depthFade);

      // Sun glitter dancing across the underside of ripples inside Snell's window
      vec3 H = normalize(vec3(sunDir.x, -sunDir.y, sunDir.z) + V);
      float glitter = pow(max(dot(Ndown, H), 0.0), 180.0) * 0.55 * snellWindow * depthFade;

      // Grazing angles outside Snell's window reflect the water column seamlessly
      vec3 tirColor = mix(uWaterDeep * 0.88, uWaterShallow * 0.72, vCrest * 0.5);
      outColor = mix(tirColor, refractedSky, snellWindow) + vec3(0.85, 0.97, 1.0) * glitter;
      outAlpha = mix(0.92, 0.62, snellWindow * depthFade);
    }

    // Distance exponential fog so far ocean boundary melts invisibly into horizon or water column
    float fogFactor = 1.0 - exp(-(uFogDensity * uFogDensity) * (camDist * camDist));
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
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyZenith;
  uniform vec3 uColTop;
  uniform vec3 uColMid;
  uniform vec3 uColAbyss;
  uniform vec3 uSunDir;
  uniform float uAboveWaterBlend;

  varying vec3 vWorldDir;

  void main() {
    vec3 dir = normalize(vWorldDir);
    float sunGlow = pow(max(dot(dir, normalize(uSunDir)), 0.0), 22.0);

    // Coastal above-water sky
    float skyT = clamp(dir.y, 0.0, 1.0);
    vec3 skyCol = mix(uSkyHorizon, uSkyZenith, pow(skyT, 0.62));
    skyCol += vec3(0.16, 0.14, 0.10) * sunGlow * smoothstep(-0.05, 0.4, dir.y);

    // Underwater water-column depth gradient (bright sunlit top -> teal mid -> dark navy below)
    vec3 underCol = dir.y >= 0.0
      ? mix(uColMid, uColTop, pow(clamp(dir.y, 0.0, 1.0), 0.72))
      : mix(uColMid, uColAbyss, pow(clamp(-dir.y, 0.0, 1.0), 0.68));
    underCol += uColTop * 0.22 * pow(max(dot(dir, normalize(uSunDir)), 0.0), 8.0) * smoothstep(-0.1, 0.6, dir.y);

    vec3 finalCol = mix(underCol, skyCol, uAboveWaterBlend * smoothstep(-0.06, 0.05, dir.y));
    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

const SHAFTS_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying float vWorldY;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldY = wp.y;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SHAFTS_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaterY;
  uniform float uOpacityScale;
  uniform vec3 uShaftColor;

  varying vec2 vUv;
  varying float vWorldY;

  void main() {
    if (vWorldY > uWaterY - 0.02) discard;

    // Soft lateral fade + top/bottom vertical fade + gently drifting vertical light bands
    float edgeX = sin(vUv.x * 3.14159265);
    float edgeY = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.76, 1.0, vUv.y));

    float band1 = 0.5 + 0.5 * sin(vUv.x * 16.0 + uTime * 0.42 + vUv.y * 2.2);
    float band2 = 0.5 + 0.5 * sin(vUv.x * 27.0 - uTime * 0.58 - vUv.y * 1.5);
    float rays = pow(band1 * 0.58 + band2 * 0.42, 2.2);

    float depthFade = exp(-max(0.0, uWaterY - vWorldY) * 0.14);
    float alpha = edgeX * edgeX * edgeY * rays * depthFade * uOpacityScale;

    gl_FragColor = vec4(uShaftColor, clamp(alpha, 0.0, 0.09));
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

  private readonly shaftGeo: THREE.PlaneGeometry;
  private readonly shaftMat: THREE.ShaderMaterial;
  private readonly shaftGroup: THREE.Group;

  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly fillLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly fog: THREE.FogExp2;

  public readonly causticsUniforms: OceanCausticsUniforms = {
    uTime: { value: 0 },
    uWaterY: { value: WATER_SURFACE_Y },
    uSunDir: { value: new THREE.Vector3(0.28, 0.88, -0.38).normalize() },
    uCausticStrength: { value: 0.0 },
    uCameraDepth: { value: 0.0 },
  };

  // Scratch colors calibrated for coastal daylight -> turquoise shallow -> cool pelagic -> deep sapphire-indigo
  private readonly cSkyHoriz = new THREE.Color(0xc2dce4);
  private readonly cSkyZenith = new THREE.Color(0x5c96b2);
  private readonly cShallowWater = new THREE.Color(0x188c96);
  private readonly cDeepWater = new THREE.Color(0x093c54);

  private readonly cAboveFog = new THREE.Color(0xb8d4dd);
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

  private readonly cSunSurface = new THREE.Color(0xfff5e4);
  private readonly cSunShallow = new THREE.Color(0xa6e6eb);
  private readonly cSunDeep = new THREE.Color(0x4b93bf);

  private readonly cHemiSkySurface = new THREE.Color(0xe0f2f8);
  private readonly cHemiGroundSurface = new THREE.Color(0x165a69);
  private readonly cHemiSkyShallow = new THREE.Color(0x6ecad6);
  private readonly cHemiGroundShallow = new THREE.Color(0x092c3e);
  private readonly cHemiSkyDeep = new THREE.Color(0x2b6b91);
  private readonly cHemiGroundDeep = new THREE.Color(0x041522);

  private readonly cRimShallow = new THREE.Color(0x8ed8ea);
  private readonly cRimDeep = new THREE.Color(0x5aa6d0);

  private elapsedTime = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // 1. Coastal atmospheric fog (updated continuously with depth & waterline crossing)
    this.fog = new THREE.FogExp2(0xb8d4dd, 0.013);
    this.scene.fog = this.fog;
    this.scene.background = this.cShallowFog.clone();

    // 2. Sky + Water-Column Backdrop Dome (tracks camera position)
    this.skyGeo = new THREE.SphereGeometry(72, 32, 20);
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: BACKDROP_VERTEX_SHADER,
      fragmentShader: BACKDROP_FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uSkyHorizon: { value: this.cSkyHoriz },
        uSkyZenith: { value: this.cSkyZenith },
        uColTop: { value: this.cTopShallow.clone() },
        uColMid: { value: this.cMidShallow.clone() },
        uColAbyss: { value: this.cBotShallow.clone() },
        uSunDir: { value: this.causticsUniforms.uSunDir.value },
        uAboveWaterBlend: { value: 1.0 },
      },
    });
    this.skyMesh = new THREE.Mesh(this.skyGeo, this.skyMat);
    this.skyMesh.frustumCulled = false;
    this.skyMesh.renderOrder = -10;
    this.scene.add(this.skyMesh);

    // 3. Persistent Coastal Ocean Water Surface at y = WATER_SURFACE_Y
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
        uSkyHorizon: { value: this.cSkyHoriz },
        uSkyZenith: { value: this.cSkyZenith },
        uWaterShallow: { value: this.cShallowWater },
        uWaterDeep: { value: this.cDeepWater },
        uFogColor: { value: this.workFog },
        uFogDensity: { value: 0.014 },
        uWaterY: { value: WATER_SURFACE_Y },
      },
    });
    this.waterMesh = new THREE.Mesh(this.waterGeo, this.waterMat);
    this.waterMesh.frustumCulled = false;
    this.waterMesh.renderOrder = 2;
    this.scene.add(this.waterMesh);

    // 4. Subtle Shallow-Water Sunlight Refraction Curtains (restrained opacity, fades naturally with depth)
    this.shaftGeo = new THREE.PlaneGeometry(8.5, 11.0, 1, 1);
    this.shaftMat = new THREE.ShaderMaterial({
      vertexShader: SHAFTS_VERTEX_SHADER,
      fragmentShader: SHAFTS_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uWaterY: { value: WATER_SURFACE_Y },
        uOpacityScale: { value: 0.0 },
        uShaftColor: { value: new THREE.Color(0xa6e6eb) },
      },
    });

    this.shaftGroup = new THREE.Group();
    const shaftSpecs = [
      { pos: [-1.4, WATER_SURFACE_Y - 5.4, -2.2], rotY: 0.35, rotZ: -0.14 },
      { pos: [-2.6, WATER_SURFACE_Y - 5.5, 1.2], rotY: -0.45, rotZ: -0.12 },
      { pos: [0.4, WATER_SURFACE_Y - 5.4, -3.4], rotY: 0.85, rotZ: -0.16 },
    ] as const;

    for (const s of shaftSpecs) {
      const m = new THREE.Mesh(this.shaftGeo, this.shaftMat);
      m.position.set(s.pos[0], s.pos[1], s.pos[2]);
      m.rotation.set(0, s.rotY, s.rotZ);
      m.renderOrder = 1;
      this.shaftGroup.add(m);
    }
    this.scene.add(this.shaftGroup);

    // 5. Physically Grounded Natural Ocean Lighting
    this.hemiLight = new THREE.HemisphereLight(0xdcf0f7, 0x155261, 0.82);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5e4, 2.25);
    this.sunLight.position.set(3.4, 8.2, -4.1);
    this.scene.add(this.sunLight);

    this.fillLight = new THREE.DirectionalLight(0x4eaec2, 0.72);
    this.fillLight.position.set(-3.2, 1.2, 2.6);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight(0x88d4e6, 1.15);
    this.rimLight.position.set(-2.4, 2.6, -3.5);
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
      `${prevCacheKey ? prevCacheKey() : ""}_ocean_caustics_v1_${suffix}`;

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
             return pow(ridge, 3.2) * 0.65 + pow(ridge, 6.0) * 0.35;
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

             vec3 causticLight = vec3(0.42, 0.88, 0.92) * (causticVal * upFacing * depthDecay * uOceanCausticStrength);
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

    this.causticsUniforms.uCameraDepth.value = camSubDepth;
    this.causticsUniforms.uCausticStrength.value = THREE.MathUtils.lerp(0.34, 0.06, shallowToDeep);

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
    this.fog.density = THREE.MathUtils.lerp(underFogDensity, 0.012, aboveBlend);
    this.waterMat.uniforms.uFogDensity.value = this.fog.density;
    (this.scene.background as THREE.Color).copy(this.fog.color);

    // Underwater sunlight curtains visible only after entering water, softening cleanly in deeper ocean
    const underVisibility = 1.0 - aboveBlend;
    const shaftDepthFade = 1.0 - THREE.MathUtils.smoothstep(diverDepthMeters, 3.2, 13.8);
    this.shaftMat.uniforms.uOpacityScale.value = underVisibility * (0.30 + 0.70 * shaftDepthFade) * (reducedMotion ? 0.0 : 0.72);
    this.shaftGroup.visible = this.shaftMat.uniforms.uOpacityScale.value > 0.005;
    this.shaftGroup.position.set(camera.position.x * 0.52, 0, camera.position.z * 0.42);

    // Synchronize IBL reflection intensity + 3-point coastal sunlight so diver, buoy, rope & sea life stay crisp at every depth
    const underEnv = THREE.MathUtils.lerp(0.62, 0.36, shallowToDeep);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(underEnv, 0.86, aboveBlend);

    const isSurface = aboveBlend > 0.5;
    if (isSurface) {
      this.sunLight.color.copy(this.cSunShallow).lerp(this.cSunSurface, aboveBlend);
      this.sunLight.intensity = THREE.MathUtils.lerp(1.78, 2.22, aboveBlend);
      this.hemiLight.color.copy(this.cHemiSkyShallow).lerp(this.cHemiSkySurface, aboveBlend);
      this.hemiLight.groundColor.copy(this.cHemiGroundShallow).lerp(this.cHemiGroundSurface, aboveBlend);
      this.hemiLight.intensity = THREE.MathUtils.lerp(0.84, 0.90, aboveBlend);
    } else {
      this.sunLight.color.copy(this.cSunShallow).lerp(this.cSunDeep, shallowToDeep);
      this.sunLight.intensity = THREE.MathUtils.lerp(1.78, 1.14, shallowToDeep);
      this.hemiLight.color.copy(this.cHemiSkyShallow).lerp(this.cHemiSkyDeep, shallowToDeep);
      this.hemiLight.groundColor.copy(this.cHemiGroundShallow).lerp(this.cHemiGroundDeep, shallowToDeep);
      this.hemiLight.intensity = THREE.MathUtils.lerp(0.84, 0.62, shallowToDeep);
    }

    this.fillLight.intensity = THREE.MathUtils.lerp(0.76, 0.54, shallowToDeep);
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
    this.scene.remove(this.shaftGroup);
    this.scene.remove(this.hemiLight);
    this.scene.remove(this.sunLight);
    this.scene.remove(this.fillLight);
    this.scene.remove(this.rimLight);

    this.waterGeo.dispose();
    this.waterMat.dispose();
    this.skyGeo.dispose();
    this.skyMat.dispose();
    this.shaftGeo.dispose();
    this.shaftMat.dispose();
  }
}
