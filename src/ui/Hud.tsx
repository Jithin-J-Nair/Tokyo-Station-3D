import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { G, getUI, setUI, useUI, toast } from "../game/store";
import { FLOORS, isOpen, fmtHour, floorById } from "../world/config";
import { gotoFloor, routeTo, clearRoute, startWalkthrough, teleportTo, liftGo } from "../game/actions";
import { MapView, poiColor } from "./Minimap";
import { STAMP_LIST } from "../game/Rig";
import type { Poi } from "../engine/builder";

const glass = "bg-slate-950/70 backdrop-blur-xl border border-white/10 shadow-xl shadow-black/40";

function useTick(ms: number) {
  const [, set] = useState(0);
  useEffect(() => {
    const id = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
}

const GROUPS: Record<string, RegExp> = {
  Food: /Ekiben|Ramen|Restaurant|Izakaya|Bakery|Café|Food/i,
  Sweets: /Sweets/i,
  Souvenirs: /Souvenir/i,
  Shopping: /Character|Fashion|Books|Drugstore|Flowers|Convenience|Kiosk/i,
  Services: /Services|Ticket|Facilities|Elevator|Exits|Vertical|Platform access|Transit/i,
  Landmarks: /Landmark|Museum|Hotel|Platform$/i,
};
const SYN: [RegExp, string][] = [
  [/toilet|restroom|wc|bathroom|loo/, "restroom facilities"],
  [/coffee|latte|tea|cafe/, "café"],
  [/lunch|dinner|hungry|eat|meal|food|bento|ekiben/, "ekiben restaurant ramen"],
  [/gift|souvenir|omiyage|present/, "souvenir sweets"],
  [/lift|elevator|wheelchair|stroller|barrier|step-free/, "elevator"],
  [/bullet|shinkansen/, "shinkansen platform"],
  [/disney|maihama|keiyo/, "keiyo"],
  [/narita|airport|sobu|yokosuka/, "sobu yokosuka"],
  [/luggage|locker|bag/, "lockers"],
  [/anime|plush|toy|character|manga/, "characters"],
  [/metro|subway|marunouchi line/, "metro"],
  [/medicine|pharmacy|drug/, "drugstore"],
  [/book|magazine/, "books"],
];
function waitMin(p: Poi, h: number) {
  if (!/Ramen|Ekiben|Restaurant|Café|Izakaya|Sweets|Bakery/.test(p.cat)) return 0;
  const hash = [...p.name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 11;
  const busy = Math.exp(-((h - 12.4) ** 2) / 1.6) + Math.exp(-((h - 18.8) ** 2) / 2.5) + 0.12;
  return Math.round(busy * hash * 1.4);
}
function search(pois: Poi[], q: string, cat: string): { p: Poi; s: number }[] {
  let ql = q.toLowerCase().trim();
  for (const [re, add] of SYN) if (re.test(ql)) ql += " " + add;
  const toks = ql.split(/\s+/).filter(Boolean);
  const out: { p: Poi; s: number }[] = [];
  for (const p of pois) {
    if (cat !== "All" && !GROUPS[cat]?.test(p.cat)) continue;
    if (/Vertical|Platform access/.test(p.cat) && !toks.length) continue;
    let s = toks.length ? 0 : 1;
    const hay = `${p.name} ${p.jp ?? ""} ${p.cat} ${p.desc} ${p.zone ?? ""} ${p.floor}`.toLowerCase();
    for (const t of toks) {
      if (hay.includes(t)) s += p.name.toLowerCase().includes(t) ? 4 : 2;
    }
    if (s > 0) out.push({ p, s });
  }
  return out;
}

export function Hud() {
  const started = useUI((s) => s.started);
  return (
    <div className="pointer-events-none absolute inset-0 z-10 select-none font-sans text-white">
      {started && (
        <>
          <TopBar />
          <FloorSwitcher />
          <SidePanel />
          <MapView />
          <Controls />
          <HintBar />
          <LiftPanel />
          <Labels />
          <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70 mix-blend-difference [.fps_&]:block" />
        </>
      )}
      <Toast />
      <HelpOverlay />
    </div>
  );
}

function TopBar() {
  const floor = useUI((s) => s.floor);
  const clock = useUI((s) => s.clock);
  const stamps = useUI((s) => s.stampCount);
  const stats = useUI((s) => s.stats);
  const f = floorById(floor);
  const night = clock < 5.5 || clock > 18.5;
  return (
    <>
      <div className={`pointer-events-auto absolute left-4 top-4 flex items-center gap-3 rounded-2xl px-4 py-2.5 ${glass}`}>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl text-lg font-black" style={{ background: f.color }}>
          {floor}
        </div>
        <div className="leading-tight">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-200/80">Tokyo Station · 東京駅</div>
          <div className="text-sm font-semibold">{f.name}</div>
          <div className="text-[10px] text-slate-400">{stats}</div>
        </div>
      </div>
      <div className={`pointer-events-auto absolute right-4 top-4 flex items-center gap-3 rounded-2xl px-3 py-2 ${glass}`}>
        <button onClick={() => setUI({ clock: night ? 12 : 21.5 })} className="rounded-lg bg-white/10 px-2 py-1 text-base hover:bg-white/20" title="Day / night (N)">
          {night ? "🌙" : "☀️"}
        </button>
        <div className="w-36">
          <div className="flex justify-between font-mono text-xs text-sky-100">
            <span>{fmtHour(clock)}</span>
            <button onClick={() => setUI({ clockRun: !getUI().clockRun })} className="text-[10px] text-sky-300 hover:underline">
              {getUI().clockRun ? "⏸ pause" : "▶ run (T)"}
            </button>
          </div>
          <input type="range" min={0} max={24} step={0.05} value={clock} onChange={(e) => setUI({ clock: parseFloat(e.target.value) })} className="h-1 w-full accent-sky-400" />
        </div>
        <div className="rounded-lg bg-amber-400/15 px-2 py-1 text-xs font-semibold text-amber-200" title="Stamp rally – walk to landmarks">
          🔖 {stamps}/{STAMP_LIST.length}
        </div>
      </div>
    </>
  );
}

function FloorSwitcher() {
  useTick(700);
  const floor = useUI((s) => s.floor);
  const cutaway = useUI((s) => s.cutaway);
  const total = Math.max(1, ...Object.values(G.crowd));
  return (
    <div className={`pointer-events-auto absolute left-4 top-1/2 z-20 flex -translate-y-1/2 flex-col gap-1.5 rounded-2xl p-2 ${glass}`}>
      <div className="px-1 text-center font-mono text-[9px] uppercase tracking-widest text-slate-400">Floors</div>
      {FLOORS.slice()
        .reverse()
        .map((f) => {
          const c = G.crowd[f.id] ?? 0;
          return (
            <button key={f.id} onClick={() => gotoFloor(f.id)} title={`${f.id} — ${f.name}`} className={`group relative flex w-[60px] flex-col items-center rounded-xl px-1.5 py-1.5 text-center transition ${floor === f.id ? "scale-105 ring-2 ring-white" : "opacity-85 hover:opacity-100 hover:bg-white/10"}`} style={{ background: floor === f.id ? f.color : "rgba(255,255,255,0.06)" }}>
              <span className="text-sm font-black leading-none">{f.id}</span>
              <span className="mt-0.5 line-clamp-1 w-full text-[8px] leading-tight text-white/80">{f.short}</span>
              <span className="mt-1 block h-1 w-full overflow-hidden rounded bg-black/30">
                <span className="block h-full rounded" style={{ width: `${Math.min(100, (c / total) * 100)}%`, background: c / total > 0.66 ? "#ff6b5c" : c / total > 0.33 ? "#ffd15c" : "#6be08a" }} />
              </span>
            </button>
          );
        })}
      <div className="mt-1 flex gap-1">
        <button onClick={() => gotoFloor(FLOORS[Math.min(FLOORS.length - 1, FLOORS.findIndex((f) => f.id === floor) + 1)].id)} className="flex-1 rounded-lg bg-white/10 py-1 text-xs hover:bg-white/20" title="Up (X)">
          ▲
        </button>
        <button onClick={() => gotoFloor(FLOORS[Math.max(0, FLOORS.findIndex((f) => f.id === floor) - 1)].id)} className="flex-1 rounded-lg bg-white/10 py-1 text-xs hover:bg-white/20" title="Down (Z)">
          ▼
        </button>
      </div>
      <button onClick={() => setUI({ cutaway: !cutaway })} className={`rounded-lg px-1 py-1.5 text-[10px] font-semibold ${cutaway ? "bg-sky-400 text-slate-900" : "bg-white/10 hover:bg-white/20"}`} title="Dollhouse cutaway (F)">
        ✂ Cutaway
      </button>
      <div className="text-center text-[8px] text-slate-400">crowd level</div>
    </div>
  );
}

function PoiRow({ p, onClick, clock }: { p: Poi; onClick: () => void; clock: number }) {
  const open = isOpen(p.hours, clock);
  const pl = G.player;
  const d = Math.round(Math.hypot(p.x - pl.x, p.z - pl.z) + Math.abs(p.y - pl.y) * 2);
  return (
    <button onClick={onClick} className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left transition hover:bg-white/10">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: poiColor(p.cat) }} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-medium">{p.name}</span>
        <span className="block truncate text-[10px] text-slate-400">
          {p.jp} · {p.cat}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-0.5">
        <span className="rounded bg-white/10 px-1.5 text-[10px] font-bold">{p.floor}</span>
        <span className={`text-[9px] ${p.hours ? (open ? "text-emerald-300" : "text-rose-300") : "text-slate-400"}`}>{p.hours ? (open ? "OPEN" : "CLOSED") : `${d} m`}</span>
      </span>
    </button>
  );
}

function SidePanel() {
  useTick(1200);
  const ui = useUI((s) => s);
  const [open, setOpen] = useState(true);
  const pois = G.built!.world.pois;
  const results = useMemo(() => search(pois, ui.search, ui.cat), [pois, ui.search, ui.cat]);
  const pl = G.player;
  const list = results
    .map((r) => ({ ...r, d: Math.hypot(r.p.x - pl.x, r.p.z - pl.z) + Math.abs(r.p.y - pl.y) * 3 }))
    .sort((a, b) => b.s - a.s || a.d - b.d)
    .slice(0, 60);
  const sel = ui.selected;
  return (
    <div className={`pointer-events-auto absolute right-4 top-[84px] z-20 flex max-h-[calc(100vh-190px)] w-[330px] flex-col overflow-hidden rounded-2xl ${glass}`}>
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <div className="flex gap-1">
          {(["search", "route"] as const).map((t) => (
            <button key={t} onClick={() => { setUI({ panel: t }); setOpen(true); }} className={`rounded-lg px-3 py-1 text-xs font-semibold ${ui.panel === t && open ? "bg-sky-400 text-slate-900" : "bg-white/10 hover:bg-white/20"}`}>
              {t === "search" ? "🔎 Directory" : "🧭 Route"}
            </button>
          ))}
        </div>
        <button onClick={() => setOpen(!open)} className="rounded-md px-2 text-slate-300 hover:bg-white/10">
          {open ? "–" : "+"}
        </button>
      </div>
      {open && ui.panel !== "route" && (
        <>
          {sel ? (
            <PoiCard p={sel} clock={ui.clock} />
          ) : (
            <>
              <div className="p-3 pb-1">
                <input value={ui.search} onChange={(e) => setUI({ search: e.target.value })} placeholder='Try "ramen", "toilet", "wheelchair lift", "Disney"…' className="w-full rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-sm outline-none placeholder:text-slate-400 focus:border-sky-400" />
                <div className="mt-2 flex flex-wrap gap-1">
                  {["All", ...Object.keys(GROUPS)].map((c) => (
                    <button key={c} onClick={() => setUI({ cat: c })} className={`rounded-full px-2.5 py-0.5 text-[11px] ${ui.cat === c ? "bg-sky-400 font-semibold text-slate-900" : "bg-white/10 hover:bg-white/20"}`}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div className="px-3 pb-1 text-[10px] text-slate-400">{results.length} places · sorted by relevance & distance</div>
              <div className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-2">
                {list.map(({ p }) => (
                  <PoiRow key={p.id} p={p} clock={ui.clock} onClick={() => setUI({ selected: p })} />
                ))}
                {!list.length && <div className="p-4 text-center text-sm text-slate-400">No matches. Try another word.</div>}
              </div>
            </>
          )}
        </>
      )}
      {open && ui.panel === "route" && <RoutePanel />}
    </div>
  );
}

function PoiCard({ p, clock }: { p: Poi; clock: number }) {
  const open = isOpen(p.hours, clock);
  const w = waitMin(p, clock);
  const stepFree = useUI((s) => s.stepFree);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3">
      <button onClick={() => setUI({ selected: null })} className="mb-2 text-xs text-sky-300 hover:underline">
        ← back to directory
      </button>
      <div className="rounded-2xl bg-white/5 p-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-base font-bold leading-tight">{p.name}</div>
            <div className="text-sm text-slate-300">{p.jp}</div>
          </div>
          <span className="rounded-lg px-2 py-1 text-sm font-black" style={{ background: floorById(p.floor).color }}>
            {p.floor}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
          <span className="rounded-full bg-white/10 px-2 py-0.5">{p.cat}</span>
          {p.zone && <span className="rounded-full bg-white/10 px-2 py-0.5">{p.zone}</span>}
          {p.hours && <span className={`rounded-full px-2 py-0.5 font-semibold ${open ? "bg-emerald-400/20 text-emerald-300" : "bg-rose-400/20 text-rose-300"}`}>{open ? "OPEN" : "CLOSED"} · {fmtHour(p.hours[0])}–{fmtHour(p.hours[1])}</span>}
          {w > 0 && open && <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-amber-200">⏱ wait ~{w} min</span>}
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-slate-200">{p.desc}</p>
      </div>
      <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-slate-200">
        <input type="checkbox" checked={stepFree} onChange={(e) => setUI({ stepFree: e.target.checked })} className="accent-sky-400" />
        ♿ Step-free route (elevators only)
      </label>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={() => { routeTo(p); }} className="rounded-xl bg-sky-400 py-2 text-sm font-bold text-slate-900 hover:bg-sky-300">
          🧭 Route here
        </button>
        <button onClick={() => { routeTo(p); startWalkthrough(); }} className="rounded-xl bg-emerald-400 py-2 text-sm font-bold text-slate-900 hover:bg-emerald-300">
          🚶 Walk me there
        </button>
        <button onClick={() => { teleportTo(p.x, p.y, p.z); toast(`Teleported to ${p.name}`); }} className="col-span-2 rounded-xl bg-white/10 py-2 text-sm hover:bg-white/20">
          ✨ Teleport
        </button>
      </div>
    </div>
  );
}

function RoutePanel() {
  const r = useUI((s) => s.routeInfo);
  const t = useUI((s) => s.target);
  const stepFree = useUI((s) => s.stepFree);
  if (!r || !t)
    return (
      <div className="p-4 text-sm text-slate-300">
        No active route. Pick a place in the <b>Directory</b> and press <b>Route here</b> – Metamap-style wayfinding across floors with a glowing path, auto walk-through and a step-free mode.
      </div>
    );
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3">
      <div className="rounded-2xl bg-sky-400/10 p-3">
        <div className="text-[11px] uppercase tracking-widest text-sky-300">Destination</div>
        <div className="text-base font-bold">{t.name}</div>
        <div className="text-xs text-slate-300">{t.jp} · {t.floor}</div>
        <div className="mt-2 flex gap-4 text-sm">
          <span>📏 {Math.round(r.dist)} m</span>
          <span>⏱ ~{Math.max(1, Math.round(r.seconds / 60))} min</span>
          <span>🏢 {r.floors.join(" → ")}</span>
        </div>
      </div>
      <ol className="mt-3 space-y-1.5 text-[13px]">
        <li className="flex gap-2">
          <span className="text-sky-300">●</span> Walk along the cyan path on {r.floors[0]}
        </li>
        {r.steps.map((s, i) => (
          <li key={i} className="flex gap-2">
            <span className="text-amber-300">{s.includes("elevator") ? "🛗" : s.includes("escalator") ? "⏫" : s.includes("walkway") ? "➡" : "🪜"}</span>
            {s}
          </li>
        ))}
        <li className="flex gap-2">
          <span className="text-emerald-300">⚑</span> Arrive at {t.name}
        </li>
      </ol>
      <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs">
        <input type="checkbox" checked={stepFree} onChange={(e) => { setUI({ stepFree: e.target.checked }); setTimeout(() => routeTo(t), 0); }} className="accent-sky-400" />
        ♿ Step-free (elevator-only) route
      </label>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button onClick={startWalkthrough} className="rounded-xl bg-emerald-400 py-2 text-sm font-bold text-slate-900 hover:bg-emerald-300">
          ▶ Auto walk-through
        </button>
        <button onClick={() => routeTo(t)} className="rounded-xl bg-white/10 py-2 text-sm hover:bg-white/20">
          ↻ Re-route
        </button>
        <button onClick={() => { clearRoute(); setUI({ panel: "search" }); }} className="col-span-2 rounded-xl bg-rose-500/80 py-2 text-sm font-semibold hover:bg-rose-500">
          ✕ Clear route
        </button>
      </div>
    </div>
  );
}

function Controls() {
  const cam = useUI((s) => s.cam);
  const quality = useUI((s) => s.quality);
  const labels = useUI((s) => s.showLabels);
  const map = useUI((s) => s.mapMode);
  const btn = (on: boolean) => `rounded-lg px-2.5 py-1 text-xs font-semibold transition ${on ? "bg-sky-400 text-slate-900" : "bg-white/10 hover:bg-white/20"}`;
  return (
    <div className={`pointer-events-auto absolute bottom-4 right-4 z-20 flex flex-wrap items-center gap-2 rounded-2xl p-2 ${glass}`}>
      <div className="flex gap-1">
        {(["fps", "tps", "orbit"] as const).map((c) => (
          <button key={c} onClick={() => { if (c === "orbit") { G.orbit.tx = G.player.x; G.orbit.ty = G.player.y + 2; G.orbit.tz = G.player.z; } setUI({ cam: c }); }} className={btn(cam === c)} title="Camera (C)">
            {c === "fps" ? "👁 First" : c === "tps" ? "🚶 Third" : "🛰 Orbit"}
          </button>
        ))}
      </div>
      <div className="h-5 w-px bg-white/15" />
      <div className="flex gap-1">
        {(["low", "medium", "high"] as const).map((q) => (
          <button key={q} onClick={() => setUI({ quality: q })} className={btn(quality === q)} title="Render quality (shadows · ambient occlusion · bloom)">
            {q === "low" ? "Low" : q === "medium" ? "Med" : "High"}
          </button>
        ))}
      </div>
      <div className="h-5 w-px bg-white/15" />
      <button onClick={() => setUI({ showLabels: !labels })} className={btn(labels)} title="Labels (L)">🏷</button>
      <button onClick={() => setUI({ mapMode: map === "off" ? "mini" : map === "mini" ? "blueprint" : "off" })} className={btn(map !== "off")} title="Map / blueprint (M / P)">🗺</button>
      <button onClick={() => setUI({ help: true })} className={btn(false)}>?</button>
    </div>
  );
}

function HintBar() {
  const hint = useUI((s) => s.hint);
  const wt = G.walkthrough;
  useTick(500);
  return (
    <div className="absolute bottom-5 left-1/2 z-20 -translate-x-1/2 text-center">
      {wt && (
        <div className="pointer-events-auto mb-2 flex items-center justify-center gap-3 rounded-full bg-emerald-500/90 px-4 py-1.5 text-sm font-semibold text-slate-900 shadow-lg">
          🚶 Auto walk-through…
          <button onClick={() => (G.walkthrough = false)} className="rounded-full bg-slate-900/80 px-2 py-0.5 text-xs text-white">stop (Esc)</button>
        </div>
      )}
      {hint && <div className="rounded-full border border-white/15 bg-slate-950/80 px-4 py-1.5 text-sm shadow-lg backdrop-blur">{hint}</div>}
    </div>
  );
}

function LiftPanel() {
  const l = useUI((s) => s.liftUI);
  if (!l) return null;
  return (
    <div className={`pointer-events-auto absolute left-1/2 top-24 z-30 -translate-x-1/2 rounded-2xl p-4 ${glass}`}>
      <div className="mb-2 text-center text-xs uppercase tracking-widest text-sky-200">🛗 {l.name}</div>
      <div className="flex justify-center gap-2">
        {l.stops.map((s, i) => (
          <button key={s.y} onClick={() => liftGo(s.y)} className={`h-12 w-12 rounded-full border-2 text-lg font-black transition ${Math.abs(s.y - l.curY) < 0.6 ? "border-amber-300 bg-amber-300 text-slate-900" : "border-white/40 bg-white/5 hover:bg-white/20"}`} title={`Press ${i + 1}`}>
            {s.floor}
          </button>
        ))}
      </div>
      <div className="mt-2 text-center text-[11px] text-slate-400">keys 1–{l.stops.length} also work</div>
    </div>
  );
}

function Toast() {
  const t = useUI((s) => s.toast);
  if (!t) return null;
  return <div className="absolute left-1/2 top-20 z-40 -translate-x-1/2 rounded-full border border-white/20 bg-slate-900/90 px-5 py-2 text-sm font-medium shadow-2xl backdrop-blur">{t}</div>;
}

function Labels() {
  const show = useUI((s) => s.showLabels);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const v = new THREE.Vector3();
    const pool: HTMLDivElement[] = [];
    const r = root.current!;
    for (let i = 0; i < 26; i++) {
      const d = document.createElement("div");
      d.className = "absolute left-0 top-0 hidden whitespace-nowrap rounded-full border border-white/25 bg-slate-950/75 px-2 py-0.5 text-[11px] font-medium text-white shadow backdrop-blur-sm";
      r.appendChild(d);
      pool.push(d);
    }
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const cam = G.camera;
      if (!cam || !getUI().showLabels) {
        pool.forEach((d) => (d.style.display = "none"));
        return;
      }
      const p = G.player;
      const w = window.innerWidth,
        h = window.innerHeight;
      const cand: { poi: Poi; d: number }[] = [];
      for (const poi of G.built!.world.pois) {
        if (/Vertical|Platform access/.test(poi.cat)) continue;
        if (Math.abs(poi.y - p.y) > 3) continue;
        const d = Math.hypot(poi.x - p.x, poi.z - p.z);
        if (d < 42) cand.push({ poi, d });
      }
      cand.sort((a, b) => a.d - b.d);
      let n = 0;
      for (const { poi, d } of cand) {
        if (n >= pool.length) break;
        v.set(poi.x, poi.y + 3.0, poi.z).project(cam);
        if (v.z > 1 || v.z < -1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) continue;
        const el = pool[n++];
        el.style.display = "block";
        el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%,-50%) scale(${Math.max(0.7, 1.1 - d / 70)})`;
        el.style.opacity = String(Math.max(0.35, 1 - d / 50));
        const open = isOpen(poi.hours, getUI().clock);
        el.innerHTML = `<span style="display:inline-block;width:7px;height:7px;border-radius:9px;margin-right:5px;background:${poiColor(poi.cat)}"></span>${poi.name.length > 26 ? poi.name.slice(0, 24) + "…" : poi.name}${poi.hours ? (open ? "" : ' <b style="color:#fda4af">closed</b>') : ""}`;
      }
      for (let i = n; i < pool.length; i++) pool[i].style.display = "none";
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      pool.forEach((d) => d.remove());
    };
  }, []);
  return <div ref={root} className="pointer-events-none absolute inset-0 overflow-hidden" style={{ display: show ? "block" : "none" }} />;
}

export function HelpOverlay() {
  const help = useUI((s) => s.help);
  const started = useUI((s) => s.started);
  if (!help || !started) return null;
  const K = ({ k, d }: { k: string; d: string }) => (
    <div className="flex items-center gap-2 text-sm">
      <kbd className="min-w-8 rounded-md border border-white/30 bg-white/10 px-1.5 py-0.5 text-center font-mono text-xs">{k}</kbd>
      <span className="text-slate-200">{d}</span>
    </div>
  );
  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm" onClick={() => setUI({ help: false })}>
      <div className={`w-full max-w-2xl rounded-3xl p-6 ${glass}`} onClick={(e) => e.stopPropagation()}>
        <h2 className="text-xl font-black">Controls</h2>
        <div className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
          <K k="W A S D" d="walk (arrow keys also; ←/→ turn)" />
          <K k="Shift" d="run" />
          <K k="Mouse" d="look (click scene to capture mouse, Esc releases)" />
          <K k="C" d="camera: third-person / first-person / orbit" />
          <K k="E" d="use: call an elevator · open shop info" />
          <K k="1–9" d="choose floor inside an elevator" />
          <K k="Z / X" d="floor down / up (teleport)" />
          <K k="F" d="dollhouse cutaway" />
          <K k="M / P" d="mini-map · full blueprint plan" />
          <K k="N / T" d="day-night · run the clock" />
          <K k="L" d="shop labels on/off" />
          <K k="R / V" d="orbit: raise / lower target" />
        </div>
        <p className="mt-4 text-xs leading-relaxed text-slate-400">
          Walk onto stairs, escalators (they carry you), moving walkways and elevators. Search the directory, press <b>Route here</b> for a glowing cross-floor path, or <b>Walk me there</b> for an automatic tour. Collect all 9 landmark stamps.
        </p>
        <button onClick={() => setUI({ help: false })} className="mt-5 w-full rounded-xl bg-sky-400 py-2.5 font-bold text-slate-900 hover:bg-sky-300">
          Got it
        </button>
      </div>
    </div>
  );
}
