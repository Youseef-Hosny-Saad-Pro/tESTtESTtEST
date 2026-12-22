/**
 * Procedural geometry for the A220 center mid fuselage (ATA 53-40, FR 39 – FR 51).
 *
 * Axes: +X aft, +Y up, +Z lateral. Units are metres.
 * Angles (phi) are measured around the fuselage axis from the crown:
 * phi = 0 is the top, +90° is the +Z side, 180° is the keel.
 *
 * This module is DOM-free so it can be exercised in Node.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { PartId } from "../data/parts";

const rad = (d: number) => (d * Math.PI) / 180;

/* ---------- Reference dimensions ---------- */
export const R = 1.85;
export const PITCH = 0.5334;
export const frameX = (n: number) => (n - 45) * PITCH;
export const X0 = frameX(39);
export const X1 = frameX(51);
export const LEN = X1 - X0;

export const PHI_S = rad(116); // lower edge of the upper shell
export const PHI_W = rad(74); // window belt centreline
const WIN_W = 0.28;
const WIN_H = 0.4;
const WIN_R = 0.115;
const WINDOW_BAYS = [0, 1, 2, 3, 6, 7, 8, 9, 10, 11];

const DOOR_X = frameX(44);
const DOOR_W = 0.51;
const DOOR_H = 0.92;
const DOOR_R = 0.11;
const PHI_D = rad(72);

export const X_FS = frameX(40) + 0.06; // front spar — lands on frame FR 40
export const X_RS = frameX(48) - 0.06; // rear spar — lands on frame FR 48
const Z_W = 1.76; // wing box half span (to root rib)

/** Spanwise rib stations of the center wing box (RIB 0 on the centreline). */
export const RIBS: { name: string; z: number; tagX: number }[] = [
  { name: "RIB 3L", z: -Z_W, tagX: 0.22 },
  { name: "RIB 2L", z: -1.18, tagX: 0.32 },
  { name: "RIB 1L", z: -0.59, tagX: 0.78 },
  { name: "RIB 0", z: 0, tagX: 0.52 },
  { name: "RIB 1R", z: 0.59, tagX: 0.78 },
  { name: "RIB 2R", z: 1.18, tagX: 0.32 },
  { name: "RIB 3R", z: Z_W, tagX: 0.22 },
];

const chord = (x: number) => {
  const t = (x - X_FS) / (X_RS - X_FS);
  return 4 * t * (1 - t);
};
const yUp = (x: number) => -0.94 + 0.1 * chord(x);
const yLo = (x: number) => -1.66 - 0.07 * chord(x);

const PF_A = X_RS + 0.03;
const PF_B = X1;
const yPF = (x: number) => {
  const u = Math.min(1.2, Math.max(0, (x - PF_A) / (PF_B - PF_A)));
  return -0.94 - 0.1 * u * u;
};

export const topAt = (x: number) => yUp(x);

const slope = (f: (x: number) => number, x: number) => (f(x + 1e-3) - f(x - 1e-3)) / 2e-3;

/* ---------- Skin cutouts (shared with texture + picking code) ---------- */
export interface Cutout {
  x: number;
  phi: number;
  w: number;
  h: number;
  r: number;
  door: boolean;
}

export function skinCutouts(): Cutout[] {
  const out: Cutout[] = [];
  for (const s of [1, -1]) {
    for (const bay of WINDOW_BAYS) {
      out.push({ x: X0 + (bay + 0.5) * PITCH, phi: s * PHI_W, w: WIN_W, h: WIN_H, r: WIN_R, door: false });
    }
    out.push({ x: DOOR_X, phi: s * PHI_D, w: DOOR_W, h: DOOR_H, r: DOOR_R, door: true });
  }
  return out;
}

export const skinU = (x: number) => (x - X0) / LEN;
export const skinV = (phi: number) => (phi + PHI_S) / (2 * PHI_S);

const CUTOUTS = skinCutouts();

/** True when a skin UV coordinate falls inside a window or door opening. */
export function isSkinHole(u: number, v: number): boolean {
  const x = X0 + u * LEN;
  const phi = -PHI_S + v * 2 * PHI_S;
  for (const c of CUTOUTS) {
    const dx = Math.abs(x - c.x);
    const ds = Math.abs(phi - c.phi) * R;
    if (dx > c.w / 2 || ds > c.h / 2) continue;
    const qx = dx - (c.w / 2 - c.r);
    const qy = ds - (c.h / 2 - c.r);
    if (qx <= 0 || qy <= 0) return true;
    if (qx * qx + qy * qy <= c.r * c.r) return true;
  }
  return false;
}

/* ---------- Low-level helpers ---------- */

/** Make triangle winding agree with the stored vertex normals. */
export function fixWinding<T extends THREE.BufferGeometry>(g: T): T {
  const pos = g.attributes.position as THREE.BufferAttribute;
  const nor = g.attributes.normal as THREE.BufferAttribute;
  const index = g.index;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  const m = new THREE.Vector3();
  const tris = (index ? index.count : pos.count) / 3;
  for (let t = 0; t < tris; t++) {
    const i0 = index ? index.getX(t * 3) : t * 3;
    const i1 = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    a.fromBufferAttribute(pos, i0);
    b.fromBufferAttribute(pos, i1);
    c.fromBufferAttribute(pos, i2);
    n.subVectors(b, a).cross(m.subVectors(c, a));
    m.set(
      nor.getX(i0) + nor.getX(i1) + nor.getX(i2),
      nor.getY(i0) + nor.getY(i1) + nor.getY(i2),
      nor.getZ(i0) + nor.getZ(i1) + nor.getZ(i2),
    );
    if (n.dot(m) >= 0) continue;
    if (index) {
      index.setX(t * 3 + 1, i2);
      index.setX(t * 3 + 2, i1);
    } else {
      for (const key of Object.keys(g.attributes)) {
        const attr = g.attributes[key] as THREE.BufferAttribute;
        for (let k = 0; k < attr.itemSize; k++) {
          const tmp = attr.getComponent(i1, k);
          attr.setComponent(i1, k, attr.getComponent(i2, k));
          attr.setComponent(i2, k, tmp);
        }
      }
    }
  }
  return g;
}

