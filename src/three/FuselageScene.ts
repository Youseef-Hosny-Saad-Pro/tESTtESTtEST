import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AnaglyphEffect } from "three/examples/jsm/effects/AnaglyphEffect.js";
import { FRAME_TAGS, PART_BY_ID, PARTS, type Chapter, type PartId } from "../data/parts";
import { RIBS, LEN, PHI_S, R, X0, X_FS, buildParts, frameX, isSkinHole, skinCutouts, topAt, type MeshKind } from "./geometry";

export type ViewMode = "aluminum" | "glass" | "xray";

export interface SceneCallbacks {
  onSelect: (id: PartId | null) => void;
  onHover: (id: PartId | null) => void;
  onReady: () => void;
}

type MeshState = "alu" | "glass" | "ghost";

interface MeshRec {
  mesh: THREE.Mesh;
  partId: PartId;
  kind: MeshKind;
  offset: THREE.Vector3;
  alu: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial | null;
  ghost: THREE.ShaderMaterial;
  edges: THREE.LineSegments | null;
  state: MeshState;
}

const BG = 0x0a111c;
const ACCENT = new THREE.Color(0x2a8fe0);
const HOME_DIR = new THREE.Vector3(-0.72, 0.42, 0.78).normalize();
const HOME_TARGET = new THREE.Vector3(0.6, -0.1, 0);
const GROUND_Y = -2.45;
const dolly = (e: number) => 1 + 0.32 * e;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/* ---------- Canvas textures ---------- */

function roundedRect(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, r: number) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;
  ctx.beginPath();
  ctx.moveTo(x0 + r, y0);
  ctx.arcTo(x1, y0, x1, y1, r);
  ctx.arcTo(x1, y1, x0, y1, r);
  ctx.arcTo(x0, y1, x0, y0, r);
  ctx.arcTo(x0, y0, x1, y0, r);
  ctx.closePath();
}

/** Alpha map (window / door cutouts) and a rivet + panel-seam detail map for the skin. */
function makeSkinTextures(anisotropy: number) {
  const W = 2048;
  const H = 2048;
  const arc = 2 * PHI_S * R;
  // metric space: x' = x - X0 (m), y' = (phi + PHI_S) * R (m), v up
  const metric = (ctx: CanvasRenderingContext2D) => ctx.setTransform(W / LEN, 0, 0, -H / arc, 0, H);
  const sOf = (phi: number) => (phi + PHI_S) * R;

  const alphaCanvas = document.createElement("canvas");
  alphaCanvas.width = W;
  alphaCanvas.height = H;
  const a = alphaCanvas.getContext("2d")!;
  a.fillStyle = "#fff";
  a.fillRect(0, 0, W, H);
  metric(a);
  a.fillStyle = "#000";
  for (const c of skinCutouts()) {
    roundedRect(a, c.x - X0, sOf(c.phi), c.w, c.h, c.r);
    a.fill();
  }

  const detailCanvas = document.createElement("canvas");
  detailCanvas.width = W;
  detailCanvas.height = H;
  const d = detailCanvas.getContext("2d")!;
  d.fillStyle = "#ffffff";
  d.fillRect(0, 0, W, H);
  // faint brushed streaks
  d.globalAlpha = 0.035;
  d.strokeStyle = "#5b6672";
  let seed = 9;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 900; i++) {
    const y = rnd() * H;
    const x = rnd() * W;
    d.lineWidth = 1 + rnd() * 2;
    d.beginPath();
    d.moveTo(x, y);
    d.lineTo(x + 80 + rnd() * 500, y);
    d.stroke();
  }
  d.globalAlpha = 1;
  metric(d);
  // panel joints
  d.fillStyle = "#aab2bb";
  for (const n of [40, 48]) d.fillRect(frameX(n) - X0 - 0.07, 0, 0.005, arc);
  for (const deg of [-98, -34, 34, 98]) d.fillRect(0, sOf((deg * Math.PI) / 180) - 0.035, LEN, 0.005);
  // rivet rows on frames and stringers
  d.fillStyle = "#9aa3ad";
  const rivet = (x: number, s: number) => {
    d.beginPath();
    d.arc(x, s, 0.0045, 0, Math.PI * 2);
    d.fill();
  };
  for (let n = 39; n <= 51; n++) {
    const x = Math.min(LEN - 0.012, Math.max(0.012, frameX(n) - X0));
    for (let s = 0.015; s < arc; s += 0.03) rivet(x, s);
  }
  for (let k = -19; k <= 19; k++) {
    const deg = Math.abs(k * 6);
    if (deg >= 68 && deg <= 80) continue;
    const s = sOf((k * 6 * Math.PI) / 180);
    for (let x = 0.015; x < LEN; x += 0.03) rivet(x, s);
  }
  // doubler outlines around cutouts
  d.strokeStyle = "#a4adb7";
  d.lineWidth = 0.006;
  for (const c of skinCutouts()) {
    roundedRect(d, c.x - X0, sOf(c.phi), c.w + 0.11, c.h + 0.11, c.r + 0.045);
    d.stroke();
  }

  const alpha = new THREE.CanvasTexture(alphaCanvas);
  alpha.anisotropy = anisotropy;
  const detail = new THREE.CanvasTexture(detailCanvas);
  detail.colorSpace = THREE.SRGBColorSpace;
  detail.anisotropy = anisotropy;
  return { alpha, detail };
}

