import * as THREE from "three";
import { Builder, subtractRects } from "../engine/builder";
import { CONNS, B1_LIFTS, STREET_STAIRS, METRO_LIFT, connRect, liftHole, streetStairHole, floorIdOfY, type Conn, type Rect4 } from "./config";
import { slab, wallLine, glassFence, type Rect } from "./structure";
import { stairs, escalator, lift, walkway, dirBoard } from "./transport";
import { ceilingLight, squarePier, bench, planter, person, posterCell, signPanel, dirSign, vending, trashBin, lockers, platformSign, hangingSign } from "./fixtures";
import { shopRow, ROWS, type Row } from "./directory";
import { fareLineX, fareLineZ } from "./hall";
import { TRAINS } from "./config";

const Y1 = -5;
const CH = 4.2;

/* ---------- stair + escalator core between two levels ---------- */
export function vcore(b: Builder, c: Conn) {
  const rise = c.yHigh - c.yLow,
    len = rise * 2;
  const prev = b.layer;
  b.layer = floorIdOfY(c.yLow);
  const d: [number, number] = [0, c.dir];
  escalator(b, { x: c.cx - 3.2, z: c.zLow, dir: d, len, yLow: c.yLow, rise, up: true });
  escalator(b, { x: c.cx - 1.5, z: c.zLow, dir: d, len, yLow: c.yLow, rise, up: false });
  stairs(b, { x: c.cx + 1.9, z: c.zLow, dir: d, len, w: 3.2, yLow: c.yLow, rise, mat: "granite", center: true });
  const z0 = c.dir > 0 ? c.zLow : c.zLow - len,
    z1 = c.dir > 0 ? c.zLow + len : c.zLow;
  b.solid("panel", c.cx - 0.7, c.yLow, z0 + (c.dir > 0 ? 1.2 : 0), c.cx + 0.3, c.yLow + rise + 2.2, z1 - (c.dir > 0 ? 0 : 1.2));
  b.solid("panel", c.cx - 4.2, c.yLow, z0, c.cx - 4.12, c.yLow + rise + 2.2, z1);
  b.solid("panel", c.cx + 3.95, c.yLow, z0, c.cx + 4.0, c.yLow + rise + 2.2, z1);
  b.layer = floorIdOfY(c.yHigh);
  glassFence(b, c.cx - 4.2, c.zLow, c.cx + 4.0, c.zLow, c.yHigh, 1.1);
  b.poi({ id: `core-${c.id}`, name: `Stairs & escalators ${floorIdOfY(c.yLow)} ⇄ ${floorIdOfY(c.yHigh)}`, jp: "階段・エスカレーター", floor: floorIdOfY(c.yHigh), x: c.cx, y: c.yHigh, z: c.zLow + c.dir * (len + 1.5), cat: "Vertical transport", desc: `Connects ${floorIdOfY(c.yLow)} and ${floorIdOfY(c.yHigh)}: two escalators (up/down) and a staircase.` });
  b.layer = prev;
}

function wallSeg(b: Builder, x0: number, z0: number, x1: number, z1: number, y: number, ch: number, posters = true, openings?: { a: number; b: number; h?: number }[]) {
  const L = Math.hypot(x1 - x0, z1 - z0);
  if (L < 0.2) return;
  wallLine(b, { x0, z0, x1, z1, y0: y, y1: y + 2.7, t: 0.3, mat: "wallTile", openings });
  wallLine(b, { x0, z0, x1, z1, y0: y + 2.7, y1: y + ch, t: 0.3, mat: "ceilingDark", collide: false });
  if (!posters) return;
  const alongX = Math.abs(z1 - z0) < 1e-6;
  const n = Math.floor(L / 7);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const px = x0 + (x1 - x0) * t,
      pz = z0 + (z1 - z0) * t;
    const p = posterCell(Math.floor(Math.abs(px * 7 + pz * 13)) % 40);
    for (const s of [-1, 1]) {
      if (alongX) signPanel(b, p, px, y + 1.45, pz + s * 0.2, 1.2, 1.2, s > 0 ? 0 : Math.PI, 0.05);
      else signPanel(b, p, px + s * 0.2, y + 1.45, pz, 1.2, 1.2, s > 0 ? Math.PI / 2 : -Math.PI / 2, 0.05);
    }
  }
}