function fromArrays(pos: number[], nor: number[], idx: number[], uv?: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv ?? new Array((pos.length / 3) * 2).fill(0), 2));
  g.setIndex(idx);
  return fixWinding(g);
}

/** Merge arbitrary geometries into a single non-indexed geometry with position/normal/uv. */
function merge(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const prepared = list.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    for (const key of Object.keys(n.attributes)) {
      if (key !== "position" && key !== "normal" && key !== "uv") n.deleteAttribute(key);
    }
    if (!n.attributes.uv) {
      n.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
    }
    n.clearGroups();
    return n;
  });
  const merged = mergeGeometries(prepared, false);
  if (!merged) throw new Error("Geometry merge failed");
  prepared.forEach((g) => g.dispose());
  return merged;
}

/** Rectangular section [xa,xb] × [ra,rb] swept around the fuselage axis from pa to pb. */
function arcBand(xa: number, xb: number, ra: number, rb: number, pa: number, pb: number, caps = true): THREE.BufferGeometry {
  const n = Math.max(2, Math.ceil(Math.abs(pb - pa) / rad(3)));
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const faces: [number, number, number, number, number][] = [
    [xa, rb, xb, rb, 0],
    [xa, ra, xb, ra, 1],
    [xa, ra, xa, rb, 2],
    [xb, ra, xb, rb, 3],
  ];
  for (const [x1, r1, x2, r2, k] of faces) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const p = pa + ((pb - pa) * i) / n;
      const c = Math.cos(p);
      const s = Math.sin(p);
      const nn = k === 0 ? [0, c, s] : k === 1 ? [0, -c, -s] : k === 2 ? [-1, 0, 0] : [1, 0, 0];
      pos.push(x1, r1 * c, r1 * s, x2, r2 * c, r2 * s);
      nor.push(...nn, ...nn);
    }
    for (let i = 0; i < n; i++) {
      const a = base + i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  if (caps) {
    const dir = Math.sign(pb - pa) || 1;
    for (const [p, sign] of [
      [pa, -1],
      [pb, 1],
    ]) {
      const c = Math.cos(p);
      const s = Math.sin(p);
      const t = [0, -s * sign * dir, c * sign * dir];
      const base = pos.length / 3;
      pos.push(xa, ra * c, ra * s, xb, ra * c, ra * s, xb, rb * c, rb * s, xa, rb * c, rb * s);
      nor.push(...t, ...t, ...t, ...t);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  return fromArrays(pos, nor, idx);
}

/** Slab bounded above/below by two curves y(x), extruded between za and zb. Smooth normals along x. */
function curvedSlab(
  xa: number,
  xb: number,
  top: (x: number) => number,
  bot: (x: number) => number,
  z1: number,
  z2: number,
  nx = 24,
): THREE.BufferGeometry {
  const za = Math.min(z1, z2);
  const zb = Math.max(z1, z2);
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const strip = (emit: (x: number) => void) => {
    const base = pos.length / 3;
    for (let i = 0; i <= nx; i++) emit(xa + ((xb - xa) * i) / nx);
    for (let i = 0; i < nx; i++) {
      const a = base + i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  };
  strip((x) => {
    const s = slope(top, x);
    const l = Math.hypot(s, 1);
    pos.push(x, top(x), za, x, top(x), zb);
    nor.push(-s / l, 1 / l, 0, -s / l, 1 / l, 0);
  });
  strip((x) => {
    const s = slope(bot, x);
    const l = Math.hypot(s, 1);
    pos.push(x, bot(x), za, x, bot(x), zb);
    nor.push(s / l, -1 / l, 0, s / l, -1 / l, 0);
  });
  strip((x) => {
    pos.push(x, top(x), za, x, bot(x), za);
    nor.push(0, 0, -1, 0, 0, -1);
  });
  strip((x) => {
    pos.push(x, top(x), zb, x, bot(x), zb);
    nor.push(0, 0, 1, 0, 0, 1);
  });
  for (const [x, sx] of [
    [xa, -1],
    [xb, 1],
  ]) {
    const base = pos.length / 3;
    pos.push(x, top(x), za, x, top(x), zb, x, bot(x), zb, x, bot(x), za);
    nor.push(sx, 0, 0, sx, 0, 0, sx, 0, 0, sx, 0, 0);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return fromArrays(pos, nor, idx);
}

const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
  new THREE.BoxGeometry(w, h, d).translate(x, y, z);

const cylY = (r: number, h: number, x: number, y: number, z: number, seg = 12) =>
  new THREE.CylinderGeometry(r, r, h, seg).translate(x, y, z);

const cylZ = (r: number, h: number, x: number, y: number, z: number, seg = 12) =>
  new THREE.CylinderGeometry(r, r, h, seg).rotateX(Math.PI / 2).translate(x, y, z);

/** Box running along X, positioned on the fuselage circle at angle phi and radius rc. */
const radialBox = (xa: number, xb: number, rc: number, phi: number, radialH: number, tangW: number) =>
  new THREE.BoxGeometry(xb - xa, radialH, tangW).translate((xa + xb) / 2, rc, 0).rotateX(phi);

/** Closed rounded-rectangle loop wrapped onto a cylinder of radius r. */
function roundedRectLoop(cx: number, cphi: number, w: number, h: number, rr: number, r: number): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const push = (dx: number, ds: number) => {
    const p = cphi + ds / R;
    pts.push(new THREE.Vector3(cx + dx, r * Math.cos(p), r * Math.sin(p)));
  };
  const hw = w / 2 - rr;
  const hh = h / 2 - rr;
  const corners: [number, number, number][] = [
    [hw, hh, 0],
    [-hw, hh, Math.PI / 2],
    [-hw, -hh, Math.PI],
    [hw, -hh, 1.5 * Math.PI],
  ];
  const NC = 5;
  corners.forEach(([ox, oy, a0], ci) => {
    for (let i = 0; i <= NC; i++) {
      const a = a0 + ((Math.PI / 2) * i) / NC;
      push(ox + rr * Math.cos(a), oy + rr * Math.sin(a));
    }
    const [nx, ny, na] = corners[(ci + 1) % 4];
    const ex = ox + rr * Math.cos(a0 + Math.PI / 2);
    const ey = oy + rr * Math.sin(a0 + Math.PI / 2);
    const sx = nx + rr * Math.cos(na);
    const sy = ny + rr * Math.sin(na);
    const len = Math.hypot(sx - ex, sy - ey);
    const NS = Math.max(1, Math.round(len / 0.12));
    for (let i = 1; i <= NS; i++) {
      const t = i / (NS + 1);
      push(ex + (sx - ex) * t, ey + (sy - ey) * t);
    }
  });
  return pts;
}

const loopTube = (pts: THREE.Vector3[], radius: number, tubular: number) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, "centripetal"), tubular, radius, 6, true);

/** Small deterministic PRNG so the model is identical on every load. */
function mulberry(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Part builders ---------- */

export type MeshKind = "solid" | "shell" | "accent";

export interface MeshSpec {
  geometry: THREE.BufferGeometry;
  /** solid = always metal · shell = turns to glass in glass view · accent = blue anodised marker */
  kind: MeshKind;
  /** uses the skin alpha / rivet maps */
  skinMaps?: boolean;
  /** lateral side for mirrored explode offsets */
  side?: 1 | -1;
}

export interface PartGeometry {
  id: PartId;
  meshes: MeshSpec[];
}

function buildSkinUpper(): THREE.BufferGeometry {
  const nx = 72;
  const np = 132;
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= np; j++) {
    const p = -PHI_S + (2 * PHI_S * j) / np;
    const c = Math.cos(p);
    const s = Math.sin(p);
    for (let i = 0; i <= nx; i++) {
      pos.push(X0 + (LEN * i) / nx, R * c, R * s);
      nor.push(0, c, s);
      uv.push(i / nx, j / np);
    }
  }
  for (let j = 0; j < np; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      const b = a + 1;
      const c = a + nx + 1;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  return fromArrays(pos, nor, idx, uv);
}

function buildSkinLowerLobe(): THREE.BufferGeometry {
  const nx = 12;
  const np = 44;
  const pa = PHI_S;
  const pb = 2 * Math.PI - PHI_S;
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= np; j++) {
    const p = pa + ((pb - pa) * j) / np;
    const c = Math.cos(p);
    const s = Math.sin(p);
    for (let i = 0; i <= nx; i++) {
      pos.push(X0 + ((X_FS - X0) * i) / nx, R * c, R * s);
      nor.push(0, c, s);
    }
  }
  for (let j = 0; j < np; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      idx.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
    }
  }
  return fromArrays(pos, nor, idx);
}

