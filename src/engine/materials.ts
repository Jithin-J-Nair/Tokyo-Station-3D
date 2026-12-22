import * as THREE from "three";
import { getTex, signAtlas, posterAtlas, bigAtlas } from "./textures";

interface Def {
  tex?: string;
  color?: string;
  r?: number;
  m?: number;
  ns?: number; // normal scale
  op?: number;
  double?: boolean;
  emissive?: string;
  ei?: number;
  lit?: "lamp" | "window" | "sign";
  noShadow?: boolean;
  env?: number;
}

const D: Record<string, Def> = {
  brick: { tex: "brick", r: 1, ns: 1.4 },
  stone: { tex: "stone", r: 0.85, ns: 1 },
  slate: { tex: "slate", r: 0.55, m: 0.1, ns: 1.2 },
  copper: { tex: "copper", r: 0.55, m: 0.35, ns: 1 },
  marble: { tex: "marble", r: 1, env: 1.3 },
  floorTile: { tex: "floorTile", r: 1, ns: 0.8, env: 1.1 },
  granite: { tex: "granite", r: 1, env: 1.2 },
  terrazzo: { tex: "terrazzo", r: 1, env: 1.0 },
  platformTile: { tex: "platformTile", r: 0.8, ns: 1 },
  tactile: { tex: "tactile", r: 0.6, ns: 1.5 },
  concrete: { tex: "concrete", r: 0.95, ns: 1 },
  plaster: { tex: "plaster", r: 0.9, ns: 0.4 },
  wallTile: { tex: "wallTile", r: 1, ns: 0.8, env: 1.2 },
  panel: { tex: "panel", r: 1, m: 0.55, ns: 1, env: 1.2 },
  ceilingGrid: { tex: "ceilingGrid", r: 0.9, ns: 0.6 },
  ceilingDark: { tex: "ceilingDark", r: 0.5, m: 0.4, ns: 1 },
  wood: { tex: "wood", r: 1, ns: 0.7 },
  darkWood: { tex: "darkWood", r: 0.5 },
  carpet: { tex: "carpet", r: 1, ns: 0.8 },
  trackbed: { tex: "trackbed", r: 0.95, ns: 2 },
  asphalt: { tex: "asphalt", r: 0.85, ns: 0.8 },
  zebra: { tex: "zebra", r: 0.85 },
  pavers: { tex: "pavers", r: 0.8, ns: 1.2 },
  grass: { tex: "grass", r: 1 },
  foliage: { tex: "foliage", r: 0.9, ns: 1, double: true },
  towerA: { tex: "towerA", r: 1, m: 0.35, lit: "window", ei: 1, env: 1.4 },
  towerB: { tex: "towerB", r: 1, m: 0.35, lit: "window", ei: 1, env: 1.4 },
  towerC: { tex: "towerC", r: 1, m: 0.25, lit: "window", ei: 1, env: 1.2 },
  towerD: { tex: "towerD", r: 1, m: 0.4, lit: "window", ei: 1, env: 1.4 },
  glass: { color: "#cfe6f2", op: 0.2, r: 0.03, m: 0.1, noShadow: true, double: true, env: 1.8 },
  glassDark: { color: "#31424d", op: 0.5, r: 0.05, m: 0.3, noShadow: true, double: true, env: 1.8 },
  glassRoof: { color: "#f4f8fb", op: 0.55, r: 0.2, m: 0.0, noShadow: true, double: true, env: 1.4 },
  roofMetal: { color: "#aeb4ba", r: 0.5, m: 0.55, double: true, env: 1.2 },
  steel: { color: "#cdd2d6", r: 0.38, m: 0.6, env: 1.3 },
  steelDark: { color: "#464b52", r: 0.45, m: 0.65, env: 1.2 },
  chrome: { color: "#eef0f3", r: 0.12, m: 1, env: 1.5 },
  brass: { color: "#c8a24c", r: 0.3, m: 0.9, env: 1.4 },
  paintWhite: { color: "#f3f2ee", r: 0.55 },
  paintGreen: { color: "#1f6b46", r: 0.5 },
  paintBlue: { color: "#1b4b9a", r: 0.5 },
  paintRed: { color: "#c1272d", r: 0.5 },
  paintYellow: { color: "#f2c200", r: 0.55 },
  black: { color: "#0d0d0e", r: 0.7 },
  rubber: { color: "#18181a", r: 0.9 },
  lamp: { color: "#ffffff", emissive: "#fff6e2", ei: 2.2, lit: "lamp", noShadow: true },
  lampWarm: { color: "#ffe2b0", emissive: "#ffc77a", ei: 2.2, lit: "lamp", noShadow: true },
  lampCool: { color: "#e8f4ff", emissive: "#cfe8ff", ei: 2.4, lit: "lamp", noShadow: true },
  exitGreen: { color: "#1fbf5b", emissive: "#2ee86f", ei: 2.4, lit: "sign", noShadow: true },
  signBlue: { color: "#17409a", r: 0.5, emissive: "#17409a", ei: 0.35, lit: "sign" },
  signYellow: { color: "#f6c700", r: 0.5, emissive: "#f6c700", ei: 0.35, lit: "sign" },
  signWhite: { color: "#f7f7f5", r: 0.5, emissive: "#ffffff", ei: 0.5, lit: "sign" },
  displayLed: { color: "#111", emissive: "#ff8a1f", ei: 2.2, lit: "sign", noShadow: true },
};

