import * as THREE from "three";
import { Builder } from "../engine/builder";
import { ceilingLight, column, bench, planter, signPanel, dirSign, posterCell, tree } from "./fixtures";
import { slab, wallLine, glassFence, type Rect } from "./structure";
import { stairs, lift } from "./transport";
import { buildShop, type ShopSpec } from "./shops";
import { BLD, Y_1F, Y_2F, Y_3F, CONNS, connRect } from "./config";

/* =================================================================== */
/*  Marunouchi brick station building (Tatsuno Kingo, 1914)            */
/*  Local facade frame:  x' = world +Z (north→south),  z' = outward    */
/*  (west),  origin on the facade plane at X = −92.                    */
/* =================================================================== */
const EAVE = 21,
  RIDGE = 27.6;

function rectPath(x0: number, y0: number, x1: number, y1: number) {
  const p = new THREE.Path();
  p.moveTo(x0, y0);
  p.lineTo(x1, y0);
  p.lineTo(x1, y1);
  p.lineTo(x0, y1);
  p.lineTo(x0, y0);
  return p;
}
function archPath(cx: number, y0: number, w: number, spring: number) {
  const p = new THREE.Path();
  const r = w / 2;
  p.moveTo(cx - r, y0);
  p.lineTo(cx + r, y0);
  p.lineTo(cx + r, spring);
  p.absarc(cx, spring, r, 0, Math.PI, false);
  p.lineTo(cx - r, y0);
  return p;
}

function archedWindow(b: Builder, cx: number, y0: number, w: number, spring: number, z: number) {
  // stone surround ring
  const outer = new THREE.Shape();
  const ro = w / 2 + 0.28;
  outer.moveTo(cx - ro, y0 - 0.05);
  outer.lineTo(cx + ro, y0 - 0.05);
  outer.lineTo(cx + ro, spring);
  outer.absarc(cx, spring, ro, 0, Math.PI, false);
  outer.lineTo(cx - ro, y0 - 0.05);
  outer.holes.push(archPath(cx, y0 - 0.05, w, spring));
  b.ext("stone", outer, 0.14, 0, 0, z - 0.02);
  // keystone + springers
  b.rbox("stone", cx, spring + w / 2 + 0.18, z + 0.1, 0.34, 0.5, 0.2, 0.02);
  for (const s of [-1, 1]) b.rbox("stone", cx + s * (w / 2 + 0.12), spring, z + 0.08, 0.3, 0.2, 0.16, 0.02);
  b.rbox("stone", cx, y0 - 0.1, z + 0.1, w + 0.8, 0.16, 0.3, 0.02);
  // glazing, mullion, transom
  b.quad("glass", [cx - w / 2, y0, z - 0.45], [cx + w / 2, y0, z - 0.45], [cx + w / 2, spring, z - 0.45], [cx - w / 2, spring, z - 0.45], [0, 0, 1, 1]);
  const fan = archPath(cx, spring, w, spring);
  void fan;
  for (let a = 0; a <= 4; a++) {
    const ang = (a / 4) * Math.PI;
    b.beam("paintWhite", [cx, spring, z - 0.4], [cx + Math.cos(ang) * (w / 2 - 0.02), spring + Math.sin(ang) * (w / 2 - 0.02), z - 0.4], 0.04, 0.05);
  }
  b.quad("glass", [cx - w / 2, spring, z - 0.45], [cx + w / 2, spring, z - 0.45], [cx + w / 2, spring + w / 2, z - 0.45], [cx - w / 2, spring + w / 2, z - 0.45], [0, 0, 1, 1]);
  b.rbox("paintWhite", cx, (y0 + spring) / 2, z - 0.4, 0.07, spring - y0, 0.06, 0.01);
  b.rbox("paintWhite", cx, spring - 0.02, z - 0.4, w, 0.07, 0.06, 0.01);
  b.rbox("paintWhite", cx, y0 + 1.1, z - 0.4, w, 0.05, 0.06, 0.01);
}
function rectWindow(b: Builder, cx: number, y0: number, w: number, h: number, z: number, pediment: boolean) {
  const outer = new THREE.Shape();
  const ro = w / 2 + 0.25;
  outer.moveTo(cx - ro, y0 - 0.25);
  outer.lineTo(cx + ro, y0 - 0.25);
  outer.lineTo(cx + ro, y0 + h + 0.3);
  outer.lineTo(cx - ro, y0 + h + 0.3);
  outer.lineTo(cx - ro, y0 - 0.25);
  outer.holes.push(rectPath(cx - w / 2, y0, cx + w / 2, y0 + h));
  b.ext("stone", outer, 0.12, 0, 0, z - 0.02);
  b.rbox("stone", cx, y0 - 0.3, z + 0.12, w + 0.7, 0.14, 0.34, 0.02);
  b.rbox("stone", cx, y0 + h + 0.38, z + 0.1, w + 0.8, 0.16, 0.26, 0.02);
  b.rbox("stone", cx, y0 + h + 0.2, z + 0.12, 0.3, 0.3, 0.2, 0.02);
  if (pediment) {
    const s = new THREE.Shape();
    s.moveTo(cx - w / 2 - 0.45, y0 + h + 0.46);
    s.lineTo(cx + w / 2 + 0.45, y0 + h + 0.46);
    s.lineTo(cx, y0 + h + 1.2);
    s.lineTo(cx - w / 2 - 0.45, y0 + h + 0.46);
    b.ext("stone", s, 0.2, 0, 0, z, 0, 0.01);
  }
  b.quad("glass", [cx - w / 2, y0, z - 0.45], [cx + w / 2, y0, z - 0.45], [cx + w / 2, y0 + h, z - 0.45], [cx - w / 2, y0 + h, z - 0.45], [0, 0, 1, 1]);
  b.rbox("paintWhite", cx, y0 + h / 2, z - 0.4, 0.06, h, 0.06, 0.01);
  b.rbox("paintWhite", cx, y0 + h * 0.62, z - 0.4, w, 0.05, 0.06, 0.01);
  b.rbox("paintWhite", cx, y0 + h - 0.02, z - 0.4, w, 0.06, 0.06, 0.01);
}

