import { Builder } from "../engine/builder";
import { signAtlas, posterAtlas, bigAtlas, fitText, FONT_JP, rng, type AtlasCell } from "../engine/textures";

/* ------------------------------------------------------------------ */
/*  Signage atlas cells                                                */
/* ------------------------------------------------------------------ */
const cellCache = new Map<string, AtlasCell>();
const cached = (k: string, f: () => AtlasCell) => {
  let c = cellCache.get(k);
  if (!c) {
    c = f();
    cellCache.set(k, c);
  }
  return c;
};

export function shopSign(name: string, jp: string, color: string, fg = "#fff"): AtlasCell {
  return cached(`shop|${name}|${color}`, () =>
    signAtlas.alloc((x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, color);
      g.addColorStop(1, shade(color, -0.35));
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      x.fillStyle = "rgba(255,255,255,.16)";
      x.fillRect(0, 0, w, 6);
      x.strokeStyle = "rgba(255,255,255,.45)";
      x.lineWidth = 3;
      x.strokeRect(6, 6, w - 12, h - 12);
      x.fillStyle = fg;
      x.textAlign = "center";
      x.textBaseline = "middle";
      if (jp) {
        fitText(x, jp, w - 50, 54, "800");
        x.fillText(jp, w / 2, h * 0.38);
        fitText(x, name.toUpperCase(), w - 60, 28, "600");
        x.fillText(name.toUpperCase(), w / 2, h * 0.76);
      } else {
        fitText(x, name, w - 50, 58, "800");
        x.fillText(name, w / 2, h / 2);
      }
    })
  );
}

export function dirSign(en: string, jp: string, color = "#17409a", arrow: "" | "l" | "r" | "u" | "d" = "", fg = "#fff"): AtlasCell {
  return cached(`dir|${en}|${jp}|${color}|${arrow}`, () =>
    signAtlas.alloc((x, w, h) => {
      x.fillStyle = color;
      x.fillRect(0, 0, w, h);
      x.fillStyle = "rgba(255,255,255,.9)";
      x.fillRect(0, h - 6, w, 6);
      x.fillStyle = fg;
      x.textBaseline = "middle";
      const pad = arrow ? 96 : 24;
      x.textAlign = "left";
      fitText(x, jp, w - pad - 24, 50, "800");
      x.fillText(jp, arrow === "l" ? pad : 24, h * 0.36);
      fitText(x, en, w - pad - 24, 34, "600");
      x.fillText(en, arrow === "l" ? pad : 24, h * 0.72);
      if (arrow) {
        x.save();
        x.translate(arrow === "l" ? 48 : w - 48, h / 2);
        const rot = { l: Math.PI, r: 0, u: -Math.PI / 2, d: Math.PI / 2 }[arrow];
        x.rotate(rot);
        x.beginPath();
        x.moveTo(-26, -9);
        x.lineTo(2, -9);
        x.lineTo(2, -26);
        x.lineTo(30, 0);
        x.lineTo(2, 26);
        x.lineTo(2, 9);
        x.lineTo(-26, 9);
        x.closePath();
        x.fillStyle = fg;
        x.fill();
        x.restore();
      }
    })
  );
}

export function platformSign(num: string, line: string, dest: string, color: string): AtlasCell {
  return cached(`plat|${num}|${line}|${color}`, () =>
    bigAtlas.alloc((x, w, h) => {
      x.fillStyle = "#f4f4f2";
      x.fillRect(0, 0, w, h);
      x.fillStyle = color;
      x.fillRect(0, 0, w, 16);
      x.fillRect(0, h - 16, w, 16);
      // number disc
      x.fillStyle = color;
      x.beginPath();
      x.arc(150, h / 2, 118, 0, 7);
      x.fill();
      x.fillStyle = "#fff";
      x.beginPath();
      x.arc(150, h / 2, 96, 0, 7);
      x.fill();
      x.fillStyle = color;
      x.textAlign = "center";
      x.textBaseline = "middle";
      x.font = `900 ${num.length > 1 ? 130 : 160}px ${FONT_JP}`;
      x.fillText(num, 150, h / 2 + 8);
      x.fillStyle = "#1a1a1a";
      x.textAlign = "left";
      fitText(x, line, w - 330, 78, "800");
      x.fillText(line, 300, h * 0.36);
      fitText(x, dest, w - 330, 46, "600");
      x.fillStyle = "#444";
      x.fillText(dest, 300, h * 0.66);
      x.fillStyle = "#777";
      x.font = `600 30px ${FONT_JP}`;
      x.fillText("Platform  番線", 300, h * 0.85);
    })
  );
}

