/* Layout constants – derived from the public JR-East / Tokyo Station floor data.
   Coordinate system: +X east (Yaesu side), −X west (Marunouchi side), −Z north, +Z south, +Y up. 1 unit = 1 m. */

export interface Floor {
  id: string;
  y: number;
  ceil: number;
  name: string;
  short: string;
  color: string;
}

export const FLOORS: Floor[] = [
  { id: "B5", y: -23, ceil: -17.2, name: "Sōbu Rapid / Yokosuka Line platforms", short: "Sōbu · Yokosuka", color: "#1e6fd9" },
  { id: "B4", y: -17, ceil: -11.4, name: "Keiyō Line platforms", short: "Keiyō Line", color: "#d3262e" },
  { id: "B2", y: -10, ceil: -5.8, name: "Tokyo Metro Marunouchi Line", short: "Metro Marunouchi", color: "#f62e36" },
  { id: "B1", y: -5, ceil: -0.8, name: "Gransta · Ichibangai underground mall", short: "Gransta / Mall", color: "#e0932a" },
  { id: "1F", y: 0, ceil: 6.4, name: "Main concourse · ticket gates", short: "Concourse", color: "#2fa05a" },
  { id: "2F", y: 8, ceil: 17, name: "JR & Shinkansen platforms 1–23", short: "Platforms", color: "#7b52c8" },
  { id: "3F", y: 14.5, ceil: 20.5, name: "Hotel gallery · dome terraces", short: "Hotel / Dome", color: "#b0486a" },
];

export const floorById = (id: string) => FLOORS.find((f) => f.id === id)!;
export const floorIndex = (id: string) => FLOORS.findIndex((f) => f.id === id);
export function floorIdOfY(y: number): string {
  let best = FLOORS[0],
    d = 1e9;
  for (const f of FLOORS) {
    const dd = Math.abs(f.y - y);
    if (dd < d) {
      d = dd;
      best = f;
    }
  }
  return best.id;
}

export const Y_B5 = -23,
  Y_B4 = -17,
  Y_B2 = -10,
  Y_B1 = -5,
  Y_1F = 0,
  Y_2F = 8,
  Y_3F = 14.5;

/** island platform centres, west → east */
export const ISL = Array.from({ length: 10 }, (_, i) => -50 + 18 * i);
export const PLAT_NUM: [number, number][] = [
  [1, 2],
  [3, 4],
  [5, 6],
  [7, 8],
  [9, 10],
  [20, 21],
  [22, 23],
  [14, 15],
  [16, 17],
  [18, 19],
];
export const ISL_W = 10;
export const PLAT_Z0 = -140,
  PLAT_Z1 = 140;
/** stair / escalator core centres along each island (Z) */
export const CORE_Z = [-104, -40, 40, 104];
export const LIFT_Z = [-64, 64];

export const HALL = { x0: -66, x1: 124, z0: -140, z1: 140 };
export const BLD = { x0: -92, x1: -66, z0: -165, z1: 165 }; // Marunouchi brick building

