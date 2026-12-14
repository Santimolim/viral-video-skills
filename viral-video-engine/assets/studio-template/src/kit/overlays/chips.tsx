import React from "react";
import { CHIP, DESIGN, FONTS, GOLD } from "../config";
import { clamp, easeOut, envelope, prog, springT } from "../ease";
import { useAnchor, useSceneTime } from "../time";
import type { Anchor } from "../types";

/** Shared timing for every element: absolute time, resolved in/out, pop spring and envelope. */
export function useEl(tin?: Anchor, tout?: Anchor) {
  const { t, start, end } = useSceneTime();
  const anchor = useAnchor();
  const a = anchor(tin, start);
  const b = anchor(tout, end);
  const pop = springT(t - a, 210, 15);
  const env = envelope(t, a, b, 0.22, 0.16);
  return { t, a, b, pop, env, visible: t >= a - 0.001 && t <= b + 0.2, anchor };
}

/** Spanish number formatting: 2.800 / 1.440 / 10,95 */
export function fmtNum(v: number, decimals = 0) {
  const fixed = Math.abs(v).toFixed(decimals);
  const [i, d] = fixed.split(".");
  const grouped = i.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (v < 0 ? "−" : "") + grouped + (d ? "," + d : "");
}

const pos = (x: number, y: number): React.CSSProperties => ({ position: "absolute", left: x * DESIGN.w, top: y * DESIGN.h });

type Base = { tin?: Anchor; tout?: Anchor; x?: number; y?: number };

