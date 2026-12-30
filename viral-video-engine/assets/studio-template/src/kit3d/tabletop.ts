// Table-top kit: what a close-up of a THING needs and a set for people does not. Metric wood, studio reflections, a tight contact
// shadow, and piles of small things (beans, rice, coins, beads) that touch, never merge and darken where they are covered.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cached, canvas, ctx, ell, lg, rng, tex } from "./paint";
import type { Stage, V3 } from "./stage";

const mod = (a: number, p: number) => ((a % p) + p) % p;
const h3 = (x: number, y: number, z: number) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };

/** value noise -1..1; p > 0 makes x,y periodic (tileable textures) */
export const vn = (x: number, y: number, z: number, p = 0) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), s = (t: number) => t * t * (3 - 2 * t), a = s(x - X), b = s(y - Y), c = s(z - Z), H = (i: number, j: number, k: number) => (p ? h3(mod(X + i, p), mod(Y + j, p), Z + k) : h3(X + i, Y + j, Z + k)), L = (u: number, v: number, t: number) => u + (v - u) * t; return 2 * L(L(L(H(0, 0, 0), H(1, 0, 0), a), L(H(0, 1, 0), H(1, 1, 0), a), b), L(L(H(0, 0, 1), H(1, 0, 1), a), L(H(0, 1, 1), H(1, 1, 1), a), b), c) - 1; };

export const fbm = (x: number, y: number, z: number, o = 4, p = 0) => { let v = 0, a = 0.5, k = 1; for (let i = 0; i < o; i++) { v += a * vn(x * k, y * k, z * k + i * 7, p * k); a *= 0.5; k *= 2; } return v; };

/** equirect "kitchen window" for material.envMap (three converts it to PMREM itself; Stage has no renderer, so this is the way in).
 *  u .75 = behind the camera (+z), .25 = behind the set (-z). One warm window high at the back (mirrored by the coffee), one big soft box front-left, one cool strip right */
export const studioEnv = () => cached("studioEnv", () => { const c = canvas(1024, 512), g = ctx(c); g.fillStyle = lg(g, 0, 0, 0, 512, [[0, "#5a4a40"], [0.5, "#2c211d"], [1, "#160d0a"]]); g.fillRect(0, 0, 1024, 512);
  const box = (x: number, y: number, w: number, h: number, col: string, soft: number) => { g.save(); g.shadowColor = col; g.shadowBlur = soft; g.fillStyle = col; g.fillRect(x, y, w, h); g.restore(); };
  box(205, 82, 48, 100, "#fff2d8", 6); box(261, 82, 48, 100, "#fff2d8", 6); box(820, 70, 130, 130, "#fff4e0", 26); box(612, 120, 34, 150, "#a8dcea", 14);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t; });

/** box whose UVs are metres / M: grain keeps its size on tops AND edges (now 1024 px are squeezed into a 7 cm edge = streaks). long = grain axis */
export const metricBox = (w: number, h: number, d: number, M = 1.2, seed = 0) => { const g = new RoundedBoxGeometry(w, h, d, 3, Math.min(0.012, h * 0.2)), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, lx = w >= d; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), L = lx ? x : z, T = lx ? z : x, end = lx ? ax > 0.7 : Math.abs(n.getZ(i)) > 0.7; u.setXY(i, (end ? y * 0.4 : L) / M + seed * 0.37, (ay > 0.7 ? T : end ? T : y + d / 2 + 0.03) / M + seed * 0.21); } return g; };

/** four planks across v, long grain on u, knots, pores, gaps; returns [map, bump, rough]. 2048 px = 1.2 m */
export const plankMaps = (a = "#a8683a", b = "#5e3218", seed = 5) => cached("plank" + a + b + seed, () => { const n = 2048, m = 1024, C = canvas(n, m), H = canvas(n, m), g = ctx(C), h = ctx(H), r = rng(seed), I = g.createImageData(n, m), J = h.createImageData(n, m), A = new THREE.Color(a).convertLinearToSRGB(), B = new THREE.Color(b).convertLinearToSRGB(), kn = Array.from({ length: 5 }, () => [r() * 14, Math.floor(r() * 4) + 0.25 + r() * 0.5]), tn = [r(), r(), r(), r()];
  for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const V = (y / m) * 4, pl = Math.floor(V), v = V - pl, U = (x / n) * 14; let ww = v * 7 + 0.55 * fbm(U * 0.35 + pl * 9, v * 2, pl, 3), kd = 0; kn.forEach(([kx, ky]) => { const dd = Math.hypot((U - kx) * 0.45, (V - ky) * 2.6); ww += 1.5 * Math.exp(-dd * dd * 5); kd = Math.max(kd, Math.exp(-dd * dd * 38)); }); const ringv = 0.5 + 0.5 * Math.sin(ww * 9), pore = Math.max(0, vn(U * 3.2, V * 95, pl)) ** 3, gap = Math.min(1, Math.min(v, 1 - v) * 55), k = Math.min(1, 0.18 + 0.34 * ringv ** 2 + 0.3 * tn[pl % 4] + 0.35 * pore + 0.7 * kd), i = (y * n + x) * 4, sh = 0.35 + 0.65 * gap; I.data.set([255 * (A.r + (B.r - A.r) * k) * sh, 255 * (A.g + (B.g - A.g) * k) * sh, 255 * (A.b + (B.b - A.b) * k) * sh, 255], i); const hh = 255 * gap * (0.75 - 0.2 * ringv - 0.35 * pore); J.data.set([hh, 150 + 70 * k, 0, 255], i); }
  g.putImageData(I, 0, 0); h.putImageData(J, 0, 0); const map = tex(C), hm = new THREE.CanvasTexture(H); [map, hm].forEach((t) => { t.wrapS = THREE.MirroredRepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; }); return [map, hm]; });

