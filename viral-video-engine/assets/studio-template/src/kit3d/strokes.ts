// Camera moves as a list of strokes. Generic: no story, no places. Method and limits: animation/motion-system.md "A camera with an idea".
// Every camera is a pure function of the frame: a first key plus strokes that ADD up, so overlapping strokes bend into arcs and never stop dead.
import { clamp01, glide } from "./stage";
import type { Cam, V3 } from "./stage";
import type { CutCam } from "./framing";

/** smooth pseudo-random tremor, about -1..1 */
export const tremor = (f: number, seed = 0) => 0.55 * Math.sin(f * 1.31 + seed * 2.1) + 0.3 * Math.sin(f * 2.17 + seed) + 0.15 * Math.sin(f * 0.53 + seed * 5);
export type K = { pos: V3; look: V3; fov: number; roll?: number };
type Ease = (u: number) => number;
/** needle stroke: fast attack, peaks 6 % over at u = 1, settled at u = 2 */
export const needle: Ease = (u) => (u <= 0 ? 0 : u > 2.6 ? 1 : (1 - Math.exp(-2.8 * u) * (Math.cos(Math.PI * u) + 0.891 * Math.sin(Math.PI * u))) * glide(Math.min(1, u * 3 + 0.35)));
/** starts slowly, arrives at full speed (to go through something) */
export const plunge: Ease = (u) => clamp01(u) ** 2.6;
/** free fall with one small bounce */
export const fall: Ease = (u) => (u <= 0 ? 0 : u < 1 ? u * u : 1 - 0.09 * Math.sin(Math.PI * clamp01((u - 1) / 0.6)));
/** crane: quick to leave, long to arrive */
export const crane: Ease = (u) => { const x = clamp01(u); return glide(x ** 0.72); };
/** steady travel with soft ends */
export const ride: Ease = (u) => { const x = clamp01(u), s = 0.16; return x < s ? (x * x) / (2 * s * (1 - s)) : x > 1 - s ? 1 - ((1 - x) ** 2) / (2 * s * (1 - s)) : (x - s / 2) / (1 - s); };
export type Stroke = [at: number, d: number, to: K, ease?: Ease];
const mix3 = (a: V3, b: V3, d: V3, u: number): V3 => [a[0] + (b[0] - d[0]) * u, a[1] + (b[1] - d[1]) * u, a[2] + (b[2] - d[2]) * u];
/** first key + strokes. The target of a stroke is where the camera is once it has finished */
export const flow = (k0: K, L: Stroke[]) => (f: number): Cam => { let p = k0.pos, l = k0.look, v = k0.fov, r = k0.roll ?? 0, q = k0; for (const [a, d, to, e = glide] of L) { const u = e((f - a) / d); p = mix3(p, to.pos, q.pos, u); l = mix3(l, to.look, q.look, u); v += (to.fov - q.fov) * u; r += ((to.roll ?? 0) - (q.roll ?? 0)) * u; q = to; } return { pos: p, look: l, fov: v, roll: (r * Math.PI) / 180 }; };
/** hits on stressed words: [frame, strength]; a short push with a drop and a twist that rings and dies */
export const hits = (c: (f: number) => Cam, H: [number, number][]) => (f: number): Cam => { let k = 0, w = 0; H.forEach(([a, s], i) => { const t = f - a; if (t < 0 || t > 40) return; const e = s * Math.exp(-t / 5); k += e * Math.cos(t * 0.75); w += e * Math.sin(t * 1.1) * (i % 2 ? -1 : 1); }); if (!k && !w) return c(f); const q = c(f), d = q.look.map((x, i) => x - q.pos[i]) as V3; return { pos: [q.pos[0] + d[0] * 0.022 * k + 0.003 * w, q.pos[1] + d[1] * 0.022 * k - 0.005 * k, q.pos[2] + d[2] * 0.022 * k], look: [q.look[0] + 0.004 * w, q.look[1] - 0.007 * k, q.look[2]], fov: q.fov, roll: q.roll + 0.004 * w }; };
/** the hand that holds the camera: slow breathing (off where `still` returns 0) plus the tremor of the ground */
export const alive = (c: (f: number) => Cam, still: (f: number) => number = () => 1, shake: (f: number) => number = () => 0) => (f: number): Cam => { const q = c(f), s = still(f), a = shake(f), dist = Math.hypot(q.look[0] - q.pos[0], q.look[1] - q.pos[1], q.look[2] - q.pos[2]), b = 0.006 * s * dist, x = 0.0032 * a * tremor(f * 0.6, 1) * Math.min(2, dist), y = 0.0032 * a * tremor(f * 0.6, 7) * Math.min(2, dist); return { pos: [q.pos[0] + b * Math.sin(f / 23) + x, q.pos[1] + b * 0.7 * Math.sin(f / 31 + 1) + y, q.pos[2]], look: [q.look[0] + x * 1.6, q.look[1] + y * 1.6, q.look[2]], fov: q.fov, roll: q.roll + 0.003 * a * tremor(f * 0.6, 4) + 0.003 * s * Math.sin(f / 37) }; };
/** list of the frames where the take really cuts (for the framing probe) */
export const take = (c: (f: number) => Cam, at: number[] = [0]): CutCam => { const q: CutCam = (f) => c(f); q.at = at; return q; };
export const two = (cut: number, a: (f: number) => Cam, b: (f: number) => Cam) => take((f) => (f < cut ? a(f) : b(f)), [0, cut]);
