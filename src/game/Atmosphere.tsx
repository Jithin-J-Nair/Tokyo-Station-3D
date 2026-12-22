import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { G, getUI } from "./store";
import { applyTimeOfDay } from "../engine/materials";

const skyVert = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const skyFrag = `
varying vec3 vDir;
uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uGround; uniform vec3 uSun; uniform vec3 uSunCol; uniform float uNight;
float hash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHor, uTop, pow(clamp(h,0.0,1.0), 0.45));
  col = mix(col, uGround, smoothstep(0.0, -0.25, h));
  float s = max(dot(d, normalize(uSun)), 0.0);
  col += uSunCol * (pow(s, 900.0)*6.0 + pow(s, 24.0)*0.35) * (1.0-uNight*0.9);
  // stars
  vec3 g = floor(d*320.0);
  float st = step(0.9965, hash(g)) * smoothstep(0.05, 0.4, h) * uNight;
  col += vec3(st);
  // moon
  vec3 mdir = normalize(-uSun);
  float m = pow(max(dot(d, mdir),0.0), 1400.0) * uNight;
  col += vec3(0.8,0.85,1.0) * m * 3.0;
  gl_FragColor = vec4(col, 1.0);
}`;

const C = (h: string) => new THREE.Color(h);
const dayTop = C("#3f86d9"),
  dayHor = C("#bcd9f2"),
  duskTop = C("#31406e"),
  duskHor = C("#f2a05f"),
  nightTop = C("#04070f"),
  nightHor = C("#101a33");

export function Atmosphere({ shadowSize }: { shadowSize: number }) {
  const { scene, gl } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const lamp = useRef<THREE.PointLight>(null);
  const skyRef = useRef<THREE.Mesh>(null);
  const lastNight = useRef(-1);
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color() },
      uHor: { value: new THREE.Color() },
      uGround: { value: new THREE.Color("#2a2f36") },
      uSun: { value: new THREE.Vector3(0, 1, 0) },
      uSunCol: { value: new THREE.Color("#fff2d0") },
      uNight: { value: 0 },
    }),
    []
  );
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environment = env;
    scene.fog = new THREE.Fog("#bcd9f2", 260, 1500);
    return () => {
      scene.environment = null;
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene]);
  const tmp = useMemo(() => new THREE.Color(), []);
  useFrame(({ camera }) => {
    const ui = getUI();
    const h = ui.clock;
    const e = Math.sin(((h - 6) / 24) * Math.PI * 2);
    const el = Math.asin(Math.max(-1, Math.min(1, e))) * 0.78;
    const az = ((h - 6) / 12) * Math.PI;
    const dir = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), 0.45).normalize();
    const night = Math.max(0, Math.min(1, (0.1 - e) / 0.28));
    const dusk = Math.max(0, 1 - Math.abs(e) / 0.3) * (1 - night * 0.6);
    // sky colours
    tmp.copy(dayTop).lerp(duskTop, dusk).lerp(nightTop, night);
    uniforms.uTop.value.copy(tmp);
    tmp.copy(dayHor).lerp(duskHor, dusk).lerp(nightHor, night);
    uniforms.uHor.value.copy(tmp);
    uniforms.uSun.value.copy(dir);
    uniforms.uNight.value = night;
    uniforms.uSunCol.value.set("#fff0cf").lerp(C("#ff9a4d"), dusk);
    (scene.fog as THREE.Fog).color.copy(uniforms.uHor.value);
    scene.environmentIntensity = 0.62 * (1 - night) + 0.2;
    const p = G.player;
    const focus = ui.cam === "orbit" ? new THREE.Vector3(G.orbit.tx, G.orbit.ty, G.orbit.tz) : new THREE.Vector3(p.x, p.y, p.z);
    const sl = sun.current!;
    const sunUp = e > -0.02;
    const L = sunUp ? dir : dir.clone().multiplyScalar(-1);
    sl.position.copy(focus).addScaledVector(L, 220);
    sl.target.position.copy(focus);
    sl.target.updateMatrixWorld();
    sl.intensity = sunUp ? Math.max(0, Math.min(1, e * 3 + 0.2)) * 3.4 : 0.35;
    sl.color.set(sunUp ? "#fff4e0" : "#8aa4ff").lerp(C("#ffb070"), sunUp ? dusk : 0);
    const hm = hemi.current!;
    hm.intensity = 0.95 * (1 - night * 0.72) + 0.3;
    hm.color.copy(uniforms.uTop.value).lerp(C("#ffffff"), 0.5);
    hm.groundColor.set("#6b6258").lerp(C("#1d2230"), night);
    const lp = lamp.current!;
    lp.position.set(p.x, p.y + 2.4, p.z);
    lp.intensity = 14 + night * 6;
    skyRef.current!.position.copy(camera.position);
    if (Math.abs(night - lastNight.current) > 0.01) {
      lastNight.current = night;
      applyTimeOfDay(night);
    }
  });
  return (
    <>
      <mesh ref={skyRef} frustumCulled={false} renderOrder={-10}>
        <sphereGeometry args={[1450, 32, 20]} />
        <shaderMaterial vertexShader={skyVert} fragmentShader={skyFrag} uniforms={uniforms} side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>
      <hemisphereLight ref={hemi} args={["#cfe3ff", "#6b6258", 1]} />
      <directionalLight ref={sun} castShadow={shadowSize > 0} shadow-mapSize={[shadowSize || 16, shadowSize || 16]} shadow-bias={-0.0004} shadow-normalBias={0.04} shadow-camera-left={-70} shadow-camera-right={70} shadow-camera-top={70} shadow-camera-bottom={-70} shadow-camera-near={1} shadow-camera-far={520} />
      <pointLight ref={lamp} color="#fff0d8" distance={22} decay={1.7} />
    </>
  );
}