const PALETTES = [
  ["#ff6f61", "#ffd166"],
  ["#06d6a0", "#118ab2"],
  ["#ef476f", "#ffd166"],
  ["#8338ec", "#ff006e"],
  ["#fb5607", "#ffbe0b"],
  ["#3a86ff", "#8338ec"],
  ["#2a9d8f", "#e9c46a"],
  ["#e76f51", "#f4a261"],
  ["#c9184a", "#ffccd5"],
  ["#264653", "#e9c46a"],
];
const WORDS = ["東京", "限定", "新発売", "SALE", "TOKYO", "和菓子", "おいしい", "NEW", "旅", "抹茶", "COFFEE", "ラーメン", "駅弁", "SWEETS", "GIFT", "いちご", "人気No.1", "お土産"];

export function posterCell(i: number): AtlasCell {
  return cached(`poster|${i % 40}`, () =>
    posterAtlas.alloc((x, w, h) => {
      const r = rng(1000 + (i % 40) * 17);
      const p = PALETTES[Math.floor(r() * PALETTES.length)];
      const g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, p[0]);
      g.addColorStop(1, p[1]);
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      const kind = Math.floor(r() * 4);
      x.globalAlpha = 0.85;
      for (let k = 0; k < 5; k++) {
        x.fillStyle = k % 2 ? "#fff" : "rgba(0,0,0,.25)";
        x.beginPath();
        if (kind === 0) x.arc(r() * w, r() * h, 20 + r() * 60, 0, 7);
        else if (kind === 1) x.rect(r() * w, r() * h, 20 + r() * 80, 10 + r() * 40);
        else if (kind === 2) {
          const cx = r() * w,
            cy = r() * h;
          x.moveTo(cx, cy - 40);
          x.lineTo(cx + 35, cy + 30);
          x.lineTo(cx - 35, cy + 30);
        } else {
          x.ellipse(r() * w, r() * h, 60, 20, r() * 3, 0, 7);
        }
        x.fill();
      }
      x.globalAlpha = 1;
      x.fillStyle = "rgba(255,255,255,.92)";
      x.fillRect(0, h * 0.68, w, h * 0.32);
      x.fillStyle = "#222";
      x.textAlign = "center";
      x.textBaseline = "middle";
      const wd = WORDS[Math.floor(r() * WORDS.length)];
      fitText(x, wd, w - 24, 54, "900");
      x.fillText(wd, w / 2, h * 0.84);
      x.fillStyle = "#fff";
      fitText(x, WORDS[Math.floor(r() * WORDS.length)], w - 24, 40, "800");
      x.strokeStyle = "rgba(0,0,0,.4)";
      x.lineWidth = 4;
      const t2 = WORDS[Math.floor(r() * WORDS.length)];
      x.strokeText(t2, w / 2, h * 0.3);
      x.fillText(t2, w / 2, h * 0.3);
    })
  );
}

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  r = f(r);
  g = f(g);
  b = f(b);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/* ------------------------------------------------------------------ */
/*  Placement helpers                                                  */
/* ------------------------------------------------------------------ */
/** flat sign panel, local frame: faces +Z, centre cx,cy,cz */
export function signPanel(b: Builder, cell: AtlasCell, cx: number, cy: number, cz: number, w: number, h: number, ry = 0, thick = 0.07, back = false, frame = "steelDark") {
  b.push(cx, cy, cz, ry);
  b.rbox(frame, 0, 0, 0, w + 0.05, h + 0.05, thick, 0.012);
  const z = thick / 2 + 0.002;
  b.quad(cell.page, [-w / 2, -h / 2, z], [w / 2, -h / 2, z], [w / 2, h / 2, z], [-w / 2, h / 2, z], cell.uv);
  if (back) b.quad(cell.page, [w / 2, -h / 2, -z], [-w / 2, -h / 2, -z], [-w / 2, h / 2, -z], [w / 2, h / 2, -z], cell.uv);
  b.pop();
}
export function hangingSign(b: Builder, cell: AtlasCell, cx: number, yTop: number, cz: number, w: number, h: number, ry: number, drop: number) {
  b.push(cx, 0, cz, ry);
  b.cyl("steelDark", -w * 0.35, yTop - drop, 0, 0.012, 0.012, drop, 6);
  b.cyl("steelDark", w * 0.35, yTop - drop, 0, 0.012, 0.012, drop, 6);
  b.pop();
  signPanel(b, cell, cx, yTop - drop - h / 2, cz, w, h, ry, 0.08, true);
}

