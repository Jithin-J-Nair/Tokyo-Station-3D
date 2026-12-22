import * as THREE from "three";
import { Builder, subtractRects } from "../engine/builder";
import { ISL, CORE_Z, LIFT_Z, coreRect, liftRect, ISL_INFO, ISLAND_TRAINS, PLAT_NUM } from "./config";
import { slab, type Rect } from "./structure";
import { bench, vending, trashBin, hangingSign, platformSign, dirSign, signPanel, ceilingLight } from "./fixtures";

const Z0 = -140,
  Z1 = 140;
const R = 12.125,
  APEX = 19.5,
  CY = APEX - R;
const HALF = Math.asin(9 / R);
const GAUGE_NARROW = 1.067,
  GAUGE_STD = 1.435;
export const TRACK_Y = 7.0;
export const RAIL_TOP = 7.17;

export interface TrackInfo {
  x: number;
  platform: number;
  train: string;
  island: number;
  shin: boolean;
}
export const TRACKS: TrackInfo[] = [];
for (let i = 0; i < 10; i++) {
  const c = ISL[i];
  TRACKS.push({ x: c - 7, platform: PLAT_NUM[i][0], train: ISLAND_TRAINS[i][0], island: i, shin: i >= 5 });
  TRACKS.push({ x: c + 7, platform: PLAT_NUM[i][1], train: ISLAND_TRAINS[i][1], island: i, shin: i >= 5 });
}

function vault(b: Builder, c: number, shin: boolean) {
  const g = new THREE.CylinderGeometry(R, R, Z1 - Z0, 36, 1, true, Math.PI - HALF, 2 * HALF);
  g.rotateX(Math.PI / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 20, uv.getY(i) * 280);
  b.geo(shin ? "glassRoof" : "roofMetal", g, c, CY, 0);
  // ribs
  for (let z = Z0; z <= Z1 + 0.1; z += 14) {
    const pts: [number, number, number][] = [];
    for (let k = 0; k <= 14; k++) {
      const a = -HALF + (k / 14) * 2 * HALF;
      pts.push([c + R * Math.sin(a), CY + R * Math.cos(a) - 0.1, z]);
    }
    b.tube("paintWhite", pts, 0.13, 20, 6);
    // tie rod
    b.beam("steelDark", [c - 8.9, CY + R * Math.cos(HALF) - 0.3, z], [c + 8.9, CY + R * Math.cos(HALF) - 0.3, z], 0.05, 0.05);
    for (const k of [-0.5, 0, 0.5]) {
      const a = k * HALF;
      b.beam("steelDark", [c + R * Math.sin(a), CY + R * Math.cos(a) - 0.1, z], [c + R * Math.sin(a), CY + R * Math.cos(a) - 0.3 - Math.abs(k) * 0.2, z], 0.04, 0.04);
    }
  }
  // purlins
  for (let k = -3; k <= 3; k++) {
    const a = (k / 3) * HALF;
    b.beam("steelDark", [c + (R - 0.12) * Math.sin(a), CY + (R - 0.12) * Math.cos(a), Z0], [c + (R - 0.12) * Math.sin(a), CY + (R - 0.12) * Math.cos(a), Z1], 0.09, 0.1);
  }
  // LED strip lights under the vault
  for (const s of [-1, 0, 1]) {
    const x = c + s * 4.2;
    const y = CY + Math.sqrt(R * R - (s * 4.2) ** 2) - 0.7;
    for (let z = Z0 + 7; z < Z1; z += 14) {
      b.box("lampCool", x, y, z, 0.14, 0.05, 5.5);
      b.rbox("steel", x, y + 0.04, z, 0.22, 0.04, 5.7, 0.01);
    }
  }
}

