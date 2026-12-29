// Generic three.js scene component for any video: one storyboard scene = one shot (props.shot = 1..N).
// Composer: Render -> Sanitize -> DOF -> HUD layer (sharp chips) -> Smear (whips) -> Bloom -> Grade.
// The "alive" layer (music pulses, camera punch, coloured rim lights, bloom/exposure breathing) is built in and scaled
// per shot by Look.energy and the shot's own energy(f) curve.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, DepthOfFieldEffect, EffectComposer, EffectPass, RenderPass } from "postprocessing";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Grade, GradeSet, MOODS, Sanitize } from "./post";
import { Smear, hitCount, pulse } from "./live";
import { Cam, Stage, V3, applyCam } from "./stage";
import { CutCam, framingOn, probeFraming } from "./framing";
import type { Timing } from "./timing";

/** what a shot builder returns */
export type Built = {
  cam: CutCam;
  tick?: (f: number) => void;
  /** grade mood key of MOODS (night, space, warm, dusk, dawn, map, candle) */
  mood: string;
  expo?: (f: number) => number;
  fog?: [string, number, number];
  env?: number;
  /** 0..1.6 multiplier of the music reaction over time (drop it to 0 on sad beats) */
  energy?: (f: number) => number;
  grade?: GradeSet;
};
/** per-shot look: energy = music reaction, rim = [colour A, colour B, intensity], dof = [bokeh, sharp range m, focus or null] */
export type Look = { energy: number; rim: [string, string, number]; dof: [number, number, V3 | null]; whipIn?: boolean; whipOut?: boolean; whip?: number; hemi?: number };
export const DEFAULT_LOOK: Look = { energy: 0.6, rim: ["#ffb35a", "#6fa8ff", 0.8], dof: [2.6, 1.4, null] };

export type Scene3DConfig = {
  timing: Timing;
  build: (id: number, S: Stage, len: number) => Built;
  look?: Record<number, Look>;
  /** caption scrim strength 0..1 (the karaoke caption must always sit on a dark band): one value, or one per shot id. Day skies want ~0.5: the band is indigo and turns them grey */
  scrim?: number | Record<number, number>;
  /** scrim colour "r,g,b": use a dark tone of the sky (teal, brown) so the band reads as sky and not as fog */
  scrimCol?: string;
  background?: string;
  /** crispness: bloom multiplier, bloom threshold and radius (defaults keep the older look) */
  bloom?: { k?: number; thr?: number; radius?: number };
};

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const rampF = (f: number, a: number, d: number) => clamp((f - a) / d);