export interface TrainSpec {
  id: string;
  name: string;
  body: string;
  stripe: string;
  stripe2?: string;
  cars: number;
  len: number;
  h: number;
  w: number;
  nose: number;
  shin: boolean;
  roof: string;
}
export const TRAINS: Record<string, TrainSpec> = {
  chuo: { id: "chuo", name: "Chūō Line Rapid · E233", body: "#d9dcdf", stripe: "#e8601c", cars: 8, len: 20, h: 3.6, w: 2.95, nose: 0.9, shin: false, roof: "#9aa0a6" },
  keihin: { id: "keihin", name: "Keihin-Tōhoku Line · E233", body: "#d9dcdf", stripe: "#00b2e5", cars: 8, len: 20, h: 3.6, w: 2.95, nose: 0.9, shin: false, roof: "#9aa0a6" },
  yamanote: { id: "yamanote", name: "Yamanote Line · E235", body: "#dde0e2", stripe: "#7fc241", cars: 8, len: 20, h: 3.6, w: 2.95, nose: 0.9, shin: false, roof: "#9aa0a6" },
  tokaido: { id: "tokaido", name: "Tōkaidō Line · E233-3000", body: "#d9dcdf", stripe: "#f68b1e", stripe2: "#009b6b", cars: 8, len: 20, h: 3.6, w: 2.95, nose: 0.9, shin: false, roof: "#9aa0a6" },
  ueno: { id: "ueno", name: "Ueno-Tōkyō Line · E231", body: "#d9dcdf", stripe: "#f68b1e", stripe2: "#009b6b", cars: 8, len: 20, h: 3.6, w: 2.95, nose: 0.9, shin: false, roof: "#9aa0a6" },
  n700s: { id: "n700s", name: "Tōkaidō Shinkansen · N700S", body: "#f4f6f8", stripe: "#1747a6", cars: 8, len: 25, h: 3.65, w: 3.35, nose: 9, shin: true, roof: "#c8ccd2" },
  e5: { id: "e5", name: "Tōhoku Shinkansen · E5 Hayabusa", body: "#16a05a", stripe: "#e84c8b", cars: 8, len: 25, h: 3.65, w: 3.35, nose: 10, shin: true, roof: "#d8dcd8" },
  e6: { id: "e6", name: "Akita Shinkansen · E6 Komachi", body: "#d6232c", stripe: "#f4f4f4", cars: 8, len: 25, h: 3.65, w: 3.0, nose: 9, shin: true, roof: "#d0d0d0" },
  e7: { id: "e7", name: "Jōetsu / Hokuriku Shinkansen · E7", body: "#f1ece2", stripe: "#b97b3d", stripe2: "#2a4d8f", cars: 8, len: 25, h: 3.65, w: 3.35, nose: 8, shin: true, roof: "#d8d3c8" },
  metro: { id: "metro", name: "Tokyo Metro Marunouchi Line · 02 series", body: "#dcdedf", stripe: "#f62e36", cars: 6, len: 18, h: 3.5, w: 2.85, nose: 0.6, shin: false, roof: "#9aa0a6" },
  sobu: { id: "sobu", name: "Sōbu Rapid · E217", body: "#dfe2e4", stripe: "#1769c4", stripe2: "#f2f2f2", cars: 7, len: 20, h: 3.6, w: 2.95, nose: 0.9, shin: false, roof: "#9aa0a6" },
  yokosuka: { id: "yokosuka", name: "Yokosuka Line · E235-1000", body: "#dfe2e4", stripe: "#1769c4", stripe2: "#e1e100", cars: 7, len: 20, h: 3.6, w: 2.95, nose: 0.9, shin: false, roof: "#9aa0a6" },
  keiyo: { id: "keiyo", name: "Keiyō Line · E233-5000", body: "#dfe2e4", stripe: "#d3262e", cars: 7, len: 20, h: 3.6, w: 2.95, nose: 0.9, shin: false, roof: "#9aa0a6" },
  nex: { id: "nex", name: "Narita Express · E259", body: "#f3f3f1", stripe: "#d22a2a", stripe2: "#222", cars: 6, len: 20, h: 3.6, w: 2.95, nose: 3, shin: true, roof: "#c8c8c8" },
};

/** which train serves each track (west→east): [west track, east track] per island */
export const ISLAND_TRAINS: [string, string][] = [
  ["chuo", "chuo"], // 1,2
  ["keihin", "yamanote"], // 3,4
  ["yamanote", "keihin"], // 5,6
  ["ueno", "ueno"], // 7,8
  ["tokaido", "tokaido"], // 9,10
  ["e7", "e7"], // 20,21
  ["e5", "e6"], // 22,23
  ["n700s", "n700s"], // 14,15
  ["n700s", "n700s"], // 16,17
  ["n700s", "n700s"], // 18,19
];

/** opening-hours helpers: hours in decimal 24h */
export const isOpen = (h: [number, number] | undefined, now: number) => {
  if (!h) return true;
  const [a, b] = h;
  return a <= b ? now >= a && now < b : now >= a || now < b;
};
export const fmtHour = (t: number) => {
  const H = Math.floor(t) % 24;
  const M = Math.round((t - Math.floor(t)) * 60);
  return `${String(H).padStart(2, "0")}:${String(M).padStart(2, "0")}`;
};

