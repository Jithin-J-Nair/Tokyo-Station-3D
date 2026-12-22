import { Builder } from "../engine/builder";
import { rng } from "../engine/textures";
import { posterCell, shopSign, signPanel, person, shade, ceilingLight, bench } from "./fixtures";

export type ShopType =
  | "bento" | "sweets" | "souvenir" | "ramen" | "cafe" | "convenience" | "character" | "fashion" | "book" | "pharmacy"
  | "restaurant" | "kiosk" | "flower" | "info" | "ticket" | "toilet" | "lockers" | "lobby" | "gallery" | "bar" | "bakery";

export interface ShopSpec {
  name: string;
  jp: string;
  type: ShopType;
  w: number;
  d?: number;
  color: string;
  cat: string;
  desc: string;
  hours?: [number, number];
  zone?: string;
  tags?: string[];
}

type R = () => number;
const PKG = ["#e63946", "#f4a261", "#2a9d8f", "#457b9d", "#e9c46a", "#8d5fd3", "#ff7aa2", "#3ba55c", "#f6e05e", "#4f86f7"];
const SKIN = ["#f0c9a8", "#e8bd9a", "#d9a982", "#c78f67"];
const SHIRT = ["#2f4b7c", "#b23a48", "#3b7a57", "#e0a458", "#6d597a", "#f2f2f2", "#222a35", "#c9ada7"];
const pick = <T,>(r: R, a: T[]) => a[Math.floor(r() * a.length)];