export function ceilingLight(b: Builder, x: number, yCeil: number, z: number, w = 1.2, d = 0.6, floorY?: number, warm = false, rot = 0) {
  b.push(x, yCeil, z, rot);
  b.rbox("steel", 0, -0.03, 0, w + 0.1, 0.06, d + 0.1, 0.01);
  b.box(warm ? "lampWarm" : "lamp", 0, -0.065, 0, w, 0.012, d);
  b.pop();
  if (floorY !== undefined) b.pool(x, floorY, z, Math.max(w, d) * 2.2, Math.max(w, d) * 2.2);
}

export function column(b: Builder, x: number, z: number, y0: number, y1: number, r = 0.4, mat = "concrete", cap = true, collide = true) {
  const h = y1 - y0;
  b.cyl(mat, x, y0 + 0.25, z, r, r * 0.97, h - 0.55, 20, false);
  if (cap) {
    b.cyl("stone", x, y0, z, r * 1.25, r * 1.22, 0.12, 20);
    b.cyl("stone", x, y0 + 0.12, z, r * 1.12, r * 1.02, 0.13, 20);
    b.cyl("stone", x, y1 - 0.3, z, r * 1.02, r * 1.15, 0.13, 20);
    b.cyl("stone", x, y1 - 0.17, z, r * 1.3, r * 1.3, 0.17, 20);
  }
  if (collide) b.colC(x, z, r * 1.2, y0, y1);
}
export function squarePier(b: Builder, x: number, z: number, y0: number, y1: number, w: number, mat = "concrete", collide = true) {
  b.rbox(mat, x, (y0 + y1) / 2, z, w, y1 - y0, w, 0.04);
  b.rbox("stone", x, y0 + 0.1, z, w + 0.18, 0.2, w + 0.18, 0.03);
  b.rbox("stone", x, y1 - 0.12, z, w + 0.18, 0.24, w + 0.18, 0.03);
  if (collide) b.col(x - w / 2, y0, z - w / 2, x + w / 2, y1, z + w / 2);
}

export function bench(b: Builder, x: number, y: number, z: number, len = 2.2, ry = 0) {
  b.push(x, y, z, ry);
  for (let i = 0; i < 5; i++) b.rbox("wood", 0, 0.45, -0.2 + i * 0.1, len, 0.04, 0.085, 0.01);
  for (let i = 0; i < 3; i++) b.rbox("wood", 0, 0.62 + i * 0.12, -0.26 - i * 0.025, len, 0.09, 0.03, 0.01);
  for (const s of [-1, 1]) {
    b.rbox("steelDark", s * (len / 2 - 0.1), 0.22, 0, 0.05, 0.44, 0.5, 0.01);
    b.rbox("steelDark", s * (len / 2 - 0.1), 0.65, -0.27, 0.05, 0.45, 0.04, 0.01);
  }
  b.col(-len / 2, y, -0.3, len / 2, y + 0.9, 0.3);
  b.pop();
}