/** Blueprint floor: soft glow + metre grid fading out radially. */
function makeGroundTexture(anisotropy: number) {
  const S = 1024;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const g = cv.getContext("2d")!;
  const glow = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  glow.addColorStop(0, "rgba(72,118,178,0.42)");
  glow.addColorStop(0.35, "rgba(46,84,134,0.2)");
  glow.addColorStop(1, "rgba(20,40,70,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, S, S);
  const cells = 32;
  const step = S / cells;
  for (let i = 0; i <= cells; i++) {
    const major = i % 4 === 0;
    g.strokeStyle = major ? "rgba(150,196,245,0.34)" : "rgba(130,176,230,0.14)";
    g.lineWidth = major ? 1.5 : 1;
    const p = Math.round(i * step) + 0.5;
    g.beginPath();
    g.moveTo(p, 0);
    g.lineTo(p, S);
    g.moveTo(0, p);
    g.lineTo(S, p);
    g.stroke();
  }
  g.globalCompositeOperation = "destination-in";
  const mask = g.createRadialGradient(S / 2, S / 2, S * 0.08, S / 2, S / 2, S / 2);
  mask.addColorStop(0, "rgba(0,0,0,1)");
  mask.addColorStop(0.55, "rgba(0,0,0,0.55)");
  mask.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = mask;
  g.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

/* ---------- Materials ---------- */

const GHOST_VERT = /* glsl */ `
varying vec3 vN;
varying vec3 vV;
varying vec2 vUv;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = -mv.xyz;
  vUv = uv;
  gl_Position = projectionMatrix * mv;
}`;

const GHOST_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uBase;
uniform float uRim;
uniform float uBoost;
uniform float uUseAlpha;
uniform sampler2D uAlphaMap;
varying vec3 vN;
varying vec3 vV;
varying vec2 vUv;
void main() {
  if (uUseAlpha > 0.5 && texture2D(uAlphaMap, vUv).g < 0.5) discard;
  float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
  float a = (uBase + uRim * f * f) * (1.0 + uBoost);
  gl_FragColor = vec4(uColor * a, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function makeGhost(alphaMap: THREE.Texture | null) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0.32, 0.62, 1.0) },
      uBase: { value: 0.007 },
      uRim: { value: 0.11 },
      uBoost: { value: 0 },
      uUseAlpha: { value: alphaMap ? 1 : 0 },
      uAlphaMap: { value: alphaMap },
    },
    vertexShader: GHOST_VERT,
    fragmentShader: GHOST_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

function makeGlass(alphaMap: THREE.Texture | null) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xbfe0ff,
    metalness: 0,
    roughness: 0.06,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
    envMapIntensity: 1.6,
    emissive: ACCENT.clone(),
    emissiveIntensity: 0,
  });
  if (alphaMap) {
    m.alphaMap = alphaMap;
    m.alphaTest = 0.08;
  }
  // Fresnel-weighted opacity: clear when viewed head-on, reflective at grazing angles.
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float glassFresnel = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 1.7);
       diffuseColor.a = mix(diffuseColor.a, 0.74, glassFresnel);
       #include <opaque_fragment>`,
    );
  };
  return m;
}