interface EdgeSpec {
  rows?: Row[];
  zone?: string;
  skip?: number;
}
function block(b: Builder, floor: string, y: number, ch: number, r: Rect, edges: { N?: EdgeSpec; S?: EdgeSpec; E?: EdgeSpec; W?: EdgeSpec }) {
  const [x0, z0, x1, z1] = r;
  const run = (e: EdgeSpec | undefined, x: number, z: number, dir: [number, number], out: [number, number], len: number) => {
    let t = 0;
    if (e?.rows) t = shopRow(b, { floor, ch, y, x: x + dir[0] * (e.skip ?? 0), z: z + dir[1] * (e.skip ?? 0), dir, out, rows: e.rows, zone: e.zone ?? "Gransta" }) + (e.skip ?? 0);
    const a = t;
    if (a < len) wallSeg(b, x + dir[0] * a, z + dir[1] * a, x + dir[0] * len, z + dir[1] * len, y, ch);
  };
  run(edges.N, x0, z0, [1, 0], [0, -1], x1 - x0);
  run(edges.S, x0, z1, [1, 0], [0, 1], x1 - x0);
  run(edges.W, x0, z0, [0, 1], [-1, 0], z1 - z0);
  run(edges.E, x1, z0, [0, 1], [1, 0], z1 - z0);
  // plain ceiling cap not required – ceiling is global
}

const BLOCKS_B1: Rect[] = [];

export function buildUnderground(b: Builder) {
  buildB1(b);
  buildMetro(b);
  buildSobu(b);
  buildKeiyo(b);
}

