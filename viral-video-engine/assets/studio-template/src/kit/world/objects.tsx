import React, { useMemo } from "react";
import { rng } from "../ease";
import { useSceneTime } from "../time";

const abs: React.CSSProperties = { position: "absolute", left: 0, top: 0, overflow: "visible" };

/** Moon with craters, terminator shading and optional "face" marker to show tidal locking. */
export const Moon: React.FC<{ x: number; y: number; r?: number; spin?: number; marker?: boolean; lightDir?: number; seed?: number }> =
  ({ x, y, r = 120, spin = 0, marker = false, lightDir = -40, seed = 3 }) => {
  const craters = useMemo(() => { const q = rng(seed); return Array.from({ length: 14 }, () => ({ a: q() * 6.28, d: Math.sqrt(q()) * 0.8, s: 0.06 + q() * 0.14 })); }, [seed]);
  const id = `moon${seed}${Math.round(r)}`;
  return (
    <svg style={abs} width={1} height={1}>
      <defs>
        <radialGradient id={id} cx="35%" cy="30%"><stop offset="0%" stopColor="#F4F1EA" /><stop offset="70%" stopColor="#BDB8AE" /><stop offset="100%" stopColor="#6E6A66" /></radialGradient>
        <clipPath id={id + "c"}><circle cx={x} cy={y} r={r} /></clipPath>
      </defs>
      <circle cx={x} cy={y} r={r * 1.35} fill="#C9D4FF" opacity={0.12} style={{ filter: "blur(12px)" }} />
      <circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
      <g clipPath={`url(#${id}c)`}>
        {craters.map((c, i) => <circle key={i} cx={x + Math.cos(c.a + spin) * c.d * r} cy={y + Math.sin(c.a) * c.d * r * 0.9} r={c.s * r} fill="#8E8981" opacity={0.55} />)}
        {marker ? <circle cx={x + Math.cos(spin) * r * 0.35} cy={y} r={r * 0.16} fill="#FFD27A" stroke="#fff" strokeWidth={4} /> : null}
        <circle cx={x + Math.cos((lightDir * Math.PI) / 180) * r * 1.25} cy={y + Math.sin((lightDir * Math.PI) / 180) * r * 1.25} r={r * 1.15} fill="#000" opacity={0} />
        <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill={`url(#${id}s)`} />
      </g>
      <defs><linearGradient id={id + "s"} gradientTransform={`rotate(${lightDir + 180} .5 .5)`}><stop offset="45%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#05070F" stopOpacity="0.75" /></linearGradient></defs>
    </svg>
  );
};

/** Elliptical orbit line (dashed) with optional travelling body angle helper. */
export const Orbit: React.FC<{ x: number; y: number; rx: number; ry: number; color?: string; dash?: boolean; opacity?: number }> =
  ({ x, y, rx, ry, color = "#9FB8FF", dash = true, opacity = 0.5 }) => (
  <svg style={abs} width={1} height={1}>
    <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="none" stroke={color} strokeWidth={3} strokeDasharray={dash ? "10 12" : undefined} opacity={opacity} />
  </svg>
);
export const orbitPos = (x: number, y: number, rx: number, ry: number, ang: number) => [x + Math.cos(ang) * rx, y + Math.sin(ang) * ry] as const;

