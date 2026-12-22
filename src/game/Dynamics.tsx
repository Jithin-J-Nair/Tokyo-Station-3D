import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { G, getUI } from "./store";
import { layerVisible } from "./visibility";
import { getMaterial } from "../engine/materials";
import { buildTrain } from "../world/trains";
import { rng } from "../engine/textures";
import { floorIdOfY } from "../world/config";

/* ---------------------------------------------------------------- */
/*  Escalator steps (instanced, ride along the incline)               */
/* ---------------------------------------------------------------- */
export function EscalatorSteps() {
  const world = G.built!.world;
  const byLayer = useMemo(() => {
    const m = new Map<string, typeof world.escalators>();
    for (const e of world.escalators) {
      const a = m.get(e.layer) ?? [];
      a.push(e);
      m.set(e.layer, a);
    }
    return m;
  }, [world]);
  const geo = useMemo(() => {
    const tread = new THREE.BoxGeometry(0.96, 0.05, 0.4);
    tread.translate(0, -0.01, 0.2);
    const riser = new THREE.BoxGeometry(0.96, 0.17, 0.03);
    riser.translate(0, -0.095, 0.02);
    const grooves: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 6; i++) {
      const g = new THREE.BoxGeometry(0.96, 0.012, 0.016);
      g.translate(0, 0.02, 0.04 + i * 0.065);
      grooves.push(g);
    }
    const parts = [tread, riser, ...grooves].map((g) => {
      const n = g.toNonIndexed();
      n.deleteAttribute("uv");
      return n;
    });
    return mergeGeometries(parts)!;
  }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b9bec4", metalness: 0.85, roughness: 0.35, envMapIntensity: 1.4 }), []);
  const groups = useRef<{ layer: string; mesh: THREE.InstancedMesh; list: typeof world.escalators; counts: number[] }[]>([]);
  const root = useRef<THREE.Group>(null);
  useEffect(() => {
    const r = root.current!;
    groups.current = [];
    byLayer.forEach((list, layer) => {
      const counts = list.map((e) => Math.max(4, Math.floor(e.len / 0.4 / 1) * 1));
      const total = counts.reduce((a, b) => a + b, 0);
      const mesh = new THREE.InstancedMesh(geo, mat, total);
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      r.add(mesh);
      groups.current.push({ layer, mesh, list, counts });
    });
    return () => {
      groups.current.forEach((g) => {
        r.remove(g.mesh);
        g.mesh.dispose();
      });
    };
  }, [byLayer, geo, mat]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const frame = useRef(0);
  useFrame(({ clock }) => {
    frame.current++;
    const ui = getUI();
    const t = clock.elapsedTime;
    for (const g of groups.current) {
      const vis = layerVisible(g.layer, ui.floor, ui.cutaway);
      g.mesh.visible = vis;
      if (!vis) continue;
      let k = 0;
      g.list.forEach((e, ei) => {
        const n = g.counts[ei];
        const spacing = e.len / n;
        const ang = Math.atan2(e.ux, e.uz);
        const slope = (e.yHigh - e.yLow) / e.len;
        for (let i = 0; i < n; i++) {
          let s = (i * spacing + e.rising * t * 0.45) % e.len;
          if (s < 0) s += e.len;
          dummy.position.set(e.cx + e.ux * s, e.yLow + slope * s, e.cz + e.uz * s);
          dummy.rotation.set(0, ang, 0);
          dummy.updateMatrix();
          g.mesh.setMatrixAt(k++, dummy.matrix);
        }
      });
      g.mesh.instanceMatrix.needsUpdate = true;
    }
  });
  return <group ref={root} />;
}

/* ---------------------------------------------------------------- */
/*  Lifts : cabs + sliding doors                                      */
/* ---------------------------------------------------------------- */
export function Lifts() {
  const built = G.built!;
  const world = built.world;
  const cabRefs = useRef<(THREE.Group | null)[]>([]);
  const leafRefs = useRef<(THREE.Mesh | null)[]>([]);
  const angs = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of world.liftDoors) m.set(d.lift.id, d.ang);
    return m;
  }, [world]);
  const leafGeo = useMemo(() => new THREE.BoxGeometry(0.56, 2.1, 0.05), []);
  const leafMat = useMemo(() => getMaterial("steel"), []);
  useFrame(() => {
    const ui = getUI();
    world.lifts.forEach((L, i) => {
      const g = cabRefs.current[i];
      if (g) {
        g.position.set(L.x, L.curY, L.z);
        g.rotation.y = angs.get(L.id) ?? 0;
        g.visible = true;
      }
    });
    world.liftDoors.forEach((d, i) => {
      const a = leafRefs.current[i * 2],
        b = leafRefs.current[i * 2 + 1];
      if (!a || !b) return;
      const vis = layerVisible(d.layer, ui.floor, ui.cutaway);
      a.visible = b.visible = vis;
      if (!vis) return;
      const L = d.lift;
      const open = Math.abs(L.curY - d.y) < 0.09 ? L.door : 0;
      const off = 0.28 + open * 0.56;
      a.position.set(d.x - d.dx * off, d.y + 1.05, d.z - d.dz * off);
      b.position.set(d.x + d.dx * off, d.y + 1.05, d.z + d.dz * off);
      a.rotation.y = b.rotation.y = d.ang;
    });
  });
  return (
    <group>
      {world.lifts.map((L, i) => (
        <group key={L.id} ref={(el) => void (cabRefs.current[i] = el)}>
          <primitive object={built.cab.clone()} />
        </group>
      ))}
      {world.liftDoors.map((_, i) => (
        <group key={i}>
          <mesh ref={(el) => void (leafRefs.current[i * 2] = el)} geometry={leafGeo} material={leafMat} />
          <mesh ref={(el) => void (leafRefs.current[i * 2 + 1] = el)} geometry={leafGeo} material={leafMat} />
        </group>
      ))}
    </group>
  );
}