/* ===================================================================== */
function buildB1(b: Builder) {
  b.layer = "B1";
  const y = Y1;
  const FLOOR: Rect = [-125, -120, 150, 120];
  const KEI: Rect = [96, 120, 112, 215];
  const holes: Rect[] = [
    ...CONNS.filter((c) => c.yHigh === -5).map(connRect), // B2 & lower connect up to B1 : holes in B1 slab
    ...CONNS.filter((c) => c.yLow === -17 && c.yHigh === -5).map(connRect),
    ...B1_LIFTS.filter((l) => l.stops.includes(-23)).map((l) => liftHole(l.x, l.z) as Rect),
    [METRO_LIFT.x - 1.4, METRO_LIFT.z - 1.5, METRO_LIFT.x + 1.4, METRO_LIFT.z + 1.5],
  ];
  // de-duplicate rect coverage: holes beyond the base rects are ignored by subtractRects
  slab(b, { rects: [FLOOR, KEI, [96, 215, 112, 229]], holes, y, th: 0.8, top: "terrazzo", bottom: "concrete", edge: "stone" });
  // fine floor accents: marble band down the central passage, granite trim on the arcades
  b.hplane("marble", -125, -9, 150, 9, y + 0.006);
  for (const z of [-9, 9]) b.bx("granite", -125, y, z - 0.07, 150, y + 0.012, z + 0.07);
  b.hplane("granite", -90, -120, -78, 120, y + 0.006);

  /* ----- ceiling ----- */
  const chole: Rect[] = [
    ...CONNS.filter((c) => c.yHigh === 0).map(connRect),
    ...B1_LIFTS.map((l) => liftHole(l.x, l.z) as Rect),
    ...STREET_STAIRS.map(streetStairHole),
    [METRO_LIFT.x - 1.4, METRO_LIFT.z - 1.5, METRO_LIFT.x + 1.4, METRO_LIFT.z + 1.5],
    [-71.6, -79.6, -68.4, -76.8],
    [-71.6, 76.8, -68.4, 79.6],
  ];
  for (const r of subtractRects(FLOOR, chole)) b.hplane("ceilingDark", r[0], r[1], r[2], r[3], y + CH - 0.1, false);
  for (const r of subtractRects(KEI, [])) b.hplane("ceilingDark", r[0], r[1], r[2], r[3], y + CH - 0.1, false);
  for (let x = -120; x <= 148; x += 8) b.bx("concrete", x - 0.3, y + CH - 0.6, -120, x + 0.3, y + CH - 0.1, 120);

  /* ----- perimeter walls ----- */
  wallSeg(b, -125, -120, 150, -120, y, CH, false);
  wallSeg(b, -125, 120, 150, 120, y, CH, false, [{ a: 221, b: 237, h: CH - 0.6 }]);
  wallSeg(b, -125, -120, -125, 120, y, CH, false);
  wallSeg(b, 150, -120, 150, 120, y, CH, false);
  // Keiyo passage walls
  wallSeg(b, 96, 120, 96, 215, y, CH, false);
  wallSeg(b, 112, 120, 112, 229, y, CH, false);
  wallSeg(b, 96, 215, 96, 229, y, CH, false);

  /* ----- blocks with shop frontages ----- */
  const Z = (n: number) => n;
  void Z;
  const B = (r: Rect, e: Parameters<typeof block>[5]) => {
    BLOCKS_B1.push(r);
    block(b, "B1", y, CH, r, e);
  };
  // Gransta (inside the gates)
  B([-58, -62, 32, -14], { S: { rows: ROWS.mall2, zone: "Gransta Tokyo B1" }, N: { rows: ROWS.ichibangaiSweets, zone: "Gransta Tokyo B1" }, W: {}, E: {} });
  B([-58, 14, 32, 62], { N: { rows: ROWS.mall, zone: "Gransta Tokyo B1" }, S: { rows: ROWS.yaesuS, zone: "Gransta Tokyo B1" }, W: {}, E: {} });
  // Marunouchi underground arcade (outside gates)
  B([-78, -110, -68, -78], { W: { rows: [ROWS.mall[0], ROWS.mall[1], ROWS.mall[2], ROWS.mall[3]] as Row[], zone: "Marunouchi Underground" }, N: {}, S: {}, E: {} });
  B([-78, -62, -68, -12], { W: { rows: [ROWS.mall2[0], ROWS.mall2[1], ROWS.mall2[2], ROWS.mall2[3], ROWS.mall2[4]] as Row[], zone: "Marunouchi Underground" }, N: {}, S: {}, E: {} });
  B([-78, 12, -68, 62], { W: { rows: [ROWS.gransta1N_a[0], ROWS.gransta1N_a[2], ROWS.gransta1N_a[4], ROWS.gransta1N_a[7], ROWS.gransta1N_a[10]] as Row[], zone: "Marunouchi Underground" }, N: {}, S: {}, E: {} });
  B([-78, 82, -68, 110], { W: { rows: [ROWS.gransta1S_a[1], ROWS.gransta1S_a[5], ROWS.gransta1S_a[6]] as Row[], zone: "Marunouchi Underground" }, N: {}, S: {}, E: {} });
  // Tokyo Ichibangai (Yaesu underground)
  B([44, -118, 57, -18], { E: { rows: ROWS.ichibangaiChar.slice(0, 8), zone: "Tokyo Character Street", skip: 2 }, N: {}, S: {}, W: {} });
  B([67, -118, 100, -18], { W: { rows: ROWS.ichibangaiChar.slice(8), zone: "Tokyo Character Street", skip: 2 }, E: { rows: ROWS.ichibangaiRamen.slice(0, 5), zone: "Tokyo Ramen Street", skip: 2 }, N: {}, S: {} });
  B([110, -118, 132, -18], { W: { rows: ROWS.ichibangaiRamen.slice(5), zone: "Tokyo Ramen Street", skip: 2 }, N: {}, S: {}, E: {} });
  B([44, 18, 57, 118], { E: { rows: ROWS.keiyoStreet, zone: "Keiyo Street", skip: 2 }, N: {}, S: {}, W: {} });
  B([67, 18, 100, 118], { W: { rows: ROWS.ichibangaiSweets.slice(0, 5), zone: "Tokyo Okashi Land", skip: 2 }, E: { rows: [...ROWS.shinkN.slice(0, 4), ...ROWS.shinkS.slice(0, 3)], zone: "Tokyo Ichibangai", skip: 2 }, N: {}, S: {} });
  B([110, 18, 132, 118], { W: { rows: [...ROWS.yaesuN.slice(0, 3), ...ROWS.ichibangaiSweets.slice(5)], zone: "Tokyo Ichibangai", skip: 2 }, N: {}, S: {}, E: {} });
  // wall off the big void blocks north/south of Gransta
  // Keiyo passage lining shops
  shopRow(b, { floor: "B1", ch: CH, y, x: 112, z: 126, dir: [0, 1], out: [-1, 0], rows: ROWS.keiyoStreet.slice(0, 2), zone: "Keiyo Street", d: 4.0 });

  /* ----- fare lines (Marunouchi underground, Yaesu underground, Metro) ----- */
  fareLineX(b, -66, -120, 120, [-70, 0, 70], 8, y);
  fareLineX(b, 36, -120, 120, [-75, 0, 75], 8, y);
  fareLineX(b, -104, -60, 60, [0], 10, y);
  glassFence(b, -125, -60, -104, -60, y);
  glassFence(b, -125, 60, -104, 60, y);
  for (const [x, z, ry, en, jp] of [
    [-66, 0, Math.PI / 2, "Marunouchi Underground Central Gate", "丸の内地下中央改札"],
    [-66, -70, Math.PI / 2, "Marunouchi Underground North Gate", "丸の内地下北改札"],
    [-66, 70, Math.PI / 2, "Marunouchi Underground South Gate", "丸の内地下南改札"],
    [36, 0, Math.PI / 2, "Yaesu Underground Central Gate", "八重洲地下中央改札"],
    [36, -75, Math.PI / 2, "Gransta Underground North Gate", "グランスタ地下北改札"],
    [36, 75, Math.PI / 2, "Gransta Underground South Gate", "グランスタ地下南改札"],
    [-104, 0, Math.PI / 2, "Tokyo Metro Marunouchi Line", "東京メトロ 丸ノ内線"],
  ] as [number, number, number, string, string][]) {
    dirBoard(b, x, y + CH - 0.1, z, ry, [[en, jp, "", x === -104 ? "#e5171f" : "#17409a"]], 0.7);
    b.poi({ id: `b1gate-${x}-${z}`, name: en, jp, floor: "B1", x: x + (x === -66 ? -2 : 2), y, z, cat: "Ticket Gates", desc: "Underground fare gates — IC card accepted." });
  }

  /* ----- vertical cores up to 1F, down to B2 / B3 / B4 ----- */
  for (const c of CONNS) vcore(b, c);
  for (const l of B1_LIFTS) {
    lift(b, { id: l.id, name: l.stops.includes(-23) ? "Sōbu Line lift (B1–B5)" : `Concourse lift ${l.id}`, x: l.x, z: l.z, ry: l.ry, stops: l.stops.map((s) => ({ y: s, layer: floorIdOfY(s) })) });
  }
  lift(b, { id: "LMETRO", name: "Metro Marunouchi Line lift (B2–B1–Street)", x: METRO_LIFT.x, z: METRO_LIFT.z, ry: Math.PI / 2, stops: [{ y: -10, layer: "B2" }, { y: -5, layer: "B1" }, { y: 0, layer: "EXT" }] });
  // street stairs with canopy
  for (const s of STREET_STAIRS) {
    b.layer = "B1";
    stairs(b, { x: s.x, z: s.z, dir: [s.dir, 0], len: 10, w: 4.0, yLow: y, rise: 5, mat: "granite", center: true });
    b.poi({ id: `exit-${s.x}-${s.z}`, name: s.x < 0 ? "Marunouchi Underground Exit" : "Yaesu Underground Exit", jp: s.x < 0 ? "丸の内地下出口" : "八重洲地下出口", floor: "B1", x: s.x, y, z: s.z, cat: "Exits", desc: "Stairs up to street level." });
  }

  /* ----- plaza details: Silver Bell, seating, planters, columns ----- */
  silverBell(b, -13, 0);
  for (let x = -100; x <= 140; x += 16) for (let z = -112; z <= 112; z += 16) {
    const px = x,
      pz = z;
    if (BLOCKS_B1.some((r) => px > r[0] - 1 && px < r[2] + 1 && pz > r[1] - 1 && pz < r[3] + 1)) continue;
    if (CONNS.some((c) => { const r = connRect(c); return px > r[0] - 1.5 && px < r[2] + 1.5 && pz > r[1] - 1.5 && pz < r[3] + 1.5; })) continue;
    if (STREET_STAIRS.some((s) => { const r = streetStairHole(s); return px > r[0] - 2 && px < r[2] + 2 && pz > r[1] - 2 && pz < r[3] + 2; })) continue;
    if (Math.abs(pz) < 12 || (px > -66.5 && px < -65.5) || (px > 35 && px < 37)) continue;
    if (px > 94 && px < 114 && pz > 118) continue;
    squarePier(b, px, pz, y, y + CH - 0.1, 0.7, "panel", true);
  }
  // ceiling lights
  for (let x = -120; x <= 146; x += 8) for (let z = -116; z <= 116; z += 8) {
    if (BLOCKS_B1.some((r) => x > r[0] && x < r[2] && z > r[1] && z < r[3])) continue;
    if (CONNS.some((c) => { const r = connRect(c); return x > r[0] - 1 && x < r[2] + 1 && z > r[1] - 1 && z < r[3] + 1; })) continue;
    ceilingLight(b, x, y + CH - 0.1, z, 1.6, 0.45, y, true);
  }
  for (let z = 126; z < 214; z += 6) for (const x of [100, 108]) ceilingLight(b, x, y + CH - 0.1, z, 1.6, 0.4, y, false);
  // benches & planters in plazas, vending clusters
  for (const [x, z] of [[-100, -30], [-100, 30], [-110, 6], [-110, -6], [0, -90], [-30, -90], [20, -90], [0, 90], [-30, 90], [20, 90], [80, 4], [120, 4], [140, -8], [140, 8]] as [number, number][]) {
    bench(b, x, y, z, 2.2, (x + z) % 2 ? 0 : Math.PI);
  }
  for (const [x, z] of [[-97, -12], [-97, 12], [-76, 66], [-76, -66], [18, -50], [18, 50], [62, -4], [104, -4]] as [number, number][]) planter(b, x, y, z, 1.6, 0.9);
  for (let i = 0; i < 5; i++) vending(b, -124 + i * 1.1, y, -60 + 0.0, Math.PI / 2, ["#d02a2a", "#2a64d0", "#1f9d55", "#e0a020", "#6a4ad0"][i], i * 4);
  lockers(b, -123, y, -100, 8, Math.PI / 2);
  lockers(b, -123, y, 100, 8, Math.PI / 2);
  trashBin(b, -100, y, 0, 0);
  trashBin(b, 40, y, 4, 0);
  // directional signage
  const dirs: [number, number, number, [string, string, ("" | "l" | "r" | "u" | "d"), string?][]][] = [
    [-84, -100, 0, [["Marunouchi · JR 1F", "丸の内 JR線 1F", "u"], ["Tokyo Metro Marunouchi Line", "丸ノ内線", "l", "#e5171f"]]],
    [-56, -3, 0, [["Sōbu / Yokosuka Line (B5)", "総武線・横須賀線", "d", "#1769c4"], ["Gransta", "グランスタ", "r", "#c07a12"]]],
    [60, -1, Math.PI / 2, [["Character Street", "東京キャラクターストリート", "u", "#e67e22"], ["Ramen Street", "東京ラーメンストリート", "r", "#8c1d1d"]]],
    [104, 118, 0, [["Keiyō Line (B4) · Disney Resort", "京葉線 ディズニーリゾート", "d", "#d3262e"]]],
    [10, 0, Math.PI / 2, [["Silver Bell", "銀の鈴", "r", "#555"], ["Shinkansen · JR Lines 1F", "新幹線・JR線 1F", "u"]]],
  ];
  for (const [x, z, ry, items] of dirs) dirBoard(b, x, y + CH - 0.1, z, ry, items, 0.7);
  b.poi({ id: "keiyo-pass", name: "Keiyō Line passage (moving walkways)", jp: "京葉線連絡通路", floor: "B1", x: 104, y, z: 122, cat: "Transit", desc: "≈ 600 m real-world walk to the Keiyō Line; moving walkways shorten it." });
  // moving walkways in the Keiyo passage
  walkway(b, { x: 103.2, z: 132, dir: [0, 1], len: 62, y, w: 1.1, speed: 0.8 });
  walkway(b, { x: 107.8, z: 194, dir: [0, -1], len: 62, y, w: 1.1, speed: 0.8 });
  // NPC lanes
  b.lane("B1", y, -120, 0, 146, 0, 12, 1.5);
  b.lane("B1", y, -84, -116, -84, 116, 8, 1.1);
  b.lane("B1", y, 62, -116, 62, -20, 6, 1.4);
  b.lane("B1", y, 105, -116, 105, -20, 6, 1.4);
  b.lane("B1", y, 62, 20, 62, 116, 6, 1);
  b.lane("B1", y, 105, 20, 105, 116, 6, 1);
  b.lane("B1", y, -55, -90, 28, -90, 10, 0.8);
  b.lane("B1", y, -55, 90, 28, 90, 10, 0.8);
  b.lane("B1", y, 36, -116, 36, 116, 6, 0.9);
  b.lane("B1", y, 104, 126, 104, 210, 10, 0.9);
}

