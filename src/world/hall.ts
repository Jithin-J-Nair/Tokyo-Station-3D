import { Builder } from "../engine/builder";
import { bigAtlas, fitText, FONT_JP } from "../engine/textures";
import { ISL, CORE_Z, LIFT_Z, HALL, ISL_INFO, coreRect, liftRect, PLAT_Z0, PLAT_Z1, CONNS, B1_LIFTS, connRect, liftHole } from "./config";
import { gateBank, ceilingLight, column, signPanel, bench, trashBin, vending, lockers, planter, shopSign } from "./fixtures";
import { wallLine, glassFence, ceilingBeams, slab, type Rect } from "./structure";
import { stairs, escalator, lift, dirBoard } from "./transport";
import { shopRow, ROWS } from "./directory";

export const noCol: Rect[] = [];

function boardCell(title: string, jp: string, rows: [string, string, string][]) {
  return bigAtlas.alloc((x, w, h) => {
    x.fillStyle = "#05070a";
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#17409a";
    x.fillRect(0, 0, w, 74);
    x.fillStyle = "#fff";
    x.textBaseline = "middle";
    x.textAlign = "left";
    fitText(x, `${jp}  ${title}`, w - 40, 44, "800");
    x.fillText(`${jp}  ${title}`, 24, 38);
    x.font = `700 28px ${FONT_JP}`;
    x.fillStyle = "#8aa0c8";
    x.fillText("Time 時刻     Destination 行先          Platform 番線", 24, 104);
    rows.forEach((r, i) => {
      const y = 150 + i * 56;
      x.fillStyle = i % 2 ? "#ffb347" : "#ffd27a";
      x.font = `800 36px ${FONT_JP}`;
      x.fillText(r[0], 24, y);
      x.fillText(r[1], 190, y);
      x.fillStyle = "#7fffa1";
      x.fillText(r[2], w - 120, y);
    });
  });
}

export function fareLineX(b: Builder, x: number, z0: number, z1: number, banks: number[], n = 8, y = 0) {
  // N–S line at fixed X ; passage along X
  const half = (n * 0.62 + 0.6) / 2 + 0.1;
  const cuts = [...banks].sort((a, c) => a - c);
  let cur = z0;
  for (const bz of cuts) {
    if (bz - half > cur) glassFence(b, x, cur, x, bz - half, y);
    cur = bz + half;
    gateBank(b, x, y, bz, n, Math.PI / 2);
  }
  if (z1 > cur) glassFence(b, x, cur, x, z1, y);
}
export function fareLineZ(b: Builder, z: number, x0: number, x1: number, banks: number[], n = 8, y = 0) {
  const half = (n * 0.62 + 0.6) / 2 + 0.1;
  const cuts = [...banks].sort((a, c) => a - c);
  let cur = x0;
  for (const bx of cuts) {
    if (bx - half > cur) glassFence(b, cur, z, bx - half, z, y);
    cur = bx + half;
    gateBank(b, bx, y, z, n, 0);
  }
  if (x1 > cur) glassFence(b, cur, z, x1, z, y);
}

