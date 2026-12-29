// In-world information pieces learned from the user's favourite references (style bible §0b, patterns P16-P21):
// numbers live INSIDE the set as gauges, places are labelled ON the object, and light switches on when it is named.
// All setters are pure functions of the frame (Remotion renders frames out of order).
import * as THREE from "three";
import { canvas, ctx, lg, rg, rr, tex } from "./paint";
import type { Stage, V3 } from "./stage";

const FONT = "'Figtree', 'Segoe UI', Arial, sans-serif";
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const easeOut = (u: number) => 1 - (1 - clamp(u)) ** 3;
const backOut = (u: number) => { const x = clamp(u), s = 1.9; return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2; };

/** a canvas texture that is redrawn only when its key changes (count-ups, clocks) */
export const liveTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, key: string) => void) => {
  const c = canvas(w, h), g = ctx(c), t = tex(c); let last = "";
  return { c, t, set: (key: string) => { if (key === last) return; last = key; g.clearRect(0, 0, w, h); draw(g, key); t.needsUpdate = true; } };
};

/** P6/P16 place pill: small dark rounded label with white bold text, optional coloured dot (sits on maps/scenes) */
export const pillCanvas = (text: string, o: { dot?: string; fs?: number } = {}) => {
  const fs = o.fs ?? 64, m = ctx(canvas(8, 8)); m.font = `800 ${fs}px ${FONT}`;
  const tw = m.measureText(text).width, dot = o.dot ? fs * 0.9 : 0;
  const w = Math.ceil(tw + fs * 1.1 + dot), h = Math.ceil(fs * 1.75), c = canvas(w, h), g = ctx(c);
  g.fillStyle = "rgba(10,12,24,.86)"; g.fill(rr(4, 4, w - 8, h - 8, h / 2 - 4));
  g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 3; g.stroke(rr(4, 4, w - 8, h - 8, h / 2 - 4));
  if (o.dot) { g.fillStyle = o.dot; g.beginPath(); g.arc(fs * 0.62 + 4, h / 2, fs * 0.22, 0, 7); g.fill(); }
  g.font = `800 ${fs}px ${FONT}`; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(text, fs * 0.55 + dot, h / 2 + 2);
  return c;
};

/** P17 number chip in the set: big orange/gold numeral + small unit word (e.g. "14.000" "km") */
export const chipDraw = (g: CanvasRenderingContext2D, num: string, unit: string, w: number, h: number, col = ["#FFB347", "#FF7A1A"]) => {
  g.fillStyle = "rgba(12,12,22,.82)"; g.fill(rr(6, 6, w - 12, h - 12, 34));
  g.strokeStyle = "rgba(255,170,80,.35)"; g.lineWidth = 4; g.stroke(rr(6, 6, w - 12, h - 12, 34));
  const fs = h * 0.6; g.font = `900 ${fs}px ${FONT}`; g.textBaseline = "middle";
  g.font = `800 ${fs * 0.42}px ${FONT}`; const uw = unit ? g.measureText(unit).width + fs * 0.18 : 0;
  g.font = `900 ${fs}px ${FONT}`; const nw = g.measureText(num).width, x0 = (w - nw - uw) / 2;
  g.save(); g.shadowColor = "rgba(255,140,40,.7)"; g.shadowBlur = 24;
  g.fillStyle = lg(g, 0, h * 0.2, 0, h * 0.8, [[0, col[0]], [1, col[1]]]); g.fillText(num, x0, h / 2 + 4); g.restore();
  if (unit) { g.font = `800 ${fs * 0.42}px ${FONT}`; g.fillStyle = "#FFD7A8"; g.fillText(unit, x0 + nw + fs * 0.18, h / 2 + fs * 0.16); }
};
/** count-up chip placed in the world (or screen-locked with hud). w = width of a 760-px-wide chip; longer numbers grow
 *  the chip proportionally. Returns set(f): counts from `from` to `to` between frames f0..f0+dur. */