export const makeScene3D = (cfg: Scene3DConfig) => {
  const Inner: React.FC<{ id: number }> = ({ id }) => {
    const f = useCurrentFrame();
    const { camera, scene, gl, size } = useThree();
    const cam = camera as THREE.PerspectiveCamera;
    const n = cfg.timing.shotLen(id);
    const { S, shot } = useMemo(() => { const S = new Stage(); const shot = cfg.build(id, S, n); if (framingOn()) probeFraming(id, S, n, shot.cam, (q) => { shot.tick?.(q); S.tick(q); }); return { S, shot }; }, [id, n]);
    const L = cfg.look?.[id] ?? DEFAULT_LOOK;
    const fx = useMemo(() => {
      gl.shadowMap.enabled = true; gl.localClippingEnabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
      const pm = new THREE.PMREMGenerator(gl); const envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
      scene.environment = envTex; scene.environmentIntensity = shot.env ?? 0;
      scene.fog = shot.fog ? new THREE.Fog(shot.fog[0], shot.fog[1], shot.fog[2]) : null;
      if (S.sky) (S.sky.material as THREE.MeshBasicMaterial).fog = false;
      S.root.traverse((o) => { const h = o as THREE.HemisphereLight; if (h.isHemisphereLight) h.intensity *= L.hemi ?? 0.72; });
      const rims = [new THREE.PointLight(L.rim[0], 0, 0, 2), new THREE.PointLight(L.rim[1], 0, 0, 2)]; rims.forEach((r) => S.root.add(r));
      S.hudItems.forEach((h) => h.grp.traverse((o) => o.layers.set(1)));
      const hudCam = new THREE.PerspectiveCamera(); hudCam.layers.set(1);
      const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.8, luminanceThreshold: cfg.bloom?.thr ?? 0.92, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 7, radius: cfg.bloom?.radius ?? 0.7 });
      const dof = new DepthOfFieldEffect(cam, { worldFocusDistance: 2.5, worldFocusRange: L.dof[1], bokehScale: L.dof[0], resolutionScale: 1 });
      const smear = new Smear();
      const composer = new EffectComposer(gl, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
      composer.addPass(new RenderPass(scene, cam));
      composer.addPass(new EffectPass(cam, new Sanitize()));
      if (L.dof[0] > 0) composer.addPass(new EffectPass(cam, dof));
      const hudPass = new RenderPass(scene, hudCam); hudPass.clear = false; hudPass.ignoreBackground = true; hudPass.skipShadowMapUpdate = true; composer.addPass(hudPass);
      composer.addPass(new EffectPass(cam, smear));
      const grade = new Grade();
      composer.addPass(new EffectPass(cam, bloom));
      composer.addPass(new EffectPass(cam, grade));
      return { composer, grade, dof, smear, rims, hudCam, bloom };
    }, [cam, scene, gl, shot, S, L]);
    useEffect(() => { fx.composer.setSize(size.width, size.height); }, [fx, size.width, size.height]);
    useEffect(() => () => fx.composer.dispose(), [fx]);
    gl.toneMapping = THREE.NoToneMapping;
    shot.tick?.(f);
    S.tick(f);
    const t = cfg.timing.shotT0(id) + f / cfg.timing.fps;
    const en = L.energy * clamp(shot.energy ? shot.energy(f) : 1, 0, 1.6);
    const p = pulse(t, 0.16), ps = pulse(t, 0.11, 0.55);
    const c = shot.cam(f);
    c.fov -= 1.7 * ps * en; c.roll += 0.006 * ps * en * (hitCount(t) % 2 ? 1 : -1);
    applyCam(cam, c, S);
    const wOut = L.whipOut ? rampF(f, n - 6, 6) ** 2 : 0, wIn = L.whipIn ? (1 - rampF(f, 0, 7)) ** 2 : 0;
    if (wOut > 0 || wIn > 0) { const wk = L.whip ?? 0.6; cam.rotateY(-wk * wOut + wk * wIn); cam.updateMatrixWorld(); }
    fx.smear.set(0.16 * (wOut + wIn), 1, 0);
    fx.hudCam.copy(cam, false); fx.hudCam.layers.set(1); fx.hudCam.updateMatrixWorld();
    const fp = L.dof[2] ?? c.look; fx.dof.target = new THREE.Vector3(...fp);
    const P = new THREE.Vector3(...fp), d = P.clone().sub(cam.position); d.y = 0; d.normalize();
    const rt = new THREE.Vector3(-d.z, 0, d.x);
    fx.rims[0].position.copy(P).addScaledVector(d, 2.0).addScaledVector(rt, 1.5).add(new THREE.Vector3(0, 1.4, 0));
    fx.rims[1].position.copy(P).addScaledVector(d, 2.0).addScaledVector(rt, -1.5).add(new THREE.Vector3(0, 0.6, 0));
    const ri = 10 * L.rim[2] * (0.75 + 0.7 * p * Math.min(1, en));
    fx.rims.forEach((r) => (r.intensity = ri));
    fx.bloom.intensity = (0.75 + 0.45 * p * Math.min(1, en)) * (cfg.bloom?.k ?? 1);
    const mood = MOODS[shot.mood] ?? MOODS.night;
    fx.grade.set({ tint: mood.tint, floor: mood.floor, ...shot.grade, expo: (shot.expo ? shot.expo(f) : 1) * (1.02 + 0.06 * p * Math.min(1, en)) });
    useFrame(() => fx.composer.render(), 1);
    return <primitive object={S.root} dispose={null} />;
  };
  const Scene: React.FC<{ shot: number }> = ({ shot }) => { const k = typeof cfg.scrim === "object" ? (cfg.scrim[shot] ?? 1) : (cfg.scrim ?? 1), sc = cfg.scrimCol ?? "20,22,50"; return (
    <AbsoluteFill style={{ background: cfg.background ?? "#0a0d1c" }}>
      <ThreeCanvas width={1080} height={1920} gl={{ antialias: false, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: true }} camera={{ fov: 38, near: 0.05, far: 400 }}>
        <Inner id={shot} />
      </ThreeCanvas>
      <AbsoluteFill style={{ pointerEvents: "none", background: `linear-gradient(to bottom, rgba(${sc},${0.55 * k}) 0%, rgba(${sc},${0.46 * k}) 20%, rgba(${sc},${0.2 * k}) 29%, rgba(${sc},0) 38%)` }} />
    </AbsoluteFill>
  ); };
  return Scene;
};