function buildWindowFrames(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  for (const c of CUTOUTS) {
    if (c.door) continue;
    list.push(loopTube(roundedRectLoop(c.x, c.phi, c.w + 0.02, c.h + 0.02, c.r, R - 0.012), 0.017, 56));
  }
  return merge(list);
}

function buildFrames(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  const doorHalf = DOOR_H / 2 / R + rad(3);
  for (let n = 39; n <= 51; n++) {
    const x = frameX(n);
    const full = n <= 39;
    let ranges: [number, number][];
    if (full) ranges = [[-Math.PI, Math.PI]];
    else if (n === 44)
      ranges = [
        [-PHI_S, -(PHI_D + doorHalf)],
        [-(PHI_D - doorHalf), PHI_D - doorHalf],
        [PHI_D + doorHalf, PHI_S],
      ];
    else ranges = [[-PHI_S, PHI_S]];
    for (const [pa, pb] of ranges) {
      list.push(arcBand(x - 0.006, x + 0.006, R - 0.115, R - 0.003, pa, pb, !full)); // web
      list.push(arcBand(x - 0.008, x + 0.036, R - 0.127, R - 0.113, pa, pb, !full)); // inner flange
      list.push(arcBand(x - 0.034, x + 0.008, R - 0.016, R - 0.003, pa, pb, !full)); // foot
    }
  }
  return merge(list);
}

function buildStringers(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  const doorLo = 72 - 17.5;
  const doorHi = 72 + 17.5;
  for (let k = -19; k <= 19; k++) {
    const d = k * 6;
    const a = Math.abs(d);
    if (a >= 68 && a <= 80) continue; // window belt
    const spans: [number, number][] =
      a > doorLo && a < doorHi
        ? [
            [X0, DOOR_X - 0.322],
            [DOOR_X + 0.322, X1],
          ]
        : [[X0, X1]];
    for (const [xa, xb] of spans) list.push(radialBox(xa, xb, R - 0.018, rad(d), 0.03, 0.022));
  }
  for (let d = 120; d <= 240; d += 6) list.push(radialBox(X0, X_FS, R - 0.018, rad(d), 0.03, 0.022));
  return merge(list);
}