/** Stylised satellite: body + two solar-panel wings + glint. */
export const Satellite: React.FC<{ x: number; y: number; scale?: number; rot?: number; glow?: string }> = ({ x, y, scale = 1, rot = 0, glow = "#5EC8FF" }) => {
  const { t } = useSceneTime();
  const panel = (dx: number) => (
    <g transform={`translate(${dx},0)`}>
      <rect x={-55} y={-26} width={110} height={52} rx={4} fill="url(#satPanel)" stroke="#9FB8FF" strokeWidth={2} />
      {[-27, 0, 27].map((v) => <line key={v} x1={v} y1={-26} x2={v} y2={26} stroke="#9FB8FF" strokeOpacity={0.5} strokeWidth={1.5} />)}
    </g>
  );
  return (
    <svg style={abs} width={1} height={1}>
      <defs><linearGradient id="satPanel" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#3B5BD9" /><stop offset="100%" stopColor="#16245E" /></linearGradient></defs>
      <g transform={`translate(${x},${y}) rotate(${rot}) scale(${scale})`}>
        <line x1={-150} y1={0} x2={150} y2={0} stroke="#C8CED8" strokeWidth={5} />
        {panel(-105)}{panel(105)}
        <rect x={-30} y={-34} width={60} height={68} rx={8} fill="#D9DDE4" stroke="#8C93A0" strokeWidth={2} />
        <rect x={-30} y={-34} width={60} height={20} rx={6} fill="#F2C14E" opacity={0.9} />
        <circle cx={0} cy={-50} r={10} fill="#E8ECF2" /><line x1={0} y1={-34} x2={0} y2={-46} stroke="#C8CED8" strokeWidth={4} />
        <circle cx={0} cy={-50} r={18 + 6 * Math.sin(t * 4)} fill={glow} opacity={0.35} style={{ filter: "blur(4px)" }} />
      </g>
    </svg>
  );
};

/** Expanding signal ring (radio, GPS, sound). */
export const SignalRings: React.FC<{ x: number; y: number; r?: number; color?: string; period?: number; n?: number }> = ({ x, y, r = 300, color = "#5EC8FF", period = 1.6, n = 3 }) => {
  const { t } = useSceneTime();
  return (
    <svg style={abs} width={1} height={1}>
      {Array.from({ length: n }).map((_, i) => { const p = ((t / period + i / n) % 1); return <circle key={i} cx={x} cy={y} r={r * p} fill="none" stroke={color} strokeWidth={4} opacity={(1 - p) * 0.8} />; })}
    </svg>
  );
};

/** Seed → sprout → young palm, driven by `grow` 0..1 (story of germination). */
export const Sprout: React.FC<{ x: number; y: number; grow: number; scale?: number; color?: string }> = ({ x, y, grow, scale = 1, color = "#7BD88F" }) => {
  const { t } = useSceneTime();
  const g = Math.max(0, Math.min(1, grow));
  const h = 40 + 360 * g; const sway = Math.sin(t * 1.3) * 3 * g;
  const leaves = g > 0.15 ? Math.round(2 + 7 * g) : 0;
  return (
    <svg style={abs} width={1} height={1}>
      <g transform={`translate(${x},${y}) scale(${scale})`}>
        <ellipse cx={0} cy={6} rx={52} ry={14} fill="#000" opacity={0.35} />
        <ellipse cx={0} cy={-6} rx={22} ry={13} fill="#7A4A26" stroke="#3E220F" strokeWidth={3} opacity={1 - g * 0.6} />
        {g > 0.02 ? <path d={`M0,-8 C${4 + sway},${-h * 0.4} ${-4 + sway},${-h * 0.7} ${sway * 2},${-h}`} stroke="#5E8C3A" strokeWidth={8 + 10 * g} fill="none" strokeLinecap="round" /> : null}
        {Array.from({ length: leaves }).map((_, i) => {
          const a = -150 + (i / Math.max(1, leaves - 1)) * 120 + sway; const L = 60 + 140 * g;
          const r = (a * Math.PI) / 180; const ex = sway * 2 + Math.cos(r) * L, ey = -h + Math.sin(r) * L * 0.45 + L * 0.3;
          const qx = sway * 2 + Math.cos(r) * L * 0.5, qy = -h + Math.sin(r) * L * 0.75 - 20;
          return <g key={i}><path d={`M${sway * 2},${-h} Q${qx},${qy} ${ex},${ey}`} stroke="#3E7A3A" strokeWidth={12 + 10 * g} fill="none" strokeLinecap="round" />
            <path d={`M${sway * 2},${-h} Q${qx},${qy} ${ex},${ey}`} stroke={color} strokeWidth={6 + 5 * g} fill="none" strokeLinecap="round" /></g>;
        })}
      </g>
    </svg>
  );
};