/* ---------- Scene ---------- */

export class FuselageScene {
  private container: HTMLElement;
  private cb: SceneCallbacks;
  private reducedMotion: boolean;

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 300);
  private controls: OrbitControls;
  private effect: AnaglyphEffect | null = null;
  private root = new THREE.Group();
  private ground = new THREE.Group();
  private recs: MeshRec[] = [];
  private anchors = new Map<string, THREE.Object3D>();
  private labelEls = new Map<string, HTMLElement>();
  private disposables: { dispose: () => void }[] = [];
  private accentMat: THREE.MeshStandardMaterial;
  private edgeMat: THREE.LineBasicMaterial;
  private key: THREE.DirectionalLight;

  private width = 1;
  private height = 1;
  private lastTime = performance.now();
  private elapsed = 0;
  private ready = false;
  private disposed = false;

  private mode: ViewMode = "aluminum";
  private chapter: Chapter | "all" = "all";
  private anaglyph = false;
  private autoRotate = true;
  private selected: PartId | null = null;
  private hovered: PartId | null = null;
  private eTarget = 0;
  private eCur = 0;
  private focusBias = 0;
  private sidePad = 0;
  private pristine = true;
  private intro = true;
  private interacting = false;
  private lastInteract = -10;

  private tween: {
    k: number;
    dur: number;
    t0: THREE.Vector3;
    t1: THREE.Vector3;
    d0: THREE.Vector3;
    d1: THREE.Vector3;
    l0: number;
    l1: number;
  } | null = null;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDirty = false;
  private pointerInside = false;
  private down: { x: number; y: number; t: number } | null = null;
  private ro: ResizeObserver;
  private v = new THREE.Vector3();

  constructor(container: HTMLElement, cb: SceneCallbacks, opts: { reducedMotion: boolean }) {
    this.container = container;
    this.cb = cb;
    this.reducedMotion = opts.reducedMotion;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer = renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.cursor = "grab";
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      "Interactive 3D model of the A220 center mid fuselage and center wing box. Drag to rotate, scroll or pinch to zoom.",
    );
    container.appendChild(canvas);

    const scene = this.scene;
    scene.background = new THREE.Color(BG);

    // Soft studio lighting: image-based light from a procedural room + gentle key / rim.
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.6;
    pmrem.dispose();
    room.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    });
    this.disposables.push(env);

    scene.add(new THREE.HemisphereLight(0xdce9ff, 0x18202c, 0.22));
    const key = new THREE.DirectionalLight(0xfff6ea, 1.25);
    key.position.set(-6, 10, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -8;
    key.shadow.camera.right = 8;
    key.shadow.camera.top = 8;
    key.shadow.camera.bottom = -8;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 40;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.03;
    key.shadow.radius = 5;
    scene.add(key);
    this.key = key;
    const rim = new THREE.DirectionalLight(0x86bdff, 0.9);
    rim.position.set(8, 3, -8);
    scene.add(rim);

    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // Ground: shadow catcher + blueprint grid
    const groundTex = makeGroundTexture(aniso);
    const gridMat = new THREE.MeshBasicMaterial({ map: groundTex, transparent: true, depthWrite: false, toneMapped: false });
    const gridGeo = new THREE.PlaneGeometry(34, 34);
    const grid = new THREE.Mesh(gridGeo, gridMat);
    grid.rotation.x = -Math.PI / 2;
    grid.renderOrder = -2;
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.42, depthWrite: false });
    const shadowGeo = new THREE.PlaneGeometry(34, 34);
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.002;
    shadowPlane.receiveShadow = true;
    shadowPlane.renderOrder = -1;
    this.ground.add(grid, shadowPlane);
    this.ground.position.y = GROUND_Y;
    scene.add(this.ground);
    this.disposables.push(groundTex, gridMat, gridGeo, shadowMat, shadowGeo);

    // Model
    const { alpha, detail } = makeSkinTextures(aniso);
    this.disposables.push(alpha, detail);
    this.accentMat = new THREE.MeshStandardMaterial({
      color: 0x2f9be0,
      metalness: 0.55,
      roughness: 0.28,
      emissive: 0x1670c0,
      emissiveIntensity: 0.6,
    });
    this.edgeMat = new THREE.LineBasicMaterial({
      color: 0x8fd0ff,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.disposables.push(this.accentMat, this.edgeMat);

    for (const part of buildParts()) {
      const info = PART_BY_ID[part.id];
      for (const spec of part.meshes) {
        const alu = new THREE.MeshStandardMaterial({
          color: info.finish.color,
          metalness: 1,
          roughness: info.finish.roughness,
          side: THREE.DoubleSide,
          emissive: ACCENT.clone(),
          emissiveIntensity: 0,
        });
        if (spec.skinMaps) {
          alu.map = detail;
          alu.alphaMap = alpha;
          alu.alphaTest = 0.5;
        }
        const glass = spec.kind === "shell" ? makeGlass(spec.skinMaps ? alpha : null) : null;
        const ghost = makeGhost(spec.skinMaps ? alpha : null);
        const mesh = new THREE.Mesh(spec.geometry, spec.kind === "accent" ? this.accentMat : alu);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.partId = part.id;
        this.root.add(mesh);
        this.disposables.push(spec.geometry, alu, ghost);
        if (glass) this.disposables.push(glass);
        this.recs.push({
          mesh,
          partId: part.id,
          kind: spec.kind,
          offset: new THREE.Vector3(info.explode[0], info.explode[1], info.explode[2] * (spec.side ?? 0)),
          alu,
          glass,
          ghost,
          edges: null,
          state: "alu",
        });
      }
    }
    scene.add(this.root);

    // Hotspot anchors ride along with their part when exploded
    for (const info of PARTS) {
      const rec = this.recs.find((r) => r.partId === info.id && r.offset.z >= 0 && r.kind !== "accent")!;
      const a = new THREE.Object3D();
      a.position.set(...info.anchor);
      rec.mesh.add(a);
      this.anchors.set(info.id, a);
    }
    // rib station callouts, riding on the rib assembly
    const ribRec = this.recs.find((r) => r.partId === "cwbribs")!;
    for (const rib of RIBS) {
      const a = new THREE.Object3D();
      const x = X_FS + rib.tagX;
      a.position.set(x, topAt(x) + 0.07, rib.z);
      ribRec.mesh.add(a);
      this.anchors.set(`tag:rib ${rib.name.replace("RIB ", "")}`, a);
    }
    const frameRec = this.recs.find((r) => r.partId === "frames")!;
    for (const n of FRAME_TAGS) {
      const a = new THREE.Object3D();
      a.position.set(frameX(n), R + 0.1, 0);
      frameRec.mesh.add(a);
      this.anchors.set(`tag:fr${n}`, a);
    }

    // Controls
    const controls = new OrbitControls(this.camera, canvas);
    this.controls = controls;
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.75;
    controls.zoomSpeed = 0.8;
    controls.minDistance = 2.5;
    controls.maxDistance = 70;
    controls.maxPolarAngle = Math.PI * 0.94;
    controls.autoRotateSpeed = 0.5;
    controls.addEventListener("start", this.onControlStart);
    controls.addEventListener("end", this.onControlEnd);

    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointerup", this.onPointerUp);
    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerleave", this.onPointerLeave);

    if (!this.reducedMotion) this.eCur = 0.85; // assemble on load
    this.applyExplode();
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);

    renderer.setAnimationLoop(this.frame);
  }

  /* ----- public API ----- */

  setMode(mode: ViewMode) {
    if (mode === this.mode) return;
    this.mode = mode;
    if (mode === "xray") this.ensureEdges();
    this.applyStates();
  }

  /** Focus mode: parts belonging to the other ATA chapter are ghosted out. */
  setChapter(chapter: Chapter | "all") {
    this.chapter = chapter;
    this.applyStates();
  }

  setAnaglyph(on: boolean) {
    this.anaglyph = on;
    if (on && !this.effect) this.effect = new AnaglyphEffect(this.renderer);
    this.syncSize();
  }

  setAutoRotate(on: boolean) {
    this.autoRotate = on;
    if (on) this.lastInteract = -10;
  }

  setExplode(value: number) {
    const v = THREE.MathUtils.clamp(value, 0, 1);
    if (v !== this.eTarget) this.intro = false;
    this.eTarget = v;
  }

  /** Horizontal pixels covered by side panels; the home framing keeps clear of them. */
  setSidePadding(px: number) {
    this.sidePad = px;
    this.resize();
  }

  setFocusBias(bias: number) {
    this.focusBias = bias;
  }

  setLabelElements(map: Map<string, HTMLElement>) {
    this.labelEls = map;
  }

  select(id: PartId | null, focus = false) {
    this.selected = id;
    this.applyStates();
    if (id && focus) this.focusOn(id);
  }

  resetView() {
    this.pristine = true;
    const dist = this.fitDistance(this.homeRadius()) * dolly(this.eTarget);
    this.startTween(HOME_TARGET.clone(), HOME_DIR.clone(), dist, 1.2);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    this.ro.disconnect();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener("pointerdown", this.onPointerDown);
    canvas.removeEventListener("pointerup", this.onPointerUp);
    canvas.removeEventListener("pointermove", this.onPointerMove);
    canvas.removeEventListener("pointerleave", this.onPointerLeave);
    this.controls.dispose();
    for (const r of this.recs) r.edges?.geometry.dispose();
    for (const d of this.disposables) d.dispose();
    this.effect?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    canvas.remove();
  }

  /* ----- internals ----- */

  /** Bounding radius used for the home framing; portrait needs more room for the near, forward end. */
  private homeRadius() {
    return this.fitAspect() < 1 ? 4.8 : 4;
  }

  private fitDistance(radius: number) {
    const v = THREE.MathUtils.degToRad(this.camera.fov) / 2;
    const h = Math.atan(Math.tan(v) * this.fitAspect());
    return radius / Math.sin(Math.min(v, h));
  }

  private fitAspect() {
    return Math.max(0.3, (this.width - this.sidePad) / this.height);
  }

  private syncSize() {
    if (this.anaglyph && this.effect) this.effect.setSize(this.width, this.height);
    else this.renderer.setSize(this.width, this.height, false);
    // the stereo effect writes pixel sizes onto the canvas; keep it fluid
    const style = this.renderer.domElement.style;
    style.width = "100%";
    style.height = "100%";
  }

  private resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.width = w;
    this.height = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.syncSize();
    if (this.pristine && !this.tween) {
      const dist = this.fitDistance(this.homeRadius()) * dolly(this.eCur);
      this.controls.target.copy(HOME_TARGET);
      this.camera.position.copy(HOME_TARGET).addScaledVector(HOME_DIR, dist);
      this.controls.update();
    }
  }

  private applyExplode() {
    const e = this.eCur;
    for (const r of this.recs) r.mesh.position.copy(r.offset).multiplyScalar(e);
    this.ground.position.y = GROUND_Y - 0.95 * e;
  }

  private stateFor(r: MeshRec): MeshState {
    if (r.kind === "accent") return "alu";
    const sel = this.selected;
    if (this.chapter !== "all" && PART_BY_ID[r.partId].chapter !== this.chapter && r.partId !== sel) return "ghost";
    if (this.mode === "xray") return r.partId === sel ? "alu" : "ghost";
    if (this.mode === "glass") return r.kind === "shell" ? "glass" : "alu";
    // aluminum: open up the skin when the selected part is hidden behind it
    if (r.partId === "skin" && r.kind === "shell" && sel && PART_BY_ID[sel].interior) return "glass";
    return "alu";
  }

  private applyStates() {
    for (const r of this.recs) {
      const st = this.stateFor(r);
      r.state = st;
      if (r.kind !== "accent") {
        r.mesh.material = st === "alu" ? r.alu : st === "glass" ? r.glass! : r.ghost;
      }
      r.mesh.castShadow = st === "alu";
      r.mesh.receiveShadow = st === "alu";
      if (r.edges) r.edges.visible = st === "ghost";
    }
  }

  private ensureEdges() {
    for (const r of this.recs) {
      if (r.edges || r.kind === "accent") continue;
      const geo = new THREE.EdgesGeometry(r.mesh.geometry, 28);
      const lines = new THREE.LineSegments(geo, this.edgeMat);
      lines.raycast = () => {};
      lines.visible = false;
      r.mesh.add(lines);
      r.edges = lines;
    }
  }

  private focusOn(id: PartId) {
    const info = PART_BY_ID[id];
    const anchor = this.anchors.get(id)!;
    // where the anchor will be once the explode animation settles
    const rec = this.recs.find((r) => r.mesh === anchor.parent)!;
    const target = new THREE.Vector3(...info.anchor).addScaledVector(rec.offset, this.eTarget);
    const dir = new THREE.Vector3(...info.view.dir).normalize();
    const dist = info.view.dist * 1.3 * Math.max(1, 0.9 / this.fitAspect()) * dolly(this.eTarget);
    if (this.focusBias > 0) {
      // keep the part above an overlapping bottom sheet
      target.y -= dist * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * this.focusBias;
    }
    this.pristine = false;
    this.startTween(target, dir, dist, 1.25);
  }

  private startTween(target: THREE.Vector3, dir: THREE.Vector3, dist: number, dur: number) {
    const off = this.camera.position.clone().sub(this.controls.target);
    this.tween = {
      k: 0,
      dur: this.reducedMotion ? 0.001 : dur,
      t0: this.controls.target.clone(),
      t1: target,
      d0: off.clone().normalize(),
      d1: dir,
      l0: off.length(),
      l1: dist,
    };
  }

  private pick(): PartId | null {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(
      this.recs.map((r) => r.mesh),
      false,
    );
    let fallback: PartId | null = null;
    for (const hit of hits) {
      const rec = this.recs.find((r) => r.mesh === hit.object);
      if (!rec) continue;
      if (rec.mesh.geometry.attributes.uv && rec.partId === "skin" && rec.alu.alphaMap && hit.uv) {
        if (isSkinHole(hit.uv.x, hit.uv.y)) continue;
      }
      if (rec.state === "alu") return rec.partId;
      // see-through surfaces: prefer whatever solid part lies behind, then the nearest non-skin part
      if (!fallback || (fallback === "skin" && rec.partId !== "skin" && this.mode === "xray")) fallback = rec.partId;
    }
    return fallback;
  }

  private setPointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  }

  private onControlStart = () => {
    this.interacting = true;
    this.pristine = false;
    this.tween = null;
  };

  private onControlEnd = () => {
    this.interacting = false;
    this.lastInteract = this.elapsed;
  };

  private onPointerDown = (e: PointerEvent) => {
    this.down = { x: e.clientX, y: e.clientY, t: performance.now() };
  };

  private onPointerUp = (e: PointerEvent) => {
    const d = this.down;
    this.down = null;
    if (!d || e.button > 0) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || performance.now() - d.t > 600) return;
    this.setPointer(e);
    this.cb.onSelect(this.pick());
  };

  private onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    this.setPointer(e);
    this.pointerInside = true;
    this.pointerDirty = true;
  };

  private onPointerLeave = () => {
    this.pointerInside = false;
    this.setHovered(null);
  };

  private setHovered(id: PartId | null) {
    if (id === this.hovered) return;
    this.hovered = id;
    this.renderer.domElement.style.cursor = id ? "pointer" : "grab";
    this.cb.onHover(id);
  }

  private updateLabels() {
    const v = this.v;
    const spots: { id: string; el: HTMLElement; x: number; y: number; z: number }[] = [];
    const tags: typeof spots = [];
    for (const [id, el] of this.labelEls) {
      const a = this.anchors.get(id);
      if (!a) continue;
      a.getWorldPosition(v).project(this.camera);
      const visible = v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02;
      if (!visible) {
        el.style.visibility = "hidden";
        continue;
      }
      const x = (v.x * 0.5 + 0.5) * this.width;
      const y = (-v.y * 0.5 + 0.5) * this.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      // rib stations are internal: only show them when the box interior can be seen
      const ribTag = id.startsWith("tag:rib");
      if (ribTag && this.mode === "aluminum" && this.eCur < 0.35 && !PART_BY_ID[this.selected ?? "skin"].interior) {
        el.style.visibility = "hidden";
        continue;
      }
      if (id.startsWith("tag:")) tags.push({ id, el, x, y, z: v.z });
      else spots.push({ id, el, x, y, z: v.z });
    }
    // frame / rib station tags: keep the nearer one when two would overlap
    tags.sort((p, q) => p.z - q.z);
    for (let i = 0; i < tags.length; i++) {
      const s = tags[i];
      let clash = false;
      for (let j = 0; j < i && !clash; j++) {
        const o = tags[j];
        clash = o.el.style.visibility === "visible" && Math.abs(o.x - s.x) < 54 && Math.abs(o.y - s.y) < 24;
      }
      s.el.style.visibility = clash ? "hidden" : "visible";
    }
    // declutter: where callouts would overlap, the selected one wins, then the nearest
    const sel = this.selected;
    spots.sort((p, q) => (p.id === sel ? -1 : q.id === sel ? 1 : p.z - q.z));
    for (let i = 0; i < spots.length; i++) {
      const s = spots[i];
      let clash = false;
      for (let j = 0; j < i && !clash; j++) {
        const o = spots[j];
        clash = o.el.style.visibility === "visible" && Math.hypot(o.x - s.x, o.y - s.y) < 27;
      }
      s.el.style.visibility = clash ? "hidden" : "visible";
    }
  }

  private frame = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    this.elapsed += dt;
    const t = this.elapsed;
    const { camera, controls } = this;

    // explode easing (+ gentle dolly so the assembly stays framed)
    if (this.eCur !== this.eTarget) {
      const prev = this.eCur;
      this.eCur += (this.eTarget - this.eCur) * (1 - Math.exp(-dt * (this.intro ? 1.7 : 4.5)));
      if (Math.abs(this.eTarget - this.eCur) < 5e-4) {
        this.eCur = this.eTarget;
        this.intro = false;
      }
      this.applyExplode();
      if (!this.tween) {
        const ratio = dolly(this.eCur) / dolly(prev);
        camera.position.sub(controls.target).multiplyScalar(ratio).add(controls.target);
      }
    }

    // camera tween (orbit-style interpolation around a moving target)
    if (this.tween) {
      const tw = this.tween;
      tw.k = Math.min(1, tw.k + dt / tw.dur);
      const k = easeInOut(tw.k);
      const q = new THREE.Quaternion().setFromUnitVectors(tw.d0, tw.d1);
      const dir = tw.d0.clone().applyQuaternion(new THREE.Quaternion().slerp(q, k));
      controls.target.lerpVectors(tw.t0, tw.t1, k);
      camera.position.copy(controls.target).addScaledVector(dir, THREE.MathUtils.lerp(tw.l0, tw.l1, k));
      if (tw.k >= 1) this.tween = null;
    }

    controls.autoRotate =
      this.autoRotate && !this.reducedMotion && !this.interacting && !this.tween && t - this.lastInteract > 2.5;
    controls.update();

    // gentle float
    if (!this.reducedMotion) {
      this.root.position.y = Math.sin(t * 0.8) * 0.035;
      this.root.rotation.x = Math.sin(t * 0.5) * 0.006;
    }

    // keep the soft key light (and its shadow frustum) centred on the assembly
    this.key.target.position.copy(HOME_TARGET);
    this.key.target.updateMatrixWorld();

    // hover picking (throttled to one raycast per frame)
    if (this.pointerDirty && this.pointerInside && !this.down) {
      this.pointerDirty = false;
      this.setHovered(this.pick());
    }

    // highlights
    const pulse = 0.38 + 0.14 * Math.sin(t * 3.2);
    for (const r of this.recs) {
      const sel = r.partId === this.selected;
      const hov = r.partId === this.hovered;
      const level = sel ? pulse : hov ? 0.15 : 0;
      r.alu.emissiveIntensity = level;
      if (r.glass) r.glass.emissiveIntensity = level * 2.5;
      r.ghost.uniforms.uBoost.value = hov ? 1.4 : 0;
    }
    this.accentMat.emissiveIntensity = this.reducedMotion ? 0.7 : 0.6 + 0.35 * Math.sin(t * 2.4);

    if (this.anaglyph && this.effect) {
      const dist = camera.position.distanceTo(controls.target);
      this.effect.planeDistance = dist;
      this.effect.eyeSep = dist * 0.034;
      this.effect.render(this.scene, camera);
    } else {
      this.renderer.render(this.scene, camera);
    }

    this.updateLabels();

    if (!this.ready) {
      this.ready = true;
      this.cb.onReady();
    }
  };
}
