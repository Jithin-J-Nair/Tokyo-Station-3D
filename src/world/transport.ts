import * as THREE from "three";
import { Builder, type LiftState } from "../engine/builder";
import { floorIdOfY } from "./config";
import { dirSign, signPanel } from "./fixtures";

type Dir = [number, number];

/** Steps up a staircase.  (x,z) = centre of low end; dir = unit vector toward the high end. */
export function stairs(
  b: Builder,
  o: { x: number; z: number; dir: Dir; len: number; w: number; yLow: number; rise: number; mat?: string; rail?: boolean; center?: boolean; linkAs?: boolean }
) {
  const { x, z, dir, len, w, yLow, rise } = o;
  const ry = Math.atan2(dir[0], dir[1]);
  const n = Math.max(2, Math.round(rise / 0.165));
  const run = len / n,
    h = rise / n;
  b.push(x, yLow, z, ry);
  const tm = o.mat ?? "granite";
  for (let i = 0; i < n; i++) {
    const top = (i + 1) * h;
    b.rbox(tm, 0, top - 0.025, i * run + run / 2 + 0.015, w, 0.05, run + 0.03, 0.008);
    b.box("concrete", 0, top - h / 2 - 0.025, i * run + 0.005, w - 0.02, h - 0.05, 0.02);
    // contrasting nosing
    b.box("*#f2c200:0.6", 0, top - 0.002, i * run + run - 0.02, w - 0.06, 0.006, 0.035);
  }
  // soffit and stringers
  b.beam("concrete", [0, -0.15, 0], [0, rise - 0.15, len], w + 0.1, 0.3);
  for (const s of [-1, 1]) {
    const sx = s * (w / 2 + 0.08);
    b.beam("steel", [sx, 0.15, 0], [sx, rise + 0.15, len], 0.1, 0.45);
    // glass balustrade + handrail
    b.quad("glass", [sx, 0.3, 0], [sx, rise + 0.3, len], [sx, rise + 1.0, len], [sx, 1.0, 0], [0, 0, 1, 1]);
    b.tube("black", [[sx, 0.98, 0], [sx, rise + 0.98, len]], 0.032, 2, 8);
    b.sph("black", sx, 0.98, 0, 0.034, 6);
    b.sph("black", sx, rise + 0.98, len, 0.034, 6);
    for (let k = 0; k <= 4; k++) {
      const t = k / 4;
      b.cyl("steel", sx, rise * t - 0.02, len * t, 0.02, 0.02, 1.0, 6);
    }
  }
  if (o.center || w > 3) {
    b.tube("steel", [[0, 0.95, 0], [0, rise + 0.95, len]], 0.028, 2, 8);
    for (let k = 0; k <= 6; k++) {
      const t = k / 6;
      b.cyl("steel", 0, rise * t - 0.02, len * t, 0.02, 0.02, 0.97, 6);
    }
  }
  // tactile warning at both ends
  b.hplane("tactile", -w / 2, -0.6, w / 2, 0, 0.012);
  b.pop();
  // top-end tactile at upper landing
  b.push(x, yLow, z, ry);
  b.hplane("tactile", -w / 2, len, w / 2, len + 0.6, rise + 0.012);
  // colliders (side walls; open ends)
  for (const s of [-1, 1]) b.col(s * (w / 2 + 0.05) - 0.07, -0.2, 0, s * (w / 2 + 0.05) + 0.07, rise + 1.3, len);
  b.rampZone(-w / 2, 0, w / 2, len, "z", 0, rise, "stairs");
  b.link("stairs", [0, 0, -1.1], [0, rise, len + 1.1]);
  b.pop();
}