/* ---------------------------------------------------------------- */
/*  Trains                                                            */
/* ---------------------------------------------------------------- */
export function Trains() {
  const world = G.built!.world;
  const items = useMemo(() => {
    const r = rng(4242);
    return world.trains.map((t, i) => {
      const g = buildTrain(t.spec);
      g.position.set(t.x, t.y, t.z);
      const dwell = 26 + r() * 40;
      const move = 18;
      return { t, g, dir: (i % 2 ? 1 : -1) as 1 | -1, dwell, move, T: dwell + 2 * move + 10 + r() * 20, off: r() * 200, anim: t.track >= 0 };
    });
  }, [world]);
  const root = useRef<THREE.Group>(null);
  useEffect(() => {
    const r = root.current!;
    items.forEach((it) => r.add(it.g));
    return () => {
      items.forEach((it) => r.remove(it.g));
    };
  }, [items]);
  useFrame(({ clock }) => {
    const ui = getUI();
    const D = 380;
    for (const it of items) {
      const vis = layerVisible(it.t.layer, ui.floor, ui.cutaway);
      it.g.visible = vis;
      if (!vis) continue;
      if (!it.anim) {
        it.g.rotation.y = it.dir > 0 ? 0 : Math.PI;
        continue;
      }
      const u = (clock.elapsedTime + it.off) % it.T;
      let z = 0;
      let show = true;
      if (u < it.dwell) z = 0;
      else if (u < it.dwell + it.move) {
        const s = (u - it.dwell) / it.move;
        z = it.dir * D * s * s;
      } else if (u < it.dwell + 2 * it.move) {
        const s = (u - it.dwell - it.move) / it.move;
        z = -it.dir * D * (1 - s) * (1 - s);
      } else show = false;
      it.g.visible = show && vis && Math.abs(z) < 330;
      it.g.rotation.y = it.dir > 0 ? 0 : Math.PI;
      it.g.position.z = it.t.z + z;
    }
  });
  return <group ref={root} />;
}

