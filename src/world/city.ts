import * as THREE from "three";
import { Builder, subtractRects } from "../engine/builder";
import { rng, bigAtlas, fitText, FONT_JP } from "../engine/textures";
import { STREET_STAIRS, streetStairHole, METRO_LIFT } from "./config";
import { tree, streetLamp, bench, planter, person, signPanel, dirSign } from "./fixtures";
import type { Rect } from "./structure";

function car(b: Builder, x: number, z: number, ry: number, color: string, taxi = false) {
  b.push(x, 0, z, ry);
  b.rbox(color, 0, 0.62, 0, 1.8, 0.62, 4.3, 0.14);
  b.rbox(color, 0, 0.98, -0.1, 1.7, 0.4, 2.2, 0.12);
  b.rbox("glassDark", 0, 1.22, -0.1, 1.62, 0.42, 2.1, 0.12);
  b.rbox(color, 0, 1.46, -0.15, 1.5, 0.05, 1.8, 0.04);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.cylX("rubber", sx * 0.88, 0.32, sz * 1.4, 0.32, 0.22, 12);
    b.cylX("steel", sx * 0.9, 0.32, sz * 1.4, 0.2, 0.2, 8);
  }
  for (const sx of [-1, 1]) {
    b.box("*#fff6d8", sx * 0.62, 0.7, 2.16, 0.4, 0.12, 0.05);
    b.box("*#d11", sx * 0.62, 0.72, -2.16, 0.4, 0.1, 0.05);
  }
  b.box("#eee", 0, 0.4, 2.17, 0.5, 0.12, 0.02);
  if (taxi) b.rbox("lampWarm", 0, 1.54, -0.1, 0.5, 0.12, 0.2, 0.03);
  b.col(-0.95, 0, -2.2, 0.95, 1.5, 2.2);
  b.pop();
}
function bus(b: Builder, x: number, z: number, ry: number, color: string) {
  b.push(x, 0, z, ry);
  b.rbox(color, 0, 1.55, 0, 2.5, 2.5, 11, 0.2);
  b.rbox("glassDark", 0, 1.95, 0, 2.52, 1.0, 10.4, 0.1);
  b.rbox("#f4f4f4", 0, 2.85, 0, 2.4, 0.2, 10.6, 0.1);
  for (const sx of [-1, 1]) for (const sz of [-3.6, 3.4]) b.cylX("rubber", sx * 1.2, 0.5, sz, 0.5, 0.3, 14);
  b.box("displayLed", 0, 2.6, 5.52, 1.6, 0.25, 0.03);
  for (const sx of [-1, 1]) b.box("*#fff6d8", sx * 0.9, 0.8, 5.52, 0.4, 0.15, 0.03);
  b.col(-1.3, 0, -5.6, 1.3, 3, 5.6);
  b.pop();
}

function tower(b: Builder, x0: number, z0: number, x1: number, z1: number, h: number, mat: string, solid = true) {
  b.bx(mat, x0, 0, z0, x1, h, z1, solid);
  b.bx("concrete", x0 - 0.3, h, z0 - 0.3, x1 + 0.3, h + 0.8, z1 + 0.3);
  b.bx("steelDark", x0 + 3, h + 0.8, z0 + 3, x1 - 3, h + 3.5, z1 - 3);
  b.cyl("steelDark", (x0 + x1) / 2, h + 3.5, (z0 + z1) / 2, 0.15, 0.1, 9, 6);
  b.box("*#ff2020", (x0 + x1) / 2, h + 12.6, (z0 + z1) / 2, 0.25, 0.25, 0.25);
  // podium + entrance
  b.bx("stone", x0 - 0.6, 0, z0 - 0.6, x1 + 0.6, 1.0, z1 + 0.6);
}

function bigSign(text: string, jp: string, color: string) {
  return bigAtlas.alloc((x, w, h) => {
    x.fillStyle = color;
    x.fillRect(0, 0, w, h);
    x.fillStyle = "#fff";
    x.textAlign = "center";
    x.textBaseline = "middle";
    fitText(x, jp, w - 80, 190, "900");
    x.fillText(jp, w / 2, h * 0.4);
    fitText(x, text, w - 80, 100, "700");
    x.fillText(text, w / 2, h * 0.76);
    x.strokeStyle = "rgba(255,255,255,.6)";
    x.lineWidth = 8;
    x.strokeRect(14, 14, w - 28, h - 28);
    void FONT_JP;
  });
}