/** Escalator with animated steps (see Dynamics).  (x,z) low end centre, dir toward high end, `up` = steps convey toward high end. */
export function escalator(b: Builder, o: { x: number; z: number; dir: Dir; len: number; yLow: number; rise: number; up: boolean; w?: number }) {
  const { x, z, dir, len, yLow, rise, up } = o;
  const w = o.w ?? 1.0;
  const ry = Math.atan2(dir[0], dir[1]);
  const hw = w / 2;
  b.push(x, yLow, z, ry);
  // truss underside
  b.beam("steelDark", [0, -0.5, 0], [0, rise - 0.5, len], w + 0.34, 0.42);
  for (const s of [-1, 1]) {
    const sx = s * (hw + 0.1);
    // stainless skirt + inner deck
    b.beam("steel", [sx, -0.1, 0], [sx, rise - 0.1, len], 0.12, 0.62);
    b.beam("chrome", [s * (hw + 0.02), 0.05, 0], [s * (hw + 0.02), rise + 0.05, len], 0.04, 0.12);
    // balustrade glass + base
    const gx = s * (hw + 0.18);
    b.quad("glass", [gx, 0.35, 0], [gx, rise + 0.35, len], [gx, rise + 1.0, len], [gx, 1.0, 0], [0, 0, 1, 1]);
    b.beam("steelDark", [gx, 0.3, 0], [gx, rise + 0.3, len], 0.1, 0.1);
    // handrail (rubber)
    b.tube("black", [[gx, 1.0, 0], [gx, rise + 1.0, len]], 0.04, 2, 8);
    b.beam("rubber", [gx, 0.97, 0], [gx, rise + 0.97, len], 0.12, 0.05);
    // newel ends
    b.sph("black", gx, 0.96, -0.1, 0.07, 8);
    b.sph("black", gx, rise + 0.96, len + 0.1, 0.07, 8);
    // under-lights
    b.beam("lampCool", [gx - s * 0.02, 0.33, 0.1], [gx - s * 0.02, rise + 0.33, len - 0.1], 0.015, 0.015);
  }
  // comb plates + landing plates
  b.rbox("steel", 0, 0.01, -0.35, w + 0.3, 0.04, 0.7, 0.01);
  b.rbox("steel", 0, rise + 0.01, len + 0.35, w + 0.3, 0.04, 0.7, 0.01);
  b.hplane("tactile", -hw - 0.1, -1.0, hw + 0.1, -0.7, 0.012);
  b.hplane("tactile", -hw - 0.1, len + 0.7, hw + 0.1, len + 1.0, rise + 0.012);
  // yellow demarcation lines
  b.box("*#f2c200:0.6", 0, 0.03, -0.01, w, 0.004, 0.05);
  b.box("*#f2c200:0.6", 0, rise + 0.03, len + 0.01, w, 0.004, 0.05);
  // handrail-entry hoods
  b.rbox("black", 0, 0.62, -0.18, w + 0.5, 0.3, 0.2, 0.05);
  b.rbox("black", 0, rise + 0.62, len + 0.18, w + 0.5, 0.3, 0.2, 0.05);
  // colliders (side balustrades)
  for (const s of [-1, 1]) b.col(s * (hw + 0.18) - 0.14, -0.3, 0, s * (hw + 0.18) + 0.14, rise + 1.3, len);
  const spd = 0.45;
  b.rampZone(-hw, 0, hw, len, "z", 0, rise, "escalator", [0, up ? spd : -spd]);
  if (up) b.link("escalator", [0, 0, -1.4], [0, rise, len + 1.4], false);
  else b.link("escalator", [0, rise, len + 1.4], [0, 0, -1.4], false);
  // registry for animated steps
  const lw = b.wp(0, 0, 0);
  const d = b.wd(0, 1);
  b.world.escalators.push({ cx: lw[0], cz: lw[2], axis: Math.abs(d[0]) > 0.5 ? "x" : "z", len, w, yLow: lw[1], yHigh: lw[1] + rise, rising: up ? 1 : -1, layer: b.layer, ux: d[0], uz: d[1] });
  b.pop();
  // direction arrow on the floor
}

