import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OceanEnvironment, STEP_TARGET_DEPTHS, WATER_SURFACE_Y } from "./OceanEnvironment";
import { DiveBuoyRig } from "./DiveBuoyRig";
import { OceanParticlesSystem } from "./OceanParticlesSystem";
import { MarineLifeSystem, type NearbySpeciesKey } from "./MarineLifeSystem";

export type DiverClipName =
  | "SurfaceFloat"
  | "DuckDive"
  | "UnderwaterSwim"
  | "DeepDescent"
  | "RopeHoldEntry"
  | "RopeHoldIdle"
  | "UnderwaterAscent"
  | "AscentTurn"
  | "SurfaceReturn";

export interface FreediverSceneStatus {
  ready: boolean;
  webglSupported: boolean;
  error: string | null;
  activeClip: DiverClipName | null;
  loadedClips: DiverClipName[];
  boneCount: number;
  triangleCount: number;
}

export interface FreediverTelemetry {
  depthMeters: number;
  targetDepthMeters: number;
  visibilityMeters: number | null;
  activeClip: DiverClipName | null;
  nearbySpecies: NearbySpeciesKey | null;
  stepIndex: number;
  direction: 1 | -1;
  isFinalHold: boolean;
}

export interface DiverScreenAnchor {
  x: number;
  y: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  visible: boolean;
}

export interface FreediverSceneOptions {
  container: HTMLElement;
  modelUrl?: string;
  dracoPath?: string;
  initialStepIndex: number;
  initialFinalHold?: boolean;
  initialDarkMode?: boolean;
  reducedMotion: boolean;
  onStatusChange?: (status: FreediverSceneStatus) => void;
  onTelemetry?: (telemetry: FreediverTelemetry) => void;
  onScreenAnchor?: (anchor: DiverScreenAnchor) => void;
  onFinalHoldSettled?: () => void;
}

interface CameraGoal {
  offset: THREE.Vector3;
  lookShift: THREE.Vector3;
  fov: number;
  rightShift: number;
  mobileYShift: number;
}

const CAMERA_GOALS: Record<DiverClipName, CameraGoal> = {
  SurfaceFloat: {
    offset: new THREE.Vector3(3.52, 0.82, 0.86),
    lookShift: new THREE.Vector3(0, 0.02, 0.02),
    fov: 36.5,
    rightShift: 0.70,
    mobileYShift: 0.44,
  },
  DuckDive: {
    offset: new THREE.Vector3(3.78, 0.34, 0.78),
    lookShift: new THREE.Vector3(0, 0.02, 0.0),
    fov: 37.0,
    rightShift: 0.82,
    mobileYShift: 0.44,
  },
  UnderwaterSwim: {
    offset: new THREE.Vector3(3.92, 0.14, 0.74),
    lookShift: new THREE.Vector3(0, 0.14, -0.02),
    fov: 37.5,
    rightShift: 0.88,
    mobileYShift: 0.44,
  },
  DeepDescent: {
    offset: new THREE.Vector3(3.98, -0.22, 0.74),
    lookShift: new THREE.Vector3(0, 0.16, -0.02),
    fov: 38.0,
    rightShift: 0.90,
    mobileYShift: 0.44,
  },
  RopeHoldEntry: {
    offset: new THREE.Vector3(4.58, -0.12, 0.84),
    lookShift: new THREE.Vector3(0, -0.26, 0.06),
    fov: 38.5,
    rightShift: 1.24,
    mobileYShift: 0.46,
  },
  RopeHoldIdle: {
    offset: new THREE.Vector3(4.65, -0.18, 0.86),
    lookShift: new THREE.Vector3(0, -0.34, 0.08),
    fov: 38.5,
    rightShift: 1.30,
    mobileYShift: 0.46,
  },
  UnderwaterAscent: {
    offset: new THREE.Vector3(3.94, 0.28, 0.82),
    lookShift: new THREE.Vector3(0, 0.08, 0.02),
    fov: 37.5,
    rightShift: 0.88,
    mobileYShift: 0.44,
  },
  AscentTurn: {
    offset: new THREE.Vector3(3.92, 0.14, 0.78),
    lookShift: new THREE.Vector3(0, 0.10, 0.0),
    fov: 37.5,
    rightShift: 0.88,
    mobileYShift: 0.44,
  },
  SurfaceReturn: {
    offset: new THREE.Vector3(3.52, 0.64, 0.86),
    lookShift: new THREE.Vector3(0, 0.04, 0.06),
    fov: 36.5,
    rightShift: 0.72,
    mobileYShift: 0.44,
  },
};

const MIN_CAMERA_DIVER_DIST = 2.45;
const WAVE_CLEAR_HALF_BAND = 0.072;

const ROPE_GRIP_LOCAL_Z = 0.44;
const ROPE_HOLD_YAW_RAD = 0.52;

const REDUCED_MOTION_NORM_TIME: Record<DiverClipName, number> = {
  SurfaceFloat: 0.0,
  DuckDive: 0.56,
  UnderwaterSwim: 0.35,
  DeepDescent: 0.15,
  RopeHoldEntry: 0.58,
  RopeHoldIdle: 0.0,
  UnderwaterAscent: 0.35,
  AscentTurn: 0.55,
  SurfaceReturn: 0.45,
};

function createCoastalEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x165a6b);

  const skyPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({ color: 0xcfe8f0, side: THREE.DoubleSide })
  );
  skyPanel.position.set(0, 6, 0);
  skyPanel.rotation.x = Math.PI * 0.5;
  envScene.add(skyPanel);

  const seaPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({ color: 0x0b394d, side: THREE.DoubleSide })
  );
  seaPanel.position.set(0, -6, 0);
  seaPanel.rotation.x = -Math.PI * 0.5;
  envScene.add(seaPanel);

  const rimPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 8),
    new THREE.MeshBasicMaterial({ color: 0x7bc2d4, side: THREE.DoubleSide })
  );
  rimPanel.position.set(-5, 1.5, -4);
  rimPanel.lookAt(0, 0, 0);
  envScene.add(rimPanel);

  const target = pmrem.fromScene(envScene, 0.04);

  skyPanel.geometry.dispose();
  (skyPanel.material as THREE.Material).dispose();
  seaPanel.geometry.dispose();
  (seaPanel.material as THREE.Material).dispose();
  rimPanel.geometry.dispose();
  (rimPanel.material as THREE.Material).dispose();
  pmrem.dispose();

  return target.texture;
}

