import { Builder, subtractRects } from "../engine/builder";

export type Rect = [number, number, number, number];

/** Floor slab: top surface (walkable), underside (ceiling for the floor below), rim around holes. */
export function slab(
  b: Builder,
  o: { rects: Rect[]; holes?: Rect[]; y: number; th?: number; top: string; bottom: string; walk?: boolean; edge?: string; zoneKind?: "floor" }
) {
  const th = o.th ?? 0.6;
  const holes = o.holes ?? [];
  for (const base of o.rects) {
    for (const [x0, z0, x1, z1] of subtractRects(base, holes)) {
      if (x1 - x0 < 0.01 || z1 - z0 < 0.01) continue;
      b.hplane(o.top, x0, z0, x1, z1, o.y, true);
      b.hplane(o.bottom, x0, z0, x1, z1, o.y - th, false);
      if (o.walk !== false) b.floorZone(x0, z0, x1, z1, o.y);
    }
  }
  for (const h of holes) {
    // only draw rims for holes that intersect any base rect
    const hit = o.rects.some((r) => h[0] < r[2] && h[2] > r[0] && h[1] < r[3] && h[3] > r[1]);
    if (!hit) continue;
    const e = o.edge ?? "concrete";
    b.bx(e, h[0], o.y - th, h[1], h[2], o.y, h[1] + 0.04);
    b.bx(e, h[0], o.y - th, h[3] - 0.04, h[2], o.y, h[3]);
    b.bx(e, h[0], o.y - th, h[1], h[0] + 0.04, o.y, h[3]);
    b.bx(e, h[2] - 0.04, o.y - th, h[1], h[2], o.y, h[3]);
  }
}

export interface Opening {
  a: number;
  b: number;
  h?: number; // top of the opening above y0 (default 2.4)
  sill?: number; // bottom of opening above y0
}

/** Axis-aligned wall with openings. (x0,z0)->(x1,z1) must share x or z. */
export function wallLine(
  b: Builder,
  o: { x0: number; z0: number; x1: number; z1: number; y0: number; y1: number; t?: number; mat: string; openings?: Opening[]; collide?: boolean; base?: string; mat2?: string }
) {
  const t = o.t ?? 0.3;
  const alongX = Math.abs(o.z1 - o.z0) < 1e-6;
  const L = alongX ? Math.abs(o.x1 - o.x0) : Math.abs(o.z1 - o.z0);
  const s0 = alongX ? Math.min(o.x0, o.x1) : Math.min(o.z0, o.z1);
  const c = alongX ? o.z0 : o.x0;
  const col = o.collide !== false;
  const ops = [...(o.openings ?? [])].sort((p, q) => p.a - q.a);
  const piece = (a: number, bb: number, y0: number, y1: number, solid: boolean) => {
    if (bb - a < 0.005 || y1 - y0 < 0.005) return;
    const [A, B] = [s0 + a, s0 + bb];
    if (alongX) {
      if (o.mat2) {
        b.bx(o.mat, A, y0, c - t / 2, B, y1, c);
        b.bx(o.mat2, A, y0, c, B, y1, c + t / 2);
      } else b.bx(o.mat, A, y0, c - t / 2, B, y1, c + t / 2);
      if (col && solid) b.col(A, y0, c - t / 2, B, y1, c + t / 2);
    } else {
      if (o.mat2) {
        b.bx(o.mat, c - t / 2, y0, A, c, y1, B);
        b.bx(o.mat2, c, y0, A, c + t / 2, y1, B);
      } else b.bx(o.mat, c - t / 2, y0, A, c + t / 2, y1, B);
      if (col && solid) b.col(c - t / 2, y0, A, c + t / 2, y1, B);
    }
  };
  let cur = 0;
  for (const op of ops) {
    piece(cur, op.a, o.y0, o.y1, true);
    const top = o.y0 + (op.h ?? 2.4),
      sill = o.y0 + (op.sill ?? 0);
    if (sill > o.y0) piece(op.a, op.b, o.y0, sill, true);
    piece(op.a, op.b, top, o.y1, true);
    cur = op.b;
  }
  piece(cur, L, o.y0, o.y1, true);
  if (o.base) {
    // skirting
    if (alongX) {
      b.bx(o.base, s0, o.y0, c - t / 2 - 0.02, s0 + L, o.y0 + 0.12, c - t / 2);
      b.bx(o.base, s0, o.y0, c + t / 2, s0 + L, o.y0 + 0.12, c + t / 2 + 0.02);
    } else {
      b.bx(o.base, c - t / 2 - 0.02, o.y0, s0, c - t / 2, o.y0 + 0.12, s0 + L);
      b.bx(o.base, c + t / 2, o.y0, s0, c + t / 2 + 0.02, o.y0 + 0.12, s0 + L);
    }
  }
}

/** Hung ceiling with a recessed beam grid, lights and optional sprinkler/speaker details */
export function ceilingBeams(b: Builder, o: { x0: number; z0: number; x1: number; z1: number; y: number; dx: number; dz: number; mat?: string; depth?: number; w?: number }) {
  const d = o.depth ?? 0.5,
    w = o.w ?? 0.35;
  for (let x = o.x0; x <= o.x1 + 0.01; x += o.dx) b.bx(o.mat ?? "concrete", x - w / 2, o.y - d, o.z0, x + w / 2, o.y, o.z1);
  for (let z = o.z0; z <= o.z1 + 0.01; z += o.dz) b.bx(o.mat ?? "concrete", o.x0, o.y - d * 0.8, z - w / 2, o.x1, o.y, z + w / 2);
}

/** Glass fence with steel posts and rail (fare-gate boundary, balconies, platform edges) */
export function glassFence(b: Builder, x0: number, z0: number, x1: number, z1: number, y: number, h = 1.1, collide = true, y1c?: number) {
  const L = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(L / 1.6));
  b.quad("glass", [x0, y + 0.08, z0], [x1, y + 0.08, z1], [x1, y + h, z1], [x0, y + h, z0], [0, 0, 1, 1]);
  b.beam("chrome", [x0, y + h, z0], [x1, y + h, z1], 0.05, 0.05);
  b.beam("steel", [x0, y + 0.06, z0], [x1, y + 0.06, z1], 0.06, 0.1);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    b.cyl("chrome", x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, 0.025, 0.025, h + 0.02, 6);
  }
  if (collide) b.col(Math.min(x0, x1) - 0.05, y, Math.min(z0, z1) - 0.05, Math.max(x0, x1) + 0.05, y1c ?? y + h + 0.3, Math.max(z0, z1) + 0.05);
}
