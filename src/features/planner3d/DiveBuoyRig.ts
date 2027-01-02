import * as THREE from "three";
import { evaluateOceanSwell, type OceanEnvironment, type WaveSample } from "./OceanEnvironment";

const BUOY_BASE_X = -1.45;
const BUOY_BASE_Z = 0.68;
const ROPE_LENGTH = 26.5;

function createBraidedRopeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#cfd6cf";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle helical marine double-braid pattern with natural seawater fiber contrast
    ctx.strokeStyle = "rgba(74, 92, 96, 0.24)";
    ctx.lineWidth = 3;
    for (let y = -64; y < canvas.height + 64; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y + 48);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(canvas.width, y);
      ctx.lineTo(0, y + 48);
      ctx.stroke();
    }

    // Fine twisted strand highlights
    ctx.strokeStyle = "rgba(244, 248, 244, 0.30)";
    ctx.lineWidth = 1.4;
    for (let y = -64; y < canvas.height + 64; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y + 4);
      ctx.lineTo(canvas.width, y + 52);
      ctx.stroke();
    }

    // Subtle dark marine tracer fleck band
    ctx.fillStyle = "rgba(42, 62, 68, 0.28)";
    ctx.fillRect(0, 122, canvas.width, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 210);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createDiveFlagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Muted woven nylon diver-down red & crisp white diagonal stripe (natural fabric contrast)
    ctx.fillStyle = "#b53328";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#e8ecee";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(26, 0);
    ctx.lineTo(canvas.width, canvas.height - 20);
    ctx.lineTo(canvas.width, canvas.height);
    ctx.lineTo(canvas.width - 26, canvas.height);
    ctx.lineTo(0, 20);
    ctx.closePath();
    ctx.fill();

    // Subtle perimeter stitching shade
    ctx.strokeStyle = "rgba(20, 24, 28, 0.22)";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBuoyHullGeometry(): THREE.LatheGeometry {
  // Smooth toroidal freediving surface buoy cross-section (ordered bottom-to-top so LatheGeometry normals face outward)
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.042),
    new THREE.Vector2(0.095, 0.044),
    new THREE.Vector2(0.140, 0.068),
    new THREE.Vector2(0.195, 0.088),
    new THREE.Vector2(0.260, 0.090),
    new THREE.Vector2(0.312, 0.068),
    new THREE.Vector2(0.338, 0.032),
    new THREE.Vector2(0.340, 0.000),
    new THREE.Vector2(0.330, -0.034),
    new THREE.Vector2(0.292, -0.064),
    new THREE.Vector2(0.228, -0.080),
    new THREE.Vector2(0.145, -0.082),
    new THREE.Vector2(0.068, -0.072),
    new THREE.Vector2(0.0, -0.068),
  ].reverse();
  return new THREE.LatheGeometry(pts, 40);
}

/**
 * Procedural freediving surface buoy & continuous vertical dive line synchronized with OceanEnvironment swells.
 * Zero external assets or physics engines; supports coastal underwater caustics, RGB absorption, and depth fog.
 */