/** Lift (elevator).  (x,z) centre of cab, ry orientation (doors on local +Z). */
export function lift(
  b: Builder,
  o: { id: string; name: string; x: number; z: number; ry: number; stops: { y: number; floor?: string; layer?: string }[]; w?: number; d?: number; label?: string }
): LiftState {
  const w = o.w ?? 2.0,
    d = o.d ?? 2.4;
  const st: LiftState = {
    id: o.id,
    name: o.name,
    x: o.x,
    z: o.z,
    stops: o.stops.map((s) => ({ y: s.y, floor: s.floor ?? floorIdOfY(s.y) })),
    curY: o.stops[0].y,
    targetY: o.stops[0].y,
    door: 1,
    phase: "idle",
    timer: 0,
    queue: [],
    riding: false,
  };
  b.world.lifts.push(st);
  const stops = [...o.stops].sort((a, c) => a.y - c.y);
  const yMin = stops[0].y,
    yMax = stops[stops.length - 1].y;
  const hOpen = 1.1;
  const prevLayer = b.layer;
  b.push(o.x, 0, o.z, o.ry);
  stops.forEach((s, i) => {
    const y0 = s.y - 0.05,
      y1 = i < stops.length - 1 ? stops[i + 1].y - 0.05 : s.y + 3.4;
    b.layer = s.layer ?? floorIdOfY(s.y);
    const H = y1 - y0;
    // side + back walls: brushed-metal panel
    b.bx("panel", -w / 2 - 0.12, y0, -d / 2 - 0.12, -w / 2, y1, d / 2 + 0.12);
    b.bx("panel", w / 2, y0, -d / 2 - 0.12, w / 2 + 0.12, y1, d / 2 + 0.12);
    b.bx("panel", -w / 2, y0, -d / 2 - 0.12, w / 2, y1, -d / 2);
    // front wall left / right of opening
    const side = (w + 0.24 - hOpen) / 2;
    b.bx("steel", -w / 2 - 0.12, y0, d / 2, -w / 2 - 0.12 + side, y1, d / 2 + 0.12);
    b.bx("steel", w / 2 + 0.12 - side, y0, d / 2, w / 2 + 0.12, y1, d / 2 + 0.12);
    // lintel above the doors
    b.bx("steel", -hOpen / 2, y0 + 2.15, d / 2, hOpen / 2, y1, d / 2 + 0.12);
    // door frame (brass trim) + indicator + call buttons
    b.rbox("brass", -hOpen / 2 - 0.04, y0 + 1.1, d / 2 + 0.13, 0.06, 2.2, 0.04, 0.01);
    b.rbox("brass", hOpen / 2 + 0.04, y0 + 1.1, d / 2 + 0.13, 0.06, 2.2, 0.04, 0.01);
    b.rbox("brass", 0, y0 + 2.2, d / 2 + 0.13, hOpen + 0.14, 0.06, 0.04, 0.01);
    b.rbox("black", 0, y0 + 2.4, d / 2 + 0.14, 0.34, 0.14, 0.03, 0.01);
    b.box("displayLed", 0, y0 + 2.4, d / 2 + 0.16, 0.2, 0.06, 0.004);
    b.rbox("chrome", hOpen / 2 + 0.28, y0 + 1.1, d / 2 + 0.14, 0.1, 0.24, 0.025, 0.01);
    b.box("*#7fd0ff", hOpen / 2 + 0.28, y0 + 1.15, d / 2 + 0.16, 0.04, 0.04, 0.004);
    b.box("*#7fd0ff", hOpen / 2 + 0.28, y0 + 1.06, d / 2 + 0.16, 0.04, 0.04, 0.004);
    // wheelchair-accessible sign
    b.rbox("signBlue", -hOpen / 2 - 0.3, y0 + 1.5, d / 2 + 0.14, 0.2, 0.2, 0.02, 0.01);
    b.sph("paintWhite", -hOpen / 2 - 0.3, y0 + 1.55, d / 2 + 0.16, 0.025, 6);
    b.rbox("paintWhite", -hOpen / 2 - 0.3, y0 + 1.46, d / 2 + 0.16, 0.08, 0.05, 0.004, 0.001);
    void H;
    // dynamic door-gap collider (blocked unless the cab is here with doors open)
    b.col(-hOpen / 2, s.y, d / 2 - 0.12, hOpen / 2, s.y + 2.2, d / 2 + 0.12, () => !(Math.abs(st.curY - s.y) < 0.09 && st.door > 0.55));
    // door-leaf registry (for sliding leaves)
    const wpos = b.wp(0, s.y, d / 2 + 0.06);
    const dd = b.wd(1, 0);
    b.world.liftDoors.push({ lift: st, x: wpos[0], z: wpos[2], ny: s.y, ang: o.ry, width: hOpen, y: s.y, layer: b.layer, dx: dd[0], dz: dd[1] });
    // approach pad + link anchor + floor tactile
    b.hplane("tactile", -hOpen / 2 - 0.05, d / 2 + 0.2, hOpen / 2 + 0.05, d / 2 + 0.5, s.y + 0.012);
  });
  // static colliders – shaft walls over whole travel
  b.col(-w / 2 - 0.12, yMin - 0.1, -d / 2 - 0.12, -w / 2, yMax + 3.4, d / 2 + 0.12);
  b.col(w / 2, yMin - 0.1, -d / 2 - 0.12, w / 2 + 0.12, yMax + 3.4, d / 2 + 0.12);
  b.col(-w / 2, yMin - 0.1, -d / 2 - 0.12, w / 2, yMax + 3.4, -d / 2);
  b.col(-w / 2 - 0.12, yMin - 0.1, d / 2, -hOpen / 2, yMax + 3.4, d / 2 + 0.12);
  b.col(hOpen / 2, yMin - 0.1, d / 2, w / 2 + 0.12, yMax + 3.4, d / 2 + 0.12);
  // cab zone (dynamic height)
  const a = b.wp(-w / 2 + 0.05, 0, -d / 2 + 0.05),
    c = b.wp(w / 2 - 0.05, 0, d / 2 - 0.02);
  b.world.zones.push({ x0: Math.min(a[0], c[0]), x1: Math.max(a[0], c[0]), z0: Math.min(a[2], c[2]), z1: Math.max(a[2], c[2]), ya: 0, yb: 0, kind: "lift", lift: st });
  // nav links between consecutive stops
  for (let i = 0; i < stops.length - 1; i++) {
    for (let j = i + 1; j < stops.length; j++) b.link("lift", [0, stops[i].y, d / 2 + 1.2], [0, stops[j].y, d / 2 + 1.2], true, o.id);
  }
  b.pop();
  b.layer = prevLayer;
  return st;
}

