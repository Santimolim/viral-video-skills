import React from "react";
import { clamp, easeInOut } from "../ease";
import { useAnchor, useSceneTime } from "../time";
import type { Anchor } from "../types";

/**
 * Silhouette figure rig (F2 "Golden parable"): pure black body + warm rim on the light side. No face → no likeness.
 * Root (x, y) = HIP position in design px. Angles in degrees: limbs 0 = straight down, +ve swings toward the facing side;
 * spine 0 = straight up, +ve leans forward. Knee/elbow are relative bends.
 */
export type Pose = { lean: number; head: number; aL: [number, number]; aR: [number, number]; lL: [number, number]; lR: [number, number] };

export const POSES: Record<string, Pose> = {
  stand:   { lean: 2,  head: 4,   aL: [10, 8],   aR: [-8, 10],  lL: [4, 0],    lR: [-4, 0] },
  walkA:   { lean: 6,  head: 4,   aL: [28, 18],  aR: [-24, 10], lL: [-22, 8],  lR: [24, 30] },
  walkB:   { lean: 6,  head: 4,   aL: [-24, 10], aR: [28, 18],  lL: [24, 30],  lR: [-22, 8] },
  sit:     { lean: 10, head: 10,  aL: [55, 40],  aR: [48, 48],  lL: [92, -88], lR: [86, -84] },
  sitSlump:{ lean: 28, head: 38,  aL: [30, 20],  aR: [24, 26],  lL: [92, -88], lR: [86, -84] },
  sitWrite:{ lean: 22, head: 26,  aL: [70, 50],  aR: [62, 70],  lL: [92, -88], lR: [86, -84] },
  sitPhone:{ lean: 14, head: 22,  aL: [40, 110], aR: [22, 40],  lL: [92, -88], lR: [86, -84] },
  slump:   { lean: 18, head: 40,  aL: [6, 4],    aR: [-4, 4],   lL: [6, 4],    lR: [-6, 2] },
  despair: { lean: -6, head: -24, aL: [168, 20], aR: [160, 28], lL: [6, 0],    lR: [-10, 4] },
  phone:   { lean: 8,  head: 28,  aL: [36, 112], aR: [-6, 12],  lL: [4, 0],    lR: [-4, 0] },
  reach:   { lean: 8,  head: 2,   aL: [82, 6],   aR: [-10, 14], lL: [8, 0],    lR: [-8, 0] },
  give:    { lean: 10, head: 6,   aL: [70, 8],   aR: [64, 12],  lL: [10, 0],   lR: [-6, 0] },
  turnAway:{ lean: -4, head: -8,  aL: [-14, 10], aR: [-20, 14], lL: [-6, 0],   lR: [8, 0] },
  meditate:{ lean: 0,  head: 6,   aL: [28, 60],  aR: [28, 60],  lL: [80, -150],lR: [78, -148] },
};

const L = { spine: 128, neck: 18, head: 33, upper: 82, fore: 78, thigh: 104, shin: 100, sh: 22 };
const dn = (a: number) => [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)] as const;

function blend(a: Pose, b: Pose, p: number): Pose {
  const m = (x: number, y: number) => x + (y - x) * p;
  const mm = (x: [number, number], y: [number, number]) => [m(x[0], y[0]), m(x[1], y[1])] as [number, number];
  return { lean: m(a.lean, b.lean), head: m(a.head, b.head), aL: mm(a.aL, b.aL), aR: mm(a.aR, b.aR), lL: mm(a.lL, b.lL), lR: mm(a.lR, b.lR) };
}