function pkg(b: Builder, r: R, x: number, y: number, z: number, w: number, h: number, d: number) {
  b.rbox(pick(r, PKG), x, y + h / 2, z, w, h, d, 0.008);
  const p = posterCell(Math.floor(r() * 40));
  b.quad(p.page, [x - w / 2 + 0.008, y + 0.008, z + d / 2 + 0.002], [x + w / 2 - 0.008, y + 0.008, z + d / 2 + 0.002], [x + w / 2 - 0.008, y + h - 0.008, z + d / 2 + 0.002], [x - w / 2 + 0.008, y + h - 0.008, z + d / 2 + 0.002], p.uv);
}
function bottle(b: Builder, r: R, x: number, y: number, z: number) {
  const c = pick(r, PKG);
  b.cyl(c, x, y, z, 0.03, 0.03, 0.17, 8);
  b.cyl("paintWhite", x, y + 0.04, z, 0.0305, 0.0305, 0.07, 8);
  b.cyl(c, x, y + 0.17, z, 0.013, 0.013, 0.05, 6);
  b.cyl("black", x, y + 0.22, z, 0.016, 0.016, 0.015, 6);
}
function counter(b: Builder, x: number, z: number, w: number, d = 0.7, h = 0.95, top = "marble", base = "#efeeea") {
  b.rbox(base, x, h / 2 - 0.02, z, w, h - 0.04, d, 0.02);
  b.rbox("steel", x, 0.05, z + d / 2 - 0.02, w + 0.02, 0.1, 0.06, 0.01);
  b.rbox(top, x, h, z, w + 0.06, 0.05, d + 0.08, 0.015);
  b.col(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);
}
function register(b: Builder, x: number, y: number, z: number, ry = 0) {
  b.push(x, y, z, ry);
  b.rbox("black", 0, 0.08, 0, 0.32, 0.16, 0.3, 0.02);
  b.rbox("black", 0, 0.22, -0.08, 0.3, 0.2, 0.03, 0.01);
  b.box("displayLed", 0, 0.22, -0.063, 0.2, 0.1, 0.004);
  b.pop();
}
function shelf(b: Builder, r: R, x: number, z: number, w: number, levels: number, kind: "pkg" | "bottle" | "book" | "plush" | "cans" | "clothes", h = 2.0, ry = 0, d = 0.4) {
  b.push(x, 0, z, ry);
  b.rbox("steel", -w / 2, h / 2, 0, 0.04, h, d, 0.01);
  b.rbox("steel", w / 2, h / 2, 0, 0.04, h, d, 0.01);
  b.rbox("#d9d7d1", 0, h / 2, -d / 2 + 0.01, w, h, 0.02, 0.005);
  const lv = h / (levels + 0.4);
  for (let l = 0; l < levels; l++) {
    const y = 0.14 + l * lv;
    b.rbox("#efeeea", 0, y, 0, w - 0.04, 0.03, d, 0.008);
    const n = Math.floor((w - 0.1) / (kind === "book" ? 0.045 : 0.17));
    for (let i = 0; i < n; i++) {
      const px = -w / 2 + 0.08 + i * ((w - 0.14) / Math.max(1, n - 1));
      if (kind === "pkg") pkg(b, r, px, y + 0.015, 0.02, 0.13, 0.12 + r() * 0.1, 0.1);
      else if (kind === "bottle") {
        bottle(b, r, px, y + 0.015, 0.0);
        bottle(b, r, px, y + 0.015, 0.09);
      } else if (kind === "book") {
        const hh = 0.2 + r() * 0.08;
        b.rbox(pick(r, ["#264653", "#9b2226", "#e9c46a", "#2a9d8f", "#f4a261", "#6d597a", "#003049", "#bb3e03"]), px, y + 0.015 + hh / 2, 0.0, 0.035, hh, 0.22, 0.003);
      } else if (kind === "plush") {
        const c = pick(r, ["#f7d9c4", "#9fd3f5", "#ffd1dc", "#c9b6f0", "#b5e8b0", "#ffe08a"]);
        b.sph(c, px, y + 0.1, 0.02, 0.09, 8);
        b.sph(c, px, y + 0.24, 0.02, 0.075, 8);
        b.sph(c, px - 0.05, y + 0.31, 0.02, 0.028, 6);
        b.sph(c, px + 0.05, y + 0.31, 0.02, 0.028, 6);
        b.sph("black", px - 0.025, y + 0.25, 0.085, 0.01, 4);
        b.sph("black", px + 0.025, y + 0.25, 0.085, 0.01, 4);
      } else if (kind === "cans") {
        const cc = pick(r, PKG);
        b.cyl(cc, px, y + 0.015, 0, 0.032, 0.032, 0.11, 8);
        pkg(b, r, px + 0.07, y + 0.015, 0.04, 0.1, 0.16, 0.07);
      } else if (kind === "clothes") {
        b.rbox(pick(r, SHIRT), px, y + 0.06, 0.02, 0.14, 0.1, 0.28, 0.02);
      }
    }
  }
  b.col(-w / 2, 0, -d / 2, w / 2, h, d / 2);
  b.pop();
}
function table(b: Builder, x: number, z: number, w = 0.7, d = 0.7, h = 0.74, mat = "wood", round = false) {
  if (round) {
    b.cyl(mat, x, h - 0.04, z, w / 2, w / 2, 0.04, 20);
    b.cyl("steelDark", x, 0, z, 0.2, 0.2, 0.03, 12);
    b.cyl("steelDark", x, 0.03, z, 0.03, 0.03, h - 0.07, 8);
    b.colC(x, z, w / 2, 0, h);
  } else {
    b.rbox(mat, x, h - 0.02, z, w, 0.04, d, 0.01);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl("steelDark", x + sx * (w / 2 - 0.05), 0, z + sz * (d / 2 - 0.05), 0.02, 0.02, h - 0.04, 6);
    b.col(x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2);
  }
}
function chair(b: Builder, x: number, z: number, ry = 0, c = "#b7773c") {
  b.push(x, 0, z, ry);
  b.rbox(c, 0, 0.45, 0, 0.42, 0.05, 0.42, 0.015);
  b.rbox(c, 0, 0.74, -0.2, 0.42, 0.5, 0.04, 0.015);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cyl("steelDark", sx * 0.18, 0, sz * 0.18, 0.015, 0.015, 0.45, 6);
  b.pop();
}
function stool(b: Builder, x: number, z: number, c = "#7a4b2a") {
  b.cyl(c, x, 0.5, z, 0.18, 0.18, 0.06, 14);
  b.cyl("steelDark", x, 0, z, 0.025, 0.025, 0.5, 6);
  b.cyl("steelDark", x, 0, z, 0.17, 0.17, 0.02, 10);
}
function lantern(b: Builder, x: number, y: number, z: number, c = "#d11f1f", h = 0.5) {
  b.cyl("steelDark", x, y + h, z, 0.012, 0.012, 0.3, 4);
  b.lathe("*" + c, x, y, z, [[0.02, 0], [0.16, 0.06], [0.2, h / 2], [0.16, h - 0.06], [0.02, h]], 12);
  b.cyl("black", x, y - 0.015, z, 0.12, 0.12, 0.03, 10);
}
function pendant(b: Builder, x: number, y: number, z: number, c = "#e0a458") {
  b.cyl("black", x, y, z, 0.006, 0.006, 1.0, 4);
  b.lathe(c, x, y - 0.22, z, [[0.04, 0.22], [0.1, 0.2], [0.24, 0], [0.235, -0.01]], 14);
  b.sph("lampWarm", x, y - 0.17, z, 0.06, 8);
}
function plant(b: Builder, x: number, z: number, s = 1) {
  b.lathe("#c9c3b8", x, 0, z, [[0.0, 0], [0.16 * s, 0], [0.2 * s, 0.35 * s], [0.18 * s, 0.4 * s]], 12);
  for (let i = 0; i < 7; i++) b.sph("foliage", x + Math.cos(i * 0.9) * 0.12 * s, 0.6 * s + (i % 3) * 0.17 * s, z + Math.sin(i * 0.9) * 0.12 * s, 0.17 * s, 6, 1.2);
  b.colC(x, z, 0.22 * s, 0, 1);
}
function mannequin(b: Builder, x: number, z: number, c: string, ry = 0) {
  b.push(x, 0, z, ry);
  b.cyl("#2a2a2a", 0, 0, 0, 0.2, 0.2, 0.025, 12);
  b.cyl("chrome", 0, 0.02, 0, 0.012, 0.012, 0.8, 6);
  b.lathe(c, 0, 0.6, 0, [[0.14, 0], [0.17, 0.1], [0.14, 0.25], [0.15, 0.4], [0.1, 0.55], [0.04, 0.6]], 10);
  b.cyl(c, 0, 0.82, 0, 0.19, 0.12, 0.3, 10);
  b.sph("#e8e3da", 0, 1.57, 0, 0.1, 10, 1.2);
  b.cyl(c, -0.24, 1.2, 0, 0.045, 0.04, 0.4, 6);
  b.cyl(c, 0.24, 1.2, 0, 0.045, 0.04, 0.4, 6);
  b.pop();
}
function bowl(b: Builder, x: number, y: number, z: number, noodle = true) {
  b.lathe("paintWhite", x, y, z, [[0.0, 0], [0.06, 0], [0.12, 0.06], [0.14, 0.1], [0.13, 0.1], [0.11, 0.05], [0.0, 0.01]], 14);
  b.cyl("#e04a2a", x, y + 0.08, z, 0.14, 0.14, 0.004, 14);
  b.cyl("#e04a2a", x, y + 0.092, z, 0.115, 0.115, 0.005, 14);
  if (noodle) {
    b.sph("#f3d77a", x, y + 0.09, z, 0.1, 10, 0.25);
    b.sph("#f7efe0", x + 0.04, y + 0.105, z + 0.03, 0.035, 8, 0.7);
    b.sph("#f2c14e", x + 0.04, y + 0.115, z + 0.03, 0.015, 6);
    b.box("#16231a", x - 0.08, y + 0.115, z, 0.005, 0.07, 0.07);
    b.cyl("#d9a1a1", x - 0.03, y + 0.1, z - 0.05, 0.035, 0.035, 0.01, 8);
  }
}
function staff(b: Builder, r: R, x: number, z: number, ry = 0, c?: string) {
  person(b, x, 0, z, ry, c ?? "#f4f4f4", "#222", pick(r, SKIN));
}
function bentoBox(b: Builder, r: R, x: number, y: number, z: number) {
  b.rbox("#5a3a24", x, y + 0.025, z, 0.24, 0.05, 0.18, 0.01);
  b.rbox("#f2efe6", x - 0.05, y + 0.052, z, 0.1, 0.012, 0.14, 0.004);
  b.sph("#f6f4ee", x - 0.05, y + 0.06, z, 0.055, 8, 0.35);
  b.sph("#e76f51", x + 0.04, y + 0.06, z - 0.05, 0.03, 6, 0.5);
  b.sph("#f2c14e", x + 0.05, y + 0.06, z + 0.04, 0.028, 6, 0.5);
  b.sph(pick(r, ["#3a7d44", "#8d5a97", "#d96d4a"]), x + 0.085, y + 0.06, z, 0.025, 6, 0.6);
}
function cake(b: Builder, r: R, x: number, y: number, z: number) {
  const c = pick(r, ["#f6d6e0", "#f9e2a0", "#7a4a2b", "#fff4e8", "#d7e8c3"]);
  b.cyl(c, x, y, z, 0.06, 0.06, 0.05, 12);
  b.cyl("#fff9f0", x, y + 0.05, z, 0.062, 0.062, 0.012, 12);
  b.sph(pick(r, ["#d62839", "#ffd166", "#7bdff2"]), x, y + 0.07, z, 0.017, 6);
}
function glassCase(b: Builder, x: number, z: number, w: number, d: number, h = 0.5, y = 0.95) {
  b.quad("glass", [x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y + h, z + d / 2], [x - w / 2, y + h, z + d / 2], [0, 0, 1, 1]);
  b.quad("glass", [x - w / 2, y + h, z - d / 2], [x + w / 2, y + h, z - d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], [0, 0, 1, 1]);
  b.quad("glass", [x - w / 2, y + h, z + d / 2], [x + w / 2, y + h, z + d / 2], [x + w / 2, y + h, z - d / 2], [x - w / 2, y + h, z - d / 2], [0, 0, 1, 1]);
  for (const sx of [-1, 1]) {
    b.quad("glass", [x + sx * w / 2, y, z - d / 2], [x + sx * w / 2, y, z + d / 2], [x + sx * w / 2, y + h, z + d / 2], [x + sx * w / 2, y + h, z - d / 2], [0, 0, 1, 1]);
    b.cyl("chrome", x + sx * w / 2, y, z + d / 2, 0.01, 0.01, h, 5);
    b.cyl("chrome", x + sx * w / 2, y, z - d / 2, 0.01, 0.01, h, 5);
  }
}