/** One-off cab geometry template (local frame, y from 0) */
export function cabTemplate(b: Builder, w = 2.0, d = 2.4) {
  b.rbox("steel", 0, 0.02, 0, w - 0.02, 0.05, d - 0.02, 0.01);
  b.hplane("floorTile", -w / 2 + 0.02, -d / 2 + 0.02, w / 2 - 0.02, d / 2 - 0.02, 0.05);
  b.bx("panel", -w / 2 + 0.01, 0, -d / 2 + 0.01, -w / 2 + 0.04, 2.4, d / 2 - 0.01);
  b.bx("panel", w / 2 - 0.04, 0, -d / 2 + 0.01, w / 2 - 0.01, 2.4, d / 2 - 0.01);
  b.bx("panel", -w / 2 + 0.01, 0, -d / 2 + 0.01, w / 2 - 0.01, 2.4, -d / 2 + 0.04);
  // front pieces beside door opening
  b.bx("steel", -w / 2 + 0.01, 0, d / 2 - 0.05, -0.55, 2.4, d / 2 - 0.02);
  b.bx("steel", 0.55, 0, d / 2 - 0.05, w / 2 - 0.01, 2.4, d / 2 - 0.02);
  b.bx("steel", -0.55, 2.15, d / 2 - 0.05, 0.55, 2.4, d / 2 - 0.02);
  b.rbox("paintWhite", 0, 2.44, 0, w, 0.08, d, 0.02);
  b.box("lamp", 0, 2.395, 0, w - 0.5, 0.012, d - 0.7);
  // mirror + rails
  b.quad("chrome", [-0.7, 0.9, -d / 2 + 0.05], [0.7, 0.9, -d / 2 + 0.05], [0.7, 2.1, -d / 2 + 0.05], [-0.7, 2.1, -d / 2 + 0.05], [0, 0, 1, 1]);
  for (const s of [-1, 1]) {
    b.cylH("chrome", s * (w / 2 - 0.08), 0.9, 0, 0.022, d - 0.4, 0, 8);
    b.rbox("chrome", s * (w / 2 - 0.06), 1.3, 0.5, 0.01, 0.55, 0.22, 0.004);
  }
  // button panel with lit buttons
  for (let i = 0; i < 4; i++) b.box("*#9fd8ff", w / 2 - 0.065, 1.12 + i * 0.09, 0.45, 0.006, 0.04, 0.04);
  b.rbox("black", 0, 2.28, -d / 2 + 0.08, 0.3, 0.12, 0.02, 0.01);
  b.box("displayLed", 0, 2.28, -d / 2 + 0.095, 0.16, 0.05, 0.004);
}

