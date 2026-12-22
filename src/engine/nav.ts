import type { WorldData } from "./builder";
import { FLOORS, floorIdOfY } from "../world/config";

/* Multi-floor navigation: every floor is rasterised to a 1 m grid from the collider / zone data
   (the same approach as Metamap: "route network generated from floors, walls, obstacles, slopes and lifts"). */
const X0 = -140,
  Z0 = -150,
  W = 305,
  H = 585; // 1 m cells : x ∈ [-140,165], z ∈ [-150,435]
const NF = FLOORS.length;

export interface RoutePoint {
  x: number;
  y: number;
  z: number;
  kind?: "walk" | "stairs" | "escalator" | "lift" | "walkway";
  floor: string;
}
export interface Route {
  points: RoutePoint[];
  dist: number;
  seconds: number;
  steps: string[];
  floors: string[];
}

export class Nav {
  flags: Uint8Array[]; // 1 = walkable, 2 = blocked
  adj = new Map<number, { to: number; cost: number; kind: string; label: string; stepFree: boolean; oneWay?: boolean }[]>();
  constructor(public world: WorldData) {
    this.flags = FLOORS.map(() => new Uint8Array(W * H));
    this.raster();
    this.links();
  }
  idx(f: number, ix: number, iz: number) {
    return f * W * H + iz * W + ix;
  }
  private fidx(y: number) {
    let best = 0,
      d = 1e9;
    FLOORS.forEach((f, i) => {
      const dd = Math.abs(f.y - y);
      if (dd < d) {
        d = dd;
        best = i;
      }
    });
    return best;
  }
  private raster() {
    // walkable floors
    for (const z of this.world.zones) {
      if (z.axis || z.lift || z.kind === "walkway" && false) continue;
      const fi = FLOORS.findIndex((f) => Math.abs(f.y - z.ya) < 0.3);
      if (fi < 0) continue;
      const ix0 = Math.max(0, Math.floor(z.x0 - X0)),
        ix1 = Math.min(W - 1, Math.ceil(z.x1 - X0) - 1),
        iz0 = Math.max(0, Math.floor(z.z0 - Z0)),
        iz1 = Math.min(H - 1, Math.ceil(z.z1 - Z0) - 1);
      const fl = this.flags[fi];
      for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) fl[iz * W + ix] |= 1;
    }
    // blockers
    FLOORS.forEach((f, fi) => {
      const lo = f.y + 0.3,
        hi = f.y + 1.7;
      const fl = this.flags[fi];
      for (const c of this.world.colliders) {
        if (c.y1 <= lo || c.y0 >= hi) continue;
        const [x0, x1, z0, z1] = c.k === 0 ? [c.x0, c.x1, c.z0, c.z1] : [c.cx - c.r, c.cx + c.r, c.cz - c.r, c.cz + c.r];
        const m = 0.45;
        const ix0 = Math.max(0, Math.ceil(x0 - m - X0 - 0.5)),
          ix1 = Math.min(W - 1, Math.floor(x1 + m - X0 - 0.5)),
          iz0 = Math.max(0, Math.ceil(z0 - m - Z0 - 0.5)),
          iz1 = Math.min(H - 1, Math.floor(z1 + m - Z0 - 0.5));
        for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) fl[iz * W + ix] |= 2;
      }
    });
  }
  centerOf(n: number): [number, number] {
    const r = n % (W * H);
    return [(r % W) + X0 + 0.5, Math.floor(r / W) + Z0 + 0.5];
  }
  private cellOf(x: number, z: number): [number, number] {
    return [Math.floor(x - X0), Math.floor(z - Z0)];
  }
  walkable(f: number, ix: number, iz: number) {
    if (ix < 0 || iz < 0 || ix >= W || iz >= H) return false;
    return this.flags[f][iz * W + ix] === 1;
  }
  nearestWalkable(f: number, x: number, z: number, maxR = 6): number {
    const [cx, cz] = this.cellOf(x, z);
    for (let r = 0; r <= maxR; r++) {
      let best = -1,
        bd = 1e9;
      for (let dz = -r; dz <= r; dz++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          if (this.walkable(f, cx + dx, cz + dz)) {
            const d = dx * dx + dz * dz;
            if (d < bd) {
              bd = d;
              best = this.idx(f, cx + dx, cz + dz);
            }
          }
        }
      if (best >= 0) return best;
    }
    return -1;
  }
  private links() {
    const add = (a: number, b: number, cost: number, kind: string, label: string, stepFree: boolean, oneWay: boolean) => {
      let l = this.adj.get(a);
      if (!l) this.adj.set(a, (l = []));
      l.push({ to: b, cost, kind, label, stepFree, oneWay });
    };
    for (const l of this.world.links) {
      const fa = this.fidx(l.a[1]),
        fb = this.fidx(l.b[1]);
      const a = this.nearestWalkable(fa, l.a[0], l.a[2], 3),
        b = this.nearestWalkable(fb, l.b[0], l.b[2], 3);
      if (a < 0 || b < 0) continue;
      const label = `${l.kind}|${FLOORS[fa].id}|${FLOORS[fb].id}`;
      add(a, b, l.cost, l.kind, label, l.stepFree, false);
      if (!l.oneWay) add(b, a, l.cost, l.kind, `${l.kind}|${FLOORS[fb].id}|${FLOORS[fa].id}`, l.stepFree, false);
      else add(b, a, l.cost * 3.2, l.kind, `${l.kind}|${FLOORS[fb].id}|${FLOORS[fa].id}`, false, false); // climbing a moving-down escalator is allowed but slow
    }
  }

  find(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }, stepFree: boolean): Route | null {
    const fa = this.fidx(from.y),
      fb = this.fidx(to.y);
    const s = this.nearestWalkable(fa, from.x, from.z, 8),
      t = this.nearestWalkable(fb, to.x, to.z, 8);
    if (s < 0 || t < 0) return null;
    const N = NF * W * H;
    const g = new Float32Array(N).fill(1e9);
    const prev = new Int32Array(N).fill(-1);
    const via = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const heap: number[] = [];
    const hf: number[] = [];
    const push = (n: number, f: number) => {
      heap.push(n);
      hf.push(f);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (hf[p] <= hf[i]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        [hf[p], hf[i]] = [hf[i], hf[p]];
        i = p;
      }
    };
    const pop = () => {
      const n = heap[0];
      const ln = heap.pop()!,
        lf = hf.pop()!;
      if (heap.length) {
        heap[0] = ln;
        hf[0] = lf;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1,
            r = l + 1;
          let m = i;
          if (l < heap.length && hf[l] < hf[m]) m = l;
          if (r < heap.length && hf[r] < hf[m]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          [hf[m], hf[i]] = [hf[i], hf[m]];
          i = m;
        }
      }
      return n;
    };
    const per = W * H;
    const tx = (t % per) % W,
      tz = Math.floor((t % per) / W);
    const hh = (n: number) => Math.hypot((n % per) % W - tx, Math.floor((n % per) / W) - tz);
    g[s] = 0;
    push(s, hh(s));
    const dirs = [
      [1, 0, 1],
      [-1, 0, 1],
      [0, 1, 1],
      [0, -1, 1],
      [1, 1, 1.4142],
      [1, -1, 1.4142],
      [-1, 1, 1.4142],
      [-1, -1, 1.4142],
    ];
    let found = false;
    while (heap.length) {
      const n = pop();
      if (closed[n]) continue;
      closed[n] = 1;
      if (n === t) {
        found = true;
        break;
      }
      const f = Math.floor(n / per),
        r = n % per,
        ix = r % W,
        iz = Math.floor(r / W);
      const fl = this.flags[f];
      for (const [dx, dz, c] of dirs) {
        const nx = ix + dx,
          nz = iz + dz;
        if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
        if (fl[nz * W + nx] !== 1) continue;
        if (dx && dz && (fl[iz * W + nx] !== 1 || fl[nz * W + ix] !== 1)) continue;
        const m = f * per + nz * W + nx;
        const ng = g[n] + c;
        if (ng < g[m]) {
          g[m] = ng;
          prev[m] = n;
          via[m] = -1;
          push(m, ng + hh(m));
        }
      }
      const al = this.adj.get(n);
      if (al)
        for (let k = 0; k < al.length; k++) {
          const e = al[k];
          if (stepFree && !e.stepFree) continue;
          const ng = g[n] + e.cost;
          if (ng < g[e.to]) {
            g[e.to] = ng;
            prev[e.to] = n;
            via[e.to] = k;
            push(e.to, ng + hh(e.to));
          }
        }
    }
    if (!found) return null;
    // reconstruct
    const seq: number[] = [];
    for (let n = t; n !== -1; n = prev[n]) seq.push(n);
    seq.reverse();
    const pts: RoutePoint[] = [];
    const steps: string[] = [];
    const floors: string[] = [];
    const cell = (n: number): RoutePoint => {
      const f = Math.floor(n / per),
        r = n % per;
      return { x: (r % W) + X0 + 0.5, y: FLOORS[f].y, z: Math.floor(r / W) + Z0 + 0.5, kind: "walk", floor: FLOORS[f].id };
    };
    pts.push({ ...cell(seq[0]), x: from.x, z: from.z, y: from.y });
    for (let i = 1; i < seq.length; i++) {
      const n = seq[i],
        p = seq[i - 1];
      const e = via[n] >= 0 ? this.adj.get(p)![via[n]] : undefined;
      if (e) {
        const [kind, fa, fb] = e.label.split("|");
        const a = cell(p),
          b = cell(n);
        pts.push({ ...a, kind: "walk" });
        pts.push({ ...b, kind: kind as RoutePoint["kind"] });
        steps.push(`Take the ${kind === "lift" ? "elevator" : kind} from ${fa} to ${fb}`);
        floors.push(fb);
      } else pts.push(cell(n));
    }
    pts[pts.length - 1] = { ...pts[pts.length - 1], x: to.x, z: to.z, y: to.y };
    // string-pull within floors
    const out: RoutePoint[] = [pts[0]];
    let anchor = 0;
    for (let i = 1; i < pts.length; i++) {
      const cur = pts[i];
      const a = pts[anchor];
      const lastOfRun = i === pts.length - 1 || pts[i + 1].floor !== cur.floor || pts[i + 1].kind !== "walk" || cur.kind !== "walk";
      if (cur.kind !== "walk" || a.floor !== cur.floor) {
        if (i - 1 > anchor) out.push(pts[i - 1]);
        out.push(cur);
        anchor = i;
        continue;
      }
      if (lastOfRun || !this.los(a, pts[i + 1])) {
        if (i !== anchor) out.push(cur);
        anchor = i;
      }
    }
    let dist = 0;
    for (let i = 1; i < out.length; i++) dist += Math.hypot(out[i].x - out[i - 1].x, out[i].z - out[i - 1].z, (out[i].y - out[i - 1].y) * 0.5);
    // dedupe steps
    const uniq = steps.filter((s, i) => s !== steps[i - 1]);
    return { points: out, dist, seconds: dist / 1.25 + steps.length * 8, steps: uniq, floors: Array.from(new Set([FLOORS[fa].id, ...floors])) };
  }
  private los(a: RoutePoint, b: RoutePoint) {
    const f = this.fidx(a.y);
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const [ix, iz] = this.cellOf(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t);
      if (!this.walkable(f, ix, iz)) return false;
    }
    return true;
  }
}
export { floorIdOfY };
