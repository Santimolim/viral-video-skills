import React from "react";
import { AbsoluteFill } from "remotion";
import { easeInOut, easeOut, mix, prog } from "./ease";
import { DESIGN } from "./config";
import { useSceneTime } from "./time";
import type { CameraKey, CameraSpec } from "./types";

const PRESETS = (a: number): Record<string, CameraKey[]> => ({
  push: [{ t: 0, s: 1 }, { t: 1, s: 1 + a }],
  pull: [{ t: 0, s: 1 + a }, { t: 1, s: 1 }],
  driftL: [{ t: 0, s: 1 + a, x: a * 300 }, { t: 1, s: 1 + a, x: -a * 300 }],
  driftR: [{ t: 0, s: 1 + a, x: -a * 300 }, { t: 1, s: 1 + a, x: a * 300 }],
  tiltUp: [{ t: 0, s: 1 + a, y: -a * 600 }, { t: 1, s: 1 + a, y: a * 600 }],
  tiltDown: [{ t: 0, s: 1 + a, y: a * 600 }, { t: 1, s: 1 + a, y: -a * 600 }],
  none: [{ t: 0, s: 1 }, { t: 1, s: 1 }],
});

/** Evaluate keyframes (t in 0..1 of the scene). Missing channels hold their last value. */
export function cameraAt(keys: CameraKey[], p: number) {
  const ch = (k: "s" | "x" | "y" | "r", def: number) => {
    const ks = keys.filter((q) => q[k] !== undefined);
    if (!ks.length) return def;
    if (p <= ks[0].t) return ks[0][k]!;
    for (let i = 0; i < ks.length - 1; i++) {
      const A = ks[i], B = ks[i + 1];
      if (p <= B.t) return mix(A[k]!, B[k]!, easeInOut((p - A.t) / Math.max(1e-6, B.t - A.t)));
    }
    return ks[ks.length - 1][k]!;
  };
  return { s: ch("s", 1), x: ch("x", 0), y: ch("y", 0), r: ch("r", 0) };
}

/** World layer: always-moving camera (Bible §12). Children are drawn in 1080×1920 design space. */
export const Camera: React.FC<{ spec?: CameraSpec; children: React.ReactNode }> = ({ spec = {}, children }) => {
  const { lt, d } = useSceneTime();
  const keys = spec.keys ?? PRESETS(spec.amount ?? 0.05)[spec.preset ?? "push"];
  // linear progress through the scene; per-segment easing happens in cameraAt
  const c = cameraAt(keys, Math.min(1, lt / Math.max(0.01, d)));
  const settle = spec.settle ? mix(0.18, 0, prog(lt, 0, 0.55, easeOut)) : 0;
  const [ox, oy] = spec.origin ?? [0.5, 0.5];
  // Coverage guard: the scaled world must always cover the frame (no uncovered edges), unless spec.free.
  const S = Math.max(spec.free ? 0.01 : 1, c.s * (1 + settle));
  if (!spec.free) {
    const W = DESIGN.w, H = DESIGN.h;
    const lo = (o: number, L: number) => L - o * L * (1 - S) - L * S, hi = (o: number, L: number) => -o * L * (1 - S);
    c.x = Math.min(hi(ox, W), Math.max(lo(ox, W), c.x));
    c.y = Math.min(hi(oy, H), Math.max(lo(oy, H), c.y));
  }
  return (
    <AbsoluteFill style={{ transformOrigin: `${ox * 100}% ${oy * 100}%`,
      transform: `translate(${c.x}px, ${c.y}px) scale(${S}) rotate(${c.r}deg)` }}>
      {children}
    </AbsoluteFill>
  );
};
