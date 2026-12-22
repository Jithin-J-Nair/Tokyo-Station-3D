import { useSyncExternalStore } from "react";
import type { BuiltWorld } from "../world";
import type { Physics, PlayerState } from "../engine/physics";
import { newPlayer } from "../engine/physics";
import type { Nav, Route } from "../engine/nav";
import type { Poi } from "../engine/builder";

export type CamMode = "fps" | "tps" | "orbit";
export type Quality = "low" | "medium" | "high";

/** Non-reactive per-frame game data */
export const G = {
  built: null as BuiltWorld | null,
  physics: null as Physics | null,
  nav: null as Nav | null,
  player: newPlayer(),
  keys: new Set<string>(),
  yawVel: 0,
  pitchVel: 0,
  locked: false,
  route: null as Route | null,
  routeProgress: 0,
  walkthrough: false,
  teleport: null as null | { x: number; y: number; z: number; yaw?: number },
  nearestPoi: null as Poi | null,
  nearestLiftDoor: null as null | { lift: import("../engine/builder").LiftState; y: number },
  crowd: {} as Record<string, number>,
  orbit: { yaw: 0.8, pitch: 0.55, dist: 60, tx: 20, ty: 5, tz: 0 },
  stamps: new Set<string>(),
  camera: null as import("three").Camera | null,
};

export interface UIState {
  loading: boolean;
  loadMsg: string;
  started: boolean;
  floor: string;
  cam: CamMode;
  cutaway: boolean;
  quality: Quality;
  clock: number; // hours
  clockRun: boolean;
  panel: "search" | "route" | "none";
  mapMode: "mini" | "blueprint" | "off";
  help: boolean;
  selected: Poi | null;
  target: Poi | null;
  stepFree: boolean;
  routeInfo: Route | null;
  search: string;
  cat: string;
  stampCount: number;
  toast: string;
  showLabels: boolean;
  liftUI: null | { id: string; name: string; stops: { y: number; floor: string }[]; curY: number };
  hint: string;
  stats: string;
}

let state: UIState = {
  loading: true,
  loadMsg: "Preparing blueprint…",
  started: false,
  floor: "1F",
  cam: "tps",
  cutaway: false,
  quality: ((new URLSearchParams(typeof location !== "undefined" ? location.search : "").get("q") as Quality) || "medium"),
  clock: 11.5,
  clockRun: false,
  panel: "none",
  mapMode: "mini",
  help: true,
  selected: null,
  target: null,
  stepFree: false,
  routeInfo: null,
  search: "",
  cat: "All",
  stampCount: 0,
  toast: "",
  showLabels: true,
  liftUI: null,
  hint: "",
  stats: "",
};
const subs = new Set<() => void>();
export const getUI = () => state;
export function setUI(p: Partial<UIState>) {
  state = { ...state, ...p };
  subs.forEach((f) => f());
}
export function useUI<T>(sel: (s: UIState) => T): T {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => sel(state)
  );
}
let toastTimer: number | undefined;
export function toast(msg: string) {
  setUI({ toast: msg });
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => setUI({ toast: "" }), 3200);
}
export type { PlayerState };

if (typeof window !== "undefined") (window as unknown as { __G: unknown }).__G = { G, getUI, setUI };
