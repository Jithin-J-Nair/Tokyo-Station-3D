import type { Collider, WorldData, Zone, LiftState } from "./builder";
import { floorIdOfY } from "../world/config";

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  lift: LiftState | null;
  zone: Zone | null;
  moving: boolean;
  speedNow: number;
  floor: string;
  phase: number;
  conveying: boolean;
}
export const newPlayer = (): PlayerState => ({ x: -112, y: 0, z: 0, yaw: -Math.PI / 2, pitch: 0, lift: null, zone: null, moving: false, speedNow: 0, floor: "1F", phase: 0, conveying: false });

const R = 0.34;
const CELL = 8;
const key = (ix: number, iz: number) => (ix + 4096) * 8192 + (iz + 4096);

export function zoneY(z: Zone, x: number, zz: number) {
  if (z.lift) return z.lift.curY;
  if (!z.axis || z.ya === z.yb) return z.ya;
  const t = z.axis === "x" ? (x - z.x0) / (z.x1 - z.x0) : (zz - z.z0) / (z.z1 - z.z0);
  return z.ya + (z.yb - z.ya) * Math.max(0, Math.min(1, t));
}

export class Physics {
  grid = new Map<number, Collider[]>();
  zgrid = new Map<number, Zone[]>();
  constructor(public world: WorldData) {
    for (const c of world.colliders) {
      const [x0, x1, z0, z1] = c.k === 0 ? [c.x0, c.x1, c.z0, c.z1] : [c.cx - c.r, c.cx + c.r, c.cz - c.r, c.cz + c.r];
      for (let ix = Math.floor(x0 / CELL); ix <= Math.floor(x1 / CELL); ix++)
        for (let iz = Math.floor(z0 / CELL); iz <= Math.floor(z1 / CELL); iz++) {
          const k = key(ix, iz);
          let a = this.grid.get(k);
          if (!a) this.grid.set(k, (a = []));
          a.push(c);
        }
    }
    const ZC = 16;
    for (const z of world.zones) {
      for (let ix = Math.floor(z.x0 / ZC); ix <= Math.floor(z.x1 / ZC); ix++)
        for (let iz = Math.floor(z.z0 / ZC); iz <= Math.floor(z.z1 / ZC); iz++) {
          const k = key(ix, iz);
          let a = this.zgrid.get(k);
          if (!a) this.zgrid.set(k, (a = []));
          a.push(z);
        }
    }
  }

  near(x: number, z: number): Collider[] {
    return this.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? [];
  }

  ground(x: number, z: number, py: number, lift: LiftState | null): { y: number; zone: Zone } | null {
    const list = this.zgrid.get(key(Math.floor(x / 16), Math.floor(z / 16)));
    if (!list) return null;
    let best: { y: number; zone: Zone } | null = null;
    for (const zn of list) {
      if (x < zn.x0 || x > zn.x1 || z < zn.z0 || z > zn.z1) continue;
      const y = zoneY(zn, x, z);
      if (lift && zn.lift === lift) return { y, zone: zn };
      if (zn.lift && !(Math.abs(zn.lift.curY - py) < 0.7 && zn.lift.door > 0.5)) continue;
      if (y > py + 0.7 || y < py - 1.5) continue;
      if (!best || y > best.y) best = { y, zone: zn };
    }
    return best;
  }

  resolve(x: number, z: number, y: number): [number, number] {
    const lo = y + 0.3,
      hi = y + 1.7;
    for (let it = 0; it < 3; it++) {
      let moved = false;
      const ix0 = Math.floor((x - R) / CELL),
        ix1 = Math.floor((x + R) / CELL),
        iz0 = Math.floor((z - R) / CELL),
        iz1 = Math.floor((z + R) / CELL);
      for (let ix = ix0; ix <= ix1; ix++)
        for (let iz = iz0; iz <= iz1; iz++) {
          const l = this.grid.get(key(ix, iz));
          if (!l) continue;
          for (const c of l) {
            if (c.y1 <= lo || c.y0 >= hi) continue;
            if (c.k === 0) {
              if (c.active && !c.active()) continue;
              const cx = Math.max(c.x0, Math.min(x, c.x1)),
                cz = Math.max(c.z0, Math.min(z, c.z1));
              const dx = x - cx,
                dz = z - cz;
              const d2 = dx * dx + dz * dz;
              if (d2 < R * R) {
                if (d2 > 1e-9) {
                  const d = Math.sqrt(d2);
                  x += (dx / d) * (R - d);
                  z += (dz / d) * (R - d);
                } else {
                  const l1 = x - c.x0 + R,
                    r1 = c.x1 - x + R,
                    t1 = z - c.z0 + R,
                    b1 = c.z1 - z + R;
                  const m = Math.min(l1, r1, t1, b1);
                  if (m === l1) x -= l1;
                  else if (m === r1) x += r1;
                  else if (m === t1) z -= t1;
                  else z += b1;
                }
                moved = true;
              }
            } else {
              const dx = x - c.cx,
                dz = z - c.cz;
              const d = Math.hypot(dx, dz);
              if (d < R + c.r) {
                const k = d > 1e-6 ? (R + c.r - d) / d : 0;
                if (d > 1e-6) {
                  x += dx * k;
                  z += dz * k;
                } else x += R + c.r;
                moved = true;
              }
            }
          }
        }
      if (!moved) break;
    }
    return [x, z];
  }

