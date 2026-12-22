import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { G, setUI, useUI } from "./game/store";
import { buildWorld } from "./world";
import { Physics } from "./engine/physics";
import { Nav } from "./engine/nav";
import { Scene } from "./game/Scene";
import { Hud } from "./ui/Hud";

export default function App() {
  const loading = useUI((s) => s.loading);
  const msg = useUI((s) => s.loadMsg);
  const started = useUI((s) => s.started);
  const quality = useUI((s) => s.quality);
  const [err, setErr] = useState("");

  useEffect(() => {
    let cancelled = false;
    const step = (m: string, fn: () => void, next?: () => void) => {
      setUI({ loadMsg: m });
      setTimeout(() => {
        if (cancelled) return;
        try {
          fn();
          next?.();
        } catch (e) {
          console.error(e);
          setErr(String((e as Error)?.stack ?? e));
        }
      }, 40);
    };
    step("Drafting architectural geometry · brick, stone, slate, copper…", () => {
      const built = buildWorld();
      G.built = built;
      setUI({ stats: `${(built.tris / 1000).toFixed(0)}k triangles · ${built.world.colliders.length} colliders · ${built.world.pois.length} places · built in ${(built.ms / 1000).toFixed(1)} s` });
    }, () =>
      step("Building collision & ground physics…", () => {
        G.physics = new Physics(G.built!.world);
      }, () =>
        step("Rasterising floors for wayfinding…", () => {
          G.nav = new Nav(G.built!.world);
        }, () => setUI({ loading: false, loadMsg: "Ready" }))));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950 text-white">
      {!loading && !err && (
        <Canvas
          shadows
          dpr={[1, quality === "high" ? 1.75 : 1.35]}
          camera={{ fov: 68, near: 0.06, far: 3200, position: [-60, 80, 220] }}
          gl={{ antialias: false, powerPreference: "high-performance", toneMapping: THREE.NoToneMapping }}
          onCreated={({ camera }) => {
            G.camera = camera;
          }}
          className={started ? "cursor-crosshair" : ""}
        >
          <Scene />
        </Canvas>
      )}
      <Hud />
      {(loading || err) && <Loader msg={msg} err={err} />}
      {!loading && !started && !err && <StartScreen />}
    </div>
  );
}

function Loader({ msg, err }: { msg: string; err: string }) {
  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#06121f] text-white">
      <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(rgba(120,170,255,.2) 1px, transparent 1px), linear-gradient(90deg, rgba(120,170,255,.2) 1px, transparent 1px)", backgroundSize: "32px 32px" }} />
      <div className="relative text-center">
        <div className="text-5xl font-black tracking-tight">東京駅</div>
        <div className="mt-1 text-sm uppercase tracking-[0.4em] text-sky-300">Tokyo Station · 3D CAD</div>
        {!err ? (
          <>
            <div className="mx-auto mt-8 h-1.5 w-72 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-1/3 animate-[load_1.2s_ease-in-out_infinite] rounded-full bg-sky-400" />
            </div>
            <div className="mt-4 text-sm text-slate-300">{msg}</div>
          </>
        ) : (
          <pre className="mt-6 max-h-60 max-w-2xl overflow-auto rounded-xl bg-black/50 p-4 text-left text-xs text-rose-300">{err}</pre>
        )}
      </div>
      <style>{`@keyframes load{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}`}</style>
    </div>
  );
}

function StartScreen() {
  const stats = useUI((s) => s.stats);
  const features = [
    ["🧱", "Real materials", "Procedural brick, granite, marble, slate & patinated copper with normal-mapped relief — no flat boxes"],
    ["🛗", "Working transport", "Stepped stairs, moving escalators, walkways and elevators with cabs & sliding doors"],
    ["🚄", "Live platforms", "Yamanote, Chūō, Shinkansen N700S/E5/E6/E7 arriving and departing on 20 tracks"],
    ["🏬", "~170 shops", "Ekiben, ramen, sweets, character goods — each with a detailed interior"],
    ["🧭", "Metamap-style wayfinding", "Search, step-free routing, glowing path and auto walk-through across 7 levels"],
    ["🌗", "Light & depth", "Sun shadows, ambient occlusion, bloom and a full day–night cycle"],
  ];
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-gradient-to-t from-black/85 via-black/30 to-transparent p-6 pb-10">
      <div className="w-full max-w-4xl rounded-3xl border border-white/10 bg-slate-950/75 p-7 text-white shadow-2xl backdrop-blur-xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.35em] text-sky-300">JR East · Tokyo Station map 12/2022 · digital twin</div>
            <h1 className="mt-1 text-4xl font-black tracking-tight sm:text-5xl">Tokyo Station <span className="text-sky-300">3D</span></h1>
            <p className="mt-2 max-w-xl text-sm text-slate-300">A fully walkable model of the 1914 Marunouchi brick station, the 2F/Shinkansen platforms, Gransta, Ichibangai, and the deep Metro · Sōbu · Keiyō levels.</p>
          </div>
          <button onClick={() => { G.teleport = { x: -112, y: 0, z: 0, yaw: -Math.PI / 2 }; setUI({ started: true, help: true }); }} className="rounded-2xl bg-sky-400 px-8 py-4 text-lg font-black text-slate-900 shadow-lg shadow-sky-500/30 transition hover:scale-105 hover:bg-sky-300">
            Enter the station →
          </button>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([i, t, d]) => (
            <div key={t} className="rounded-2xl bg-white/5 p-3">
              <div className="text-sm font-bold">{i} {t}</div>
              <div className="mt-1 text-xs leading-relaxed text-slate-400">{d}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 text-[11px] text-slate-500">{stats}</div>
      </div>
    </div>
  );
}