/* ------------------------------------------------------------------ */
/*  The shop builder.  Local frame: origin at frontage centre on the   */
/*  corridor edge; +Z points OUT into the corridor; interior at z<0.   */
/* ------------------------------------------------------------------ */
export function buildShop(b: Builder, s: ShopSpec, id: string, floor: string, ch: number) {
  const w = s.w,
    d = s.d ?? 5.2;
  const r = rng(s.name.length * 977 + s.name.charCodeAt(0) * 31 + Math.round(w * 10));
  const t = s.type;
  const accent = s.color;
  const open = ["bento", "sweets", "souvenir", "kiosk", "ramen", "cafe", "bakery", "flower", "bar", "restaurant", "info", "ticket", "lockers", "toilet", "lobby", "gallery"].includes(t);

  // --- floor finish, back wall, partitions
  const floorMat: Record<string, string> = { ramen: "darkWood", cafe: "wood", restaurant: "wood", bar: "darkWood", lobby: "marble", gallery: "wood", fashion: "wood", book: "carpet", sweets: "marble", toilet: "wallTile" };
  b.hplane(floorMat[t] ?? "terrazzo", -w / 2, -d, w / 2, 0, 0.008);
  b.solid("plaster", -w / 2, 0, -d - 0.12, w / 2, ch, -d);
  const accentWall = ["bento", "ramen", "souvenir", "character", "sweets", "bakery", "cafe", "restaurant", "bar"].includes(t);
  if (accentWall) b.bx(accent, -w / 2 + 0.3, 0.9, -d + 0.005, w / 2 - 0.3, ch - 0.7, -d + 0.02);
  for (const sx of [-1, 1]) b.solid("plaster", sx * (w / 2) - 0.06, 0, -d, sx * (w / 2) + 0.06, ch, 0);
  // skirting
  b.bx("steel", -w / 2, 0, -d + 0.0, w / 2, 0.1, -d + 0.03);
  // ceiling lights inside
  const nl = Math.max(1, Math.floor(w / 2.4));
  for (let i = 0; i < nl; i++) for (let j = 0; j < 2; j++) ceilingLight(b, -w / 2 + (i + 0.5) * (w / nl), ch, -d * (0.28 + j * 0.45), 0.9, 0.45, 0, t === "ramen" || t === "restaurant" || t === "bar" || t === "cafe");

  // --- frontage
  const sw = Math.min(w - 0.3, 3.8),
    sh = sw / 4;
  const cell = shopSign(s.name, s.jp, accent);
  // fascia panel & sign
  b.rbox("steelDark", 0, ch - 0.55, 0.0, w, 0.9, 0.18, 0.02);
  b.quad(cell.page, [-sw / 2, ch - 0.55 - sh / 2, 0.095], [sw / 2, ch - 0.55 - sh / 2, 0.095], [sw / 2, ch - 0.55 + sh / 2, 0.095], [-sw / 2, ch - 0.55 + sh / 2, 0.095], cell.uv);
  // projecting blade sign
  b.push(w / 2 - 0.05, ch - 1.4, 0.15, Math.PI / 2);
  b.rbox("steelDark", 0, 0, 0, 0.9, 0.34, 0.05, 0.015);
  b.quad(cell.page, [-0.42, -0.15, 0.027], [0.42, -0.15, 0.027], [0.42, 0.15, 0.027], [-0.42, 0.15, 0.027], cell.uv);
  b.quad(cell.page, [0.42, -0.15, -0.027], [-0.42, -0.15, -0.027], [-0.42, 0.15, -0.027], [0.42, 0.15, -0.027], cell.uv);
  b.pop();
  // door / window
  if (!open) {
    const dw = Math.min(2.2, w - 1.4);
    const wl = (w - dw) / 2;
    for (const sx of [-1, 1]) {
      const cx = sx * (dw / 2 + wl / 2);
      b.rbox("steelDark", cx, 0.1, 0.0, wl, 0.2, 0.12, 0.01);
      b.quad("glass", [cx - wl / 2, 0.2, 0.04], [cx + wl / 2, 0.2, 0.04], [cx + wl / 2, ch - 1.0, 0.04], [cx - wl / 2, ch - 1.0, 0.04], [0, 0, 1, 1]);
      b.rbox("steelDark", cx - wl / 2, (ch - 1) / 2, 0.04, 0.05, ch - 1, 0.05, 0.01);
      b.rbox("steelDark", cx + wl / 2, (ch - 1) / 2, 0.04, 0.05, ch - 1, 0.05, 0.01);
      b.col(cx - wl / 2, 0, -0.06, cx + wl / 2, ch - 1, 0.08);
    }
    b.rbox("steelDark", 0, ch - 1.0, 0.04, w, 0.06, 0.06, 0.01);
    // entry mat
    b.rbox("#2b2b30", 0, 0.015, 0.7, dw - 0.3, 0.02, 1.0, 0.008);
  }
  // awning for open front
  if (open && t !== "lobby" && t !== "gallery") {
    const awC = shade(accent, -0.1);
    b.quad(awC, [-w / 2, ch - 1.0, 0.7], [w / 2, ch - 1.0, 0.7], [w / 2, ch - 0.1, 0.0], [-w / 2, ch - 0.1, 0.0], [0, 0, 1, 1]);
    for (let i = 0; i <= 8; i++) {
      const x = -w / 2 + (i * w) / 8;
      if (i % 2 === 0) b.quad("#f4f1ea", [x, ch - 1.0 + 0.002, 0.702], [Math.min(w / 2, x + w / 8), ch - 1.0 + 0.002, 0.702], [Math.min(w / 2, x + w / 8), ch - 0.1, 0.002], [x, ch - 0.1, 0.002], [0, 0, 1, 1]);
    }
    b.rbox(awC, 0, ch - 1.04, 0.7, w, 0.1, 0.04, 0.01);
  }


  /* ---------------- interiors by type ---------------- */
  switch (t) {
    case "bento": {
      counter(b, 0, -1.2, w - 0.6, 0.8, 0.95, "#c98f5a");
      glassCase(b, 0, -1.2, w - 0.8, 0.7, 0.45, 0.97);
      for (let i = 0; i < Math.floor((w - 1) / 0.3); i++) for (let k = 0; k < 2; k++) bentoBox(b, r, -w / 2 + 0.7 + i * 0.3, 0.98, -1.35 + k * 0.28);
      for (let i = 0; i < 3; i++) {
        b.rbox("wood", 0, 1.1 + i * 0.5, -d + 0.2, w - 0.8, 0.04, 0.35, 0.01);
        for (let k = 0; k < Math.floor((w - 1) / 0.28); k++) bentoBox(b, r, -w / 2 + 0.6 + k * 0.28, 1.12 + i * 0.5, -d + 0.2);
      }
      register(b, w / 4, 0.98, -1.0);
      staff(b, r, -w / 4, -2.2, 0, "#e8e2d0");
      staff(b, r, w / 5, -2.4, 0, "#e8e2d0");
      for (let i = 0; i < 3; i++) lantern(b, -w / 2 + 0.8 + i * ((w - 1.6) / 2), ch - 1.5, 0.35, "#d11f1f", 0.36);
      break;
    }
    case "bakery":
    case "sweets": {
      b.hplane("marble", -w / 2, -d, w / 2, 0, 0.01);
      counter(b, 0, -1.3, w - 0.6, 0.8, 1.0, "marble", shade(accent, 0.7));
      glassCase(b, 0, -1.3, w - 0.8, 0.7, 0.55, 1.03);
      for (let i = 0; i < Math.floor((w - 1) / 0.2); i++) for (let k = 0; k < 3; k++) cake(b, r, -w / 2 + 0.6 + i * 0.2, 1.05 + (k % 2) * 0.02, -1.5 + k * 0.2);
      // gift-box tower & shelves
      shelf(b, r, 0, -d + 0.3, w - 0.6, 4, "pkg", 2.2, 0, 0.45);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) pkg(b, r, w / 2 - 0.8 + (j - (3 - i) / 2) * 0.25, i * 0.22, -2.7, 0.22, 0.2, 0.18);
      register(b, -w / 4, 1.05, -1.0);
      staff(b, r, 0, -2.3, 0, shade(accent, 0.6));
      pendant(b, -w / 4, ch - 0.1, -2.5, accent);
      pendant(b, w / 4, ch - 0.1, -2.5, accent);
      break;
    }
    case "souvenir": {
      shelf(b, r, 0, -d + 0.3, w - 0.5, 5, "pkg", 2.3, 0, 0.45);
      for (const sx of [-1, 1]) shelf(b, r, sx * (w / 2 - 0.25), -d / 2, d - 1.2, 4, "pkg", 2.0, -sx * Math.PI / 2, 0.4);
      // pyramid table
      table(b, 0, -2.0, w * 0.45, 1.0, 0.8, "wood");
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) pkg(b, r, (j - (3 - i) / 2) * 0.3, 0.8 + i * 0.2, -2.0, 0.27, 0.19, 0.2);
      counter(b, w / 2 - 1.0, -0.8, 1.6, 0.6, 0.95, "wood");
      register(b, w / 2 - 1.0, 0.98, -0.8);
      staff(b, r, w / 2 - 1.0, -1.4, Math.PI, "#b23a48");
      break;
    }
    case "ramen": {
      // wooden L counter with stools, open kitchen behind
      const cw = w - 1.0;
      counter(b, 0, -1.6, cw, 0.6, 0.9, "wood", "#3b2417");
      for (let i = 0; i < Math.floor(cw / 0.8); i++) {
        const x = -cw / 2 + 0.5 + i * 0.8;
        stool(b, x, -0.85);
        bowl(b, x, 0.93, -1.58);
        b.cyl("chrome", x + 0.2, 0.93, -1.7, 0.01, 0.01, 0.3, 4);
        if (i % 2 === 0) person(b, x, 0.5, -0.85, Math.PI, pick(r, SHIRT), "#223", pick(r, SKIN));
      }
      b.rbox("steelDark", 0, 0.45, -d + 0.6, w - 0.6, 0.9, 0.8, 0.02);
      b.col(-w / 2, 0, -d + 0.2, w / 2, 0.95, -d + 1.0);
      for (let i = 0; i < 3; i++) {
        b.cyl("chrome", -w / 4 + i * 0.7, 0.9, -d + 0.6, 0.22, 0.2, 0.3, 14);
        b.cyl("#f4f1ea", -w / 4 + i * 0.7, 1.19, -d + 0.6, 0.2, 0.2, 0.01, 14);
      }
      staff(b, r, 0, -2.3, 0, "#f4f4f4");
      b.sph("#f4f4f4", 0, 1.74, -2.3, 0.12, 8, 0.45, 1.1, 1.1); // headband
      // noren curtains
      for (let i = 0; i < 3; i++) {
        const x0 = -w / 2 + (i * w) / 3;
        b.quad("#1a2a52", [x0 + 0.04, ch - 1.9, 0.2], [x0 + w / 3 - 0.04, ch - 1.9, 0.2], [x0 + w / 3 - 0.04, ch - 1.0, 0.2], [x0 + 0.04, ch - 1.0, 0.2], [0, 0, 1, 1]);
        b.quad("#1a2a52", [x0 + w / 3 - 0.04, ch - 1.9, 0.2], [x0 + 0.04, ch - 1.9, 0.2], [x0 + 0.04, ch - 1.0, 0.2], [x0 + w / 3 - 0.04, ch - 1.0, 0.2], [0, 0, 1, 1]);
        b.box("#f4f1ea", x0 + w / 6, ch - 1.45, 0.205, 0.2, 0.35, 0.004);
      }
      b.rbox("#e04a2a", w / 2 - 0.45, 1.1, 1.0, 0.5, 1.8, 0.6, 0.04, 0, true); // ticket machine
      b.box("displayLed", w / 2 - 0.45, 1.5, 1.305, 0.3, 0.2, 0.01);
      lantern(b, -w / 2 + 0.5, 2.4, 0.8, "#d11f1f", 0.5);
      for (let i = 0; i < 4; i++) b.box(i % 2 ? "#f4f1ea" : "#e8d9b4", -w / 2 + 0.7 + i * ((w - 1.4) / 3), 1.9, -d + 0.04, 0.35, 0.6, 0.01);
      break;
    }
    case "bar":
    case "restaurant": {
      const nt = Math.max(2, Math.floor((w - 1) / 1.6));
      for (let i = 0; i < nt; i++) for (let j = 0; j < 2; j++) {
        const x = -w / 2 + 1.0 + i * ((w - 2) / Math.max(1, nt - 1)),
          z = -1.5 - j * 1.7;
        table(b, x, z, 0.8, 0.8, 0.74, "darkWood");
        chair(b, x - 0.55, z, Math.PI / 2, "#6b3f23");
        chair(b, x + 0.55, z, -Math.PI / 2, "#6b3f23");
        // plates
        b.cyl("paintWhite", x - 0.15, 0.745, z, 0.1, 0.1, 0.012, 12);
        b.cyl("paintWhite", x + 0.15, 0.745, z, 0.1, 0.1, 0.012, 12);
        b.cyl("#b2d8b2", x - 0.15, 0.757, z, 0.06, 0.06, 0.01, 8);
        b.cyl("#f0b27a", x + 0.15, 0.757, z, 0.06, 0.06, 0.01, 8);
        b.cyl("#e0e8ee", x, 0.745, z + 0.1, 0.03, 0.03, 0.14, 8);
        if ((i + j) % 2 === 0) {
          person(b, x - 0.55, 0.0, z, Math.PI / 2, pick(r, SHIRT), "#223", pick(r, SKIN));
        }
        pendant(b, x, ch - 0.1, z, accent);
      }
      counter(b, 0, -d + 0.7, w - 0.8, 0.7, 1.0, "darkWood", "#2a1a10");
      for (let i = 0; i < 12; i++) b.cyl(pick(r, ["#6b8f71", "#7a4b2a", "#d9c8a0", "#9fb8c8"]), -w / 2 + 0.7 + i * ((w - 1.4) / 11), 1.35, -d + 0.2, 0.04, 0.04, 0.3, 8);
      b.rbox("wood", 0, 1.35, -d + 0.2, w - 0.8, 0.04, 0.3, 0.01);
      staff(b, r, 0, -d + 1.4, 0, "#222a35");
      break;
    }
    case "cafe": {
      for (let i = 0; i < 3; i++) {
        const x = -w / 2 + 0.9 + i * ((w - 1.8) / 2);
        table(b, x, -2.4, 0.7, 0.7, 0.74, "wood", true);
        chair(b, x, -1.7, Math.PI, "#3d5a40");
        chair(b, x, -3.1, 0, "#3d5a40");
        b.cyl("paintWhite", x, 0.78, -2.4, 0.045, 0.035, 0.07, 10);
        pendant(b, x, ch - 0.1, -2.4, "#3d5a40");
        if (i !== 1) person(b, x, 0.0, -1.7, Math.PI, pick(r, SHIRT), "#223", pick(r, SKIN));
      }
      counter(b, w / 2 - 1.1, -1.0, 1.9, 0.7, 1.0, "marble", "#2c3a2f");
      // espresso machine
      b.rbox("chrome", w / 2 - 1.4, 1.2, -1.0, 0.55, 0.38, 0.45, 0.04);
      b.cyl("black", w / 2 - 1.55, 1.04, -0.8, 0.035, 0.035, 0.1, 8);
      b.cyl("black", w / 2 - 1.25, 1.04, -0.8, 0.035, 0.035, 0.1, 8);
      for (let i = 0; i < 4; i++) b.cyl("paintWhite", w / 2 - 0.7 + i * 0.12, 1.03, -0.95, 0.04, 0.03, 0.07, 8);
      register(b, w / 2 - 0.6, 1.03, -1.2);
      staff(b, r, w / 2 - 1.1, -1.7, 0, "#3d5a40");
      glassCase(b, -w / 2 + 1.0, -0.8, 1.3, 0.55, 0.5, 0.95);
      for (let i = 0; i < 5; i++) cake(b, r, -w / 2 + 0.55 + i * 0.2, 0.97, -0.8);
      // banquette seating
      b.rbox("#3d5a40", 0, 0.3, -d + 0.35, w - 1.0, 0.45, 0.6, 0.06);
      b.rbox("#3d5a40", 0, 0.7, -d + 0.1, w - 1.0, 0.5, 0.18, 0.06);
      plant(b, -w / 2 + 0.4, -d + 0.5, 1.2);
      break;
    }
    case "convenience": {
      for (let i = 0; i < 3; i++) shelf(b, r, -w / 2 + 1.6 + i * 1.5, -2.4, 1.2, 4, i === 1 ? "bottle" : "cans", 1.5, 0, 0.5);
      // fridge wall
      b.rbox("steel", 0, 1.05, -d + 0.35, w - 0.4, 2.1, 0.7, 0.03);
      for (let i = 0; i < Math.floor((w - 0.6) / 0.6); i++) {
        const x = -w / 2 + 0.55 + i * 0.6;
        b.quad("glass", [x - 0.27, 0.2, -d + 0.71], [x + 0.27, 0.2, -d + 0.71], [x + 0.27, 1.95, -d + 0.71], [x - 0.27, 1.95, -d + 0.71], [0, 0, 1, 1]);
        for (let l = 0; l < 5; l++) for (let k = 0; k < 4; k++) bottle(b, r, x - 0.18 + k * 0.12, 0.28 + l * 0.34, -d + 0.45);
        b.box("lampCool", x, 2.02, -d + 0.68, 0.5, 0.02, 0.03);
      }
      b.col(-w / 2, 0, -d, w / 2, 2.1, -d + 0.75);
      counter(b, -w / 2 + 1.0, -0.9, 1.6, 0.6, 0.95, "steel", "#1d4d9e");
      register(b, -w / 2 + 1.2, 0.98, -0.9);
      staff(b, r, -w / 2 + 1.0, -1.5, 0, "#1d4d9e");
      for (let i = 0; i < 6; i++) b.rbox(pick(r, PKG), w / 2 - 0.7, 0.4 + (i % 3) * 0.4, -1.0 - Math.floor(i / 3) * 0.5, 0.9, 0.35, 0.4, 0.02);
      break;
    }
    case "character": {
      for (const sx of [-1, 1]) shelf(b, r, sx * (w / 2 - 0.3), -d / 2, d - 1.0, 5, "plush", 2.4, -sx * Math.PI / 2, 0.5);
      shelf(b, r, 0, -d + 0.35, w - 1.0, 5, "plush", 2.4, 0, 0.55);
      // giant mascot
      const mc = shade(accent, 0.55);
      b.sph(mc, 0, 0.75, -2.4, 0.7, 14, 1);
      b.sph(mc, 0, 1.75, -2.4, 0.5, 14, 0.95);
      for (const sx of [-1, 1]) {
        b.sph(mc, sx * 0.38, 2.12, -2.4, 0.18, 8);
        b.sph(mc, sx * 0.7, 0.95, -2.3, 0.22, 8);
        b.sph("black", sx * 0.17, 1.82, -1.93, 0.045, 6);
      }
      b.sph("#ffb4a2", 0, 1.68, -1.9, 0.07, 6, 0.7);
      b.colC(0, -2.4, 0.8, 0, 2.3);
      // gachapon machines
      for (let i = 0; i < 3; i++) {
        const x = -w / 2 + 0.9 + i * 0.75;
        b.rbox(pick(r, PKG), x, 0.45, -0.6, 0.55, 0.9, 0.5, 0.04);
        b.sph("glass", x, 1.15, -0.6, 0.3, 10);
        for (let k = 0; k < 9; k++) b.sph(pick(r, PKG), x + Math.cos(k) * 0.14, 1.05 + (k % 3) * 0.08, -0.6 + Math.sin(k) * 0.14, 0.06, 6);
        b.col(x - 0.3, 0, -0.85, x + 0.3, 1.4, -0.35);
      }
      for (let i = 0; i < 4; i++) {
        const p = posterCell(i * 3 + 7);
        signPanel(b, p, -w / 2 + 0.8 + i * ((w - 1.6) / 3), 2.9, -d + 0.1, 0.8, 0.8, 0, 0.03);
      }
      break;
    }
    case "fashion": {
      const nr = Math.max(2, Math.floor((w - 1) / 1.3));
      for (let i = 0; i < nr; i++) {
        const x = -w / 2 + 0.9 + i * ((w - 1.8) / Math.max(1, nr - 1));
        b.cyl("chrome", x, 0, -2.2, 0.02, 0.02, 1.5, 6);
        b.cylX("chrome", x, 1.5, -2.2, 0.015, 1.0, 6);
        b.cyl("chrome", x - 0.5, 0, -2.2, 0.02, 0.02, 1.5, 6);
        b.cyl("chrome", x + 0.5, 0, -2.2, 0.02, 0.02, 1.5, 6);
        for (let k = 0; k < 9; k++) b.rbox(pick(r, SHIRT.concat(["#d9534f", "#5bc0de"])), x - 0.42 + k * 0.105, 1.15, -2.2, 0.04, 0.6, 0.45, 0.015);
        b.colC(x, -2.2, 0.55, 0, 1.6);
      }
      for (let i = 0; i < 3; i++) mannequin(b, -w / 2 + 1.0 + i * ((w - 2) / 2), -0.9, pick(r, ["#2f4b7c", "#b23a48", "#d9c8a0", "#222a35"]), r() * 0.8 - 0.4);
      shelf(b, r, 0, -d + 0.3, w - 0.6, 5, "clothes", 2.2, 0, 0.5);
      // fitting room + mirror
      b.rbox("#d9d7d1", w / 2 - 0.5, 1.1, -d + 1.4, 0.9, 2.2, 0.06, 0.01, 0, true);
      b.quad("chrome", [-w / 2 + 0.6, 0.4, -d + 0.05], [-w / 2 + 1.4, 0.4, -d + 0.05], [-w / 2 + 1.4, 2.0, -d + 0.05], [-w / 2 + 0.6, 2.0, -d + 0.05], [0, 0, 1, 1]);
      counter(b, w / 2 - 1.2, -1.0, 1.4, 0.6, 0.95, "marble", "#1b1b1d");
      staff(b, r, w / 2 - 1.2, -1.6, 0, "#111");
      break;
    }
    case "book": {
      for (let i = 0; i < 3; i++) shelf(b, r, -w / 2 + 1.4 + i * ((w - 2.8) / 2), -2.3, 1.7, 6, "book", 2.2, 0, 0.35);
      shelf(b, r, 0, -d + 0.25, w - 0.5, 7, "book", 2.6, 0, 0.35);
      for (let i = 0; i < 2; i++) {
        table(b, -w / 4 + i * (w / 2), -0.9, 1.0, 0.7, 0.8, "wood");
        for (let k = 0; k < 6; k++) b.rbox(pick(r, PKG), -w / 4 + i * (w / 2) - 0.35 + (k % 3) * 0.3, 0.82 + (k > 2 ? 0.03 : 0), -0.9 + (k > 2 ? 0.2 : -0.1), 0.25, 0.03, 0.3, 0.004, 0.1 * (k % 2));
      }
      counter(b, w / 2 - 0.9, -d + 1.4, 1.4, 0.6, 0.95, "wood");
      register(b, w / 2 - 0.9, 0.98, -d + 1.4);
      staff(b, r, w / 2 - 0.9, -d + 2.0, Math.PI, "#2a9d8f");
      break;
    }
    case "pharmacy": {
      for (let i = 0; i < 3; i++) shelf(b, r, -w / 2 + 1.2 + i * 1.4, -2.2, 1.1, 5, "pkg", 1.8, 0, 0.5);
      shelf(b, r, 0, -d + 0.3, w - 0.6, 5, "pkg", 2.2, 0, 0.45);
      counter(b, w / 2 - 1.0, -1.0, 1.5, 0.6, 0.95, "steel", "#2e9e5b");
      register(b, w / 2 - 1.0, 0.98, -1.0);
      staff(b, r, w / 2 - 1.0, -1.6, 0, "#fff");
      b.box("*#1fd16a", -w / 2 + 0.5, ch - 1.8, 0.2, 0.5, 0.15, 0.04);
      b.box("*#1fd16a", -w / 2 + 0.5, ch - 1.8, 0.2, 0.15, 0.5, 0.04);
      break;
    }
    case "kiosk": {
      counter(b, 0, -0.9, w - 0.4, 0.7, 1.0, "steel", accent);
      for (let i = 0; i < 3; i++) shelf(b, r, -w / 2 + 0.9 + i * ((w - 1.8) / 2), -2.2, 1.0, 5, i === 0 ? "bottle" : "pkg", 2.0, 0, 0.4);
      for (let i = 0; i < 6; i++) b.rbox(pick(r, PKG), -w / 2 + 0.5 + i * ((w - 1) / 5), 1.15, -0.65, 0.22, 0.28, 0.03, 0.005, 0.2);
      register(b, 0.5, 1.03, -0.9);
      staff(b, r, -0.5, -1.6, 0, accent);
      break;
    }
    case "flower": {
      for (let i = 0; i < Math.floor((w - 0.6) / 0.6); i++) for (let k = 0; k < 2; k++) {
        const x = -w / 2 + 0.6 + i * 0.6,
          z = -1.2 - k * 1.2;
        b.cyl("#b9c4cc:0.4:0.6", x, 0, z, 0.2, 0.17, 0.4, 12);
        for (let q = 0; q < 8; q++) {
          const c = pick(r, ["#ff5d8f", "#ffd166", "#ffffff", "#c77dff", "#ff9f1c", "#ef476f"]);
          b.cyl("#3b7a3b", x + Math.cos(q) * 0.1, 0.4, z + Math.sin(q) * 0.1, 0.006, 0.006, 0.4 + (q % 3) * 0.1, 4);
          b.sph(c, x + Math.cos(q) * 0.1, 0.85 + (q % 3) * 0.1, z + Math.sin(q) * 0.1, 0.07, 6, 0.8);
        }
        b.colC(x, z, 0.22, 0, 1);
      }
      counter(b, 0, -d + 0.6, w - 0.6, 0.6, 0.95, "wood");
      staff(b, r, 0, -d + 1.2, Math.PI, "#7ab87a");
      break;
    }
    case "info": {
      counter(b, 0, -2.0, w - 1.0, 0.9, 1.0, "marble", "#1a3f8f");
      for (let i = 0; i < Math.floor((w - 1.4) / 1.8); i++) {
        const x = -w / 2 + 1.4 + i * 1.8;
        b.quad("glass", [x - 0.6, 1.02, -2.4], [x + 0.6, 1.02, -2.4], [x + 0.6, 2.0, -2.4], [x - 0.6, 2.0, -2.4], [0, 0, 1, 1]);
        b.rbox("black", x, 1.1, -1.75, 0.5, 0.03, 0.35, 0.01);
        staff(b, r, x, -2.8, 0, "#1a3f8f");
        b.rbox("black", x, 1.3, -2.1, 0.42, 0.26, 0.03, 0.01, 0.3);
      }
      // brochure racks + stanchion queue + number machine
      for (let i = 0; i < 3; i++) {
        b.rbox("steel", -w / 2 + 0.6 + i * 0.5, 0.8, -0.3, 0.4, 1.6, 0.3, 0.02);
        for (let k = 0; k < 5; k++) pkg(b, r, -w / 2 + 0.6 + i * 0.5, 0.2 + k * 0.28, -0.12, 0.3, 0.2, 0.01);
      }
      for (let i = 0; i < 5; i++) {
        b.cyl("steel", -1.4 + i * 0.7, 0, -0.6, 0.025, 0.025, 0.9, 6);
        b.cyl("steel", -1.4 + i * 0.7, 0, -0.6, 0.12, 0.12, 0.02, 10);
        if (i) b.beam("#1a3f8f", [-1.4 + i * 0.7 - 0.7, 0.85, -0.6], [-1.4 + i * 0.7, 0.85, -0.6], 0.02, 0.05);
      }
      b.rbox("signBlue", w / 2 - 0.5, 0.65, -0.4, 0.4, 1.3, 0.4, 0.03, 0, true);
      b.box("displayLed", w / 2 - 0.5, 1.15, -0.19, 0.2, 0.15, 0.01);
      break;
    }
    case "ticket": {
      counter(b, 0, -2.4, w - 1.0, 0.9, 1.0, "marble", "#0f6b3f");
      for (let i = 0; i < Math.floor((w - 1.4) / 2); i++) {
        const x = -w / 2 + 1.6 + i * 2;
        b.quad("glass", [x - 0.7, 1.02, -2.8], [x + 0.7, 1.02, -2.8], [x + 0.7, 2.1, -2.8], [x - 0.7, 2.1, -2.8], [0, 0, 1, 1]);
        b.rbox("black", x, 1.28, -2.15, 0.4, 0.3, 0.04, 0.01, 0.3);
        b.box("displayLed", x, 1.28, -2.12, 0.28, 0.12, 0.005);
        staff(b, r, x, -3.2, 0, "#0f6b3f");
        b.box("*#2ee86f", x, 2.4, -2.8, 0.5, 0.12, 0.02);
      }
      // reserved-seat ticket machines
      for (let i = 0; i < 4; i++) {
        const x = -w / 2 + 1 + i * 0.9;
        b.rbox("#1a4fa3", x, 0.9, -0.5, 0.7, 1.8, 0.6, 0.04, 0, true);
        b.rbox("black", x, 1.25, -0.19, 0.5, 0.4, 0.03, 0.01, 0.2);
        b.box("displayLed", x, 1.25, -0.17, 0.4, 0.3, 0.005);
        b.box("*#9fd8ff", x, 0.95, -0.19, 0.3, 0.03, 0.01);
      }
      for (let i = 0; i < 6; i++) {
        b.cyl("steel", -w / 2 + 3 + i * 0.8, 0, 0.0 - 1.1, 0.025, 0.025, 0.9, 6);
        b.cyl("steel", -w / 2 + 3 + i * 0.8, 0, -1.1, 0.12, 0.12, 0.02, 10);
        if (i) b.beam("#c0392b", [-w / 2 + 3 + i * 0.8 - 0.8, 0.85, -1.1], [-w / 2 + 3 + i * 0.8, 0.85, -1.1], 0.02, 0.05);
      }
      break;
    }
    case "toilet": {
      b.hplane("wallTile", -w / 2, -d, w / 2, 0, 0.012);
      // entry maze walls
      b.solid("wallTile", -w / 2, 0, -1.8, w / 2 - 2, ch, -1.65);
      b.solid("wallTile", w / 2 - 2.0, 0, -4.2, w / 2 - 1.85, ch, -1.0);
      for (let i = 0; i < 5; i++) {
        const x = -w / 2 + 0.6 + i * 0.9;
        b.rbox("#cfd8dc", x, 1.0, -d + 1.2, 0.04, 2.0, 1.5, 0.01, 0, true);
        b.rbox("paintWhite", x + 0.45, 0.2, -d + 0.5, 0.4, 0.4, 0.6, 0.12);
      }
      for (let i = 0; i < 3; i++) {
        b.rbox("paintWhite", -w / 2 + 1.0 + i * 0.9, 0.85, -2.6, 0.5, 0.12, 0.38, 0.05);
        b.cyl("chrome", -w / 2 + 1.0 + i * 0.9, 0.9, -2.75, 0.015, 0.015, 0.2, 6);
      }
      const male = s.jp.includes("男") || s.name.includes("Men");
      const ic = shopSign(male ? "Men" : s.name.includes("Women") ? "Women" : "Restroom", male ? "男子" : s.name.includes("Women") ? "女子" : "お手洗い", male ? "#1e5fb4" : s.name.includes("Women") ? "#c9356b" : "#2d7e66");
      void ic;
      break;
    }
    case "lockers": {
      const n = Math.max(2, Math.floor((w - 0.6) / 0.42));
      // rows along back wall and one side, using locker-like boxes
      for (let row = 0; row < 2; row++) {
        const zz = row === 0 ? -d + 0.3 : -2.2;
        const rowDir = row === 0 ? 0 : Math.PI;
        for (let i = 0; i < n; i++) for (let l = 0; l < 4; l++) {
          const x = -w / 2 + 0.4 + i * 0.42;
          b.push(x, 0, zz, rowDir);
          b.rbox("steel", 0, 0.1 + l * 0.52 + 0.28, 0, 0.4, 0.5, 0.45, 0.01);
          b.rbox(l % 2 ? "#d8742a" : "#e89c3a", 0, 0.1 + l * 0.52 + 0.28, 0.23, 0.37, 0.47, 0.012, 0.006);
          b.rbox("black", 0.1, 0.1 + l * 0.52 + 0.3, 0.24, 0.05, 0.02, 0.008, 0.003);
          b.pop();
        }
        b.col(-w / 2 + 0.2, 0, zz - 0.25, w / 2 - 0.2, 2.2, zz + 0.25);
      }
      b.rbox("signBlue", 0, 1.0, -0.5, 0.45, 1.4, 0.4, 0.03, 0, true);
      b.box("displayLed", 0, 1.35, -0.29, 0.25, 0.15, 0.01);
      break;
    }
    case "lobby": {
      b.hplane("marble", -w / 2, -d, w / 2, 0, 0.012);
      b.hplane("carpet", -w / 2 + 1.5, -d + 1.5, w / 2 - 1.5, -1.5, 0.02);
      // reception desk
      counter(b, 0, -d + 1.8, 5.0, 0.9, 1.05, "marble", "#241913");
      register(b, -1.0, 1.08, -d + 1.8);
      staff(b, r, -1.0, -d + 2.5, Math.PI, "#1b1b1d");
      staff(b, r, 1.0, -d + 2.5, Math.PI, "#1b1b1d");
      // chandelier
      b.cyl("brass", 0, ch - 1.2, -d / 2, 0.02, 0.02, 1.2, 6);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * 6.283;
        b.beam("brass", [0, ch - 1.5, -d / 2], [Math.cos(a) * 0.9, ch - 1.8, -d / 2 + Math.sin(a) * 0.9], 0.03);
        b.sph("lampWarm", Math.cos(a) * 0.9, ch - 1.72, -d / 2 + Math.sin(a) * 0.9, 0.08, 8);
        b.sph("glass", Math.cos(a) * 0.5, ch - 1.9, -d / 2 + Math.sin(a) * 0.5, 0.1, 6);
      }
      b.sph("brass", 0, ch - 1.55, -d / 2, 0.16, 10);
      // sofas
      for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) {
        const x = sx * (w / 2 - 2.2),
          z = -3.5 - k * 2.2;
        b.rbox("#6a1f2b", x, 0.25, z, 1.8, 0.5, 0.9, 0.1);
        b.rbox("#6a1f2b", x, 0.6, z - 0.4, 1.8, 0.6, 0.18, 0.08);
        for (const sz of [-1, 1]) b.rbox("#6a1f2b", x + sz * 0.9, 0.4, z, 0.16, 0.7, 0.9, 0.06);
        b.col(x - 0.95, 0, z - 0.5, x + 0.95, 0.9, z + 0.5);
        table(b, x + sx * 1.4, z, 0.6, 0.6, 0.45, "darkWood", true);
      }
      plant(b, -w / 2 + 0.6, -d + 0.6, 1.8);
      plant(b, w / 2 - 0.6, -d + 0.6, 1.8);
      break;
    }
    case "gallery": {
      b.hplane("wood", -w / 2, -d, w / 2, 0, 0.012);
      const n = Math.max(3, Math.floor((w - 1) / 1.8));
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 1.2 + i * ((w - 2.4) / Math.max(1, n - 1));
        const p = posterCell(i * 5 + 3);
        b.rbox("#1a1a1a", x, 1.7, -d + 0.05, 1.3, 1.5, 0.08, 0.01);
        b.quad(p.page, [x - 0.58, 1.02, -d + 0.095], [x + 0.58, 1.02, -d + 0.095], [x + 0.58, 2.38, -d + 0.095], [x - 0.58, 2.38, -d + 0.095], p.uv);
        b.cyl("steelDark", x, ch - 0.6, -d + 1.4, 0.04, 0.04, 0.6, 6);
        b.rbox("lampWarm", x, ch - 0.64, -d + 1.4, 0.1, 0.1, 0.1, 0.03);
        b.pool(x, 0, -d + 0.6, 0.9, 0.9);
      }
      bench(b, 0, 0, -d / 2, 2.2, 0);
      staff(b, r, w / 2 - 1.2, -1.2, Math.PI, "#222");
      break;
    }
  }
  void floor;

  // --- directory entry (point of interest at frontage)
  b.poi({ id, name: s.name, jp: s.jp, floor, x: 0, y: 0.05, z: 1.4, cat: s.cat, desc: s.desc, hours: s.hours, zone: s.zone, tags: s.tags });
}