function isWebGLAvailable(): boolean {
  try {
    const testCanvas = document.createElement("canvas");
    const gl =
      testCanvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      testCanvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
    return Boolean(gl);
  } catch {
    return false;
  }
}

export class FreediverSceneController {
  private readonly container: HTMLElement;
  private readonly onStatusChange?: (status: FreediverSceneStatus) => void;
  private readonly onTelemetry?: (telemetry: FreediverTelemetry) => void;
  private readonly onScreenAnchor?: (anchor: DiverScreenAnchor) => void;
  private readonly onFinalHoldSettled?: () => void;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private envTexture: THREE.Texture | null = null;
  private oceanEnv: OceanEnvironment | null = null;
  private diveBuoyRig: DiveBuoyRig | null = null;
  private particlesSystem: OceanParticlesSystem | null = null;
  private marineLife: MarineLifeSystem | null = null;
  private modelRoot: THREE.Group | null = null;
  private trackedBone: THREE.Object3D | null = null;
  private diverBoundBones: THREE.Object3D[] = [];
  private mixer: THREE.AnimationMixer | null = null;
  private actions = new Map<DiverClipName, THREE.AnimationAction>();
  private activeAction: THREE.AnimationAction | null = null;
  private activeClipName: DiverClipName | null = null;

  private dracoLoader: DRACOLoader | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private isHidden = false;
  private isDisposed = false;

  private currentStepIndex: number;
  private currentDirection: 1 | -1 = 1;
  private reducedMotion: boolean;
  private initialDarkMode = false;
  private pendingFollowUp: "toSwim" | "toFloat" | "toAscent" | null = null;
  private isFinalHold = false;
  private pendingFinalSettle = false;
  private ropeAnchorBlend = 0;
  private currentDepth = 0;
  private targetDepth = 0;
  private lastTelemetry: FreediverTelemetry | null = null;

  // Reusable scratch math objects (zero allocations inside rAF)
  private readonly smoothedBonePos = new THREE.Vector3();
  private readonly rawBonePos = new THREE.Vector3();
  private readonly projectedAnchor = new THREE.Vector3();
  private readonly projectedBone = new THREE.Vector3();
  private readonly boneWorldScratch = new THREE.Vector3();
  private lastAnchorX = -9999;
  private lastAnchorY = -9999;
  private lastAnchorMinX = -9999;
  private lastAnchorMaxX = -9999;
  private lastAnchorMinY = -9999;
  private lastAnchorMaxY = -9999;
  private lastAnchorVisible = false;
  private readonly smoothedOffset = new THREE.Vector3(3.52, 0.82, 0.86);
  private readonly smoothedLookShift = new THREE.Vector3(0, 0.02, 0.02);
  private readonly cameraTargetPos = new THREE.Vector3();
  private readonly lookTargetPos = new THREE.Vector3();
  private readonly smoothedLookPos = new THREE.Vector3();
  private readonly rightVec = new THREE.Vector3();
  private readonly clearanceVec = new THREE.Vector3();
  private readonly targetQuat = new THREE.Quaternion();
  private readonly targetLookMat = new THREE.Matrix4();
  private readonly worldUp = new THREE.Vector3(0, 1, 0);
  private readonly ropeAnchorXZ = new THREE.Vector2();
  private smoothedRightShift = 0.70;
  private smoothedMobileYShift = 0.44;
  private smoothedFov = 36.5;
  private hasInitializedCamera = false;

  private status: FreediverSceneStatus = {
    ready: false,
    webglSupported: true,
    error: null,
    activeClip: null,
    loadedClips: [],
    boneCount: 0,
    triangleCount: 0,
  };

  private readonly handleVisibilityChange = () => {
    this.isHidden = document.hidden;
    if (!this.isHidden) {
      this.lastTimestamp = performance.now();
    }
  };

  private readonly handleContextLost = (e: Event) => {
    e.preventDefault();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.emitStatus({
      ready: false,
      error: "WebGL context lost",
    });
  };

  private readonly handleContextRestored = () => {
    if (this.isDisposed) return;
    this.lastTimestamp = performance.now();
    this.emitStatus({ ready: true, error: null });
    this.startLoop();
  };

  private readonly handleMixerFinished = (event: { action: THREE.AnimationAction }) => {
    if (this.isDisposed || this.reducedMotion) return;
    // Ignore stale completion events from faded-out one-shot clips during rapid navigation
    if (event.action !== this.activeAction) return;

    const ropeEntryAction = this.actions.get("RopeHoldEntry");
    if (ropeEntryAction && event.action === ropeEntryAction && this.isFinalHold) {
      this.crossfadeTo("RopeHoldIdle", 0.24, THREE.LoopRepeat, 1.0);
      if (this.pendingFinalSettle) {
        this.pendingFinalSettle = false;
        this.onFinalHoldSettled?.();
      }
      return;
    }

    const ascentTurnAction = this.actions.get("AscentTurn");
    if (ascentTurnAction && event.action === ascentTurnAction) {
      if (this.pendingFollowUp === "toAscent" && (this.currentStepIndex === 1 || this.currentStepIndex === 2)) {
        this.pendingFollowUp = null;
        this.crossfadeTo("UnderwaterAscent", 0.38, THREE.LoopRepeat, 1.0);
      }
      return;
    }

    const surfaceReturnAction = this.actions.get("SurfaceReturn");
    if (surfaceReturnAction && event.action === surfaceReturnAction) {
      if (this.pendingFollowUp === "toFloat" && this.currentStepIndex === 0) {
        this.pendingFollowUp = null;
        this.crossfadeTo("SurfaceFloat", 0.40, THREE.LoopRepeat, 1.0);
      }
      return;
    }

    const duckAction = this.actions.get("DuckDive");
    if (!duckAction || event.action !== duckAction) return;

    if (this.pendingFollowUp === "toSwim" && this.currentStepIndex === 1) {
      this.pendingFollowUp = null;
      this.crossfadeTo("UnderwaterSwim", 0.48, THREE.LoopRepeat, 1.0);
    }
  };