function bay(b: Builder, x0: number, x1: number, pediment: boolean) {
  const cx = (x0 + x1) / 2;
  const s = new THREE.Shape();
  s.moveTo(x0, 0);
  s.lineTo(x1, 0);
  s.lineTo(x1, EAVE);
  s.lineTo(x0, EAVE);
  s.lineTo(x0, 0);
  const wg = 2.5,
    spring = 3.9;
  s.holes.push(archPath(cx, 0.0, wg, spring));
  s.holes.push(rectPath(cx - 0.85, Y_2F + 0.9, cx + 0.85, Y_2F + 3.6));
  s.holes.push(rectPath(cx - 0.72, Y_3F + 0.9, cx + 0.72, Y_3F + 3.2));
  b.ext("brick", s, 0.8, 0, 0, -0.8);
  archedWindow(b, cx, 0, wg, spring, 0);
  rectWindow(b, cx, Y_2F + 0.9, 1.7, 2.7, 0, pediment);
  rectWindow(b, cx, Y_3F + 0.9, 1.44, 2.3, 0, false);
}

function dormer(b: Builder, cx: number) {
  // sits on the west roof slope
  const slope = (RIDGE - EAVE) / 13.6;
  const z = -3.0,
    y = EAVE + (0.6 - z) * slope;
  b.rbox("brick", cx, y + 0.8, z + 0.2, 1.8, 1.7, 0.7, 0.03);
  b.quad("glass", [cx - 0.6, y + 0.2, z + 0.56], [cx + 0.6, y + 0.2, z + 0.56], [cx + 0.6, y + 1.4, z + 0.56], [cx - 0.6, y + 1.4, z + 0.56], [0, 0, 1, 1]);
  b.rbox("stone", cx, y + 0.12, z + 0.58, 1.4, 0.12, 0.1, 0.02);
  b.rbox("paintWhite", cx, y + 0.8, z + 0.58, 0.05, 1.2, 0.04, 0.01);
  const tri = new THREE.Shape();
  tri.moveTo(-1.0, 0);
  tri.lineTo(1.0, 0);
  tri.lineTo(0, 1.0);
  tri.lineTo(-1.0, 0);
  b.ext("slate", tri, 0.9, cx, y + 1.65, z - 0.25, 0, 0.02);
  b.quad("slate", [cx - 1.0, y + 1.65, z + 0.7], [cx + 1.0, y + 1.65, z + 0.7], [cx + 1.0, y + 2.65, z + 0.2], [cx - 1.0, y + 2.65, z + 0.2], [0, 0, 1, 1]);
}

function brickFacadeRun(b: Builder, a: number, z1: number, n: number, rooflines: boolean) {
  const w = (z1 - a) / n;
  for (let i = 0; i < n; i++) bay(b, a + i * w, a + (i + 1) * w, i % 2 === 0);
  // plinth, string courses, cornice (full run)
  b.bx("stone", a, 0, 0, z1, 1.0, 0.18);
  b.bx("granite", a, 0, 0.16, z1, 0.5, 0.22);
  b.bx("stone", a, Y_2F - 0.75, 0, z1, Y_2F - 0.4, 0.2);
  b.bx("stone", a, Y_2F - 0.4, 0, z1, Y_2F - 0.3, 0.26);
  b.bx("stone", a, Y_3F - 0.75, 0, z1, Y_3F - 0.4, 0.2);
  b.bx("stone", a, EAVE - 1.5, 0, z1, EAVE - 0.8, 0.22);
  b.bx("stone", a, EAVE - 0.8, 0, z1, EAVE - 0.4, 0.55);
  b.bx("stone", a, EAVE - 0.4, 0, z1, EAVE, 0.9);
  b.bx("copper", a, EAVE, 0.3, z1, EAVE + 0.2, 0.95);
  // piers / quoin stripes between bays
  for (let i = 0; i <= n; i++) {
    const x = a + i * w;
    for (let k = 0; k < 14; k++) b.bx("stone", x - 0.55, 1.0 + k * 1.35, 0, x + 0.55, 1.0 + k * 1.35 + 0.55, 0.12);
  }
  if (rooflines) {
    // slate mansard + ridge
    b.quad("slate", [a, EAVE, 0.7], [z1, EAVE, 0.7], [z1, RIDGE, -13], [a, RIDGE, -13], undefined);
    b.quad("slate", [z1, EAVE, -26.6], [a, EAVE, -26.6], [a, RIDGE, -13], [z1, RIDGE, -13], undefined);
    b.bx("copper", a, RIDGE - 0.05, -13.25, z1, RIDGE + 0.2, -12.75);
    for (let i = 0; i < n; i += 2) dormer(b, a + (i + 0.5) * w);
    // chimneys
    for (let i = 1; i < n; i += 4) {
      b.rbox("brick", a + i * w, RIDGE + 0.3, -9, 1.0, 3.2, 1.0, 0.04);
      b.rbox("stone", a + i * w, RIDGE + 1.95, -9, 1.2, 0.2, 1.2, 0.03);
    }
  }
}