export const countChip = (S: Stage, o: { from: number; to: number; unit?: string; at: V3; w: number; f0: number; dur?: number; decimals?: number; sep?: string; hud?: boolean; sx?: number; sy?: number }) => {
  const fmt = (v: number) => { const d = o.decimals ?? 0; const s = v.toFixed(d).replace(".", ","); return s.replace(/\B(?=(\d{3})+(?!\d))/g, o.sep ?? "."); };
  // canvas wide enough for the longest value (the final one) + unit: the chip never clips while counting
  const Hh = 240, mg = ctx(canvas(8, 8)); mg.font = `900 ${Hh * 0.6}px ${FONT}`;
  const wNum = mg.measureText(fmt(Math.max(Math.abs(o.from), Math.abs(o.to)))).width; mg.font = `800 ${Hh * 0.25}px ${FONT}`;
  const W = Math.ceil(wNum + (o.unit ? mg.measureText(o.unit).width + Hh * 0.2 : 0) + Hh * 0.7);
  const L = liveTex(W, Hh, (g, key) => chipDraw(g, key, o.unit ?? "", W, Hh));
  const m = o.hud ? S.hud(L.t, { w: o.w * (W / 760), sx: o.sx ?? 0.5, sy: o.sy ?? 0.74 }) : S.card(L.t, { w: o.w * (W / 760), x: o.at[0], y: o.at[1], z: o.at[2], anchor: "center", bias: 3 });
  const base = m.scale.clone();
  return (f: number) => {
    const u = easeOut((f - o.f0) / (o.dur ?? 24));
    L.set(fmt(o.from + (o.to - o.from) * u));
    const s = backOut((f - o.f0 + 4) / 8); m.visible = f >= o.f0 - 4; m.scale.copy(base).multiplyScalar(Math.max(0.001, s));
  };
};

/** P17 stopwatch gauge: dial + sweeping hand + mm:ss readout. set(f, seconds) */
export const stopwatch = (S: Stage, o: { at: V3; w: number; hud?: boolean; sx?: number; sy?: number }) => {
  const N = 640, L = liveTex(N, N + 200, (g, key) => {
    const sec = parseFloat(key), cx = N / 2, cy = N / 2 + 20, R = N * 0.4;
    g.fillStyle = rg(g, cx, cy, 0, R * 1.15, [[0, "#ffffff"], [0.85, "#e9edf5"], [1, "#9aa3b5"]]); g.beginPath(); g.arc(cx, cy, R * 1.12, 0, 7); g.fill();
    g.fillStyle = "#c9ced8"; g.fillRect(cx - 34, cy - R * 1.32, 68, 60);
    g.strokeStyle = "#20263a"; g.lineCap = "round";
    for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, l = i % 5 ? 0.07 : 0.15; g.lineWidth = i % 5 ? 4 : 9;
      g.beginPath(); g.moveTo(cx + Math.sin(a) * R, cy - Math.cos(a) * R); g.lineTo(cx + Math.sin(a) * R * (1 - l), cy - Math.cos(a) * R * (1 - l)); g.stroke(); }
    const a = ((sec % 60) / 60) * Math.PI * 2;
    g.strokeStyle = "#ff4a3a"; g.lineWidth = 12; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * R * 0.88, cy - Math.cos(a) * R * 0.88); g.stroke();
    g.fillStyle = "#20263a"; g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill();
    const mm = Math.floor(sec / 60), ss = Math.floor(sec % 60), txt = `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
    g.save(); g.translate(N * 0.14, N + 10); const cw = N * 0.72, ch = 170;
    g.fillStyle = "rgba(12,12,22,.86)"; g.fill(rr(0, 0, cw, ch, 34)); g.font = `900 ${ch * 0.62}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#FFB347"; g.fillText(txt, cw / 2, ch / 2 + 4); g.restore();
  });
  const m = o.hud ? S.hud(L.t, { w: o.w, sx: o.sx ?? 0.25, sy: o.sy ?? 0.5 }) : S.card(L.t, { w: o.w, x: o.at[0], y: o.at[1], z: o.at[2], anchor: "center", bias: 3 });
  const base = m.scale.clone();
  return (f: number, seconds: number, f0 = 0) => { L.set(seconds.toFixed(2)); const s = backOut((f - f0 + 4) / 8); m.visible = f >= f0 - 4; m.scale.copy(base).multiplyScalar(Math.max(0.001, s)); };
};

