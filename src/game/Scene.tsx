import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, Bloom, N8AO, ToneMapping, Vignette, SMAA } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { G, getUI, useUI } from "./store";
import { layerVisible } from "./visibility";
import { Atmosphere } from "./Atmosphere";
import { EscalatorSteps, Lifts, Trains, Crowd } from "./Dynamics";
import { Rig } from "./Rig";
import { floorIdOfY } from "../world/config";

function Station() {
  const built = G.built!;
  const floor = useUI((s) => s.floor);
  const cutaway = useUI((s) => s.cutaway);
  const { scene } = useThree();
  useEffect(() => {
    built.groups.forEach((g) => scene.add(g));
    return () => built.groups.forEach((g) => scene.remove(g));
  }, [built, scene]);
  useEffect(() => {
    built.groups.forEach((g, name) => (g.visible = layerVisible(name, floor, cutaway)));
  }, [built, floor, cutaway]);
  return null;
}

/** flowing chevrons along the active route (visible through walls as a faint ghost) */
function RouteLine() {
  const MAXN = 1400;
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.42);
    s.lineTo(0.34, -0.2);
    s.lineTo(0.0, -0.05);
    s.lineTo(-0.34, -0.2);
    s.closePath();
    const g = new THREE.ShapeGeometry(s);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const solid = useMemo(() => new THREE.MeshBasicMaterial({ color: "#19e0ff", side: THREE.DoubleSide, transparent: true, opacity: 0.95, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), []);
  const ghost = useMemo(() => new THREE.MeshBasicMaterial({ color: "#19e0ff", side: THREE.DoubleSide, transparent: true, opacity: 0.16, depthTest: false, depthWrite: false }), []);
  const m1 = useMemo(() => new THREE.InstancedMesh(geo, solid, MAXN), [geo, solid]);
  const m2 = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, ghost, MAXN);
    m.instanceMatrix = m1.instanceMatrix;
    return m;
  }, [geo, ghost, m1]);
  const beacon = useRef<THREE.Mesh>(null);
  const d = useMemo(() => new THREE.Object3D(), []);
  const zero = useMemo(() => new THREE.Matrix4().makeScale(0, 0, 0), []);
  useEffect(() => {
    m1.frustumCulled = false;
    m2.frustumCulled = false;
    m2.renderOrder = 5;
    m1.count = 0;
    m2.count = 0;
  }, [m1, m2]);
  useFrame(({ clock }) => {
    const r = G.route;
    const ui = getUI();
    if (!r) {
      m1.count = m2.count = 0;
      if (beacon.current) beacon.current.visible = false;
      return;
    }
    const pts = r.points;
    const t = clock.elapsedTime;
    let n = 0;
    const gap = 1.6;
    const shift = (t * 1.2) % gap;
    let carry = shift;
    for (let i = 1; i < pts.length && n < MAXN; i++) {
      const a = pts[i - 1],
        b = pts[i];
      const dx = b.x - a.x,
        dz = b.z - a.z,
        dy = b.y - a.y;
      const L = Math.hypot(dx, dz, dy);
      if (L < 0.01) continue;
      const hl = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);
      const pitch = Math.atan2(dy, Math.max(hl, 0.01));
      const fl = floorIdOfY((a.y + b.y) / 2 + (b.kind && b.kind !== "walk" ? 0.5 : 0));
      const vis = layerVisible(fl, ui.floor, ui.cutaway);
      for (let s = carry; s < L && n < MAXN; s += gap) {
        const u = s / L;
        d.position.set(a.x + dx * u, a.y + dy * u + 0.09, a.z + dz * u);
        d.rotation.set(-pitch * 0, yaw, 0, "YXZ");
        d.rotateX(-pitch);
        d.scale.setScalar(vis ? 1 : 0);
        d.updateMatrix();
        m1.setMatrixAt(n++, d.matrix);
      }
      carry = (carry + Math.ceil((L - carry) / gap) * gap) - L;
      if (carry < 0) carry = 0;
    }
    for (let i = n; i < Math.min(MAXN, n + 1); i++) m1.setMatrixAt(i, zero);
    m1.count = m2.count = n;
    m1.instanceMatrix.needsUpdate = true;
    if (beacon.current && ui.target) {
      const e = pts[pts.length - 1];
      beacon.current.visible = layerVisible(floorIdOfY(e.y), ui.floor, ui.cutaway);
      beacon.current.position.set(e.x, e.y + 2.2, e.z);
      beacon.current.scale.set(1 + Math.sin(t * 3) * 0.08, 1, 1 + Math.sin(t * 3) * 0.08);
    }
  });
  return (
    <>
      <primitive object={m1} />
      <primitive object={m2} />
      <mesh ref={beacon} visible={false}>
        <cylinderGeometry args={[0.35, 0.35, 4.4, 16, 1, true]} />
        <meshBasicMaterial color="#19e0ff" transparent opacity={0.28} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </>
  );
}

function Post({ quality }: { quality: string }) {
  if (quality === "low")
    return (
      <EffectComposer multisampling={0}>
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    );
  return (
    <EffectComposer multisampling={0}>
      <N8AO aoRadius={quality === "high" ? 2.8 : 2.2} distanceFalloff={1.0} intensity={quality === "high" ? 3.2 : 2.6} quality={quality === "high" ? "high" : "low"} halfRes={quality !== "high"} />
      <Bloom luminanceThreshold={0.85} luminanceSmoothing={0.25} intensity={quality === "high" ? 0.65 : 0.5} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <SMAA />
      <Vignette eskil={false} offset={0.28} darkness={0.55} />
    </EffectComposer>
  );
}

export function Scene() {
  const quality = useUI((s) => s.quality);
  const shadow = quality === "low" ? 0 : quality === "medium" ? 2048 : 4096;
  return (
    <>
      <Atmosphere key={shadow} shadowSize={shadow} />
      <Station />
      <EscalatorSteps />
      <Lifts />
      <Trains />
      <Crowd />
      <RouteLine />
      <Rig />
      <Post quality={quality} />
    </>
  );
}