function silverBell(b: Builder, x: number, z: number) {
  const y = Y1;
  b.cyl("granite", x, y, z, 2.2, 2.2, 0.35, 28);
  b.cyl("marble", x, y + 0.35, z, 1.9, 1.9, 0.2, 28);
  // stylised bell on a plinth
  b.cyl("stone", x, y + 0.55, z, 0.9, 0.7, 1.0, 20);
  b.lathe("chrome", x, y + 1.55, z, [[0.0, 1.5], [0.12, 1.5], [0.26, 1.3], [0.5, 0.9], [0.68, 0.4], [0.82, 0.0], [0.7, 0.0], [0.58, 0.12], [0.0, 0.2]], 20);
  b.sph("chrome", x, y + 1.62, z, 0.12, 8);
  b.cyl("steelDark", x, y + 1.7, z, 0.02, 0.02, 0.05, 4);
  b.colC(x, z, 2.2, y, y + 3);
  const cell = dirSign("Gin no Suzu · Silver Bell Meeting Spot", "銀の鈴", "#2a3345");
  signPanel(b, cell, x, y + 3.3, z + 2.6, 2.8, 0.7, 0, 0.1, true);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * 6.283 + 0.3;
    bench(b, x + Math.cos(a) * 3.9, y, z + Math.sin(a) * 3.9, 1.8, -a + Math.PI / 2);
  }
  const cols = ["#2f4b7c", "#b23a48", "#3b7a57", "#e0a458", "#6d597a", "#c9ada7"];
  for (let k = 0; k < 10; k++) {
    const a = k * 0.62;
    person(b, x + Math.cos(a) * 3.1, y, z + Math.sin(a) * 3.1, -a + Math.PI / 2, cols[k % 6]);
  }
  b.poi({ id: "silver-bell", name: "Silver Bell (Gin no Suzu)", jp: "銀の鈴", floor: "B1", x: x, y, z: z + 4, cat: "Landmark", desc: "Tokyo Station's most famous meeting point inside the Gransta gates." });
  b.pool(x, y, z, 6, 6);
}