function buildDoorSurround(s: 1 | -1): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1]) {
    const xe = DOOR_X + sx * 0.31;
    list.push(arcBand(xe - 0.012, xe + 0.012, R - 0.16, R - 0.003, s * rad(46), s * rad(98)));
    list.push(arcBand(xe - 0.032, xe + 0.032, R - 0.172, R - 0.158, s * rad(46), s * rad(98)));
    // door stop fittings
    for (const off of [-0.32, -0.16, 0, 0.16, 0.32]) {
      const xs = DOOR_X + sx * 0.278;
      list.push(radialBox(xs - 0.022, xs + 0.022, R - 0.07, s * (PHI_D + off / R), 0.05, 0.05));
    }
    // intercostals between edge frame and neighbouring frame
    for (const d of [63, 72, 81]) {
      const xa = sx < 0 ? frameX(43) + 0.008 : xe + 0.012;
      const xb = sx < 0 ? xe - 0.012 : frameX(45) - 0.008;
      list.push(radialBox(xa, xb, R - 0.05, s * rad(d), 0.09, 0.016));
    }
  }
  const sillOff = DOOR_H / 2 / R + rad(2);
  for (const p of [PHI_D - sillOff, PHI_D + sillOff]) {
    list.push(radialBox(frameX(43), frameX(45), R - 0.07, s * p, 0.13, 0.028));
    list.push(radialBox(frameX(43), frameX(45), R - 0.141, s * p, 0.014, 0.078));
  }
  list.push(loopTube(roundedRectLoop(DOOR_X, s * PHI_D, DOOR_W + 0.04, DOOR_H + 0.04, DOOR_R, R - 0.03), 0.03, 96));
  return merge(list);
}

function buildFloor(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  const len = 2 * Math.sqrt((R - 0.12) ** 2 - 0.61 ** 2);
  for (let n = 39; n <= 51; n++) {
    const x = frameX(n) + (n === 51 ? -0.03 : 0.03);
    list.push(box(0.012, 0.12, len, x, -0.61, 0));
    list.push(box(0.05, 0.012, len, x, -0.556, 0));
    list.push(box(0.05, 0.012, len, x, -0.664, 0));
    for (const z of [-1, 1]) {
      if (n <= 40) {
        const yb = -Math.sqrt((R - 0.127) ** 2 - 1.2 ** 2);
        list.push(cylY(0.018, -0.67 - yb, x, (-0.67 + yb) / 2, z * 1.2, 10));
      } else if (n >= 41 && n <= 47) {
        const yb = yUp(x);
        list.push(cylY(0.015, -0.67 - yb, x, (-0.67 + yb) / 2, z * 0.7, 8));
      } else if (n >= 48 && n <= 50) {
        const yb = yPF(x);
        list.push(cylY(0.015, -0.67 - yb, x, (-0.67 + yb) / 2, z * 0.7, 8));
      }
    }
  }
  for (const z of [-1.12, -0.42, 0.42, 1.12]) list.push(box(LEN, 0.03, 0.06, 0, -0.535, z));
  return merge(list);
}

const COVERS: [number, number][] = [
  [X_FS + 0.85, -0.55],
  [X_FS + 1.75, 0.4],
  [X_FS + 2.5, -0.95],
  [X_FS + 1.2, 1.2],
];

function buildCwbUpper(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  list.push(curvedSlab(X_FS - 0.04, X_RS + 0.04, yUp, (x) => yUp(x) - 0.024, -Z_W, Z_W, 44));
  // spanwise stringers on the underside of the panel
  for (let i = 1; i <= 9; i++) {
    const x = X_FS + ((X_RS - X_FS) * i) / 10;
    list.push(box(0.02, 0.062, 2 * Z_W - 0.1, x, yUp(x) - 0.055, 0));
  }
  // access covers with their bolt circles
  for (const [x, z] of COVERS) {
    const parts: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.19, 0.19, 0.014, 36).translate(0, 0.007, 0)];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      parts.push(cylY(0.011, 0.012, Math.cos(a) * 0.165, 0.02, Math.sin(a) * 0.165, 6));
    }
    const cover = merge(parts);
    cover.rotateZ(Math.atan(slope(yUp, x)));
    cover.translate(x, yUp(x), z);
    list.push(cover);
  }
  return merge(list);
}

function buildCwbLower(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  list.push(curvedSlab(X_FS - 0.04, X_RS + 0.04, (x) => yLo(x) + 0.024, yLo, -Z_W, Z_W, 44));
  for (let i = 1; i <= 9; i++) {
    const x = X_FS + ((X_RS - X_FS) * i) / 10;
    list.push(box(0.02, 0.062, 2 * Z_W - 0.1, x, yLo(x) + 0.055, 0));
  }
  return merge(list);
}

