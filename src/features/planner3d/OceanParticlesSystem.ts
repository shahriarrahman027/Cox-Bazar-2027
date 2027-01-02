import * as THREE from "three";
import { WATER_SURFACE_Y, type OceanEnvironment } from "./OceanEnvironment";
import type { DiverClipName } from "./FreediverSceneController";

const SUSPENDED_COUNT = 170;
const BOX_W = 18.0;
const BOX_H = 11.0;
const BOX_D = 18.0;

const MAX_BUBBLES = 140;

const PARTICLES_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaterY;
  uniform float uDpr;
  uniform vec3 uCamPos;
  uniform vec3 uBoxSize;

  attribute float aSize;
  attribute float aPhase;
  attribute float aTone;

  varying float vWaterClip;
  varying float vSubDepth;
  varying float vTone;
  varying float vViewDist;
  varying float vShimmer;

  void main() {
    // Slow multi-directional current drift + organic micro-oscillation
    vec3 drift = vec3(
      uTime * 0.055 + sin(uTime * 0.32 + aPhase) * 0.14,
      uTime * -0.012 + cos(uTime * 0.25 + aPhase * 1.3) * 0.10,
      uTime * 0.032 + cos(uTime * 0.29 + aPhase * 0.7) * 0.14
    );

    vec3 halfBox = uBoxSize * 0.5;
    vec3 localWrapped = mod(position + drift - uCamPos + halfBox, uBoxSize) - halfBox;
    vec3 wp = uCamPos + localWrapped;

    // Fade gently at volume edges so wrapping is invisible
    vec3 edgeDist = halfBox - abs(localWrapped);
    float edgeFade = smoothstep(0.0, 1.8, min(edgeDist.x, min(edgeDist.y, edgeDist.z)));

    // Strictly sub-surface: zero particles in air above waves
    vWaterClip = smoothstep(uWaterY - 0.03, uWaterY - 0.28, wp.y) * edgeFade;
    vSubDepth = max(0.0, uWaterY - wp.y);
    vTone = aTone;
    vShimmer = 0.75 + 0.25 * sin(uTime * 0.9 + aPhase * 2.1);

    vec4 mvPos = viewMatrix * vec4(wp, 1.0);
    vViewDist = -mvPos.z;

    float depthFade = 1.0 - smoothstep(1.2, 10.5, vViewDist);
    vWaterClip *= depthFade;

    float ptSize = aSize * uDpr * (6.2 / max(1.4, vViewDist));
    gl_PointSize = clamp(ptSize, 1.0, 11.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PARTICLES_FRAGMENT_SHADER = /* glsl */ `
  uniform float uCausticStrength;
  uniform vec3 uFogColor;
  uniform float uFogDensity;

  varying float vWaterClip;
  varying float vSubDepth;
  varying float vTone;
  varying float vViewDist;
  varying float vShimmer;

  void main() {
    if (vWaterClip <= 0.004) discard;

    vec2 centered = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(centered, centered);
    if (r2 > 1.0) discard;

    // Soft organic speck profile (no hard squares or glowing stars)
    float disc = exp(-r2 * 4.2) * (1.0 - smoothstep(0.55, 1.0, sqrt(r2)));

    float depthT = clamp(vSubDepth / 15.0, 0.0, 1.0);
    vec3 shallowColor = mix(vec3(0.68, 0.89, 0.91), vec3(0.84, 0.91, 0.86), vTone);
    vec3 deepColor = mix(vec3(0.24, 0.49, 0.62), vec3(0.32, 0.56, 0.66), vTone);
    vec3 col = mix(shallowColor, deepColor, smoothstep(0.08, 0.95, depthT));

    // Faint shallow sunlight illumination boost calibrated with natural underwater absorption
    float sunBoost = (0.34 + 0.66 * exp(-vSubDepth * 0.09)) * (0.85 + uCausticStrength * 0.50);
    col *= sunBoost * vShimmer;

    float fogFactor = exp(-pow(vViewDist * uFogDensity, 2.0));
    col = mix(uFogColor, col, clamp(fogFactor, 0.0, 1.0));

    float baseAlpha = mix(0.32, 0.17, depthT);
    float alpha = disc * vWaterClip * baseAlpha * clamp(fogFactor, 0.0, 1.0);
    if (alpha < 0.003) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

const BUBBLE_VERTEX_SHADER = /* glsl */ `
  uniform float uWaterY;

  attribute float aBubbleAlpha;

  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vWorldY;
  varying float vBubbleAlpha;
  varying float vWaterClip;

  void main() {
    vBubbleAlpha = aBubbleAlpha;

    vec4 localPos = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      localPos = instanceMatrix * localPos;
    #endif
    vec4 wp = modelMatrix * localPos;
    vWorldY = wp.y;
    vWaterClip = smoothstep(uWaterY + 0.005, uWaterY - 0.055, wp.y);

    vec3 instNormal = normal;
    #ifdef USE_INSTANCING
      instNormal = mat3(instanceMatrix) * instNormal;
    #endif
    vNormalView = normalize(normalMatrix * instNormal);

    vec4 mvPos = viewMatrix * wp;
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BUBBLE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uWaterY;

  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vWorldY;
  varying float vBubbleAlpha;
  varying float vWaterClip;

  void main() {
    float vis = vBubbleAlpha * vWaterClip;
    if (vis <= 0.004) discard;

    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float viewDist = length(vViewPos);

    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.2);

    // Subtle sunlight specular highlight + clear seawater rim refraction
    vec3 sunV = normalize((viewMatrix * vec4(normalize(uSunDir), 0.0)).xyz);
    vec3 H = normalize(sunV + V);
    float spec = pow(max(dot(N, H), 0.0), 48.0);

    float subDepth = max(0.0, uWaterY - vWorldY);
    float lightDecay = mix(1.0, 0.42, clamp(subDepth / 15.5, 0.0, 1.0));

    vec3 coreCol = vec3(0.46, 0.78, 0.86) * lightDecay;
    vec3 rimCol = vec3(0.84, 0.96, 1.0) * lightDecay;
    vec3 col = mix(coreCol, rimCol, clamp(fresnel * 0.95, 0.0, 1.0)) + vec3(0.95, 0.99, 1.0) * spec * lightDecay * 0.90;

    float fogFactor = exp(-pow(viewDist * uFogDensity, 2.0));
    col = mix(uFogColor, col, clamp(fogFactor, 0.0, 1.0));

    // Real air bubbles are crisp along the grazing edge and transparent through the center
    float alpha = (0.12 + fresnel * 0.62 + spec * 0.65) * vis * clamp(fogFactor, 0.0, 1.0);
    if (alpha < 0.004) discard;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
  }
`;

interface BubbleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  age: number;
  maxAge: number;
  wobbleFreq: number;
  wobblePhase: number;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Suspended coastal water particles + physically responsive diver air bubbles.
 * Runs in two GPU draw calls (Points + InstancedMesh) with zero per-frame allocations.
 */
export class OceanParticlesSystem {
  private readonly scene: THREE.Scene;
  private readonly oceanEnv: OceanEnvironment;

  // 1. Suspended underwater particulates
  private readonly particleGeo: THREE.BufferGeometry;
  private readonly particleMat: THREE.ShaderMaterial;
  private readonly particlePoints: THREE.Points;

  // 2. Buoyant freediver air bubbles
  private readonly bubbleGeo: THREE.SphereGeometry;
  private readonly bubbleMat: THREE.ShaderMaterial;
  private readonly bubbleMesh: THREE.InstancedMesh;
  private readonly bubbleAlphaArray = new Float32Array(MAX_BUBBLES);
  private readonly bubbleAlphaAttr: THREE.InstancedBufferAttribute;
  private readonly bubbles: BubbleSlot[] = [];

  // Tracked freediver skeleton emitters
  private finLeft: THREE.Object3D | null = null;
  private finRight: THREE.Object3D | null = null;
  private chestBone: THREE.Object3D | null = null;
  private headBone: THREE.Object3D | null = null;

  private readonly prevFinL = new THREE.Vector3();
  private readonly prevFinR = new THREE.Vector3();
  private readonly currFinL = new THREE.Vector3();
  private readonly currFinR = new THREE.Vector3();
  private readonly currChest = new THREE.Vector3();
  private readonly currHead = new THREE.Vector3();
  private hasPrevFinPos = false;

  private readonly dummyMatrix = new THREE.Matrix4();
  private readonly dummyPos = new THREE.Vector3();
  private readonly dummyQuat = new THREE.Quaternion();
  private readonly dummyScale = new THREE.Vector3();

  private elapsedTime = 0;
  private finEmitAccum = 0;
  private entryEmitAccum = 0;
  private nextSlotIdx = 0;
  private randCounter = 1;
  private staticSnapshotBuiltForKey = "";

  constructor(scene: THREE.Scene, oceanEnv: OceanEnvironment, dpr: number) {
    this.scene = scene;
    this.oceanEnv = oceanEnv;

    // --- 1. Suspended Particles ---
    const positions = new Float32Array(SUSPENDED_COUNT * 3);
    const sizes = new Float32Array(SUSPENDED_COUNT);
    const phases = new Float32Array(SUSPENDED_COUNT);
    const tones = new Float32Array(SUSPENDED_COUNT);

    for (let i = 0; i < SUSPENDED_COUNT; i++) {
      positions[i * 3 + 0] = (seededRand(i * 4 + 1) - 0.5) * BOX_W;
      positions[i * 3 + 1] = (seededRand(i * 4 + 2) - 0.5) * BOX_H;
      positions[i * 3 + 2] = (seededRand(i * 4 + 3) - 0.5) * BOX_D;
      sizes[i] = 2.0 + seededRand(i * 4 + 4) * 3.4;
      phases[i] = seededRand(i * 5 + 7) * Math.PI * 2;
      tones[i] = seededRand(i * 5 + 9);
    }

    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.particleGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    this.particleGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    this.particleGeo.setAttribute("aTone", new THREE.BufferAttribute(tones, 1));

    this.particleMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLES_VERTEX_SHADER,
      fragmentShader: PARTICLES_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uWaterY: { value: WATER_SURFACE_Y },
        uDpr: { value: dpr },
        uCamPos: { value: new THREE.Vector3() },
        uBoxSize: { value: new THREE.Vector3(BOX_W, BOX_H, BOX_D) },
        uCausticStrength: oceanEnv.causticsUniforms.uCausticStrength,
        uFogColor: { value: oceanEnv.getFogColor() },
        uFogDensity: { value: oceanEnv.getFogDensity() },
      },
    });

    this.particlePoints = new THREE.Points(this.particleGeo, this.particleMat);
    this.particlePoints.frustumCulled = false;
    this.particlePoints.renderOrder = 4;
    this.scene.add(this.particlePoints);

    // --- 2. Diver Bubbles Pool ---
    for (let i = 0; i < MAX_BUBBLES; i++) {
      this.bubbles.push({
        active: false,
        x: 0,
        y: -99,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        radius: 0.01,
        age: 0,
        maxAge: 2,
        wobbleFreq: 4,
        wobblePhase: 0,
      });
    }

    this.bubbleGeo = new THREE.SphereGeometry(1, 10, 8);
    this.bubbleAlphaAttr = new THREE.InstancedBufferAttribute(this.bubbleAlphaArray, 1);
    this.bubbleAlphaAttr.setUsage(THREE.DynamicDrawUsage);
    this.bubbleGeo.setAttribute("aBubbleAlpha", this.bubbleAlphaAttr);

    this.bubbleMat = new THREE.ShaderMaterial({
      vertexShader: BUBBLE_VERTEX_SHADER,
      fragmentShader: BUBBLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      fog: false,
      uniforms: {
        uWaterY: { value: WATER_SURFACE_Y },
        uSunDir: oceanEnv.causticsUniforms.uSunDir,
        uFogColor: { value: oceanEnv.getFogColor() },
        uFogDensity: { value: oceanEnv.getFogDensity() },
      },
    });

    this.bubbleMesh = new THREE.InstancedMesh(this.bubbleGeo, this.bubbleMat, MAX_BUBBLES);
    this.bubbleMesh.frustumCulled = false;
    this.bubbleMesh.renderOrder = 5;
    this.bubbleMesh.count = 0;
    this.scene.add(this.bubbleMesh);
  }

  public setDiverBones(
    finLeft: THREE.Object3D | null,
    finRight: THREE.Object3D | null,
    chestBone: THREE.Object3D | null,
    headBone: THREE.Object3D | null
  ) {
    this.finLeft = finLeft;
    this.finRight = finRight;
    this.chestBone = chestBone;
    this.headBone = headBone;
    this.hasPrevFinPos = false;
  }

  public setPixelRatio(dpr: number) {
    this.particleMat.uniforms.uDpr.value = dpr;
  }

  private nextRand(): number {
    this.randCounter += 1;
    return seededRand(this.randCounter * 0.731);
  }

  private spawnBubble(
    x: number,
    y: number,
    z: number,
    radius: number,
    vxJitter: number,
    vzJitter: number,
    maxAge: number
  ) {
    if (y >= WATER_SURFACE_Y - 0.03) return;
    const slot = this.bubbles[this.nextSlotIdx];
    this.nextSlotIdx = (this.nextSlotIdx + 1) % MAX_BUBBLES;

    slot.active = true;
    slot.x = x + (this.nextRand() - 0.5) * 0.06;
    slot.y = y + (this.nextRand() - 0.5) * 0.04;
    slot.z = z + (this.nextRand() - 0.5) * 0.06;
    slot.vx = vxJitter;
    slot.vy = 0.24 + radius * 11.5 + this.nextRand() * 0.08;
    slot.vz = vzJitter;
    slot.radius = radius;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.wobbleFreq = 3.2 + this.nextRand() * 2.8;
    slot.wobblePhase = this.nextRand() * Math.PI * 2;
  }

  private buildReducedMotionBubbles(clipName: DiverClipName | null, stepIndex: number) {
    const key = `${stepIndex}_${clipName ?? "none"}`;
    if (this.staticSnapshotBuiltForKey === key) return;
    this.staticSnapshotBuiltForKey = key;

    for (let i = 0; i < MAX_BUBBLES; i++) {
      this.bubbles[i].active = false;
    }

    if (!this.finLeft || !this.finRight) return;
    this.finLeft.getWorldPosition(this.currFinL);
    this.finRight.getWorldPosition(this.currFinR);
    this.chestBone?.getWorldPosition(this.currChest);

    const isSurface = stepIndex === 0;
    const count = isSurface
      ? 3
      : clipName === "UnderwaterSwim" ||
          clipName === "DuckDive" ||
          clipName === "UnderwaterAscent" ||
          clipName === "AscentTurn"
        ? 14
        : clipName === "RopeHoldEntry" || clipName === "SurfaceReturn"
          ? 9
          : 5;

    for (let i = 0; i < count; i++) {
      const origin = i % 3 === 2 && this.chestBone ? this.currChest : i % 2 === 0 ? this.currFinL : this.currFinR;
      const yLift = 0.08 + seededRand(i * 7 + 1) * (isSurface ? 0.05 : 0.75);
      const bx = origin.x + (seededRand(i * 7 + 2) - 0.5) * 0.22;
      const by = Math.min(WATER_SURFACE_Y - 0.05, origin.y + yLift);
      const bz = origin.z + (seededRand(i * 7 + 3) - 0.5) * 0.22;
      if (by >= WATER_SURFACE_Y - 0.04) continue;

      const slot = this.bubbles[i];
      slot.active = true;
      slot.x = bx;
      slot.y = by;
      slot.z = bz;
      slot.radius = 0.005 + seededRand(i * 7 + 4) * 0.011;
      slot.age = 0.35;
      slot.maxAge = 2.0;
    }
  }

  public update(
    dt: number,
    camera: THREE.PerspectiveCamera,
    stepIndex: number,
    activeClip: DiverClipName | null,
    reducedMotion: boolean
  ) {
    if (!reducedMotion) {
      this.elapsedTime += dt;
      this.staticSnapshotBuiltForKey = "";
    }

    // Update suspended particulates uniforms
    this.particleMat.uniforms.uTime.value = this.elapsedTime;
    (this.particleMat.uniforms.uCamPos.value as THREE.Vector3).copy(camera.position);
    this.particleMat.uniforms.uFogDensity.value = this.oceanEnv.getFogDensity();
    this.bubbleMat.uniforms.uFogDensity.value = this.oceanEnv.getFogDensity();

    if (reducedMotion) {
      this.buildReducedMotionBubbles(activeClip, stepIndex);
    } else if (dt > 0 && this.finLeft && this.finRight) {
      this.finLeft.getWorldPosition(this.currFinL);
      this.finRight.getWorldPosition(this.currFinR);
      if (this.chestBone) this.chestBone.getWorldPosition(this.currChest);
      if (this.headBone) this.headBone.getWorldPosition(this.currHead);

      if (!this.hasPrevFinPos) {
        this.prevFinL.copy(this.currFinL);
        this.prevFinR.copy(this.currFinR);
        this.hasPrevFinPos = true;
      } else {
        const speedL = this.currFinL.distanceTo(this.prevFinL) / Math.max(0.005, dt);
        const speedR = this.currFinR.distanceTo(this.prevFinR) / Math.max(0.005, dt);
        this.prevFinL.copy(this.currFinL);
        this.prevFinR.copy(this.currFinR);

        // Determine restrained emission rate per diving phase
        const avgKick = Math.min(3.5, (speedL + speedR) * 0.5);
        let finRate = 0.0;
        let entryRate = 0.0;

        if (activeClip === "SurfaceFloat") {
          // Very quiet on the water surface
          finRate = avgKick > 0.25 ? 0.85 : 0.2;
        } else if (activeClip === "DuckDive") {
          // Natural water-entry air entrainment as body plunges below waterline
          const isEntering = this.currChest.y < WATER_SURFACE_Y - 0.02 && this.currChest.y > WATER_SURFACE_Y - 3.6;
          finRate = 5.5 + avgKick * 2.2;
          entryRate = isEntering ? 12.0 : 2.5;
        } else if (activeClip === "UnderwaterSwim" || activeClip === "UnderwaterAscent") {
          // Rhythmic fin-kick turbulence bursts proportional to stroke speed
          finRate = 2.8 + avgKick * 3.4;
          entryRate = 0.9;
        } else if (activeClip === "AscentTurn" || activeClip === "SurfaceReturn") {
          // Smooth U-turn / surfacing bubble trail from fin sweep & upper chest
          finRate = 3.2 + avgKick * 2.2;
          entryRate = 1.4;
        } else if (activeClip === "DeepDescent") {
          // Calm streamlined descent
          finRate = 1.6 + avgKick * 1.1;
          entryRate = 0.7;
        } else if (activeClip === "RopeHoldEntry") {
          // Subtle fin-balance & turn bubbles while grabbing and settling on rope
          finRate = 2.4 + avgKick * 1.6;
          entryRate = 1.2;
        } else if (activeClip === "RopeHoldIdle") {
          // Quiet minimal suspended bubbles while holding rope
          finRate = 0.75 + avgKick * 0.7;
          entryRate = 0.35;
        }

        this.finEmitAccum += finRate * dt;
        while (this.finEmitAccum >= 1.0) {
          this.finEmitAccum -= 1.0;
          const useLeft = speedL >= speedR ? this.nextRand() < 0.7 : this.nextRand() < 0.3;
          const finPos = useLeft ? this.currFinL : this.currFinR;
          const radius = 0.0045 + Math.pow(this.nextRand(), 1.7) * 0.014;
          this.spawnBubble(
            finPos.x,
            finPos.y,
            finPos.z,
            radius,
            (this.nextRand() - 0.5) * 0.09,
            (this.nextRand() - 0.5) * 0.09,
            1.6 + this.nextRand() * 2.0
          );
        }

        this.entryEmitAccum += entryRate * dt;
        while (this.entryEmitAccum >= 1.0) {
          this.entryEmitAccum -= 1.0;
          const anchor = this.nextRand() < 0.65 || !this.headBone ? this.currChest : this.currHead;
          const radius = 0.005 + Math.pow(this.nextRand(), 1.5) * 0.016;
          this.spawnBubble(
            anchor.x + (this.nextRand() - 0.5) * 0.16,
            anchor.y,
            anchor.z + (this.nextRand() - 0.5) * 0.16,
            radius,
            (this.nextRand() - 0.5) * 0.12,
            (this.nextRand() - 0.5) * 0.12,
            1.4 + this.nextRand() * 1.8
          );
        }
      }

      // Advance active bubbles with upward buoyancy & damped lateral drift
      const damp = Math.exp(-2.4 * dt);
      for (let i = 0; i < MAX_BUBBLES; i++) {
        const b = this.bubbles[i];
        if (!b.active) continue;

        b.age += dt;
        if (b.age >= b.maxAge || b.y >= WATER_SURFACE_Y - 0.01) {
          b.active = false;
          continue;
        }

        b.vx *= damp;
        b.vz *= damp;
        const wob = Math.sin(b.age * b.wobbleFreq + b.wobblePhase) * 0.045;
        b.x += (b.vx + wob) * dt;
        b.y += b.vy * dt;
        b.z += (b.vz + Math.cos(b.age * b.wobbleFreq * 0.85 + b.wobblePhase) * 0.035) * dt;
      }
    }

    // Pack active bubbles compactly into InstancedMesh (1 draw call)
    let visibleCount = 0;
    for (let i = 0; i < MAX_BUBBLES; i++) {
      const b = this.bubbles[i];
      if (!b.active) continue;

      const tNorm = b.age / Math.max(0.01, b.maxAge);
      const fadeIn = Math.min(1.0, b.age / 0.12);
      const fadeOut = 1.0 - THREE.MathUtils.smoothstep(tNorm, 0.72, 1.0);
      const alpha = fadeIn * fadeOut;
      if (alpha <= 0.005) continue;

      // Subtle oblate spheroid flattening (real rising underwater bubbles flatten slightly vertically)
      this.dummyPos.set(b.x, b.y, b.z);
      this.dummyScale.set(b.radius * 1.08, b.radius * 0.88, b.radius * 1.08);
      this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
      this.bubbleMesh.setMatrixAt(visibleCount, this.dummyMatrix);
      this.bubbleAlphaArray[visibleCount] = alpha;
      visibleCount += 1;
    }

    this.bubbleMesh.count = visibleCount;
    if (visibleCount > 0) {
      this.bubbleMesh.instanceMatrix.needsUpdate = true;
      this.bubbleAlphaAttr.needsUpdate = true;
    }
  }

  public dispose() {
    this.scene.remove(this.particlePoints);
    this.scene.remove(this.bubbleMesh);
    this.particleGeo.dispose();
    this.particleMat.dispose();
    this.bubbleGeo.dispose();
    this.bubbleMat.dispose();
  }
}