/** octagonal copper dome (outer shell) with drum */
function domeExterior(b: Builder, cx: number, cz: number) {
  const R = 12.4; // circumradius for the 8-gon
  b.layer = "ROOF";
  // drum
  b.lathe("brick", cx, EAVE, cz, [[R * 0.98, 0], [R * 0.98, 6.4]], 8, Math.PI / 8);
  b.lathe("stone", cx, EAVE + 6.2, cz, [[R * 1.0, 0], [R * 1.08, 0.2], [R * 1.08, 0.6], [R * 0.98, 0.7]], 8, Math.PI / 8);
  b.lathe("stone", cx, EAVE - 0.2, cz, [[R * 1.12, 0], [R * 1.12, 0.5], [R * 0.99, 0.5]], 8, Math.PI / 8);
  // drum windows: 8 arched
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const apothem = R * 0.98 * Math.cos(Math.PI / 8);
    b.push(cx + Math.cos(a) * apothem, EAVE, cz + Math.sin(a) * apothem, -a + Math.PI / 2);
    b.quad("glassDark", [-1.2, 1.2, 0.08], [1.2, 1.2, 0.08], [1.2, 4.2, 0.08], [-1.2, 4.2, 0.08], [0, 0, 1, 1]);
    b.rbox("stone", 0, 4.4, 0.1, 2.9, 0.3, 0.2, 0.03);
    b.rbox("stone", 0, 1.0, 0.1, 2.9, 0.2, 0.2, 0.03);
    for (const s of [-1, 1]) b.rbox("stone", s * 1.35, 2.7, 0.1, 0.25, 3.2, 0.2, 0.03);
    b.pop();
  }
  // dome shell (copper, 8 facets)
  const prof: [number, number][] = [];
  for (let k = 0; k <= 12; k++) {
    const t = k / 12;
    const ang = t * Math.PI * 0.5 * 0.92;
    prof.push([R * Math.cos(ang) * 0.98 + 0.001, EAVE + 6.4 + Math.sin(ang) * 10.5]);
  }
  b.lathe("copper", cx, 0, cz, prof, 8, Math.PI / 8);
  // ribs
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8 + Math.PI / 8;
    for (let k = 0; k < prof.length - 1; k++) {
      const p = prof[k],
        q = prof[k + 1];
      b.beam("stone", [cx + Math.cos(a) * p[0] * 1.002, p[1], cz + Math.sin(a) * p[0] * 1.002], [cx + Math.cos(a) * q[0] * 1.002, q[1], cz + Math.sin(a) * q[0] * 1.002], 0.18, 0.18);
    }
  }
  // lantern + finial
  const top = prof[prof.length - 1][1];
  b.lathe("copper", cx, top - 0.4, cz, [[1.6, 0], [1.6, 1.8], [1.9, 2.0], [1.2, 2.8], [0.5, 4.0], [0.12, 5.4], [0.0, 5.6]], 8);
  b.cyl("brass", cx, top + 4.8, cz, 0.04, 0.04, 2.0, 6);
  b.sph("brass", cx, top + 5.1, cz, 0.24, 8);
  b.layer = "EXT";
}

/** corner turret with small copper cap */
function turret(b: Builder, x: number, z: number, h: number) {
  b.rbox("brick", x, h / 2, z, 3.4, h, 3.4, 0.05);
  b.rbox("stone", x, 0.5, z, 3.8, 1.0, 3.8, 0.05);
  b.rbox("stone", x, h - 0.4, z, 3.9, 0.7, 3.9, 0.05);
  b.lathe("copper", x, h, z, [[2.3, 0], [2.0, 0.6], [1.0, 2.0], [0.4, 3.1], [0.0, 3.5]], 8, Math.PI / 8);
  b.cyl("brass", x, h + 3.3, z, 0.03, 0.03, 1.0, 5);
}

/* ------------------------------------------------------------------ */
export function buildBuilding(b: Builder) {
  const X0 = BLD.x0,
    X1 = BLD.x1;
  b.layer = "EXT";

  /* ---- west facade: local frame at X0, outward = -X ---- */
  b.push(X0, 0, 0, -Math.PI / 2);
  // local x' = world +Z ; ranges north→south
  brickFacadeRun(b, -135, -27, 18, true);
  brickFacadeRun(b, 27, 135, 18, true);
  b.pop();

  // central pavilion (Imperial entrance wing) : Z ∈ [-27, 27]
  b.push(X0, 0, 0, -Math.PI / 2);
  centralPavilion(b);
  b.pop();

  // north & south dome pavilions
  for (const sg of [-1, 1]) pavilion(b, sg);

  /* ---- east face (towards platforms): brick wall with large openings ---- */
  eastWall(b);
  /* ---- end walls ---- */
  for (const sg of [-1, 1]) {
    const z = sg < 0 ? BLD.z0 : BLD.z1;
    wallLine(b, { x0: X0, z0: z, x1: X1, z1: z, y0: 0, y1: EAVE, t: 0.8, mat: "brick" });
    b.bx("stone", X0, 0, z - 0.45 * sg - 0.1, X1, 1.0, z + 0.45 * sg + 0.1);
    b.bx("stone", X0, EAVE - 0.4, z - 0.6, X1, EAVE, z + 0.6);
  }

  // west facade solid wall collider with gaps at the entrance arches
  const gaps: [number, number][] = [[-153.7, -146.3], [-15.1, -8.9], [-3.1, 3.1], [8.9, 15.1], [146.3, 153.7]];
  let cur = BLD.z0;
  for (const [g0, g1] of [...gaps, [BLD.z1, BLD.z1] as [number, number]]) {
    if (g0 > cur) b.col(X0 - 0.9, 0, cur, X0, EAVE, g0);
    cur = g1;
  }
  interiors(b);
}