/* ---------------------------------------------------------------- */
/*  Crowd – instanced pedestrians walking along corridors             */
/* ---------------------------------------------------------------- */
const N_NPC = 520;
export function Crowd() {
  const world = G.built!.world;
  const data = useMemo(() => {
    const r = rng(99);
    const lanes = world.lanes.filter((l) => Math.hypot(l.x1 - l.x0, l.z1 - l.z0) > 8);
    const wts = lanes.map((l) => Math.hypot(l.x1 - l.x0, l.z1 - l.z0) * l.density);
    const tot = wts.reduce((a, b) => a + b, 0);
    const shirt = ["#2f4b7c", "#b23a48", "#3b7a57", "#e0a458", "#6d597a", "#f2f2f2", "#222a35", "#c9ada7", "#4a7c8c", "#8a5a44", "#d9d4c5"];
    const pants = ["#262b36", "#3a3f4a", "#5a4a3a", "#1b1b1d", "#4a5568", "#2f3e5c"];
    const skin = ["#f0c9a8", "#e8bd9a", "#d9a982", "#c78f67", "#a8714c"];
    const arr: { lane: number; t: number; dir: number; sp: number; lat: number; ph: number; h: number; c: THREE.Color; p: THREE.Color; s: THREE.Color; bag: boolean; w: number }[] = [];
    lanes.forEach((l, li) => {
      const n = Math.max(1, Math.round((wts[li] / tot) * N_NPC));
      for (let i = 0; i < n && arr.length < N_NPC; i++)
        arr.push({
          lane: li,
          t: r(),
          dir: r() < 0.5 ? 1 : -1,
          sp: 0.9 + r() * 0.8,
          lat: (r() - 0.5) * l.w * 0.9,
          ph: r() * 10,
          h: 0.92 + r() * 0.18,
          c: new THREE.Color(shirt[Math.floor(r() * shirt.length)]),
          p: new THREE.Color(pants[Math.floor(r() * pants.length)]),
          s: new THREE.Color(skin[Math.floor(r() * skin.length)]),
          bag: r() < 0.45,
          w: r() < 0.5 ? 1 : 0,
        });
    });
    return { lanes, arr };
  }, [world]);
  const n = data.arr.length;
  const mk = (g: THREE.BufferGeometry, mat: THREE.Material) => {
    const m = new THREE.InstancedMesh(g, mat, n);
    m.frustumCulled = false;
    m.castShadow = true;
    return m;
  };
  const meshes = useMemo(() => {
    const std = (c = "#ffffff") => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
    const torsoG = new THREE.CapsuleGeometry(0.17, 0.42, 3, 8);
    torsoG.translate(0, 1.18, 0);
    const headG = new THREE.SphereGeometry(0.115, 10, 8);
    headG.translate(0, 1.68, 0);
    const legG = new THREE.CapsuleGeometry(0.065, 0.62, 2, 6);
    legG.translate(0, -0.4, 0);
    const armG = new THREE.CapsuleGeometry(0.045, 0.5, 2, 6);
    armG.translate(0, -0.3, 0);
    const bagG = new THREE.BoxGeometry(0.28, 0.36, 0.14);
    bagG.translate(0, 1.2, -0.2);
    const o = {
      torso: mk(torsoG, std()),
      head: mk(headG, std()),
      legL: mk(legG, std()),
      legR: mk(legG, std()),
      armL: mk(armG, std()),
      armR: mk(armG, std()),
      bag: mk(bagG, std("#3a3f4a")),
    };
    data.arr.forEach((a, i) => {
      o.torso.setColorAt(i, a.c);
      o.armL.setColorAt(i, a.c);
      o.armR.setColorAt(i, a.c);
      o.head.setColorAt(i, a.s);
      o.legL.setColorAt(i, a.p);
      o.legR.setColorAt(i, a.p);
    });
    return o;
  }, [data]);
  const root = useRef<THREE.Group>(null);
  useEffect(() => {
    const r = root.current!;
    Object.values(meshes).forEach((m) => r.add(m));
    return () => Object.values(meshes).forEach((m) => r.remove(m));
  }, [meshes]);
  const d = useMemo(() => new THREE.Object3D(), []);
  const zero = useMemo(() => new THREE.Matrix4().makeScale(0, 0, 0), []);
  const acc = useRef(0);
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05);
    const ui = getUI();
    const p = G.player;
    const crowd: Record<string, number> = {};
    const t = performance.now() / 1000;
    for (let i = 0; i < n; i++) {
      const a = data.arr[i];
      const l = data.lanes[a.lane];
      const len = Math.hypot(l.x1 - l.x0, l.z1 - l.z0);
      a.t += (a.dir * a.sp * dt) / len;
      if (a.t > 1) {
        a.t = 1;
        a.dir = -1;
      } else if (a.t < 0) {
        a.t = 0;
        a.dir = 1;
      }
      crowd[l.floor] = (crowd[l.floor] ?? 0) + 1;
      const ux = (l.x1 - l.x0) / len,
        uz = (l.z1 - l.z0) / len;
      const x = l.x0 + (l.x1 - l.x0) * a.t - uz * a.lat,
        z = l.z0 + (l.z1 - l.z0) * a.t + ux * a.lat;
      const vis = layerVisible(l.floor, ui.floor, ui.cutaway) && Math.abs(x - p.x) < 90 && Math.abs(z - p.z) < 90 && Math.abs(l.y - p.y) < 40;
      const set = (m: THREE.InstancedMesh) => m.setMatrixAt(i, zero);
      if (!vis) {
        set(meshes.torso);
        set(meshes.head);
        set(meshes.legL);
        set(meshes.legR);
        set(meshes.armL);
        set(meshes.armR);
        set(meshes.bag);
        continue;
      }
      const yaw = Math.atan2(a.dir * ux, a.dir * uz);
      const ph = t * 5.2 * a.sp + a.ph;
      const bob = Math.abs(Math.sin(ph)) * 0.03;
      const place = (m: THREE.InstancedMesh, ox: number, oy: number, rx: number) => {
        d.position.set(x, l.y + bob + oy * a.h, z);
        d.rotation.set(rx, yaw, 0, "YXZ");
        d.scale.set(1, a.h, 1);
        d.translateX(ox);
        d.updateMatrix();
        m.setMatrixAt(i, d.matrix);
      };
      place(meshes.torso, 0, 0, 0);
      place(meshes.head, 0, 0, 0);
      place(meshes.legL, -0.09, 0.78, Math.sin(ph) * 0.65);
      place(meshes.legR, 0.09, 0.78, -Math.sin(ph) * 0.65);
      place(meshes.armL, -0.24, 1.4, -Math.sin(ph) * 0.5);
      place(meshes.armR, 0.24, 1.4, Math.sin(ph) * 0.5);
      if (a.bag) place(meshes.bag, 0, 0, 0);
      else meshes.bag.setMatrixAt(i, zero);
    }
    acc.current += dt;
    if (acc.current > 0.5) {
      acc.current = 0;
      G.crowd = crowd;
    }
    Object.values(meshes).forEach((m) => (m.instanceMatrix.needsUpdate = true));
    void floorIdOfY;
  });
  return <group ref={root} />;
}