export type Rect4 = [number, number, number, number];
export const coreRect = (i: number, zc: number): Rect4 => [ISL[i] - 5, zc - 8, ISL[i] + 5, zc + 8];
export const liftRect = (i: number, zl: number): Rect4 => [ISL[i] + 1.95, zl - 1.4, ISL[i] + 4.85, zl + 1.4];
/** line colours per island (platform sign accent) */
export const ISL_INFO: { a: string; b: string; line: string; dest: string; color: string }[] = [
  { a: "1", b: "2", line: "Chūō Line (Rapid)", dest: "Shinjuku · Takao · Tachikawa", color: "#e8601c" },
  { a: "3", b: "4", line: "Keihin-Tōhoku / Yamanote", dest: "Ueno · Ōmiya · Ikebukuro", color: "#00b2e5" },
  { a: "5", b: "6", line: "Yamanote / Keihin-Tōhoku", dest: "Shinagawa · Shibuya · Yokohama", color: "#7fc241" },
  { a: "7", b: "8", line: "Ueno-Tōkyō Line", dest: "Ueno · Utsunomiya · Takasaki", color: "#f68b1e" },
  { a: "9", b: "10", line: "Tōkaidō Line", dest: "Yokohama · Odawara · Atami", color: "#f68b1e" },
  { a: "20", b: "21", line: "Jōetsu · Hokuriku Shinkansen", dest: "Niigata · Nagano · Kanazawa", color: "#19a45a" },
  { a: "22", b: "23", line: "Tōhoku · Hokkaidō · Akita Shinkansen", dest: "Sendai · Akita · Shin-Aomori", color: "#19a45a" },
  { a: "14", b: "15", line: "Tōkaidō · Sanyō Shinkansen", dest: "Nagoya · Kyoto · Shin-Osaka", color: "#0a3d91" },
  { a: "16", b: "17", line: "Tōkaidō · Sanyō Shinkansen", dest: "Nagoya · Kyoto · Shin-Osaka", color: "#0a3d91" },
  { a: "18", b: "19", line: "Tōkaidō · Sanyō Shinkansen", dest: "Nagoya · Kyoto · Hakata", color: "#0a3d91" },
];

/* vertical cores between levels (stairs + 2 escalators) : cx = centre X, zLow = Z at the LOWER floor, dir = +1/-1 toward the upper floor */
export interface Conn {
  id: string;
  cx: number;
  zLow: number;
  dir: 1 | -1;
  yLow: number;
  yHigh: number;
}
const run = (rise: number) => rise * 2;
export const CONNS: Conn[] = [
  { id: "H1", cx: -41, zLow: -12, dir: 1, yLow: -5, yHigh: 0 },
  { id: "H2", cx: 13, zLow: 12, dir: -1, yLow: -5, yHigh: 0 },
  { id: "H3", cx: 49, zLow: -12, dir: 1, yLow: -5, yHigh: 0 },
  { id: "H4", cx: 85, zLow: 12, dir: -1, yLow: -5, yHigh: 0 },
  { id: "M1", cx: -84, zLow: -100, dir: 1, yLow: -5, yHigh: 0 },
  { id: "M2", cx: -84, zLow: 100, dir: -1, yLow: -5, yHigh: 0 },
  { id: "T1", cx: -112, zLow: -40, dir: 1, yLow: -10, yHigh: -5 },
  { id: "T2", cx: -112, zLow: 40, dir: -1, yLow: -10, yHigh: -5 },
  { id: "S1", cx: -58, zLow: 6, dir: -1, yLow: -14, yHigh: -5 },
  { id: "S2", cx: -58, zLow: 28, dir: -1, yLow: -23, yHigh: -14 },
  { id: "K1", cx: 104, zLow: 229, dir: -1, yLow: -17, yHigh: -5 },
];
export const connRect = (c: Conn): Rect4 => {
  const L = run(c.yHigh - c.yLow);
  const z0 = c.dir > 0 ? c.zLow : c.zLow - L,
    z1 = c.dir > 0 ? c.zLow + L : c.zLow;
  return [c.cx - 4.2, z0, c.cx + 4.0, z1];
};
export const connById = (id: string) => CONNS.find((c) => c.id === id)!;
/** lifts that join B1 with other levels : x,z,ry and stops */
export const B1_LIFTS = [
  { id: "LB1", x: -41, z: 7, ry: Math.PI, stops: [-5, 0] },
  { id: "LB2", x: 13, z: -7, ry: 0, stops: [-5, 0] },
  { id: "LB3", x: 49, z: 7, ry: Math.PI, stops: [-5, 0] },
  { id: "LB4", x: 85, z: -7, ry: 0, stops: [-5, 0] },
  { id: "LBS", x: -48, z: 9, ry: Math.PI, stops: [-5, -23] },
];
export const liftHole = (x: number, z: number): Rect4 => [x - 1.45, z - 1.55, x + 1.45, z + 1.55];
/** street-level openings down to B1 : x = X at B1 (low end), dir = direction toward the street */
export const STREET_STAIRS: { x: number; z: number; dir: 1 | -1 }[] = [
  { x: -90, z: -45, dir: -1 },
  { x: -90, z: 45, dir: -1 },
  { x: 140, z: -45, dir: 1 },
  { x: 140, z: 45, dir: 1 },
];
export const streetStairHole = (s: { x: number; z: number; dir: 1 | -1 }): Rect4 => (s.dir < 0 ? [s.x - 11.2, s.z - 2.4, s.x + 0.2, s.z + 2.4] : [s.x - 0.2, s.z - 2.4, s.x + 11.2, s.z + 2.4]);
export const METRO_LIFT = { x: -112, z: 0 };