export function buildPlatforms(b: Builder) {
  b.layer = "2F";
  /* ---- islands ---- */
  for (let i = 0; i < 10; i++) {
    const c = ISL[i];
    const holes: Rect[] = [...CORE_Z.map((zc) => coreRect(i, zc)), ...LIFT_Z.map((zl) => liftRect(i, zl))];
    slab(b, { rects: [[c - 5, Z0, c + 5, Z1]], holes, y: 8, th: 1.6, top: "platformTile", bottom: "ceilingGrid", edge: "concrete" });
    // safety strips
    for (const [a, bb] of [[c - 5, c - 4.4], [c + 4.4, c + 5]]) for (const r of subtractRects([a, Z0, bb, Z1], holes)) b.hplane("tactile", r[0], r[1], r[2], r[3], 8.012);
    // edge nosing + invisible guard
    for (const s of [-1, 1]) {
      b.bx("concrete", s < 0 ? c - 5.08 : c + 5, 6.4, Z0, s < 0 ? c - 5 : c + 5.08, 8.02, Z1);
      b.bx("paintWhite", s < 0 ? c - 4.38 : c + 4.34, 8.0, Z0, s < 0 ? c - 4.34 : c + 4.38, 8.015, Z1);
      b.col(s < 0 ? c - 5.2 : c + 4.9, 6.5, Z0, s < 0 ? c - 4.9 : c + 5.2, 12, Z1);
    }
    for (const zz of [Z0, Z1]) b.col(c - 5.2, 6.5, zz - 0.2, c + 5.2, 12, zz + 0.2);
    // end fences
    for (const zz of [Z0 + 0.1, Z1 - 0.1]) {
      b.bx("steel", c - 5, 8, zz - 0.05, c + 5, 9.1, zz + 0.05);
      b.quad("glass", [c - 5, 8.1, zz], [c + 5, 8.1, zz], [c + 5, 9.1, zz], [c - 5, 9.1, zz], [0, 0, 1, 1]);
    }
    vault(b, c, i >= 5);
    fixtures(b, i);
    b.lane("2F", 8, c, -125, c, 125, 5, i < 5 ? 0.55 : 0.5);
  }

  /* ---- track beds + rails ---- */
  for (const t of TRACKS) {
    slab(b, { rects: [[t.x - 2, Z0, t.x + 2, Z1]], y: TRACK_Y, th: 0.6, top: "trackbed", bottom: "concrete", walk: false });
    rails(b, t.x, Z0, Z1, t.shin ? GAUGE_STD : GAUGE_NARROW);
    // catenary wires
    b.tube("steelDark", [[t.x, 12.5, Z0], [t.x, 12.5, Z1]], 0.014, 2, 4);
    b.tube("steelDark", [[t.x + 0.1, 12.0, Z0], [t.x + 0.1, 12.0, Z1]], 0.012, 2, 4);
    b.world.trains.push({ track: TRACKS.indexOf(t), x: t.x, platform: t.platform, spec: t.train, layer: "2F", y: RAIL_TOP, z: 0 });
  }
  // flanking ballast strips west & east of the outer tracks and service decks beside the building
  slab(b, { rects: [[-66, Z0, -59, Z1], [121, Z0, 124, Z1]], y: TRACK_Y, th: 0.6, top: "concrete", bottom: "concrete", walk: false });

  /* ---- vault support columns between tracks ---- */
  for (let j = 0; j <= 10; j++) {
    const x = -59 + 18 * j;
    for (let z = Z0; z <= Z1 + 0.1; z += 14) {
      b.cyl("paintWhite", x, TRACK_Y, z, 0.24, 0.2, CY + R * Math.cos(HALF) - TRACK_Y - 0.1, 12);
      b.cyl("steelDark", x, TRACK_Y, z, 0.34, 0.34, 0.5, 12);
      b.cyl("steelDark", x, CY + R * Math.cos(HALF) - 0.6, z, 0.3, 0.26, 0.5, 12);
    }
    b.beam("steelDark", [x, CY + R * Math.cos(HALF) - 0.15, Z0], [x, CY + R * Math.cos(HALF) - 0.15, Z1], 0.35, 0.4);
  }

  /* ---- viaduct beyond the platforms (north & south) ---- */
  b.layer = "EXT";
  for (const [za, zb] of [[Z1, 320], [-320, Z0]] as [number, number][]) {
    for (const t of TRACKS) {
      slab(b, { rects: [[t.x - 2, za, t.x + 2, zb]], y: TRACK_Y, th: 0.8, top: "trackbed", bottom: "concrete", walk: false });
      rails(b, t.x, za, zb, t.shin ? GAUGE_STD : GAUGE_NARROW);
      b.tube("steelDark", [[t.x, 12.5, za], [t.x, 12.5, zb]], 0.014, 2, 4);
    }
    slab(b, { rects: [[-66, za, -59, zb], [121, za, 124, zb]], y: TRACK_Y, th: 0.8, top: "concrete", bottom: "concrete", walk: false });
    // brick retaining walls & arches
    for (const x of [-66.2, 124.0]) {
      b.bx("brick", x, 0, za, x + 0.4, TRACK_Y, zb);
      b.bx("stone", x - 0.1, TRACK_Y - 0.5, za, x + 0.5, TRACK_Y, zb);
      for (let z = za + 6; z < zb; z += 12) b.bx("stone", x - 0.12, 0, z - 0.4, x + 0.52, TRACK_Y - 0.5, z + 0.4);
    }
    // masts
    for (let z = za + 20; z < zb; z += 40) for (const x of [-60, 122]) {
      b.cyl("steelDark", x, TRACK_Y, z, 0.16, 0.12, 6, 8);
      b.beam("steelDark", [x, TRACK_Y + 5.6, z], [x < 0 ? x + 9 : x - 9, TRACK_Y + 5.6, z], 0.12, 0.12);
    }
    b.bx("concrete", -66, 0, za, 124, 0.01, zb);
  }
  b.layer = "2F";
}