export const NumberChip: React.FC<Base & { value: number | string; from?: number; unit?: string; prefix?: string; suffix?: string;
  decimals?: number; size?: number; countDur?: number; tone?: "gold" | "green" | "white" | "orange" }> =
  ({ tin, tout, x = 0.5, y = 0.6, value, from, unit, prefix = "", suffix = "", decimals = 0, size = 110, countDur = 0.7, tone = "gold" }) => {
  const { t, a, pop, env, visible } = useEl(tin, tout);
  if (!visible) return null;
  let text: string;
  if (typeof value === "number") {
    const p = from === undefined ? 1 : prog(t, a + 0.05, a + 0.05 + countDur, easeOut);
    const v = (from ?? value) + (value - (from ?? value)) * p;
    text = fmtNum(decimals ? v : Math.round(v), decimals);
  } else text = value;
  const grad = tone === "gold" ? `linear-gradient(180deg, ${GOLD.top}, ${GOLD.bottom})`
    : tone === "green" ? "linear-gradient(180deg,#B6F5A8,#5FD068)" : tone === "orange" ? "linear-gradient(180deg,#FFC08A,#F2843A)" : "linear-gradient(180deg,#fff,#DDE3F0)";
  return (
    <div style={{ ...pos(x, y), transform: `translate(-50%,-50%) scale(${0.82 + 0.18 * pop})`, opacity: env }}>
      <div style={{ background: CHIP.bg, border: `2px solid ${CHIP.border}`, borderRadius: CHIP.radius * (size / 110),
        padding: `${size * 0.1}px ${size * 0.26}px ${size * 0.12}px`, display: "flex", alignItems: "baseline", gap: size * 0.1,
        boxShadow: "0 10px 30px rgba(0,0,0,.35)", whiteSpace: "nowrap" }}>
        <span style={{ fontFamily: FONTS.sans, fontWeight: 800, fontSize: size, lineHeight: 1, letterSpacing: -size * 0.02,
          background: grad, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{prefix}{text}{suffix}</span>
        {unit ? <span style={{ fontFamily: FONTS.sans, fontWeight: 700, fontSize: size * 0.36, color: tone === "white" ? "#fff" : GOLD.flat }}>{unit}</span> : null}
      </div>
    </div>
  );
};

export const Pill: React.FC<Base & { text: string; bg?: string; color?: string; size?: number; icon?: string; border?: string; upper?: boolean }> =
  ({ tin, tout, x = 0.5, y = 0.5, text, bg = CHIP.bg, color = "#fff", size = 34, icon, border, upper }) => {
  const { pop, env, visible } = useEl(tin, tout);
  if (!visible) return null;
  return (
    <div style={{ ...pos(x, y), transform: `translate(-50%,-50%) scale(${0.85 + 0.15 * pop})`, opacity: env }}>
      <div style={{ background: bg, border: `2px solid ${border ?? CHIP.border}`, borderRadius: 999, padding: `${size * 0.28}px ${size * 0.62}px`,
        color, fontFamily: FONTS.sans, fontWeight: 700, fontSize: size, lineHeight: 1, whiteSpace: "nowrap", display: "flex", gap: size * 0.3,
        alignItems: "center", letterSpacing: upper ? size * 0.06 : 0, textTransform: upper ? "uppercase" : undefined, boxShadow: "0 6px 18px rgba(0,0,0,.3)" }}>
        {icon ? <span>{icon}</span> : null}{text}
      </div>
    </div>
  );
};

export const TechLabel: React.FC<Base & { text: string; size?: number; color?: string; align?: "left" | "center" | "right" }> =
  ({ tin, tout, x = 0.5, y = 0.5, text, size = 22, color = "rgba(255,255,255,.88)", align = "center" }) => {
  const { t, a, env, visible } = useEl(tin, tout);
  if (!visible) return null;
  // typewriter reveal of letters, Bible §5 "tech labels"
  const n = Math.ceil(text.length * clamp((t - a) / 0.35));
  const tx = align === "center" ? "-50%" : align === "right" ? "-100%" : "0";
  return (
    <div style={{ ...pos(x, y), transform: `translate(${tx},-50%)`, opacity: env, fontFamily: FONTS.sans, fontWeight: 700, fontSize: size,
      letterSpacing: size * 0.2, color, textTransform: "uppercase", whiteSpace: "nowrap", textShadow: "0 1px 6px rgba(0,0,0,.6)" }}>
      {text.slice(0, n)}
    </div>
  );
};

export const Plaque: React.FC<Base & { text: string; size?: number }> = ({ tin, tout, x = 0.5, y = 0.5, text, size = 46 }) => {
  const { pop, env, visible } = useEl(tin, tout);
  if (!visible) return null;
  return (
    <div style={{ ...pos(x, y), transform: `translate(-50%,-50%) scale(${0.85 + 0.15 * pop})`, opacity: env }}>
      <div style={{ padding: `${size * 0.22}px ${size * 0.5}px`, background: "linear-gradient(180deg,#5B4317,#2E2008)", border: `2px solid ${GOLD.flat}`,
        borderRadius: 6, fontFamily: FONTS.serif, fontWeight: 700, fontSize: size, color: GOLD.top, letterSpacing: size * 0.06,
        textTransform: "uppercase", boxShadow: "0 0 30px rgba(239,210,140,.25), 0 8px 20px rgba(0,0,0,.5)", whiteSpace: "nowrap" }}>{text}</div>
    </div>
  );
};

/** Row of key chips (R11 move notation / R02 scoreboard). activeAt[i] = when item i becomes current. */
export const KeyRow: React.FC<Base & { items: string[]; activeAt?: Anchor[]; size?: number; activeColor?: string; caption?: string }> =
  ({ tin, tout, x = 0.5, y = 0.75, items, activeAt = [], size = 34, activeColor = "#F26B3A", caption }) => {
  const { t, a, env, visible, anchor } = useEl(tin, tout);
  if (!visible) return null;
  const times = activeAt.map((q) => anchor(q));
  let cur = -1; times.forEach((s, i) => { if (t >= s) cur = i; });
  return (
    <div style={{ ...pos(x, y), transform: "translate(-50%,-50%)", opacity: env, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
      <div style={{ display: "flex", gap: size * 0.25 }}>
        {items.map((it, i) => {
          const p = springT(t - a - i * 0.06, 240, 16);
          const on = i === cur;
          return <div key={i} style={{ minWidth: size * 1.3, padding: `${size * 0.2}px ${size * 0.3}px`, borderRadius: size * 0.25, textAlign: "center",
            background: on ? activeColor : "rgba(70,78,102,.85)", color: "#fff", fontFamily: FONTS.sans, fontWeight: 800, fontSize: size,
            transform: `scale(${(0.7 + 0.3 * p) * (on ? 1.1 : 1)})`, opacity: clamp(p * 1.5), boxShadow: on ? `0 0 22px ${activeColor}` : "none" }}>{it}</div>;
        })}
      </div>
      {caption ? <div style={{ fontFamily: FONTS.sans, fontWeight: 700, fontSize: size * 0.7, color: "#fff" }}>{caption}</div> : null}
    </div>
  );
};

/** Myth-busting word that gets struck through on `strikeAt` (e.g. "PEREZA" on "no es"). */
export const StrikeWord: React.FC<Base & { text: string; strikeAt?: Anchor; size?: number; color?: string; strike?: string }> =
  ({ tin, tout, x = 0.5, y = 0.42, text, strikeAt, size = 110, color = "#FFE9C2", strike = "#B26BFF" }) => {
  const { t, pop, env, visible, anchor } = useEl(tin, tout);
  if (!visible) return null;
  const sp = strikeAt !== undefined ? prog(t, anchor(strikeAt), anchor(strikeAt) + 0.28) : 0;
  return (
    <div style={{ ...pos(x, y), transform: `translate(-50%,-50%) scale(${0.85 + 0.15 * pop})`, opacity: env }}>
      <div style={{ position: "relative", fontFamily: FONTS.sans, fontWeight: 900, fontSize: size, letterSpacing: size * 0.09, color,
        textShadow: "0 0 30px rgba(255,170,80,.55), 0 4px 18px rgba(0,0,0,.5)", whiteSpace: "nowrap", opacity: 1 - 0.35 * sp }}>
        {text}
        <div style={{ position: "absolute", left: -size * 0.12, right: -size * 0.04, top: "50%", height: size * 0.11, borderRadius: 8, background: strike,
          transform: `scaleX(${sp}) rotate(-4deg)`, transformOrigin: "0 50%", boxShadow: `0 0 18px ${strike}` }} />
      </div>
    </div>
  );
};

export const IconPop: React.FC<Base & { icon: string; size?: number; float?: boolean }> = ({ tin, tout, x = 0.5, y = 0.5, icon, size = 120, float = true }) => {
  const { t, pop, env, visible } = useEl(tin, tout);
  if (!visible) return null;
  const bob = float ? Math.sin(t * 2.2 + x * 9) * 8 : 0;
  return <div style={{ ...pos(x, y), transform: `translate(-50%,-50%) translateY(${bob}px) scale(${pop})`, opacity: env, fontSize: size,
    filter: "drop-shadow(0 10px 18px rgba(0,0,0,.45))" }}>{icon}</div>;
};
