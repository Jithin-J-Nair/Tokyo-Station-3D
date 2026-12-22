import { useEffect, useRef } from "react";
import { G, getUI, setUI, useUI } from "../game/store";
import { FLOORS, floorById } from "../world/config";
import { routeTo } from "../game/actions";

const X0 = -140,
  Z0 = -150,
  WM = 310,
  HM = 585;
const layers = new Map<string, HTMLCanvasElement>();
const PX = 2.2; // px per metre in cached layer

function floorLayer(id: string): HTMLCanvasElement {
  let c = layers.get(id);
  if (c) return c;
  const w = G.built!.world;
  const f = floorById(id);
  c = document.createElement("canvas");
  c.width = Math.ceil(WM * PX);
  c.height = Math.ceil(HM * PX);
  const x = c.getContext("2d")!;
  const X = (v: number) => (v - X0) * PX,
    Z = (v: number) => (v - Z0) * PX;
  // walkable floor zones
  x.fillStyle = "rgba(120,185,255,0.10)";
  for (const z of w.zones) {
    if (z.kind !== "floor" && z.kind !== "walkway" && z.kind !== "ground") continue;
    if (Math.abs(z.ya - f.y) > 0.3) continue;
    x.fillRect(X(z.x0), Z(z.z0), (z.x1 - z.x0) * PX, (z.z1 - z.z0) * PX);
  }
  // vertical transport footprints
  for (const z of w.zones) {
    const lo = Math.min(z.ya, z.yb),
      hi = Math.max(z.ya, z.yb);
    if (z.lift) continue;
    if (z.kind === "stairs" || z.kind === "escalator") {
      if (f.y < lo - 0.6 || f.y > hi + 0.6) continue;
      x.fillStyle = z.kind === "stairs" ? "rgba(255,200,90,0.55)" : "rgba(120,255,200,0.55)";
      x.fillRect(X(z.x0), Z(z.z0), (z.x1 - z.x0) * PX, (z.z1 - z.z0) * PX);
      // step hatch
      x.strokeStyle = "rgba(0,0,0,0.35)";
      x.lineWidth = 0.6;
      const alongZ = z.axis === "z";
      const n = Math.floor(((alongZ ? z.z1 - z.z0 : z.x1 - z.x0) / 0.8) | 0);
      for (let i = 0; i < n; i++) {
        x.beginPath();
        if (alongZ) {
          x.moveTo(X(z.x0), Z(z.z0 + i * 0.8));
          x.lineTo(X(z.x1), Z(z.z0 + i * 0.8));
        } else {
          x.moveTo(X(z.x0 + i * 0.8), Z(z.z0));
          x.lineTo(X(z.x0 + i * 0.8), Z(z.z1));
        }
        x.stroke();
      }
    }
  }
  for (const L of w.lifts) {
    if (!L.stops.some((s) => Math.abs(s.y - f.y) < 0.3)) continue;
    x.fillStyle = "#ff5da2";
    x.fillRect(X(L.x - 1.2), Z(L.z - 1.2), 2.4 * PX, 2.4 * PX);
    x.strokeStyle = "#fff";
    x.lineWidth = 1;
    x.strokeRect(X(L.x - 1.2), Z(L.z - 1.2), 2.4 * PX, 2.4 * PX);
  }
  // walls / obstacles
  x.fillStyle = "#cfe6ff";
  for (const col of w.colliders) {
    if (col.y1 <= f.y + 0.5 || col.y0 >= f.y + 1.5) continue;
    if (col.k === 0) {
      const ww = (col.x1 - col.x0) * PX,
        hh = (col.z1 - col.z0) * PX;
      if (ww > 800 || hh > 800) continue;
      x.fillRect(X(col.x0), Z(col.z0), Math.max(ww, 1), Math.max(hh, 1));
    } else {
      x.beginPath();
      x.arc(X(col.cx), Z(col.cz), Math.max(col.r * PX, 1), 0, 7);
      x.fill();
    }
  }
  // POIs
  for (const p of w.pois) {
    if (Math.abs(p.y - f.y) > 2.5) continue;
    x.fillStyle = poiColor(p.cat);
    x.beginPath();
    x.arc(X(p.x), Z(p.z), 2.6, 0, 7);
    x.fill();
  }
  layers.set(id, c);
  return c;
}
export function poiColor(cat: string) {
  if (/Ramen|Food|Restaurant|Izakaya|Bakery/.test(cat)) return "#ff8a5c";
  if (/Café/.test(cat)) return "#7ad39a";
  if (/Sweets/.test(cat)) return "#ff7ab6";
  if (/Souvenir/.test(cat)) return "#ffd15c";
  if (/Gates/.test(cat)) return "#5cc8ff";
  if (/Elevator|Vertical|Platform access/.test(cat)) return "#ff5da2";
  if (/Landmark|Museum|Hotel/.test(cat)) return "#ffe45c";
  return "#b6c7ff";
}

