import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { getMaterial, noShadowKeys } from "./materials";

/* ------------------------------------------------------------------ */
/*  World registry – everything the player / nav / minimap need        */
/* ------------------------------------------------------------------ */
export interface BoxCol {
  k: 0;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y0: number;
  y1: number;
  active?: () => boolean;
}
export interface CircCol {
  k: 1;
  cx: number;
  cz: number;
  r: number;
  y0: number;
  y1: number;
}
export type Collider = BoxCol | CircCol;

export interface LiftState {
  id: string;
  name: string;
  x: number;
  z: number;
  stops: { y: number; floor: string }[];
  curY: number;
  targetY: number;
  door: number; // 0 closed .. 1 open
  phase: "idle" | "closing" | "moving" | "opening";
  timer: number;
  queue: number[];
  riding: boolean;
}

export interface Zone {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  ya: number; // y at min coord of axis
  yb: number; // y at max coord of axis
  axis?: "x" | "z";
  kind: "floor" | "stairs" | "escalator" | "walkway" | "lift" | "ground";
  convey?: [number, number];
  lift?: LiftState;
}

export interface Link {
  kind: "stairs" | "escalator" | "lift" | "walkway";
  a: [number, number, number];
  b: [number, number, number];
  cost: number;
  stepFree: boolean;
  lift?: string;
  oneWay?: boolean;
}

export interface Poi {
  id: string;
  name: string;
  jp?: string;
  floor: string;
  x: number;
  y: number;
  z: number;
  cat: string;
  desc: string;
  hours?: [number, number];
  zone?: string;
  tags?: string[];
}

export interface Lane {
  floor: string;
  y: number;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  w: number;
  density: number;
}

export interface EscalatorDef {
  x: number;
  z: number; // start (min coord along axis, bottom for up)
  axis: "x" | "z";
  len: number;
  w: number;
  y0: number;
  y1: number;
  dir: 1 | -1; // +1 : conveys toward +axis (rising to ya->yb)
  rise: number;
}

export interface WorldData {
  colliders: Collider[];
  zones: Zone[];
  links: Link[];
  pois: Poi[];
  lanes: Lane[];
  lifts: LiftState[];
  escalators: { cx: number; cz: number; axis: "x" | "z"; len: number; w: number; yLow: number; yHigh: number; rising: 1 | -1; layer: string; ux: number; uz: number }[];
  liftDoors: { lift: LiftState; x: number; z: number; ny: number; ang: number; width: number; y: number; layer: string; dx: number; dz: number }[];
  trains: { track: number; x: number; platform: number; spec: string; layer: string; y: number; z: number }[];
  signs: { x: number; y: number; z: number }[];
}

export function newWorld(): WorldData {
  return { colliders: [], zones: [], links: [], pois: [], lanes: [], lifts: [], escalators: [], liftDoors: [], trains: [], signs: [] };
}

/* ------------------------------------------------------------------ */
/*  Builder – batches geometry by (layer, material, spatial chunk)     */
/* ------------------------------------------------------------------ */
type V3 = [number, number, number];

interface Part {
  layer: string;
  mat: string;
  geos: THREE.BufferGeometry[];
}

const _v = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3(1, 1, 1);

export class Builder {
  layer = "EXT";
  M = new THREE.Matrix4();
  stack: THREE.Matrix4[] = [];
  parts = new Map<string, Part>();
  tris = 0;
  chunk = 48;
  constructor(public world: WorldData) {}

  /* ---------------- transform stack ---------------- */
  push(x = 0, y = 0, z = 0, ry = 0) {
    this.stack.push(this.M.clone());
    _e.set(0, ry, 0);
    _q.setFromEuler(_e);
    _m.compose(_v.set(x, y, z), _q, _s);
    this.M.multiply(_m);
  }
  pop() {
    this.M = this.stack.pop()!;
  }
  with(x: number, y: number, z: number, ry: number, fn: () => void) {
    this.push(x, y, z, ry);
    fn();
    this.pop();
  }
  /** local → world point */
  wp(x: number, y: number, z: number): V3 {
    _v.set(x, y, z).applyMatrix4(this.M);
    return [_v.x, _v.y, _v.z];
  }
  /** rotation-only: returns world direction for local dir */
  wd(x: number, z: number): [number, number] {
    _v.set(x, 0, z).transformDirection(this.M);
    return [_v.x, _v.z];
  }