/* ===================================================================== */
/*  Underground stations                                                */
/* ===================================================================== */
interface UStation {
  layer: string;
  y: number;
  ch: number;
  box: Rect;
  islands: number[];
  pz0: number;
  pz1: number;
  trains: [string, string][];
  names: { a: string; b: string; line: string; dest: string; color: string }[];
  id: string;
  concMat?: string;
}
function ustation(b: Builder, s: UStation) {
  b.layer = s.layer;
  const [x0, z0, x1, z1] = s.box;
  const y = s.y;
  // concourse (z0..pz0) tile floor; platform region has deck + tracks
  const hole: Rect[] = [];
  slab(b, { rects: [[x0, z0, x1, s.pz0]], holes: hole, y, th: 0.8, top: s.concMat ?? "floorTile", bottom: "concrete" });
  // outer walls
  wallSeg(b, x0, z0, x1, z0, y, s.ch, false);
  wallSeg(b, x0, z1, x1, z1, y - 1, s.ch + 1, false);
  wallSeg(b, x0, z0, x0, z1, y, s.ch, false);
  wallSeg(b, x1, z0, x1, z1, y, s.ch, false);
  // platform and tracks
  s.islands.forEach((c, i) => {
    slab(b, { rects: [[c - 5, s.pz0, c + 5, s.pz1]], y, th: 1.6, top: "platformTile", bottom: "concrete" });
    for (const [a, bb] of [[c - 5, c - 4.4], [c + 4.4, c + 5]]) b.hplane("tactile", a, s.pz0, bb, s.pz1, y + 0.012);
    for (const sx of [-1, 1]) {
      b.bx("concrete", sx < 0 ? c - 5.08 : c + 5, y - 1.2, s.pz0, sx < 0 ? c - 5 : c + 5.08, y + 0.02, s.pz1);
      b.col(sx < 0 ? c - 5.2 : c + 4.9, y - 1, s.pz0, sx < 0 ? c - 4.9 : c + 5.2, y + 4, s.pz1);
    }
    b.col(c - 5.2, y - 1, s.pz1 - 0.1, c + 5.2, y + 4, s.pz1 + 0.2);
    // platform ceiling lights, columns, benches
    for (let z = s.pz0 + 8; z < s.pz1; z += 16) {
      ceilingLight(b, c, y + s.ch - 0.1, z, 0.5, 4, y, false);
      b.cyl("paintWhite", c - 3, y, z + 8, 0.28, 0.28, s.ch - 0.1, 14, true);
      b.cyl("paintWhite", c + 3, y, z + 8, 0.28, 0.28, s.ch - 0.1, 14, true);
      if (z % 32 === s.pz0 % 32 || true) {
        bench(b, c - 0.4, y, z, 2.2, -Math.PI / 2);
        bench(b, c + 0.4, y, z, 2.2, Math.PI / 2);
      }
    }
    const nm = s.names[i];
    const pc = platformSign(nm.a, nm.line, nm.dest, nm.color);
    const pc2 = platformSign(nm.b, nm.line, nm.dest, nm.color);
    for (let z = s.pz0 + 20; z < s.pz1 - 10; z += 40) {
      hangingSign(b, pc, c - 2.2, y + s.ch - 0.1, z, 2.8, 1.4, 0, s.ch - 2.6);
      hangingSign(b, pc2, c + 2.2, y + s.ch - 0.1, z, 2.8, 1.4, 0, s.ch - 2.6);
    }
    b.lane(s.layer, y, c, s.pz0 + 4, c, s.pz1 - 4, 5, 0.9);
    b.poi({ id: `${s.id}-plat-${i}`, name: `Platforms ${nm.a} · ${nm.b}`, jp: `${nm.a}・${nm.b}番線`, floor: s.layer, x: c, y, z: (s.pz0 + s.pz1) / 2, cat: "Platform", desc: `${nm.line}: ${nm.dest}` });
    // tracks both sides
    [[c - 7, nm.a, s.trains[i][0]], [c + 7, nm.b, s.trains[i][1]]].forEach(([tx, pn, tr]) => {
      const x = tx as number;
      slab(b, { rects: [[x - 2, s.pz0, x + 2, s.pz1]], y: y - 1.0, th: 0.5, top: "trackbed", bottom: "concrete", walk: false });
      for (const sx of [-1, 1]) b.bx("steel", x + sx * 0.5335 - 0.04, y - 1.0, s.pz0, x + sx * 0.5335 + 0.04, y - 0.83, s.pz1);
      b.world.trains.push({ track: -1, x, platform: parseInt(pn as string, 10), spec: tr as string, layer: s.layer, y: y - 0.83, z: (s.pz0 + s.pz1) / 2 });
      void x;
    });
  });
  // pit walls between island and wall
  for (const x of [x0 + 0.2, x1 - 0.2]) b.bx("wallTile", x - 0.2, y - 1.6, s.pz0, x + 0.2, y, s.pz1);
  // ceiling slab with beams
  b.hplane("ceilingGrid", x0, z0, x1, z1, y + s.ch, false);
  for (let z = z0 + 4; z < z1; z += 12) b.bx("concrete", x0, y + s.ch - 0.6, z - 0.3, x1, y + s.ch, z + 0.3);
  for (let x = x0 + 4; x < x1; x += 12) ceilingLight(b, x, y + s.ch - 0.05, z0 + 8, 1.4, 0.45, y, false);
}