  constructor(options: FreediverSceneOptions) {
    this.container = options.container;
    this.currentStepIndex = options.initialStepIndex;
    this.isFinalHold = Boolean(options.initialFinalHold);
    this.initialDarkMode = Boolean(options.initialDarkMode);
    this.currentDepth = STEP_TARGET_DEPTHS[THREE.MathUtils.clamp(options.initialStepIndex, 0, 3)] ?? 0;
    this.targetDepth = this.currentDepth;
    this.reducedMotion = options.reducedMotion;
    this.onStatusChange = options.onStatusChange;
    this.onTelemetry = options.onTelemetry;
    this.onScreenAnchor = options.onScreenAnchor;
    this.onFinalHoldSettled = options.onFinalHoldSettled;

    if (!isWebGLAvailable()) {
      this.emitStatus({
        ready: false,
        webglSupported: false,
        error: "WebGL is unavailable on this device",
      });
      return;
    }

    try {
      this.initThree(options.modelUrl ?? "/models/freediver.glb", options.dracoPath ?? "/draco/");
    } catch (err) {
      this.emitStatus({
        ready: false,
        webglSupported: false,
        error: err instanceof Error ? err.message : "Failed to initialize 3D scene",
      });
    }
  }

  private emitStatus(patch: Partial<FreediverSceneStatus>) {
    this.status = { ...this.status, ...patch };
    this.onStatusChange?.(this.status);
    this.maybeEmitTelemetry(true);
  }

  private maybeEmitTelemetry(force = false) {
    if (!this.onTelemetry || this.isDisposed) return;

    const depthMeters = Math.round(Math.max(0, this.currentDepth) * 10) / 10;
    const isAboveSurface =
      (!this.camera || this.camera.position.y > WATER_SURFACE_Y - 0.02) && depthMeters < 0.25;
    const visibilityMeters = isAboveSurface
      ? null
      : Math.round(
          THREE.MathUtils.clamp(0.88 / Math.max(0.015, this.oceanEnv?.getFogDensity() ?? 0.03), 8, 45)
        );
    const nearbySpecies =
      depthMeters >= 1.25
        ? (this.marineLife?.getNearbySpecies(this.smoothedBonePos.y, depthMeters) ?? null)
        : null;

    const prev = this.lastTelemetry;
    if (
      !force &&
      prev &&
      Math.abs(depthMeters - prev.depthMeters) < 0.1 &&
      prev.targetDepthMeters === this.targetDepth &&
      prev.visibilityMeters === visibilityMeters &&
      prev.activeClip === this.activeClipName &&
      prev.nearbySpecies === nearbySpecies &&
      prev.stepIndex === this.currentStepIndex &&
      prev.direction === this.currentDirection &&
      prev.isFinalHold === this.isFinalHold
    ) {
      return;
    }

    const next: FreediverTelemetry = {
      depthMeters,
      targetDepthMeters: this.targetDepth,
      visibilityMeters,
      activeClip: this.activeClipName,
      nearbySpecies,
      stepIndex: this.currentStepIndex,
      direction: this.currentDirection,
      isFinalHold: this.isFinalHold,
    };
    this.lastTelemetry = next;
    this.onTelemetry(next);
  }

  private maybeEmitScreenAnchor(force = false) {
    if (!this.onScreenAnchor || this.isDisposed) return;

    if (!this.camera || !this.renderer || !this.modelRoot || !this.status.ready) {
      if (this.lastAnchorVisible || force) {
        this.lastAnchorVisible = false;
        this.onScreenAnchor({
          x: 0,
          y: 0,
          minX: 0,
          maxX: 0,
          minY: 0,
          maxY: 0,
          visible: false,
        });
      }
      return;
    }

    const width = this.container.clientWidth || this.renderer.domElement.clientWidth || 1;
    const height = this.container.clientHeight || this.renderer.domElement.clientHeight || 1;
    this.projectedAnchor.copy(this.smoothedBonePos).project(this.camera);

    const visible = this.projectedAnchor.z >= -1 && this.projectedAnchor.z <= 1;
    const px = (this.projectedAnchor.x * 0.5 + 0.5) * width;
    const py = (-this.projectedAnchor.y * 0.5 + 0.5) * height;

    if (!visible) {
      if (this.lastAnchorVisible || force) {
        this.lastAnchorVisible = false;
        this.onScreenAnchor({
          x: px,
          y: py,
          minX: px,
          maxX: px,
          minY: py,
          maxY: py,
          visible: false,
        });
      }
      return;
    }

    let minX = px;
    let maxX = px;
    let minY = py;
    let maxY = py;
    for (let i = 0; i < this.diverBoundBones.length; i++) {
      this.diverBoundBones[i].getWorldPosition(this.boneWorldScratch);
      this.projectedBone.copy(this.boneWorldScratch).project(this.camera);
      if (this.projectedBone.z >= -1 && this.projectedBone.z <= 1) {
        const bx = (this.projectedBone.x * 0.5 + 0.5) * width;
        const by = (-this.projectedBone.y * 0.5 + 0.5) * height;
        if (bx < minX) minX = bx;
        if (bx > maxX) maxX = bx;
        if (by < minY) minY = by;
        if (by > maxY) maxY = by;
      }
    }

    // Pad anatomical joint centers slightly for wetsuit, shoulders & fin width
    const padX = width >= 768 ? 32 : 20;
    const padY = width >= 768 ? 28 : 18;
    minX -= padX;
    maxX += padX;
    minY -= padY;
    maxY += padY;

    if (
      force ||
      !this.lastAnchorVisible ||
      Math.abs(px - this.lastAnchorX) >= 0.25 ||
      Math.abs(py - this.lastAnchorY) >= 0.25 ||
      Math.abs(minX - this.lastAnchorMinX) >= 0.5 ||
      Math.abs(maxX - this.lastAnchorMaxX) >= 0.5 ||
      Math.abs(minY - this.lastAnchorMinY) >= 0.5 ||
      Math.abs(maxY - this.lastAnchorMaxY) >= 0.5
    ) {
      this.lastAnchorX = px;
      this.lastAnchorY = py;
      this.lastAnchorMinX = minX;
      this.lastAnchorMaxX = maxX;
      this.lastAnchorMinY = minY;
      this.lastAnchorMaxY = maxY;
      this.lastAnchorVisible = true;
      this.onScreenAnchor({ x: px, y: py, minX, maxX, minY, maxY, visible: true });
    }
  }