  blockedPoint(x: number, y: number, z: number): boolean {
    const l = this.near(x, z);
    for (const c of l) {
      if (c.y1 <= y - 0.1 || c.y0 >= y + 0.1) continue;
      if (c.k === 0) {
        if (c.active && !c.active()) continue;
        if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) return true;
      } else if (Math.hypot(x - c.cx, z - c.cz) < c.r) return true;
    }
    return false;
  }

  step(p: PlayerState, dt: number, mx: number, mz: number, speed: number) {
    // conveyor
    let cvx = 0,
      cvz = 0;
    p.conveying = false;
    if (p.zone?.convey) {
      cvx = p.zone.convey[0];
      cvz = p.zone.convey[1];
      p.conveying = true;
    }
    const dx = mx * speed * dt + cvx * dt,
      dz = mz * speed * dt + cvz * dt;
    const len = Math.hypot(dx, dz);
    const n = Math.max(1, Math.ceil(len / 0.2));
    const sx = dx / n,
      sz = dz / n;
    let g: { y: number; zone: Zone } | null = null;
    for (let i = 0; i < n; i++) {
      const tryMove = (ax: number, az: number) => {
        const [rx, rz] = this.resolve(p.x + ax, p.z + az, p.y);
        const gg = this.ground(rx, rz, p.y, p.lift);
        if (gg) {
          p.x = rx;
          p.z = rz;
          g = gg;
          const dy = gg.y - p.y;
          p.y = gg.zone.lift ? gg.y : p.y + Math.max(-0.4, Math.min(0.4, dy));
          p.zone = gg.zone;
          p.lift = gg.zone.lift ?? null;
          return true;
        }
        return false;
      };
      if (!tryMove(sx, sz)) if (!tryMove(sx, 0)) tryMove(0, sz);
    }
    if (!g) {
      const gg = this.ground(p.x, p.z, p.y, p.lift);
      if (gg) {
        p.zone = gg.zone;
        p.lift = gg.zone.lift ?? null;
        p.y = gg.zone.lift ? gg.y : p.y + Math.max(-0.4, Math.min(0.4, gg.y - p.y));
      }
    }
    p.floor = floorIdOfY(p.y);
    p.moving = Math.hypot(mx, mz) > 0.01;
    p.speedNow = p.moving ? speed : 0;
  }
}

/* ---------------- lifts ---------------- */
export function updateLifts(world: WorldData, dt: number) {
  for (const L of world.lifts) {
    switch (L.phase) {
      case "idle":
        if (L.queue.length) {
          L.targetY = L.queue.shift()!;
          if (Math.abs(L.targetY - L.curY) < 0.02) {
            L.phase = "opening";
          } else L.phase = "closing";
        }
        break;
      case "closing":
        L.door = Math.max(0, L.door - dt / 1.3);
        if (L.door <= 0) L.phase = "moving";
        break;
      case "moving": {
        const d = L.targetY - L.curY;
        const dir = Math.sign(d);
        const ad = Math.abs(d);
        const v = Math.min(4.2, 0.6 + Math.sqrt(2 * 1.6 * ad));
        const mv = Math.min(ad, v * dt);
        L.curY += dir * mv;
        if (ad - mv < 0.005) {
          L.curY = L.targetY;
          L.phase = "opening";
        }
        break;
      }
      case "opening":
        L.door = Math.min(1, L.door + dt / 1.3);
        if (L.door >= 1) {
          L.phase = "idle";
          L.timer = 0;
        }
        break;
    }
  }
}
export function callLift(L: LiftState, y: number) {
  if (L.phase === "idle" && Math.abs(L.curY - y) < 0.02 && L.door > 0.99) return;
  if (!L.queue.includes(y) && !(L.phase !== "idle" && Math.abs(L.targetY - y) < 0.02)) L.queue.push(y);
}