export function MapView() {
  const mode = useUI((s) => s.mapMode);
  const floor = useUI((s) => s.floor);
  const ref = useRef<HTMLCanvasElement>(null);
  const raf = useRef(0);
  const big = mode === "blueprint";

  useEffect(() => {
    if (mode === "off") return;
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    const loop = () => {
      raf.current = requestAnimationFrame(loop);
      const ui = getUI();
      const p = G.player;
      const lay = floorLayer(ui.floor);
      const W = cv.width,
        H = cv.height;
      ctx.clearRect(0, 0, W, H);
      if (big) {
        ctx.fillStyle = "#07213d";
        ctx.fillRect(0, 0, W, H);
        // grid
        const s = Math.min(W / (WM * PX), H / (HM * PX)) * 0.98;
        const ox = (W - WM * PX * s) / 2,
          oy = (H - HM * PX * s) / 2;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(s, s);
        ctx.strokeStyle = "rgba(120,170,255,0.10)";
        ctx.lineWidth = 1 / s;
        for (let gx = Math.ceil(X0 / 10) * 10; gx < X0 + WM; gx += 10) {
          ctx.beginPath();
          ctx.moveTo((gx - X0) * PX, 0);
          ctx.lineTo((gx - X0) * PX, HM * PX);
          ctx.stroke();
        }
        for (let gz = Math.ceil(Z0 / 10) * 10; gz < Z0 + HM; gz += 10) {
          ctx.beginPath();
          ctx.moveTo(0, (gz - Z0) * PX);
          ctx.lineTo(WM * PX, (gz - Z0) * PX);
          ctx.stroke();
        }
        ctx.drawImage(lay, 0, 0);
        drawOverlay(ctx, ui, p, 1);
        ctx.restore();
        // title block
        ctx.fillStyle = "rgba(7,33,61,.92)";
        ctx.fillRect(W - 330, H - 96, 318, 84);
        ctx.strokeStyle = "#9fd0ff";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(W - 330, H - 96, 318, 84);
        ctx.fillStyle = "#cfe6ff";
        ctx.font = "700 15px ui-monospace, monospace";
        ctx.fillText("TOKYO STATION · 東京駅", W - 318, H - 72);
        ctx.font = "12px ui-monospace, monospace";
        ctx.fillText(`FLOOR ${ui.floor} (${floorById(ui.floor).y >= 0 ? "+" : ""}${floorById(ui.floor).y.toFixed(1)} m) — ${floorById(ui.floor).short}`, W - 318, H - 52);
        ctx.fillText("PLAN 1:1000 · N ↑ · 1 grid = 10 m", W - 318, H - 34);
        ctx.fillText("click a dot to select a shop / facility", W - 318, H - 18);
      } else {
        // crop around player
        const vw = 90; // metres visible
        const sx = (p.x - X0) * PX - (vw * PX) / 2,
          sz = (p.z - Z0) * PX - (vw * PX) / 2;
        ctx.fillStyle = "rgba(7,33,61,0.78)";
        ctx.fillRect(0, 0, W, H);
        const k = W / (vw * PX);
        ctx.save();
        ctx.scale(k, k);
        ctx.translate(-sx, -sz);
        ctx.drawImage(lay, 0, 0);
        drawOverlay(ctx, ui, p, 1);
        ctx.restore();
      }
    };
    loop();
    return () => cancelAnimationFrame(raf.current);
  }, [mode, big, floor]);

  function drawOverlay(ctx: CanvasRenderingContext2D, ui: ReturnType<typeof getUI>, p: typeof G.player, _k: number) {
    void _k;
    const X = (v: number) => (v - X0) * PX,
      Z = (v: number) => (v - Z0) * PX;
    const f = floorById(ui.floor);
    // route
    const r = G.route;
    if (r) {
      ctx.strokeStyle = "#19e0ff";
      ctx.lineWidth = 3.2;
      ctx.lineJoin = "round";
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      let pen = false;
      for (const q of r.points) {
        if (Math.abs(q.y - f.y) < 1.2 || (q.kind && q.kind !== "walk" && Math.abs(q.y - f.y) < 6)) {
          if (!pen) ctx.moveTo(X(q.x), Z(q.z));
          else ctx.lineTo(X(q.x), Z(q.z));
          pen = true;
        } else pen = false;
      }
      ctx.stroke();
      ctx.setLineDash([]);
      const e = r.points[r.points.length - 1];
      if (Math.abs(e.y - f.y) < 2) {
        ctx.fillStyle = "#19e0ff";
        ctx.beginPath();
        ctx.arc(X(e.x), Z(e.z), 7, 0, 7);
        ctx.fill();
      }
    }
    // player
    ctx.save();
    ctx.translate(X(p.x), Z(p.z));
    ctx.rotate(-p.yaw + Math.PI);
    ctx.fillStyle = "rgba(255,80,80,.18)";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 38, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6);
    ctx.fill();
    ctx.fillStyle = "#ff4d4d";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(6.5, 7);
    ctx.lineTo(0, 3.5);
    ctx.lineTo(-6.5, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function click(e: React.MouseEvent) {
    if (!big) {
      setUI({ mapMode: "blueprint" });
      return;
    }
    const cv = ref.current!;
    const r = cv.getBoundingClientRect();
    const W = cv.width,
      H = cv.height;
    const s = Math.min(W / (WM * PX), H / (HM * PX)) * 0.98;
    const ox = (W - WM * PX * s) / 2,
      oy = (H - HM * PX * s) / 2;
    const mx = ((e.clientX - r.left) / r.width) * W,
      my = ((e.clientY - r.top) / r.height) * H;
    const wx = (mx - ox) / s / PX + X0,
      wz = (my - oy) / s / PX + Z0;
    const f = floorById(getUI().floor);
    let best: import("../engine/builder").Poi | null = null,
      bd = 14;
    for (const p of G.built!.world.pois) {
      if (Math.abs(p.y - f.y) > 2.5) continue;
      const d = Math.hypot(p.x - wx, p.z - wz);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (best) {
      setUI({ selected: best, panel: "search" });
      routeTo(best);
    }
  }

  if (mode === "off") return null;
  return big ? (
    <div className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative h-full max-h-[92vh] w-full max-w-[min(92vw,720px)] overflow-hidden rounded-2xl border border-sky-300/30 bg-[#07213d] shadow-2xl">
        <canvas ref={ref} width={900} height={1400} className="h-full w-full cursor-crosshair" onClick={click} />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {FLOORS.slice()
            .reverse()
            .map((f) => (
              <button key={f.id} onClick={() => setUI({ floor: f.id })} className={`rounded-md px-2 py-1 font-mono text-xs ${floor === f.id ? "bg-sky-400 text-slate-900" : "bg-white/10 text-sky-100 hover:bg-white/20"}`}>
                {f.id}
              </button>
            ))}
        </div>
        <button onClick={() => setUI({ mapMode: "mini" })} className="absolute right-3 top-3 rounded-md bg-white/10 px-3 py-1 text-xs text-white hover:bg-white/25">
          Close (P)
        </button>
      </div>
    </div>
  ) : (
    <div className="pointer-events-auto absolute bottom-4 left-24 z-20 hidden md:block">
      <div className="overflow-hidden rounded-2xl border border-white/15 shadow-xl shadow-black/40">
        <canvas ref={ref} width={220} height={220} className="h-[200px] w-[200px] cursor-zoom-in" onClick={click} />
      </div>
      <div className="mt-1 text-center font-mono text-[10px] uppercase tracking-widest text-sky-200/70">click for blueprint · P</div>
    </div>
  );
}
