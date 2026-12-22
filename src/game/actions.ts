import { G, getUI, setUI, toast } from "./store";
import { floorById, floorIndex, floorIdOfY } from "../world/config";
import type { Poi } from "../engine/builder";
import { callLift } from "../engine/physics";

const SPAWN: Record<string, [number, number, number]> = {
  B5: [-46, 38, -23],
  B4: [104, 238, -17],
  B2: [-112, 0, -10],
  B1: [-13, 7, -5],
  "1F": [-80, 0, 0],
  "2F": [22, -30, 8],
  "3F": [-74, 0, 14.5],
};

export function teleportTo(x: number, y: number, z: number, yaw?: number) {
  G.walkthrough = false;
  G.teleport = { x, y, z, yaw };
}

export function gotoFloor(id: string) {
  const f = floorById(id);
  const p = G.player;
  const nav = G.nav;
  let x = SPAWN[id][0],
    z = SPAWN[id][1];
  if (nav) {
    const n = nav.nearestWalkable(floorIndex(id), p.x, p.z, 60);
    if (n >= 0) [x, z] = nav.centerOf(n);
  }
  teleportTo(x, f.y, z);
  toast(`Floor ${id} · ${f.name}`);
}

export function floorStep(d: number) {
  const ids = ["B5", "B4", "B2", "B1", "1F", "2F", "3F"];
  const i = Math.max(0, Math.min(ids.length - 1, ids.indexOf(G.player.floor) + d));
  gotoFloor(ids[i]);
}

export function routeTo(poi: Poi) {
  const nav = G.nav;
  if (!nav) return;
  const p = G.player;
  const r = nav.find({ x: p.x, y: p.y, z: p.z }, { x: poi.x, y: poi.y, z: poi.z }, getUI().stepFree);
  if (!r) {
    toast(getUI().stepFree ? "No step-free route found – try turning step-free off" : "No route found from here");
    G.route = null;
    setUI({ routeInfo: null, target: poi });
    return;
  }
  G.route = r;
  G.routeProgress = 0;
  setUI({ routeInfo: r, target: poi, panel: "route" });
  toast(`Route: ${Math.round(r.dist)} m · ~${Math.max(1, Math.round(r.seconds / 60))} min`);
}
export function clearRoute() {
  G.route = null;
  G.walkthrough = false;
  setUI({ routeInfo: null, target: null });
}
export function startWalkthrough() {
  if (!G.route) return;
  G.routeProgress = 0;
  G.walkthrough = true;
  setUI({ cam: getUI().cam === "fps" ? "tps" : getUI().cam });
}
export function liftGo(y: number) {
  const L = G.player.lift;
  if (L) callLift(L, y);
}
export function useAction() {
  const p = G.player;
  if (p.lift) return;
  if (G.nearestLiftDoor) {
    callLift(G.nearestLiftDoor.lift, G.nearestLiftDoor.y);
    toast("Elevator called");
    return;
  }
  if (G.nearestPoi) setUI({ selected: G.nearestPoi, panel: "search" });
}
export const currentFloor = () => floorIdOfY(G.player.y);