function rails(b: Builder, x: number, z0: number, z1: number, g: number) {
  for (const s of [-1, 1]) {
    const rx = x + (s * g) / 2;
    b.bx("steel", rx - 0.04, TRACK_Y, z0, rx + 0.04, RAIL_TOP, z1);
    b.bx("steelDark", rx - 0.1, TRACK_Y, z0, rx + 0.1, TRACK_Y + 0.03, z1);
  }
}

function fixtures(b: Builder, i: number) {
  const c = ISL[i];
  const info = ISL_INFO[i];
  const shin = i >= 5;
  const y = 8;
  // benches back-to-back in pairs, with a waiting-room on conventional islands
  for (let z = -112; z <= 112; z += 28) {
    if (CORE_Z.some((zc) => Math.abs(z - zc) < 11) || LIFT_Z.some((zl) => Math.abs(z - zl) < 5)) continue;
    bench(b, c - 0.35, y, z, 2.4, -Math.PI / 2);
    bench(b, c + 0.35, y, z, 2.4, Math.PI / 2);
    b.rbox("steelDark", c, y + 0.35, z, 0.1, 0.7, 2.2, 0.02);
    b.pool(c, y, z, 3, 3);
  }
  // vending / bins near core exits
  for (const zc of CORE_Z) {
    vending(b, c - 3.4, y, zc + 10.5, Math.PI / 2, ["#d02a2a", "#2a64d0"][(i + zc) & 1 ? 0 : 1], i + 5);
    vending(b, c - 3.4, y, zc + 11.7, Math.PI / 2, "#1f9d55", i + 8);
    trashBin(b, c + 3.8, y, zc + 10.6, -Math.PI / 2);
  }
  // hanging platform number signs (two-sided, perpendicular to platform length)
  const pc = platformSign(`${info.a}·${info.b}`.length > 3 ? info.a : info.a, info.line, info.dest, info.color);
  const pc2 = platformSign(info.b, info.line, info.dest, info.color);
  for (let z = -126; z <= 126; z += 42) {
    if (CORE_Z.some((zc) => Math.abs(z - zc) < 9)) continue;
    hangingSign(b, pc, c - 2.2, APEX - 0.4, z, 3.0, 1.5, 0, 4.6);
    hangingSign(b, pc2, c + 2.2, APEX - 0.4, z + 0.0, 3.0, 1.5, 0, 4.6);
  }
  // station name boards
  const nm = dirSign("Tōkyō  JT01 · JC01 · JY01", "東京", "#1b3f94");
  for (let z = -105; z <= 105; z += 70) hangingSign(b, nm, c, APEX - 0.4, z + 7, 2.9, 0.7, Math.PI / 2, 4.1);
  // LED passenger-information displays
  for (let z = -112; z <= 112; z += 28) {
    if (CORE_Z.some((zc) => Math.abs(z - zc) < 9)) continue;
    b.push(c, 0, z + 14, 0);
    b.cyl("steelDark", -0.4, 11.5, 0, 0.012, 0.012, APEX - 11.5, 4);
    b.cyl("steelDark", 0.4, 11.5, 0, 0.012, 0.012, APEX - 11.5, 4);
    b.rbox("black", 0, 11.2, 0, 1.4, 0.55, 0.14, 0.03);
    b.box("displayLed", 0, 11.2, 0.075, 1.2, 0.35, 0.006);
    b.box("displayLed", 0, 11.2, -0.075, 1.2, 0.35, 0.006);
    b.pop();
  }
  // emergency-stop posts & fire extinguishers
  for (let z = -120; z <= 120; z += 30) {
    for (const s of [-1, 1]) {
      b.cyl("paintRed", c + s * 4.7, y, z + 6, 0.05, 0.05, 1.1, 8);
      b.sph("paintRed", c + s * 4.7, y + 1.14, z + 6, 0.1, 8);
      b.box("*#ff3b30", c + s * 4.7, y + 1.14, z + 6, 0.05, 0.05, 0.05);
    }
  }
  // door-position floor marks
  const nDoor = shin ? 8 : 8;
  for (let k = 0; k < nDoor; k++) {
    const z = -75 + k * 21;
    for (const s of [-1, 1]) b.hplane(shin ? "#2a62d6" : "#f4f4f4", c + s * 4.0 - 0.6, z - 0.4, c + s * 4.0 + 0.6, z + 0.4, 8.014);
  }
  // waiting rooms on conventional islands
  if (!shin) {
    const z = 118;
    const w = 3.6,
      d = 7;
    for (const sx of [-1, 1]) b.quad("glass", [c + sx * w / 2, y, z - d / 2], [c + sx * w / 2, y, z + d / 2], [c + sx * w / 2, y + 2.6, z + d / 2], [c + sx * w / 2, y + 2.6, z - d / 2], [0, 0, 1, 1]);
    b.quad("glass", [c - w / 2, y, z - d / 2], [c + w / 2, y, z - d / 2], [c + w / 2, y + 2.6, z - d / 2], [c - w / 2, y + 2.6, z - d / 2], [0, 0, 1, 1]);
    b.rbox("steelDark", c, y + 2.65, z, w + 0.3, 0.12, d + 0.3, 0.03);
    b.box("lamp", c, y + 2.56, z, w - 0.8, 0.02, d - 1.0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl("steelDark", c + sx * w / 2, y, z + sz * d / 2, 0.05, 0.05, 2.65, 6);
    bench(b, c - 1.3, y, z, 4.5, Math.PI / 2);
    bench(b, c + 1.3, y, z, 4.5, -Math.PI / 2);
    b.col(c - w / 2, y, z - d / 2, c + w / 2, y + 2.7, z - d / 2 + 0.1);
    b.col(c - w / 2, y, z - d / 2, c - w / 2 + 0.1, y + 2.7, z + d / 2);
    b.col(c + w / 2 - 0.1, y, z - d / 2, c + w / 2, y + 2.7, z + d / 2);
    const nm2 = dirSign("Waiting room", "待合室", "#17409a");
    signPanel(b, nm2, c, y + 2.9, z - d / 2 - 0.1, 1.4, 0.35, 0, 0.05, true);
    b.poi({ id: `wait-${i}`, name: `Waiting room · Platforms ${info.a}/${info.b}`, jp: "待合室", floor: "2F", x: c, y: 8, z: z - 4.5, cat: "Facilities", desc: "Heated glass waiting room with benches." });
  }
  // stair top signage
  for (const zc of CORE_Z) {
    const cell = dirSign("Concourse · Exits", "改札口・出口", "#17409a", "d");
    hangingSign(b, cell, c - 0.4, APEX - 0.5, zc + 9, 2.4, 0.6, 0, 5.2);
  }
  // fixtures lighting pools along platform
  for (let z = -126; z <= 126; z += 28) ceilingLight(b, c, 15.5, z, 0.01, 0.01, y);
  b.poi({ id: `plat-${i}`, name: `Platforms ${info.a} · ${info.b}`, jp: `${info.a}・${info.b}番線`, floor: "2F", x: c, y: 8, z: -20, cat: "Platform", desc: `${info.line}: ${info.dest}` });
}

export const APEX_Y = APEX;
