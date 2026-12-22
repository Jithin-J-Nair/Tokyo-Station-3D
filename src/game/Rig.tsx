import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { G, getUI, setUI, toast } from "./store";
import { updateLifts, callLift, zoneY } from "../engine/physics";
import { useAction, floorStep, liftGo } from "./actions";
import { floorIdOfY } from "../world/config";

const STAMPS: { id: string; name: string }[] = [
  { id: "silver-bell", name: "Silver Bell" },
  { id: "dome--1", name: "North Dome" },
  { id: "dome-1", name: "South Dome" },
  { id: "gallery", name: "Station Gallery" },
  { id: "plat-7", name: "Platforms 14/15 · Shinkansen" },
  { id: "plat-6", name: "Platforms 22/23 · Hayabusa" },
  { id: "keiyo-pass", name: "Keiyō Passage" },
  { id: "sobu-conc", name: "Sōbu Line · B5" },
  { id: "metro-lift", name: "Marunouchi Plaza" },
];
export const STAMP_LIST = STAMPS;

function makeAvatar() {
  const g = new THREE.Group();
  const M = (c: string, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const skin = M("#e8bd9a", 0.8),
    jacket = M("#1e3a5f", 0.6),
    pants = M("#2a2f3a", 0.8),
    shoe = M("#f2f2f2", 0.5),
    hair = M("#15110e", 0.9),
    bag = M("#c93a2f", 0.6);
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = g) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  add(new THREE.CapsuleGeometry(0.19, 0.42, 4, 12), jacket, 0, 1.18, 0);
  add(new THREE.CylinderGeometry(0.1, 0.12, 0.12, 12), skin, 0, 1.55, 0);
  add(new THREE.SphereGeometry(0.125, 16, 12), skin, 0, 1.7, 0);
  const h = add(new THREE.SphereGeometry(0.133, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, 0, 1.72, -0.01);
  h.rotation.x = -0.25;
  add(new THREE.BoxGeometry(0.3, 0.4, 0.14), bag, 0, 1.2, -0.22);
  add(new THREE.SphereGeometry(0.012, 6, 6), M("#000"), -0.04, 1.72, 0.12);
  add(new THREE.SphereGeometry(0.012, 6, 6), M("#000"), 0.04, 1.72, 0.12);
  const mkLimb = (x: number, y: number, len: number, r: number, mat: THREE.Material, tip?: THREE.Material) => {
    const p = new THREE.Group();
    p.position.set(x, y, 0);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 3, 8), mat);
    m.position.y = -len / 2 - r * 0.4;
    m.castShadow = true;
    p.add(m);
    if (tip) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(r * 2.1, 0.07, r * 3.4), tip);
      t.position.set(0, -len - r * 0.9, r * 0.5);
      p.add(t);
    }
    g.add(p);
    return p;
  };
  const legL = mkLimb(-0.09, 0.82, 0.62, 0.075, pants, shoe),
    legR = mkLimb(0.09, 0.82, 0.62, 0.075, pants, shoe),
    armL = mkLimb(-0.26, 1.42, 0.45, 0.05, jacket, skin),
    armR = mkLimb(0.26, 1.42, 0.45, 0.05, jacket, skin);
  return { g, legL, legR, armL, armR };
}