export function buildCity(b: Builder) {
  const r = rng(77);
  b.layer = "CITY";
  /* ---------- ground ---------- */
  const west: Rect = [-330, -335, -92, 335],
    east: Rect = [124, -335, 330, 335];
  const holes: Rect[] = [...STREET_STAIRS.map(streetStairHole), [METRO_LIFT.x - 1.4, METRO_LIFT.z - 1.5, METRO_LIFT.x + 1.4, METRO_LIFT.z + 1.5]];
  for (const base of [west, east]) {
    for (const [x0, z0, x1, z1] of subtractRects(base, holes)) {
      b.hplane("pavers", x0, z0, x1, z1, 0, true);
      b.floorZone(x0, z0, x1, z1, 0, "ground");
    }
  }
  // street rims (kerbed holes)
  for (const s of STREET_STAIRS) {
    const [x0, z0, x1, z1] = streetStairHole(s);
    b.bx("granite", x0, -0.5, z0, x1, 0.25, z0 + 0.12);
    b.bx("granite", x0, -0.5, z1 - 0.12, x1, 0.25, z1);
    b.col(x0, -0.5, z0 - 0.1, x1, 1.4, z0 + 0.1);
    b.col(x0, -0.5, z1 - 0.1, x1, 1.4, z1 + 0.1);
    // glass canopy over the stair head
    const hx = s.dir < 0 ? x0 : x1;
    b.push(hx + (s.dir < 0 ? 1.2 : -1.2), 0, s.z, 0);
    for (const sz of [-2.6, 2.6]) b.cyl("steelDark", 0, 0, sz, 0.08, 0.08, 3.2, 6);
    b.rbox("steelDark", 0, 3.25, 0, 2.6, 0.12, 5.6, 0.03);
    b.quad("glass", [-1.3, 3.3, -2.8], [-1.3, 3.3, 2.8], [1.3, 3.3, 2.8], [1.3, 3.3, -2.8], [0, 0, 1, 1]);
    b.pop();
    b.hplane("granite", x0, z0, x1, z0 + 0.0, 0.01);
  }
  // asphalt roads
  const road = (x0: number, z0: number, x1: number, z1: number) => b.hplane("asphalt", x0, z0, x1, z1, 0.02, true);
  road(-185, -335, -140, 335); // Marunouchi Naka-dori (N–S)
  road(200, -335, 245, 335); // Yaesu-dori (N–S)
  road(-330, -335, -185, -300);
  road(-330, 300, -185, 335);
  b.hplane("zebra", -185, -36, -140, 36, 0.03, true); // not rotated – decorative
  for (let z = -320; z < 320; z += 12) {
    b.box("paintWhite", -162.5, 0.03, z, 0.15, 0.01, 5);
    b.box("paintWhite", 222.5, 0.03, z, 0.15, 0.01, 5);
  }
  // pedestrian zebra crossings on the avenue
  for (let i = 0; i < 12; i++) {
    b.box("paintWhite", -185 + i * 3.8 + 1.6, 0.035, -60, 1.6, 0.01, 6);
    b.box("paintWhite", -185 + i * 3.8 + 1.6, 0.035, 60, 1.6, 0.01, 6);
  }
  // granite plaza bands (Marunouchi Plaza)
  b.hplane("granite", -135, -2, -92, 2, 0.015);
  for (const z of [-30, 30]) b.hplane("granite", -135, z - 0.3, -92, z + 0.3, 0.015);
  b.hplane("marble", -125, -60, -100, 60, 0.012);

  /* ---------- Gyoko-dori ginkgo avenue ---------- */
  for (let x = -135; x > -420; x -= 13) for (const z of [-26, -17, 17, 26]) tree(b, x, 0, z, 1.0 + r() * 0.25);
  for (const z of [-165, 165]) for (let x = -300; x < -100; x += 14) tree(b, x, 0, z + Math.sign(z) * 8, 0.9 + r() * 0.3);
  for (let x = -128; x > -330; x -= 20) for (const z of [-40, 40]) streetLamp(b, x, 0, z, z > 0 ? Math.PI : 0);
  for (let z = -150; z <= 150; z += 25) {
    if (Math.abs(z) < 30) continue;
    tree(b, -96, 0, z, 0.9);
    streetLamp(b, -104, 0, z + 12, 0);
  }
  // plaza furnishings
  for (const z of [-70, -50, 50, 70]) bench(b, -118, 0, z, 2.4, Math.PI / 2);
  for (const z of [-100, 100]) planter(b, -120, 0, z, 3, 1.2);
  // flag poles
  for (const z of [-20, 20]) {
    b.cyl("chrome", -112, 0, z, 0.08, 0.05, 10, 8);
    b.quad("#f4f4f4", [-112, 9.8, z], [-112, 9.8, z + 2.6], [-112, 8.2, z + 2.6], [-112, 8.2, z], [0, 0, 1, 1]);
    b.sph("#d6182b", -112, 9.0, z + 1.3, 0.5, 10, 1, 0.1, 1);
  }
  // Marunouchi Line elevator-only exit pavilion
  b.push(METRO_LIFT.x, 0, METRO_LIFT.z, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl("steelDark", sx * 1.7, 0, sz * 1.8, 0.07, 0.07, 3.6, 6);
  b.rbox("steelDark", 0, 3.65, 0, 3.8, 0.14, 4.0, 0.03);
  for (const sx of [-1, 1]) {
    b.quad("glass", [sx * 1.7, 0, -1.8], [sx * 1.7, 0, 1.8], [sx * 1.7, 3.6, 1.8], [sx * 1.7, 3.6, -1.8], [0, 0, 1, 1]);
    b.quad("glass", [-1.7, 0, sx * 1.8], [1.7, 0, sx * 1.8], [1.7, 3.6, sx * 1.8], [-1.7, 3.6, sx * 1.8], [0, 0, 1, 1]);
  }
  b.pop();
  b.col(METRO_LIFT.x - 1.8, 0, METRO_LIFT.z - 2.0, METRO_LIFT.x - 1.7, 3.6, METRO_LIFT.z + 2.0);
  b.poi({ id: "metro-lift", name: "Metro Marunouchi Line elevator (street)", jp: "丸ノ内線 エレベーター", floor: "1F", x: METRO_LIFT.x + 3, y: 0, z: METRO_LIFT.z, cat: "Elevator", desc: "Street-level elevator pavilion – rides to B1 concourse and B2 platform." });

  /* ---------- vehicles ---------- */
  const cols = ["#f4f4f4", "#111", "#8a8e93", "#b23a48", "#2f4b7c", "#1f1f1f", "#d9d9d9"];
  for (let i = 0; i < 26; i++) {
    const z = -300 + i * 24 + r() * 8;
    car(b, -150 + (r() < 0.5 ? 0 : 0), z, r() < 0.5 ? 0 : Math.PI, cols[Math.floor(r() * cols.length)], r() < 0.3);
    car(b, -172, z + 6, Math.PI, cols[Math.floor(r() * cols.length)], r() < 0.3);
  }
  for (let i = 0; i < 8; i++) car(b, -145, -90 + i * 6.2, Math.PI, "#111", true);
  for (let i = 0; i < 22; i++) {
    car(b, 210, -300 + i * 28, 0, cols[Math.floor(r() * cols.length)]);
    car(b, 234, -290 + i * 27, Math.PI, cols[Math.floor(r() * cols.length)], r() < 0.4);
  }
  // Yaesu bus terminal
  for (let i = 0; i < 6; i++) bus(b, 190, -120 + i * 22, 0, ["#0f5d3b", "#1d4d9e", "#c1272d", "#0f5d3b", "#e0a020", "#1d4d9e"][i]);
  for (let i = 0; i < 6; i++) {
    const z = -120 + i * 22;
    b.rbox("steelDark", 183.5, 3.5, z, 0.2, 0.2, 14, 0.03);
    b.quad("glass", [180.5, 3.4, z + 7], [186.5, 3.4, z + 7], [186.5, 3.4, z - 7], [180.5, 3.4, z - 7], [0, 0, 1, 1]);
    for (const sz of [-7, 7]) b.cyl("steelDark", 183.5, 0, z + sz, 0.1, 0.1, 3.5, 6);
    bench(b, 182.4, 0, z, 3, -Math.PI / 2);
    const c = dirSign(`Bus bay ${i + 1} · Airport Limousine`, `${i + 1}番のりば`, "#17409a");
    signPanel(b, c, 183.5, 3.0, z + 7.1, 2.4, 0.6, 0, 0.06, true);
  }
  // Yaesu plaza trees/benches
  for (let z = -140; z <= 140; z += 28) {
    if (Math.abs(z) < 64) continue;
    tree(b, 176, 0, z, 0.9);
    bench(b, 170, 0, z + 4, 2.4, Math.PI / 2);
  }
  for (let z = -48; z <= 48; z += 24) planter(b, 186, 0, z, 2, 1);

  /* ---------- Marunouchi / KITTE-side blocks ---------- */
  const mats = ["towerA", "towerB", "towerC", "towerD"];
  tower(b, -225, -150, -150, -50, 90, "towerA");
  tower(b, -225, 50, -150, 150, 120, "towerB");
  tower(b, -150, -240, -100, -170, 70, "towerC");
  tower(b, -150, 170, -100, 240, 70, "towerD");
  // KITTE-style atrium podium with brick base
  b.bx("brick", -205, 0, -150, -150, 14, -120, false);
  // ring of towers
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2;
    const rad = 260 + r() * 330;
    const cx = Math.cos(a) * rad - 20,
      cz = Math.sin(a) * rad * 0.9 + 10;
    if (cx > -340 && cx < 340 && Math.abs(cz) < 340 && Math.abs(cx + 20) < 345) {
      if (cx > -100 && cx < 150 && Math.abs(cz) < 340) continue;
    }
    const w = 30 + r() * 40,
      d = 30 + r() * 40,
      h = 50 + r() * 190;
    tower(b, cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, h, mats[Math.floor(r() * 4)], false);
  }
  // nearby lower blocks (so the plaza is enclosed)
  for (let k = 0; k < 30; k++) {
    const side = k % 2 ? 1 : -1;
    const x = -330 - Math.floor(k / 2) * 38,
      z = side * (60 + r() * 50);
    tower(b, x - 18, z - 22, x + 18, z + 22, 40 + r() * 100, mats[k % 4], false);
  }
  // world bounds + viaduct solid mass
  b.col(-66.3, 0, 140, 124.3, 7, 335);
  b.col(-66.3, 0, -335, 124.3, 7, -140);
  b.col(-335, -5, -340, 335, 50, -334);
  b.col(-335, -5, 334, 335, 50, 340);
  b.col(-335, -5, -340, -329, 50, 340);
  b.col(329, -5, -340, 335, 50, 340);
  // the long brick viaduct mass beside building ends
  b.col(-92, 0, -335, -66, 7, -165);
  b.col(-92, 0, 165, -66, 7, 335);

  /* ---------- Yaesu: GranTokyo towers + Grand Roof ---------- */
  b.layer = "EXT";
  const gt = (x0: number, z0: number, x1: number, z1: number, h: number, mat: string) => {
    tower(b, x0, z0, x1, z1, h, mat);
    // vertical fins on the plaza face
    for (let z = z0 + 2; z < z1; z += 4) b.bx("steel", x0 - 0.4, 3, z, x0, h * 0.8, z + 0.25);
    // glass podium
    b.bx("glass", x0 - 1.0, 0, z0, x0, 14, z1);
  };
  gt(128, -160, 176, -64, 205, "towerD");
  gt(128, 64, 176, 160, 180, "towerA");
  const dm = bigSign("DAIMARU TOKYO", "大丸東京店", "#1f3d2e");
  b.quad(dm.page, [127.8, 15.5, -72], [127.8, 15.5, -112], [127.8, 22.5, -112], [127.8, 22.5, -72], dm.uv);
  const gts = bigSign("GRANTOKYO NORTH TOWER", "グラントウキョウ", "#17409a");
  b.quad(gts.page, [127.8, 15.5, 112], [127.8, 15.5, 72], [127.8, 22.5, 72], [127.8, 22.5, 112], gts.uv);
  // Grand Roof : two-way translucent barrel over the Yaesu plaza
  const R = 146,
    HALF = Math.asin(62 / R);
  const g = new THREE.CylinderGeometry(R, R, 52, 60, 1, true, Math.PI / 2 - HALF, 2 * HALF);
  g.rotateZ(Math.PI / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 130, uv.getY(i) * 52);
  b.geo("glassRoof", g, 150, 30 - R, 0);
  for (let x = 124; x <= 176.1; x += 5.2) {
    const pts: [number, number, number][] = [];
    for (let k = 0; k <= 24; k++) {
      const a = -HALF + (k / 24) * 2 * HALF;
      pts.push([x, 30 - R + R * Math.cos(a), R * Math.sin(a)]);
    }
    b.tube("paintWhite", pts, 0.3, 40, 6);
  }
  for (let k = -8; k <= 8; k++) {
    const a = (k / 8) * HALF;
    b.beam("paintWhite", [124, 30 - R + R * Math.cos(a), R * Math.sin(a)], [176, 30 - R + R * Math.cos(a), R * Math.sin(a)], 0.2, 0.2);
  }
  for (const z of [-62, 62]) b.bx("steel", 124, 15.5, z - 1, 176, 16.5, z + 1);
  // lighting below the Grand Roof
  for (let x = 130; x <= 172; x += 10) for (let z = -50; z <= 50; z += 14) {
    b.box("lampWarm", x, 26 - Math.abs(z) * 0.07 - 0.0, z, 0.4, 0.06, 3);
    b.pool(x, 0, z, 6, 6);
  }
  b.layer = "CITY";
  // yaesu-side NPC lanes
  b.lane("1F", 0, 128, -150, 128, 150, 10, 1.1);
  b.lane("1F", 0, 128, 0, 200, 0, 12, 1);
  b.lane("1F", 0, -135, 0, -92, 0, 18, 1.2);
  b.lane("1F", 0, -120, -150, -120, 150, 8, 0.8);
  b.lane("1F", 0, -135, -60, -135, 60, 6, 0.6);
  // plain person props for atmosphere
  const shirt = ["#2f4b7c", "#b23a48", "#3b7a57", "#e0a458", "#6d597a", "#c9ada7", "#222a35"];
  for (let i = 0; i < 16; i++) person(b, -110 + r() * 14, 0, -50 + r() * 100, r() * 6, shirt[i % 7]);
}