export class DiveBuoyRig {
  private readonly scene: THREE.Scene;
  private readonly rootGroup = new THREE.Group();
  private readonly buoyFloatGroup = new THREE.Group();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];

  private readonly ropeMesh: THREE.Mesh;
  private readonly ropePinLocal = new THREE.Vector3(0, -0.145, 0);
  private readonly ropePinWorld = new THREE.Vector3();
  private readonly waveSample: WaveSample = { y: 0, normalX: 0, normalZ: 0 };
  private readonly ropeHoldBlendUniform = { value: 0 };

  private smoothedPitch = 0;
  private smoothedRoll = 0;
  private elapsedTime = 0;

  constructor(scene: THREE.Scene, oceanEnv: OceanEnvironment) {
    this.scene = scene;

    // 1. Marine Materials (calibrated realistic surface finish & underwater shader hooks)
    const hullMat = new THREE.MeshStandardMaterial({
      color: 0xc94f28,
      roughness: 0.44,
      metalness: 0.04,
    });
    oceanEnv.applyUnderwaterShaderToMaterial(hullMat);
    this.materials.push(hullMat);

    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x1b2126,
      roughness: 0.68,
      metalness: 0.06,
    });
    oceanEnv.applyUnderwaterShaderToMaterial(trimMat);
    this.materials.push(trimMat);

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xa6b1b8,
      roughness: 0.28,
      metalness: 0.85,
    });
    oceanEnv.applyUnderwaterShaderToMaterial(steelMat);
    this.materials.push(steelMat);

    const flagTex = createDiveFlagTexture();
    this.textures.push(flagTex);
    const flagMat = new THREE.MeshStandardMaterial({
      map: flagTex,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    oceanEnv.applyUnderwaterShaderToMaterial(flagMat);
    this.materials.push(flagMat);

    // 2. Buoy Hull + Top Recessed Deck + Grab Webbing + Compact Marker Flag
    const hullGeo = createBuoyHullGeometry();
    this.geometries.push(hullGeo);
    const hullMesh = new THREE.Mesh(hullGeo, hullMat);
    this.buoyFloatGroup.add(hullMesh);

    const centerDeckGeo = new THREE.CylinderGeometry(0.115, 0.125, 0.014, 24);
    this.geometries.push(centerDeckGeo);
    const centerDeck = new THREE.Mesh(centerDeckGeo, trimMat);
    centerDeck.position.y = 0.046;
    this.buoyFloatGroup.add(centerDeck);

    // Perimeter dark webbing collar & 4 grab handles around outer equator
    const handleGeo = new THREE.TorusGeometry(0.032, 0.0085, 8, 16, Math.PI);
    this.geometries.push(handleGeo);
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const h = new THREE.Mesh(handleGeo, trimMat);
      h.position.set(Math.cos(ang) * 0.318, 0.042, Math.sin(ang) * 0.318);
      h.rotation.y = -ang + Math.PI * 0.5;
      h.rotation.x = 0.35;
      this.buoyFloatGroup.add(h);
    }

    // Compact slender dive marker pole & realistic cloth flag
    const mastGeo = new THREE.CylinderGeometry(0.0055, 0.007, 0.23, 10);
    this.geometries.push(mastGeo);
    const mast = new THREE.Mesh(mastGeo, trimMat);
    mast.position.set(0.0, 0.160, 0.0);
    this.buoyFloatGroup.add(mast);

    const flagGeo = new THREE.PlaneGeometry(0.15, 0.105, 6, 2);
    this.geometries.push(flagGeo);
    const flagMesh = new THREE.Mesh(flagGeo, flagMat);
    flagMesh.position.set(0.075, 0.220, 0.0);
    this.buoyFloatGroup.add(flagMesh);

    // 3. Under-Buoy Lanyard Strap + Stainless D-Ring Carabiner (waterline & underwater transition anchor)
    const bridleGeo = new THREE.CylinderGeometry(0.011, 0.009, 0.075, 10);
    this.geometries.push(bridleGeo);
    const bridle = new THREE.Mesh(bridleGeo, trimMat);
    bridle.position.y = -0.100;
    this.buoyFloatGroup.add(bridle);

    const dRingGeo = new THREE.TorusGeometry(0.018, 0.0045, 10, 20);
    this.geometries.push(dRingGeo);
    const dRing = new THREE.Mesh(dRingGeo, steelMat);
    dRing.position.y = -0.145;
    this.buoyFloatGroup.add(dRing);

    this.buoyFloatGroup.position.set(BUOY_BASE_X, 0.095, BUOY_BASE_Z);
    this.rootGroup.add(this.buoyFloatGroup);

    // 4. Vertical Freediving Rope (anchored cleanly inside carabiner at y=0, hanging -ROPE_LENGTH downward)
    const ropeTex = createBraidedRopeTexture();
    this.textures.push(ropeTex);

    const ropeGeo = new THREE.CylinderGeometry(0.009, 0.009, ROPE_LENGTH, 10, 72, false);
    // Shift geometry so local y=0 sits squarely at the top carabiner knot and extends downward to -ROPE_LENGTH
    ropeGeo.translate(0, -ROPE_LENGTH * 0.5, 0);
    this.geometries.push(ropeGeo);

    const ropeMat = new THREE.MeshStandardMaterial({
      map: ropeTex,
      roughness: 0.80,
      metalness: 0.02,
    });

    // Lightweight GPU current bow (pinned 0.0 at y=0 carabiner knot; damped naturally under tension when diver holds line)
    oceanEnv.applyUnderwaterShaderToMaterial(ropeMat, {
      cacheKeySuffix: "rope_sway_v2",
      vertexCommon: "uniform float uRopeHoldBlend;",
      vertexUniforms: {
        uRopeHoldBlend: this.ropeHoldBlendUniform,
      },
      vertexBeforeBegin: `
        float ropeDistDown = max(0.0, -transformed.y);
        float swayAmp = smoothstep(0.0, 4.5, ropeDistDown) * 0.14 + smoothstep(4.5, 22.0, ropeDistDown) * 0.16;
        float swayDamp = mix(1.0, 0.08, uRopeHoldBlend);
        float swayX = sin(ropeDistDown * 0.24 - uOceanTime * 0.62) * swayAmp * swayDamp;
        float swayZ = cos(ropeDistDown * 0.19 - uOceanTime * 0.48 + 1.1) * swayAmp * 0.72 * swayDamp;
        transformed.x += swayX;
        transformed.z += swayZ;
      `,
    });
    this.materials.push(ropeMat);

    this.ropeMesh = new THREE.Mesh(ropeGeo, ropeMat);
    this.ropeMesh.frustumCulled = false;
    this.rootGroup.add(this.ropeMesh);

    // Small matte lead bottom stopper weight at end of vertical line (-ROPE_LENGTH)
    const weightGeo = new THREE.CylinderGeometry(0.036, 0.042, 0.095, 16);
    this.geometries.push(weightGeo);
    const weightMesh = new THREE.Mesh(weightGeo, trimMat);
    weightMesh.position.set(0, -ROPE_LENGTH, 0);
    weightMesh.frustumCulled = false;
    this.ropeMesh.add(weightMesh);

    this.scene.add(this.rootGroup);
    this.update(0, 0, 0, true);
  }

  public update(dt: number, patchCenterX: number, patchCenterZ: number, reducedMotion: boolean) {
    if (!reducedMotion) {
      this.elapsedTime += dt;
    }
    const t = this.elapsedTime;

    // Sample ocean surface height & normal slope at buoy location
    evaluateOceanSwell(BUOY_BASE_X, BUOY_BASE_Z, t, patchCenterX, patchCenterZ, this.waveSample);

    // Buoy sits slightly settled (-1.4 cm) into surface displacement at natural Archimedes buoyancy draft
    const bobOffset = reducedMotion ? 0 : Math.sin(t * 1.15 + 0.4) * 0.008;
    const xDrift = reducedMotion ? 0 : Math.sin(t * 0.42) * 0.025;
    const zDrift = reducedMotion ? 0 : Math.cos(t * 0.36) * 0.022;

    this.buoyFloatGroup.position.set(
      BUOY_BASE_X + xDrift,
      this.waveSample.y - 0.014 + bobOffset,
      BUOY_BASE_Z + zDrift
    );

    // Softly damped pitch/roll tilt tracking wave slope + gentle yaw settle
    const targetRoll = -this.waveSample.normalX * 0.65;
    const targetPitch = this.waveSample.normalZ * 0.65;
    if (reducedMotion || dt <= 0) {
      this.smoothedRoll = targetRoll;
      this.smoothedPitch = targetPitch;
    } else {
      const alpha = 1 - Math.exp(-3.4 * Math.min(dt, 0.05));
      this.smoothedRoll += (targetRoll - this.smoothedRoll) * alpha;
      this.smoothedPitch += (targetPitch - this.smoothedPitch) * alpha;
    }

    const yaw = reducedMotion ? 0.38 : 0.38 + Math.sin(t * 0.25) * 0.06;
    this.buoyFloatGroup.rotation.set(this.smoothedPitch, yaw, this.smoothedRoll);
    this.buoyFloatGroup.updateMatrixWorld(true);

    // Pin top of vertical dive rope directly inside the stainless carabiner world position
    this.ropePinWorld.copy(this.ropePinLocal).applyMatrix4(this.buoyFloatGroup.matrixWorld);
    this.ropeMesh.position.copy(this.ropePinWorld);
  }

  /** Adjust rope tension damping (0 = free current sway, 1 = stabilized under diver grip). */
  public setHoldBlend(blend: number) {
    this.ropeHoldBlendUniform.value = THREE.MathUtils.clamp(blend, 0, 1);
  }

  /** Compute exact world XZ position of the vertical rope at world Y coordinate so diver hands align without gap. */
  public getRopeAnchorAtWorldY(worldY: number, out: THREE.Vector2): THREE.Vector2 {
    const distDown = Math.max(0, this.ropePinWorld.y - worldY);
    const s1 = THREE.MathUtils.smoothstep(distDown, 0.0, 4.5);
    const s2 = THREE.MathUtils.smoothstep(distDown, 4.5, 22.0);
    const swayAmp = s1 * 0.14 + s2 * 0.16;
    const swayDamp = THREE.MathUtils.lerp(1.0, 0.08, this.ropeHoldBlendUniform.value);
    const swayX = Math.sin(distDown * 0.24 - this.elapsedTime * 0.62) * swayAmp * swayDamp;
    const swayZ = Math.cos(distDown * 0.19 - this.elapsedTime * 0.48 + 1.1) * swayAmp * 0.72 * swayDamp;
    return out.set(this.ropePinWorld.x + swayX, this.ropePinWorld.z + swayZ);
  }

  public dispose() {
    this.scene.remove(this.rootGroup);
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const tex of this.textures) tex.dispose();
  }
}
