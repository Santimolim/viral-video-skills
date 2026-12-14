import React, { useMemo } from "react";
import { DESIGN, FONTS } from "../config";
import { clamp, rng, springT } from "../ease";
import { useAnchor, useSceneTime } from "../time";
import type { Anchor } from "../types";

const abs: React.CSSProperties = { position: "absolute", left: 0, top: 0, overflow: "visible" };

/** Soft radial light (bloom) — emissive accents are the colour of this style (Bible §6). */
export const Glow: React.FC<{ x: number; y: number; r?: number; color?: string; intensity?: number; pulse?: number }> =
  ({ x, y, r = 200, color = "#FFD27A", intensity = 0.8, pulse = 0 }) => {
  const { t } = useSceneTime();
  const k = 1 + pulse * Math.sin(t * 2.4);
  return <div style={{ position: "absolute", left: x - r * k, top: y - r * k, width: 2 * r * k, height: 2 * r * k, borderRadius: "50%",
    background: `radial-gradient(circle, ${color} 0%, ${color}66 30%, ${color}00 70%)`, opacity: intensity, mixBlendMode: "screen", pointerEvents: "none" }} />;
};

/** Drifting dust / sparks (meaningful only near light sources). */
export const Particles: React.FC<{ n?: number; seed?: number; color?: string; area?: [number, number, number, number]; size?: number; rise?: number }> =
  ({ n = 40, seed = 2, color = "#FFE2A8", area = [0, 0, DESIGN.w, DESIGN.h], size = 3, rise = 30 }) => {
  const { t } = useSceneTime();
  const ps = useMemo(() => { const r = rng(seed); return Array.from({ length: n }, () => ({ x: r(), y: r(), s: 0.5 + r() * 1.5, ph: r() * 6.28, v: 0.5 + r() })); }, [n, seed]);
  const [x0, y0, w, hh] = area;
  return <svg style={abs} width={1} height={1}>{ps.map((p, i) => {
    const y = y0 + ((p.y * hh - t * rise * p.v) % hh + hh) % hh;
    const x = x0 + p.x * w + Math.sin(t * 0.8 + p.ph) * 14;
    return <circle key={i} cx={x} cy={y} r={size * p.s} fill={color} opacity={0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2 + p.ph))} />;
  })}</svg>;
};

/** Glowing document/task sheet (concept object). */
export const Paper: React.FC<{ x: number; y: number; w?: number; color?: string; glow?: number; rot?: number; lines?: number }> =
  ({ x, y, w = 150, color = "#B26BFF", glow = 1, rot = -6, lines = 6 }) => {
  const h = w * 1.3;
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `rotate(${rot}deg)`,
      background: "linear-gradient(170deg,#FBF7FF,#E3D8F5)", borderRadius: 8, boxShadow: `0 0 ${40 * glow}px ${12 * glow}px ${color}99, 0 0 ${120 * glow}px ${color}55`,
      padding: w * 0.14, display: "flex", flexDirection: "column", gap: w * 0.09 }}>
      {Array.from({ length: lines }).map((_, i) => <div key={i} style={{ height: w * 0.045, width: `${i === lines - 1 ? 55 : 92 - (i % 3) * 9}%`, borderRadius: 4, background: "#9C8BB8" }} />)}
    </div>
  );
};