export function Rig() {
  const { camera, gl } = useThree();
  const av = useMemo(makeAvatar, []);
  const avRef = useRef<THREE.Group>(null);
  const heading = useRef(Math.PI / 2);
  const poiT = useRef(0);
  const liftId = useRef<string | null>(null);
  const bob = useRef(0);
  const dragging = useRef(false);

  useEffect(() => {
    const el = gl.domElement;
    const dn = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      G.keys.add(e.code);
      const ui = getUI();
      if (!ui.started) return;
      switch (e.code) {
        case "KeyC":
          setUI({ cam: ui.cam === "tps" ? "fps" : ui.cam === "fps" ? "orbit" : "tps" });
          if (ui.cam === "fps") {
            G.orbit.tx = G.player.x;
            G.orbit.ty = G.player.y + 2;
            G.orbit.tz = G.player.z;
          }
          break;
        case "KeyE":
          useAction();
          break;
        case "KeyM":
          setUI({ mapMode: ui.mapMode === "mini" ? "off" : "mini" });
          break;
        case "KeyP":
          setUI({ mapMode: ui.mapMode === "blueprint" ? "mini" : "blueprint" });
          break;
        case "KeyF":
          setUI({ cutaway: !ui.cutaway });
          break;
        case "KeyN":
          setUI({ clock: ui.clock > 7 && ui.clock < 17 ? 21.5 : 12 });
          break;
        case "KeyT":
          setUI({ clockRun: !ui.clockRun });
          break;
        case "KeyH":
          setUI({ help: !ui.help });
          break;
        case "KeyL":
          setUI({ showLabels: !ui.showLabels });
          break;
        case "KeyZ":
          floorStep(-1);
          break;
        case "KeyX":
          floorStep(1);
          break;
        case "Escape":
          G.walkthrough = false;
          if (document.pointerLockElement) document.exitPointerLock();
          break;
        default:
          if (e.code.startsWith("Digit") && G.player.lift) {
            const n = parseInt(e.code.slice(5), 10);
            const stops = [...G.player.lift.stops].sort((a, b) => a.y - b.y);
            if (stops[n - 1]) liftGo(stops[n - 1].y);
          }
      }
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => G.keys.delete(e.code);
    const mm = (e: MouseEvent) => {
      const ui = getUI();
      if (!ui.started) return;
      if (document.pointerLockElement === el || dragging.current) {
        const k = 0.0024;
        if (ui.cam === "orbit") {
          G.orbit.yaw -= e.movementX * k;
          G.orbit.pitch = Math.max(-0.2, Math.min(1.5, G.orbit.pitch + e.movementY * k));
        } else {
          G.player.yaw -= e.movementX * k;
          G.player.pitch = Math.max(-1.3, Math.min(1.3, G.player.pitch - e.movementY * k * (ui.cam === "tps" ? -1 : 1)));
        }
      }
    };
    const md = (e: MouseEvent) => {
      if (!getUI().started) return;
      dragging.current = true;
      if (e.button === 0 && getUI().cam !== "orbit" && !document.pointerLockElement) el.requestPointerLock?.();
    };
    const mu = () => (dragging.current = false);
    const wh = (e: WheelEvent) => {
      const ui = getUI();
      if (ui.cam === "orbit") G.orbit.dist = Math.max(6, Math.min(420, G.orbit.dist * (1 + Math.sign(e.deltaY) * 0.1)));
    };
    const pl = () => (G.locked = document.pointerLockElement === el);
    window.addEventListener("keydown", dn);
    window.addEventListener("keyup", up);
    window.addEventListener("mousemove", mm);
    el.addEventListener("mousedown", md);
    window.addEventListener("mouseup", mu);
    el.addEventListener("wheel", wh, { passive: true });
    document.addEventListener("pointerlockchange", pl);
    window.addEventListener("blur", () => G.keys.clear());
    return () => {
      window.removeEventListener("keydown", dn);
      window.removeEventListener("keyup", up);
      window.removeEventListener("mousemove", mm);
      el.removeEventListener("mousedown", md);
      window.removeEventListener("mouseup", mu);
      el.removeEventListener("wheel", wh);
      document.removeEventListener("pointerlockchange", pl);
    };
  }, [gl]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    G.camera = camera;
    const built = G.built!;
    const world = built.world;
    const phys = G.physics!;
    const p = G.player;
    const ui = getUI();
    updateLifts(world, dt);
    const t = state.clock.elapsedTime;

    if (ui.clockRun) setUI({ clock: (ui.clock + dt * 0.02) % 24 });

    if (!ui.started) {
      // cinematic orbit around the station
      const a = t * 0.05 + 2.2;
      camera.position.set(-40 + Math.cos(a) * 250, 90 + Math.sin(t * 0.2) * 12, Math.sin(a) * 230);
      camera.lookAt(15, 14, 0);
      if (avRef.current) avRef.current.visible = false;
      return;
    }

    if (G.teleport) {
      const tp = G.teleport;
      p.x = tp.x;
      p.y = tp.y;
      p.z = tp.z;
      if (tp.yaw !== undefined) p.yaw = tp.yaw;
      p.lift = null;
      p.zone = null;
      const g = phys.ground(p.x, p.z, p.y, null);
      if (g) p.zone = g.zone;
      p.floor = floorIdOfY(p.y);
      G.teleport = null;
      G.orbit.tx = p.x;
      G.orbit.ty = p.y + 2;
      G.orbit.tz = p.z;
    }

    // ---- movement input
    const k = G.keys;
    const fw = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0);
    const st = (k.has("KeyD") ? 1 : 0) - (k.has("KeyA") ? 1 : 0);
    const turn = (k.has("ArrowLeft") ? 1 : 0) - (k.has("ArrowRight") ? 1 : 0);
    const run = k.has("ShiftLeft") || k.has("ShiftRight");
    if (ui.cam === "orbit") {
      const o = G.orbit;
      const sp = (run ? 90 : 35) * dt;
      o.tx += (-Math.sin(o.yaw) * fw + Math.cos(o.yaw) * st) * -sp;
      o.tz += (-Math.cos(o.yaw) * fw - Math.sin(o.yaw) * st) * -sp;
      o.ty += ((k.has("KeyR") ? 1 : 0) - (k.has("KeyV") ? 1 : 0)) * sp * 0.6;
      o.yaw += turn * dt * 1.4 * -1;
    } else p.yaw += turn * dt * 1.9;

    if (G.walkthrough && G.route) {
      followRoute(dt);
    } else if (ui.cam !== "orbit" || true) {
      let dx = 0,
        dz = 0;
      const ang = ui.cam === "orbit" ? G.orbit.yaw : p.yaw;
      if (ui.cam === "orbit") {
        // in orbit mode the avatar still responds to arrow keys only
        const f2 = (k.has("ArrowUp") ? 1 : 0) - (k.has("ArrowDown") ? 1 : 0);
        dx = -Math.sin(ang) * f2;
        dz = -Math.cos(ang) * f2;
      } else {
        dx = -Math.sin(ang) * fw + Math.cos(ang) * st;
        dz = -Math.cos(ang) * fw - Math.sin(ang) * st;
      }
      const l = Math.hypot(dx, dz);
      if (l > 1) {
        dx /= l;
        dz /= l;
      }
      phys.step(p, dt, dx, dz, run ? 9.5 : 4.6);
      if (l > 0.05) {
        const target = Math.atan2(dx, dz);
        let d = target - heading.current;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        heading.current += d * Math.min(1, dt * 12);
        p.phase += dt * (run ? 11 : 7.5);
      }
    }
    p.floor = floorIdOfY(p.y);
    if (p.floor !== ui.floor) setUI({ floor: p.floor });

    // ---- avatar
    const a = avRef.current;
    if (a) {
      a.visible = ui.cam !== "fps";
      a.position.set(p.x, p.y, p.z);
      a.rotation.y = heading.current;
      const sw = Math.sin(p.phase) * (p.moving ? 0.7 : 0);
      av.legL.rotation.x = sw;
      av.legR.rotation.x = -sw;
      av.armL.rotation.x = -sw * 0.8;
      av.armR.rotation.x = sw * 0.8;
    }

    // ---- camera
    const head = new THREE.Vector3(p.x, p.y + 1.62, p.z);
    if (ui.cam === "fps") {
      if (p.moving) bob.current += dt * (run ? 11 : 7.5);
      camera.position.set(p.x, p.y + 1.62 + (p.moving ? Math.sin(bob.current) * 0.025 : 0), p.z);
      camera.rotation.set(p.pitch, p.yaw, 0, "YXZ");
    } else if (ui.cam === "tps") {
      const d = 3.8;
      const cp = Math.max(-0.9, Math.min(1.1, p.pitch));
      const dirx = Math.sin(p.yaw) * Math.cos(cp),
        dirz = Math.cos(p.yaw) * Math.cos(cp);
      const diry = Math.sin(cp);
      let dist = d;
      for (let s = 0.4; s <= d; s += 0.25) {
        if (phys.blockedPoint(head.x + dirx * s, head.y + 0.3 + diry * s * 0 + 0 - cp * 0 + (head.y > 0 ? 0 : 0) + diry * s - 0.0, head.z + dirz * s)) {
          dist = Math.max(0.6, s - 0.3);
          break;
        }
      }
      camera.position.set(head.x + dirx * dist, head.y + 0.35 + diry * dist, head.z + dirz * dist);
      camera.lookAt(head.x, head.y + 0.1, head.z);
    } else {
      const o = G.orbit;
      camera.position.set(o.tx + o.dist * Math.sin(o.yaw) * Math.cos(o.pitch), o.ty + o.dist * Math.sin(o.pitch), o.tz + o.dist * Math.cos(o.yaw) * Math.cos(o.pitch));
      camera.lookAt(o.tx, o.ty, o.tz);
    }

    // ---- point-of-interest / lift / stamps (5 Hz)
    poiT.current += dt;
    if (poiT.current > 0.2) {
      poiT.current = 0;
      let best: (typeof world.pois)[number] | null = null,
        bd = 7.5;
      for (const poi of world.pois) {
        if (Math.abs(poi.y - p.y) > 3) continue;
        const d = Math.hypot(poi.x - p.x, poi.z - p.z);
        if (d < bd) {
          bd = d;
          best = poi;
        }
      }
      G.nearestPoi = best;
      let ld: (typeof world.liftDoors)[number] | null = null,
        ldd = 3.4;
      for (const d of world.liftDoors) {
        if (Math.abs(d.y - p.y) > 1.2) continue;
        const dd = Math.hypot(d.x - p.x, d.z - p.z);
        if (dd < ldd) {
          ldd = dd;
          ld = d;
        }
      }
      G.nearestLiftDoor = ld ? { lift: ld.lift, y: ld.y } : null;
      let hint = "";
      if (p.lift) hint = "In elevator — press 1-9 or tap a floor button";
      else if (G.nearestLiftDoor) hint = `E · Call elevator (${G.nearestLiftDoor.lift.name})`;
      else if (best) hint = `E · ${best.name}`;
      else if (p.zone?.kind === "escalator") hint = "Riding escalator — stand on the right";
      else if (p.zone?.kind === "walkway") hint = "Moving walkway";
      if (hint !== ui.hint) setUI({ hint });
      // lift UI
      const L = p.lift;
      if (L && liftId.current !== L.id) {
        liftId.current = L.id;
        setUI({ liftUI: { id: L.id, name: L.name, stops: [...L.stops].sort((a, b) => a.y - b.y), curY: L.curY } });
      } else if (!L && liftId.current) {
        liftId.current = null;
        setUI({ liftUI: null });
      } else if (L && ui.liftUI && Math.abs(ui.liftUI.curY - L.curY) > 0.5) setUI({ liftUI: { ...ui.liftUI, curY: L.curY } });
      // stamps
      for (const s of STAMPS) {
        if (G.stamps.has(s.id)) continue;
        const poi = world.pois.find((q) => q.id === s.id);
        if (poi && Math.abs(poi.y - p.y) < 3 && Math.hypot(poi.x - p.x, poi.z - p.z) < 6) {
          G.stamps.add(s.id);
          setUI({ stampCount: G.stamps.size });
          toast(`🔖 Stamp collected: ${s.name}  (${G.stamps.size}/${STAMPS.length})`);
        }
      }
    }
    void callLift;
    void zoneY;
  });

  function followRoute(dt: number) {
    const r = G.route!;
    const p = G.player;
    const pts = r.points;
    let s = G.routeProgress;
    // locate segment
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i];
      const len = Math.hypot(b.x - a.x, b.z - a.z, (b.y - a.y) * 0.6);
      const isLink = b.kind && b.kind !== "walk";
      const speed = b.kind === "lift" ? 7 : isLink ? 2.2 : 5.2;
      if (s <= acc + len || i === pts.length - 1) {
        const u = Math.max(0, Math.min(1, (s - acc) / Math.max(0.001, len)));
        p.x = a.x + (b.x - a.x) * u;
        p.z = a.z + (b.z - a.z) * u;
        p.y = a.y + (b.y - a.y) * u;
        if (len > 0.1) {
          const target = Math.atan2(b.x - a.x, b.z - a.z);
          let d = target - heading.current;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          heading.current += d * Math.min(1, dt * 8);
          if (getUI().cam !== "orbit") {
            let dy = Math.PI + target - p.yaw;
            while (dy > Math.PI) dy -= Math.PI * 2;
            while (dy < -Math.PI) dy += Math.PI * 2;
            p.yaw += dy * Math.min(1, dt * 3);
          }
        }
        G.routeProgress += speed * dt;
        p.phase += dt * 8;
        p.moving = true;
        p.zone = null;
        p.lift = null;
        break;
      }
      acc += len;
    }
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z, (pts[i].y - pts[i - 1].y) * 0.6);
    if (G.routeProgress >= total - 0.2) {
      G.walkthrough = false;
      toast("🏁 You have arrived");
      const g = G.physics!.ground(p.x, p.z, p.y, null);
      if (g) p.zone = g.zone;
    }
  }

  return (
    <group ref={avRef}>
      <primitive object={av.g} />
    </group>
  );
}