/** P18 energy grid: rows x cols glowing dots that switch on in reading order. set(nOn, f) */
export const dotGrid = (S: Stage, o: { rows: number; cols: number; at: V3; gap: number; r?: number; col?: string; off?: string }) => {
  const geo = new THREE.SphereGeometry(o.r ?? o.gap * 0.32, 16, 12), dots: THREE.Mesh[] = [];
  const on = new THREE.Color(o.col ?? "#ffb347").multiplyScalar(3.2), off = new THREE.Color(o.off ?? "#2a2230");
  for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: off.clone(), toneMapped: false }));
    m.position.set(o.at[0] + (c - (o.cols - 1) / 2) * o.gap, o.at[1] - r * o.gap, o.at[2]); S.root.add(m); dots.push(m);
  }
  return (nOn: number, f = 0) => dots.forEach((m, i) => {
    const k = clamp(nOn - i); const mat = m.material as THREE.MeshBasicMaterial;
    mat.color.copy(off).lerp(on, k); m.scale.setScalar(1 + 0.25 * k * (0.5 + 0.5 * Math.sin(f * 0.25 + i)));
  });
};

/** P16 lights that switch on one by one where the narration names them (cities on a map, candles on a street).
 *  pts = world positions; set(f, onFrames[]) — each light pops on at its frame and keeps a soft flicker. */
export const glowPoints = (S: Stage, pts: V3[], o: { col?: string; size?: number; k?: number } = {}) => {
  const c = canvas(128, 128), g = ctx(c);
  g.fillStyle = rg(g, 64, 64, 0, 64, [[0, "rgba(255,255,255,1)"], [0.18, "rgba(255,255,255,.85)"], [0.45, "rgba(255,255,255,.25)"], [1, "rgba(255,255,255,0)"]]); g.fillRect(0, 0, 128, 128);
  const t = tex(c), col = new THREE.Color(o.col ?? "#ffcf7a");
  const ms = pts.map((p) => { const m = S.card(t, { w: o.size ?? 0.35, x: p[0], y: p[1], z: p[2], anchor: "center", add: true, bias: 2 }); (m.material as THREE.MeshBasicMaterial).color.copy(col).multiplyScalar(o.k ?? 2.2); return m; });
  return (f: number, onAt: number[]) => ms.forEach((m, i) => {
    const u = clamp((f - (onAt[i] ?? 1e9)) / 5), fl = 0.85 + 0.15 * Math.sin(f * 0.6 + i * 2.1);
    m.visible = u > 0; m.scale.setScalar(Math.max(0.001, backOut(u) * fl));
  });
};

/** P17 floor ruler on a building / wave: n tick marks with a number every `every` ticks; returns the canvas */
export const rulerCanvas = (n: number, every = 2, col = "#ffd24a") => {
  const w = 220, h = 1600, c = canvas(w, h), g = ctx(c), step = (h - 80) / n;
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 8; g.beginPath(); g.moveTo(40, 40); g.lineTo(40, h - 40); g.stroke();
  g.font = `800 64px ${FONT}`; g.textBaseline = "middle";
  for (let i = 0; i <= n; i++) { const y = h - 40 - i * step; g.lineWidth = i % every ? 4 : 8; g.beginPath(); g.moveTo(40, y); g.lineTo(i % every ? 80 : 110, y); g.stroke(); if (i && i % every === 0) g.fillText(String(i), 124, y); }
  return c;
};