const keyed = (st: string[]): [string, string][] => st.map((t) => [t, t]);
void keyed;

function buildMetro(b: Builder) {
  const c = -112;
  ustation(b, {
    layer: "B2",
    y: -10,
    ch: 4.4,
    box: [-127, -85, -97, 85],
    islands: [c],
    pz0: -80,
    pz1: 80,
    trains: [["metro", "metro"]],
    names: [{ a: "1", b: "2", line: "Tokyo Metro Marunouchi Line", dest: "Ikebukuro · Ogikubo · Honancho", color: "#f62e36" }],
    id: "metro",
    concMat: "platformTile",
  });
  // station name board + ring
  b.layer = "B2";
  const nm = dirSign("Tōkyō  M17", "東京", "#f62e36");
  for (const z of [-50, 0, 50]) signPanel(b, nm, c - 8.2, -10 + 3.0, z, 2.4, 0.6, Math.PI / 2, 0.08, true);
  void nm;
  // upper holes in B1 are in B1 slab; B2 ceiling is B1 slab bottom (built there)
}

function buildSobu(b: Builder) {
  const y = -23;
  b.layer = "B5";
  // concourse
  const box: Rect = [-70, -20, -22, 215];
  ustation(b, {
    layer: "B5",
    y,
    ch: 5.6,
    box,
    islands: [-56, -36],
    pz0: 50,
    pz1: 210,
    trains: [["yokosuka", "yokosuka"], ["sobu", "sobu"]],
    names: [
      { a: "1", b: "2", line: "Yokosuka Line", dest: "Yokohama · Kamakura · Zushi", color: "#1769c4" },
      { a: "3", b: "4", line: "Sōbu Rapid · Narita Express", dest: "Chiba · Narita Airport", color: "#1769c4" },
    ],
    id: "sobu",
  });
  b.layer = "B5";
  // fare line between concourse and platforms
  fareLineZ(b, 46, -70, -22, [-56, -36], 8, y);
  // B3 landing floor between the two flights
  b.layer = "B4";
  slab(b, { rects: [[-62.2, 6, -54, 10]], y: -14, th: 0.6, top: "floorTile", bottom: "concrete" });
  wallLine(b, { x0: -62.2, z0: 6, x1: -62.2, z1: 10, y0: -14, y1: -9, t: 0.2, mat: "concrete" });
  wallLine(b, { x0: -54, z0: 6, x1: -54, z1: 10, y0: -14, y1: -9, t: 0.2, mat: "concrete" });
  // flights seen from B1 are lined by shafts of tile
  b.layer = "B5";
  for (let z = -10; z < 30; z += 8) ceilingLight(b, -48, y + 5.5, z, 1.4, 0.5, y, true);
  b.poi({ id: "sobu-conc", name: "Sōbu / Yokosuka Line (B5) – ticket gates", jp: "総武線・横須賀線 改札", floor: "B5", x: -46, y, z: 40, cat: "Ticket Gates", desc: "Five floors below the street – 28 m deep. Narita Express departs from here." });
  for (const x of [-60, -40]) b.sph("lampCool", x, y + 5, 40, 0.0, 4);
  // gate signage
  const cell = dirSign("Narita Express · Airport", "成田エクスプレス", "#d22a2a", "d");
  signPanel(b, cell, -46, y + 3.6, 44, 3, 0.75, 0, 0.08, true);
  b.lane("B5", y, -46, -10, -46, 40, 10, 0.9);
}

