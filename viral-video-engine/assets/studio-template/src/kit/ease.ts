import { Easing, interpolate } from "remotion";
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const easeOut = Easing.bezier(0.22, 1, 0.36, 1);       // quint-ish out (entrances)
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);     // camera
export const easeIn = Easing.bezier(0.55, 0, 1, 0.45);
/** 0→1 progress of t between a and b (seconds) with easing. */
export const prog = (t: number, a: number, b: number, ease = easeOut) => {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return t >= a ? 1 : 0; // e.g. anchor "never" = Infinity
  if (b <= a) return t >= a ? 1 : 0;
  return interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
};
/** Damped spring 0→1 (overshoot ≈ 6 %) evaluated in seconds since start. */
export const springT = (dt: number, stiffness = 170, damping = 14) => {
  if (dt <= 0) return 0;
  const w0 = Math.sqrt(stiffness), z = damping / (2 * w0);
  if (z >= 1) return 1 - Math.exp(-w0 * dt) * (1 + w0 * dt);
  const wd = w0 * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w0 * dt) * (Math.cos(wd * dt) + (z * w0 / wd) * Math.sin(wd * dt));
};
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
/** Deterministic PRNG (mulberry32) so renders are identical across frames/machines. */
export const rng = (seed: number) => () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Entrance/exit envelope: pop in over `inDur`, out over `outDur` (seconds). */
export const envelope = (t: number, tin: number, tout: number, inDur = 0.28, outDur = 0.18) =>
  Math.min(prog(t, tin, tin + inDur), 1 - prog(t, tout - outDur, tout, easeIn));