export function vending(b: Builder, x: number, y: number, z: number, ry = 0, color = "#d02a2a", pi = 0) {
  b.push(x, y, z, ry);
  b.rbox(color, 0, 0.92, 0, 0.95, 1.84, 0.75, 0.03);
  const p = posterCell(pi);
  b.quad(p.page, [-0.44, 1.12, 0.38], [0.1, 1.12, 0.38], [0.1, 1.74, 0.38], [-0.44, 1.74, 0.38], p.uv);
  b.quad("glass", [-0.44, 0.38, 0.385], [0.1, 0.38, 0.385], [0.1, 1.1, 0.385], [-0.44, 1.1, 0.385], [0, 0, 1, 1]);
  // product rows
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 6; c++) {
      const cols = ["#e63946", "#2a9d8f", "#f4a261", "#457b9d", "#e9c46a", "#6a4c93"];
      b.cyl(cols[(r * 3 + c) % cols.length], -0.4 + c * 0.09, 0.45 + r * 0.17, 0.3, 0.032, 0.032, 0.13, 8);
    }
  b.box("lamp", -0.17, 1.12, 0.385, 0.54, 0.015, 0.01);
  // panel & coin slot
  b.rbox("steelDark", 0.33, 1.1, 0.385, 0.2, 0.5, 0.03, 0.01);
  b.box("displayLed", 0.33, 1.3, 0.4, 0.1, 0.04, 0.005);
  b.rbox("black", 0.0, 0.17, 0.385, 0.6, 0.14, 0.03, 0.01);
  b.pool(0, 0, 0.9, 0.9, 0.9);
  b.col(-0.5, y, -0.4, 0.5, y + 1.85, 0.4);
  b.pop();
}

export function trashBin(b: Builder, x: number, y: number, z: number, ry = 0) {
  b.push(x, y, z, ry);
  for (let i = 0; i < 3; i++) {
    const c = ["#3b82f6", "#ef4444", "#22a06b"][i];
    b.rbox("steel", -0.4 + i * 0.4, 0.45, 0, 0.36, 0.9, 0.4, 0.02);
    b.rbox(c, -0.4 + i * 0.4, 0.78, 0.205, 0.26, 0.12, 0.01, 0.005);
    b.rbox("black", -0.4 + i * 0.4, 0.6, 0.208, 0.2, 0.1, 0.01, 0.005);
  }
  b.col(-0.6, y, -0.2, 0.6, y + 0.9, 0.2);
  b.pop();
}

export function lockers(b: Builder, x: number, y: number, z: number, n: number, ry = 0, color = "#e0832a") {
  b.push(x, y, z, ry);
  const w = 0.42;
  const tot = n * w;
  b.rbox("steel", tot / 2 - w / 2 + 0.0, 1.1, -0.02, tot + 0.06, 2.2, 0.5, 0.02);
  for (let i = 0; i < n; i++)
    for (let r = 0; r < 4; r++) {
      b.rbox(r % 2 ? shadeKey(color) : color, i * w, 0.33 + r * 0.5, 0.235, w - 0.025, 0.46, 0.02, 0.008);
      b.rbox("black", i * w + 0.12, 0.33 + r * 0.5 + 0.1, 0.25, 0.08, 0.03, 0.01, 0.004);
    }
  b.col(-w / 2, y, -0.3, tot - w / 2, y + 2.2, 0.28);
  b.pop();
}
const shadeKey = (c: string) => shade(c, -0.22);

/** ticket-gate bank – n lanes along local X, passengers walk through along Z. Returns total width. */
export function gateBank(b: Builder, x: number, y: number, z: number, n: number, ry = 0, wide = 1) {
  const pitch = 0.62 + 0.0;
  const tot = n * pitch + 0.6;
  b.push(x, y, z, ry);
  for (let i = 0; i <= n; i++) {
    const gx = -tot / 2 + 0.3 + i * pitch;
    const wideLane = wide && i === n - 1;
    if (wideLane && i === n) continue;
    // pedestal
    b.rbox("paintWhite", gx, 0.52, 0, 0.2, 1.04, 1.5, 0.03);
    b.rbox("steel", gx, 1.05, 0, 0.22, 0.03, 1.52, 0.01);
    b.rbox("signBlue", gx, 1.07, -0.55, 0.12, 0.03, 0.2, 0.01); // IC reader
    b.rbox("black", gx, 1.075, -0.55, 0.09, 0.012, 0.15, 0.004);
    b.box("*#2ee86f", gx, 1.05, 0.2, 0.06, 0.012, 0.18);
    b.rbox("displayLed", gx, 1.08, 0.5, 0.1, 0.02, 0.06, 0.005);
    // flap doors
    if (i < n) {
      b.rbox("glassDark", gx + pitch / 2 - 0.08, 0.95, 0.1, 0.01, 0.08, 0.4, 0.002);
    }
    b.col(gx - 0.1, y, -0.75, gx + 0.1, y + 1.1, 0.75);
  }
  b.pop();
  return tot;
}