  private initThree(modelUrl: string, dracoPath: string) {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    const isCompact = width < 768;
    const maxDpr = isCompact ? 1.5 : 2;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";

    renderer.domElement.addEventListener("webglcontextlost", this.handleContextLost, false);
    renderer.domElement.addEventListener("webglcontextrestored", this.handleContextRestored, false);

    this.container.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new THREE.Scene();
    this.scene = scene;

    this.envTexture = createCoastalEnvironment(renderer);
    scene.environment = this.envTexture;
    scene.environmentIntensity = 0.78;

    const camera = new THREE.PerspectiveCamera(36.5, width / height, 0.08, 120);
    camera.position.set(3.52, 0.82 - this.currentDepth, 0.86);
    this.camera = camera;

    this.oceanEnv = new OceanEnvironment(scene, this.initialDarkMode);
    this.oceanEnv.update(0, camera, this.currentDepth, this.reducedMotion);

    this.diveBuoyRig = new DiveBuoyRig(scene, this.oceanEnv);
    this.diveBuoyRig.update(0, camera.position.x, camera.position.z, this.reducedMotion);

    const effectiveDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.particlesSystem = new OceanParticlesSystem(scene, this.oceanEnv, effectiveDpr);
    this.marineLife = new MarineLifeSystem(scene, this.oceanEnv);

    // Resize & visibility listeners
    this.resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || !this.renderer || !this.camera) return;
      const w = Math.max(1, entry.contentRect.width);
      const h = Math.max(1, entry.contentRect.height);
      const nextMaxDpr = w < 768 ? 1.5 : 2;
      const nextDpr = Math.min(window.devicePixelRatio || 1, nextMaxDpr);
      this.renderer.setPixelRatio(nextDpr);
      this.particlesSystem?.setPixelRatio(nextDpr);
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.maybeEmitScreenAnchor(true);
    });
    this.resizeObserver.observe(this.container);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);

    // Load Stage 2 GLB using local Draco decoder in /public/draco/
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(dracoPath);
    dracoLoader.preload();
    this.dracoLoader = dracoLoader;

    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);

    loader.load(
      modelUrl,
      (gltf) => {
        if (this.isDisposed) return;
        this.onGltfLoaded(gltf);
      },
      undefined,
      (error) => {
        if (this.isDisposed) return;
        this.emitStatus({
          ready: false,
          error: error instanceof Error ? error.message : "Failed to load freediver model",
        });
      }
    );
  }

  private onGltfLoaded(gltf: GLTF) {
    if (!this.scene) return;

    const root = gltf.scene;
    let totalTris = 0;
    const boneSet = new Set<THREE.Bone>();

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        // Skinned bounding spheres from bind pose can clip during 90° duck dives
        mesh.frustumCulled = false;

        if (mesh.geometry) {
          const index = mesh.geometry.getIndex();
          const pos = mesh.geometry.getAttribute("position");
          if (index) {
            totalTris += Math.round(index.count / 3);
          } else if (pos) {
            totalTris += Math.round(pos.count / 3);
          }
        }

        if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
          const sm = mesh as THREE.SkinnedMesh;
          sm.skeleton?.bones.forEach((b) => boneSet.add(b));
        }

        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((mat) => {
          if (!mat) return;
          this.oceanEnv?.applyUnderwaterShaderToMaterial(mat);
          if ("depthWrite" in mat && mat.transparent) {
            mat.depthWrite = false;
            mesh.renderOrder = 3;
          }
        });
      }
    });

    root.position.y = -this.currentDepth;
    this.scene.add(root);
    this.modelRoot = root;

    // Track chest/spine bone for steady, centered camera following across poses
    this.trackedBone =
      root.getObjectByName("spine_02") ??
      root.getObjectByName("pelvis") ??
      root;

    const boundBoneNames = [
      "head",
      "spine_02",
      "pelvis",
      "upperarm_l",
      "upperarm_r",
      "hand_l",
      "hand_r",
      "thigh_l",
      "thigh_r",
      "foot_l",
      "foot_r",
      "fin_blade_03_l",
      "fin_blade_03_r",
    ];
    this.diverBoundBones = [];
    for (const name of boundBoneNames) {
      const bone = root.getObjectByName(name);
      if (bone) this.diverBoundBones.push(bone);
    }

    this.particlesSystem?.setDiverBones(
      root.getObjectByName("fin_blade_03_l") ?? root.getObjectByName("foot_l") ?? null,
      root.getObjectByName("fin_blade_03_r") ?? root.getObjectByName("foot_r") ?? null,
      root.getObjectByName("spine_03") ?? this.trackedBone,
      root.getObjectByName("head") ?? null
    );

    const mixer = new THREE.AnimationMixer(root);
    mixer.addEventListener("finished", this.handleMixerFinished);
    this.mixer = mixer;

    const expectedClips: DiverClipName[] = [
      "SurfaceFloat",
      "DuckDive",
      "UnderwaterSwim",
      "DeepDescent",
      "RopeHoldEntry",
      "RopeHoldIdle",
      "UnderwaterAscent",
      "AscentTurn",
      "SurfaceReturn",
    ];
    const loadedClips: DiverClipName[] = [];

    for (const clipName of expectedClips) {
      const clip = THREE.AnimationClip.findByName(gltf.animations, clipName);
      if (clip) {
        const action = mixer.clipAction(clip);
        this.actions.set(clipName, action);
        loadedClips.push(clipName);
      }
    }

    this.applyStepPoseOrClip(this.currentStepIndex, 1, true);
    if (this.isFinalHold) {
      this.ropeAnchorBlend = 1;
      this.crossfadeTo("RopeHoldIdle", 0.05, THREE.LoopRepeat, 1.0);
      this.syncModelRootPoseTransform(true);
      if (this.pendingFinalSettle) {
        this.pendingFinalSettle = false;
        this.onFinalHoldSettled?.();
      }
    }

    this.emitStatus({
      ready: true,
      error: null,
      loadedClips,
      boneCount: boneSet.size,
      triangleCount: totalTris,
      activeClip: this.activeClipName,
    });
    this.maybeEmitTelemetry(true);

    this.lastTimestamp = performance.now();
    this.startLoop();
  }

  public setFinalHold(active: boolean) {
    if (this.isDisposed) return;
    // Guard: clicking "Continue to Account" while already holding the rope must never re-trigger RopeHoldEntry
    if (active === this.isFinalHold) return;

    this.isFinalHold = active;
    if (active) {
      this.pendingFollowUp = null;
      this.currentStepIndex = 3;
      this.targetDepth = STEP_TARGET_DEPTHS[3];

      if (!this.mixer || this.actions.size === 0) return;

      if (this.reducedMotion) {
        this.currentDepth = this.targetDepth;
        this.ropeAnchorBlend = 1;
        this.applyReducedMotionPose("RopeHoldIdle");
        this.pendingFinalSettle = false;
        this.onFinalHoldSettled?.();
        return;
      }

      if (this.actions.has("RopeHoldEntry")) {
        this.pendingFinalSettle = true;
        this.crossfadeTo("RopeHoldEntry", 0.34, THREE.LoopOnce, 1.0, 0);
      } else {
        this.pendingFinalSettle = false;
        this.onFinalHoldSettled?.();
      }
      this.maybeEmitTelemetry(true);
      return;
    }

    // Releasing rope when navigating back to Step 4 or earlier steps
    this.pendingFinalSettle = false;
    if (!this.mixer || this.actions.size === 0) return;
    this.applyStepPoseOrClip(this.currentStepIndex, -1, false);
    this.maybeEmitTelemetry(true);
  }

  public setStep(stepIndex: number, direction: 1 | -1) {
    if (this.isDisposed) return;
    if (this.isFinalHold && stepIndex === 3) return;
    if (this.isFinalHold && stepIndex < 3) {
      this.isFinalHold = false;
      this.pendingFinalSettle = false;
    }
    if (stepIndex === this.currentStepIndex && this.activeAction && !this.isFinalHold) return;
    this.currentStepIndex = stepIndex;
    this.currentDirection = direction;
    this.targetDepth = STEP_TARGET_DEPTHS[THREE.MathUtils.clamp(stepIndex, 0, 3)] ?? 0;
    if (this.reducedMotion) {
      this.currentDepth = this.targetDepth;
      this.syncModelRootPoseTransform(true);
    }
    if (!this.mixer || this.actions.size === 0) return;

    this.applyStepPoseOrClip(stepIndex, direction, false);
    this.maybeEmitTelemetry(true);
  }

  public setDarkMode(isDark: boolean) {
    if (this.isDisposed || !this.oceanEnv) return;
    this.oceanEnv.setDarkMode(isDark, this.reducedMotion);
    if (this.reducedMotion && this.camera) {
      const envDepth = this.getEffectiveEnvironmentDepth();
      this.oceanEnv.update(0, this.camera, envDepth, true);
      this.renderOnce();
    }
  }

  public setReducedMotion(reduced: boolean) {
    if (this.reducedMotion === reduced) return;
    this.reducedMotion = reduced;
    if (reduced) {
      this.currentDepth = this.targetDepth;
      if (this.isFinalHold) {
        this.ropeAnchorBlend = 1;
        this.applyReducedMotionPose("RopeHoldIdle");
        if (this.pendingFinalSettle) {
          this.pendingFinalSettle = false;
          this.onFinalHoldSettled?.();
        }
        return;
      }
      this.syncModelRootPoseTransform(true);
    }
    if (!this.mixer || this.actions.size === 0) return;
    if (this.isFinalHold) {
      this.crossfadeTo("RopeHoldIdle", 0.25, THREE.LoopRepeat, 1.0);
      return;
    }
    this.applyStepPoseOrClip(this.currentStepIndex, this.currentDirection, true);
  }

  /** Direct clip preview utility for verification & future transitions */
  public playClip(clipName: DiverClipName) {
    if (this.isDisposed || !this.mixer) return;
    this.pendingFollowUp = null;
    if (
      clipName === "DuckDive" ||
      clipName === "RopeHoldEntry" ||
      clipName === "AscentTurn" ||
      clipName === "SurfaceReturn"
    ) {
      this.crossfadeTo(clipName, 0.35, THREE.LoopOnce, 1.0, 0);
    } else {
      this.crossfadeTo(clipName, 0.45, THREE.LoopRepeat, 1.0, 0);
    }
  }

  private applyStepPoseOrClip(stepIndex: number, direction: 1 | -1, immediate: boolean) {
    if (this.reducedMotion) {
      this.pendingFollowUp = null;
      const staticClip: DiverClipName = this.isFinalHold
        ? "RopeHoldIdle"
        : stepIndex === 0
          ? "SurfaceFloat"
          : direction === -1 && (stepIndex === 1 || stepIndex === 2)
            ? "UnderwaterAscent"
            : stepIndex === 1
              ? "DuckDive"
              : stepIndex === 2
                ? "UnderwaterSwim"
                : "DeepDescent";
      this.applyReducedMotionPose(staticClip);
      return;
    }

    const fade = immediate ? 0.05 : 0.46;

    // 1. Step 1 (Surface)
    if (stepIndex === 0) {
      if (!immediate && direction === -1) {
        if (this.activeClipName === "SurfaceFloat" || this.activeClipName === "SurfaceReturn") {
          return;
        }
        // Always ascend forward onto the surface via SurfaceReturn -> SurfaceFloat (never reverse DuckDive)
        if (this.actions.has("SurfaceReturn")) {
          this.pendingFollowUp = "toFloat";
          this.crossfadeTo("SurfaceReturn", 0.46, THREE.LoopOnce, 1.05, 0);
          return;
        }
      }
      this.pendingFollowUp = null;
      this.crossfadeTo("SurfaceFloat", fade, THREE.LoopRepeat, 1.0);
      return;
    }

    // 2. Step 2 (Shallow water: ~4.2m)
    if (stepIndex === 1) {
      if (direction === 1 && !immediate) {
        this.pendingFollowUp = "toSwim";
        this.crossfadeTo("DuckDive", 0.35, THREE.LoopOnce, 1.15, 0);
        return;
      }

      if (direction === -1 && !immediate) {
        // Continue climbing smoothly if already in active ascent
        if (this.activeClipName === "UnderwaterAscent" || this.activeClipName === "AscentTurn") {
          return;
        }
        // If releasing directly from upright RopeHold, crossfade cleanly straight into UnderwaterAscent
        if (this.activeClipName === "RopeHoldIdle" || this.activeClipName === "RopeHoldEntry") {
          this.pendingFollowUp = null;
          this.crossfadeTo("UnderwaterAscent", 0.54, THREE.LoopRepeat, 1.0);
          return;
        }
        // From head-down swim/descent -> smooth U-turn upward into UnderwaterAscent
        if (this.actions.has("AscentTurn") && this.actions.has("UnderwaterAscent")) {
          this.pendingFollowUp = "toAscent";
          this.crossfadeTo("AscentTurn", 0.42, THREE.LoopOnce, 1.12, 0);
          return;
        }
      }

      this.pendingFollowUp = null;
      this.crossfadeTo("UnderwaterSwim", fade, THREE.LoopRepeat, 1.0);
      return;
    }

    // 3. Step 3 (Mid ocean: ~9.2m)
    if (stepIndex === 2) {
      if (direction === -1 && !immediate) {
        if (this.activeClipName === "UnderwaterAscent" || this.activeClipName === "AscentTurn") {
          return;
        }
        if (this.activeClipName === "RopeHoldIdle" || this.activeClipName === "RopeHoldEntry") {
          this.pendingFollowUp = null;
          this.crossfadeTo("UnderwaterAscent", 0.54, THREE.LoopRepeat, 1.0);
          return;
        }
        if (this.actions.has("AscentTurn") && this.actions.has("UnderwaterAscent")) {
          this.pendingFollowUp = "toAscent";
          this.crossfadeTo("AscentTurn", 0.42, THREE.LoopOnce, 1.12, 0);
          return;
        }
        this.pendingFollowUp = null;
        this.crossfadeTo("UnderwaterAscent", 0.54, THREE.LoopRepeat, 1.0);
        return;
      }

      this.pendingFollowUp = null;
      this.crossfadeTo("UnderwaterSwim", fade, THREE.LoopRepeat, 1.0);
      return;
    }

    // 4. Step 4 (Deep water: ~15.5m)
    this.pendingFollowUp = null;
    this.crossfadeTo("DeepDescent", 0.54, THREE.LoopRepeat, 1.0);
  }

  private crossfadeTo(
    clipName: DiverClipName,
    durationSec: number,
    loopMode: THREE.AnimationActionLoopStyles,
    timeScale: number,
    startTime?: number
  ) {
    const nextAction = this.actions.get(clipName);
    if (!nextAction) return;

    // Ensure at most two clips blend at once if user skips steps rapidly
    this.actions.forEach((action) => {
      if (action !== nextAction && action !== this.activeAction) {
        action.stop();
      }
    });

    if (nextAction !== this.activeAction) {
      nextAction.reset();
    }
    nextAction.enabled = true;
    nextAction.paused = false;
    nextAction.setLoop(loopMode, loopMode === THREE.LoopOnce ? 1 : Infinity);
    nextAction.clampWhenFinished = loopMode === THREE.LoopOnce;
    nextAction.setEffectiveTimeScale(timeScale);
    nextAction.setEffectiveWeight(1.0);

    if (startTime !== undefined) {
      nextAction.time = startTime;
    }

    nextAction.play();

    if (this.activeAction && this.activeAction !== nextAction) {
      if (durationSec <= 0.05) {
        this.activeAction.stop();
      } else {
        this.activeAction.crossFadeTo(nextAction, durationSec, false);
      }
    }

    this.activeAction = nextAction;
    this.activeClipName = clipName;
    this.emitStatus({ activeClip: clipName });
  }

  private updateDepthProgression(dt: number) {
    if (this.reducedMotion) {
      this.currentDepth = this.targetDepth;
      return;
    }

    let rate = 1.65;
    if (this.activeClipName === "DuckDive") {
      const action = this.actions.get("DuckDive");
      const dur = action ? Math.max(0.01, action.getClip().duration) : 3.0;
      const norm = action ? THREE.MathUtils.clamp(action.time / dur, 0, 1) : 0.5;
      // Gentle surface entry during initial head bend, then natural swimming descent once vertical
      rate = norm < 0.34 ? 0.68 : 2.15;
    } else if (this.activeClipName === "AscentTurn") {
      const action = this.actions.get("AscentTurn");
      const dur = action ? Math.max(0.01, action.getClip().duration) : 2.2;
      const norm = action ? THREE.MathUtils.clamp(action.time / dur, 0, 1) : 0.5;
      // Complete curved turn at depth smoothly before kicking upward toward next zone
      rate = norm < 0.50 ? 0.72 : 1.90;
    } else if (this.activeClipName === "SurfaceReturn") {
      rate = 2.05;
    } else if (this.activeClipName === "RopeHoldEntry" || this.activeClipName === "RopeHoldIdle") {
      rate = 1.45;
    }

    const depthAlpha = 1 - Math.exp(-rate * dt);
    this.currentDepth += (this.targetDepth - this.currentDepth) * depthAlpha;
  }

  private getEffectiveEnvironmentDepth(): number {
    const boneSubDepth = Math.max(0, WATER_SURFACE_Y - this.rawBonePos.y);
    const camSubDepth = this.camera ? Math.max(0, WATER_SURFACE_Y - this.camera.position.y) : this.currentDepth;
    return THREE.MathUtils.clamp(this.currentDepth * 0.52 + boneSubDepth * 0.28 + camSubDepth * 0.20, 0, 17.0);
  }

  private updateCamera(dt: number, snap = false) {
    if (!this.camera || !this.trackedBone || !this.modelRoot) return;

    this.modelRoot.updateMatrixWorld(true);
    this.trackedBone.getWorldPosition(this.rawBonePos);

    const clipKey: DiverClipName = this.activeClipName ?? "SurfaceFloat";
    const goal = CAMERA_GOALS[clipKey];

    const posAlpha = snap ? 1 : 1 - Math.exp(-4.6 * Math.min(dt, 0.1));
    const goalAlpha = snap ? 1 : 1 - Math.exp(-3.4 * Math.min(dt, 0.1));
    const rotAlpha = snap ? 1 : 1 - Math.exp(-5.4 * Math.min(dt, 0.1));

    if (!this.hasInitializedCamera) {
      this.smoothedOffset.copy(goal.offset);
      this.smoothedLookShift.copy(goal.lookShift);
      this.smoothedRightShift = goal.rightShift;
      this.smoothedMobileYShift = goal.mobileYShift;
      this.smoothedFov = goal.fov;

      this.smoothedBonePos.copy(this.rawBonePos);
      this.smoothedLookPos.copy(this.rawBonePos).add(this.smoothedLookShift);
      this.camera.position.copy(this.rawBonePos).add(this.smoothedOffset);
      this.hasInitializedCamera = true;
    } else {
      this.smoothedOffset.lerp(goal.offset, goalAlpha);
      this.smoothedLookShift.lerp(goal.lookShift, goalAlpha);
      this.smoothedRightShift += (goal.rightShift - this.smoothedRightShift) * goalAlpha;
      this.smoothedMobileYShift += (goal.mobileYShift - this.smoothedMobileYShift) * goalAlpha;
      this.smoothedFov += (goal.fov - this.smoothedFov) * goalAlpha;

      this.smoothedBonePos.lerp(this.rawBonePos, posAlpha);
      this.lookTargetPos.copy(this.smoothedBonePos).add(this.smoothedLookShift);
      this.smoothedLookPos.lerp(this.lookTargetPos, posAlpha);

      this.cameraTargetPos.copy(this.smoothedBonePos).add(this.smoothedOffset);
      this.camera.position.lerp(this.cameraTargetPos, posAlpha);
    }

    // 1. Update cinematic FOV subtly with depth transitions
    if (Math.abs(this.camera.fov - this.smoothedFov) > 0.005) {
      this.camera.fov = this.smoothedFov;
      this.camera.updateProjectionMatrix();
    }

    // 2. Collision avoidance: preserve safe minimum sphere clearance from freediver
    this.clearanceVec.subVectors(this.camera.position, this.rawBonePos);
    const camDiverDist = this.clearanceVec.length();
    if (camDiverDist < MIN_CAMERA_DIVER_DIST && camDiverDist > 1e-4) {
      this.clearanceVec.multiplyScalar(MIN_CAMERA_DIVER_DIST / camDiverDist);
      this.camera.position.copy(this.rawBonePos).add(this.clearanceVec);
    }

    // 3. Waterline wave-band clearance: stay cleanly above waves at Step 1 & avoid lingering inside the wave plane
    if (this.currentStepIndex === 0 && this.targetDepth <= 0.05 && this.activeClipName === "SurfaceFloat") {
      this.camera.position.y = Math.max(this.camera.position.y, WATER_SURFACE_Y + 0.36);
    } else if (!snap) {
      const distToWave = this.camera.position.y - WATER_SURFACE_Y;
      if (Math.abs(distToWave) < WAVE_CLEAR_HALF_BAND) {
        const pushSign = this.currentDirection === 1 && this.targetDepth > 0.1 ? -1 : 1;
        this.camera.position.y = WATER_SURFACE_Y + pushSign * WAVE_CLEAR_HALF_BAND;
      }
    }

    // 4. Compute smoothed target orientation quaternion (responsive desktop extreme-right diver vs mobile stacked bottom framing)
    const width = this.container.clientWidth || window.innerWidth;
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const isDesktopLayout = width >= 768;
    if (isDesktopLayout) {
      const aspectScale = THREE.MathUtils.clamp((width / height) / 1.58, 0.78, 1.26);
      this.targetLookMat.lookAt(this.camera.position, this.smoothedLookPos, this.worldUp);
      this.rightVec.setFromMatrixColumn(this.targetLookMat, 0);
      // Shift camera aim left cleanly so freediver, buoy & rope sit near the right viewport edge with safe padding
      this.lookTargetPos
        .copy(this.smoothedLookPos)
        .addScaledVector(this.rightVec, -this.smoothedRightShift * aspectScale);
    } else {
      // Shift camera aim slightly upward so diver sits cleanly beneath the stacked mobile panel
      this.lookTargetPos.copy(this.smoothedLookPos);
      this.lookTargetPos.y += this.smoothedMobileYShift;
    }

    this.targetLookMat.lookAt(this.camera.position, this.lookTargetPos, this.worldUp);
    this.targetQuat.setFromRotationMatrix(this.targetLookMat);
    if (snap) {
      this.camera.quaternion.copy(this.targetQuat);
    } else {
      this.camera.quaternion.slerp(this.targetQuat, rotAlpha);
    }
  }

  private applyReducedMotionPose(staticClip: DiverClipName) {
    const action = this.actions.get(staticClip);
    if (!action || !this.mixer) return;
    this.actions.forEach((a) => {
      if (a !== action) a.stop();
    });
    action.reset();
    action.enabled = true;
    action.setEffectiveWeight(1.0);
    action.timeScale = 0;
    action.time = action.getClip().duration * REDUCED_MOTION_NORM_TIME[staticClip];
    action.play();
    this.mixer.update(0);
    this.activeAction = action;
    this.activeClipName = staticClip;
    this.emitStatus({ activeClip: staticClip });
    this.syncModelRootPoseTransform(true);
    this.updateCamera(1.0, true);
    if (this.camera) {
      const envDepth = this.getEffectiveEnvironmentDepth();
      this.oceanEnv?.update(0, this.camera, envDepth, true);
      this.diveBuoyRig?.update(0, this.camera.position.x, this.camera.position.z, true);
      this.particlesSystem?.update(0, this.camera, this.currentStepIndex, this.activeClipName, true);
      this.marineLife?.update(0, true, this.camera.position.y);
    }
    this.maybeEmitTelemetry(true);
    this.renderOnce();
    this.maybeEmitScreenAnchor(true);
  }

  private syncModelRootPoseTransform(snap: boolean, dt = 0) {
    if (!this.modelRoot) return;
    if (this.isFinalHold) {
      const ropeEntry = this.actions.get("RopeHoldEntry");
      if (!snap && this.activeClipName === "RopeHoldEntry" && ropeEntry) {
        const norm = THREE.MathUtils.clamp(ropeEntry.time / Math.max(0.01, ropeEntry.getClip().duration), 0, 1);
        this.ropeAnchorBlend = THREE.MathUtils.smoothstep(norm, 0.10, 0.58);
      } else {
        this.ropeAnchorBlend = 1;
      }
    } else if (snap) {
      this.ropeAnchorBlend = 0;
    } else {
      const releaseAlpha = 1 - Math.exp(-3.2 * Math.min(dt, 0.05));
      this.ropeAnchorBlend += (0 - this.ropeAnchorBlend) * releaseAlpha;
    }

    this.diveBuoyRig?.setHoldBlend(this.ropeAnchorBlend);
    if (this.ropeAnchorBlend > 0.001 && this.diveBuoyRig) {
      this.diveBuoyRig.getRopeAnchorAtWorldY(-this.currentDepth + 0.36, this.ropeAnchorXZ);
      const targetX = this.ropeAnchorXZ.x - ROPE_GRIP_LOCAL_Z * Math.sin(ROPE_HOLD_YAW_RAD);
      const targetZ = this.ropeAnchorXZ.y - ROPE_GRIP_LOCAL_Z * Math.cos(ROPE_HOLD_YAW_RAD);
      this.modelRoot.position.set(
        targetX * this.ropeAnchorBlend,
        -this.currentDepth,
        targetZ * this.ropeAnchorBlend
      );
      this.modelRoot.rotation.y = ROPE_HOLD_YAW_RAD * this.ropeAnchorBlend;
    } else {
      this.modelRoot.position.set(0, -this.currentDepth, 0);
      this.modelRoot.rotation.y = 0;
    }
  }

  private renderOnce() {
    if (!this.renderer || !this.scene || !this.camera) return;
    this.renderer.render(this.scene, this.camera);
  }

  private startLoop() {
    if (this.rafId !== null || this.isDisposed) return;

    const tick = (now: number) => {
      if (this.isDisposed) return;
      this.rafId = requestAnimationFrame(tick);
      if (this.isHidden) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
      this.lastTimestamp = now;

      if (this.mixer && !this.reducedMotion) {
        this.mixer.update(dt);
      }

      this.updateDepthProgression(dt);

      // Advance buoy/rope first so rope anchor XZ is exact before locking diver hands onto it
      if (this.camera) {
        this.diveBuoyRig?.update(dt, this.camera.position.x, this.camera.position.z, this.reducedMotion);
      }
      this.syncModelRootPoseTransform(this.reducedMotion, dt);

      this.updateCamera(dt, false);
      if (this.camera) {
        const envDepth = this.getEffectiveEnvironmentDepth();
        this.oceanEnv?.update(dt, this.camera, envDepth, this.reducedMotion);
        this.particlesSystem?.update(
          dt,
          this.camera,
          this.currentStepIndex,
          this.activeClipName,
          this.reducedMotion
        );
        this.marineLife?.update(dt, this.reducedMotion, this.camera.position.y);
      }
      this.maybeEmitTelemetry(false);
      this.maybeEmitScreenAnchor(false);
      this.renderOnce();
    };

    this.rafId = requestAnimationFrame(tick);
  }

  public dispose() {
    if (this.isDisposed) return;
    this.isDisposed = true;

    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    if (this.mixer) {
      this.mixer.removeEventListener("finished", this.handleMixerFinished);
      this.mixer.stopAllAction();
      if (this.modelRoot) {
        this.mixer.uncacheRoot(this.modelRoot);
      }
      this.mixer = null;
    }
    this.actions.clear();
    this.activeAction = null;

    if (this.modelRoot) {
      this.modelRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((mat) => {
            if (!mat) return;
            for (const val of Object.values(mat)) {
              if (val && typeof val === "object" && "isTexture" in val) {
                (val as THREE.Texture).dispose();
              }
            }
            mat.dispose();
          });
        }
      });
      this.scene?.remove(this.modelRoot);
      this.modelRoot = null;
    }

    if (this.envTexture) {
      this.envTexture.dispose();
      this.envTexture = null;
    }

    if (this.marineLife) {
      this.marineLife.dispose();
      this.marineLife = null;
    }

    if (this.particlesSystem) {
      this.particlesSystem.dispose();
      this.particlesSystem = null;
    }

    if (this.diveBuoyRig) {
      this.diveBuoyRig.dispose();
      this.diveBuoyRig = null;
    }

    if (this.oceanEnv) {
      this.oceanEnv.dispose();
      this.oceanEnv = null;
    }

    this.dracoLoader?.dispose();
    this.dracoLoader = null;

    if (this.renderer) {
      this.renderer.domElement.removeEventListener("webglcontextlost", this.handleContextLost);
      this.renderer.domElement.removeEventListener("webglcontextrestored", this.handleContextRestored);
      this.renderer.dispose();
      this.renderer.domElement.remove();
      this.renderer = null;
    }

    this.scene?.clear();
    this.scene = null;
    this.camera = null;
  }
}