const Body: React.FC<{ p: Pose; fill: string }> = ({ p, fill }) => {
  const sp = dn(180 - p.lean); // spine direction (up, leaning forward = +x)
  const sh = [sp[0] * L.spine, sp[1] * L.spine];
  const hd = dn(180 - p.lean - p.head * 0.6);
  const head = [sh[0] + hd[0] * (L.neck + L.head), sh[1] + hd[1] * (L.neck + L.head)];
  const limb = (root: number[], a: [number, number], l1: number, l2: number, inherit: number) => {
    const d1 = dn(a[0] + inherit), j = [root[0] + d1[0] * l1, root[1] + d1[1] * l1];
    const d2 = dn(a[0] + a[1] + inherit), e = [j[0] + d2[0] * l2, j[1] + d2[1] * l2];
    return { j, e, d: `M${root[0]},${root[1]} L${j[0]},${j[1]} L${e[0]},${e[1]}` };
  };
  const armRoot = [sh[0], sh[1] + 10];
  const aL = limb(armRoot, p.aL, L.upper, L.fore, 0), aR = limb(armRoot, p.aR, L.upper, L.fore, 0);
  const lL = limb([0, 0], p.lL, L.thigh, L.shin, 0), lR = limb([0, 0], p.lR, L.thigh, L.shin, 0);
  const st = { stroke: fill, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <g>
      <path d={lR.d} {...st} strokeWidth={30} /><path d={aR.d} {...st} strokeWidth={22} />
      <line x1={0} y1={-6} x2={sh[0]} y2={sh[1] + 16} {...st} strokeWidth={66} />
      <path d={lL.d} {...st} strokeWidth={30} />
      <ellipse cx={lL.e[0] + 12} cy={lL.e[1]} rx={22} ry={11} fill={fill} /><ellipse cx={lR.e[0] + 12} cy={lR.e[1]} rx={22} ry={11} fill={fill} />
      <line x1={sh[0]} y1={sh[1]} x2={head[0]} y2={head[1]} {...st} strokeWidth={22} />
      <circle cx={head[0]} cy={head[1]} r={L.head} fill={fill} />
      <path d={aL.d} {...st} strokeWidth={22} />
      <circle cx={aL.e[0]} cy={aL.e[1]} r={12} fill={fill} /><circle cx={aR.e[0]} cy={aR.e[1]} r={12} fill={fill} />
    </g>
  );
};

/** Hand position (design px, relative to hip, before facing flip) for attaching props like a phone. */
export function handOf(pose: Pose, side: "L" | "R" = "L") {
  const sp = dn(180 - pose.lean); const sh = [sp[0] * L.spine, sp[1] * L.spine + 10];
  const a = side === "L" ? pose.aL : pose.aR;
  const d1 = dn(a[0]), j = [sh[0] + d1[0] * L.upper, sh[1] + d1[1] * L.upper];
  const d2 = dn(a[0] + a[1]); return [j[0] + d2[0] * L.fore, j[1] + d2[1] * L.fore];
}

export type PoseKey = { at: Anchor; pose: string };

/** Resolve the current pose from a timeline of {at, pose}; "walk" cycles automatically. */
export function usePose(pose: string | PoseKey[], blendDur = 0.4): Pose {
  const { t, start } = useSceneTime();
  const anchor = useAnchor();
  const named = (n: string): Pose => {
    if (n === "walk") { const ph = 0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 0.9); return blend(POSES.walkA, POSES.walkB, ph); }
    return POSES[n] ?? POSES.stand;
  };
  if (typeof pose === "string") return named(pose);
  let cur = named(pose[0].pose);
  for (let i = 1; i < pose.length; i++) {
    const s = anchor(pose[i].at, start);
    const p = clamp((t - s) / blendDur);
    if (p > 0) cur = blend(cur, named(pose[i].pose), easeInOut(p));
  }
  return cur;
}

export const Figure: React.FC<{ x: number; y: number; scale?: number; pose?: string | PoseKey[]; facing?: 1 | -1; rim?: string;
  rimDx?: number; rimDy?: number; fill?: string; opacity?: number; children?: React.ReactNode }> =
  ({ x, y, scale = 1, pose = "stand", facing = 1, rim = "#FFB25E", rimDx = -4, rimDy = -3, fill = "#0A0507", opacity = 1, children }) => {
  const p = usePose(pose);
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity }} width={1} height={1}>
      <g transform={`translate(${x},${y}) scale(${scale * facing},${scale})`}>
        <g transform={`translate(${rimDx * facing},${rimDy})`} style={{ filter: "blur(1.5px)" }}><Body p={p} fill={rim} /></g>
        <Body p={p} fill={fill} />
        {children}
      </g>
    </svg>
  );
};