function buildCwbSpars(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  for (const x of [X_FS, X_RS]) {
    const top = yUp(x) - 0.024;
    const bot = yLo(x) + 0.024;
    const mid = (top + bot) / 2;
    const holes: WebHole[] = [];
    for (const z of [-1.34, -0.5, 0.5, 1.34]) holes.push({ kind: "circle", cx: z, cy: mid, r: 0.145 });
    for (const z of [-0.92, 0.92]) holes.push({ kind: "round", cx: z, cy: mid, w: 0.3, h: 0.14, r: 0.045 });
    list.push(zPlate(x, -Z_W, Z_W, bot, top, 0.03, holes));
    list.push(box(0.11, 0.034, 2 * Z_W, x, top - 0.017, 0));
    list.push(box(0.11, 0.034, 2 * Z_W, x, bot + 0.017, 0));
    for (const z of [-1.72, -0.92, 0, 0.92, 1.72]) list.push(box(0.045, top - bot - 0.05, 0.018, x, mid, z));
  }
  return merge(list);
}

function buildCwbRibs(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  for (const rib of RIBS) {
    if (rib.name.endsWith("L") || rib.name.endsWith("R")) {
      if (rib.name.startsWith("RIB 3")) continue; // root ribs are modelled separately
    }
    list.push(ribWeb(rib.z, ribHoles(false), 0.016));
  }
  return merge(list);
}

/** Root rib on the fuselage side: RIB 3L / RIB 3R, machined rather than composite. */
function buildRib3(s: 1 | -1): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  list.push(ribWeb(s * Z_W, ribHoles(true), 0.022));
  list.push(curvedSlab(X_FS, X_RS, (x) => yUp(x) - 0.024, (x) => yUp(x) - 0.058, s * (Z_W - 0.055), s * Z_W + s * 0.012, 32));
  list.push(curvedSlab(X_FS, X_RS, (x) => yLo(x) + 0.024, (x) => yLo(x) + 0.058, s * (Z_W - 0.055), s * Z_W + s * 0.012, 32));
  for (let i = 0; i < 8; i++) {
    const x = X_FS + 0.28 + i * 0.36;
    if (x > X_RS - 0.12) break;
    const h = yUp(x) - yLo(x) - 0.13;
    list.push(box(0.022, h, 0.048, x, (yUp(x) + yLo(x)) / 2, s * (Z_W + 0.024)));
  }
  return merge(list);
}

function buildCruciform(s: 1 | -1): THREE.BufferGeometry {
  const zc = s * 1.705;
  const list: THREE.BufferGeometry[] = [];
  list.push(curvedSlab(X_FS, X_RS, (x) => yUp(x) + 0.15, (x) => yUp(x) - 0.1, zc - 0.015, zc + 0.015, 32));
  list.push(curvedSlab(X_FS, X_RS, (x) => yUp(x) + 0.032, (x) => yUp(x) + 0.002, zc - s * 0.13, zc + s * 0.09, 32));
  for (let x = X_FS + 0.08; x < X_RS - 0.05; x += 0.11) {
    const rot = Math.atan(slope(yUp, x));
    for (const z of [zc - s * 0.075, zc + s * 0.055]) {
      const b = new THREE.CylinderGeometry(0.013, 0.013, 0.016, 6).rotateZ(rot);
      b.translate(x, yUp(x) + 0.04, z);
      list.push(b);
    }
    list.push(cylZ(0.012, 0.052, x + 0.055, yUp(x + 0.055) + 0.1, zc, 6));
  }
  return merge(list);
}

function buildPressureFloorPanel(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  list.push(curvedSlab(PF_A, PF_B, yPF, (x) => yPF(x) - 0.018, -1.6, 1.6, 20));
  for (const s of [-1, 1]) {
    list.push(curvedSlab(PF_A, PF_B, () => -0.8, yPF, s * 1.6 - 0.01, s * 1.6 + 0.01, 20));
  }
  return merge(list);
}

function buildPressureFloorBeams(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  for (const z of [-1.1, -0.55, 0, 0.55, 1.1]) {
    list.push(curvedSlab(PF_A, PF_B, (x) => yPF(x) - 0.018, (x) => yPF(x) - 0.15, z - 0.01, z + 0.01, 20));
    list.push(curvedSlab(PF_A, PF_B, (x) => yPF(x) - 0.15, (x) => yPF(x) - 0.164, z - 0.04, z + 0.04, 20));
  }
  for (let n = 48; n <= 51; n++) {
    const x = n === 51 ? X1 - 0.011 : frameX(n);
    list.push(box(0.022, 0.05, 3.18, x, yPF(x) + 0.025, 0));
  }
  const rnd = mulberry(77);
  for (let i = 0; i < 12; i++) {
    const x = PF_A + 0.15 + rnd() * (PF_B - PF_A - 0.3);
    const z = (rnd() * 2 - 1) * 1.4;
    list.push(new THREE.BoxGeometry(0.06, 0.04, 0.035).rotateY(rnd() * Math.PI).translate(x, yPF(x) + 0.02, z));
  }
  return merge(list);
}

function buildKeelBeam(): THREE.BufferGeometry {
  const xa = X_RS + 0.015;
  const xb = X1 + 1.4;
  const xT = X1 + 0.2;
  const yT = -1.46;
  const yB = (x: number) => (x < xT ? -1.74 : -1.74 + (0.14 * (x - xT)) / (xb - xT));
  const list: THREE.BufferGeometry[] = [];
  list.push(curvedSlab(xa, xb, () => yT, () => yT - 0.022, -0.21, 0.21, 4));
  list.push(curvedSlab(xa, xb, (x) => yB(x) + 0.022, yB, -0.21, 0.21, 36));
  for (const z of [-0.18, 0.18]) {
    list.push(curvedSlab(xa, xb, () => yT - 0.022, (x) => yB(x) + 0.022, z - 0.008, z + 0.008, 36));
  }
  for (let x = xa + 0.16; x < xb - 0.05; x += 0.32) {
    const h = yT - yB(x) - 0.05;
    const yc = (yT + yB(x)) / 2;
    list.push(box(0.016, h, 0.024, x, yc, 0.2));
    list.push(box(0.016, h, 0.024, x, yc, -0.2));
    list.push(box(0.012, h, 0.34, x + 0.16, yc, 0)); // internal diaphragm
  }
  list.push(box(0.06, 0.36, 0.52, xa + 0.03, -1.59, 0)); // forward attach fitting
  return merge(list);
}

