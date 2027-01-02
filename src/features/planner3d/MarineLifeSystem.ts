import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { OceanEnvironment } from "./OceanEnvironment";

const COASTAL_FISH_COUNT = 8;
const SARDINE_COUNT = 30;
const MACKEREL_COUNT = 10;
const JELLY_COUNT = 6;
const DOLPHIN_COUNT = 2;
const BARRACUDA_COUNT = 2;
const STINGRAY_COUNT = 2;
const LIZARDFISH_COUNT = 3;
const CRAB_COUNT = 5;
const SHRIMP_COUNT = 5;
const ROCK_COUNT = 14;

export const SEABED_BASE_Y = -18.55;

export type NearbySpeciesKey =
  | "sardines"
  | "seaTurtle"
  | "coastalFish"
  | "mackerel"
  | "jellyfish"
  | "dolphins"
  | "mantaRay"
  | "barracuda"
  | "stingray"
  | "seabedLife";

interface FishOrbit {
  cx: number;
  cy: number;
  cz: number;
  rx: number;
  rz: number;
  speed: number;
  phase: number;
  bobAmp: number;
  scale: number;
}

interface SchoolMember {
  schoolIdx: number;
  offX: number;
  offY: number;
  offZ: number;
  scale: number;
  phaseJitter: number;
}

const COASTAL_ORBITS: readonly FishOrbit[] = [
  { cx: -3.2, cy: -2.85, cz: 0.7, rx: 1.05, rz: 0.85, speed: 0.40, phase: 0.2, bobAmp: 0.22, scale: 1.02 },
  { cx: -3.4, cy: -3.45, cz: 0.9, rx: 1.15, rz: 0.78, speed: 0.37, phase: 0.75, bobAmp: 0.24, scale: 0.90 },
  { cx: -3.0, cy: -4.10, cz: 0.45, rx: 0.95, rz: 0.95, speed: 0.43, phase: 1.35, bobAmp: 0.26, scale: 0.86 },
  { cx: -3.7, cy: -4.85, cz: 1.05, rx: 1.25, rz: 0.90, speed: 0.34, phase: 2.1, bobAmp: 0.28, scale: 1.08 },
  { cx: -3.5, cy: -5.45, cz: 0.60, rx: 1.00, rz: 1.05, speed: 0.38, phase: 2.85, bobAmp: 0.26, scale: 0.94 },
  { cx: -2.8, cy: -3.15, cz: 1.20, rx: 0.88, rz: 0.82, speed: 0.42, phase: 3.6, bobAmp: 0.20, scale: 0.82 },
  { cx: -3.9, cy: -6.10, cz: 0.80, rx: 1.20, rz: 1.00, speed: 0.33, phase: 4.35, bobAmp: 0.30, scale: 0.98 },
  { cx: -3.3, cy: -6.65, cz: 0.35, rx: 1.08, rz: 0.88, speed: 0.36, phase: 5.15, bobAmp: 0.25, scale: 0.88 },
];

// Deterministic Bay of Bengal coastal seabed sand contour
function sampleSeabedHeight(x: number, z: number): number {
  const slope = THREE.MathUtils.clamp((x + 2.0) * 0.032, -0.45, 0.25);
  const rippleA = Math.sin(x * 0.72 + z * 0.34) * 0.085;
  const rippleB = Math.cos(z * 1.15 - x * 0.28) * 0.055;
  return SEABED_BASE_Y + slope + rippleA + rippleB;
}

function seededNoise(i: number, salt: number): number {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function buildSardineSchoolMembers(): SchoolMember[] {
  const members: SchoolMember[] = [];
  for (let i = 0; i < SARDINE_COUNT; i++) {
    const schoolIdx = i < 16 ? 0 : 1;
    const localIdx = schoolIdx === 0 ? i : i - 16;
    const ang = localIdx * 2.39996;
    const rad = Math.sqrt((localIdx + 0.5) / 16) * (schoolIdx === 0 ? 0.68 : 0.76);
    members.push({
      schoolIdx,
      offX: Math.cos(ang) * rad * 0.95,
      offY: (seededNoise(i, 1) - 0.5) * 0.42,
      offZ: Math.sin(ang) * rad * 0.75,
      scale: 0.82 + seededNoise(i, 2) * 0.34,
      phaseJitter: (seededNoise(i, 3) - 0.5) * 0.18,
    });
  }
  return members;
}

const SARDINE_MEMBERS = buildSardineSchoolMembers();

function createCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSeaTurtleTexture(): THREE.CanvasTexture {
  return createCanvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = "#48482e";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "#b7ad91";
    ctx.fillRect(0, 0, 82, 512);
    ctx.fillStyle = "#434c3b";
    ctx.fillRect(398, 0, 114, 512);

    for (let i = 0; i < 95; i++) {
      const sx = 402 + ((i * 37) % 102);
      const sy = 10 + ((i * 71) % 490);
      const r = 4 + (i % 5) * 1.4;
      ctx.fillStyle = i % 3 === 0 ? "rgba(30, 35, 25, 0.55)" : "rgba(116, 122, 92, 0.35)";
      ctx.beginPath();
      ctx.ellipse(sx, sy, r, r * 1.25, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const scutes: Array<[number, number, number, number]> = [
      [256, 120, 48, 36], [256, 200, 54, 42], [256, 288, 52, 42], [256, 372, 44, 34],
      [172, 155, 52, 44], [340, 155, 52, 44], [162, 245, 58, 48], [350, 245, 58, 48],
      [174, 336, 52, 44], [338, 336, 52, 44],
    ];

    for (const [cx, cy, rx, ry] of scutes) {
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry));
      grad.addColorStop(0.0, "#685936");
      grad.addColorStop(0.42, "#514a2c");
      grad.addColorStop(0.84, "#313624");
      grad.addColorStop(1.0, "#23281b");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(156, 126, 74, 0.26)";
      ctx.lineWidth = 2;
      for (let ray = 0; ray < 10; ray++) {
        const ang = (ray / 10) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * 6, cy + Math.sin(ang) * 6);
        ctx.lineTo(cx + Math.cos(ang) * (rx * 0.86), cy + Math.sin(ang) * (ry * 0.86));
        ctx.stroke();
      }
    }
  });
}

