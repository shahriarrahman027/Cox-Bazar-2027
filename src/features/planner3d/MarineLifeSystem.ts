import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { OceanEnvironment } from "./OceanEnvironment";

const FISH_COUNT = 8;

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

const FISH_ORBITS: readonly FishOrbit[] = [
  { cx: -3.1, cy: -3.45, cz: 0.7, rx: 1.05, rz: 0.85, speed: 0.42, phase: 0.2, bobAmp: 0.12, scale: 1.05 },
  { cx: -3.3, cy: -3.72, cz: 0.9, rx: 1.15, rz: 0.78, speed: 0.39, phase: 0.75, bobAmp: 0.10, scale: 0.92 },
  { cx: -2.9, cy: -3.95, cz: 0.45, rx: 0.95, rz: 0.95, speed: 0.45, phase: 1.35, bobAmp: 0.14, scale: 0.88 },
  { cx: -3.6, cy: -4.20, cz: 1.05, rx: 1.25, rz: 0.90, speed: 0.36, phase: 2.1, bobAmp: 0.11, scale: 1.12 },
  { cx: -3.4, cy: -4.45, cz: 0.60, rx: 1.00, rz: 1.05, speed: 0.40, phase: 2.85, bobAmp: 0.13, scale: 0.96 },
  { cx: -2.7, cy: -3.28, cz: 1.20, rx: 0.88, rz: 0.82, speed: 0.44, phase: 3.6, bobAmp: 0.09, scale: 0.84 },
  { cx: -3.8, cy: -4.70, cz: 0.80, rx: 1.20, rz: 1.00, speed: 0.35, phase: 4.35, bobAmp: 0.12, scale: 1.02 },
  { cx: -3.2, cy: -4.92, cz: 0.35, rx: 1.08, rz: 0.88, speed: 0.38, phase: 5.15, bobAmp: 0.10, scale: 0.90 },
];

function createSeaTurtleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Base muted olive-ochre carapace tone
    ctx.fillStyle = "#48482e";
    ctx.fillRect(0, 0, 512, 512);

    // Subtle cream-tan plastron strip on far left edge
    ctx.fillStyle = "#b7ad91";
    ctx.fillRect(0, 0, 82, 512);

    // Mottled olive-slate scaly flipper & head skin strip on right edge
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

    // Authentic green sea turtle radial keratin scutes across central carapace UV [90..395]
    const scuteCenters: Array<[number, number, number, number]> = [
      // Vertebral midline scutes
      [256, 120, 48, 36],
      [256, 200, 54, 42],
      [256, 288, 52, 42],
      [256, 372, 44, 34],
      // Costal lateral scutes (left & right)
      [172, 155, 52, 44],
      [340, 155, 52, 44],
      [162, 245, 58, 48],
      [350, 245, 58, 48],
      [174, 336, 52, 44],
      [338, 336, 52, 44],
    ];

    for (const [cx, cy, rx, ry] of scuteCenters) {
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry));
      grad.addColorStop(0.0, "#685936");
      grad.addColorStop(0.42, "#514a2c");
      grad.addColorStop(0.84, "#313624");
      grad.addColorStop(1.0, "#23281b");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fine radiating amber keratin sunburst streaks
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
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMantaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Deep oceanic charcoal-slate skin
    const base = ctx.createLinearGradient(0, 0, 0, 512);
    base.addColorStop(0.0, "#1c2731");
    base.addColorStop(0.6, "#222e39");
    base.addColorStop(1.0, "#18212a");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle characteristic pale reef-manta chevron shoulder markings on dorsal wings
    ctx.fillStyle = "rgba(156, 174, 186, 0.34)";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(256 + side * 26, 118);
      ctx.quadraticCurveTo(256 + side * 95, 132, 256 + side * 145, 212);
      ctx.quadraticCurveTo(256 + side * 78, 178, 256 + side * 28, 168);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle organic skin mottling across wings
    for (let i = 0; i < 60; i++) {
      const mx = 40 + ((i * 53) % 432);
      const my = 60 + ((i * 89) % 390);
      ctx.fillStyle = "rgba(14, 20, 26, 0.28)";
      ctx.beginPath();
      ctx.ellipse(mx, my, 6 + (i % 6), 4 + (i % 4), 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFishTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Countershaded pelagic silver-olive gradient (v=0 dorsal dark -> v=0.5 lateral sheen -> v=1 belly pale silver)
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, "#244352");
    grad.addColorStop(0.28, "#3e6b78");
    grad.addColorStop(0.52, "#7fa7ac");
    grad.addColorStop(0.76, "#b7c9cb");
    grad.addColorStop(1.0, "#d4dede");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle fusilier golden-olive lateral stripe
    ctx.fillStyle = "rgba(176, 178, 122, 0.30)";
    ctx.fillRect(0, 108, 256, 16);

    // Subtle dark eye iris near snout (u ~ 0.14)
    ctx.fillStyle = "#141d22";
    ctx.beginPath();
    ctx.arc(36, 98, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function prepareSwimAttribute(geometry: THREE.BufferGeometry) {
  const colorAttr = geometry.getAttribute("color");
  if (colorAttr) {
    geometry.setAttribute("aSwimMask", colorAttr);
    geometry.deleteAttribute("color");
  }
}

/**
 * Loads CC0 original marine life GLB (SeaTurtle, MantaRay, CoastalFish) and drives calm,
 * depth-appropriate background swimming with GPU deformation & coastal ocean lighting hooks.
 */
export class MarineLifeSystem {
  private readonly scene: THREE.Scene;
  private readonly oceanEnv: OceanEnvironment;

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];

  private turtleMesh: THREE.Mesh | null = null;
  private mantaMesh: THREE.Mesh | null = null;
  private fishSchool: THREE.InstancedMesh | null = null;

  private readonly dummyMatrix = new THREE.Matrix4();
  private readonly dummyPos = new THREE.Vector3();
  private readonly dummyLook = new THREE.Vector3();
  private readonly dummyQuat = new THREE.Quaternion();
  private readonly dummyScale = new THREE.Vector3();
  private readonly lookMatrix = new THREE.Matrix4();
  private readonly worldUp = new THREE.Vector3(0, 1, 0);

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
        // Non-fatal: diver and ocean continue cleanly if background marine life fails to load
      }
    );
  }

  private onLoaded(gltf: GLTF) {
    let turtleGeo: THREE.BufferGeometry | null = null;
    let mantaGeo: THREE.BufferGeometry | null = null;
    let fishGeo: THREE.BufferGeometry | null = null;

    gltf.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.name.includes("SeaTurtle")) {
          turtleGeo = mesh.geometry;
        } else if (mesh.name.includes("MantaRay")) {
          mantaGeo = mesh.geometry;
        } else if (mesh.name.includes("CoastalFish")) {
          fishGeo = mesh.geometry;
        }
      }
    });

    // 1. One Green Sea Turtle in shallow-to-mid background (~5.4m deep)
    if (turtleGeo) {
      const geo = turtleGeo as THREE.BufferGeometry;
      prepareSwimAttribute(geo);
      this.geometries.push(geo);

      const tex = createSeaTurtleTexture();
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.56,
        metalness: 0.04,
      });

      this.oceanEnv.applyUnderwaterShaderToMaterial(mat, {
        cacheKeySuffix: "turtle_swim",
        vertexCommon: "attribute vec4 aSwimMask;",
        vertexBeforeBegin: `
          // Figure-8 fore-flipper propulsion + subtle hind paddle balance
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

      this.turtleMesh = new THREE.Mesh(geo, mat);
      this.turtleMesh.scale.setScalar(1.06);
      this.scene.add(this.turtleMesh);
    }

    // 2. One Distant Manta Ray in mid-to-deep blue background (~12.4m deep)
    if (mantaGeo) {
      const geo = mantaGeo as THREE.BufferGeometry;
      prepareSwimAttribute(geo);
      this.geometries.push(geo);

      const tex = createMantaTexture();
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.62,
        metalness: 0.05,
      });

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

      this.mantaMesh = new THREE.Mesh(geo, mat);
      this.mantaMesh.scale.setScalar(1.12);
      this.scene.add(this.mantaMesh);
    }

    // 3. Small School of Coastal Fish in shallow sunlit water (~3.3m to ~5.0m deep)
    if (fishGeo) {
      const geo = fishGeo as THREE.BufferGeometry;
      prepareSwimAttribute(geo);
      this.geometries.push(geo);

      const tex = createFishTexture();
      this.textures.push(tex);
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.34,
        metalness: 0.14,
      });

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

      this.fishSchool = new THREE.InstancedMesh(geo, mat, FISH_COUNT);
      this.fishSchool.frustumCulled = false;
      this.scene.add(this.fishSchool);
    }

    this.isLoaded = true;
    this.update(0, true);
  }

  public update(dt: number, reducedMotion: boolean) {
    if (!this.isLoaded || this.isDisposed) return;
    if (!reducedMotion) {
      this.elapsedTime += dt;
    }

    // Offset initial time slightly so marine life is already naturally composed on frame 0
    const t = this.elapsedTime + 2.4;

    // 1. Update Sea Turtle trajectory (shallow/mid background curve, well behind diver & dive line)
    if (this.turtleMesh) {
      const ang = t * 0.14;
      const x = -3.85 + Math.cos(ang) * 0.95;
      const z = 0.45 + Math.sin(ang) * 1.95;
      const y = -5.05 + Math.sin(ang * 2.0 + 0.5) * 0.30;

      const angNext = ang + 0.04;
      const nx = -3.85 + Math.cos(angNext) * 0.95;
      const nz = 0.45 + Math.sin(angNext) * 1.95;
      const ny = -5.05 + Math.sin(angNext * 2.0 + 0.5) * 0.30;

      this.turtleMesh.position.set(x, y, z);
      this.dummyLook.set(nx, ny, nz);
      this.lookMatrix.lookAt(this.dummyLook, this.turtleMesh.position, this.worldUp);
      this.turtleMesh.quaternion.setFromRotationMatrix(this.lookMatrix);
      this.turtleMesh.rotateZ(Math.cos(ang) * 0.10);
    }

    // 2. Update Distant Manta Ray (deep background glide, clear at 10-15m ocean steps)
    if (this.mantaMesh) {
      const ang = t * 0.095 + 0.9;
      const x = -9.0 + Math.cos(ang) * 1.45;
      const z = 0.6 + Math.sin(ang) * 3.6;
      const y = -12.0 + Math.sin(ang * 2.0) * 0.50;

      const angNext = ang + 0.03;
      const nx = -9.0 + Math.cos(angNext) * 1.45;
      const nz = 0.6 + Math.sin(angNext) * 3.6;
      const ny = -12.0 + Math.sin(angNext * 2.0) * 0.50;

      this.mantaMesh.position.set(x, y, z);
      this.dummyLook.set(nx, ny, nz);
      this.lookMatrix.lookAt(this.dummyLook, this.mantaMesh.position, this.worldUp);
      this.mantaMesh.quaternion.setFromRotationMatrix(this.lookMatrix);
      // Subtle graceful banking roll into the wide turn
      this.mantaMesh.rotateZ(Math.cos(ang) * 0.16);
    }

    // 3. Update Coastal Fish School (loose natural orbits in shallow water)
    if (this.fishSchool) {
      for (let i = 0; i < FISH_COUNT; i++) {
        const o = FISH_ORBITS[i];
        const ang = t * o.speed + o.phase;
        const x = o.cx + Math.cos(ang) * o.rx;
        const z = o.cz + Math.sin(ang) * o.rz;
        const y = o.cy + Math.sin(ang * 1.5 + o.phase) * o.bobAmp;

        const angNext = ang + 0.05;
        const nx = o.cx + Math.cos(angNext) * o.rx;
        const nz = o.cz + Math.sin(angNext) * o.rz;
        const ny = o.cy + Math.sin(angNext * 1.5 + o.phase) * o.bobAmp;

        this.dummyPos.set(x, y, z);
        this.dummyLook.set(nx, ny, nz);
        this.lookMatrix.lookAt(this.dummyLook, this.dummyPos, this.worldUp);
        this.dummyQuat.setFromRotationMatrix(this.lookMatrix);
        this.dummyScale.setScalar(o.scale);
        this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
        this.fishSchool.setMatrixAt(i, this.dummyMatrix);
      }
      this.fishSchool.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose() {
    this.isDisposed = true;
    if (this.turtleMesh) {
      this.scene.remove(this.turtleMesh);
      this.turtleMesh = null;
    }
    if (this.mantaMesh) {
      this.scene.remove(this.mantaMesh);
      this.mantaMesh = null;
    }
    if (this.fishSchool) {
      this.scene.remove(this.fishSchool);
      this.fishSchool = null;
    }
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const tex of this.textures) tex.dispose();
  }
}