function centralPavilion(b: Builder) {
  // local x' ∈ [-27,27]; brick block with 3 grand entrance arches
  const a = -27,
    z1 = 27;
  const s = new THREE.Shape();
  s.moveTo(a, 0);
  s.lineTo(z1, 0);
  s.lineTo(z1, EAVE + 1);
  s.lineTo(a, EAVE + 1);
  s.lineTo(a, 0);
  for (const k of [-1, 0, 1]) s.holes.push(archPath(k * 12, 0, 6.2, 7.3));
  for (let k = -2; k <= 2; k++) s.holes.push(rectPath(k * 8 - 1.1, Y_2F + 0.9, k * 8 + 1.1, Y_2F + 4.0));
  for (let k = -2; k <= 2; k++) s.holes.push(rectPath(k * 8 - 0.9, Y_3F + 0.9, k * 8 + 0.9, Y_3F + 3.4));
  b.ext("brick", s, 0.9, 0, 0, -0.9);
  // arched portals (stone surround, glass+door)
  for (const k of [-1, 0, 1]) {
    const cx = k * 12;
    const outer = new THREE.Shape();
    const ro = 3.1 + 0.45;
    outer.moveTo(cx - ro, 0);
    outer.lineTo(cx + ro, 0);
    outer.lineTo(cx + ro, 7.3);
    outer.absarc(cx, 7.3, ro, 0, Math.PI, false);
    outer.lineTo(cx - ro, 0);
    outer.holes.push(archPath(cx, 0, 6.2, 7.3));
    b.ext("stone", outer, 0.25, 0, 0, -0.02);
    b.rbox("stone", cx, 7.3 + 3.1 + 0.3, 0.2, 0.6, 0.9, 0.3, 0.03);
    // doors: 3 pairs of glass doors framed in brass
    b.quad("glass", [cx - 3.1, 0.0, -0.55], [cx + 3.1, 0.0, -0.55], [cx + 3.1, 7.3, -0.55], [cx - 3.1, 7.3, -0.55], [0, 0, 1, 1]);
    for (let i = 0; i < 4; i++) b.rbox("brass", cx - 3.1 + i * (6.2 / 3), 1.7, -0.5, 0.07, 3.4, 0.07, 0.01);
    b.rbox("brass", cx, 3.5, -0.5, 6.2, 0.08, 0.07, 0.01);
    b.rbox("brass", cx, 0.2, -0.5, 6.2, 0.06, 0.07, 0.01);
    b.push(cx, 7.3, -0.5, 0);
    b.sph("brass", 0, 0.0, 0.01, 0.0, 4);
    for (let i = 0; i <= 6; i++) {
      const ang = (i / 6) * Math.PI;
      b.beam("brass", [0, 0, 0], [Math.cos(ang) * 3.05, Math.sin(ang) * 3.05, 0], 0.05, 0.05);
    }
    b.pop();
  }
  for (let k = -2; k <= 2; k++) {
    rectWindow(b, k * 8, Y_2F + 0.9, 2.2, 3.1, 0, k % 2 === 0);
    rectWindow(b, k * 8, Y_3F + 0.9, 1.8, 2.5, 0, false);
  }
  // plinth, bands, cornice
  b.bx("stone", a, 0, 0, z1, 1.0, 0.25);
  b.bx("stone", a, Y_2F - 0.75, 0, z1, Y_2F - 0.3, 0.3);
  b.bx("stone", a, Y_3F - 0.75, 0, z1, Y_3F - 0.3, 0.3);
  b.bx("stone", a, EAVE - 1.5, 0, z1, EAVE - 0.8, 0.3);
  b.bx("stone", a, EAVE - 0.8, 0, z1, EAVE - 0.4, 0.7);
  b.bx("stone", a, EAVE - 0.4, 0, z1, EAVE + 0.2, 1.1);
  // pillars between arches: banded stone
  for (const x of [-18, -6, 6, 18, -27, 27]) for (let k = 0; k < 15; k++) b.bx("stone", x - 0.7, 1.0 + k * 1.35, 0, x + 0.7, 1.0 + k * 1.35 + 0.6, 0.16);
  // gabled attic with oculus
  const tri = new THREE.Shape();
  tri.moveTo(a - 0.5, 0);
  tri.lineTo(z1 + 0.5, 0);
  tri.lineTo(0, 7.5);
  tri.lineTo(a - 0.5, 0);
  b.layer = "ROOF";
  b.ext("brick", tri, 0.8, 0, EAVE + 1, -0.8);
  const tri2 = new THREE.Shape();
  tri2.moveTo(a - 0.9, 0);
  tri2.lineTo(z1 + 0.9, 0);
  tri2.lineTo(0, 8.2);
  tri2.lineTo(a - 0.9, 0);
  b.ext("stone", tri2, 0.3, 0, EAVE + 0.8, 0.0);
  b.cyl("stone", 0, EAVE + 4.9, 0.0, 1.5, 1.5, 0.3, 24);
  b.cyl("brass", 0, EAVE + 4.9, 0.3, 1.3, 1.3, 0.05, 24);
  b.cyl("#1d2a44", 0, EAVE + 4.9, 0.34, 1.2, 1.2, 0.03, 24);
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * 6.283;
    b.sph("brass", Math.cos(ang) * 1.0, EAVE + 4.9 + Math.sin(ang) * 1.0, 0.4, 0.05, 4);
  }
  // roof (gable along facade-normal)
  b.quad("slate", [a, EAVE + 1, 0.3], [a, EAVE + 1, -26.6], [0, EAVE + 8.5, -26.6], [0, EAVE + 8.5, 0.3]);
  b.quad("slate", [z1, EAVE + 1, -26.6], [z1, EAVE + 1, 0.3], [0, EAVE + 8.5, 0.3], [0, EAVE + 8.5, -26.6]);
  b.bx("copper", -0.2, EAVE + 8.2, -26.6, 0.2, EAVE + 8.7, 0.3);
  b.layer = "EXT";
  // porte-cochère canopy (iron & glass)
  b.push(0, 0, 0, 0);
  b.bx("steelDark", -20, 7.6, 0.4, 20, 7.8, 6.4);
  b.quad("glass", [-20, 7.8, 6.4], [20, 7.8, 6.4], [20, 7.8, 0.4], [-20, 7.8, 0.4], [0, 0, 1, 1]);
  for (let i = 0; i <= 10; i++) b.beam("steelDark", [-20 + i * 4, 7.7, 0.4], [-20 + i * 4, 7.7, 6.4], 0.12, 0.2);
  for (const x of [-20, -10, 0, 10, 20]) {
    b.cyl("steelDark", x, 0, 6.2, 0.14, 0.14, 7.6, 10);
    b.cyl("stone", x, 0, 6.2, 0.3, 0.3, 0.3, 10);
    b.colC(x, 6.2, 0.3, 0, 8);
  }
  b.pop();
}