export function tree(b: Builder, x: number, y: number, z: number, s = 1, kind: "ginkgo" | "round" = "ginkgo") {
  b.cyl("darkWood", x, y, z, 0.2 * s, 0.14 * s, 3.2 * s, 8);
  for (let i = 0; i < 3; i++) b.beam("darkWood", [x, y + 2.2 * s, z], [x + Math.cos(i * 2.1) * 1.2 * s, y + 3.6 * s, z + Math.sin(i * 2.1) * 1.2 * s], 0.1 * s);
  const cols = kind === "ginkgo" ? 1 : 0;
  void cols;
  const sp = [
    [0, 5.0, 0, 2.3],
    [1.4, 4.3, 0.6, 1.6],
    [-1.3, 4.4, -0.7, 1.7],
    [0.4, 5.9, -0.6, 1.4],
    [-0.5, 4.2, 1.5, 1.5],
  ];
  for (const [dx, dy, dz, r] of sp) b.sph("foliage", x + dx * s, y + dy * s, z + dz * s, r * s, 8, 0.85);
  b.colC(x, z, 0.35 * s, y, y + 3);
}

export function streetLamp(b: Builder, x: number, y: number, z: number, ry = 0, h = 7) {
  b.push(x, y, z, ry);
  b.cyl("steelDark", 0, 0, 0, 0.14, 0.09, h, 10);
  b.cyl("steelDark", 0, 0, 0, 0.2, 0.2, 0.3, 10);
  b.beam("steelDark", [0, h - 0.1, 0], [1.3, h + 0.35, 0], 0.07);
  b.rbox("steel", 1.4, h + 0.3, 0, 0.7, 0.1, 0.3, 0.03);
  b.box("lampWarm", 1.4, h + 0.23, 0, 0.55, 0.02, 0.22);
  b.colC(0, 0, 0.2, y, y + 3);
  b.pop();
}

export function planter(b: Builder, x: number, y: number, z: number, w = 1.2, d = 0.6) {
  b.rbox("stone", x, y + 0.3, z, w, 0.6, d, 0.04, 0, true);
  for (let i = 0; i < 6; i++) b.sph("foliage", x + (i / 5 - 0.5) * (w - 0.3), y + 0.75, z + Math.sin(i * 2) * 0.1, 0.22, 6, 1);
}

export function person(b: Builder, x: number, y: number, z: number, ry: number, shirt: string, pants = "#2b2f3a", skin = "#e8bd9a", h = 1) {
  b.push(x, y, z, ry);
  b.cyl(pants, -0.09 * h, 0.05, 0, 0.065 * h, 0.07 * h, 0.82 * h, 8);
  b.cyl(pants, 0.09 * h, 0.05, 0, 0.065 * h, 0.07 * h, 0.82 * h, 8);
  b.rbox(shirt, 0, 1.16 * h, 0, 0.36 * h, 0.58 * h, 0.2 * h, 0.06);
  b.cyl(shirt, -0.23 * h, 0.9 * h, 0, 0.045, 0.04, 0.5 * h, 6);
  b.cyl(shirt, 0.23 * h, 0.9 * h, 0, 0.045, 0.04, 0.5 * h, 6);
  b.sph(skin, 0, 1.58 * h, 0, 0.115 * h, 10);
  b.sph("#1a1410", 0, 1.62 * h, -0.015, 0.118 * h, 10, 0.8);
  b.pop();
}

/** Standard arched window opening profile (shape in XY, origin bottom-centre) */
export function archShape(w: number, h: number, THREE: typeof import("three")) {
  const s = new THREE.Shape();
  const r = w / 2;
  s.moveTo(-r, 0);
  s.lineTo(r, 0);
  s.lineTo(r, h - r);
  s.absarc(0, h - r, r, 0, Math.PI, false);
  s.lineTo(-r, 0);
  return s;
}