export function buildHall(b: Builder) {
  b.layer = "1F";
  const H = HALL;
  /* ---------- floor slab ---------- */
  const holes1: Rect[] = [...CONNS.filter((c) => c.yHigh === 0 && c.cx > -66).map((c) => connRect(c) as Rect), ...B1_LIFTS.filter((l) => l.stops.includes(0)).map((l) => liftHole(l.x, l.z) as Rect)];
  slab(b, { rects: [[H.x0, H.z0, H.x1, H.z1]], holes: holes1, y: 0, th: 0.8, top: "floorTile", bottom: "ceilingDark" });

  /* ---------- shop rows (build first so columns can avoid them) ---------- */
  const R = (floor: string, ch: number, y: number, o: Parameters<typeof shopRow>[1]) => shopRow(b, { ...o, floor, ch, y, noCol });
  const ch = 4.3;
  R("1F", ch, 0, { floor: "1F", ch, y: 0, x: -58, z: -84, dir: [1, 0], out: [0, 1], rows: ROWS.gransta1N_a, zone: "Gransta Tokyo 1F" });
  R("1F", ch, 0, { floor: "1F", ch, y: 0, x: -58, z: -60, dir: [1, 0], out: [0, -1], rows: ROWS.gransta1N_b, zone: "Gransta Tokyo 1F" });
  R("1F", ch, 0, { floor: "1F", ch, y: 0, x: -58, z: 84, dir: [1, 0], out: [0, -1], rows: ROWS.gransta1S_a, zone: "Gransta Tokyo 1F" });
  R("1F", ch, 0, { floor: "1F", ch, y: 0, x: -58, z: 60, dir: [1, 0], out: [0, 1], rows: ROWS.gransta1S_b, zone: "Gransta Tokyo 1F" });
  R("1F", ch, 0, { floor: "1F", ch, y: 0, x: 36, z: -60, dir: [1, 0], out: [0, -1], rows: ROWS.shinkN, zone: "Shinkansen concourse" });
  R("1F", ch, 0, { floor: "1F", ch, y: 0, x: 36, z: 60, dir: [1, 0], out: [0, 1], rows: ROWS.shinkS, zone: "Shinkansen concourse" });
  R("1F", ch, 0, { floor: "1F", ch, y: 0, x: 36, z: -84, dir: [1, 0], out: [0, 1], rows: ROWS.yaesuN, zone: "Yaesu concourse" });
  R("1F", ch, 0, { floor: "1F", ch, y: 0, x: 36, z: 84, dir: [1, 0], out: [0, -1], rows: ROWS.yaesuS, zone: "Yaesu concourse" });
  // Marunouchi-side services (inside the brick building, outside the gates)
  R("1F", 5.4, 0, { floor: "1F", ch: 5.4, y: 0, x: -86, z: -70, dir: [0, 1], out: [1, 0], rows: ROWS.marunouchiW, zone: "Marunouchi Concourse", d: 5.0 });
  R("1F", 5.4, 0, { floor: "1F", ch: 5.4, y: 0, x: -86, z: 30, dir: [0, 1], out: [1, 0], rows: ROWS.marunouchiS, zone: "Marunouchi Concourse", d: 5.0 });

  /* ---------- structure: columns, beams, lights ---------- */
  const inNoCol = (x: number, z: number) => noCol.some((r) => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
  const nearCore = (z: number) => CORE_Z.some((zc) => Math.abs(z - zc) < 10);
  for (let i = 0; i < 10; i++) {
    const c = ISL[i];
    for (let k = 0; k <= 16; k++) {
      const z = -128 + 16 * k;
      if (nearCore(z)) continue;
      for (const s of [-1, 1]) {
        const x = c + s * 3.6;
        if (inNoCol(x, z)) continue;
        // skip lift shafts
        if (s > 0 && LIFT_Z.some((lz) => Math.abs(z - lz) < 3.5)) continue;
        column(b, x, z, 0, 6.4, 0.46, "concrete", true);
      }
    }
  }
  // long ceiling beams (under the platform deck)
  for (let k = 0; k <= 16; k++) b.bx("concrete", H.x0, 5.8, -128 + 16 * k - 0.3, H.x1, 6.4, -128 + 16 * k + 0.3);
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) b.bx("concrete", ISL[i] + s * 3.6 - 0.35, 5.8, H.z0, ISL[i] + s * 3.6 + 0.35, 6.4, H.z1);
  // lights
  for (let i = 0; i < 10; i++) for (let k = 0; k < 17; k++) {
    const x = ISL[i] + 9,
      z = -128 + 16 * k + 8;
    if (z > H.z1) continue;
    ceilingLight(b, x - 3, 5.8, z, 2.0, 0.45, 0);
    ceilingLight(b, x + 1, 5.8, z, 2.0, 0.45, 0);
  }
  // end & east walls
  const endOpen = [{ a: 36, b: 42, h: 3.4 }, { a: 166, b: 172, h: 3.4 }];
  for (const zz of [H.z0, H.z1]) wallLine(b, { x0: H.x0, z0: zz, x1: H.x1, z1: zz, y0: 0, y1: 7.0, t: 0.5, mat: "concrete", openings: endOpen });
  wallLine(b, { x0: H.x1, z0: H.z0, x1: H.x1, z1: H.z1, y0: 0, y1: 6.4, t: 0.4, mat: "steelDark", openings: [{ a: 32, b: 38, h: 3.4 }, { a: 100, b: 110, h: 3.4 }, { a: 135, b: 145, h: 3.4 }, { a: 170, b: 180, h: 3.4 }, { a: 242, b: 248, h: 3.4 }] });
  // glass curtain above doors (Yaesu façade) & mullions
  for (let z = H.z0; z < H.z1; z += 3.5) {
    b.quad("glass", [H.x1, 0.9, z], [H.x1, 0.9, z + 3.5], [H.x1, 17, z + 3.5], [H.x1, 17, z], [0, 0, 1, 1]);
    b.rbox("steel", H.x1, 8.5, z, 0.12, 17, 0.1, 0.01);
  }
  b.bx("steel", H.x1 - 0.1, 6.35, H.z0, H.x1 + 0.1, 6.6, H.z1);
  b.bx("steel", H.x1 - 0.1, 16.8, H.z0, H.x1 + 0.1, 17.1, H.z1);
  b.col(H.x1 - 0.1, 6.4, H.z0, H.x1 + 0.1, 17, H.z1);

  /* ---------- fare lines & gates ---------- */
  fareLineX(b, -66, H.z0, H.z1, [-106.4, 0, 106.4]);
  fareLineX(b, 31, H.z0, H.z1, [-105, -45, 45, 105]);
  fareLineZ(b, -70, 31, 121, [55, 95]);
  fareLineZ(b, 70, 31, 121, [55, 95]);
  fareLineX(b, 121, -70, 70, [-35, 0, 35], 9);
  // staffed booths & overhead signs
  const gateSigns: [number, number, number, string, string, string][] = [
    [-66, -106.4, Math.PI / 2, "Marunouchi North Gate", "丸の内北改札", "#17409a"],
    [-66, 0, Math.PI / 2, "Marunouchi Central Gate", "丸の内中央改札", "#17409a"],
    [-66, 106.4, Math.PI / 2, "Marunouchi South Gate", "丸の内南改札", "#17409a"],
    [31, -105, Math.PI / 2, "Yaesu North Gate", "八重洲北改札", "#17409a"],
    [31, 105, Math.PI / 2, "Yaesu South Gate", "八重洲南改札", "#17409a"],
    [31, -45, Math.PI / 2, "Shinkansen Transfer (North)", "新幹線乗換口", "#0b7a44"],
    [31, 45, Math.PI / 2, "Shinkansen Transfer (South)", "新幹線乗換口", "#0b7a44"],
    [55, -70, 0, "Tōhoku · Jōetsu Shinkansen North Gate", "東北・上越新幹線 北乗換口", "#0b7a44"],
    [95, -70, 0, "Tōkaidō Shinkansen North Gate", "東海道新幹線 北乗換口", "#0a3d91"],
    [55, 70, 0, "Tōhoku · Jōetsu Shinkansen South Gate", "東北・上越新幹線 南乗換口", "#0b7a44"],
    [95, 70, 0, "Tōkaidō Shinkansen South Gate", "東海道新幹線 南乗換口", "#0a3d91"],
    [121, 0, Math.PI / 2, "Yaesu Central Gate", "八重洲中央改札", "#17409a"],
    [121, -35, Math.PI / 2, "Yaesu North Shinkansen Gate", "八重洲北改札", "#17409a"],
    [121, 35, Math.PI / 2, "Yaesu South Shinkansen Gate", "八重洲南改札", "#17409a"],
  ];
  for (const [x, z, ry, en, jp, col] of gateSigns) {
    dirBoard(b, x, 6.4, z, ry, [[en, jp, "", col]], 1.1);
    b.poi({ id: `gate-${en}`, name: en, jp, floor: "1F", x: x + (ry ? -1.5 : 0), y: 0, z: z + (ry ? 0 : -1.5 * Math.sign(z)), cat: "Ticket Gates", desc: "Fare gates — tap IC card (Suica / PASMO) or insert paper tickets. Wide lane at the end for strollers & wheelchairs." });
  }
  // departure boards hanging by the main gates
  const rowsA: [string, string, string][] = [
    ["07:42", "Tōkyō→Shinjuku", "1"],
    ["07:45", "Tōkyō→Ueno", "4"],
    ["07:46", "Tōkyō→Shinagawa", "5"],
    ["07:48", "Tōkyō→Yokohama", "9"],
    ["07:50", "Tōkyō→Ōmiya", "3"],
    ["07:52", "Tōkyō→Takao", "2"],
  ];
  const rowsB: [string, string, string][] = [
    ["07:48", "Nozomi→Shin-Osaka", "16"],
    ["07:50", "Hayabusa→Sendai", "22"],
    ["07:53", "Komachi→Akita", "23"],
    ["07:56", "Hikari→Nagoya", "14"],
    ["08:00", "Toki→Niigata", "20"],
    ["08:03", "Kagayaki→Kanazawa", "21"],
  ];
  const bc = boardCell("Departures · JR East", "発車案内", rowsA);
  const bc2 = boardCell("Shinkansen Departures", "新幹線 発車案内", rowsB);
  for (const z of [-45, 45]) signPanel(b, bc2, 60, 4.9, z, 5.2, 2.6, Math.PI / 2, 0.15, true);
  for (const z of [-106.4, 0, 106.4]) signPanel(b, bc, -50, 4.9, z, 5.2, 2.6, Math.PI / 2, 0.15, true);
  for (const x of [-20, 10]) signPanel(b, bc, x, 4.9, 0, 5.2, 2.6, 0, 0.15, true);
  // staffed booth beside each Marunouchi bank
  for (const z of [-106.4, 0, 106.4]) {
    b.rbox("steel", -66.0, 1.0, z + 4.6, 0.9, 2.0, 1.6, 0.04, 0, true);
    b.quad("glass", [-65.54, 1.0, z + 3.9], [-65.54, 1.0, z + 5.3], [-65.54, 1.8, z + 5.3], [-65.54, 1.8, z + 3.9], [0, 0, 1, 1]);
  }

  /* ---------- island cores: escalators, stairs, lifts ---------- */
  for (let i = 0; i < 10; i++) {
    const c = ISL[i],
      info = ISL_INFO[i];
    for (const zc of CORE_Z) {
      b.layer = "1F";
      escalator(b, { x: c - 4.1, z: zc - 8, dir: [0, 1], len: 16, yLow: 0, rise: 8, up: true });
      escalator(b, { x: c - 2.4, z: zc - 8, dir: [0, 1], len: 16, yLow: 0, rise: 8, up: false });
      stairs(b, { x: c + 2.2, z: zc - 8, dir: [0, 1], len: 16, w: 3.6, yLow: 0, rise: 8, mat: "granite", center: true });
      // plug between escalators and stairs
      b.solid("panel", c - 1.6, 0, zc - 7.2, c + 0.45, 6.4, zc + 8);
      b.solid("panel", c + 4.2, 0, zc - 7.2, c + 5.0, 6.4, zc + 8);
      b.solid("panel", c - 5.0, 0, zc - 7.2, c - 4.95, 6.4, zc + 8);
      // hanging platform sign
      const lbl = dirBoard;
      lbl(b, c - 1.0, 6.4, zc - 9.5, 0, [[`Platforms ${info.a} · ${info.b}`, `${info.a}・${info.b}番線`, "u", info.color], [info.dest, info.line.split(" ")[0], "", "#273043"]], 0.9);
      b.hplane("tactile", c - 5, zc - 10.3, c + 5, zc - 9.7, 0.012);
      b.poi({ id: `core-${i}-${zc}`, name: `Platforms ${info.a}/${info.b} stairs & escalators`, jp: `${info.a}・${info.b}番線 階段`, floor: "1F", x: c - 1.0, y: 0, z: zc - 11, cat: "Platform access", desc: `${info.line} — ${info.dest}` });
      // 2F: fences around hole
      b.layer = "2F";
      glassFence(b, c - 5, zc - 8, c + 5, zc - 8, 8, 1.1);
      glassFence(b, c - 5, zc - 8, c - 5, zc + 8, 8, 1.1);
      glassFence(b, c + 5, zc - 8, c + 5, zc + 8, 8, 1.1);
      glassFence(b, c - 1.65, zc + 8, c + 0.45, zc + 8, 8, 1.1);
      b.hplane("tactile", c - 5, zc + 8.2, c + 5, zc + 8.8, 8.012);
    }
    // lifts
    for (let k = 0; k < LIFT_Z.length; k++) {
      b.layer = "1F";
      const zl = LIFT_Z[k];
      lift(b, {
        id: `L-isl${i}-${k}`,
        name: `Platform ${info.a}/${info.b} lift`,
        x: c + 3.4,
        z: zl,
        ry: -Math.PI / 2,
        stops: [{ y: 0, layer: "1F" }, { y: 8, layer: "2F" }],
      });
      b.poi({ id: `lift-${i}-${k}`, name: `Elevator · Platforms ${info.a}/${info.b}`, jp: `エレベーター ${info.a}・${info.b}番線`, floor: "1F", x: c + 1.2, y: 0, z: zl, cat: "Elevator", desc: "Step-free access between concourse (1F) and platform (2F). Press E to call, then choose a floor." });
    }
  }

  /* ---------- 1F furniture: benches, vending machines, lockers, bins, planters ---------- */
  for (const x of [-60, -40, 0, 20]) for (const z of [-72, 72]) {
    bench(b, x, 0, z - 6, 2.2, 0);
    bench(b, x, 0, z + 6, 2.2, Math.PI);
  }
  for (let i = 0; i < 6; i++) vending(b, -62 + i * 1.1, 0, -139.2, 0, ["#d02a2a", "#2a64d0", "#1f9d55", "#e0a020", "#6a4ad0", "#d02a8a"][i], i * 3);
  for (let i = 0; i < 6; i++) vending(b, -62 + i * 1.1, 0, 139.2, Math.PI, ["#d02a2a", "#2a64d0", "#1f9d55", "#e0a020", "#6a4ad0", "#d02a8a"][i], i * 3 + 1);
  for (const [x, z] of [[-30, 0], [20, 0], [50, 0], [100, 0]]) trashBin(b, x, 0, z + 2.5, 0);
  planter(b, -64.5, 0, -139, 1.4, 0.9);
  lockers(b, 34, 0, -139, 8, 0);
  lockers(b, 34, 0, 139, 8, Math.PI);
  for (const x of [20, 60, 100]) b.hplane("platformTile", x - 0.5, -0.5, x + 0.5, 0.5, 0.013);
  void shopSign;
  void ceilingBeams;
  void PLAT_Z0;
  void PLAT_Z1;
  void coreRect;
  void liftRect;

  /* ---------- NPC lanes ---------- */
  b.lane("1F", 0, -90, 0, 120, 0, 10, 1.4);
  b.lane("1F", 0, -50, -72, 25, -72, 10, 1);
  b.lane("1F", 0, -50, 72, 25, 72, 10, 1);
  b.lane("1F", 0, 40, -72, 115, -72, 8, 0.8);
  b.lane("1F", 0, 40, 72, 115, 72, 8, 0.8);
  b.lane("1F", 0, -86, -120, -86, 120, 6, 1);
  b.lane("1F", 0, -62, -130, -62, 130, 5, 1);
  b.lane("1F", 0, 28, -130, 28, 130, 5, 0.8);
  b.lane("1F", 0, 118, -62, 118, 62, 4, 0.8);
}
