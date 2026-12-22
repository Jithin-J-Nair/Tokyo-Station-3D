import * as THREE from "three";
import { Builder, newWorld, type WorldData } from "../engine/builder";
import { finalizeAtlases } from "../engine/materials";
import { buildBuilding } from "./building";
import { buildHall } from "./hall";
import { buildPlatforms } from "./platforms";
import { buildUnderground } from "./underground";
import { buildCity } from "./city";
import { cabTemplate } from "./transport";

export interface BuiltWorld {
  groups: Map<string, THREE.Group>;
  world: WorldData;
  cab: THREE.Group;
  tris: number;
  ms: number;
}

export function buildWorld(): BuiltWorld {
  const t0 = performance.now();
  const world = newWorld();
  const b = new Builder(world);
  buildBuilding(b);
  buildHall(b);
  buildPlatforms(b);
  buildUnderground(b);
  buildCity(b);
  finalizeAtlases();
  const tris = b.tris;
  const groups = b.build();
  // lift cab template
  const cw = newWorld();
  const cb = new Builder(cw);
  cb.chunk = 1e6;
  cb.layer = "CAB";
  cabTemplate(cb);
  const cab = cb.build().get("CAB") ?? new THREE.Group();
  return { groups, world, cab, tris, ms: performance.now() - t0 };
}