/** Moving walkway (flat conveyor) along dir. (x,z) = start centre. */
export function walkway(b: Builder, o: { x: number; z: number; dir: Dir; len: number; y: number; w?: number; speed?: number }) {
  const w = o.w ?? 1.1;
  const ry = Math.atan2(o.dir[0], o.dir[1]);
  const hw = w / 2;
  b.push(o.x, o.y, o.z, ry);
  // belt
  b.rbox("steelDark", 0, 0.05, o.len / 2, w, 0.1, o.len, 0.01);
  const n = Math.floor(o.len / 0.5);
  for (let i = 0; i < n; i++) b.box("black", 0, 0.103, 0.25 + i * 0.5, w - 0.04, 0.004, 0.035);
  for (const s of [-1, 1]) {
    b.rbox("steel", s * (hw + 0.06), 0.12, o.len / 2, 0.12, 0.24, o.len, 0.02);
    b.quad("glass", [s * (hw + 0.12), 0.25, 0], [s * (hw + 0.12), 0.25, o.len], [s * (hw + 0.12), 1.0, o.len], [s * (hw + 0.12), 1.0, 0], [0, 0, 1, 1]);
    b.tube("black", [[s * (hw + 0.12), 1.0, 0], [s * (hw + 0.12), 1.0, o.len]], 0.04, 2, 8);
    b.col(s * (hw + 0.12) - 0.1, 0, 0, s * (hw + 0.12) + 0.1, 1.3, o.len);
  }
  b.rbox("steel", 0, 0.1, -0.2, w + 0.3, 0.04, 0.4, 0.01);
  b.rbox("steel", 0, 0.1, o.len + 0.2, w + 0.3, 0.04, 0.4, 0.01);
  b.floorZone(-hw, 0, hw, o.len, 0.1, "walkway", [0, o.speed ?? 0.75]);
  b.pop();
}

/** Standard JR signboard cluster hung from ceiling */
export function dirBoard(b: Builder, x: number, yCeil: number, z: number, ry: number, items: [string, string, ("" | "l" | "r" | "u" | "d"), string?][], drop = 0.6) {
  const h = 0.62,
    w = 2.6;
  items.forEach((it, i) => {
    const cell = dirSign(it[0], it[1], it[3] ?? "#17409a", it[2]);
    signPanel(b, cell, x, yCeil - drop - h / 2 - i * (h + 0.04), z, w, h, ry, 0.08, true);
  });
  b.push(x, 0, z, ry);
  b.cyl("steelDark", -w * 0.35, yCeil - drop - items.length * (h + 0.04), 0, 0.012, 0.012, drop + items.length * (h + 0.04), 6);
  b.cyl("steelDark", w * 0.35, yCeil - drop - items.length * (h + 0.04), 0, 0.012, 0.012, drop + items.length * (h + 0.04), 6);
  b.pop();
}

export { THREE };
