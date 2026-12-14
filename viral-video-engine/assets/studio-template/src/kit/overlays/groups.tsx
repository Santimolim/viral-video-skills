import React from "react";
import { CHIP, DESIGN, FONTS, GOLD } from "../config";
import { clamp, easeOut, prog, springT } from "../ease";
import type { Anchor } from "../types";
import { useEl } from "./chips";

const P = (x: number, y: number): React.CSSProperties => ({ position: "absolute", left: x * DESIGN.w, top: y * DESIGN.h });
type Base = { tin?: Anchor; tout?: Anchor; x?: number; y?: number };

/** Glowing pin + ring pulse + optional vertical light beam + name pill (pattern P1). */
export const Pin: React.FC<Base & { label?: string; color?: string; beam?: number; size?: number; labelSize?: number }> =
  ({ tin, tout, x = 0.5, y = 0.5, label, color = "#FFD27A", beam = 0, size = 18, labelSize = 34 }) => {
  const { t, a, pop, env, visible } = useEl(tin, tout);
  if (!visible) return null;
  const ring = ((t - a) % 1.6) / 1.6;
  const bp = prog(t, a + 0.08, a + 0.55, easeOut);
  return (
    <div style={{ ...P(x, y), opacity: env }}>
      {beam ? <div style={{ position: "absolute", left: -size * 0.9, width: size * 1.8, bottom: 0, height: beam * bp,
        background: `linear-gradient(0deg, ${color}EE, ${color}00)`, filter: "blur(3px)", borderRadius: 99 }} /> : null}
      <div style={{ position: "absolute", left: -size * 2, top: -size * 2, width: size * 4, height: size * 4, borderRadius: 99,
        border: `3px solid ${color}`, opacity: (1 - ring) * 0.8, transform: `scale(${0.4 + ring})` }} />
      <div style={{ position: "absolute", left: -size / 2, top: -size / 2, width: size, height: size, borderRadius: 99, background: "#fff",
        boxShadow: `0 0 ${size}px ${size * 0.6}px ${color}`, transform: `scale(${pop})` }} />
      {label ? <div style={{ position: "absolute", top: size * 1.4, left: 0, transform: `translateX(-50%) scale(${0.85 + 0.15 * pop})`,
        background: CHIP.bg, border: `2px solid ${color}88`, borderRadius: 12, padding: "6px 14px", color: "#fff", fontFamily: FONTS.sans,
        fontWeight: 700, fontSize: labelSize, whiteSpace: "nowrap" }}>{label}</div> : null}
    </div>
  );
};

/** Dashed measurement line with value pill (pattern P2). */
export const Ruler: React.FC<Base & { x0?: number; x1?: number; label: string; color?: string }> =
  ({ tin, tout, y = 0.5, x0 = 0.35, x1 = 0.96, label, color = "rgba(255,255,255,.55)" }) => {
  const { t, a, env, pop, visible } = useEl(tin, tout);
  if (!visible) return null;
  const dp = prog(t, a, a + 0.45);
  return (
    <div style={{ opacity: env }}>
      <div style={{ ...P(x0, y), width: (x1 - x0) * DESIGN.w * dp, borderTop: `3px dashed ${color}` }} />
      <div style={{ ...P(x1, y), transform: `translate(-100%, -130%) scale(${0.85 + 0.15 * pop})`, transformOrigin: "100% 100%",
        background: CHIP.bg, border: `2px solid ${CHIP.border}`, borderRadius: 16, padding: "6px 16px", color: "#E8ECF5",
        fontFamily: FONTS.sans, fontWeight: 700, fontSize: 32, whiteSpace: "nowrap" }}>{label}</div>
    </div>
  );
};