  /* ---------------- core add ---------------- */
  add(mat: string, g0: THREE.BufferGeometry, local?: THREE.Matrix4) {
    let g = g0;
    if (local) g.applyMatrix4(local);
    g.applyMatrix4(this.M);
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.index) g = mergeVertices(g, 1e-4);
    g.computeBoundingBox();
    const c = g.boundingBox!.getCenter(_v);
    const key = `${this.layer}|${mat}|${Math.floor(c.x / this.chunk)}|${Math.floor(c.z / this.chunk)}`;
    let p = this.parts.get(key);
    if (!p) {
      p = { layer: this.layer, mat, geos: [] };
      this.parts.set(key, p);
    }
    p.geos.push(g);
    this.tris += g.index!.count / 3;
  }

  private place(g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) {
    _e.set(rx, ry, rz);
    _q.setFromEuler(_e);
    _m.compose(_v.set(x, y, z), _q, _s);
    g.applyMatrix4(_m);
  }

  /* ---------------- colliders / zones ---------------- */
  col(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, active?: () => boolean) {
    const a = this.wp(x0, y0, z0),
      b = this.wp(x1, y1, z1);
    this.world.colliders.push({
      k: 0,
      x0: Math.min(a[0], b[0]),
      x1: Math.max(a[0], b[0]),
      z0: Math.min(a[2], b[2]),
      z1: Math.max(a[2], b[2]),
      y0: Math.min(a[1], b[1]),
      y1: Math.max(a[1], b[1]),
      active,
    });
  }
  colC(cx: number, cz: number, r: number, y0: number, y1: number) {
    const a = this.wp(cx, y0, cz),
      b = this.wp(cx, y1, cz);
    this.world.colliders.push({ k: 1, cx: a[0], cz: a[2], r, y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) });
  }
  /** walkable flat region (local coords) */
  floorZone(x0: number, z0: number, x1: number, z1: number, y: number, kind: Zone["kind"] = "floor", convey?: [number, number]) {
    const a = this.wp(x0, y, z0),
      b = this.wp(x1, y, z1);
    let cv: [number, number] | undefined;
    if (convey) {
      const w = this.wd(convey[0], convey[1]);
      const sp = Math.hypot(convey[0], convey[1]);
      cv = [w[0] * sp, w[1] * sp];
    }
    this.world.zones.push({ x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[2], b[2]), z1: Math.max(a[2], b[2]), ya: a[1], yb: a[1], kind, convey: cv });
  }
  /** sloped walkable region: y goes from ya→yb along local axis from min→max coord */
  rampZone(x0: number, z0: number, x1: number, z1: number, axis: "x" | "z", ya: number, yb: number, kind: Zone["kind"], convey?: [number, number]) {
    const a = this.wp(x0, ya, z0),
      b = this.wp(x1, yb, z1);
    const d = axis === "x" ? this.wd(1, 0) : this.wd(0, 1);
    const wAxis: "x" | "z" = Math.abs(d[0]) > 0.5 ? "x" : "z";
    const sign = (wAxis === "x" ? d[0] : d[1]) > 0 ? 1 : -1;
    // world y at local-min end is a[1]; at local-max end is b[1]
    const yMinWorld = sign > 0 ? a[1] : b[1];
    const yMaxWorld = sign > 0 ? b[1] : a[1];
    let cv: [number, number] | undefined;
    if (convey) {
      const w = this.wd(convey[0], convey[1]);
      const sp = Math.hypot(convey[0], convey[1]);
      cv = [w[0] * sp, w[1] * sp];
    }
    this.world.zones.push({
      x0: Math.min(a[0], b[0]),
      x1: Math.max(a[0], b[0]),
      z0: Math.min(a[2], b[2]),
      z1: Math.max(a[2], b[2]),
      ya: yMinWorld,
      yb: yMaxWorld,
      axis: wAxis,
      kind,
      convey: cv,
    });
  }
  link(kind: Link["kind"], a: V3, b: V3, stepFree = false, lift?: string, oneWay = kind === "escalator") {
    const A = this.wp(...a),
      B = this.wp(...b);
    const len = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
    this.world.links.push({ kind, a: A, b: B, cost: kind === "lift" ? 28 : kind === "escalator" ? len * 1.1 : kind === "walkway" ? len * 0.6 : len * 1.8, stepFree, lift, oneWay });
  }
  poi(p: Omit<Poi, "x" | "y" | "z"> & { x: number; y: number; z: number }) {
    const w = this.wp(p.x, p.y, p.z);
    this.world.pois.push({ ...p, x: w[0], y: w[1], z: w[2] });
  }
  lane(floor: string, y: number, x0: number, z0: number, x1: number, z1: number, w: number, density = 1) {
    const a = this.wp(x0, y, z0),
      b = this.wp(x1, y, z1);
    this.world.lanes.push({ floor, y: a[1], x0: a[0], z0: a[2], x1: b[0], z1: b[2], w, density });
  }

  /* ---------------- primitives ---------------- */
  /** textured box, UVs in metres anchored to local axes (seamless) */
  box(mat: string, cx: number, cy: number, cz: number, w: number, h: number, d: number, ry = 0, collide = false) {
    const g = new THREE.BoxGeometry(w, h, d);
    const p = g.attributes.position,
      n = g.attributes.normal,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + cx,
        y = p.getY(i) + cy,
        z = p.getZ(i) + cz;
      const ax = Math.abs(n.getX(i)),
        ay = Math.abs(n.getY(i));
      if (ax > 0.5) uv.setXY(i, z * Math.sign(n.getX(i)), y);
      else if (ay > 0.5) uv.setXY(i, x, z * Math.sign(n.getY(i)));
      else uv.setXY(i, x * -Math.sign(n.getZ(i)), y);
    }
    this.place(g, cx, cy, cz, ry);
    if (ry !== 0) {
      // rotation after UV: rotate about own centre
    }
    this.add(mat, g);
    if (collide) this.col(cx - w / 2, cy - h / 2, cz - d / 2, cx + w / 2, cy + h / 2, cz + d / 2);
  }
  bx(mat: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, collide = false) {
    this.box(mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 0, collide);
  }
  solid(mat: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    this.bx(mat, x0, y0, z0, x1, y1, z1, true);
  }
  rbox(mat: string, cx: number, cy: number, cz: number, w: number, h: number, d: number, r = 0.03, ry = 0, collide = false) {
    const rr = Math.max(0.004, Math.min(r, Math.min(w, h, d) / 2 - 0.001));
    const g = new RoundedBoxGeometry(w, h, d, 2, rr);
    const uv = g.attributes.uv,
      p = g.attributes.position;
    const k = Math.max(w, h, d) * 0.8;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) + p.getZ(i)) * 0.5 + cx * 0.5 + 0.5 * k * uv.getX(i), p.getY(i) + cy);
    this.place(g, cx, cy, cz, ry);
    this.add(mat, g);
    if (collide) this.col(cx - w / 2, cy - h / 2, cz - d / 2, cx + w / 2, cy + h / 2, cz + d / 2);
  }
  cyl(mat: string, cx: number, y0: number, cz: number, rb: number, rt: number, h: number, seg = 12, collide = false, open = false) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
    const uv = g.attributes.uv;
    const circ = Math.PI * 2 * Math.max(rb, rt);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * circ, uv.getY(i) * h);
    this.place(g, cx, y0 + h / 2, cz);
    this.add(mat, g);
    if (collide) this.colC(cx, cz, Math.max(rb, rt), y0, y0 + h);
  }
  cylH(mat: string, cx: number, cy: number, cz: number, r: number, len: number, ry: number, seg = 10) {
    // horizontal cylinder along local Z rotated by ry
    const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
    g.rotateX(Math.PI / 2);
    this.place(g, cx, cy, cz, ry);
    this.add(mat, g);
  }
  cylX(mat: string, cx: number, cy: number, cz: number, r: number, len: number, seg = 10) {
    const g = new THREE.CylinderGeometry(r, r, len, seg, 1);
    g.rotateZ(Math.PI / 2);
    this.place(g, cx, cy, cz);
    this.add(mat, g);
  }
  sph(mat: string, cx: number, cy: number, cz: number, r: number, seg = 12, sy = 1, sx = 1, sz = 1) {
    const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg >> 1));
    g.scale(sx, sy, sz);
    this.place(g, cx, cy, cz);
    this.add(mat, g);
  }
  lathe(mat: string, cx: number, y0: number, cz: number, pts: [number, number][], seg = 24, phiStart = 0, phiLen = Math.PI * 2) {
    const g = new THREE.LatheGeometry(
      pts.map((p) => new THREE.Vector2(p[0], p[1])),
      seg,
      phiStart,
      phiLen
    );
    const uv = g.attributes.uv;
    let rmax = 0,
      hmax = 0;
    for (const p of pts) {
      rmax = Math.max(rmax, p[0]);
      hmax = Math.max(hmax, p[1]);
    }
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rmax * 6.283, uv.getY(i) * hmax);
    this.place(g, cx, y0, cz);
    this.add(mat, g);
  }
  /** extrude a 2-D shape (XY plane) along +Z by depth; placed with position + euler */
  ext(mat: string, shape: THREE.Shape, depth: number, x: number, y: number, z: number, ry = 0, bevel = 0, rx = 0, rz = 0, holes?: THREE.Path[]) {
    if (holes) shape.holes.push(...holes);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 1,
      curveSegments: 10,
    });
    this.place(g, x, y, z, ry, rx, rz);
    this.add(mat, g);
  }
  geo(mat: string, g: THREE.BufferGeometry, x = 0, y = 0, z = 0, ry = 0) {
    this.place(g, x, y, z, ry);
    this.add(mat, g);
  }
  /** arbitrary quad a,b,c,d anticlockwise as seen from the front */
  quad(mat: string, a: V3, b: V3, c: V3, d: V3, uvr?: [number, number, number, number], metres = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3));
    const e1 = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const e2 = new THREE.Vector3(...d).sub(new THREE.Vector3(...a));
    const nrm = e1.clone().cross(e2).normalize();
    g.setAttribute("normal", new THREE.Float32BufferAttribute([...nrm.toArray(), ...nrm.toArray(), ...nrm.toArray(), ...nrm.toArray()], 3));
    let uvs: number[];
    if (uvr) uvs = [uvr[0], uvr[1], uvr[2], uvr[1], uvr[2], uvr[3], uvr[0], uvr[3]];
    else if (metres) {
      const l1 = e1.length(),
        l2 = e2.length();
      uvs = [0, 0, l1, 0, l1, l2, 0, l2];
    } else uvs = [0, 0, 1, 0, 1, 1, 0, 1];
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.add(mat, g);
  }
  /** horizontal plate facing up (up=true) or down; UV = world-anchored metres */
  hplane(mat: string, x0: number, z0: number, x1: number, z1: number, y: number, up = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1], 3));
    const ny = up ? 1 : -1;
    g.setAttribute("normal", new THREE.Float32BufferAttribute([0, ny, 0, 0, ny, 0, 0, ny, 0, 0, ny, 0], 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute([x0, z0, x1, z0, x1, z1, x0, z1], 2));
    g.setIndex(up ? [0, 3, 2, 0, 2, 1] : [0, 1, 2, 0, 2, 3]);
    this.add(mat, g);
  }
  /** vertical wall face between (x0,z0)->(x1,z1) from y0..y1 facing the left-hand side of travel direction */
  vplane(mat: string, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, flip = false) {
    const L = Math.hypot(x1 - x0, z1 - z0);
    const a: V3 = [x0, y0, z0],
      b: V3 = [x1, y0, z1],
      c: V3 = [x1, y1, z1],
      d: V3 = [x0, y1, z0];
    const u0 = x0 + z0 === 0 ? 0 : Math.abs(x1 - x0) > Math.abs(z1 - z0) ? Math.min(x0, x1) : Math.min(z0, z1);
    if (flip) this.quad(mat, b, a, d, c, [u0 + L, y0, u0, y1]);
    else this.quad(mat, a, b, c, d, [u0, y0, u0 + L, y1]);
  }
  /** tube along polyline */
  tube(mat: string, pts: V3[], r: number, tubular = 16, radial = 6, closed = false) {
    const curve = new THREE.CatmullRomCurve3(
      pts.map((p) => new THREE.Vector3(...p)),
      closed,
      "catmullrom",
      0.1
    );
    const g = new THREE.TubeGeometry(curve, tubular, r, radial, closed);
    this.add(mat, g);
  }
  /** straight beam between two points (square section) */
  beam(mat: string, a: V3, b: V3, w: number, h = w) {
    const A = new THREE.Vector3(...a),
      B = new THREE.Vector3(...b);
    const len = A.distanceTo(B);
    const g = new THREE.BoxGeometry(w, h, len);
    const mid = A.clone().add(B).multiplyScalar(0.5);
    const m = new THREE.Matrix4().lookAt(B, A, new THREE.Vector3(0, 1, 0));
    m.setPosition(mid);
    g.applyMatrix4(m);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len, uv.getY(i) * w);
    this.add(mat, g);
  }
  /** light pool decal on the floor */
  pool(cx: number, y: number, cz: number, rx: number, rz = rx) {
    this.quad("pool", [cx - rx, y + 0.012, cz + rz], [cx + rx, y + 0.012, cz + rz], [cx + rx, y + 0.012, cz - rz], [cx - rx, y + 0.012, cz - rz], [0, 0, 1, 1]);
  }

  /* ---------------- finalise ---------------- */
  build(): Map<string, THREE.Group> {
    const groups = new Map<string, THREE.Group>();
    for (const p of this.parts.values()) {
      if (!p.geos.length) continue;
      const merged = mergeGeometries(p.geos, false);
      for (const g of p.geos) g.dispose();
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, getMaterial(p.mat));
      const ns = noShadowKeys.has(p.mat);
      mesh.castShadow = !ns;
      mesh.receiveShadow = p.mat !== "pool";
      mesh.matrixAutoUpdate = false;
      if (p.mat === "pool") mesh.renderOrder = 2;
      let g = groups.get(p.layer);
      if (!g) {
        g = new THREE.Group();
        g.name = p.layer;
        groups.set(p.layer, g);
      }
      g.add(mesh);
    }
    this.parts.clear();
    return groups;
  }
}

/** subtract holes (axis-aligned rects) from a base rect → list of rects */
export function subtractRects(base: [number, number, number, number], holes: [number, number, number, number][]): [number, number, number, number][] {
  let rects: [number, number, number, number][] = [base];
  for (const h of holes) {
    const next: [number, number, number, number][] = [];
    for (const r of rects) {
      const [x0, z0, x1, z1] = r;
      const ix0 = Math.max(x0, h[0]),
        iz0 = Math.max(z0, h[1]),
        ix1 = Math.min(x1, h[2]),
        iz1 = Math.min(z1, h[3]);
      if (ix0 >= ix1 || iz0 >= iz1) {
        next.push(r);
        continue;
      }
      if (iz0 > z0) next.push([x0, z0, x1, iz0]);
      if (iz1 < z1) next.push([x0, iz1, x1, z1]);
      if (ix0 > x0) next.push([x0, iz0, ix0, iz1]);
      if (ix1 < x1) next.push([ix1, iz0, x1, iz1]);
    }
    rects = next;
  }
  return rects;
}