/** Desk + chair silhouette (F2 world). (x, y) = desk top-left corner on the ground line. */
export const Desk: React.FC<{ x: number; y: number; w?: number; fill?: string; rim?: string; chair?: boolean }> =
  ({ x, y, w = 300, fill = "#0A0507", rim = "#FFB25E", chair = true }) => (
  <svg style={abs} width={1} height={1}>
    {[{ c: rim, dx: -3, dy: -3, f: "blur(1.5px)" }, { c: fill, dx: 0, dy: 0, f: undefined }].map((L, i) => (
      <g key={i} transform={`translate(${x + L.dx},${y + L.dy})`} style={{ filter: L.f }}>
        <rect x={0} y={-178} width={w} height={20} rx={4} fill={L.c} />
        <rect x={14} y={-160} width={16} height={160} fill={L.c} /><rect x={w - 30} y={-160} width={16} height={160} fill={L.c} />
        {chair ? <g><rect x={-120} y={-112} width={110} height={16} rx={4} fill={L.c} /><rect x={-118} y={-260} width={14} height={260} fill={L.c} />
          <rect x={-30} y={-100} width={12} height={100} fill={L.c} /></g> : null}
      </g>
    ))}
  </svg>
);

/** Phone with simple UI (chat bubbles / notifications / app grid). Pop-in on `tin`. */
export const Phone: React.FC<{ x: number; y: number; w?: number; tin?: Anchor; ui?: "chat" | "notifs" | "apps" | "lock"; rot?: number;
  msgs?: { text: string; me?: boolean; at?: Anchor }[]; glow?: string; time?: string }> =
  ({ x, y, w = 300, tin, ui = "notifs", rot = -6, msgs = [], glow = "#8B5CF6", time = "23:41" }) => {
  const { t, start } = useSceneTime();
  const anchor = useAnchor();
  const a = anchor(tin, start);
  const p = springT(t - a, 190, 14);
  const h = w * 2.05;
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: w * 0.14, background: "#0D0D12",
      border: "5px solid #2A2A33", transform: `rotate(${rot}deg) scale(${0.8 + 0.2 * p})`, opacity: clamp(p * 1.4),
      boxShadow: `0 0 80px 10px ${glow}55, 0 20px 40px rgba(0,0,0,.6)`, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 8, borderRadius: w * 0.11, background: "linear-gradient(170deg,#2B2152,#151229)", overflow: "hidden",
        fontFamily: FONTS.sans, color: "#fff", padding: w * 0.07, display: "flex", flexDirection: "column", gap: w * 0.04 }}>
        <div style={{ textAlign: "center", fontSize: w * 0.18, fontWeight: 700, marginTop: w * 0.06, opacity: ui === "lock" || ui === "notifs" ? 1 : 0 }}>{time}</div>
        {(ui === "notifs" || ui === "chat") && msgs.map((m, i) => {
          const s = m.at !== undefined ? anchor(m.at) : a + 0.25 + i * 0.3;
          const q = springT(t - s, 230, 15);
          return <div key={i} style={{ alignSelf: ui === "chat" ? (m.me ? "flex-end" : "flex-start") : "stretch", maxWidth: ui === "chat" ? "82%" : "100%",
            background: ui === "chat" ? (m.me ? "#7C3AED" : "#3A3456") : "rgba(255,255,255,.13)", borderRadius: w * 0.06, padding: `${w * 0.035}px ${w * 0.05}px`,
            fontSize: w * 0.062, fontWeight: 600, transform: `scale(${0.7 + 0.3 * q})`, opacity: clamp(q * 1.5), transformOrigin: m.me ? "100% 50%" : "0 50%" }}>{m.text}</div>;
        })}
        {ui === "apps" ? <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: w * 0.05, marginTop: w * 0.1 }}>
          {["#F43F5E", "#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899", "#14B8A6", "#EF4444", "#6366F1", "#22C55E", "#F97316", "#0EA5E9"].map((c, i) =>
            <div key={i} style={{ aspectRatio: "1", borderRadius: w * 0.05, background: c, opacity: 0.9 }} />)}</div> : null}
      </div>
    </div>
  );
};