function buildKeiyo(b: Builder) {
  const y = -17;
  ustation(b, {
    layer: "B4",
    y,
    ch: 5.4,
    box: [76, 222, 132, 420],
    islands: [92, 116],
    pz0: 252,
    pz1: 412,
    trains: [["keiyo", "keiyo"], ["keiyo", "keiyo"]],
    names: [
      { a: "1", b: "2", line: "Keiyō Line", dest: "Maihama · Kaihin-Makuhari · Soga", color: "#d3262e" },
      { a: "3", b: "4", line: "Keiyō / Musashino Line", dest: "Maihama (Tokyo Disney Resort)", color: "#d3262e" },
    ],
    id: "keiyo",
  });
  b.layer = "B4";
  fareLineZ(b, 248, 76, 132, [92, 116], 8, y);
  const cell = dirSign("Tokyo Disney Resort · Maihama", "東京ディズニーリゾート 舞浜", "#d3262e", "d");
  signPanel(b, cell, 104, y + 3.9, 240, 3.2, 0.8, 0, 0.08, true);
  b.lane("B4", y, 104, 226, 104, 244, 12, 1.2);
  b.poi({ id: "keiyo-conc", name: "Keiyō Line ticket gates (B4)", jp: "京葉線 改札", floor: "B4", x: 104, y, z: 240, cat: "Ticket Gates", desc: "Gateway to Tokyo Disney Resort via Maihama." });
  void TRAINS;
  void THREE;
  void ({} as Rect4);
}
