import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { DESIGN } from "../config";
import { rng } from "../ease";
import { useSceneTime } from "../time";

const W = DESIGN.w, H = DESIGN.h;
const Svg: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, ...style }}>{children}</svg>
);

/** Fine twinkling star field (F1/F2 night). */
export const Stars: React.FC<{ n?: number; seed?: number; maxY?: number; color?: string; size?: number }> = ({ n = 420, seed = 7, maxY = 1, color = "#fff", size = 1 }) => {
  const { t } = useSceneTime();
  const stars = useMemo(() => { const r = rng(seed); return Array.from({ length: n }, () => ({ x: r() * W, y: r() * H * maxY, s: (0.5 + r() ** 3 * 2.2) * size, ph: r() * 6.28, sp: 0.6 + r() * 2.2 })); }, [n, seed, maxY, size]);
  return <Svg>{stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.s} fill={color} opacity={0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph))} />)}</Svg>;
};

/** F1 background: night gradient + milky-way haze band + stars. */
export const NightSky: React.FC<{ top?: string; mid?: string; bottom?: string; haze?: boolean; seed?: number }> =
  ({ top = "#0E1230", mid = "#1A2A5C", bottom = "#0A1530", haze = true, seed = 3 }) => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, ${top} 0%, ${mid} 55%, ${bottom} 100%)` }}>
    {haze ? <Svg style={{ filter: "blur(40px)", opacity: 0.75 }}>
      <ellipse cx={W * 0.55} cy={H * 0.3} rx={W * 0.9} ry={170} fill="#6B5BA8" opacity={0.45} transform={`rotate(-58 ${W * 0.55} ${H * 0.3})`} />
      <ellipse cx={W * 0.5} cy={H * 0.32} rx={W * 0.55} ry={80} fill="#C9B8E8" opacity={0.35} transform={`rotate(-58 ${W * 0.5} ${H * 0.32})`} />
    </Svg> : null}
    <Stars seed={seed} />
  </AbsoluteFill>
);

/** Procedural hill silhouette path across the width. */
export function hillPath(seed: number, baseY: number, amp: number, freq = 1, w = W, h = H) {
  const r = rng(seed); const ph = [r() * 6, r() * 6, r() * 6];
  let d = `M0,${h} L0,${baseY}`;
  for (let x = 0; x <= w; x += 20) {
    const u = x / w;
    const y = baseY - amp * (0.55 * Math.sin(u * Math.PI * 1.2 * freq + ph[0]) + 0.3 * Math.sin(u * Math.PI * 3.1 * freq + ph[1]) + 0.15 * Math.sin(u * Math.PI * 7 * freq + ph[2]));
    d += ` L${x},${y.toFixed(1)}`;
  }
  return d + ` L${w},${h} Z`;
}

/** F2 sunset: sky gradient, giant sun (Bible F2), haze. Sun position/size in design px. */
export const GoldenSky: React.FC<{ sunX?: number; sunY?: number; sunR?: number; top?: string; mid?: string; horizon?: string }> =
  ({ sunX = W * 0.5, sunY = H * 0.5, sunR = 330, top = "#3E1830", mid = "#8C3A33", horizon = "#F08A3C" }) => {
  const { t } = useSceneTime();
  const pulse = 1 + 0.012 * Math.sin(t * 1.3);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${top} 0%, ${mid} 45%, ${horizon} 78%, #5A1E24 100%)` }}>
      <Svg>
        <defs>
          <radialGradient id="sunCore"><stop offset="0%" stopColor="#FFFBEA" /><stop offset="55%" stopColor="#FFE9A8" /><stop offset="85%" stopColor="#FFC867" /><stop offset="100%" stopColor="#FFA94D" /></radialGradient>
          <radialGradient id="sunHalo"><stop offset="0%" stopColor="#FFD58A" stopOpacity="0.9" /><stop offset="40%" stopColor="#FFB050" stopOpacity="0.35" /><stop offset="100%" stopColor="#FF8A3D" stopOpacity="0" /></radialGradient>
        </defs>
        <circle cx={sunX} cy={sunY} r={sunR * 2.3 * pulse} fill="url(#sunHalo)" />
        <circle cx={sunX} cy={sunY} r={sunR} fill="url(#sunCore)" />
      </Svg>
    </AbsoluteFill>
  );
};

/** Layered plum hills with warm rim on top edges (F2). layers far→near. */
export const Hills: React.FC<{ layers?: { y: number; amp: number; color: string; seed: number; freq?: number }[]; rim?: string }> =
  ({ layers = [
    { y: 1260, amp: 150, color: "#6A2A3E", seed: 11, freq: 0.8 },
    { y: 1420, amp: 110, color: "#3D1628", seed: 23, freq: 1.1 },
    { y: 1580, amp: 70, color: "#1A0910", seed: 37, freq: 1.4 },
  ], rim = "#FFB36B" }) => (
  <Svg>
    {layers.map((l, i) => {
      const d = hillPath(l.seed, l.y, l.amp, l.freq);
      return <g key={i}><path d={d} fill={l.color} /><path d={d} fill="none" stroke={rim} strokeOpacity={0.28 - i * 0.07} strokeWidth={3} /></g>;
    })}
  </Svg>
);