function pavilion(b: Builder, sg: number) {
  const zc = sg * 150;
  const X0 = BLD.x0,
    X1 = BLD.x1;
  b.push(X0, 0, 0, -Math.PI / 2);
  // local x' = world Z
  const za = sg < 0 ? -165 : 135,
    zb = sg < 0 ? -135 : 165;
  const s = new THREE.Shape();
  s.moveTo(za, 0);
  s.lineTo(zb, 0);
  s.lineTo(zb, EAVE);
  s.lineTo(za, EAVE);
  s.lineTo(za, 0);
  const cx = zc;
  s.holes.push(archPath(cx, 0, 7.4, 8.6));
  s.holes.push(rectPath(cx - 4.2, Y_2F + 1.0, cx - 1.4, Y_2F + 4.4));
  s.holes.push(rectPath(cx + 1.4, Y_2F + 1.0, cx + 4.2, Y_2F + 4.4));
  s.holes.push(rectPath(cx - 4.2, Y_3F + 1.0, cx - 1.4, Y_3F + 3.6));
  s.holes.push(rectPath(cx + 1.4, Y_3F + 1.0, cx + 4.2, Y_3F + 3.6));
  s.holes.push(rectPath(cx - 11, Y_2F + 1, cx - 8.6, Y_2F + 4.0));
  s.holes.push(rectPath(cx + 8.6, Y_2F + 1, cx + 11, Y_2F + 4.0));
  s.holes.push(archPath(cx - 11.0, 0.9, 2.3, 3.8));
  s.holes.push(archPath(cx + 11.0, 0.9, 2.3, 3.8));
  b.ext("brick", s, 0.9, 0, 0, -0.9);
  // grand arch surround
  const outer = new THREE.Shape();
  const ro = 3.7 + 0.5;
  outer.moveTo(cx - ro, 0);
  outer.lineTo(cx + ro, 0);
  outer.lineTo(cx + ro, 8.6);
  outer.absarc(cx, 8.6, ro, 0, Math.PI, false);
  outer.lineTo(cx - ro, 0);
  outer.holes.push(archPath(cx, 0, 7.4, 8.6));
  b.ext("stone", outer, 0.3, 0, 0, -0.02);
  b.rbox("stone", cx, 8.6 + 3.7 + 0.35, 0.25, 0.7, 1.0, 0.3, 0.03);
  b.quad("glass", [cx - 3.7, 0, -0.6], [cx + 3.7, 0, -0.6], [cx + 3.7, 8.6, -0.6], [cx - 3.7, 8.6, -0.6], [0, 0, 1, 1]);
  for (let i = 0; i < 5; i++) b.rbox("brass", cx - 3.7 + i * (7.4 / 4), 1.8, -0.55, 0.07, 3.6, 0.07, 0.01);
  b.rbox("brass", cx, 3.6, -0.55, 7.4, 0.08, 0.07, 0.01);
  for (const k of [-1, 1]) {
    rectWindow(b, cx + k * 2.8, Y_2F + 1.0, 2.8, 3.4, 0, false);
    rectWindow(b, cx + k * 2.8, Y_3F + 1.0, 2.8, 2.6, 0, false);
    rectWindow(b, cx + k * 9.8, Y_2F + 1, 2.4, 3.0, 0, k > 0);
    archedWindow(b, cx + k * 11.0, 0.9, 2.3, 3.8, 0);
  }
  b.bx("stone", za, 0, 0, zb, 1.0, 0.3);
  b.bx("stone", za, Y_2F - 0.75, 0, zb, Y_2F - 0.3, 0.3);
  b.bx("stone", za, Y_3F - 0.75, 0, zb, Y_3F - 0.3, 0.3);
  b.bx("stone", za, EAVE - 1.5, 0, zb, EAVE - 0.8, 0.35);
  b.bx("stone", za, EAVE - 0.4, 0, zb, EAVE + 0.2, 1.1);
  for (const x of [za + 0.7, zb - 0.7]) for (let k = 0; k < 15; k++) b.bx("stone", x - 0.7, 1.0 + k * 1.35, 0, x + 0.7, 1.0 + k * 1.35 + 0.6, 0.16);
  b.pop();
  // pavilion roof (flat with parapet) + turrets + dome
  b.layer = "ROOF";
  b.bx("slate", X0, EAVE, zc - 15, X1, EAVE + 0.25, zc + 15);
  turret(b, X0 + 2.1, zc - 13.0, EAVE + 0.2);
  turret(b, X0 + 2.1, zc + 13.0, EAVE + 0.2);
  turret(b, X1 - 2.1, zc - 13.0, EAVE + 0.2);
  turret(b, X1 - 2.1, zc + 13.0, EAVE + 0.2);
  domeExterior(b, X0 + 13, zc);
  b.layer = "EXT";
  // vestibule behind the arch + dome hall interior
  domeHall(b, X0 + 13, zc, sg);
}

function eastWall(b: Builder) {
  // 1F is an open colonnade onto the fare line; brick wall with 2F/3F windows rises above it
  const X1 = BLD.x1;
  const N = 33,
    A = -135,
    Zb = 135,
    w = (Zb - A) / N;
  b.push(X1, 0, 0, Math.PI / 2); // outward = +X, local x' = -Z
  for (let i = 0; i < N; i++) {
    const x0 = A + i * w,
      x1 = A + (i + 1) * w,
      cx = (x0 + x1) / 2;
    const s = new THREE.Shape();
    s.moveTo(x0, 7);
    s.lineTo(x1, 7);
    s.lineTo(x1, EAVE);
    s.lineTo(x0, EAVE);
    s.lineTo(x0, 7);
    s.holes.push(rectPath(cx - 1.7, Y_2F + 0.9, cx + 1.7, Y_2F + 4.0));
    s.holes.push(rectPath(cx - 1.5, Y_3F + 0.9, cx + 1.5, Y_3F + 3.4));
    b.ext("brick", s, 0.8, 0, 0, -0.8);
    b.quad("glass", [cx - 1.7, Y_2F + 0.9, -0.4], [cx + 1.7, Y_2F + 0.9, -0.4], [cx + 1.7, Y_2F + 4.0, -0.4], [cx - 1.7, Y_2F + 4.0, -0.4], [0, 0, 1, 1]);
    b.quad("glass", [cx - 1.5, Y_3F + 0.9, -0.4], [cx + 1.5, Y_3F + 0.9, -0.4], [cx + 1.5, Y_3F + 3.4, -0.4], [cx - 1.5, Y_3F + 3.4, -0.4], [0, 0, 1, 1]);
    for (const k of [-0.57, 0.0, 0.57]) b.rbox("paintWhite", cx + k * 1.7, Y_2F + 2.45, -0.38, 0.05, 3.1, 0.05, 0.01);
    b.rbox("paintWhite", cx, Y_2F + 2.45, -0.38, 3.4, 0.05, 0.05, 0.01);
    b.rbox("stone", cx, Y_2F + 0.8, 0.1, 4.0, 0.14, 0.3, 0.02);
    b.rbox("stone", cx, Y_3F + 0.8, 0.1, 3.6, 0.14, 0.3, 0.02);
    b.rbox("stone", cx, Y_2F + 4.2, 0.1, 4.0, 0.16, 0.3, 0.02);
    // colonnade pier at each bay boundary (1F)
  }
  b.bx("stone", A, 6.6, -0.1, Zb, 7.1, 0.5);
  b.bx("stone", A, EAVE - 0.8, 0, Zb, EAVE, 0.45);
  b.bx("stone", A, Y_2F - 0.5, 0, Zb, Y_2F - 0.3, 0.2);
  b.bx("stone", A, Y_3F - 0.5, 0, Zb, Y_3F - 0.3, 0.2);
  b.pop();
  for (let i = 0; i <= N; i++) {
    const z = Zb - i * w; // world Z
    column(b, X1 - 0.4, z, 0, 6.6, 0.55, "stone", true);
  }
  // end pavilions : close the colonnade next to the domes
  b.layer = "EXT";
}