function buildFuselageLongeron(s: 1 | -1): THREE.BufferGeometry {
  const z = s * 1.42;
  const xa = X_RS + 0.015;
  const xb = X1 + 1.1;
  const yT = -1.22;
  const yB = (x: number) => (x < X1 ? -1.38 : -1.38 + (0.09 * (x - X1)) / (xb - X1));
  const list: THREE.BufferGeometry[] = [];
  list.push(curvedSlab(xa, xb, () => yT, () => yT - 0.018, z - 0.06, z + 0.06, 4));
  list.push(curvedSlab(xa, xb, () => yT - 0.018, (x) => yB(x) + 0.018, z - 0.011, z + 0.011, 30));
  list.push(curvedSlab(xa, xb, (x) => yB(x) + 0.018, yB, z - 0.06, z + 0.06, 30));
  for (let n = 48; n <= 51; n++) {
    const x = frameX(n) - (n === 51 ? 0.02 : 0);
    const top = yPF(x) - 0.018;
    list.push(box(0.03, top - yT, 0.05, x, (top + yT) / 2, z));
  }
  for (let x = xa + 0.25; x < xb - 0.1; x += 0.36) {
    const h = yT - yB(x) - 0.04;
    list.push(box(0.014, h, 0.1, x, (yT + yB(x)) / 2, z));
  }
  return merge(list);
}

function buildExternalLongeron(s: 1 | -1): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  list.push(radialBox(frameX(47), X1 + 0.25, R + 0.04, s * rad(113.5), 0.075, 0.1));
  list.push(radialBox(frameX(47), X1 + 0.25, R + 0.012, s * rad(113.5), 0.02, 0.16));
  for (let n = 47; n <= 51; n++) {
    const x = frameX(n);
    list.push(arcBand(x - 0.022, x + 0.022, R + 0.002, R + 0.014, s * rad(97), s * rad(111)));
  }
  return merge(list);
}

function buildSwingLink(s: 1 | -1): THREE.BufferGeometry {
  const x0 = frameX(50) + 0.25;
  const z = s * 1.42;
  const link = merge([
    box(0.06, 0.4, 0.03, 0, -0.2, 0),
    cylZ(0.052, 0.046, 0, 0, 0, 20),
    cylZ(0.052, 0.046, 0, -0.4, 0, 20),
    cylZ(0.02, 0.13, 0, 0, 0, 10),
    cylZ(0.02, 0.13, 0, -0.4, 0, 10),
  ]);
  link.rotateZ(0.24);
  link.rotateX(-s * 0.1);
  link.translate(x0, -1.47, z);
  return merge([
    link,
    box(0.14, 0.1, 0.03, x0, -1.43, z - 0.045),
    box(0.14, 0.1, 0.03, x0, -1.43, z + 0.045),
    box(0.18, 0.02, 0.13, x0, -1.39, z),
  ]);
}

function fairingPoints(s: 1 | -1): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (const dx of [0.45, 1.6, 2.75]) {
    const x = X_FS + dx;
    pts.push([x, yLo(x) + 0.14, s * (Z_W + 0.03)]);
  }
  pts.push([frameX(49.5), -1.3, s * (1.42 + 0.075)]);
  return pts;
}

function buildFairingBrackets(s: 1 | -1): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  for (const [x, y, z] of fairingPoints(s)) {
    list.push(box(0.13, 0.11, 0.04, x, y, z));
    list.push(box(0.02, 0.11, 0.07, x - 0.055, y, z + s * 0.03));
    list.push(box(0.02, 0.11, 0.07, x + 0.055, y, z + s * 0.03));
  }
  return merge(list);
}

function buildFairingStuds(s: 1 | -1): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  for (const [x, y, z] of fairingPoints(s)) {
    list.push(cylZ(0.046, 0.08, x, y, z + s * 0.055, 24));
    list.push(new THREE.SphereGeometry(0.046, 20, 12).scale(1, 1, 0.45).translate(x, y, z + s * 0.095));
  }
  return merge(list);
}

/** Lightening hole or rounded pass-through cutout in a web. */
type WebHole =
  | { kind: "circle"; cx: number; cy: number; r: number }
  | { kind: "round"; cx: number; cy: number; w: number; h: number; r: number };

function holePath(h: WebHole): THREE.Path {
  const p = new THREE.Path();
  if (h.kind === "circle") {
    p.absarc(h.cx, h.cy, h.r, 0, Math.PI * 2, false);
    return p;
  }
  const { cx, cy, w, h: hh, r } = h;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - hh / 2;
  const y1 = cy + hh / 2;
  p.moveTo(x0 + r, y0);
  p.lineTo(x1 - r, y0);
  p.quadraticCurveTo(x1, y0, x1, y0 + r);
  p.lineTo(x1, y1 - r);
  p.quadraticCurveTo(x1, y1, x1 - r, y1);
  p.lineTo(x0 + r, y1);
  p.quadraticCurveTo(x0, y1, x0, y1 - r);
  p.lineTo(x0, y0 + r);
  p.quadraticCurveTo(x0, y0, x0 + r, y0);
  p.closePath();
  return p;
}