/** Four corner brackets around a target + tiny label (R05). */
export const Brackets: React.FC<Base & { w?: number; h?: number; label?: string; color?: string }> =
  ({ tin, tout, x = 0.5, y = 0.5, w = 140, h = 140, label, color = "#4ADE80" }) => {
  const { pop, env, visible } = useEl(tin, tout);
  if (!visible) return null;
  const s = 1.4 - 0.4 * pop, L = 34;
  const c = (l: number, tp: number, r: number, b: number): React.CSSProperties => ({ position: "absolute", width: L, height: L,
    borderColor: color, borderStyle: "solid", borderWidth: `${tp}px ${r}px ${b}px ${l}px` });
  return (
    <div style={{ ...P(x, y), width: w, height: h, transform: `translate(-50%,-50%) scale(${s})`, opacity: env }}>
      <div style={{ ...c(5, 5, 0, 0), left: 0, top: 0 }} /><div style={{ ...c(0, 5, 5, 0), right: 0, top: 0 }} />
      <div style={{ ...c(5, 0, 0, 5), left: 0, bottom: 0 }} /><div style={{ ...c(0, 0, 5, 5), right: 0, bottom: 0 }} />
      {label ? <div style={{ position: "absolute", top: h + 14, left: "50%", transform: "translateX(-50%)", background: `${color}33`,
        border: `2px solid ${color}`, color, padding: "3px 12px", borderRadius: 6, fontFamily: FONTS.sans, fontWeight: 800, fontSize: 22,
        letterSpacing: 3, whiteSpace: "nowrap" }}>{label}</div> : null}
    </div>
  );
};

/** n cards popping with stagger; `highlight` of them gain a gold border at `highlightAt` (pattern P3). */
export const CardGrid: React.FC<Base & { cols?: number; n?: number; highlight?: number; highlightAt?: Anchor; cardW?: number; cardH?: number;
  gap?: number; stagger?: number; fill?: string; dimRest?: boolean; icon?: string }> =
  ({ tin, tout, x = 0.5, y = 0.5, cols = 5, n = 10, highlight = 0, highlightAt, cardW = 150, cardH = 200, gap = 22, stagger = 0.07,
     fill = "linear-gradient(160deg,#3A4A8C,#141B3D)", dimRest = true, icon }) => {
  const { t, a, env, visible, anchor } = useEl(tin, tout);
  if (!visible) return null;
  const rows = Math.ceil(n / cols);
  const W = cols * cardW + (cols - 1) * gap, H = rows * cardH + (rows - 1) * gap;
  const hAt = highlightAt !== undefined ? anchor(highlightAt) : Infinity;
  return (
    <div style={{ ...P(x, y), width: W, height: H, transform: "translate(-50%,-50%)", opacity: env }}>
      {Array.from({ length: n }).map((_, i) => {
        const p = springT(t - a - i * stagger, 200, 13);
        const hp = clamp((t - hAt - i * 0.12) / 0.2);
        const isH = i < highlight;
        const dim = !isH && dimRest ? clamp((t - hAt - highlight * 0.12) / 0.3) : 0;
        return (
          <div key={i} style={{ position: "absolute", left: (i % cols) * (cardW + gap), top: Math.floor(i / cols) * (cardH + gap), width: cardW, height: cardH,
            borderRadius: 14, background: fill, opacity: clamp(p * 1.4) * (1 - 0.55 * dim), filter: dim ? `blur(${dim * 4}px)` : undefined,
            transform: `scale(${0.75 + 0.25 * p}) rotate(${(1 - p) * (i % 2 ? 8 : -8)}deg)`,
            border: `3px solid ${isH && hp > 0 ? GOLD.flat : "rgba(255,255,255,.22)"}`, boxShadow: isH && hp > 0 ? `0 0 ${18 * hp}px ${GOLD.flat}88` : "0 8px 16px rgba(0,0,0,.35)",
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: cardW * 0.42 }}>{icon ?? ""}</div>
        );
      })}
    </div>
  );
};