function createMantaTexture(): THREE.CanvasTexture {
  return createCanvasTexture(512, 512, (ctx) => {
    const base = ctx.createLinearGradient(0, 0, 0, 512);
    base.addColorStop(0.0, "#1c2731");
    base.addColorStop(0.6, "#222e39");
    base.addColorStop(1.0, "#18212a");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = "rgba(156, 174, 186, 0.34)";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(256 + side * 26, 118);
      ctx.quadraticCurveTo(256 + side * 95, 132, 256 + side * 145, 212);
      ctx.quadraticCurveTo(256 + side * 78, 178, 256 + side * 28, 168);
      ctx.closePath();
      ctx.fill();
    }

    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = "rgba(14, 20, 26, 0.28)";
      ctx.beginPath();
      ctx.ellipse(40 + ((i * 53) % 432), 60 + ((i * 89) % 390), 6 + (i % 6), 4 + (i % 4), 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function createFishTexture(): THREE.CanvasTexture {
  return createCanvasTexture(256, 256, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, "#244352");
    grad.addColorStop(0.28, "#3e6b78");
    grad.addColorStop(0.52, "#7fa7ac");
    grad.addColorStop(0.76, "#b7c9cb");
    grad.addColorStop(1.0, "#d4dede");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "rgba(176, 178, 122, 0.30)";
    ctx.fillRect(0, 108, 256, 16);
    ctx.fillStyle = "#141d22";
    ctx.beginPath();
    ctx.arc(36, 98, 9, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createSardineTexture(): THREE.CanvasTexture {
  return createCanvasTexture(256, 256, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, "#21425a");
    grad.addColorStop(0.24, "#3b6e87");
    grad.addColorStop(0.42, "#9ec1cc");
    grad.addColorStop(0.68, "#d4e3e8");
    grad.addColorStop(1.0, "#edf4f7");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = "rgba(25, 42, 56, 0.25)";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(62 + i * 16, 86, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#121c22";
    ctx.beginPath();
    ctx.arc(26, 104, 7, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createMackerelTexture(): THREE.CanvasTexture {
  return createCanvasTexture(256, 256, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, "#1c4b4e");
    grad.addColorStop(0.26, "#2c6d6c");
    grad.addColorStop(0.48, "#8fb2b5");
    grad.addColorStop(0.76, "#cbd7d9");
    grad.addColorStop(1.0, "#e3eaec");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Characteristic Indian mackerel diagonal iridescent dorsal zebra bars & golden lateral stripe
    ctx.strokeStyle = "rgba(18, 44, 46, 0.42)";
    ctx.lineWidth = 4;
    for (let x = 44; x < 218; x += 11) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.quadraticCurveTo(x - 6, 48, x + 4, 86);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(164, 174, 102, 0.34)";
    ctx.fillRect(36, 114, 175, 10);
    ctx.fillStyle = "#111a1e";
    ctx.beginPath();
    ctx.arc(28, 102, 7.5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createDolphinTexture(): THREE.CanvasTexture {
  return createCanvasTexture(256, 256, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, "#2f414f");
    grad.addColorStop(0.38, "#475c6c");
    grad.addColorStop(0.58, "#778b99");
    grad.addColorStop(0.78, "#aebcc4");
    grad.addColorStop(1.0, "#cdd6dc");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = "#141d24";
    ctx.beginPath();
    ctx.arc(44, 116, 4, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createBarracudaTexture(): THREE.CanvasTexture {
  return createCanvasTexture(256, 256, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, "#213644");
    grad.addColorStop(0.30, "#4a6575");
    grad.addColorStop(0.62, "#8ea1ad");
    grad.addColorStop(1.0, "#bcc8cf");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = "rgba(26, 38, 48, 0.36)";
    for (let i = 0; i < 15; i++) {
      ctx.fillRect(48 + i * 13, 34, 4.5, 84);
    }
    ctx.fillStyle = "#10161b";
    ctx.beginPath();
    ctx.arc(24, 102, 6, 0, Math.PI * 2);
    ctx.fill();
  });
}

function createStingrayTexture(): THREE.CanvasTexture {
  return createCanvasTexture(512, 512, (ctx) => {
    const base = ctx.createRadialGradient(256, 240, 25, 256, 256, 250);
    base.addColorStop(0.0, "#5c503a");
    base.addColorStop(0.65, "#6b5d44");
    base.addColorStop(1.0, "#8c7d5f");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle Bay of Bengal blue-spotted coastal ray markings
    for (let i = 0; i < 56; i++) {
      const a = i * 2.39996;
      const rad = 32 + Math.sqrt(i / 56) * 188;
      const cx = 256 + Math.cos(a) * rad * 0.92;
      const cy = 235 + Math.sin(a) * rad * 0.85;
      const r = 4.5 + (i % 4) * 1.4;
      ctx.fillStyle = "rgba(38, 34, 24, 0.42)";
      ctx.beginPath();
      ctx.arc(cx, cy, r + 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(92, 138, 166, 0.56)";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function createLizardfishTexture(): THREE.CanvasTexture {
  return createCanvasTexture(256, 256, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, "#594e39");
    grad.addColorStop(0.50, "#7c6e52");
    grad.addColorStop(1.0, "#b0a285");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(54, 46, 32, 0.38)" : "rgba(154, 140, 112, 0.32)";
      ctx.beginPath();
      ctx.ellipse(26 + i * 20, 62 + (i % 3) * 26, 10, 22, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function createCrustaceanTexture(isShrimp: boolean): THREE.CanvasTexture {
  return createCanvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = isShrimp ? "#967e62" : "#6b563c";
    ctx.fillRect(0, 0, 128, 128);
    if (isShrimp) {
      ctx.fillStyle = "rgba(52, 42, 34, 0.52)";
      for (let x = 16; x < 112; x += 14) {
        ctx.fillRect(x, 0, 5, 128);
      }
    } else {
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(156, 134, 98, 0.35)" : "rgba(48, 38, 28, 0.35)";
        ctx.beginPath();
        ctx.arc(12 + ((i * 29) % 104), 12 + ((i * 47) % 104), 4 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

function createSeabedSandTexture(): THREE.CanvasTexture {
  return createCanvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = "#8a7e68";
    ctx.fillRect(0, 0, 512, 512);

    // Subtle organic wave-formed benthic sand ripples + fine shell speckling
    for (let y = 0; y < 512; y += 2) {
      const ripple = 0.5 + 0.5 * Math.sin((y / 512) * Math.PI * 12.0);
      ctx.fillStyle = ripple > 0.5 ? "rgba(166, 152, 126, 0.16)" : "rgba(86, 78, 62, 0.16)";
      ctx.fillRect(0, y, 512, 2);
    }
    for (let i = 0; i < 420; i++) {
      const x = (i * 73) % 512;
      const y = (i * 139) % 512;
      ctx.fillStyle = i % 3 === 0 ? "rgba(196, 184, 160, 0.24)" : "rgba(62, 56, 44, 0.22)";
      ctx.fillRect(x, y, 2, 2);
    }
  });
}

function createSeabedGeometry(): THREE.BufferGeometry {
  const seg = 56;
  const size = 56.0;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI * 0.5);
  // Center seabed beneath coastal background (-X zone visible in Step 4)
  geo.translate(-6.2, 0, 0.6);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, sampleSeabedHeight(x, z));
  }
  geo.computeVertexNormals();
  return geo;
}

function prepareSwimAttribute(geometry: THREE.BufferGeometry) {
  const colorAttr = geometry.getAttribute("color");
  if (colorAttr) {
    geometry.setAttribute("aSwimMask", colorAttr);
    geometry.deleteAttribute("color");
  }
}

function createJellyfishMaterial(oceanEnv: OceanEnvironment): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: oceanEnv.causticsUniforms.uTime,
      uCausticStrength: oceanEnv.causticsUniforms.uCausticStrength,
      uFogColor: { value: oceanEnv.getFogColor() },
      uFogDensity: { value: oceanEnv.getFogDensity() },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec4 aSwimMask;

      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec4 vMask;

      void main() {
        vMask = aSwimMask;
        vec3 p = position;

        #ifdef USE_INSTANCING
          float seed = dot(instanceMatrix[3].xyz, vec3(1.3, 2.1, 1.7));
        #else
          float seed = 0.0;
        #endif

        float pulsePhase = uTime * 1.95 + seed;
        float contract = 0.5 + 0.5 * sin(pulsePhase);
        float marginWeight = aSwimMask.r;
        float tentLag = aSwimMask.g;

        // Rhythmic bell radial squeeze + subtle vertical propulsion recoil
        float radialScale = 1.0 - (0.16 * contract * marginWeight);
        p.xz *= radialScale;
        p.y += contract * marginWeight * 0.018;

        // Fluid trailing sway along oral arms & fine tentacles
        if (aSwimMask.b > 0.2) {
          float wave = sin(pulsePhase - tentLag * 3.6 + p.x * 8.0);
          p.x += wave * tentLag * 0.024;
          p.z += cos(pulsePhase * 0.85 - tentLag * 3.2) * tentLag * 0.020;
        }

        vec4 localPos = vec4(p, 1.0);
        #ifdef USE_INSTANCING
          localPos = instanceMatrix * localPos;
        #endif
        vec4 wp = modelMatrix * localPos;

        vec3 nrm = normal;
        #ifdef USE_INSTANCING
          nrm = mat3(instanceMatrix) * nrm;
        #endif
        vNormalView = normalize(normalMatrix * nrm);

        vec4 mvPos = viewMatrix * wp;
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uCausticStrength;
      uniform vec3 uFogColor;
      uniform float uFogDensity;

      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec4 vMask;

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float dist = length(vViewPos);

        float ndv = abs(dot(N, V));
        float fresnel = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.1);

        // Translucent opalescent bell + faint lavender-white inner gonads + pale tendrils
        float lightMix = 0.62 + uCausticStrength * 0.55;
        vec3 bellCol = mix(vec3(0.42, 0.72, 0.84), vec3(0.84, 0.94, 0.98), fresnel) * lightMix;
        vec3 armCol = vec3(0.76, 0.78, 0.86) * lightMix;
        vec3 col = mix(bellCol, armCol, smoothstep(0.2, 0.8, vMask.b));

        float alpha = vMask.b < 0.25
          ? (0.14 + fresnel * 0.46)
          : (vMask.b < 0.75 ? 0.34 * (1.0 - vMask.g * 0.45) : 0.22 * (1.0 - vMask.g * 0.65));

        float fogFactor = 1.0 - exp(-(uFogDensity * uFogDensity) * (dist * dist));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));
        alpha *= (1.0 - smoothstep(0.75, 0.99, fogFactor));
        if (alpha < 0.008) discard;

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Bay of Bengal layered coastal ecosystem:
 *  - Surface / Upper Water: Coordinated Sardine schools + Sea Turtles + Coastal Fish
 *  - Mid-Water: Indian Mackerel pods + Translucent Moon Jellyfish + Distant Dolphins
 *  - Deeper Water: Distant Manta Ray + Solitary Barracudas
 *  - Seabed (-18.5m): Rippled coastal sand + stones + Stingrays + Lizardfish + Sand Crabs & Tiger Shrimp
 */
export class MarineLifeSystem {
  private readonly scene: THREE.Scene;
  private readonly oceanEnv: OceanEnvironment;

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];

  private turtleMesh: THREE.Mesh | null = null;
  private youngTurtleMesh: THREE.Mesh | null = null;
  private mantaMesh: THREE.Mesh | null = null;
  private fishSchool: THREE.InstancedMesh | null = null;
  private sardineSchool: THREE.InstancedMesh | null = null;
  private mackerelPod: THREE.InstancedMesh | null = null;
  private jellyfishGroup: THREE.InstancedMesh | null = null;
  private jellyMat: THREE.ShaderMaterial | null = null;
  private dolphinPair: THREE.InstancedMesh | null = null;
  private barracudaPair: THREE.InstancedMesh | null = null;

  private readonly seabedGroup = new THREE.Group();
  private seabedMesh: THREE.Mesh | null = null;
  private seabedRocks: THREE.InstancedMesh | null = null;
  private stingrayPair: THREE.InstancedMesh | null = null;
  private lizardfishGroup: THREE.InstancedMesh | null = null;
  private crabGroup: THREE.InstancedMesh | null = null;
  private shrimpGroup: THREE.InstancedMesh | null = null;

  private readonly dummyMatrix = new THREE.Matrix4();
  private readonly dummyPos = new THREE.Vector3();
  private readonly dummyLook = new THREE.Vector3();
  private readonly dummyQuat = new THREE.Quaternion();
  private readonly bankQuat = new THREE.Quaternion();
  private readonly dummyScale = new THREE.Vector3();
  private readonly lookMatrix = new THREE.Matrix4();
  private readonly worldUp = new THREE.Vector3(0, 1, 0);
  private readonly worldFwdZ = new THREE.Vector3(0, 0, 1);

  private elapsedTime = 0;
  private isLoaded = false;
  private isDisposed = false;

  constructor(scene: THREE.Scene, oceanEnv: OceanEnvironment, modelUrl = "/models/marine_life.glb") {
    this.scene = scene;
    this.oceanEnv = oceanEnv;

    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        if (this.isDisposed) return;
        this.onLoaded(gltf);
      },
      undefined,
      () => {
        // Non-fatal fallback: ocean & freediver continue if marine asset fails to load
      }
    );
  }

  private onLoaded(gltf: GLTF) {
    const meshes = new Map<string, THREE.BufferGeometry>();
    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const baseName = mesh.name.split(".")[0];
        meshes.set(baseName, mesh.geometry);
      }
    });

    const getGeo = (key: string): THREE.BufferGeometry | null => {
      for (const [k, g] of meshes.entries()) {
        if (k.includes(key)) {
          prepareSwimAttribute(g);
          this.geometries.push(g);
          return g;
        }
      }
      return null;
    };

    // --- ZONE 1: SURFACE & UPPER WATER ---
    const turtleGeo = getGeo("SeaTurtle");
    if (turtleGeo) {
      const tex = createSeaTurtleTexture();
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.56, metalness: 0.04 });
      this.oceanEnv.applyUnderwaterShaderToMaterial(mat, {
        cacheKeySuffix: "turtle_swim",
        vertexCommon: "attribute vec4 aSwimMask;",
        vertexBeforeBegin: `
          float tStroke = uOceanTime * 2.15;
          float fFlex = aSwimMask.r;
          if (fFlex > 0.001) {
            float vStroke = sin(tStroke - fFlex * 1.15);
            float hSweep = cos(tStroke - fFlex * 0.95);
            transformed.y += fFlex * (0.145 * vStroke - 0.025);
            transformed.z += fFlex * 0.058 * hSweep;
          }
          float hFlex = aSwimMask.g;
          if (hFlex > 0.001) {
            transformed.y += hFlex * sin(tStroke + 1.35) * 0.032;
          }
        `,
      });
      this.materials.push(mat);

      this.turtleMesh = new THREE.Mesh(turtleGeo, mat);
      this.turtleMesh.scale.setScalar(1.06);
      this.scene.add(this.turtleMesh);

      // Smaller juvenile turtle gliding softly in sunlit upper water (-2.5m)
      this.youngTurtleMesh = new THREE.Mesh(turtleGeo, mat);
      this.youngTurtleMesh.scale.setScalar(0.68);
      this.scene.add(this.youngTurtleMesh);
    }

    const coastalFishGeo = getGeo("CoastalFish");
    if (coastalFishGeo) {
      const tex = createFishTexture();
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.14 });
      this.oceanEnv.applyUnderwaterShaderToMaterial(mat, {
        cacheKeySuffix: "fish_swim",
        vertexCommon: "attribute vec4 aSwimMask;",
        vertexBeforeBegin: `
          #ifdef USE_INSTANCING
            float instSeed = dot(instanceMatrix[3].xyz, vec3(1.7, 2.3, 3.1));
          #else
            float instSeed = 0.0;
          #endif
          float bend = aSwimMask.r;
          float tailWave = sin(uOceanTime * 7.2 + instSeed - bend * 4.4);
          transformed.x += tailWave * pow(bend, 1.45) * 0.022;
        `,
      });
      this.materials.push(mat);
      this.fishSchool = new THREE.InstancedMesh(coastalFishGeo, mat, COASTAL_FISH_COUNT);
      this.fishSchool.frustumCulled = false;
      this.scene.add(this.fishSchool);
    }

    const sardineGeo = getGeo("Sardine");
    if (sardineGeo) {
      const tex = createSardineTexture();
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.24,
        metalness: 0.34,
        side: THREE.DoubleSide,
      });
      this.oceanEnv.applyUnderwaterShaderToMaterial(mat, {
        cacheKeySuffix: "sardine_swim",
        vertexCommon: "attribute vec4 aSwimMask;",
        vertexBeforeBegin: `
          #ifdef USE_INSTANCING
            float instSeed = dot(instanceMatrix[3].xyz, vec3(2.9, 1.7, 3.7));
          #else
            float instSeed = 0.0;
          #endif
          float tailWave = sin(uOceanTime * 11.5 + instSeed - aSwimMask.r * 5.2);
          transformed.x += tailWave * aSwimMask.r * 0.015;
        `,
      });
      this.materials.push(mat);
      this.sardineSchool = new THREE.InstancedMesh(sardineGeo, mat, SARDINE_COUNT);
      this.sardineSchool.frustumCulled = false;
      this.scene.add(this.sardineSchool);
    }

    // --- ZONE 2: MID-WATER OPEN PELAGICS ---
    const mackerelGeo = getGeo("IndianMackerel");
    if (mackerelGeo) {
      const tex = createMackerelTexture();
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.28,
        metalness: 0.26,
        side: THREE.DoubleSide,
      });
      this.oceanEnv.applyUnderwaterShaderToMaterial(mat, {
        cacheKeySuffix: "mackerel_swim",
        vertexCommon: "attribute vec4 aSwimMask;",
        vertexBeforeBegin: `
          #ifdef USE_INSTANCING
            float instSeed = dot(instanceMatrix[3].xyz, vec3(1.5, 2.7, 1.9));
          #else
            float instSeed = 0.0;
          #endif
          float tailWave = sin(uOceanTime * 8.6 + instSeed - aSwimMask.r * 4.8);
          transformed.x += tailWave * aSwimMask.r * 0.026;
        `,
      });
      this.materials.push(mat);
      this.mackerelPod = new THREE.InstancedMesh(mackerelGeo, mat, MACKEREL_COUNT);
      this.mackerelPod.frustumCulled = false;
      this.scene.add(this.mackerelPod);
    }

    const jellyGeo = getGeo("MoonJellyfish");
    if (jellyGeo) {
      this.jellyMat = createJellyfishMaterial(this.oceanEnv);
      this.materials.push(this.jellyMat);
      this.jellyfishGroup = new THREE.InstancedMesh(jellyGeo, this.jellyMat, JELLY_COUNT);
      this.jellyfishGroup.frustumCulled = false;
      this.jellyfishGroup.renderOrder = 3;
      this.scene.add(this.jellyfishGroup);
    }

    const dolphinGeo = getGeo("Dolphin");
    if (dolphinGeo) {
      const tex = createDolphinTexture();
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.36,
        metalness: 0.06,
      });
      // Real vertical cetacean dorso-ventral tail fluke propulsion (Y displacement!)
      this.oceanEnv.applyUnderwaterShaderToMaterial(mat, {
        cacheKeySuffix: "dolphin_swim",
        vertexCommon: "attribute vec4 aSwimMask;",
        vertexBeforeBegin: `
          #ifdef USE_INSTANCING
            float instSeed = dot(instanceMatrix[3].xyz, vec3(1.1, 1.9, 2.3));
          #else
            float instSeed = 0.0;
          #endif
          float flukeStroke = sin(uOceanTime * 3.8 + instSeed - aSwimMask.r * 2.9);
          transformed.y += flukeStroke * aSwimMask.r * 0.145;
        `,
      });
      this.materials.push(mat);
      this.dolphinPair = new THREE.InstancedMesh(dolphinGeo, mat, DOLPHIN_COUNT);
      this.dolphinPair.frustumCulled = false;
      this.scene.add(this.dolphinPair);
    }

    // --- ZONE 3: DEEPER WATER ---
    const mantaGeo = getGeo("MantaRay");
    if (mantaGeo) {
      const tex = createMantaTexture();
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.05 });
      this.oceanEnv.applyUnderwaterShaderToMaterial(mat, {
        cacheKeySuffix: "manta_swim",
        vertexCommon: "attribute vec4 aSwimMask;",
        vertexBeforeBegin: `
          float span = aSwimMask.r;
          float chord = aSwimMask.g;
          float tailOrLobe = aSwimMask.a;
          float wingPhase = uOceanTime * 1.48 - span * 2.10 - chord * 0.85;
          float wave = sin(wingPhase);
          transformed.y += (span * span * 0.42 + chord * tailOrLobe * 0.09) * wave;
          transformed.x *= 1.0 - 0.035 * abs(wave) * span;
        `,
      });
      this.materials.push(mat);
      this.mantaMesh = new THREE.Mesh(mantaGeo, mat);
      this.mantaMesh.scale.setScalar(1.12);
      this.scene.add(this.mantaMesh);
    }

    const barracudaGeo = getGeo("Barracuda");
    if (barracudaGeo) {
      const tex = createBarracudaTexture();
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.30,
        metalness: 0.28,
        side: THREE.DoubleSide,
      });
      this.oceanEnv.applyUnderwaterShaderToMaterial(mat, {
        cacheKeySuffix: "barracuda_swim",
        vertexCommon: "attribute vec4 aSwimMask;",
        vertexBeforeBegin: `
          #ifdef USE_INSTANCING
            float instSeed = dot(instanceMatrix[3].xyz, vec3(1.2, 2.5, 1.8));
          #else
            float instSeed = 0.0;
          #endif
          float stroke = sin(uOceanTime * 4.4 + instSeed - aSwimMask.r * 3.8);
          transformed.x += stroke * aSwimMask.r * 0.052;
        `,
      });
      this.materials.push(mat);
      this.barracudaPair = new THREE.InstancedMesh(barracudaGeo, mat, BARRACUDA_COUNT);
      this.barracudaPair.frustumCulled = false;
      this.scene.add(this.barracudaPair);
    }

    // --- ZONE 4: COASTAL SEABED & BENTHIC FAUNA ---
    const sandGeo = createSeabedGeometry();
    this.geometries.push(sandGeo);
    const sandTex = createSeabedSandTexture();
    sandTex.wrapS = THREE.RepeatWrapping;
    sandTex.wrapT = THREE.RepeatWrapping;
    sandTex.repeat.set(7, 7);
    this.textures.push(sandTex);

    const sandMat = new THREE.MeshStandardMaterial({
      map: sandTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    this.oceanEnv.applyUnderwaterShaderToMaterial(sandMat, { cacheKeySuffix: "seabed_sand" });
    this.materials.push(sandMat);
    this.seabedMesh = new THREE.Mesh(sandGeo, sandMat);
    this.seabedGroup.add(this.seabedMesh);

    const rockGeo = getGeo("SeabedRock");
    if (rockGeo) {
      const rockMat = new THREE.MeshStandardMaterial({
        color: 0x5c574d,
        roughness: 0.90,
        metalness: 0.04,
      });
      this.oceanEnv.applyUnderwaterShaderToMaterial(rockMat, { cacheKeySuffix: "seabed_rock" });
      this.materials.push(rockMat);
      this.seabedRocks = new THREE.InstancedMesh(rockGeo, rockMat, ROCK_COUNT);
      for (let i = 0; i < ROCK_COUNT; i++) {
        const rx = -2.0 - seededNoise(i, 10) * 8.5;
        const rz = -3.8 + seededNoise(i, 11) * 8.6;
        const ry = sampleSeabedHeight(rx, rz) - 0.025;
        const rs = 0.55 + seededNoise(i, 12) * 1.15;
        this.dummyPos.set(rx, ry, rz);
        this.dummyQuat.setFromAxisAngle(this.worldUp, seededNoise(i, 13) * Math.PI * 2);
        this.dummyScale.set(rs, rs * (0.7 + seededNoise(i, 14) * 0.5), rs);
        this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
        this.seabedRocks.setMatrixAt(i, this.dummyMatrix);
      }
      this.seabedRocks.instanceMatrix.needsUpdate = true;
      this.seabedGroup.add(this.seabedRocks);
    }

    const stingrayGeo = getGeo("Stingray");
    if (stingrayGeo) {
      const tex = createStingrayTexture();
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.64,
        metalness: 0.04,
        side: THREE.DoubleSide,
      });
      this.oceanEnv.applyUnderwaterShaderToMaterial(mat, {
        cacheKeySuffix: "stingray_swim",
        vertexCommon: "attribute vec4 aSwimMask;",
        vertexBeforeBegin: `
          #ifdef USE_INSTANCING
            float instSeed = dot(instanceMatrix[3].xyz, vec3(1.6, 2.2, 2.8));
          #else
            float instSeed = 0.0;
          #endif
          float edge = aSwimMask.r;
          float chord = aSwimMask.g;
          float ripple = sin(uOceanTime * 3.4 + instSeed - chord * 4.8);
          transformed.y += edge * edge * ripple * 0.042;
        `,
      });
      this.materials.push(mat);
      this.stingrayPair = new THREE.InstancedMesh(stingrayGeo, mat, STINGRAY_COUNT);
      this.stingrayPair.frustumCulled = false;
      this.seabedGroup.add(this.stingrayPair);
    }

    const lizardGeo = getGeo("Lizardfish");
    if (lizardGeo) {
      const tex = createLizardfishTexture();
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.72,
        metalness: 0.04,
        side: THREE.DoubleSide,
      });
      this.oceanEnv.applyUnderwaterShaderToMaterial(mat, {
        cacheKeySuffix: "lizardfish_swim",
        vertexCommon: "attribute vec4 aSwimMask;",
        vertexBeforeBegin: `
          #ifdef USE_INSTANCING
            float instSeed = dot(instanceMatrix[3].xyz, vec3(1.9, 1.4, 2.6));
          #else
            float instSeed = 0.0;
          #endif
          float idleSway = sin(uOceanTime * 2.8 + instSeed - aSwimMask.r * 3.2);
          transformed.x += idleSway * aSwimMask.r * 0.012;
        `,
      });
      this.materials.push(mat);
      this.lizardfishGroup = new THREE.InstancedMesh(lizardGeo, mat, LIZARDFISH_COUNT);
      this.lizardfishGroup.frustumCulled = false;
      this.seabedGroup.add(this.lizardfishGroup);
    }

    const crabGeo = getGeo("SandCrab");
    if (crabGeo) {
      const tex = createCrustaceanTexture(false);
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.70, metalness: 0.06 });
      this.oceanEnv.applyUnderwaterShaderToMaterial(mat, {
        cacheKeySuffix: "crab_scuttle",
        vertexCommon: "attribute vec4 aSwimMask;",
        vertexBeforeBegin: `
          #ifdef USE_INSTANCING
            float instSeed = dot(instanceMatrix[3].xyz, vec3(2.4, 1.3, 3.1));
          #else
            float instSeed = 0.0;
          #endif
          float stepWave = sin(uOceanTime * 6.5 + instSeed + position.z * 28.0);
          transformed.y += max(0.0, stepWave) * aSwimMask.r * 0.008;
        `,
      });
      this.materials.push(mat);
      this.crabGroup = new THREE.InstancedMesh(crabGeo, mat, CRAB_COUNT);
      this.crabGroup.frustumCulled = false;
      this.seabedGroup.add(this.crabGroup);
    }

    const shrimpGeo = getGeo("TigerShrimp");
    if (shrimpGeo) {
      const tex = createCrustaceanTexture(true);
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.52,
        metalness: 0.08,
        side: THREE.DoubleSide,
      });
      this.oceanEnv.applyUnderwaterShaderToMaterial(mat, {
        cacheKeySuffix: "shrimp_flick",
        vertexCommon: "attribute vec4 aSwimMask;",
        vertexBeforeBegin: `
          #ifdef USE_INSTANCING
            float instSeed = dot(instanceMatrix[3].xyz, vec3(3.1, 2.2, 1.7));
          #else
            float instSeed = 0.0;
          #endif
          float flick = sin(uOceanTime * 8.0 + instSeed - aSwimMask.r * 3.5);
          transformed.y += flick * aSwimMask.r * 0.007;
        `,
      });
      this.materials.push(mat);
      this.shrimpGroup = new THREE.InstancedMesh(shrimpGeo, mat, SHRIMP_COUNT);
      this.shrimpGroup.frustumCulled = false;
      this.seabedGroup.add(this.shrimpGroup);
    }

    this.scene.add(this.seabedGroup);
    this.isLoaded = true;
    this.update(0, true, 0);
  }

  private setOrientedInstance(
    mesh: THREE.InstancedMesh,
    index: number,
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    scale: number,
    bankRad = 0
  ) {
    this.dummyPos.set(x, y, z);
    this.dummyLook.set(nx, ny, nz);
    this.lookMatrix.lookAt(this.dummyLook, this.dummyPos, this.worldUp);
    this.dummyQuat.setFromRotationMatrix(this.lookMatrix);
    if (bankRad !== 0) {
      this.bankQuat.setFromAxisAngle(this.worldFwdZ, bankRad);
      this.dummyQuat.multiply(this.bankQuat);
    }
    this.dummyScale.setScalar(scale);
    this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
    mesh.setMatrixAt(index, this.dummyMatrix);
  }

  public update(dt: number, reducedMotion: boolean, cameraY = 0) {
    if (!this.isLoaded || this.isDisposed) return;
    if (!reducedMotion) {
      this.elapsedTime += dt;
    }

    const t = this.elapsedTime + 2.4;

    // Overlapping vertical habitat trajectories across upper & transition depths
    if (this.turtleMesh) {
      const ang = t * 0.14;
      const x = -3.85 + Math.cos(ang) * 0.95;
      const z = 0.45 + Math.sin(ang) * 1.95;
      const y = -5.45 + Math.sin(ang * 2.0 + 0.5) * 0.78;
      const angNext = ang + 0.04;
      this.turtleMesh.position.set(x, y, z);
      this.dummyLook.set(-3.85 + Math.cos(angNext) * 0.95, -5.45 + Math.sin(angNext * 2.0 + 0.5) * 0.78, 0.45 + Math.sin(angNext) * 1.95);
      this.lookMatrix.lookAt(this.dummyLook, this.turtleMesh.position, this.worldUp);
      this.turtleMesh.quaternion.setFromRotationMatrix(this.lookMatrix);
      this.turtleMesh.rotateZ(Math.cos(ang) * 0.10);
    }

    if (this.youngTurtleMesh) {
      const ang = t * 0.18 + 2.1;
      const x = -5.10 + Math.cos(ang) * 0.85;
      const z = -0.75 + Math.sin(ang) * 1.55;
      const y = -2.65 + Math.sin(ang * 2.0) * 0.55;
      const angNext = ang + 0.04;
      this.youngTurtleMesh.position.set(x, y, z);
      this.dummyLook.set(-5.10 + Math.cos(angNext) * 0.85, -2.65 + Math.sin(angNext * 2.0) * 0.55, -0.75 + Math.sin(angNext) * 1.55);
      this.lookMatrix.lookAt(this.dummyLook, this.youngTurtleMesh.position, this.worldUp);
      this.youngTurtleMesh.quaternion.setFromRotationMatrix(this.lookMatrix);
      this.youngTurtleMesh.rotateZ(Math.cos(ang) * 0.08);
    }

    if (this.fishSchool) {
      for (let i = 0; i < COASTAL_FISH_COUNT; i++) {
        const o = COASTAL_ORBITS[i];
        const ang = t * o.speed + o.phase;
        const x = o.cx + Math.cos(ang) * o.rx;
        const z = o.cz + Math.sin(ang) * o.rz;
        const y = o.cy + Math.sin(ang * 1.5 + o.phase) * o.bobAmp;
        const an = ang + 0.05;
        this.setOrientedInstance(
          this.fishSchool,
          i,
          x,
          y,
          z,
          o.cx + Math.cos(an) * o.rx,
          o.cy + Math.sin(an * 1.5 + o.phase) * o.bobAmp,
          o.cz + Math.sin(an) * o.rz,
          o.scale
        );
      }
      this.fishSchool.instanceMatrix.needsUpdate = true;
    }

    // Coordinated Sardine Schools spanning upper sunlit water into mid transition (-1.6m .. -5.8m)
    if (this.sardineSchool) {
      for (let i = 0; i < SARDINE_COUNT; i++) {
        const m = SARDINE_MEMBERS[i];
        const isTop = m.schoolIdx === 0;
        const cx = isTop ? -3.6 : -4.4;
        const cy = isTop ? -2.35 : -5.05;
        const cz = isTop ? 0.55 : -0.35;
        const rx = isTop ? 1.35 : 1.65;
        const rz = isTop ? 1.75 : 2.05;
        const spd = isTop ? 0.34 : 0.29;
        const phaseBase = isTop ? 0.4 : 2.9;

        const ang = t * spd + phaseBase + m.phaseJitter;
        const an = ang + 0.05;
        const sx = Math.cos(ang) * rx;
        const sz = Math.sin(ang) * rz;
        const sy = Math.sin(ang * 2.0 + m.phaseJitter * 4.0) * (isTop ? 0.42 : 0.65);

        // Rotate formation offset subtly with tangent vector so school maintains shape around bends
        const tanX = -Math.sin(ang) * rx;
        const tanZ = Math.cos(ang) * rz;
        const invL = 1.0 / Math.max(0.01, Math.hypot(tanX, tanZ));
        const fx = tanX * invL;
        const fz = tanZ * invL;
        const rxOff = -fz;
        const rzOff = fx;

        const px = cx + sx + fx * m.offX + rxOff * m.offZ;
        const py = cy + sy + m.offY;
        const pz = cz + sz + fz * m.offX + rzOff * m.offZ;

        const nTanX = -Math.sin(an) * rx;
        const nTanZ = Math.cos(an) * rz;
        const nInvL = 1.0 / Math.max(0.01, Math.hypot(nTanX, nTanZ));
        const nfx = nTanX * nInvL;
        const nfz = nTanZ * nInvL;

        this.setOrientedInstance(
          this.sardineSchool,
          i,
          px,
          py,
          pz,
          cx + Math.cos(an) * rx + nfx * m.offX - nfz * m.offZ,
          cy + Math.sin(an * 2.0 + m.phaseJitter * 4.0) * 0.22 + m.offY,
          cz + Math.sin(an) * rz + nfz * m.offX + nfx * m.offZ,
          m.scale
        );
      }
      this.sardineSchool.instanceMatrix.needsUpdate = true;
    }

    // Indian Mackerel pods overlapping shallow sardines down into deeper pelagic blue (-5.4m .. -10.8m)
    if (this.mackerelPod) {
      for (let i = 0; i < MACKEREL_COUNT; i++) {
        const podIdx = i < 5 ? 0 : 1;
        const local = podIdx === 0 ? i : i - 5;
        const spd = podIdx === 0 ? 0.36 : 0.32;
        const ang = t * spd + (podIdx === 0 ? 0.6 : 3.2) - local * 0.14;
        const an = ang + 0.05;
        const cx = podIdx === 0 ? -4.1 : -5.4;
        const cy = podIdx === 0 ? -6.35 : -9.85;
        const cz = podIdx === 0 ? 0.45 : 1.05;
        const rx = 1.75;
        const rz = 2.35;
        const lat = (local - 2) * 0.26;
        const x = cx + Math.cos(ang) * rx + lat * 0.45;
        const z = cz + Math.sin(ang) * rz + lat * 0.55;
        const y = cy + Math.sin(ang * 2.0 + local * 0.3) * 0.62;
        this.setOrientedInstance(
          this.mackerelPod,
          i,
          x,
          y,
          z,
          cx + Math.cos(an) * rx + lat * 0.45,
          cy + Math.sin(an * 2.0 + local * 0.3) * 0.62,
          cz + Math.sin(an) * rz + lat * 0.55,
          0.95 + (i % 3) * 0.08,
          Math.cos(ang) * 0.12
        );
      }
      this.mackerelPod.instanceMatrix.needsUpdate = true;
    }

    if (this.jellyfishGroup && this.jellyMat) {
      this.jellyMat.uniforms.uFogColor.value.copy(this.oceanEnv.getFogColor());
      this.jellyMat.uniforms.uFogDensity.value = this.oceanEnv.getFogDensity();

      // Gradual jellyfish distribution bridging shallow sunbeams through mid-water into deep twilight
      const jellySpots = [
        [-3.1, -4.75, 1.15, 0.84, 0.0],
        [-2.7, -6.55, 1.45, 0.94, 1.1],
        [-4.2, -8.35, -0.35, 1.08, 2.2],
        [-3.2, -9.95, 1.85, 0.90, 3.4],
        [-5.1, -11.35, 1.05, 0.96, 4.6],
        [-4.5, -12.95, -0.55, 0.88, 5.7],
      ] as const;

      for (let i = 0; i < JELLY_COUNT; i++) {
        const [bx, by, bz, sc, ph] = jellySpots[i];
        const pulseBob = Math.sin(t * 1.95 + ph) * 0.055;
        const driftX = Math.sin(t * 0.22 + ph) * 0.16;
        const driftZ = Math.cos(t * 0.19 + ph) * 0.18;
        this.dummyPos.set(bx + driftX, by + pulseBob, bz + driftZ);
        this.dummyQuat.setFromEuler(
          new THREE.Euler(Math.sin(t * 0.35 + ph) * 0.08, ph * 0.5, Math.cos(t * 0.31 + ph) * 0.10)
        );
        this.dummyScale.setScalar(sc);
        this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
        this.jellyfishGroup.setMatrixAt(i, this.dummyMatrix);
      }
      this.jellyfishGroup.instanceMatrix.needsUpdate = true;
    }

    if (this.dolphinPair) {
      for (let i = 0; i < DOLPHIN_COUNT; i++) {
        const ang = t * 0.145 + (i === 0 ? 0.5 : 0.36);
        const an = ang + 0.04;
        const lat = i === 0 ? 0.0 : -0.85;
        const x = -9.6 + Math.cos(ang) * 1.85 + lat * 0.45;
        const z = 0.6 + Math.sin(ang) * 4.4 + lat * 0.85;
        const y = -8.45 - i * 0.38 + Math.sin(ang * 2.0) * 0.85;
        this.setOrientedInstance(
          this.dolphinPair,
          i,
          x,
          y,
          z,
          -9.6 + Math.cos(an) * 1.85 + lat * 0.45,
          -8.45 - i * 0.38 + Math.sin(an * 2.0) * 0.85,
          0.6 + Math.sin(an) * 4.4 + lat * 0.85,
          i === 0 ? 1.0 : 0.88,
          Math.cos(ang) * 0.14
        );
      }
      this.dolphinPair.instanceMatrix.needsUpdate = true;
    }

    // --- DEEPER WATER GRADIENT ---
    if (this.mantaMesh) {
      const ang = t * 0.095 + 0.9;
      const x = -9.0 + Math.cos(ang) * 1.45;
      const z = 0.6 + Math.sin(ang) * 3.6;
      const y = -12.6 + Math.sin(ang * 2.0) * 0.85;
      const an = ang + 0.03;
      this.mantaMesh.position.set(x, y, z);
      this.dummyLook.set(-9.0 + Math.cos(an) * 1.45, -12.6 + Math.sin(an * 2.0) * 0.85, 0.6 + Math.sin(an) * 3.6);
      this.lookMatrix.lookAt(this.dummyLook, this.mantaMesh.position, this.worldUp);
      this.mantaMesh.quaternion.setFromRotationMatrix(this.lookMatrix);
      this.mantaMesh.rotateZ(Math.cos(ang) * 0.16);
    }

    if (this.barracudaPair) {
      const barConfigs = [
        [-5.6, -11.9, 0.8, 1.35, 2.5, 0.11, 0.4, 0.96],
        [-6.6, -15.2, -0.4, 1.55, 2.8, 0.095, 3.6, 1.08],
      ] as const;
      for (let i = 0; i < BARRACUDA_COUNT; i++) {
        const [cx, cy, cz, rx, rz, spd, ph, sc] = barConfigs[i];
        const ang = t * spd + ph;
        const an = ang + 0.04;
        this.setOrientedInstance(
          this.barracudaPair,
          i,
          cx + Math.cos(ang) * rx,
          cy + Math.sin(ang * 1.5) * 0.48,
          cz + Math.sin(ang) * rz,
          cx + Math.cos(an) * rx,
          cy + Math.sin(an * 1.5) * 0.48,
          cz + Math.sin(an) * rz,
          sc
        );
      }
      this.barracudaPair.instanceMatrix.needsUpdate = true;
    }

    // --- SANDY SEABED & BENTHIC SPECIES ---
    // Keep seabed active continuously whenever underwater so it emerges gradually out of real depth fog (zero -8.5m pop)
    const showSeabed = cameraY < -0.5;
    this.seabedGroup.visible = showSeabed;
    if (!showSeabed) return;

    if (this.stingrayPair) {
      const rayConfigs = [
        [-4.8, 0.4, 1.35, 1.85, 0.16, 0.6, 1.02, 0.22],
        [-7.2, -0.9, 1.55, 2.25, 0.13, 3.8, 0.90, 0.26],
      ] as const;
      for (let i = 0; i < STINGRAY_COUNT; i++) {
        const [cx, cz, rx, rz, spd, ph, sc, hover] = rayConfigs[i];
        const ang = t * spd + ph;
        const an = ang + 0.04;
        const x = cx + Math.cos(ang) * rx;
        const z = cz + Math.sin(ang) * rz;
        const nx = cx + Math.cos(an) * rx;
        const nz = cz + Math.sin(an) * rz;
        this.setOrientedInstance(
          this.stingrayPair,
          i,
          x,
          sampleSeabedHeight(x, z) + hover + Math.sin(t * 1.4 + ph) * 0.03,
          z,
          nx,
          sampleSeabedHeight(nx, nz) + hover + Math.sin(t * 1.4 + ph + 0.04) * 0.03,
          nz,
          sc,
          Math.cos(ang) * 0.07
        );
      }
      this.stingrayPair.instanceMatrix.needsUpdate = true;
    }

    if (this.lizardfishGroup) {
      const lizConfigs = [
        [-3.4, 0.95, 0.35, 0.52, 0.08, 0.2, 1.02],
        [-4.6, -0.55, 0.45, 0.40, 0.07, 2.4, 0.92],
        [-5.7, 1.25, 0.38, 0.48, 0.06, 4.5, 1.08],
      ] as const;
      for (let i = 0; i < LIZARDFISH_COUNT; i++) {
        const [cx, cz, rx, rz, spd, ph, sc] = lizConfigs[i];
        const ang = t * spd + ph;
        const an = ang + 0.05;
        const x = cx + Math.cos(ang) * rx;
        const z = cz + Math.sin(ang) * rz;
        const nx = cx + Math.cos(an) * rx;
        const nz = cz + Math.sin(an) * rz;
        this.setOrientedInstance(
          this.lizardfishGroup,
          i,
          x,
          sampleSeabedHeight(x, z) + 0.075,
          z,
          nx,
          sampleSeabedHeight(nx, nz) + 0.075,
          nz,
          sc
        );
      }
      this.lizardfishGroup.instanceMatrix.needsUpdate = true;
    }

    if (this.crabGroup) {
      const crabSpots = [
        [-2.8, 0.85, 0.28, 0.22, 0.5, 1.05],
        [-3.7, -0.35, 0.32, 0.19, 1.9, 0.92],
        [-4.5, 1.30, 0.25, 0.24, 3.1, 1.00],
        [-3.2, 1.65, 0.22, 0.26, 4.4, 0.88],
        [-5.1, 0.20, 0.30, 0.20, 5.6, 1.12],
      ] as const;
      for (let i = 0; i < CRAB_COUNT; i++) {
        const [cx, cz, span, spd, ph, sc] = crabSpots[i];
        // Realistic sideways coastal crab scuttle along seabed sand
        const u = Math.sin(t * spd + ph);
        const x = cx + u * span;
        const z = cz + Math.cos(t * spd * 0.7 + ph) * span * 0.45;
        const y = sampleSeabedHeight(x, z) + 0.004;
        this.dummyPos.set(x, y, z);
        this.dummyQuat.setFromAxisAngle(this.worldUp, ph + Math.sin(t * 0.4 + ph) * 0.35);
        this.dummyScale.setScalar(sc);
        this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
        this.crabGroup.setMatrixAt(i, this.dummyMatrix);
      }
      this.crabGroup.instanceMatrix.needsUpdate = true;
    }

    if (this.shrimpGroup) {
      const shrimpSpots = [
        [-2.6, 0.40, 0.35, 0.42, 0.3, 1.05],
        [-3.5, 1.15, 0.40, 0.38, 1.8, 0.94],
        [-4.2, -0.15, 0.38, 0.44, 3.0, 1.00],
        [-3.0, -0.80, 0.32, 0.36, 4.2, 0.90],
        [-4.9, 0.85, 0.42, 0.40, 5.5, 1.08],
      ] as const;
      for (let i = 0; i < SHRIMP_COUNT; i++) {
        const [cx, cz, rad, spd, ph, sc] = shrimpSpots[i];
        const ang = t * spd + ph;
        const an = ang + 0.05;
        const x = cx + Math.cos(ang) * rad;
        const z = cz + Math.sin(ang) * rad * 0.85;
        const nx = cx + Math.cos(an) * rad;
        const nz = cz + Math.sin(an) * rad * 0.85;
        const hover = 0.09 + Math.abs(Math.sin(t * 1.6 + ph)) * 0.06;
        this.setOrientedInstance(
          this.shrimpGroup,
          i,
          x,
          sampleSeabedHeight(x, z) + hover,
          z,
          nx,
          sampleSeabedHeight(nx, nz) + hover,
          nz,
          sc
        );
      }
      this.shrimpGroup.instanceMatrix.needsUpdate = true;
    }
  }

  public getNearbySpecies(diverWorldY: number, diverDepth: number): NearbySpeciesKey | null {
    if (!this.isLoaded || this.isDisposed || diverDepth < 1.25) {
      return null;
    }

    const t = this.elapsedTime + 2.4;
    let bestSpecies: NearbySpeciesKey | null = null;
    let bestScore = Infinity;

    const consider = (key: NearbySpeciesKey, score: number) => {
      if (score < bestScore) {
        bestScore = score;
        bestSpecies = key;
      }
    };

    // Sea turtles (upper sunlit to shallow transition)
    if (this.turtleMesh) {
      const distY = Math.abs(this.turtleMesh.position.y - diverWorldY);
      const nearBias = this.turtleMesh.position.x > -4.0 ? -0.35 : 0.25;
      if (distY < 2.6) consider("seaTurtle", distY + nearBias);
    }
    if (this.youngTurtleMesh) {
      const distY = Math.abs(this.youngTurtleMesh.position.y - diverWorldY);
      if (distY < 2.4) consider("seaTurtle", distY + 0.1);
    }

    // Coordinated sardine schools (-1.6m .. -5.8m)
    if (this.sardineSchool) {
      const yTop = -2.35 + Math.sin(t * 0.34 + 0.4) * 0.25;
      const yLow = -5.05 + Math.sin(t * 0.29 + 2.9) * 0.35;
      const distY = Math.min(Math.abs(yTop - diverWorldY), Math.abs(yLow - diverWorldY));
      if (distY < 2.4) consider("sardines", distY + 0.25);
    }

    // Coastal fish orbits (-2.8m .. -6.7m)
    if (this.fishSchool) {
      const distY = Math.abs(-4.35 - diverWorldY);
      if (distY < 2.4) consider("coastalFish", distY + 0.45);
    }

    // Indian mackerel pods (-5.4m .. -10.8m)
    if (this.mackerelPod) {
      const distY = Math.min(Math.abs(-6.35 - diverWorldY), Math.abs(-9.85 - diverWorldY));
      if (distY < 2.5) consider("mackerel", distY + 0.30);
    }

    // Moon jellyfish (-4.75m .. -12.95m)
    if (this.jellyfishGroup) {
      const jellyY = [-4.75, -6.55, -8.35, -9.95, -11.35, -12.95];
      let minJelly = Infinity;
      for (const y of jellyY) {
        minJelly = Math.min(minJelly, Math.abs(y - diverWorldY));
      }
      if (minJelly < 2.2) consider("jellyfish", minJelly + 0.40);
    }

    // Distant coastal dolphins (-7.5m .. -9.8m)
    if (this.dolphinPair) {
      const y = -8.45 + Math.sin((t * 0.145 + 0.5) * 2.0) * 0.85;
      const xBias = Math.cos(t * 0.145 + 0.5) > 0 ? -0.25 : 0.45;
      const distY = Math.abs(y - diverWorldY);
      if (distY < 2.6) consider("dolphins", distY + xBias);
    }

    // Deep-water manta ray (~ -12.6m)
    if (this.mantaMesh) {
      const distY = Math.abs(this.mantaMesh.position.y - diverWorldY);
      const nearBias = this.mantaMesh.position.x > -9.0 ? -0.3 : 0.3;
      if (distY < 3.4) consider("mantaRay", distY + nearBias);
    }

    // Solitary barracudas (-11.9m .. -15.2m)
    if (this.barracudaPair) {
      const distY = Math.min(Math.abs(-11.9 - diverWorldY), Math.abs(-15.2 - diverWorldY));
      if (distY < 2.5) consider("barracuda", distY + 0.35);
    }

    // Benthic sandy seabed species visible below during deep water & rope hold
    if (diverDepth >= 13.0 && this.seabedGroup.visible) {
      if (this.stingrayPair) {
        consider("stingray", Math.abs(-18.2 - diverWorldY) - 1.2);
      }
      consider("seabedLife", Math.abs(-18.4 - diverWorldY) - 0.85);
    }

    return bestSpecies;
  }

  public dispose() {
    this.isDisposed = true;
    const singles = [this.turtleMesh, this.youngTurtleMesh, this.mantaMesh];
    for (const m of singles) {
      if (m) this.scene.remove(m);
    }
    const insts = [
      this.fishSchool,
      this.sardineSchool,
      this.mackerelPod,
      this.jellyfishGroup,
      this.dolphinPair,
      this.barracudaPair,
    ];
    for (const im of insts) {
      if (im) this.scene.remove(im);
    }
    this.scene.remove(this.seabedGroup);
    this.seabedGroup.clear();

    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const tex of this.textures) tex.dispose();
  }
}