/** Vertical plate lying in the y-z plane — a spar web — with optional holes. */
function zPlate(
  xCenter: number,
  z0: number,
  z1: number,
  y0: number,
  y1: number,
  t: number,
  holes: WebHole[],
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(z0, y0);
  shape.lineTo(z1, y0);
  shape.lineTo(z1, y1);
  shape.lineTo(z0, y1);
  shape.closePath();
  for (const h of holes) shape.holes.push(holePath(h));
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 20 });
  g.rotateY(-Math.PI / 2);
  g.translate(xCenter + t / 2, 0, 0);
  return g;
}

/** Chordwise rib web at station z, edged to the upper and lower covers. */
function ribWeb(z: number, holes: WebHole[], t: number): THREE.BufferGeometry {
  const N = 36;
  const shape = new THREE.Shape();
  const xAt = (i: number) => X_FS + 0.016 + ((X_RS - X_FS - 0.032) * i) / N;
  for (let i = 0; i <= N; i++) {
    const x = xAt(i);
    if (i === 0) shape.moveTo(x, yUp(x) - 0.024);
    else shape.lineTo(x, yUp(x) - 0.024);
  }
  for (let i = N; i >= 0; i--) shape.lineTo(xAt(i), yLo(xAt(i)) + 0.024);
  shape.closePath();
  for (const h of holes) shape.holes.push(holePath(h));
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 24 });
  g.translate(0, 0, z - t / 2);
  return g;
}

/** Lightening holes low in the web, pass-through cutouts high in the web for ducts and harnesses. */
function ribHoles(root: boolean): WebHole[] {
  const holes: WebHole[] = [];
  for (const f of root ? [0.22, 0.58] : [0.24, 0.66]) {
    const x = X_FS + (X_RS - X_FS) * f;
    const yBot = yLo(x) + 0.024;
    const d = yUp(x) - yLo(x) - 0.048;
    holes.push({ kind: "circle", cx: x, cy: yBot + d * 0.32, r: root ? 0.18 : 0.15 });
  }
  for (const f of root ? [0.4, 0.78] : [0.42, 0.82]) {
    const x = X_FS + (X_RS - X_FS) * f;
    const yTop = yUp(x) - 0.024;
    const d = yUp(x) - yLo(x) - 0.048;
    holes.push({ kind: "round", cx: x, cy: yTop - d * 0.2, w: 0.28, h: 0.12, r: 0.035 });
  }
  return holes;
}

/** Swept outer-wing spar stub growing outboard from the root rib. */
function outerSparStub(s: 1 | -1, xRoot: number, span: number): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  const sweep = 0.42;
  const N = 7;
  const th = Math.atan2(sweep, s);
  for (let i = 0; i < N; i++) {
    const ta = (span * i) / N;
    const tb = (span * (i + 1)) / N;
    const tm = (ta + tb) / 2;
    const L = (tb - ta) / Math.cos(Math.atan(sweep)) + 0.004;
    const depth = 0.6 - 0.1 * tm;
    const yMid = yUp(xRoot) - 0.03 - depth / 2;
    const g = merge([
      box(0.05, depth, L, 0, 0, 0),
      box(0.13, 0.034, L, 0, depth / 2 - 0.017, 0),
      box(0.13, 0.034, L, 0, -depth / 2 + 0.017, 0),
    ]);
    g.rotateY(th);
    g.translate(xRoot + sweep * tm, yMid, s * (Z_W + tm));
    list.push(g);
  }
  return merge(list);
}

function buildOuterWing(s: 1 | -1): THREE.BufferGeometry {
  return merge([outerSparStub(s, X_FS, 1.4), outerSparStub(s, X_RS, 1.5)]);
}

/** Splice fittings joining the box spars to the outer wing spars across the root joint. */
function buildSplice(s: 1 | -1): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  for (const x of [X_FS, X_RS]) {
    const top = yUp(x) - 0.03;
    const bot = yLo(x) + 0.03;
    list.push(zPlate(x, s * (Z_W - 0.06), s * (Z_W + 0.2), bot + 0.04, top - 0.04, 0.02, []));
    list.push(box(0.5, 0.022, 0.24, x, top - 0.045, s * (Z_W + 0.05)));
    list.push(box(0.5, 0.022, 0.24, x, bot + 0.045, s * (Z_W + 0.05)));
    for (let i = 0; i < 6; i++) {
      const y = bot + 0.1 + ((top - bot - 0.2) * i) / 5;
      list.push(cylZ(0.013, 0.05, x, y, s * (Z_W + 0.12), 8));
    }
  }
  return merge(list);
}

/** Triform fitting at the forward end of the root joint: web plus upper and lower legs. */
function buildTriform(s: 1 | -1): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  const zc = s * (Z_W + 0.24);
  const xa = X_FS + 0.02;
  const xb = X_FS + 0.56;
  list.push(curvedSlab(xa, xb, (x) => yUp(x) - 0.03, (x) => yLo(x) + 0.03, zc - s * 0.012, zc + s * 0.012, 18));
  list.push(curvedSlab(xa, xb, (x) => yUp(x) - 0.03, (x) => yUp(x) - 0.064, s * (Z_W - 0.02), zc + s * 0.1, 18));
  list.push(curvedSlab(xa, xb, (x) => yLo(x) + 0.03, (x) => yLo(x) + 0.064, s * (Z_W - 0.02), zc + s * 0.1, 18));
  list.push(curvedSlab(X_FS - 0.02, X_FS + 0.24, (x) => yUp(x) - 0.03, (x) => yLo(x) + 0.03, s * (Z_W - 0.02), zc, 18));
  return merge(list);
}