/* ---------------- interior ---------------- */
function domeHall(b: Builder, cx: number, cz: number, sg: number) {
  const S = 11.5; // half flat-to-flat
  const side = S * Math.tan(Math.PI / 8) * 2; // octagon side
  void side;
  // floor : marble with octagonal granite inlay (drawn as concentric octagon rings)
  b.layer = "1F";
  b.hplane("marble", cx - S, cz - S, cx + S, cz + S, 0.0);
  const ringTex = (r: number, y: number, mat: string) => b.lathe(mat, cx, y, cz, [[r - 0.12, 0], [r, 0]], 8, Math.PI / 8);
  ringTex(8.5, 0.012, "granite");
  ringTex(5.5, 0.012, "granite");
  b.lathe("brass", cx, 0.014, cz, [[2.0, 0], [2.12, 0]], 8, Math.PI / 8);
  b.lathe("granite", cx, 0.012, cz, [[0.0, 0], [2.0, 0]], 8, Math.PI / 8);
  b.floorZone(cx - S, cz - S, cx + S, cz + S, 0);
  // corner solid piers (nooks) – turn the square into an octagon at floor level
  for (const [ix, iz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const px = cx + ix * (S - 2.5),
      pz = cz + iz * (S - 2.5);
    b.push(px, 0, pz, Math.PI / 4 * (ix * iz > 0 ? 1 : -1) * -1);
    b.solid("brick", -4.2, 0, -1.2, 4.2, Y_3F + 5.5, 1.2);
    b.solid("stone", -4.4, 0, -1.3, 4.4, 1.0, 1.3);
    b.pop();
    b.colC(px, pz, 3.0, 0, 25);
  }
  // upper floors: balconies (ring at 2F and 3F)
  for (const [y, lay] of [[Y_2F, "2F"], [Y_3F, "3F"]] as [number, string][]) {
    b.layer = lay;
    const holeS = 7.6;
    const rects: Rect[] = [[cx - S, cz - S, cx + S, cz + S]];
    slab(b, { rects, holes: [[cx - holeS, cz - holeS, cx + holeS, cz + holeS]], y, th: 0.7, top: "marble", bottom: "stone", edge: "stone" });
    // balustrade around hole
    const e = holeS;
    for (const s of [-1, 1]) {
      balustrade(b, cx - e, cz + s * e, cx + e, cz + s * e, y);
      balustrade(b, cx + s * e, cz - e, cx + s * e, cz + e, y);
    }
  }
  b.layer = "3F";
  // clerestory band : eagles & zodiac medallions
  const yb = Y_3F + 4.2;
  b.layer = "ROOF";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rr = S * 1.0 * 1.0;
    const px = cx + Math.cos(a) * rr * 0.93,
      pz = cz + Math.sin(a) * rr * 0.93;
    // relief panels: eagle on the diagonals, zodiac on the cardinals
    const cell = posterCell(60 + i);
    void cell;
    b.push(px, yb, pz, -a - Math.PI / 2);
    eagle(b, i % 2 === 0);
    b.pop();
  }
  // vault (inside surface of the dome) – single-sided, faces inward
  const prof: [number, number][] = [];
  for (let k = 0; k <= 10; k++) {
    const t = k / 10;
    const ang = t * Math.PI * 0.5;
    prof.push([Math.max(0.2, 12.1 * Math.cos(ang)), 19.2 + Math.sin(ang) * 9.8]);
  }
  prof.reverse();
  b.lathe("plaster", cx, 0, cz, prof, 8, Math.PI / 8);
  // coffered ribs inside
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 4;
    for (let k = 1; k < prof.length - 1; k++) {
      const p = prof[k],
        q = prof[k + 1];
      b.beam("#d6b36a:0.4:0.6", [cx + Math.cos(a) * (p[0] - 0.05), p[1], cz + Math.sin(a) * (p[0] - 0.05)], [cx + Math.cos(a) * (q[0] - 0.05), q[1], cz + Math.sin(a) * (q[0] - 0.05)], 0.25, 0.16);
    }
  }
  for (let k = 1; k < 9; k++) {
    const p = prof[k];
    b.lathe("#d6b36a:0.4:0.6", cx, p[1] - 0.05, cz, [[p[0] - 0.05, 0], [p[0] - 0.2, 0.0]], 8, Math.PI / 8);
  }
  b.lathe("lampWarm", cx, 28.4, cz, [[1.6, 0], [0.0, 0.0]], 8);
  // inner octagon wall band between 3F and the vault
  b.lathe("plaster", cx, Y_3F, cz, [[12.3, 0], [12.3, 5.6]], 8, Math.PI / 8);
  b.lathe("stone", cx, Y_3F + 4.9, cz, [[12.3, 0], [12.0, 0.2], [12.0, 0.5]], 8, Math.PI / 8);
  b.lathe("stone", cx, Y_3F + 4.3, cz, [[12.3, 0], [12.05, 0.18]], 8, Math.PI / 8);
  b.layer = "1F";
  // chandeliers (brass rings) in the dome hall
  b.cyl("brass", cx, 21, cz, 0.02, 0.02, 7.6, 5);
  for (let r = 0; r < 3; r++) {
    const rr = 1.0 + r * 0.8;
    for (let k = 0; k < 10 + r * 4; k++) {
      const a = (k / (10 + r * 4)) * 6.283;
      b.sph("lampWarm", cx + Math.cos(a) * rr, 20.5 - r * 0.5, cz + Math.sin(a) * rr, 0.07, 6);
    }
  }
  b.pool(cx, 0, cz, 8, 8);
  // sign + info
  b.layer = "1F";
  const cell = dirSign(sg < 0 ? "Marunouchi North Exit" : "Marunouchi South Exit", sg < 0 ? "丸の内北口" : "丸の内南口", "#17409a", "l");
  signPanel(b, cell, cx + 11.2, 5.2, cz + (sg < 0 ? 3 : -3), 3.4, 0.85, -Math.PI / 2, 0.1, true);
  bench(b, cx - 6.5, 0, cz + 7, 2.4, Math.PI / 2);
  bench(b, cx - 6.5, 0, cz - 7, 2.4, Math.PI / 2);
  planter(b, cx - 8, 0, cz, 1.4, 0.8);
  // west portal (toward plaza) is an opening in the facade; nothing to do here
  b.poi({ id: `dome-${sg}`, name: sg < 0 ? "Marunouchi North Dome Hall" : "Marunouchi South Dome Hall", jp: sg < 0 ? "丸の内北口ドーム" : "丸の内南口ドーム", floor: "1F", x: cx, y: 0, z: cz, cat: "Landmark", desc: "Octagonal dome hall with 8 relief eagles and zodiac medallions — restored 2012.", zone: "Marunouchi Building" });
}

