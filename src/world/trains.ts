import * as THREE from "three";
import { Builder, newWorld } from "../engine/builder";
import { registerMaterial } from "../engine/materials";
import { TRAINS, type TrainSpec } from "./config";

/* Procedural rolling stock: lofted car bodies (rounded roof, tumblehome, long Shinkansen
   noses), livery textures, bogies, roof equipment, pantographs, lights. */

function liveryCanvas(spec: TrainSpec) {
  const W = 2048,
    H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!;
  const e = document.createElement("canvas");
  e.width = W;
  e.height = H;
  const ex = e.getContext("2d")!;
  ex.fillStyle = "#000";
  ex.fillRect(0, 0, W, H);
  // roof
  x.fillStyle = spec.roof;
  x.fillRect(0, 0, W, H * 0.1);
  // body
  const g = x.createLinearGradient(0, H * 0.1, 0, H * 0.9);
  g.addColorStop(0, shadeHex(spec.body, 0.06));
  g.addColorStop(1, shadeHex(spec.body, -0.08));
  x.fillStyle = g;
  x.fillRect(0, H * 0.1, W, H * 0.8);
  // skirt
  x.fillStyle = "#3a3d42";
  x.fillRect(0, H * 0.9, W, H * 0.1);
  // livery stripes
  const stripe = (y0: number, y1: number, col: string) => {
    x.fillStyle = col;
    x.fillRect(0, H * y0, W, H * (y1 - y0));
  };
  if (spec.shin) {
    if (spec.id === "n700s") {
      stripe(0.62, 0.68, spec.stripe);
      stripe(0.08, 0.12, spec.stripe);
    } else if (spec.id === "e5") {
      x.fillStyle = "#f4f4f4";
      x.fillRect(0, H * 0.1, W, H * 0.2);
      stripe(0.62, 0.7, spec.stripe);
    } else if (spec.id === "e6") {
      stripe(0.62, 0.66, "#f2f2f2");
      stripe(0.1, 0.2, "#f2f2f2");
    } else if (spec.id === "e7") {
      stripe(0.64, 0.7, spec.stripe);
      stripe(0.7, 0.72, spec.stripe2 ?? "#244");
    } else if (spec.id === "nex") {
      stripe(0.2, 0.36, "#222");
      stripe(0.64, 0.7, spec.stripe);
    }
  } else {
    stripe(0.62, 0.7, spec.stripe);
    if (spec.stripe2) stripe(0.7, 0.75, spec.stripe2);
    stripe(0.1, 0.13, spec.stripe);
  }
  // windows & doors
  const car = W;
  const win = (u0: number, u1: number, v0: number, v1: number) => {
    const gg = x.createLinearGradient(0, H * v0, 0, H * v1);
    gg.addColorStop(0, "#27384a");
    gg.addColorStop(0.5, "#3c5a78");
    gg.addColorStop(1, "#1d2a38");
    x.fillStyle = gg;
    x.beginPath();
    x.roundRect(u0 * car, H * v0, (u1 - u0) * car, H * (v1 - v0), 10);
    x.fill();
    x.strokeStyle = "rgba(10,12,16,.7)";
    x.lineWidth = 3;
    x.stroke();
    ex.fillStyle = "#ffe9b0";
    ex.fillRect(u0 * car + 4, H * v0 + 4, (u1 - u0) * car - 8, H * (v1 - v0) - 8);
  };
  if (spec.shin) {
    const n = 13;
    for (let i = 0; i < n; i++) {
      const u = 0.17 + (i * 0.66) / (n - 1);
      win(u - 0.017, u + 0.017, 0.2, 0.4);
    }
    for (const u of [0.09, 0.91]) {
      x.fillStyle = shadeHex(spec.body, -0.12);
      x.fillRect((u - 0.03) * car, H * 0.2, 0.06 * car, H * 0.68);
      win(u - 0.018, u + 0.018, 0.15, 0.46);
    }
  } else {
    const doors = [0.12, 0.38, 0.62, 0.88];
    for (const u of doors) {
      x.fillStyle = shadeHex(spec.body, -0.1);
      x.fillRect((u - 0.035) * car, H * 0.13, 0.07 * car, H * 0.77);
      win(u - 0.026, u - 0.003, 0.17, 0.45);
      win(u + 0.003, u + 0.026, 0.17, 0.45);
      x.fillStyle = "rgba(0,0,0,.6)";
      x.fillRect(u * car - 1.5, H * 0.13, 3, H * 0.77);
      x.fillStyle = spec.stripe;
      x.fillRect((u - 0.035) * car, H * 0.62, 0.07 * car, H * 0.08);
    }
    for (let k = 0; k < 3; k++) {
      const u0 = doors[k] + 0.045,
        u1 = doors[k + 1] - 0.045;
      const n = 2;
      for (let i = 0; i < n; i++) {
        const w = (u1 - u0) / n;
        win(u0 + i * w + 0.006, u0 + (i + 1) * w - 0.006, 0.18, 0.44);
      }
    }
  }
  // clamp-edge columns for nose colour
  x.fillStyle = spec.body;
  x.fillRect(0, H * 0.1, 3, H * 0.8);
  x.fillRect(W - 3, H * 0.1, 3, H * 0.8);
  return { c, e };
}
function shadeHex(hex: string, amt: number) {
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

function profile(W: number, H: number) {
  const hs = H * 0.85;
  const pts: [number, number][] = [[-W / 2, 0], [-W / 2, hs * 0.5]];
  const K = 12;
  for (let k = 0; k <= K; k++) {
    const a = Math.PI - (k / K) * Math.PI;
    pts.push([Math.cos(a) * (W / 2), hs + Math.sin(a) * (H - hs)]);
  }
  pts.push([W / 2, hs * 0.5], [W / 2, 0]);
  return pts;
}

function carGeo(spec: TrainSpec, noseF: boolean, noseB: boolean) {
  const L = spec.len,
    W = spec.w,
    H = spec.h - 0.45;
  const prof = profile(W, H);
  const secs: { z: number; sw: number; sh: number; u: number }[] = [];
  const nN = spec.shin ? 16 : 3;
  if (noseB) {
    for (let k = nN; k >= 1; k--) {
      const t = Math.min(0.985, k / nN);
      secs.push(noseSec(spec, t, -1));
    }
  }
  secs.push({ z: -L / 2, sw: 1, sh: 1, u: 0 });
  secs.push({ z: L / 2, sw: 1, sh: 1, u: 1 });
  if (noseF) {
    for (let k = 1; k <= nN; k++) {
      const t = Math.min(0.985, k / nN);
      secs.push(noseSec(spec, t, 1));
    }
  }
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  const np = prof.length;
  for (const s of secs) {
    for (const [px, py] of prof) {
      pos.push(px * s.sw, py * s.sh, s.z);
      uv.push(s.u, py <= H * 0.85 ? 0.1 + (0.8 * py) / (H * 0.85) : 0.9 + (0.1 * (py - H * 0.85)) / (H * 0.15));
    }
  }
  // remap v: skirt at bottom, roof at top   v = 0.1 + y/H*0.8 (canvas flipY handled by flipY=true default)
  for (let i = 0; i < secs.length - 1; i++)
    for (let j = 0; j < np - 1; j++) {
      const a = i * np + j,
        b = a + 1,
        c = a + np,
        d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  // flip winding if needed: profile runs left→right over the roof => normal outward with (a,c,b)
  // end caps
  const capStart = pos.length / 3;
  const cap = (s: (typeof secs)[number], dir: number) => {
    const base = pos.length / 3;
    let cx = 0,
      cy = 0;
    for (const [px, py] of prof) {
      pos.push(px * s.sw, py * s.sh, s.z);
      uv.push(dir > 0 ? 1 : 0, 0.5);
      cx += px * s.sw;
      cy += py * s.sh;
    }
    pos.push(cx / np, cy / np, s.z);
    uv.push(dir > 0 ? 1 : 0, 0.5);
    for (let j = 0; j < np; j++) {
      const jn = (j + 1) % np;
      if (dir > 0) idx.push(base + np, base + jn, base + j);
      else idx.push(base + np, base + j, base + jn);
    }
  };
  void capStart;
  cap(secs[0], -1);
  cap(secs[secs.length - 1], 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function noseSec(spec: TrainSpec, t: number, dir: number) {
  const L = spec.len;
  if (spec.shin) {
    const sw = Math.pow(1 - Math.pow(t, 2.3), 0.75);
    const sh = 1 - 0.58 * Math.pow(t, 1.7);
    return { z: dir * (L / 2 + t * spec.nose), sw: Math.max(0.03, sw), sh: Math.max(0.1, sh), u: dir > 0 ? 1 : 0 };
  }
  return { z: dir * (L / 2 + t * spec.nose), sw: 1 - 0.1 * t, sh: 1 - 0.06 * t, u: dir > 0 ? 1 : 0 };
}

const cache = new Map<string, THREE.Group>();

/** Returns a train group centred on z=0, rails at y=0 (add 7.17 for track level), +Z = front */
export function buildTrain(id: string): THREE.Group {
  if (cache.has(id)) return cache.get(id)!.clone();
  const spec = TRAINS[id];
  const { c, e } = liveryCanvas(spec);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.wrapS = THREE.ClampToEdgeWrapping;
  const emi = new THREE.CanvasTexture(e);
  emi.colorSpace = THREE.SRGBColorSpace;
  emi.wrapS = THREE.ClampToEdgeWrapping;
  registerMaterial(
    `livery:${id}`,
    new THREE.MeshStandardMaterial({ map, roughness: 0.38, metalness: 0.45, envMapIntensity: 1.5, emissiveMap: emi, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.28 })
  );
  const w = newWorld();
  const b = new Builder(w);
  b.chunk = 1e6;
  b.layer = "TRAIN";
  const gap = 0.35;
  const n = spec.cars;
  const total = n * spec.len + (n - 1) * gap;
  const H = spec.h - 0.45;
  for (let k = 0; k < n; k++) {
    const z = -total / 2 + spec.len / 2 + k * (spec.len + gap);
    const g = carGeo(spec, k === n - 1, k === 0);
    b.geo(`livery:${id}`, g, 0, 0.45, z);
    // underframe + bogies
    b.rbox("#2a2c30", 0, 0.28, z, spec.w - 0.5, 0.45, spec.len - 3.5, 0.06);
    for (const bz of [-spec.len * 0.3, spec.len * 0.3]) {
      b.rbox("#1c1d20", 0, 0.28, z + bz, spec.w - 0.9, 0.2, 2.6, 0.04);
      for (const wz of [-0.9, 0.9]) for (const sx of [-1, 1]) {
        b.cylX("#121314", sx * 0.75, 0.46, z + bz + wz, 0.46, 0.14, 12);
        b.cylX("steel", sx * 0.75, 0.46, z + bz + wz, 0.26, 0.16, 8);
      }
      b.rbox("#1c1d20", 0, 0.5, z + bz, 1.9, 0.12, 0.3, 0.02);
    }
    // roof equipment
    if (!spec.shin) {
      for (const az of [-5.5, 5.5]) {
        b.rbox("#b4b8bc", 0, 0.45 + H + 0.12, z + az, 1.4, 0.26, 3.0, 0.05);
        b.rbox("#8a8e92", 0, 0.45 + H + 0.27, z + az, 1.2, 0.05, 2.8, 0.02);
      }
      if (k % 2 === 1) pantograph(b, 0.45 + H, z, 1.2);
    } else {
      if (k % 2 === 0 && k > 0 && k < n - 1) pantograph(b, 0.45 + H * 0.97, z, 0.8);
      b.rbox(spec.roof, 0, 0.45 + H + 0.03, z, 1.2, 0.08, spec.len - 2, 0.03);
    }
    // gangway between cars
    if (k < n - 1) b.rbox("#26282c", 0, 0.45 + H * 0.45, z + spec.len / 2 + gap / 2, spec.w * 0.84, H * 0.85, gap + 0.15, 0.05);
  }
  // lights, windshield
  const zf = total / 2 + spec.nose,
    zb = -total / 2 - spec.nose;
  const hy = 0.45 + H * (spec.shin ? 0.28 : 0.3);
  const sf = spec.shin ? 0.3 : 0.9;
  for (const sx of [-1, 1]) {
    b.box("*#fff6d8", sx * spec.w * 0.3 * sf, hy, zf - (spec.shin ? 0.9 : 0.0) + 0.02, 0.28, 0.14, 0.08);
    b.box("*#ff2a2a", sx * spec.w * 0.3 * sf, hy, zb + (spec.shin ? 0.9 : 0.0) - 0.02, 0.22, 0.12, 0.08);
  }
  if (!spec.shin) {
    for (const [zz, ds] of [[zf, 1], [zb, -1]] as [number, number][]) {
      b.quad("#0e1820:0.15:0.7", [-spec.w * 0.4 * 0.9, 0.45 + H * 0.5, zz + 0.01 * ds], [spec.w * 0.4 * 0.9, 0.45 + H * 0.5, zz + 0.01 * ds], [spec.w * 0.4 * 0.9, 0.45 + H * 0.84, zz + 0.01 * ds], [-spec.w * 0.4 * 0.9, 0.45 + H * 0.84, zz + 0.01 * ds], [0, 0, 1, 1]);
      void ds;
    }
  } else {
    // cab windshield wedge near the nose
    for (const [dz, ds] of [[total / 2 + spec.nose * 0.25, 1], [-total / 2 - spec.nose * 0.25, -1]] as [number, number][]) {
      const t = 0.25;
      const sw = Math.pow(1 - Math.pow(t, 2.3), 0.75) * spec.w * 0.36,
        sh = 1 - 0.58 * Math.pow(t, 1.7);
      b.quad("#0e1820:0.12:0.8", [-sw * ds, 0.45 + H * sh * 0.62, dz], [sw * ds, 0.45 + H * sh * 0.62, dz], [sw * ds * 0.85, 0.45 + H * sh * 0.95, dz - 0.4 * ds], [-sw * ds * 0.85, 0.45 + H * sh * 0.95, dz - 0.4 * ds], [0, 0, 1, 1]);
    }
  }
  const groups = b.build();
  const root = new THREE.Group();
  groups.forEach((g) => root.add(g));
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.matrixAutoUpdate = true;
    }
  });
  cache.set(id, root);
  return root.clone();
}
function pantograph(b: Builder, y: number, z: number, wd: number) {
  b.rbox("#222", 0, y + 0.1, z, wd, 0.1, 2.2, 0.02);
  b.beam("steelDark", [0, y + 0.15, z - 0.7], [0, y + 0.95, z], 0.06);
  b.beam("steelDark", [0, y + 0.15, z + 0.7], [0, y + 0.95, z], 0.06);
  b.rbox("steelDark", 0, y + 1.0, z, wd * 1.1, 0.04, 0.12, 0.01);
}