/** Butt strap splicing the center box lower skin to the outer wing lower skin. */
function buildButtStrap(s: 1 | -1): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  list.push(
    curvedSlab(X_FS - 0.05, X_RS + 0.06, (x) => yLo(x) + 0.058, (x) => yLo(x) + 0.028, s * (Z_W - 0.16), s * Z_W + s * 0.03, 32),
  );
  for (let i = 0; i < 4; i++) {
    const ta = 0.02 + i * 0.13;
    const tm = ta + 0.065;
    const g = box(0.3, 0.02, 0.14 / Math.cos(Math.atan(0.42)), 0, 0, 0).rotateY(Math.atan2(0.42, s));
    g.translate(X_RS + 0.42 * tm + 0.1, yLo(X_RS) + 0.055, s * (Z_W + tm));
    list.push(g);
  }
  return merge(list);
}

/** Clevis fittings tying the FR 40 / FR 48 frame lower flanges to the box upper cover. */
function buildFrameAttach(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  for (const x of [X_FS, X_RS]) {
    const xa = Math.max(X_FS + 0.02, x - 0.24);
    const xb = Math.min(X_RS - 0.02, x + 0.24);
    for (const s of [1, -1]) {
      const z = s * 1.55;
      list.push(curvedSlab(xa, xb, () => -0.74, (xx) => yUp(xx) + 0.02, z - s * 0.012, z + s * 0.012, 12));
      list.push(curvedSlab(xa, xb, (xx) => yUp(xx) + 0.02, (xx) => yUp(xx) - 0.004, z - s * 0.1, z + s * 0.1, 12));
      list.push(cylZ(0.03, 0.05, (xa + xb) / 2 - 0.14, -0.77, z, 14));
      list.push(cylZ(0.03, 0.05, (xa + xb) / 2 + 0.14, -0.77, z, 14));
    }
  }
  return merge(list);
}

/** ECS support brackets and duct clamp fittings on the box upper cover. */
function buildEcs(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  for (const [x, z] of [
    [X_FS + 1.15, -0.3],
    [X_FS + 1.15, 0.3],
    [X_FS + 2.05, -0.3],
    [X_FS + 2.05, 0.3],
  ] as [number, number][]) {
    const y = yUp(x);
    list.push(box(0.05, 0.1, 0.045, x, y + 0.05, z));
    list.push(box(0.14, 0.014, 0.09, x, y + 0.012, z));
  }
  for (const [x, z] of [
    [X_FS + 1.6, -0.62],
    [X_FS + 1.6, 0.62],
  ] as [number, number][]) {
    const y = yUp(x);
    for (const dz of [-0.05, 0.05]) list.push(box(0.035, 0.14, 0.02, x, y + 0.075, z + dz));
    list.push(box(0.035, 0.02, 0.13, x, y + 0.148, z));
  }
  return merge(list);
}

/** Build every part of the section. */
export function buildParts(): PartGeometry[] {
  const sides: (1 | -1)[] = [1, -1];
  const sided = (fn: (s: 1 | -1) => THREE.BufferGeometry, kind: MeshKind = "solid"): MeshSpec[] =>
    sides.map((s) => ({ geometry: fn(s), kind, side: s }));

  return [
    {
      id: "skin",
      meshes: [
        { geometry: buildSkinUpper(), kind: "shell", skinMaps: true },
        { geometry: buildSkinLowerLobe(), kind: "shell" },
        { geometry: buildWindowFrames(), kind: "solid" },
      ],
    },
    { id: "frames", meshes: [{ geometry: buildFrames(), kind: "solid" }] },
    { id: "stringers", meshes: [{ geometry: buildStringers(), kind: "solid" }] },
    { id: "door", meshes: sided(buildDoorSurround) },
    { id: "floor", meshes: [{ geometry: buildFloor(), kind: "solid" }] },
    { id: "cwb", meshes: [{ geometry: buildCwbSpars(), kind: "solid" }] },
    { id: "cwbribs", meshes: [{ geometry: buildCwbRibs(), kind: "solid" }] },
    { id: "cwbupper", meshes: [{ geometry: buildCwbUpper(), kind: "shell" }] },
    { id: "cwblower", meshes: [{ geometry: buildCwbLower(), kind: "shell" }] },
    { id: "rib3", meshes: sided(buildRib3) },
    { id: "cruciform", meshes: sided(buildCruciform) },
    { id: "triform", meshes: sided(buildTriform) },
    { id: "splice", meshes: sided(buildSplice) },
    { id: "buttstrap", meshes: sided(buildButtStrap) },
    { id: "outerwing", meshes: sided(buildOuterWing) },
    { id: "frameattach", meshes: [{ geometry: buildFrameAttach(), kind: "solid" }] },
    { id: "ecs", meshes: [{ geometry: buildEcs(), kind: "solid" }] },
    {
      id: "pfloor",
      meshes: [
        { geometry: buildPressureFloorPanel(), kind: "shell" },
        { geometry: buildPressureFloorBeams(), kind: "solid" },
      ],
    },
    { id: "keel", meshes: [{ geometry: buildKeelBeam(), kind: "solid" }] },
    { id: "flongeron", meshes: sided(buildFuselageLongeron) },
    { id: "xlongeron", meshes: sided(buildExternalLongeron) },
    { id: "swing", meshes: sided(buildSwingLink) },
    { id: "fairing", meshes: [...sided(buildFairingBrackets), ...sided(buildFairingStuds, "accent")] },
  ];
}