export const woodMat = (a?: string, b?: string, seed?: number) => { const [map, hm] = plankMaps(a, b, seed); return new THREE.MeshPhysicalMaterial({ map, bumpMap: hm, bumpScale: 2.2, roughnessMap: hm, roughness: 0.95, clearcoat: 0.12, clearcoatRoughness: 0.5, envMap: studioEnv(), envMapIntensity: 0.45 }); };

/** world() gives a 14 m wide, 2048 px shadow map with normalBias 0.02 m: 7 mm texels and light leaking under small things. Call per tick with half = 0.7 on macro
 *  cuts and half = 7 on wide cuts. sun = L.sun of world(), from = L.from */
export const macroShadow = (sun: THREE.Light, at: [number, number, number], from: [number, number, number], half: number) => { const L = sun as THREE.DirectionalLight, c = L.shadow.camera as THREE.OrthographicCamera, d = new THREE.Vector3(...from).sub(new THREE.Vector3(0, 0.6, 0)).normalize(); L.target.position.set(...at); L.position.set(...at).addScaledVector(d, half > 3 ? 12 : 5); L.target.updateMatrixWorld(); c.left = c.bottom = -half; c.right = c.top = half; c.near = 0.5; c.far = half > 3 ? 60 : 12; c.updateProjectionMatrix(); L.shadow.normalBias = half > 3 ? 0.02 : 0.0022; L.shadow.bias = half > 3 ? -0.0004 : -0.00012; };

export type Seat = { p: V3; q: V3; s: V3; k: number; r: number };

const size = (L: number, r: () => number): V3 => { const s = L * (0.84 + 0.32 * r()); return [s * (0.94 + 0.14 * r()), s * (0.88 + 0.24 * r()), s * (0.92 + 0.16 * r())]; };

/** darken every piece by how much is stacked over it, seen from `up` (unit). This is the contact shading PCF cannot give at 6 cm */
export const occlude = (A: Seat[], L: number, up: V3) => A.forEach((a) => { let o = 0; A.forEach((b) => { if (a === b) return; const d = b.p.map((v, i) => v - a.p[i]), h = d[0] * up[0] + d[1] * up[1] + d[2] * up[2]; if (h <= 0.08 * L) return; const lat = Math.sqrt(Math.max(0, d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - h * h)); o += Math.max(0, 1 - lat / (0.95 * L)); }); a.k = Math.max(0.26, 1 - 0.42 * o); });

/** tray / sack mouth / tin: Poisson layers, so pieces touch and never merge. area = [w, d] box or radius. y = support plane */
export const layPile = (at: V3, area: [number, number] | number, L: number, layers: number, seed = 3, faceUp = 0.62): Seat[] => {
  const r = rng(seed), out: Seat[] = [], box = typeof area !== "number"; for (let l = 0; l < layers; l++) { const lay: V3[] = [], D = (0.74 + 0.05 * l) * L, tries = 2600; for (let t = 0; t < tries; t++) { let x: number, z: number; if (box) { x = (r() - 0.5) * (area[0] - 0.8 * L); z = (r() - 0.5) * (area[1] - 0.8 * L); } else { const R = (area - 0.45 * L - l * 0.35 * L) * Math.sqrt(r()), a = r() * 6.2832; x = R * Math.cos(a); z = R * Math.sin(a); } if (lay.some((q) => (q[0] - x) ** 2 + (q[2] - z) ** 2 < D * D)) continue; const p: V3 = [at[0] + x, at[1] + L * (0.23 + 0.36 * l + 0.05 * (r() - 0.5)), at[2] + z]; lay.push([x, 0, z]); const u = r(), edge = r() < 0.12; out.push({ p, q: [(u < faceUp ? 0 : Math.PI) + (edge ? 1.1 : 0.62 * (r() - 0.5)), r() * 6.2832, 0.5 * (r() - 0.5)], s: size(L, r), k: 1, r: r() }); } } occlude(out, L, [0, 0.9, 0.43]); return out; };

/** board or box with metric grain. wood = [light, dark] colours, or null + col for a plain one */
export const slab = (S: Stage, w: number, h: number, d: number, p: V3, wood: [string, string] | null, col = "#ffffff", seed = 5) => { const m = new THREE.Mesh(wood ? metricBox(w, h, d, 1.2, (seed * 0.13) % 1) : new THREE.BoxGeometry(w, h, d), wood ? woodMat(wood[0], wood[1], 5) : new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 })); m.position.set(...p); m.castShadow = m.receiveShadow = true; S.root.add(m); return m; };