/** F2 night act: indigo sky, moon, city blocks with lit windows. */
export const NightCity: React.FC<{ seed?: number; moonX?: number; moonY?: number; groundY?: number; litRatio?: number }> =
  ({ seed = 5, moonX = 300, moonY = 640, groundY = 1560, litRatio = 0.55 }) => {
  const { t } = useSceneTime();
  const blocks = useMemo(() => {
    const r = rng(seed); const out: { x: number; w: number; h: number; c: string; far: boolean; wins: { x: number; y: number; on: boolean; ph: number }[] }[] = [];
    for (const far of [true, false]) {
      let x = -40;
      while (x < W + 40) {
        const w = 110 + r() * 150, h = (far ? 420 : 280) + r() * (far ? 520 : 420);
        const wins: { x: number; y: number; on: boolean; ph: number }[] = [];
        for (let wy = 40; wy < h - 40; wy += 54) for (let wx = 22; wx < w - 30; wx += 40) wins.push({ x: wx, y: wy, on: r() < litRatio, ph: r() * 40 });
        out.push({ x, w, h, c: far ? "#2B2550" : "#1C1838", far, wins });
        x += w + (far ? 10 : 24) + r() * 30;
      }
    }
    return out;
  }, [seed, litRatio]);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#0E0D22 0%,#241E48 55%,#3A2D5C 80%,#100D1E 100%)" }}>
      <Stars n={160} seed={seed + 1} maxY={0.5} />
      <Svg>
        <defs><radialGradient id="moonGlow"><stop offset="0%" stopColor="#F4EEFF" stopOpacity="0.55" /><stop offset="100%" stopColor="#8F7FD0" stopOpacity="0" /></radialGradient></defs>
        <circle cx={moonX} cy={moonY} r={260} fill="url(#moonGlow)" />
        <circle cx={moonX} cy={moonY} r={92} fill="#EDE8F7" />
        <circle cx={moonX - 28} cy={moonY - 18} r={18} fill="#D5CDE6" /><circle cx={moonX + 30} cy={moonY + 22} r={13} fill="#D5CDE6" /><circle cx={moonX + 8} cy={moonY - 40} r={9} fill="#D5CDE6" />
        {blocks.map((b, i) => (
          <g key={i} transform={`translate(${b.x},${groundY - b.h + (b.far ? -60 : 0)})`}>
            <rect width={b.w} height={b.h + 80} fill={b.c} />
            {b.wins.map((w, k) => w.on ? <rect key={k} x={w.x} y={w.y} width={20} height={28} rx={2}
              fill={b.far ? "#C79A55" : "#F7C873"} opacity={(b.far ? 0.55 : 0.95) * (Math.sin(t * 0.3 + w.ph) > -0.97 ? 1 : 0.2)} /> : null)}
          </g>
        ))}
        <rect x={0} y={groundY} width={W} height={H - groundY} fill="#0B0918" />
      </Svg>
    </AbsoluteFill>
  );
};

/** F3: deep navy stage with radial key + floor glow. */
export const Stage: React.FC<{ spot?: boolean; color?: string }> = ({ spot = false, color = "#9FB8FF" }) => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 45% at 50% 48%, #2F3263 0%, #1A1E44 45%, #070D20 100%)" }}>
    {spot ? <div style={{ position: "absolute", left: W * 0.5 - 260, top: -100, width: 520, height: H * 0.75,
      background: `linear-gradient(180deg, ${color}55, ${color}00)`, clipPath: "polygon(38% 0, 62% 0, 100% 100%, 0 100%)", filter: "blur(18px)" }} /> : null}
    <div style={{ position: "absolute", left: W * 0.15, top: H * 0.72, width: W * 0.7, height: 160, borderRadius: "50%",
      background: "radial-gradient(ellipse, rgba(80,110,220,.35), rgba(0,0,0,0) 70%)" }} />
    <Stars n={60} seed={9} size={0.8} />
  </AbsoluteFill>
);

/** F4: bright grey studio room with tiled wall, table line and pendant lamp cone. */
export const StudioRoom: React.FC<{ lamp?: boolean; tableY?: number }> = ({ lamp = true, tableY = 1240 }) => (
  <AbsoluteFill style={{ background: "linear-gradient(180deg,#EEF0F2 0%,#DCDFE2 60%,#A7ACB0 100%)" }}>
    <Svg>
      {Array.from({ length: 14 }).map((_, i) => <line key={"v" + i} x1={i * 80} y1={0} x2={i * 80} y2={tableY - 260} stroke="#CDD1D5" strokeWidth={2} />)}
      {Array.from({ length: 13 }).map((_, i) => <line key={"h" + i} x1={0} y1={i * 80} x2={W} y2={i * 80} stroke="#CDD1D5" strokeWidth={2} />)}
      <rect x={0} y={tableY - 260} width={W} height={H} fill="#B9BEC3" />
      <polygon points={`0,${tableY} ${W},${tableY} ${W},${H} 0,${H}`} fill="#8E8172" />
      <rect x={0} y={tableY - 8} width={W} height={16} fill="#A89A88" />
      {lamp ? <g>
        {/* shade sits below the caption band (y 15–28 %) — Bible §5 */}
        <line x1={W / 2} y1={0} x2={W / 2} y2={600} stroke="#555" strokeWidth={4} opacity={0.5} />
        <path d={`M${W / 2 - 90},670 L${W / 2 + 90},670 L${W / 2 + 40},600 L${W / 2 - 40},600 Z`} fill="#4C7A68" />
        <polygon points={`${W / 2 - 90},670 ${W / 2 + 90},670 ${W / 2 + 420},${tableY} ${W / 2 - 420},${tableY}`} fill="#FFF8E1" opacity={0.35} />
        <ellipse cx={W / 2} cy={tableY + 10} rx={420} ry={50} fill="#FFF3D0" opacity={0.45} />
      </g> : null}
    </Svg>
  </AbsoluteFill>
);