/** Horizontal comparison bars with labels; values relative (no invented numbers needed). */
export const Bars: React.FC<Base & { items: { label: string; value: number; color?: string; at?: Anchor }[]; w?: number; barH?: number; max?: number; title?: string }> =
  ({ tin, tout, x = 0.5, y = 0.6, items, w = 760, barH = 74, max, title }) => {
  const { t, a, env, visible, anchor } = useEl(tin, tout);
  if (!visible) return null;
  const M = max ?? Math.max(...items.map((i) => i.value));
  return (
    <div style={{ ...P(x, y), width: w, transform: "translate(-50%,-50%)", opacity: env, display: "flex", flexDirection: "column", gap: 34 }}>
      {title ? <div style={{ fontFamily: FONTS.sans, fontWeight: 700, fontSize: 30, letterSpacing: 5, color: "rgba(255,255,255,.75)", textTransform: "uppercase", textAlign: "center" }}>{title}</div> : null}
      {items.map((it, i) => {
        const s = it.at !== undefined ? anchor(it.at) : a + i * 0.35;
        const p = prog(t, s, s + 0.7, easeOut);
        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", gap: 10, opacity: clamp((t - a - i * 0.12) / 0.2) }}>
            <div style={{ fontFamily: FONTS.sans, fontWeight: 700, fontSize: Math.max(34, barH * 0.5), color: "#fff" }}>{it.label}</div>
            <div style={{ height: barH, width: "100%", background: "rgba(255,255,255,.08)", borderRadius: 18, overflow: "hidden", border: `2px solid ${CHIP.border}` }}>
              <div style={{ height: "100%", width: `${(it.value / M) * 100 * p}%`, borderRadius: 16,
                background: it.color ?? `linear-gradient(90deg, ${GOLD.bottom}, ${GOLD.top})`, boxShadow: `0 0 24px ${(it.color ?? GOLD.flat)}66` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** Stacked comment-choice pills (pattern P9, R13). */
export const ChoiceList: React.FC<Base & { title?: string; items: { text: string; icon?: string; color?: string; at?: Anchor }[] }> =
  ({ tin, tout, x = 0.5, y = 0.62, title = "Elige en comentarios", items }) => {
  const { t, a, env, visible, anchor } = useEl(tin, tout);
  if (!visible) return null;
  return (
    <div style={{ ...P(x, y), transform: "translate(-50%,-50%)", opacity: env, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      <div style={{ fontFamily: FONTS.sans, fontWeight: 700, fontSize: 28, color: "#fff", textShadow: "0 2px 8px rgba(0,0,0,.6)" }}>{title}</div>
      {items.map((it, i) => {
        const s = it.at !== undefined ? anchor(it.at) : a + i * 0.25;
        const p = springT(t - s, 230, 15);
        const c = it.color ?? "#2E77EB";
        return <div key={i} style={{ minWidth: 420, padding: "16px 34px", borderRadius: 999, background: `linear-gradient(180deg, ${c}, ${c}CC)`,
          border: "2px solid rgba(255,255,255,.35)", color: "#fff", fontFamily: FONTS.sans, fontWeight: 800, fontSize: 36, letterSpacing: 1,
          display: "flex", gap: 16, alignItems: "center", transform: `scale(${0.6 + 0.4 * p})`, opacity: clamp(p * 1.5), boxShadow: `0 6px 24px ${c}66` }}>
          {it.icon ? <span>{it.icon}</span> : null}{it.text}</div>;
      })}
    </div>
  );
};

/** Big outlined numerals/words for "comenta 1, 2 o 3" endings (R02). */
export const BigNumerals: React.FC<Base & { items: { text: string; color: string; at?: Anchor }[]; size?: number }> =
  ({ tin, tout, y = 0.55, items, size = 230 }) => {
  const { t, a, env, visible, anchor } = useEl(tin, tout);
  if (!visible) return null;
  return (
    <div style={{ ...P(0.5, y), transform: "translate(-50%,-50%)", opacity: env, display: "flex", gap: size * 0.3 }}>
      {items.map((it, i) => {
        const s = it.at !== undefined ? anchor(it.at) : a + i * 0.3;
        const p = springT(t - s, 220, 12);
        return <div key={i} style={{ fontFamily: FONTS.sans, fontWeight: 900, fontSize: size, color: "#fff", WebkitTextStroke: `10px ${it.color}`,
          paintOrder: "stroke fill", transform: `scale(${p})`, opacity: clamp(p * 2), filter: `drop-shadow(0 0 20px ${it.color}88)` }}>{it.text}</div>;
      })}
    </div>
  );
};
