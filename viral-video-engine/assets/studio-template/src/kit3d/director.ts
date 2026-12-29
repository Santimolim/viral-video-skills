// Directing helpers extracted from velitas v3 (the first video whose characters and depth the user loved): camera setups,
// overlays that die before a cut, people with lit candles, and a ready night street. Import what you need:
//   import { cuts, push, person, pill, say } from "../../kit3d/director";
// Every overlay is placed inside the platform safe zone (SAFE in ./framing); `vve.py framing SLUG` checks it.
import * as THREE from "three";
import { G, canvas, ctex, ctx, rg, rng } from "./paint";
import { Cam, Stage, V3, backOut, clamp01, path, ramp } from "./stage";
import type { CutCam } from "./framing";
import type { Look } from "./Scene3D";
import { pillCanvas } from "./gauges";
import { FH, FLight, FW, FigOpt, Figure, OY, Pose, Spec, act, figSprite, form } from "./figure";
import { CandleAt, HOUSES, House, WAXC, bigPlant, bike, buildHouse, candleField, cobbles, crate, decal, flameTex, football, heroFlame, lanternString, lightPole, manhole, newInst, plasticChair, prop, sidewalk, stool, warmLight, wire } from "./town";
import { rig } from "./world3d";

const FONT = "'Figtree', 'Segoe UI', Arial, sans-serif";
export const matOf = (m: THREE.Object3D) => (m as THREE.Mesh).material as THREE.MeshBasicMaterial;
export const cv = (W: number, H: number, p: (g: G) => void) => () => { const c = canvas(W, H); p(ctx(c)); return c; };
export const txt = (g: G, t: string, x: number, y: number, px: number, col: string, w = 900) => { g.font = `${w} ${px}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(t, x, y); };

// ------------------------------------------------------------------ camera
/** hard cuts inside a shot: [from frame, camera(local frame)][]. The probe reads `.at` to test every setup. */
export const cuts = (L: [number, (f: number) => Cam][]): CutCam => { const c: CutCam = (f) => { let q = L[0]; L.forEach((x) => { if (f >= x[0]) q = x; }); return q[1](f - q[0]); }; c.at = L.map((q) => q[0]); return c; };
/** slow push from pos to `to` over n frames, optional roll r0 -> r1 (degrees) and a second look point */
export const push = (pos: V3, look: V3, fov: number, to: V3, n: number, r0 = 0, r1 = 0, look2 = look) => (f: number): Cam => path([{ f: 0, pos, look, fov, roll: r0 }, { f: n, pos: to, look: look2, fov, roll: r1 }], f, 0);
/** framing presets that keep faces between the captions and the app buttons at fov 40 (adult h = 1.6-1.7, person at x, z 0) */
export const FRAME = {
  full: (x = 0): { pos: V3; look: V3; fov: number } => ({ pos: [x, 1.2, 5.8], look: [x, 1.25, 0], fov: 40 }),
  waist: (x = 0): { pos: V3; look: V3; fov: number } => ({ pos: [x, 1.35, 3.5], look: [x, 1.42, 0], fov: 40 }),
  kid: (x = 0): { pos: V3; look: V3; fov: number } => ({ pos: [x, 1.05, 3.1], look: [x, 1.05, 0], fov: 40 }),
};
/** crisp look for illustrated casts: no depth of field, small bloom (pass BLOOM to makeScene3D) */
export const crispLook = (energy = 0.6, a = "#ff9440", b = "#6f8fff", k = 0.25, more: Partial<Look> = {}): Look => ({ energy, rim: [a, b, k], dof: [0, 5, null], ...more });
export const BLOOM = { k: 0.62, thr: 0.95, radius: 0.55 };

// ------------------------------------------------------------------ overlays (in on a word, GONE one frame before the cut)
export const pop = (m: THREE.Object3D, f: number, f0: number, d = 7) => { const k = backOut((f - f0) / d); m.visible = f >= f0; m.scale.set(Math.max(0.001, k) * Math.sign(m.scale.x || 1), Math.max(0.001, k), 1); };
/** end an overlay before frame b. `hard`: full size until the cut at b (use it when the setup is shorter than 1.5 s, or nobody can read it) */
export const out = (m: THREE.Object3D, f: number, b: number, hard = false) => { if (!hard && f > b - 6) m.scale.setScalar(Math.max(0.001, 1 - ramp(f, b - 6, 5))); if (f >= (hard ? b : b - 1)) m.visible = false; };
type Show = (f: number, a: number, b?: number, hard?: boolean) => void;
const live = (m: THREE.Object3D): Show => (f, a, b = 1e9, hard = false) => { pop(m, f, a); out(m, f, b, hard); };
/** painted overlay. Safe heights: sy 0.32-0.35 (under the captions) or 0.70-0.74 (above the app text) */
export const hudCard = (S: Stage, key: string, W: number, H: number, p: (g: G) => void, w: number, sx: number, sy: number) => live(S.hud(ctex("h" + key, cv(W, H, p)), { w, sx, sy, name: key }));
export const pill = (S: Stage, t: string, w: number, sx = 0.47, sy = 0.72, dot = "#FFD24A") => live(S.hud(ctex("pill" + t, () => pillCanvas(t, { dot })), { w, sx, sy, name: t }));
export const speech = (t1: string, t2: string, col: string, tail = 1) => (g: G) => { const P = new Path2D(); P.roundRect(12, 12, 676, 196, 56); P.moveTo(350 - tail * 120, 200); P.lineTo(350 - tail * 190, 270); P.lineTo(350 - tail * 30, 200); form(g, P, "#fffaf0", { dx: 6 }); txt(g, t1, 350, t2 ? 78 : 112, t2 ? 56 : 66, "#2a1430"); if (t2) txt(g, t2, 350, 146, 62, col); };
/** speech bubble; tail -1 points left, 1 points right-to-left */
export const say = (S: Stage, t1: string, t2: string, col: string, w: number, sx: number, sy = 0.35, tail = 1) => hudCard(S, "say" + t1 + t2, 700, 290, speech(t1, t2, col, tail), w, sx, sy);

// ------------------------------------------------------------------ painted cards in the set
export const card = (S: Stage, key: string, W: number, H: number, p: (g: G) => void, w: number, at: V3, o: { bottom?: boolean; order?: number; track?: boolean } = {}) => { const m = S.card(ctex("c" + key, cv(W, H, p)), { w, x: at[0], y: at[1], z: at[2], anchor: o.bottom === false ? "center" : "bottom" }); matOf(m).fog = false; m.name = key; m.renderOrder = o.order ?? 1000 + Math.round(at[2] * 100); return o.track ? S.track(m, key) : m; };
/** opaque painted wall/landscape behind the people */
export const backdrop = (S: Stage, key: string, W: number, H: number, p: (g: G) => void, w: number, at: V3) => { const m = S.card(ctex("b" + key, cv(W, H, p)), { w, x: at[0], y: at[1], z: at[2], anchor: "bottom" }), q = matOf(m); q.transparent = false; q.depthWrite = true; q.fog = false; m.renderOrder = -1000; return m; };
export const flicker = (f: number) => 0.94 + 0.06 * Math.sin(f * 0.5);

// ------------------------------------------------------------------ people
export const AMB = "#a09cce", RIM: [string, number, number] = ["#86a2ff", 4, 1.5];
/** an illustrated person; with o.candle they hold a lit candle. go(f, pose, candle 0..1, light). sc 1.35 for close shots, 0.7 far */
export const person = (S: Stage, spec: Spec, h: number, x: number, z: number, o: Partial<FigOpt> & { candle?: string; hand?: "L" | "R"; light?: Partial<FLight>; fl?: number } = {}) => {
  const hand = o.hand ?? "R", F = new Figure(S, spec, h, { x, z, sc: 1.15, ...o, held: o.held ?? (o.candle ? { [hand]: { kind: "candle", col: o.candle } } : {}) }), fl = o.candle ? heroFlame(S, (o.fl ?? 0.13) * Math.min(1, h / 1.2), 3.4) : null;
  return { F, go: (f: number, p: Pose, k = 1, L: Partial<FLight> = {}) => { F.lit = o.candle ? k : 0; const Q: FLight = { ...(S.people ?? { amb: AMB, rim: RIM, rimK: 0.6, pts: [{ x: 60, y: -640, r: 620, col: "#ffb878", k: 0.32 }] }), ...o.light, ...L }; F.draw(f, p, o.flip ? { ...Q, rim: Q.rim && [Q.rim[0], -Q.rim[1], Q.rim[2]], pts: Q.pts?.map((q) => ({ ...q, x: -q.x })) } : Q); /* a flipped card must keep the light side of the set */ fl?.(F.wick(hand), F.card.visible ? k : 0, f); } };
};
export type Person = ReturnType<typeof person>;
/** crowd of still sprites, instanced per variant: P = [x, z, height][] */
export const crowd = (S: Stage, tx: THREE.Texture[], P: [number, number, number][], tint = 1) => { tx.forEach((t, v) => { const L = P.filter((_, i) => i % tx.length === v), geo = new THREE.PlaneGeometry(FW / 895, FH / 895).translate(0, (OY - FH / 2) / 895, 0), m = new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, toneMapped: false, side: THREE.DoubleSide }); m.color.setScalar(tint); const I = new THREE.InstancedMesh(geo, m, L.length), M = new THREE.Matrix4(); L.forEach(([x, z, h], i) => { M.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3((i % 2 ? -1 : 1) * h, h, h)); I.setMatrixAt(i, M); }); I.frustumCulled = false; S.root.add(I); }); };
export const sprites = (key: string, who: Spec[], back: boolean, L: FLight, pose = act.candle, sc = 0.45) => who.map((w, i) => figSprite(key + i, w, pose(i * 20, i), L, { back, sc, held: { R: { kind: "candle", col: WAXC[i % 7] } } }));

// ------------------------------------------------------------------ sky, distance, fire
export type Sky = [string, string, string]; // top, middle, horizon
export const SKY: Record<string, Sky> = { night: ["#040720", "#0b1240", "#2a2f74"], late: ["#02041a", "#070d30", "#141c4c"], dawn: ["#26306e", "#c85a6e", "#ffb45a"], dusk: ["#0c1040", "#4a2468", "#e0683e"] };
/** gradient sky sphere + stars; returns set(from, to, k, stars) to change the hour inside a shot */
export const dome = (S: Stage, a: Sky, stars = 260, seed = 5) => {
  const u = { t: { value: new THREE.Color() }, m: { value: new THREE.Color() }, h: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: u, vertexShader: "varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: "varying vec3 d; uniform vec3 t; uniform vec3 m; uniform vec3 h; void main(){ float y=normalize(d).y; vec3 c=mix(h,m,smoothstep(-0.02,0.16,y)); c=mix(c,t,smoothstep(0.12,0.5,y)); gl_FragColor=vec4(c,1.0); }" });
  const s = new THREE.Mesh(new THREE.SphereGeometry(260, 48, 32), mat); s.renderOrder = -200000; S.root.add(s);
  const r = rng(seed), p: number[] = []; for (let i = 0; i < stars; i++) { const az = -Math.PI / 2 + (r() - 0.5) * 2.4, el = 0.1 + r() * 0.8; p.push(Math.cos(az) * Math.cos(el) * 240, Math.sin(el) * 240, Math.sin(az) * Math.cos(el) * 240); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  const halo = ctex("starhalo", cv(256, 256, (q) => { q.fillStyle = rg(q, 128, 128, 0, 128, [[0, "rgba(255,255,255,.8)"], [0.2, "rgba(255,255,255,.3)"], [0.5, "rgba(255,255,255,.08)"], [1, "rgba(255,255,255,0)"]]); q.fillRect(0, 0, 256, 256); }));
  const sm = new THREE.PointsMaterial({ map: halo, size: 7, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }), sp = new THREE.Points(g, sm); sp.renderOrder = -199999; S.root.add(sp);
  const A = new THREE.Color(), B = new THREE.Color(), set = (from: Sky, to: Sky = from, k = 0, star = 1) => { (["t", "m", "h"] as const).forEach((n, i) => u[n].value.copy(A.set(from[i])).lerp(B.set(to[i]), k)); sm.color.setScalar(1.6 * star); };
  set(a); return set;
};
export const mountains = (S: Stage, z: number, y: number, col: string, seed: number, amp: number, w = 90) => {
  const r = rng(seed), sh = new THREE.Shape(); sh.moveTo(-w / 2, -6); const N = 26; for (let i = 0; i <= N; i++) sh.lineTo((i / N - 0.5) * w, y + amp * (0.35 + 0.65 * r()) * (0.75 + 0.25 * Math.sin(i * 0.9))); sh.lineTo(w / 2, -6);
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: col, fog: false })); m.position.z = z; S.root.add(m); return m;
};
const dotTex = () => ctex("dotc", cv(64, 64, (q) => { q.fillStyle = rg(q, 32, 32, 0, 32, [[0, "#fff"], [0.35, "rgba(255,255,255,.9)"], [0.5, "rgba(255,255,255,.25)"], [1, "rgba(255,255,255,0)"]]); q.fillRect(0, 0, 64, 64); }));
/** hundreds of far lit windows on the hills; on(i) = brightness 0..1 of each one */
export const hillLights = (S: Stage, n: number, box: [number, number, number, number], z: number, size: number, seed = 5) => {
  const r = rng(seed), p = new Float32Array(n * 3), c = new Float32Array(n * 3), C = ["#ffd98a", "#ffb04a", "#ffe9b8", "#ff8a3a"].map((x) => new THREE.Color(x)); for (let i = 0; i < n; i++) p.set([box[0] + r() * (box[1] - box[0]), box[2] + r() ** 1.6 * (box[3] - box[2]), z + r()], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: dotTex(), size, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); m.frustumCulled = false; m.renderOrder = -180000; S.root.add(m);
  return (f: number, on: (i: number) => number) => { for (let i = 0; i < n; i++) { const k = clamp01(on(i)) * (0.8 + 0.2 * Math.sin(f / 7 + i)); c[i * 3] = C[i % 4].r * k; c[i * 3 + 1] = C[i % 4].g * k; c[i * 3 + 2] = C[i % 4].b * k; } g.attributes.color.needsUpdate = true; };
};
/** crisp layered bonfire: go(f, k) */
export const fire = (S: Stage, x: number, y: number, z: number, h: number, w = 0.5) => { const r = rng(4), F = Array.from({ length: 17 }, (_, i) => { const u = ((i * 7) % 17) / 8 - 1 + (r() - 0.5) * 0.1, m = S.card(flameTex(), { w: 0.34 + r() * 0.22, x: x + u * w, y, z: z + (i % 2 ? 0.4 : -0.14) + r() * 0.05, anchor: "bottom" }); matOf(m).fog = false; m.renderOrder = i % 2 ? 1300 : 900; return { m, s: r(), k: 1 - Math.abs(u) * 0.55, i }; }), g = S.glow(x, y + h * 0.5, z - 0.3, h * 3.4, "#ff6a1e", 0.6); matOf(g).fog = false; return (f: number, k: number) => { F.forEach(({ m, s, k: hh, i }) => { const q = Math.sin(f * (0.33 + 0.2 * s) + s * 40), H = h * hh * k * (0.72 + 0.18 * q + 0.2 * Math.sin(f * 0.9 + i)); m.visible = k > 0.02; m.scale.set(1 + 0.12 * q, Math.max(0.01, H / 0.7), 1); m.rotation.z = 0.13 * Math.sin(f * 0.21 + i * 2); matOf(m).color.set(i % 3 ? "#ffffff" : "#ffcf9a").multiplyScalar(1.05); }); g.scale.setScalar(Math.max(0.001, k * (0.95 + 0.06 * Math.sin(f * 0.6)))); }; };
/** village fireworks: t = frame of each burst */
export const rockets = (S: Stage, L: { p: V3; col: string; t: number; r?: number }[]) => { const A = L.map(({ p, col, t, r: R = 2.4 }, q) => { const n = 70, r = rng(q + 3), g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), d = Array.from({ length: n }, () => { const a = r() * 6.283, b = Math.acos(2 * r() - 1), v = 0.55 + 0.45 * r(); return [Math.sin(b) * Math.cos(a) * v, Math.cos(b) * v, Math.sin(b) * Math.sin(a) * v]; }); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); const m = new THREE.PointsMaterial({ map: dotTex(), size: 0.42, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }), P = new THREE.Points(g, m); P.frustumCulled = false; P.renderOrder = -170000; S.root.add(P); return { p, col, t, R, d, pos, g, m, P }; }); return (f: number) => A.forEach(({ p, col, t, R, d, pos, g, m, P }) => { const u = (f - t) / 46; P.visible = u > 0 && u < 1; if (!P.visible) return; const e = 1 - (1 - u) ** 3; d.forEach((v, i) => pos.set([p[0] + v[0] * R * e, p[1] + v[1] * R * e - 1.1 * u * u, p[2] + v[2] * R * e], i * 3)); g.attributes.position.needsUpdate = true; m.color.set(col).multiplyScalar(2.6 * (1 - u) ** 1.3); }); };

// ------------------------------------------------------------------ ONE example place: a colonial street at night. For any other story use ./places (axis -z, free walking lane x -1.1..1.1)
/** wave(f, front z, k): everything on this side of `front` is lit · lamps(f, k) · near(v) hides the strings that would cross the captions in a high shot */
export const street = (S: Stage, o: { n?: number; sky?: Sky; key?: number; houses?: House[]; order?: number[]; props?: boolean; candles?: boolean } = {}) => {
  const n = o.n ?? 9, HS = o.houses ?? HOUSES, sky = dome(S, o.sky ?? SKY.night, 420); rig(S, { key: { pos: [-5, 10, 6], target: [0, 0, -5], col: "#8fa6ff", i: o.key ?? 0.85, box: 9 }, hemi: ["#5a66c8", "#2a1830", 1.15] });
  cobbles(S, 3.2); [-1, 1].forEach((s) => sidewalk(S, s * 1.95, 0.7)); mountains(S, -95, 12, "#0c1238", 4, 17, 130); mountains(S, -80, 5, "#131a48", 9, 9, 120); const hl = hillLights(S, 260, [-34, 34, 2, 15], -79, 1.5); hl(0, () => 1);
  const I = newInst(), H = Array.from({ length: n }, (_, i) => [-1, 1].map((s) => { const k = (o.order?.[i * 2 + (s > 0 ? 1 : 0)] ?? i * 3 + (s > 0 ? 1 : 0)) % HS.length, z = 0.2 - i * 3.14 + (s > 0 ? -0.9 : 0); return { h: buildHouse(S, I, HS[k], k, [s * 2.3, 0, z], (-s * Math.PI) / 2), z }; })).flat(); I.flush(S.root);
  const L: CandleAt[] = []; let j = 0; if (o.candles !== false) for (let z = 2.3; z > -28; z -= 0.5) [-1, 1].forEach((s) => { L.push({ p: [s * (1.72 + 0.05 * Math.sin(z * 7)), 0.13, z], h: 0.15 + ((j * 7) % 5) * 0.016, col: WAXC[(j * 5) % 7] }); L.push({ p: [s * (1.28 + 0.05 * Math.cos(z * 5)), 0, z - 0.25], h: 0.15 + ((j * 3) % 5) * 0.018, col: WAXC[(j * 3 + 2) % 7] }); j++; });
  const set = L.length ? candleField(S, L, { pool: 0.62, streak: 0.95, halo: 0.36, flame: 0.105 }) : null, li = [1.2, -2.2, -6.2, -11.5].flatMap((z) => [-1, 1].map((s) => ({ z, l: warmLight(S, [s * 1.4, 0.5, z], 2.1) })));
  const LC = ["#ff4a5a", "#ffc62a", "#4ab4ff", "#46d07a", "#ff7ac0"], str = [-3.2, -7.5, -12, -17].map((z, i) => lanternString(S, [-2.2, i ? 3.7 : 4.5, z], [2.2, i ? 3.5 : 4.3, z - 0.8], 7, LC.slice(i).concat(LC.slice(0, i)), 0.27, 0.34));
  wire(S, [-2.2, 4.1, 0.4], [2.2, 3.4, -4], 0.25); wire(S, [-2.2, 3.5, -1.4], [2.2, 4.1, -2.2], 0.3);
  if (o.props !== false) { const P = (k: string, W2: number, H2: number, pt: (g: G) => void, w: number, x: number, z: number, flip = false, y = 0.13) => matOf(prop(S, k, W2, H2, pt, w, [x, y, z], { flip })).color.setScalar(0.74);
    P("chair", 400, 610, plasticChair, 0.46, -2.0, -1.5); P("stool", 400, 420, stool, 0.4, -1.98, -2.05); P("plant", 400, 510, bigPlant, 0.46, 2.04, -0.75); P("crate", 400, 360, crate, 0.42, 2.02, -3.35); P("bike", 640, 450, bike, 1.05, -1.95, -4.5, true); P("plant", 400, 510, bigPlant, 0.5, -2.05, -6.6); P("ball", 200, 200, football, 0.2, 1.5, -1.95, false, 0); P("pole", 300, 2000, lightPole, 0.72, 2.12, -7.4);
    decal(S, "man", 400, 400, manhole, 0.62, 0.42, -0.9); }
  return { sky, houses: H, near: (v: boolean) => str[0].show(v), wave: (f: number, front: number, k = 1) => { set?.(f, (i) => k * clamp01((L[i].p[2] - front) / 0.7)); H.forEach(({ h, z }) => h.wash(0.95 * k * clamp01((z + 1 - front) / 2.5) * (0.95 + 0.05 * Math.sin(f / 5 + z)))); li.forEach(({ z, l }) => l(k * clamp01((z - front) / 1.6), f)); }, lamps: (f: number, k: number) => str.forEach((q, a) => q(f, (i) => k * (0.82 + 0.18 * Math.sin(f / 6 + i * 1.9 + a)))) };
};