const cache = new Map<string, THREE.Material>();
const litMats: { mat: THREE.MeshStandardMaterial; base: number; kind: "lamp" | "window" | "sign" }[] = [];
const atlasMats = new Map<string, THREE.Material>();
export const noShadowKeys = new Set<string>(["pool"]);
for (const k in D) if (D[k].noShadow) noShadowKeys.add(k);

let poolTex: THREE.CanvasTexture | undefined;
function pool() {
  if (poolTex) return poolTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,238,205,0.55)");
  g.addColorStop(0.5, "rgba(255,230,190,0.2)");
  g.addColorStop(1, "rgba(255,225,180,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  poolTex = new THREE.CanvasTexture(c);
  poolTex.colorSpace = THREE.SRGBColorSpace;
  return poolTex;
}

function make(key: string): THREE.Material {
  if (key === "pool") {
    return new THREE.MeshBasicMaterial({
      map: pool(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }
  if (key === "shadowDecal") {
    return new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }
  if (atlasMats.has(key)) return atlasMats.get(key)!;
  // dynamic colour keys:  "#rrggbb[:rough[:metal]]"  or "*#rrggbb" (emissive)
  if (key[0] === "#" || key[0] === "*") {
    const emi = key[0] === "*";
    const [hex, r, m] = (emi ? key.slice(1) : key).split(":");
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: r ? parseFloat(r) : 0.6,
      metalness: m ? parseFloat(m) : 0,
      emissive: emi ? hex : "#000",
      emissiveIntensity: emi ? 1.6 : 0,
    });
    if (emi) litMats.push({ mat, base: 1.6, kind: "lamp" });
    return mat;
  }
  const d = D[key];
  if (!d) {
    console.warn("unknown material", key);
    return new THREE.MeshStandardMaterial({ color: "#ff00ff" });
  }
  const t = d.tex ? getTex(d.tex) : undefined;
  const mat = new THREE.MeshStandardMaterial({
    color: d.color ?? "#ffffff",
    map: t?.map,
    normalMap: t?.normal,
    roughnessMap: t?.rough,
    roughness: d.r ?? 0.7,
    metalness: d.m ?? 0,
    transparent: d.op !== undefined,
    opacity: d.op ?? 1,
    side: d.double ? THREE.DoubleSide : THREE.FrontSide,
    envMapIntensity: d.env ?? 1,
  });
  if (t?.normal) mat.normalScale.set(d.ns ?? 1, d.ns ?? 1);
  if (d.op !== undefined) mat.depthWrite = d.op > 0.8;
  if (d.lit === "window" && t?.emissive) {
    mat.emissiveMap = t.emissive;
    mat.emissive = new THREE.Color("#ffffff");
    mat.emissiveIntensity = 0;
    litMats.push({ mat, base: d.ei ?? 1, kind: "window" });
  } else if (d.emissive) {
    mat.emissive = new THREE.Color(d.emissive);
    mat.emissiveIntensity = d.ei ?? 1;
    if (d.lit) litMats.push({ mat, base: d.ei ?? 1, kind: d.lit });
  }
  return mat;
}

export function getMaterial(key: string): THREE.Material {
  let m = cache.get(key);
  if (!m) {
    m = make(key);
    cache.set(key, m);
  }
  return m;
}

export function registerMaterial(key: string, m: THREE.Material) {
  cache.set(key, m);
}

export function finalizeAtlases() {
  for (const a of [signAtlas, posterAtlas, bigAtlas]) {
    a.textures().forEach((tex, key) => {
      if (atlasMats.has(key)) return;
      const isEmissive = a.emissive;
      const m = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.55,
        emissive: isEmissive ? new THREE.Color("#ffffff") : new THREE.Color("#000000"),
        emissiveMap: isEmissive ? tex : null,
        emissiveIntensity: isEmissive ? 0.75 : 0,
      });
      atlasMats.set(key, m);
      cache.set(key, m);
      if (isEmissive) litMats.push({ mat: m, base: 0.75, kind: "sign" });
    });
  }
}

/** night: 0 = bright day, 1 = deep night */
export function applyTimeOfDay(night: number) {
  for (const l of litMats) {
    if (l.kind === "window") l.mat.emissiveIntensity = l.base * Math.pow(night, 1.2) * 1.6;
    else if (l.kind === "lamp") l.mat.emissiveIntensity = l.base * (0.9 + night * 0.9);
    else l.mat.emissiveIntensity = l.base * (0.8 + night * 0.9);
  }
}
