import { FLOORS } from "../world/config";

const idx = (id: string) => FLOORS.findIndex((f) => f.id === id);

/** which layers are drawn, given the player's floor and cutaway setting */
export function layerVisible(layer: string, floor: string, cutaway: boolean): boolean {
  const cur = idx(floor);
  const i = idx(layer);
  const ground = idx("1F");
  if (layer === "CITY" || layer === "TRAIN" || layer === "CAB") return true;
  if (layer === "EXT" || layer === "ROOF") {
    if (cutaway) return false;
    return cur >= idx("B1");
  }
  if (i < 0) return true;
  if (cutaway) {
    if (i > cur) return false;
    if (cur >= ground && i < idx("B1")) return false;
    return true;
  }
  if (cur < ground && i > ground) return false; // underground: upper floors hidden
  if (cur >= ground && i < idx("B1")) return false; // above ground: deep levels hidden
  return true;
}