/** Concept storm cloud (anxiety/emotion) — circles + glow + occasional flicker. */
export const StormCloud: React.FC<{ x: number; y: number; scale?: number; color?: string; tin?: Anchor; shrinkAt?: Anchor }> =
  ({ x, y, scale = 1, color = "#B26BFF", tin, shrinkAt }) => {
  const { t, start } = useSceneTime();
  const anchor = useAnchor();
  const a = anchor(tin, start), sh = shrinkAt !== undefined ? anchor(shrinkAt) : Infinity;
  const grow = springT(t - a, 120, 13);
  const shrink = 1 - 0.75 * clamp((t - sh) / 0.9);
  const flick = Math.sin(t * 13) > 0.93 ? 1 : 0;
  const s = scale * grow * shrink;
  const blobs = [[-90, 10, 70], [-30, -30, 90], [50, -10, 80], [110, 20, 60], [0, 30, 75]];
  return (
    <svg style={abs} width={1} height={1}>
      <g transform={`translate(${x},${y + Math.sin(t * 1.4) * 6}) scale(${s})`}>
        <ellipse cx={0} cy={10} rx={240} ry={130} fill={color} opacity={0.22} style={{ filter: "blur(30px)" }} />
        {blobs.map(([bx, by, r], i) => <circle key={i} cx={bx} cy={by} r={r} fill="#2A1640" stroke={color} strokeOpacity={0.5} strokeWidth={4} />)}
        <path d="M10,60 L-18,120 L8,118 L-12,175" fill="none" stroke={color} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" opacity={0.35 + 0.65 * flick} style={{ filter: `drop-shadow(0 0 10px ${color})` }} />
      </g>
    </svg>
  );
};

/** Side-view brain glyph with neon glow (psychology mechanisms). `level` 0..1 controls brightness. */
export const BrainGlyph: React.FC<{ x: number; y: number; scale?: number; color?: string; level?: number }> =
  ({ x, y, scale = 1, color = "#B26BFF", level = 1 }) => {
  const { t } = useSceneTime();
  const fl = level * (0.85 + 0.15 * Math.sin(t * 3));
  return (
    <svg style={abs} width={1} height={1}>
      <g transform={`translate(${x - 100 * scale},${y - 70 * scale}) scale(${scale})`} style={{ filter: `drop-shadow(0 0 ${14 * fl}px ${color})` }}>
        <path d="M30,100 C10,90 8,55 35,45 C35,20 70,8 92,22 C106,4 142,8 150,28 C176,22 196,46 186,66 C202,82 190,112 164,112 C158,132 128,136 114,122 C98,136 70,132 62,118 C44,122 26,112 30,100 Z"
          fill={`${color}22`} stroke={color} strokeWidth={5} opacity={0.35 + 0.65 * fl} />
        <path d="M60,60 C75,50 85,70 100,58 M110,40 C120,55 135,48 148,58 M50,90 C70,80 80,98 100,88 C115,80 125,98 150,86 M95,22 C92,40 104,46 100,58"
          fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" opacity={0.3 + 0.7 * fl} />
        <path d="M104,122 C108,140 112,150 120,160" fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" opacity={0.5 * fl} />
      </g>
    </svg>
  );
};

/** Big head-profile silhouette facing right (for "inside your mind" shots). (x,y) = neck base centre. */
export const HeadProfile: React.FC<{ x: number; y: number; scale?: number; fill?: string; rim?: string }> = ({ x, y, scale = 1, fill = "#0A0507", rim = "#FFB25E" }) => {
  const d = "M150,20 C230,20 272,80 266,150 C263,180 276,200 286,224 C291,236 281,240 271,241 L269,262 C269,276 256,280 246,283 C251,301 240,313 220,311 L200,309 L196,372 L48,372 L72,300 C36,268 26,220 32,168 C40,80 80,20 150,20 Z";
  return (
    <svg style={abs} width={1} height={1}>
      <g transform={`translate(${x - 150 * scale},${y - 372 * scale}) scale(${scale})`}>
        <path d={d} fill={rim} transform="translate(-4,-3)" style={{ filter: "blur(2px)" }} /><path d={d} fill={fill} />
      </g>
    </svg>
  );
};