function balustrade(b: Builder, x0: number, z0: number, x1: number, z1: number, y: number) {
  const L = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.round(L / 0.35);
  b.beam("stone", [x0, y + 1.0, z0], [x1, y + 1.0, z1], 0.22, 0.12);
  b.beam("stone", [x0, y + 0.12, z0], [x1, y + 0.12, z1], 0.26, 0.24);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    b.lathe("stone", x0 + (x1 - x0) * t, y + 0.2, z0 + (z1 - z0) * t, [[0.05, 0], [0.09, 0.1], [0.06, 0.25], [0.085, 0.45], [0.09, 0.62], [0.05, 0.8]], 8);
  }
  b.col(Math.min(x0, x1) - 0.12, y, Math.min(z0, z1) - 0.12, Math.max(x0, x1) + 0.12, y + 1.2, Math.max(z0, z1) + 0.12);
}

function eagle(b: Builder, eagle: boolean) {
  if (eagle) {
    // eagle silhouette: wings spread
    const s = new THREE.Shape();
    s.moveTo(0, 1.0);
    s.bezierCurveTo(0.3, 1.1, 0.35, 0.9, 0.3, 0.8);
    s.bezierCurveTo(1.2, 1.3, 2.2, 1.0, 2.6, 0.2);
    s.bezierCurveTo(2.0, 0.5, 1.4, 0.35, 1.0, 0.0);
    s.bezierCurveTo(1.4, -0.3, 1.0, -0.8, 0.5, -1.0);
    s.lineTo(0.2, -1.4);
    s.lineTo(-0.2, -1.4);
    s.lineTo(-0.5, -1.0);
    s.bezierCurveTo(-1.0, -0.8, -1.4, -0.3, -1.0, 0.0);
    s.bezierCurveTo(-1.4, 0.35, -2.0, 0.5, -2.6, 0.2);
    s.bezierCurveTo(-2.2, 1.0, -1.2, 1.3, -0.3, 0.8);
    s.bezierCurveTo(-0.35, 0.9, -0.3, 1.1, 0, 1.0);
    b.ext("#d6b36a:0.45:0.7", s, 0.15, 0, 0, -0.1, 0, 0.02);
  } else {
    b.cyl("#d6b36a:0.45:0.7", 0, -0.0, 0.0, 0.0, 0.0, 0.0, 3);
    b.push(0, 0, -0.05, Math.PI / 2);
    b.cyl("#d6b36a:0.45:0.7", 0, 0, 0, 1.1, 1.1, 0.1, 20);
    b.pop();
    b.push(0, 0, -0.02, Math.PI / 2);
    b.cyl("plaster", 0, 0, 0, 0.9, 0.9, 0.12, 20);
    b.pop();
    // zodiac star glyph
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.283;
      b.beam("#d6b36a:0.45:0.7", [0, 0, 0.12], [Math.sin(a) * 0.7, Math.cos(a) * 0.7, 0.12], 0.07, 0.04);
    }
  }
}

function interiors(b: Builder) {
  const X0 = BLD.x0,
    X1 = BLD.x1;
  const zs: [number, number] = [-135, 135];
  const holes2: Rect[] = [
    [X0 + 8, -128, X0 + 14.5, -112], // grand stair north
    [X0 + 8, 112, X0 + 14.5, 128], // grand stair south
    [X1 - 5.5, -80, X1 - 2.5, -76.4], // lift north
    [X1 - 5.5, 76.4, X1 - 2.5, 80], // lift south
  ];
  // ---------- 1F : Marunouchi concourse (outside the gates) ----------
  b.layer = "1F";
  slab(b, { rects: [[X0, zs[0], X1, zs[1]]], holes: [...CONNS.filter((c) => c.id === "M1" || c.id === "M2").map((c) => connRect(c) as Rect), [-71.6, -79.6, -68.4, -76.8], [-71.6, 76.8, -68.4, 79.6]], y: Y_1F, th: 0.6, top: "marble", bottom: "ceilingDark" });
  b.layer = "1F";
  // coffered ceiling + lights at 6.4
  b.hplane("plaster", X0, zs[0], X1, zs[1], 7.0, false);
  for (let x = X0 + 4; x < X1; x += 6)
    for (let z = zs[0] + 6; z < zs[1]; z += 12) {
      b.bx("stone", x - 0.4, 6.7, z - 0.4, x + 0.4, 7.0, z + 0.4);
    }
  for (let z = zs[0] + 6; z < zs[1]; z += 12) for (const x of [X0 + 10, X0 + 20]) ceilingLight(b, x, 7.0, z, 1.3, 0.5, 0, true);
  // brick-column colonnade
  for (let z = zs[0] + 6; z <= zs[1]; z += 12) column(b, X0 + 14, z, 0, 7.0, 0.45, "stone", true);
  // interior skirting / dado on the long walls
  b.bx("stone", X0 + 0.0, 0, zs[0], X0 + 0.15, 1.2, zs[1]);
  // gates & stairs in the building
  stairs(b, { x: X0 + 8.4, z: -128, dir: [0, 1], len: 16, w: 3.6, yLow: 0, rise: 8, mat: "marble", center: true });
  stairs(b, { x: X0 + 8.4, z: 128, dir: [0, -1], len: 16, w: 3.6, yLow: 0, rise: 8, mat: "marble", center: true });
  void bench;
  // grand staircases continue 2F→3F
  b.layer = "2F";
  stairs(b, { x: X0 + 12.5, z: -108, dir: [0, 1], len: 13, w: 3.2, yLow: Y_2F, rise: Y_3F - Y_2F, mat: "marble" });
  stairs(b, { x: X0 + 12.5, z: 108, dir: [0, -1], len: 13, w: 3.2, yLow: Y_2F, rise: Y_3F - Y_2F, mat: "marble" });
  // ---------- 2F : galleries ----------
  slab(b, { rects: [[X0, zs[0], X1, zs[1]]], holes: [...holes2, [X0 + 11, -110, X0 + 14, -95], [X0 + 11, 95, X0 + 14, 110]], y: Y_2F, th: 0.8, top: "wood", bottom: "plaster", edge: "stone" });
  wallLine(b, { x0: X1 - 6, z0: zs[0], x1: X1 - 6, z1: zs[1], y0: Y_2F, y1: Y_2F + 6.4, t: 0.3, mat: "plaster", openings: [{ a: 27, b: 43, h: 6 }, { a: 226, b: 244, h: 6 }, { a: 100, b: 103, h: 2.6 }, { a: 160, b: 163, h: 2.6 }] });
  b.bx("darkWood", X1 - 6.2, Y_2F, zs[0], X1 - 6.0, Y_2F + 1.1, zs[1]);
  for (let z = zs[0] + 8; z < zs[1]; z += 10) ceilingLight(b, X1 - 3, Y_2F + 6.4, z, 1.2, 0.5, Y_2F, true);
  b.layer = "2F";
  const gal: ShopSpec = { name: "Tokyo Station Gallery", jp: "東京ステーションギャラリー", type: "gallery", w: 16, d: 13, color: "#8a1c2b", cat: "Museum", desc: "Art museum inside the original 1914 brick walls — exposed brick galleries across 2F, 3F.", hours: [10, 18], zone: "Marunouchi Building" };
  placeRoom(b, gal, "gallery", "2F", X1 - 6.0, Y_2F, -100, 6.4);
  const lobby: ShopSpec = { name: "The Tokyo Station Hotel Lobby", jp: "東京ステーションホテル", type: "lobby", w: 18, d: 13, color: "#241913", cat: "Hotel", desc: "1915 grand hotel lobby: marble floors, brass chandelier and concierge desk.", hours: [0, 24], zone: "Marunouchi Building" };
  placeRoom(b, lobby, "lobby", "2F", X1 - 6.0, Y_2F, 100, 6.4);
  // 2F glazing to platforms already in east wall – add balcony view benches
  for (let z = -60; z <= 60; z += 24) bench(b, X1 - 3, Y_2F, z, 2.0, Math.PI / 2);
  // ---------- 3F : hotel corridor ----------
  b.layer = "3F";
  slab(b, { rects: [[X0, zs[0], X1, zs[1]]], holes: [[X0 + 11, -110, X0 + 14, -95], [X0 + 11, 95, X0 + 14, 110], [X0 + 8, -128, X0 + 14.5, -112], [X0 + 8, 112, X0 + 14.5, 128], [X1 - 5.5, -80, X1 - 2.5, -76.4], [X1 - 5.5, 76.4, X1 - 2.5, 80]], y: Y_3F, th: 0.8, top: "carpet", bottom: "plaster", edge: "stone" });
  b.hplane("plaster", X0, zs[0], X1, zs[1], Y_3F + 5.4, false);
  wallLine(b, { x0: X1 - 6, z0: zs[0], x1: X1 - 6, z1: zs[1], y0: Y_3F, y1: Y_3F + 5.4, t: 0.3, mat: "plaster", openings: [{ a: 30, b: 32.4 }, { a: 150, b: 152.4 }, { a: 240, b: 242.4 }] });
  for (let z = zs[0] + 8; z < zs[1]; z += 6) ceilingLight(b, X1 - 3, Y_3F + 5.4, z, 0.9, 0.4, Y_3F, true);
  // hotel room doors
  for (let z = zs[0] + 10; z < zs[1] - 10; z += 5.5) {
    if (Math.abs(z) < 30 || Math.abs(z + 100) < 14 || Math.abs(z - 100) < 14) continue;
    b.rbox("darkWood", X1 - 6.18, Y_3F + 1.05, z, 0.05, 2.1, 1.0, 0.01);
    b.rbox("brass", X1 - 6.22, Y_3F + 1.5, z + 0.35, 0.02, 0.1, 0.12, 0.005);
    b.rbox("brass", X1 - 6.22, Y_3F + 1.0, z - 0.38, 0.03, 0.04, 0.12, 0.01);
  }
  b.bx("darkWood", X1 - 6.2, Y_3F, zs[0], X1 - 6.0, Y_3F + 1.1, zs[1]);
  glassFence(b, X1 - 0.5, zs[0], X1 - 0.5, zs[1], Y_3F, 1.1, false);
  void tree;
  // ---------- lifts in the building (B1, 1F, 2F, 3F) ----------
  b.layer = "1F";
  for (const sg of [-1, 1]) {
    lift(b, {
      id: `L-bld-${sg}`,
      name: sg < 0 ? "Marunouchi North lift" : "Marunouchi South lift",
      x: X1 - 4.0,
      z: sg * 78.2,
      ry: -Math.PI / 2,
      stops: [{ y: -5, layer: "B1" }, { y: 0, layer: "1F" }, { y: Y_2F, layer: "2F" }, { y: Y_3F, layer: "3F" }],
    });
  }
  // doors in gate wall – west exits & the Marunouchi passage
  b.layer = "1F";
  void planter;
}

/** drop a room (gallery/lobby) whose front opens toward +X (corridor) */
function placeRoom(b: Builder, s: ShopSpec, id: string, floor: string, x: number, y: number, z: number, ch: number) {
  // local +Z (outside of the shop) must map to world +X  →  ry = +π/2
  b.push(x, y, z, Math.PI / 2);
  buildShop(b, s, id, floor, ch);
  b.pop();
}
