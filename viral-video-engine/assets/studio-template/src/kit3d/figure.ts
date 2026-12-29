// Illustrated characters for 3D sets ("2D in 3D done right"). A Figure is a small 2D skeleton (IK arms/legs) painted with
// Canvas2D every frame and stood in the scene as a card. No outlines, no ball joints: tapered limbs, crisp cel crescents,
// drawn faces (iris, lids, brows, teeth), hands with fingers, clothes with cut, pattern and folds.
// Light is painted in: albedo x (ambient + candle pools), plus a crisp inner rim. Replaces doll.ts for people.
// Units: feet at (0,0), y goes UP as negative; an adult is ~900 units tall. L/R = viewer's left/right.
import * as THREE from "three";
import { G, canvas, ctx, ell, lg, poly, rg, rng, rr, shadowBlob, tex, ctex } from "./paint";
import { Stage, V3, clamp01 } from "./stage";

type P2 = [number, number];
export type Hand = "rest" | "hold" | "open" | "point" | "fist";
export type Pose = {
  lean: number; hipDx: number; hipDy: number; tilt: number; turn: number; nod: number;
  hL: P2; hR: P2; bL: number; bR: number; kL: Hand; kR: Hand; aL: number; aR: number;
  fL: P2; fR: P2; knee: number; sit: number;
  smile: number; open: number; brow: number; raise: number; eyes: number; gx: number; gy: number; sway: number;
};
export type Spec = {
  kid?: number;                 // 0 adult .. 1 small child (proportions)
  male?: boolean; broad?: number;
  skin: string; hair: string; iris?: string;
  style: "long" | "bun" | "braids" | "curly" | "short" | "afro" | "bald" | "pony";
  hat?: "vueltiao" | "aguadeno" | "mitre" | "guard" | "santa" | "beanie" | "scarf" | "cap" | "hardhat" | "chef" | "crown" | "laurel" | "tophat" | "hijab" | "helmet"; hatCol?: string;
  top: "blouse" | "guayabera" | "sweater" | "jersey" | "ruana" | "cardigan" | "shirt" | "robe" | "tunic" | "tee" | "hoodie" | "suit" | "labcoat" | "toga" | "parka" | "vest"; topCol: string; topCol2?: string;
  bottom: "skirt" | "pants" | "shorts" | "none"; botCol: string; botCol2?: string; skirtLen?: number;
  shoes: string; sole?: string;
  glasses?: boolean; moustache?: boolean; beard?: boolean; wrinkles?: boolean; earrings?: string; lips?: string; mochila?: boolean; apron?: string; shawl?: string; freckles?: boolean;
  /** jersey number, or a short print on a tee ("" = none); jersey trims [collar/number, stripe] */ print?: string; trims?: [string, string];
  /** ANY other garment, uniform or hairstyle: paint it yourself. Origin: hip centre, y up is negative, shoulders at y = -d.tor, half width d.sh; head(): origin = face centre, face about 148 wide x 188 high */
  wear?: { torso?: (g: G, d: Dims) => void; over?: (g: G, d: Dims) => void; head?: (g: G, d: Dims) => void };
  devil?: boolean; /** set by Figure when the card is flipped, so printed text stays readable */ mirror?: boolean;
};
export type Dims = { tor: number; sh: number; wa: number; hp: number; leg: number; W: number; turn: number; sway: number; back: boolean; f: number };
/** `paint` = any object in the hand (origin at the fist, y down): a microscope, a sword, a ball… */
export type Held = null | { kind: "paint"; draw: (g: G, f: number) => void } | { kind: "candle"; col: string; h?: number } | { kind: "bunuelo" } | { kind: "farol"; col: string } | { kind: "match" } | { kind: "bag" } | { kind: "trident" } | { kind: "phone" } | { kind: "tray" };
export type FLight = { amb: string; pts?: { x: number; y: number; r: number; col: string; k: number }[]; under?: [string, number]; rim?: [string, number, number]; rimK?: number };

// ------------------------------------------------------------------ colour helpers
const rgb = (h: string): [number, number, number] => { if (h[0] !== "#") { const m = h.match(/[\d.]+/g)!.map(Number); return [m[0], m[1], m[2]]; } const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const mixc = (a: string, b: string, k: number) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(",")})`; };
export const dk = (c: string, k = 0.35) => mixc(c, "#2a0f3a", k);
export const lt = (c: string, k = 0.3) => mixc(c, "#fff3dc", k);
const rgba = (c: string, a: number) => `rgba(${rgb(c).join(",")},${a})`;

// ------------------------------------------------------------------ shape helpers
export const inside = (g: G, p: Path2D, fn: () => void) => { g.save(); g.clip(p); fn(); g.restore(); };
/** fill + crisp shadow crescent on the left/bottom + thin light crescent on the right (cel shading without outlines) */
export const form = (g: G, p: Path2D, col: string | CanvasGradient, o: { dx?: number; dy?: number; s?: number; l?: number } = {}) => {
  const dx = o.dx ?? 11, dy = o.dy ?? -5;
  g.fillStyle = col; g.fill(p);
  inside(g, p, () => {
    const q = new Path2D(); q.rect(-4000, -4000, 8000, 8000); q.addPath(p, { a: 1, b: 0, c: 0, d: 1, e: dx, f: dy }); g.fillStyle = `rgba(44,8,58,${o.s ?? 0.3})`; g.fill(q, "evenodd");
    const w = new Path2D(); w.rect(-4000, -4000, 8000, 8000); w.addPath(p, { a: 1, b: 0, c: 0, d: 1, e: -dx * 0.45, f: -dy * 0.5 }); g.fillStyle = `rgba(255,238,205,${o.l ?? 0.2})`; g.fill(w, "evenodd");
  });
};
const line = (g: G, pts: P2[], col: string, w: number) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 3) g.quadraticCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1]); else if (pts.length === 4) g.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]); else pts.slice(1).forEach((p) => g.lineTo(...p)); g.stroke(); };
/** closed smooth path through points (Catmull-Rom) */
export const blob = (pts: P2[], close = true) => { const p = new Path2D(), n = pts.length, at = (i: number) => pts[close ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]; p.moveTo(...pts[0]); for (let i = 0; i < (close ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); p.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); } if (close) p.closePath(); return p; };
/** tapered limb a-b-c with a soft bend */
export const limb = (a: P2, b: P2, c: P2, w: [number, number, number], soft = 0.42) => {
  const L = (p: P2, q: P2, t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], b1 = L(b, a, soft), b2 = L(b, c, soft), S: P2[] = [];
  for (let i = 0; i <= 5; i++) S.push(L(a, b1, i / 5)); for (let i = 1; i <= 8; i++) { const t = i / 8; S.push(L(L(b1, b, t), L(b, b2, t), t)); } for (let i = 1; i <= 5; i++) S.push(L(b2, c, i / 5));
  const n = S.length, l: P2[] = [], r: P2[] = [];
  S.forEach((p, i) => { const q0 = S[Math.max(0, i - 1)], q1 = S[Math.min(n - 1, i + 1)], dx = q1[0] - q0[0], dy = q1[1] - q0[1], d = Math.hypot(dx, dy) || 1, u = i / (n - 1), W = (u < 0.5 ? w[0] + (w[1] - w[0]) * u * 2 : w[1] + (w[2] - w[1]) * (u - 0.5) * 2) / 2; l.push([p[0] - (dy / d) * W, p[1] + (dx / d) * W]); r.push([p[0] + (dy / d) * W, p[1] - (dx / d) * W]); });
  const p = new Path2D(); p.moveTo(...l[0]); l.forEach((q) => p.lineTo(...q)); const e = Math.atan2(l[n - 1][1] - c[1], l[n - 1][0] - c[0]); p.arc(c[0], c[1], w[2] / 2, e, e - Math.PI, true); r.reverse().forEach((q) => p.lineTo(...q)); const s = Math.atan2(r[n - 1][1] - a[1], r[n - 1][0] - a[0]); p.arc(a[0], a[1], w[0] / 2, s, s - Math.PI, true); p.closePath(); return p;
};
const ik = (a: P2, t: P2, l1: number, l2: number, bend: number): { e: P2; t: P2 } => {
  let dx = t[0] - a[0], dy = t[1] - a[1], d = Math.hypot(dx, dy) || 1; const m = (l1 + l2) * 0.995; if (d > m) { dx *= m / d; dy *= m / d; d = m; } const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)) * Math.sign(bend || 1);
  return { e: [a[0] + (dx / d) * x - (dy / d) * h, a[1] + (dy / d) * x + (dx / d) * h], t: [a[0] + dx, a[1] + dy] };
};
const rot = (p: P2, a: number): P2 => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];

// ------------------------------------------------------------------ poses (all pure functions of the frame)
const base: Pose = { lean: 0, hipDx: 0, hipDy: 0, tilt: 0, turn: 0, nod: 0, hL: [-0.16, 0.95], hR: [0.16, 0.95], bL: 1, bR: -1, kL: "rest", kR: "rest", aL: 0, aR: 0, fL: [-38, 0], fR: [38, 0], knee: 1, sit: 0, smile: 0.5, open: 0, brow: 0, raise: 0, eyes: 1, gx: 0, gy: 0, sway: 0 };
export const mk = (o: Partial<Pose>): Pose => ({ ...base, ...o });
export const mixPose = (a: Pose, b: Pose, k: number): Pose => { const o: Record<string, unknown> = {}; (Object.keys(a) as (keyof Pose)[]).forEach((n) => { const x = a[n], y = b[n]; o[n] = typeof x === "number" ? x + ((y as number) - x) * k : Array.isArray(x) ? [x[0] + ((y as P2)[0] - x[0]) * k, x[1] + ((y as P2)[1] - x[1]) * k] : k < 0.5 ? x : y; }); return o as unknown as Pose; };
const s = Math.sin;
export const act = {
  stand: (f: number, i = 0, o: Partial<Pose> = {}) => { const b = s((f + i * 17) / 17); return mk({ lean: 0.014 * s((f + i * 23) / 41), hipDx: 5 * s((f + i * 23) / 41), tilt: 0.03 * s((f + i * 13) / 29), hL: [-0.17, 0.94 + 0.006 * b], hR: [0.17, 0.94 + 0.006 * b], sway: 0.3 * s((f + i * 9) / 24), ...o }); },
  /** candle held out to the viewer's right: clean silhouette, flame lights the cheek */
  candle: (f: number, i = 0, o: Partial<Pose> = {}) => act.stand(f, i, { hR: [0.26, 0.3 + 0.008 * s((f + i * 7) / 15)], kR: "hold", nod: 0.15, gx: 0.45, gy: 0.2, smile: 0.7, ...o }),
  /** both hands: one holds, the other shields the flame (adults, close shots) */
  shield: (f: number, i = 0, o: Partial<Pose> = {}) => act.stand(f, i, { hR: [-0.02, 0.44 + 0.008 * s((f + i * 7) / 15)], kR: "hold", hL: [0.2, 0.52], kL: "open", aL: -2.0, nod: 0.25, gy: 0.35, smile: 0.7, ...o }),
  lift: (f: number, i = 0, o: Partial<Pose> = {}) => act.stand(f, i, { hR: [0.3, -0.32 + 0.02 * s((f + i * 7) / 13)], bR: -1, kR: "hold", smile: 0.9, open: 0.4, raise: 0.5, gx: 0.4, gy: -0.4, tilt: 0.06, ...o }),
  point: (f: number, i = 0, o: Partial<Pose> = {}) => { const j = s(f / 3.2) * 0.03; return act.stand(f, i, { lean: 0.09, hR: [0.78, 0.14 + j], kR: "point", aR: 0, hL: [-0.32, 0.5], bL: 1, kL: "fist", brow: 0.75, open: 0.35 + 0.45 * Math.abs(s(f / 2.6)), smile: -0.2, turn: 0.55, gx: 0.7, tilt: 0.05, ...o }); },
  shrug: (f: number, i = 0, o: Partial<Pose> = {}) => { const j = s(f / 4.4) * 0.03; return act.stand(f, i, { lean: -0.04, hR: [0.55, 0.3 + j], hL: [-0.5, 0.34 - j], bR: -1, bL: 1, kR: "open", kL: "open", aL: -0.9, aR: 0.9, brow: -0.7, raise: 0.8, open: 0.25 + 0.35 * Math.abs(s(f / 2.9)), smile: -0.35, turn: 0.5, gx: 0.6, tilt: -0.08, ...o }); },
  cheer: (f: number, i = 0, k = 1, o: Partial<Pose> = {}) => { const b = Math.abs(s((f + i * 5) / 4.6)); return act.stand(f, i, { hipDy: -26 * b * k, fL: [-40, -24 * b * k], fR: [40, -24 * b * k], hL: [-0.34 - 0.05 * s(f / 3 + i), -0.72], hR: [0.34 + 0.05 * s(f / 3.4 + i), -0.72], bL: 1, bR: -1, kL: "open", kR: "open", open: 0.75, smile: 1, raise: 0.6, sway: s(f / 5 + i), ...o }); },
  dance: (f: number, i = 0, per = 15, o: Partial<Pose> = {}) => { const a = ((f + i * 4) / per) * Math.PI, q = s(a), b = Math.abs(s(a)); return mk({ lean: 0.1 * q, hipDx: 26 * q, hipDy: 14 * b, tilt: -0.12 * q, turn: 0.35 * q, hL: [-0.45 - 0.12 * q, 0.1 - 0.35 * q], hR: [0.45 - 0.12 * q, 0.1 + 0.35 * q], bL: 1, bR: -1, kL: "open", kR: "open", aL: -0.6, aR: 0.6, fL: [-46, -26 * Math.max(0, q)], fR: [46, -26 * Math.max(0, -q)], smile: 1, open: 0.55, raise: 0.3, sway: 1.3 * s(a + 0.7) }); },
  run: (f: number, i = 0, per = 7, o: Partial<Pose> = {}) => { const a = ((f + i * 3) / per) * Math.PI, q = s(a), c = Math.cos(a); return mk({ lean: 0.2, hipDy: -18 * Math.abs(c), tilt: -0.1, turn: 0.35, hL: [0.35 * q - 0.1, 0.5 - 0.1 * q], hR: [-0.3 * q + 0.2, 0.5 + 0.1 * q], kL: "fist", kR: "fist", fL: [110 * c, -90 * Math.max(0, s(a + 0.4))], fR: [-110 * c, -90 * Math.max(0, -s(a + 0.4))], knee: -1, brow: -0.8, raise: 0.8, open: 0.75, smile: -0.1, sway: -1.2 + 0.4 * q, ...o }); },
  walk: (f: number, i = 0, per = 15, o: Partial<Pose> = {}) => { const a = ((f + i * 6) / per) * Math.PI, q = s(a), c = Math.cos(a); return mk({ lean: 0.03, hipDy: 8 * Math.abs(q), hL: [-0.14 + 0.1 * q, 0.92], hR: [0.14 + 0.1 * q, 0.92], fL: [-30 + 34 * c, -34 * Math.max(0, q)], fR: [30 - 34 * c, -34 * Math.max(0, -q)], sway: 0.5 * q, tilt: 0.02 * q, ...o }); },
  sit: (f: number, i = 0, o: Partial<Pose> = {}) => act.stand(f, i, { sit: 1, hipDy: 210, hipDx: -30, fL: [70, 0], fR: [128, 0], knee: -1, hL: [0.36, 0.66], hR: [0.5, 0.6], bL: 1, bR: 1, ...o }),
  pray: (f: number, i = 0, o: Partial<Pose> = {}) => act.stand(f, i, { hL: [0.3, 0.36], hR: [-0.28, 0.36], kL: "open", kR: "open", aL: -2.9, aR: 2.9, eyes: 0, nod: 0.3, smile: 0.3, ...o }),
};

// ------------------------------------------------------------------ the painter
export const FW = 820, FH = 1240, OX = 410, OY = 1170;
type Skel = ReturnType<typeof skeleton>;
const skeleton = (S: Spec, p: Pose) => {
  const k = S.kid ?? 0, leg = 430 * (1 - 0.42 * k), tor = 285 * (1 - 0.34 * k), sh = (S.male ? 98 : 82) * (S.broad ?? 1) * (1 - 0.3 * k), arm = 268 * (1 - 0.38 * k), W = 1 - 0.22 * k, head = 1 - 0.06 * k;
  const hip: P2 = [p.hipDx, -leg + p.hipDy], T = (q: P2): P2 => { const r = rot(q, p.lean); return [hip[0] + r[0], hip[1] + r[1]]; };
  const sL = T([-sh + 15, -tor + 33]), sR = T([sh - 15, -tor + 33]), neck = T([0, -tor - 8]);
  const L = ik(sL, [sL[0] + p.hL[0] * arm, sL[1] + p.hL[1] * arm], arm * 0.52, arm * 0.48, -p.bL), R = ik(sR, [sR[0] + p.hR[0] * arm, sR[1] + p.hR[1] * arm], arm * 0.52, arm * 0.48, -p.bR);
  const hw = 36 * W, legI = (x: number, ft: P2) => { const h: P2 = [hip[0] + x, hip[1]]; const q = ik(h, ft, (leg - 34) * 0.51, (leg - 34) * 0.5, p.sit || p.knee < 0 ? -1 : -Math.sign(x)); return { h, k: q.e, a: q.t }; };
  return { k, leg, tor, sh, arm, W, head, hip, T, sL, sR, neck, L, R, lL: legI(-hw, [p.fL[0], p.fL[1] - 34]), lR: legI(hw, [p.fR[0], p.fR[1] - 34]) };
};
const FACE = (kid: number): Path2D => { const j = 50 + 8 * kid, c = 92 - 10 * kid; return blob([[0, -96], [50, -82], [74, -34], [74, 14], [j + 8, 56], [24, c - 5], [0, c], [-24, c - 5], [-j - 8, 56], [-74, 14], [-74, -34], [-50, -82]]); };

const drawEye = (g: G, x: number, y: number, sc: number, squash: number, p: Pose, S: Spec, open: number, side: number) => {
  const rx = 14.5 * sc * squash, ry = 15.5 * sc * (0.86 + 0.2 * p.raise) * Math.max(0.05, open), dark = S.devil ? "#2a0208" : mixc(S.hair === "#d9d6de" ? "#3a2420" : S.hair, "#1a0a10", 0.5);
  if (open < 0.18) { line(g, [[x - rx, y + 1], [x, y + 10 * sc], [x + rx, y + 1]], dark, 5 * sc); if (!S.male) line(g, [[x + side * rx, y + 1], [x + side * (rx + 7), y - 3]], dark, 3.4 * sc); return; }
  const e = new Path2D(); e.moveTo(x - rx, y + 2); e.bezierCurveTo(x - rx * 0.7, y - ry * 1.25, x + rx * 0.7, y - ry * 1.25, x + rx, y + 2); e.bezierCurveTo(x + rx * 0.6, y + ry * 0.95, x - rx * 0.6, y + ry * 0.95, x - rx, y + 2);
  g.fillStyle = S.devil ? "#ffe98a" : "#fffaf0"; g.fill(e);
  inside(g, e, () => { const ix = x + p.gx * 5.5 * sc, iy = y + 1 + p.gy * 4.5 * sc, R = 10.4 * sc; g.fillStyle = S.iris ?? "#4a2412"; g.beginPath(); g.ellipse(ix, iy, R * Math.min(1, squash + 0.08), R, 0, 0, 7); g.fill(); g.fillStyle = "rgba(255,190,110,.45)"; g.beginPath(); g.ellipse(ix, iy + R * 0.45, R * 0.62, R * 0.42, 0, 0, 7); g.fill(); g.fillStyle = "#12060a"; g.beginPath(); g.ellipse(ix, iy, R * 0.5, S.devil ? R * 0.95 : R * 0.54, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(ix + 3.4 * sc, iy - 4.2 * sc, 3.3 * sc, 0, 7); g.fill(); g.beginPath(); g.arc(ix - 3.6 * sc, iy + 3.8 * sc, 1.5 * sc, 0, 7); g.fill(); g.fillStyle = "rgba(40,10,40,.22)"; g.fillRect(x - rx - 4, y - ry * 1.3, rx * 2 + 8, ry * 0.55); });
  g.strokeStyle = dark; g.lineCap = "round"; g.lineWidth = (S.male ? 4.6 : 5.6) * sc; g.beginPath(); g.moveTo(x - rx - (side < 0 && !S.male ? 4 : 0), y + (side < 0 ? 0 : 2)); g.bezierCurveTo(x - rx * 0.7, y - ry * 1.25, x + rx * 0.7, y - ry * 1.25, x + rx + (side > 0 && !S.male ? 4 : 0), y + (side > 0 ? 0 : 2)); g.stroke();
  if (!S.male) { line(g, [[x + side * rx, y], [x + side * (rx + 9), y - 7]], dark, 3.6 * sc); line(g, [[x + side * rx * 0.8, y - ry * 0.6], [x + side * (rx + 5), y - ry * 0.95]], dark, 3 * sc); }
  line(g, [[x - rx * 0.7, y + ry * 0.86], [x, y + ry * 1.05], [x + rx * 0.7, y + ry * 0.86]], rgba(dk(S.skin, 0.5), 0.45), 2.2 * sc);
};

const hairBack = (g: G, S: Spec, p: Pose, f: number) => {
  const H = S.hair, sw = p.sway * 8;
  if (S.style === "long") { const P = blob([[0, -112], [74, -92], [98, -20], [100, 60], [116 + sw, 150], [92 + sw, 196], [40 + sw, 176], [0, 150], [-40 + sw, 178], [-92 + sw, 198], [-116 + sw, 150], [-100, 60], [-98, -20], [-74, -92]]); form(g, P, dk(H, 0.28)); inside(g, P, () => [-86, -66, 66, 84].forEach((x, i) => line(g, [[x, -20], [x * 1.05, 80], [x * 1.14 + sw, 190]], i % 2 ? rgba(lt(H, 0.25), 0.5) : rgba("#000000", 0.22), 5))); }
  if (S.style === "pony") { const P = blob([[56, -70], [118, -50], [132 + sw, 40], [112 + sw * 2, 140], [92 + sw * 2, 160], [88 + sw, 80], [78, -10]]); form(g, P, dk(H, 0.15)); }
  if (S.style === "bun") { const y = -118; form(g, ell(-8, y, 40, 36), H); line(g, [[-38, y - 4], [-10, y - 34], [22, y - 10]], rgba(lt(H, 0.5), 0.6), 4); line(g, [[-30, y + 12], [-4, y - 8], [24, y + 10]], rgba(dk(H, 0.6), 0.45), 4); }
  if (S.style === "afro") { const n = 15, pts: P2[] = Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2, R = (i % 2 ? 126 : 116) + 2 * s(f / 9 + i); return [Math.cos(a) * R * 1.02, -18 + Math.sin(a) * R * 1.0]; }); const P = blob(pts); form(g, P, dk(H, 0.1), { dx: 16 }); inside(g, P, () => { const r = rng(7); for (let i = 0; i < 46; i++) { const a = r() * 6.3, R = 50 + r() * 70, x = Math.cos(a) * R, y = -18 + Math.sin(a) * R; g.strokeStyle = i % 3 ? rgba("#000000", 0.25) : rgba(lt(H, 0.35), 0.4); g.lineWidth = 3.4; g.beginPath(); g.arc(x, y, 7 + r() * 6, r() * 6, r() * 6 + 3.6); g.stroke(); } }); }
  if (S.style === "braids") [-1, 1].forEach((q) => { for (let i = 0; i < 6; i++) { const x = q * (72 + i * 3) + sw * i * 0.25, y = 56 + i * 21; form(g, ell(x, y, 19 - i * 1.4, 15), i % 2 ? H : lt(H, 0.08), { dx: 6 }); line(g, [[x - 11, y - 5], [x, y + 5], [x + 11, y - 5]], rgba("#000000", 0.28), 2.6); } const x = q * 90 + sw * 1.5, y = 184; const c = q < 0 ? "#ffd23f" : "#e8333a"; form(g, poly([[x, y], [x - 24, y - 12], [x - 24, y + 14]]), c, { dx: 4 }); form(g, poly([[x, y], [x + 24, y - 12], [x + 24, y + 14]]), c, { dx: 4 }); g.fillStyle = dk(c, 0.2); g.fill(ell(x, y, 6, 6)); });
};
const hairFront = (g: G, S: Spec, p: Pose, F: Path2D) => {
  const H = S.hair, t = p.turn * 12, hi = rgba(lt(H, 0.45), 0.55), lo = rgba("#000000", 0.2);
  const strands = (P: Path2D, L: P2[][]) => inside(g, P, () => L.forEach((q, i) => line(g, q, i % 3 === 0 ? hi : lo, i % 3 === 0 ? 5 : 4)));
  if (S.style === "bald") return;
  if (S.style === "long" || S.style === "pony") { const P = blob([[t + 18, -66], [44, -52], [70, -4], [78, 46], [92, 30], [92, -30], [74, -88], [20, -116], [-34, -112], [-78, -84], [-94, -28], [-92, 36], [-78, 52], [-72, 0], [-46, -46], [-6 + t, -70]]); form(g, P, H, { s: 0.24 }); strands(P, [[[t + 12, -84], [52, -90], [84, -10]], [[t + 10, -72], [44, -70], [76, 0]], [[t, -76], [-54, -80], [-84, -6]], [[t + 4, -98], [-60, -104], [-88, -30]], [[t + 6, -90], [48, -108], [90, -40]]]); }
  if (S.style === "bun") { const P = blob([[t, -60], [40, -56], [70, -18], [82, 18], [88, -20], [74, -82], [26, -110], [-26, -110], [-74, -82], [-88, -20], [-82, 18], [-70, -18], [-40, -56]]); form(g, P, H, { s: 0.22 }); strands(P, [[[-70, -40], [-30, -94], [-6, -112]], [[-52, -44], [-20, -84], [-2, -112]], [[52, -44], [22, -84], [2, -112]], [[70, -40], [34, -94], [6, -112]], [[10, -58], [8, -84], [2, -112]], [[82, -10], [66, -74], [16, -108]]]); }
  if (S.style === "braids") { const P = blob([[t + 2, -74], [38, -54], [68, -10], [80, 34], [90, -10], [78, -80], [30, -112], [-30, -112], [-78, -80], [-90, -10], [-80, 34], [-68, -10], [-36, -54]]); form(g, P, H, { s: 0.24 }); strands(P, [[[t, -110], [46, -88], [80, -4]], [[t, -96], [36, -78], [72, -12]], [[t, -96], [-40, -78], [-74, -12]], [[t, -110], [-52, -86], [-82, -4]]]); inside(g, P, () => line(g, [[t, -116], [t + 1, -74]], rgba(dk(S.skin, 0.35), 0.8), 4)); }
  if (S.style === "short") { const P = blob([[-72, 8], [-68, -34], [-44, -58], [4 + t, -50], [44, -68], [66, -40], [72, 8], [84, -30], [78, -86], [36, -122], [-20, -124], [-70, -98], [-88, -40]]); form(g, P, H, { s: 0.22 }); strands(P, [[[-60, -60], [-20, -110], [60, -96]], [[-40, -60], [0, -92], [70, -70]], [[-70, -70], [-30, -118], [40, -114]], [[0, -54], [30, -84], [74, -52]]]); }
  if (S.style === "curly") { const r = rng(3), P = new Path2D(); const C: [number, number, number][] = []; for (let i = 0; i < 9; i++) { const a = Math.PI * (1.04 + (0.92 * i) / 8); C.push([Math.cos(a) * 78, -26 + Math.sin(a) * 74, 26 + r() * 6]); } for (let i = 0; i < 6; i++) C.push([-46 + i * 19 + t, -70 + 9 * Math.abs(i - 2.5), 21 + r() * 5]); C.forEach(([x, y, q]) => P.addPath(ell(x, y, q, q))); g.fillStyle = H; g.fill(P); C.forEach(([x, y, q], i) => { g.strokeStyle = i % 2 ? hi : rgba("#000000", 0.28); g.lineWidth = 4; g.beginPath(); g.arc(x, y, q * 0.62, 3.4 + i, 5.6 + i); g.stroke(); g.beginPath(); g.arc(x + 2, y + 2, q * 0.28, 1 + i, 4 + i); g.stroke(); }); }
  if (S.style === "afro") { const P = blob([[-74, 10], [-66, -36], [-36, -58], [t, -54], [36, -58], [66, -36], [74, 10], [90, -30], [70, -90], [0, -112], [-70, -90], [-90, -30]]); g.fillStyle = dk(H, 0.05); g.fill(P); }
  void F;
};
const weave = (g: G, y0: number, y1: number, x0: number, x1: number, c: string) => { const h = (y1 - y0) / 3; g.fillStyle = c; for (let r = 0; r < 3; r++) for (let x = x0; x < x1; x += 15) { const y = y0 + r * h; if (r === 1) { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + 7.5, y); g.lineTo(x + 15, y + h); g.fill(); } else g.fillRect(x + (r ? 4 : 0), y + h * 0.25, 8, h * 0.5); } };
const hats = (g: G, S: Spec, p: Pose) => {
  const t = p.turn * 8;
  if (S.hat === "vueltiao" || S.hat === "aguadeno") {
    const v = S.hat === "vueltiao", c = v ? "#f3e6c4" : "#fbf4e2"; g.save(); g.fillStyle = "rgba(40,8,40,.32)"; g.fill(ell(0, -44, 74, 20)); g.restore();
    const crown = blob([[-66, -58], [-60, -112], [-44, -140], [-10 + t, -130], [28 + t, -142], [58, -114], [66, -58], [0, -46]]); form(g, crown, c, { dx: 14 }); inside(g, crown, () => { if (v) { g.fillStyle = "#1e1210"; g.fillRect(-90, -84, 180, 5); g.fillRect(-90, -112, 180, 4); weave(g, -108, -87, -84, 84, "#1e1210"); g.fillRect(-90, -72, 180, 10); } else { g.fillStyle = "#1e1210"; g.fillRect(-90, -78, 180, 20); } });
    const brim = blob([[-142, -74], [-96, -62], [0, -50], [96, -62], [142, -74], [124, -48], [66, -32], [0, -28], [-66, -32], [-124, -48]]); form(g, brim, c, { dx: 6, dy: -8 }); if (v) inside(g, brim, () => { for (let x = -132; x < 136; x += 17) { g.fillStyle = "#1e1210"; const y = -31 - (x / 132) ** 2 * 26; g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 8, y); g.lineTo(x + 16, y - 11); g.lineTo(x + 8, y - 18); g.fill(); } });
  }
  if (S.hat === "mitre") { const c = "#fffaf0", P = blob([[-72, -50], [-80, -110], [-54, -176], [0, -238], [54, -176], [80, -110], [72, -50], [0, -40]]); form(g, P, c, { dx: 14 }); inside(g, P, () => { g.fillStyle = "#e0a52c"; g.fillRect(-90, -76, 180, 24); g.fillRect(-9, -240, 18, 170); g.fillStyle = "#c8283a"; [-52, -26, 0, 26, 52].forEach((x) => g.fill(ell(x, -64, 6, 6))); g.fillStyle = "#e0a52c"; g.fillRect(-34, -150, 68, 16); }); }
  if (S.hat === "guard") { const P = blob([[-86, -44], [-60, -96], [0, -118], [60, -96], [86, -44], [0, -58]]); form(g, P, "#b8c0d0", { dx: 14 }); const pl = blob([[-6, -112], [24, -168], [70, -178], [96, -140], [60, -140], [18, -108]]); form(g, pl, "#d8283a"); }
  if (S.hat === "beanie") { const c = S.hatCol ?? "#c8283a", P = blob([[-80, -34], [-76, -92], [-36, -132], [14, -134], [62, -110], [80, -34], [0, -52]]); form(g, P, c); inside(g, P, () => { g.fillStyle = "#fff4dc"; for (let x = -80; x < 80; x += 20) { g.beginPath(); g.moveTo(x, -84); g.lineTo(x + 10, -98); g.lineTo(x + 20, -84); g.lineTo(x + 10, -70); g.fill(); } }); form(g, blob([[-86, -26], [-82, -54], [0, -68], [82, -54], [86, -26], [0, -38]]), lt(c, 0.2)); form(g, ell(-6, -146, 22, 20), "#fff4dc"); }
  if (S.hat === "scarf") { const c = S.hatCol ?? "#ff7a2a", P = blob([[-80, -20], [-84, -84], [-40, -122], [30, -124], [82, -88], [80, -20], [40, -56], [0, -64], [-40, -56]]); form(g, P, c); inside(g, P, () => [[-50, -80, 8], [-16, -98, 9], [22, -90, 8], [54, -66, 8]].forEach(([x, y, q]) => { g.fillStyle = "#fff2cc"; g.fill(ell(x, y, q, q)); })); form(g, blob([[30, -118], [56, -160], [84, -148], [66, -112]]), lt(c, 0.1)); form(g, blob([[34, -116], [92, -124], [98, -96], [58, -100]]), c); }
  if (S.hat === "cap") { const c = S.hatCol ?? "#2448a8", P = blob([[-79, -42], [-74, -92], [-34, -126], [22, -127], [70, -94], [79, -42], [0, -58]]); form(g, P, c, { dx: 14 }); line(g, [[-4, -126], [4, -92], [6, -58]], dk(c, 0.3), 4); form(g, ell(-4, -128, 8, 6), lt(c, 0.2), { dx: 3 }); const q = p.turn < 0 ? -1 : 1; form(g, blob([[-62, -56], [0, -66], [66, -54], [66 + q * 40, -40], [40, -30], [-46, -34]]), dk(c, 0.18), { dx: 5 }); }
  if (S.hat === "hardhat") { const c = S.hatCol ?? "#ffc21a", P = blob([[-82, -46], [-74, -106], [-30, -138], [30, -138], [74, -106], [82, -46], [0, -58]]); form(g, P, c, { dx: 14 }); form(g, rr(-14, -144, 28, 88, 12), lt(c, 0.25), { dx: 6 }); [-46, 46].forEach((x) => line(g, [[x, -124], [x * 1.18, -90], [x * 1.2, -58]], dk(c, 0.25), 5)); form(g, blob([[-96, -44], [-60, -58], [0, -64], [60, -58], [96, -44], [60, -34], [0, -30], [-60, -34]]), c, { dx: 5 }); }
  if (S.hat === "chef") { const c = "#fffdf6", P = blob([[-66, -64], [-98, -112], [-76, -166], [-28, -176], [0, -196], [34, -178], [82, -166], [98, -112], [66, -64], [0, -58]]); form(g, P, c, { dx: 16 }); [-34, 0, 34].forEach((x) => line(g, [[x, -78], [x * 1.3, -110], [x * 1.4, -140]], "rgba(90,80,130,.28)", 5)); form(g, blob([[-74, -38], [-70, -78], [0, -88], [70, -78], [74, -38], [0, -50]]), c, { dx: 8 }); }
  if (S.hat === "crown") { const c = S.hatCol ?? "#ffc62a", P = poly([[-70, -56], [-84, -138], [-42, -98], [0, -156], [42, -98], [84, -138], [70, -56]]); form(g, P, c, { dx: 10 }); g.fillStyle = "#d8283a"; [[-84, -138], [0, -156], [84, -138]].forEach(([x, y]) => g.fill(ell(x, y, 9, 9))); [-40, 0, 40].forEach((x, i) => { g.fillStyle = i === 1 ? "#d8283a" : "#2f74e0"; g.fill(ell(x, -74, 8, 9)); }); }
  if (S.hat === "laurel") { const c = S.hatCol ?? "#7fa83a"; [-1, 1].forEach((q) => { for (let i = 0; i < 7; i++) { const a = -0.15 + i * 0.23, x = q * Math.cos(a) * 82, y = -46 - Math.sin(a) * 72; g.save(); g.translate(x, y); g.rotate(q * (a + 0.5) + (i % 2 ? 0.5 : -0.3) * q); form(g, ell(0, -10, 8, 19), i % 2 ? c : lt(c, 0.2), { dx: 4 }); g.restore(); } }); }
  if (S.hat === "tophat") { const c = S.hatCol ?? "#231a33"; form(g, blob([[-62, -62], [-68, -190], [0, -200], [68, -190], [62, -62], [0, -54]]), c, { dx: 14 }); g.save(); const B = rr(-64, -92, 128, 26, 4); g.fillStyle = "#a8283a"; g.fill(B); g.restore(); form(g, blob([[-112, -66], [-60, -62], [0, -54], [60, -62], [112, -66], [84, -42], [0, -34], [-84, -42]]), c, { dx: 6 }); }
  if (S.hat === "hijab") { const c = S.hatCol ?? "#2f8f8a", P = new Path2D(); P.addPath(blob([[0, -126], [70, -104], [98, -30], [92, 60], [104, 128], [40, 156], [0, 162], [-40, 156], [-104, 128], [-92, 60], [-98, -30], [-70, -104]])); const hole = blob([[0, -72], [46, -60], [64, -14], [58, 44], [30, 80], [0, 90], [-30, 80], [-58, 44], [-64, -14], [-46, -60]]), all = new Path2D(); all.addPath(P); all.addPath(hole); g.save(); const out2 = new Path2D(); out2.rect(-400, -400, 800, 800); out2.addPath(hole); g.clip(out2, "evenodd"); form(g, P, c, { dx: 14 }); [[-60, 100, 0, 130, 70, 92], [-74, 60, -10, 112, 60, 64]].forEach(([a, b, x, y, m, n]) => line(g, [[a, b], [x, y], [m, n]], dk(c, 0.28), 5)); line(g, [[-52, -78], [0, -100], [56, -76]], lt(c, 0.3), 5); g.restore(); g.strokeStyle = dk(c, 0.35); g.lineWidth = 4; g.stroke(hole); }
  if (S.hat === "helmet") { const c = S.hatCol ?? "#f2f4fa"; g.save(); g.fillStyle = "rgba(150,200,255,.16)"; g.strokeStyle = c; g.lineWidth = 20; const H = ell(0, -16, 122, 128); g.fill(H); g.stroke(H); g.strokeStyle = dk(c, 0.3); g.lineWidth = 4; g.stroke(ell(0, -16, 111, 117)); line(g, [[-74, -78], [-46, -112], [-6, -118]], "rgba(255,255,255,.8)", 9); form(g, rr(-138, -36, 26, 52, 10), c); form(g, rr(112, -36, 26, 52, 10), c); g.restore(); }
};

const drawHead = (g: G, S: Spec, p: Pose, k: Skel, f: number, blink: number, back: boolean) => {
  const kid = k.k, F = FACE(kid), t = p.turn, SK = S.skin, sd = dk(SK, 0.32);
  if (S.style !== "bald" && S.hat !== "hijab") hairBack(g, S, p, f);
  if (S.devil) [-1, 1].forEach((q) => { const h = blob([[q * 34, -78], [q * 74, -118], [q * 82, -176], [q * 66, -196], [q * 58, -140], [q * 58, -72]]); form(g, h, "#f2e2b8"); inside(g, h, () => [-100, -120, -140].forEach((y) => line(g, [[q * 40, y + 8], [q * 90, y - 8]], "rgba(90,30,20,.4)", 4))); });
  if (back) { form(g, F, SK); const P = blob([[-80, -20], [-78, -84], [-30, -118], [30, -118], [78, -84], [80, -20], [66, 44], [0, 62], [-66, 44]]); if (S.style !== "bald") { form(g, P, S.hair); inside(g, P, () => [-50, -24, 6, 36].forEach((x, i) => line(g, [[x * 0.4, -112], [x * 1.3, -40], [x * 1.1, 60]], i % 2 ? rgba(lt(S.hair, 0.4), 0.45) : "rgba(0,0,0,.2)", 5))); } hats(g, S, p); if (S.wear?.head) S.wear.head(g, { tor: k.tor, sh: k.sh, wa: 0, hp: 0, leg: k.leg, W: k.W, turn: p.turn, sway: p.sway, back, f }); return; }
  [-1, 1].forEach((q) => { if (q * t > 0.45) return; const x = q * 74 - t * 6; form(g, S.devil ? blob([[x, -4], [x + q * 46, -34], [x + q * 14, 26]]) : ell(x, 10, 13, 20), SK, { dx: 5 }); if (!S.devil) line(g, [[x + q * 4, 0], [x - q * 4, 10], [x + q * 2, 20]], rgba(sd, 0.8), 3); if (S.earrings) form(g, ell(x + q * 2, 38, 8, 10), S.earrings, { dx: 4 }); });
  form(g, F, SK, { dx: 13, dy: -4, s: 0.17, l: 0.24 });
  inside(g, F, () => {
    [-1, 1].forEach((q) => { const x = q * 42 + t * 12; g.fillStyle = rg(g, x, 38, 0, 27, [[0, `rgba(236,72,62,${S.devil ? 0 : 0.34 + 0.1 * kid})`], [1, "rgba(236,72,62,0)"]]); g.fillRect(x - 30, 8, 60, 60); });
    if (S.beard) { g.fillStyle = S.hair; g.fill(blob([[-80, 6], [-58, 30], [-30, 44], [0, 40], [30, 44], [58, 30], [80, 6], [70, 90], [0, 116], [-70, 90]])); }
    if (S.freckles) { g.fillStyle = rgba(sd, 0.6); [[-46, 30], [-38, 36], [-52, 38], [46, 30], [38, 36], [52, 38]].forEach(([x, y]) => g.fill(ell(x + t * 14, y, 2.4, 2.4))); }
    if (S.wrinkles) { [-1, 1].forEach((q) => { line(g, [[q * 58 + t * 8, 2], [q * 66 + t * 6, 0]], rgba(sd, 0.6), 2.6); line(g, [[q * 58 + t * 8, 9], [q * 67 + t * 6, 11]], rgba(sd, 0.6), 2.6); line(g, [[q * 24 + t * 14, 42], [q * 36 + t * 12, 52], [q * 33 + t * 12, 66]], rgba(sd, 0.5), 3); }); line(g, [[-24 + t * 10, -46], [t * 10, -50], [24 + t * 10, -46]], rgba(sd, 0.4), 2.6); }
  });
  const ey = 6 + 7 * kid + p.nod * 10, sc = 1 + 0.17 * kid, gap = 31 + 2 * kid, op = p.eyes * blink * (1 - 0.35 * clamp01(p.smile - 0.75) * 2);
  [-1, 1].forEach((q) => { const sq = 1 - 0.22 * Math.max(0, q * t); drawEye(g, q * gap * (1 - 0.1 * Math.abs(t)) + t * 15, ey, sc, sq, p, S, op, q); });
  [-1, 1].forEach((q) => { const x = q * gap + t * 15, y = ey - 29 * sc - 9 * p.raise, w = 18 * (1 - 0.18 * Math.max(0, q * t)), a = (p.brow > 0 ? 9 : 10) * p.brow; const B = new Path2D(); B.moveTo(x - q * w, y + a + 3); B.quadraticCurveTo(x, y - 7 - Math.abs(p.brow) * 1, x + q * w, y - a * 0.55 + 3); B.quadraticCurveTo(x, y + (S.male ? 4 : 0), x - q * w, y + a + 3 + (S.male ? 8 : 5)); g.fillStyle = S.devil ? "#2a0208" : S.wrinkles ? mixc(S.hair, "#8a8290", 0.5) : dk(S.hair, 0.1); g.fill(B); });
  const nx = t * 22, ny = 32 + 4 * kid + p.nod * 9, ns = 1 - 0.25 * kid; line(g, [[nx - 4 * ns, ny - 18 * ns], [nx - 13 * ns, ny + 2], [nx - 2, ny + 5]], rgba(sd, 0.85), 4); g.fillStyle = "rgba(255,245,220,.35)"; g.fill(ell(nx + 3, ny - 5, 4.5 * ns, 7 * ns)); if (S.male) line(g, [[nx + 6, ny + 5], [nx + 12, ny + 4], [nx + 12, ny - 2]], rgba(sd, 0.6), 3);
  const mx = t * 18, my = 58 + 2 * kid + p.nod * 7, mw = 19 + 7 * clamp01(p.smile) + 3 * p.open, up = p.smile * 7;
  if (p.open > 0.12) {
    const M = new Path2D(), d = 8 + 26 * p.open; M.moveTo(mx - mw, my - up); M.quadraticCurveTo(mx, my + (p.smile > 0 ? 3 : -6), mx + mw, my - up); M.bezierCurveTo(mx + mw * 0.86, my + d, mx - mw * 0.86, my + d, mx - mw, my - up); g.fillStyle = "#4a0c1c"; g.fill(M);
    inside(g, M, () => { g.fillStyle = "#fffaf0"; g.fill(blob([[mx - mw, my - up - 5], [mx + mw, my - up - 5], [mx + mw, my - up + 5], [mx, my + 8], [mx - mw, my - up + 5]])); g.fillStyle = "#e85a6a"; g.fill(ell(mx, my + d * 0.82, mw * 0.6, d * 0.36)); if (S.devil) { g.fillStyle = "#fffaf0"; [-1, 1].forEach((q) => g.fill(poly([[mx + q * 14, my], [mx + q * 22, my], [mx + q * 18, my + 20]]))); } });
    if (S.lips) { g.strokeStyle = S.lips; g.lineWidth = 4.4; g.stroke(M); }
  } else { line(g, [[mx - mw, my - up], [mx, my + p.smile * 9], [mx + mw, my - up]], S.lips ?? dk(SK, 0.62), S.lips ? 6 : 4.8); if (p.smile > 0.3) [-1, 1].forEach((q) => line(g, [[mx + q * (mw + 1), my - up - 4], [mx + q * (mw + 5), my - up], [mx + q * (mw + 1), my - up + 4]], rgba(sd, 0.6), 3)); line(g, [[mx - 9, my + 15], [mx, my + 18], [mx + 9, my + 15]], rgba(sd, 0.35), 3.4); }
  if (S.moustache) form(g, blob([[mx, my - 17], [mx + 20, my - 15], [mx + 36, my - 1], [mx + 14, my - 4], [mx, my - 7], [mx - 14, my - 4], [mx - 36, my - 1], [mx - 20, my - 15]]), S.hair, { dx: 4 });
  if (S.devil) form(g, blob([[-14 + mx, 84], [0 + mx, 78], [14 + mx, 84], [4 + mx, 134], [-6 + mx, 128]]), "#2a0208");
  if (S.hat !== "hijab") hairFront(g, S, p, F);
  if (S.glasses) { g.strokeStyle = "#5a2a1a"; g.lineWidth = 5; [-1, 1].forEach((q) => { const x = q * gap + t * 15, E = rr(x - 24, ey - 21, 48, 43, 20); g.fillStyle = "rgba(255,240,200,.14)"; g.fill(E); g.stroke(E); line(g, [[x + 4, ey - 14], [x + 14, ey - 4]], "rgba(255,255,255,.7)", 4); g.strokeStyle = "#5a2a1a"; g.lineWidth = 5; }); line(g, [[-8 + t * 15, ey - 4], [t * 15, ey - 9], [8 + t * 15, ey - 4]], "#5a2a1a", 5); }
  hats(g, S, p);
  if (S.wear?.head) S.wear.head(g, { tor: k.tor, sh: k.sh, wa: 0, hp: 0, leg: k.leg, W: k.W, turn: p.turn, sway: p.sway, back, f });
};

/** hand in local space: wrist at (0,0), fingers toward +y */
const drawHand = (g: G, at: P2, ang: number, kind: Hand, skin: string, W: number, flip: number) => {
  g.save(); g.translate(...at); g.rotate(ang); g.scale(flip * W * 1.08, W * 1.08); const d = rgba(dk(skin, 0.45), 0.7);
  if (kind === "open") { [[-13, 26, -0.38, 23], [-5, 31, -0.12, 27], [4, 31, 0.1, 27], [12, 26, 0.32, 23]].forEach(([x, y, a, l]) => { g.save(); g.translate(x, y); g.rotate(-a); form(g, rr(-5, -6, 10, l + 6, 5), skin, { dx: 3 }); g.restore(); }); g.save(); g.translate(-14, 10); g.rotate(1.0); form(g, rr(-5.5, -2, 11, 25, 5.5), skin, { dx: 3 }); g.restore(); form(g, rr(-17, -6, 34, 38, 14), skin, { dx: 5 }); line(g, [[-7, 16], [2, 13], [9, 18]], d, 2.4); }
  else if (kind === "point") { form(g, rr(-1, 20, 11, 36, 5.5), skin, { dx: 3 }); form(g, rr(-17, -5, 33, 35, 13), skin, { dx: 5 }); [-10, -3, 4].forEach((x) => line(g, [[x - 2, 20], [x - 1, 29]], d, 2.6)); g.save(); g.translate(-12, 9); g.rotate(-0.5); form(g, rr(-5, -2, 10, 24, 5), skin, { dx: 3 }); g.restore(); }
  else if (kind === "rest") { form(g, blob([[-12, -4], [12, -4], [16, 14], [12, 34], [3, 46], [-7, 44], [-14, 24]]), skin, { dx: 5 }); line(g, [[-3, 27], [-2, 42]], d, 2.4); line(g, [[4, 27], [5, 40]], d, 2.4); g.save(); g.translate(-12, 8); g.rotate(0.35); form(g, rr(-5, -2, 10, 26, 5), skin, { dx: 3 }); g.restore(); }
  else { form(g, rr(-17, -5, 34, 36, 13), skin, { dx: 5 }); [0, 1, 2, 3].forEach((i) => form(g, rr(-19, 1 + i * 7.6, 29, 9.4, 4.7), skin, { dx: 3, s: 0.24 })); g.save(); g.translate(12, 4); g.rotate(0.3); form(g, rr(-5, -2, 10, 22, 5), skin, { dx: 3 }); g.restore(); }
  g.restore();
};
const drawHeld = (g: G, h: Held, at: P2, f: number) => {
  if (!h) return; g.save(); g.translate(...at);
  if (h.kind === "candle") { const H = h.h ?? 92, P = rr(-11, 18 - H, 22, H, 5); g.fillStyle = lg(g, 0, 18 - H, 0, 18, [[0, lt(h.col, 0.75)], [0.35, h.col], [1, dk(h.col, 0.2)]]); g.fill(P); inside(g, P, () => { g.fillStyle = "rgba(255,255,255,.45)"; g.fillRect(4, 18 - H, 4, H); g.fillStyle = "rgba(40,8,50,.25)"; g.fillRect(-11, 18 - H, 6, H); }); g.fillStyle = lt(h.col, 0.8); g.fill(ell(0, 18 - H, 11, 4)); form(g, rr(-13, 20 - H, 6, 24, 3), lt(h.col, 0.6), { dx: 2 }); line(g, [[0, 18 - H], [1, 8 - H]], "#2a1410", 3); form(g, ell(0, 22, 25, 8), "#fff4dc", { dx: 5 }); }
  if (h.kind === "paint") h.draw(g, f);
  if (h.kind === "match") { line(g, [[-4, 20], [30, -22]], "#f0d8a0", 6); }
  if (h.kind === "bunuelo") { form(g, ell(0, 6, 24, 23), "#e0963a"); g.fillStyle = "rgba(255,230,160,.5)"; g.fill(ell(6, -2, 8, 5)); g.fillStyle = "#fff0c4"; g.fill(blob([[-22, -2], [-10, -14], [-4, -4], [-12, 4]])); }
  if (h.kind === "farol") { line(g, [[0, 30], [0, -170]], "#8a5a34", 8); g.translate(0, -238); const P = blob([[-42, -52], [42, -52], [52, 0], [42, 58], [-42, 58], [-52, 0]]); g.fillStyle = rg(g, 0, 8, 4, 80, [[0, "#fff8d8"], [0.4, lt(h.col, 0.35)], [1, h.col]]); g.fill(P); g.strokeStyle = dk(h.col, 0.45); g.lineWidth = 5; [-24, 0, 24].forEach((x) => { g.beginPath(); g.moveTo(x * 0.8, -52); g.quadraticCurveTo(x * 1.5, 0, x * 0.8, 58); g.stroke(); }); g.stroke(P); form(g, rr(-30, -66, 60, 16, 5), "#5a2030"); form(g, rr(-26, 56, 52, 12, 4), "#5a2030"); }
  if (h.kind === "bag") { form(g, blob([[-30, 26], [30, 26], [44, 90], [30, 124], [-30, 124], [-44, 90]]), "#e8d8b8"); line(g, [[-22, 30], [0, -10], [22, 30]], "#a87a4a", 5); g.fillStyle = "#e8433a"; g.fill(ell(-12, 24, 12, 9)); g.fillStyle = "#ffd23f"; g.fill(ell(10, 22, 13, 10)); }
  if (h.kind === "trident") { line(g, [[0, 200], [0, -250]], "#3a2028", 12); line(g, [[-46, -330], [-44, -250], [0, -246], [44, -250]], "#3a2028", 11); line(g, [[-46, -330], [-46, -250]], "#3a2028", 11); line(g, [[46, -330], [44, -250]], "#3a2028", 11); line(g, [[0, -340], [0, -240]], "#3a2028", 11); }
  if (h.kind === "phone") { form(g, rr(-19, -50, 38, 74, 8), "#1a1420"); g.fillStyle = "#cfe6ff"; g.fill(rr(-15, -44, 30, 60, 4)); }
  if (h.kind === "tray") { form(g, blob([[-90, 8], [90, 8], [70, 28], [-70, 28]]), "#b8743a"); const r = rng(5); for (let i = 0; i < 9; i++) form(g, ell(-52 + (i % 5) * 26 + (i > 4 ? 13 : 0), i > 4 ? -26 : -6, 18, 17), i % 2 ? "#e0963a" : "#eaa648", { dx: 5 }); void r; }
  void f; g.restore();
};

const drawBody = (g: G, S: Spec, p: Pose, k: Skel, back: boolean) => {
  const W = k.W, tor = k.tor, sh = k.sh, wa = sh * (S.male ? 0.82 : 0.68), hp = sh * (S.male ? 0.8 : 0.92), C = S.topCol, C2 = S.topCol2 ?? "#fff4dc", loc = (fn: () => void) => { g.save(); g.translate(...k.hip); g.rotate(p.lean); fn(); g.restore(); };
  // legs + shoes
  const leg = (l: typeof k.lL, near: boolean) => {
    const pants = S.bottom === "pants", col = pants ? S.botCol : S.skin;
    const P = limb([l.h[0], l.h[1] - 8], l.k, l.a, pants ? [74 * W, 58 * W, 46 * W] : [60 * W, 44 * W, 27 * W], 0.35); form(g, P, near ? col : dk(col, 0.14));
    if (pants) inside(g, P, () => { line(g, [[l.k[0] - 20, l.k[1] - 6], [l.k[0], l.k[1] + 6], [l.k[0] + 18, l.k[1] - 2]], rgba(dk(col, 0.6), 0.5), 4); line(g, [[l.a[0] - 18, l.a[1] - 26], [l.a[0], l.a[1] - 18], [l.a[0] + 18, l.a[1] - 28]], rgba(dk(col, 0.6), 0.45), 4); });
    if (S.bottom === "shorts") form(g, limb([l.h[0], l.h[1] - 8], [(l.h[0] + l.k[0]) / 2, (l.h[1] + l.k[1]) / 2], [l.k[0], l.k[1] - 16], [78 * W, 72 * W, 70 * W]), near ? S.botCol : dk(S.botCol, 0.14));
    if (!pants) { form(g, limb([l.a[0], l.a[1] - 44 * W], [l.a[0], l.a[1] - 20 * W], l.a, [31 * W, 30 * W, 29 * W]), "#fff6e6"); }
    const [x, y] = l.a, d = x >= 0 ? 1 : -1, sd = p.sit || Math.abs(p.turn) > 0.3 ? 1 : d, Q = blob([[x - sd * 22 * W, y - 2], [x + sd * 12 * W, y - 10], [x + sd * 44 * W, y + 12], [x + sd * 50 * W, y + 31], [x - sd * 22 * W, y + 32], [x - sd * 28 * W, y + 14]]); form(g, Q, S.shoes, { dx: 6 }); inside(g, Q, () => { g.fillStyle = S.sole ?? dk(S.shoes, 0.5); g.fillRect(x - 70, y + 24, 140, 14); }); line(g, [[x + sd * 6, y - 2], [x + sd * 20, y + 6]], rgba("#ffffff", 0.75), 3.4);
  };
  if (S.bottom !== "none" && S.top !== "robe" && S.top !== "tunic" && S.top !== "toga") { leg(k.lL, false); leg(k.lR, true); } else { leg(k.lL, false); leg(k.lR, true); }
  // skirt
  if (S.bottom === "skirt") {
    const L = (S.skirtLen ?? 0.62) * k.leg, sw = p.sway * 16, c = S.botCol, c2 = S.botCol2 ?? "#fff4dc", [hx, hy] = k.hip; let P: Path2D, hem: P2[];
    if (p.sit) { const kx = (k.lL.k[0] + k.lR.k[0]) / 2 + 34, ky = Math.min(k.lL.k[1], k.lR.k[1]) - 24; hem = [[kx + 14, ky + L * 0.75], [kx - 46, ky + L * 0.85], [kx - 100, ky + L * 0.72]]; P = blob([[hx - hp * 0.8, hy - 30], [hx + 20, hy - 30], [kx - 20, ky - 6], [kx + 24, ky + 26], ...hem, [hx - 20, hy + 60], [hx - hp, hy + 30]]); }
    else { const w = hp + 40 * W + L * 0.17; hem = [[hx + w + sw, hy + L - 12], [hx + w * 0.5 + sw, hy + L + 8], [hx + sw, hy + L - 3], [hx - w * 0.5 + sw, hy + L + 10], [hx - w + sw, hy + L - 10]]; P = new Path2D(); P.moveTo(hx - wa * 0.92, hy - 46); P.lineTo(hx + wa * 0.92, hy - 46); P.bezierCurveTo(hx + hp + 18, hy + 10, hx + w * 0.9 + sw * 0.6, hy + L * 0.6, ...hem[0]); P.quadraticCurveTo(hx + w * 0.75 + sw, hy + L + 9, ...hem[1]); P.quadraticCurveTo(hx + w * 0.25 + sw, hy + L - 12, ...hem[2]); P.quadraticCurveTo(hx - w * 0.25 + sw, hy + L + 10, ...hem[3]); P.quadraticCurveTo(hx - w * 0.75 + sw, hy + L - 10, ...hem[4]); P.bezierCurveTo(hx - w * 0.9 + sw * 0.6, hy + L * 0.6, hx - hp - 18, hy + 10, hx - wa * 0.92, hy - 46); P.closePath(); }
    form(g, P, c, { dx: 16 });
    inside(g, P, () => { if (!p.sit) { const w = hp + 40 * W + L * 0.17; [-0.62, -0.25, 0.12, 0.48, 0.8].forEach((u, i) => { const q = new Path2D(); q.moveTo(hx + u * wa * 0.7, hy - 30); q.quadraticCurveTo(hx + u * w * 0.8 + sw * 0.5, hy + L * 0.5, hx + u * w + sw - 13, hy + L + 14); q.lineTo(hx + u * w + sw + 13, hy + L + 14); q.closePath(); g.fillStyle = i % 2 ? "rgba(255,240,210,.13)" : "rgba(44,8,58,.2)"; g.fill(q); });
      [[0.83, 15, c2], [0.93, 7, c2]].forEach(([u, lw, cc]) => { g.strokeStyle = cc as string; g.lineWidth = lw as number; g.beginPath(); const y = hy + L * (u as number); g.moveTo(hx - w * 1.2 + sw, y - 4); g.quadraticCurveTo(hx + sw, y + 20, hx + w * 1.2 + sw, y - 4); g.stroke(); });
      for (let i = -5; i <= 5; i++) { const x = hx + sw + (i / 5) * w * 0.88, y = hy + L * 0.83 + 8 - (i / 5) ** 2 * 11; g.fillStyle = c; g.fill(poly([[x, y - 6], [x + 6, y], [x, y + 6], [x - 6, y]])); } } });
  }
  // back arm layer is skipped: both arms read in front. Torso:
  loc(() => {
    const T = new Path2D(); T.moveTo(-26 * W, -tor - 4); T.bezierCurveTo(-sh * 0.66, -tor + 2, -sh * 0.98, -tor + 8, -sh, -tor + 36); T.bezierCurveTo(-sh * 0.98, -tor * 0.62, -wa, -tor * 0.5, -wa, -tor * 0.3); T.quadraticCurveTo(-wa, -30, -hp, 14); T.quadraticCurveTo(0, 32, hp, 14); T.quadraticCurveTo(wa, -30, wa, -tor * 0.3); T.bezierCurveTo(wa, -tor * 0.5, sh * 0.98, -tor * 0.62, sh, -tor + 36); T.bezierCurveTo(sh * 0.98, -tor + 8, sh * 0.66, -tor + 2, 26 * W, -tor - 4); T.quadraticCurveTo(0, -tor + 16, -26 * W, -tor - 4);
    const skirted = S.bottom === "skirt";
    const V = skirted ? (() => { const q = new Path2D(); q.rect(-300, -600, 600, 600 - 34); return q; })() : null;
    g.save(); if (V) g.clip(V);
    if (S.top === "robe" || S.top === "tunic" || S.top === "toga") {
      const L = k.leg - 26, R = new Path2D(); R.moveTo(-26 * W, -tor - 4); R.bezierCurveTo(-sh * 0.7, -tor, -sh, -tor + 10, -sh, -tor + 40); R.bezierCurveTo(-sh * 0.9, -40, -sh * 1.1, L * 0.5, -sh * 1.32 + p.sway * 8, L); R.quadraticCurveTo(0, L + 22, sh * 1.32 + p.sway * 8, L); R.bezierCurveTo(sh * 1.1, L * 0.5, sh * 0.9, -40, sh, -tor + 40); R.bezierCurveTo(sh, -tor + 10, sh * 0.7, -tor, 26 * W, -tor - 4); R.closePath(); form(g, R, C, { dx: 16 });
      inside(g, R, () => { for (let i = -4; i <= 4; i++) { const q = new Path2D(); q.moveTo(i * sh * 0.16, -tor * 0.35); q.quadraticCurveTo(i * sh * 0.22, L * 0.4, i * sh * 0.31 - 9, L + 20); q.lineTo(i * sh * 0.31 + 11, L + 20); q.closePath(); g.fillStyle = i % 2 ? "rgba(255,240,210,.16)" : "rgba(44,8,58,.17)"; g.fill(q); } if (S.top === "robe") { g.fillStyle = C2; g.fillRect(-28, -tor, 17, tor + L * 0.7); g.fillRect(11, -tor, 17, tor + L * 0.7); g.fillStyle = "#c8283a"; [-tor * 0.55, L * 0.62].forEach((y) => [-19.5, 19.5].forEach((x) => { g.fillRect(x - 2.5, y, 5, 26); g.fillRect(x - 8, y + 7, 16, 5); })); } else { g.fillStyle = C2; g.fillRect(-300, -36, 600, 16); } });
    } else {
      form(g, T, C, { dx: 14 });
      inside(g, T, () => {
        line(g, [[-wa, -tor * 0.42], [-wa * 0.4, -tor * 0.36], [-wa * 0.2, -tor * 0.4]], rgba(dk(C, 0.6), 0.4), 4); line(g, [[wa, -tor * 0.3], [wa * 0.5, -tor * 0.22], [wa * 0.2, -tor * 0.27]], rgba(dk(C, 0.6), 0.35), 4);
        if (back) return;
        if (S.top === "blouse") { const Y = blob([[-sh, -tor - 10], [sh, -tor - 10], [sh * 0.86, -tor + 62], [0, -tor + 92], [-sh * 0.86, -tor + 62]]); g.fillStyle = C2; g.fill(Y); for (let i = -4; i <= 4; i++) { const x = i * sh * 0.2, y = -tor + 74 - (i / 4) ** 2 * 22; [["#e8433a", 0], ["#2f8fe0", 1], ["#ffb02a", 2]].forEach(([c, j]) => { if ((i + 6) % 3 === j) { g.fillStyle = c as string; for (let a = 0; a < 5; a++) g.fill(ell(x + Math.cos(a * 1.257) * 6, y - 14 + Math.sin(a * 1.257) * 6, 4.4, 4.4)); g.fillStyle = "#fff6c8"; g.fill(ell(x, y - 14, 3, 3)); } }); } g.strokeStyle = dk(C2, 0.22); g.lineWidth = 4; g.beginPath(); for (let i = -10; i <= 10; i++) { const x = (i / 10) * sh, y = -tor + 90 - (i / 10) ** 2 * 26; g.lineTo(x, y + (i % 2 ? 5 : -3)); } g.stroke(); }
        if (S.top === "guayabera" || S.top === "shirt" || S.top === "cardigan") { if (S.top === "cardigan") { g.fillStyle = C2; g.fill(poly([[-22, -tor - 10], [22, -tor - 10], [9, 40], [-9, 40]])); } line(g, [[0, -tor + 10], [0, 30]], rgba(dk(C, 0.6), 0.5), 3.4); for (let i = 0; i < 5; i++) { g.fillStyle = S.top === "cardigan" ? "#ffd97a" : dk(C, 0.35); g.fill(ell(S.top === "cardigan" ? 15 : 0, -tor + 48 + i * tor * 0.18, 4.6, 4.6)); } if (S.top === "guayabera") { [-1, 1].forEach((q) => { [0.36, 0.46].forEach((u) => line(g, [[q * sh * u, -tor + 10], [q * sh * u, 30]], rgba(dk(C, 0.5), 0.28), 3)); g.strokeStyle = rgba(dk(C, 0.5), 0.45); g.lineWidth = 3; g.stroke(rr(q * sh * 0.45 - 19, -tor * 0.62, 38, 40, 4)); }); } }
        if (S.top === "sweater") { const y = -tor * 0.62; g.fillStyle = C2; g.fillRect(-200, y - 24, 400, 46); g.fillStyle = C; for (let i = -7; i <= 7; i++) { const x = i * 24; g.fill(poly([[x, y - 18], [x + 11, y - 1], [x, y + 16], [x - 11, y - 1]])); } g.fillStyle = C2; for (let i = -9; i <= 9; i++) { g.fillRect(i * 18 - 3, y - 38, 6, 6); g.fillRect(i * 18 - 3, y + 30, 6, 6); } g.fillStyle = rgba(dk(C, 0.5), 0.25); for (let i = -14; i <= 14; i++) g.fillRect(i * 9, -8, 4, 60); }
        const G2 = rgba(dk(C, 0.6), 0.45);
        if (S.top === "tee" && S.print) { g.save(); if (S.mirror) g.scale(-1, 1); g.font = `900 ${(S.print.length > 3 ? 34 : 62) * W}px 'Figtree', Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = C2; g.fillText(S.print, 0, -tor * 0.52); g.restore(); }
        if (S.top === "tee") line(g, [[-hp, -10], [0, 6], [hp, -10]], G2, 4);
        if (S.top === "hoodie") { form(g, blob([[-wa * 0.62, -tor * 0.3], [wa * 0.62, -tor * 0.3], [wa * 0.8, -14], [-wa * 0.8, -14]]), dk(C, 0.1), { dx: 6 }); [-1, 1].forEach((q) => { line(g, [[q * 14, -tor + 26], [q * 16, -tor + 60], [q * 13, -tor * 0.5]], C2, 6); g.fillStyle = C2; g.fill(ell(q * 13, -tor * 0.5 + 4, 5, 8)); }); g.fillStyle = dk(C, 0.22); g.fillRect(-200, -6, 400, 30); }
        if (S.top === "suit" || S.top === "vest" || S.top === "labcoat") { const D = S.top === "labcoat" ? 0.4 : 0.36; g.fillStyle = C2; g.fill(poly([[-34 * W, -tor - 12], [34 * W, -tor - 12], [5, -tor * D], [-5, -tor * D]])); const tie = S.trims?.[0] ?? "#b8283a"; form(g, poly([[-9, -tor + 12], [9, -tor + 12], [14, -tor * 0.46], [0, -tor * 0.36], [-14, -tor * 0.46]]), tie, { dx: 5 }); [-1, 1].forEach((q) => form(g, poly([[q * 30 * W, -tor - 12], [q * 60 * W, -tor + 20], [q * 44 * W, -tor + 46], [q * 50 * W, -tor + 56], [q * 4, -tor * D + 4]]), S.top === "labcoat" ? C : lt(C, 0.08), { dx: 5 })); line(g, [[0, -tor * D], [2, 26]], G2, 4); [0.24, 0.1].forEach((u) => { g.fillStyle = dk(C, 0.4); g.fill(ell(9, -tor * u, 5, 5)); }); if (S.top !== "vest") { g.fillStyle = C2; g.fill(poly([[sh * 0.34, -tor * 0.63], [sh * 0.62, -tor * 0.65], [sh * 0.6, -tor * 0.55], [sh * 0.36, -tor * 0.54]])); line(g, [[sh * 0.3, -tor * 0.62], [sh * 0.66, -tor * 0.64]], G2, 4); } }
        if (S.top === "parka") { line(g, [[0, -tor + 10], [0, 30]], C2, 8); [0.72, 0.48, 0.24].forEach((u) => line(g, [[-sh, -tor * u], [0, -tor * u + 14], [sh, -tor * u]], G2, 5)); }
        if (S.wear?.torso) S.wear.torso(g, { tor, sh, wa, hp, leg: k.leg, W, turn: p.turn, sway: p.sway, back, f: 0 });
        if (S.top === "jersey") { (S.trims ? [S.trims[0], S.trims[1]] : ["#2f5fd0", "#d8283a"]).forEach((c, i) => { g.fillStyle = c; g.fillRect(-300, -26 + i * 10, 600, 9); }); g.fillStyle = S.trims?.[0] ?? "#1f3f9a"; g.font = `900 ${84 * W}px 'Figtree', Arial`; g.textAlign = "center"; g.textBaseline = "middle"; g.save(); if (S.mirror) g.scale(-1, 1); g.fillText(S.print ?? "7", 0, -tor * 0.48); g.restore(); [-1, 1].forEach((q) => line(g, [[q * sh * 0.98, -tor + 20], [q * wa * 0.98, -tor * 0.3], [q * hp * 0.94, 20]], S.trims?.[0] ?? "#1f3f9a", 9)); }
      });
      if (!skirted && S.bottom !== "none") { inside(g, T, () => { g.fillStyle = ["guayabera", "sweater", "jersey", "tee", "hoodie", "parka", "labcoat"].includes(S.top) ? "rgba(0,0,0,0)" : "#4a2a1a"; g.fillRect(-200, 0, 400, 14); }); }
    }
    g.restore();
    if (skirted) { form(g, rr(-wa * 0.98, -50, wa * 1.96, 20, 8), S.botCol2 ?? "#fff4dc", { dx: 6 }); }
    if (S.apron) { const A = blob([[-wa * 0.5, -tor * 0.66], [0, -tor * 0.63], [wa * 0.5, -tor * 0.66], [wa * 0.66, -tor * 0.34], [wa * 1.0, -20], [wa * 1.1, k.leg * 0.42], [0, k.leg * 0.47], [-wa * 1.1, k.leg * 0.42], [-wa * 1.0, -20], [-wa * 0.66, -tor * 0.34]]); [-1, 1].forEach((q) => line(g, [[q * wa * 0.46, -tor * 0.64], [q * 30 * W, -tor * 0.86], [q * 26 * W, -tor + 4]], dk(S.apron!, 0.12), 10)); form(g, A, S.apron, { dx: 12 }); inside(g, A, () => { g.strokeStyle = rgba(dk(S.apron!, 0.35), 0.75); g.lineWidth = 5; g.stroke(rr(-wa * 0.45, 24, wa * 0.9, 62, 8)); line(g, [[-wa * 1.1, -26], [0, -16], [wa * 1.1, -26]], dk(S.apron!, 0.2), 9); }); }
    // neck + collar
    const nk = rr(-20 * W - 1, -tor - 40, 40 * W + 2, 62, 14); form(g, nk, dk(S.skin, 0.12), { dx: 8 }); g.fillStyle = rgba(dk(S.skin, 0.6), 0.38); g.fill(ell(4, -tor - 26, 26 * W, 15));
    if (!back && S.top !== "robe") { const c = S.top === "blouse" ? C2 : S.top === "cardigan" ? C : S.top === "ruana" ? "#fff4dc" : C; if (S.top === "guayabera" || S.top === "shirt" || S.top === "ruana") [-1, 1].forEach((q) => form(g, poly([[q * 3, -tor + 24], [q * 27 * W, -tor - 12], [q * 44 * W, -tor + 12], [q * 22, -tor + 40]]), lt(c, 0.2), { dx: 5 })); else if (S.top === "suit" || S.top === "vest" || S.top === "labcoat") [-1, 1].forEach((q) => form(g, poly([[q * 2, -tor + 18], [q * 25 * W, -tor - 14], [q * 34 * W, -tor + 4], [q * 14, -tor + 30]]), C2, { dx: 4 })); else if (S.top === "hoodie" || S.top === "parka") form(g, blob([[-46 * W, -tor + 2], [-34 * W, -tor - 26], [0, -tor - 14], [34 * W, -tor - 26], [46 * W, -tor + 2], [20, -tor + 26], [0, -tor + 34], [-20, -tor + 26]]), S.top === "parka" ? S.topCol2 ?? "#f2e2c8" : dk(C, 0.12), { dx: 6 }); else { g.strokeStyle = lt(c, 0.12); g.lineWidth = 11; g.lineCap = "round"; g.beginPath(); g.moveTo(-26 * W, -tor - 6); g.quadraticCurveTo(0, -tor + 26, 26 * W, -tor - 6); g.stroke(); } }
    if (S.earrings && !S.kid && !back) { for (let i = -5; i <= 5; i++) { g.fillStyle = i % 2 ? S.earrings : "#fff0c4"; g.fill(ell(i * 7, -tor + 40 - (i / 5) ** 2 * 26, 5, 5)); } }
  });
};
const drawArms = (g: G, S: Spec, p: Pose, k: Skel, held: { L?: Held; R?: Held }, f: number, layer: "upper" | "all" | "lower") => {
  const W = k.W, bare = S.top === "blouse" || S.top === "guayabera" || S.top === "jersey" || S.top === "tee" || S.top === "toga", C = S.top === "ruana" ? "#fff4dc" : S.top === "vest" ? S.topCol2 ?? "#fff4dc" : S.top === "robe" ? S.topCol : S.topCol, wide = S.top === "robe" || S.top === "tunic" || S.top === "toga";
  ([["L", k.sL, k.L, p.kL, p.aL], ["R", k.sR, k.R, p.kR, p.aR]] as [("L" | "R"), P2, { e: P2; t: P2 }, Hand, number][]).forEach(([n, sh, a, kind, extra]) => {
    const A = limb(sh, a.e, a.t, bare ? [46 * W, 38 * W, 26 * W] : wide ? [60 * W, 64 * W, 66 * W] : [56 * W, 48 * W, 36 * W]);
    g.save(); g.shadowColor = "rgba(30,4,40,.5)"; g.shadowBlur = 16; g.shadowOffsetX = -6; g.shadowOffsetY = 8; g.fillStyle = bare ? S.skin : C; g.fill(A); g.restore();
    const ang = Math.atan2(a.t[1] - a.e[1], a.t[0] - a.e[0]) - Math.PI / 2 + extra * (kind === "open" ? 1 : 1), H = held[n], fl = n === "L" ? 1 : -1;
    const hc: P2 = [a.t[0] + 14 * W * Math.cos(ang + Math.PI / 2), a.t[1] + 14 * W * Math.sin(ang + Math.PI / 2)];
    if (kind !== "hold") drawHand(g, a.t, ang, kind, S.skin, W, fl);
    form(g, A, bare ? S.skin : C, { dx: 8 });
    if (!bare) { inside(g, A, () => { line(g, [[a.e[0] - 24, a.e[1] - 4], [a.e[0], a.e[1] + 4], [a.e[0] + 22, a.e[1] - 6]], rgba(dk(C, 0.6), 0.4), 4); const u: P2 = [a.t[0] + (a.e[0] - a.t[0]) * 0.1, a.t[1] + (a.e[1] - a.t[1]) * 0.1]; const px = -(a.t[1] - a.e[1]), py = a.t[0] - a.e[0], d = Math.hypot(px, py) || 1; line(g, [[u[0] - (px / d) * 40, u[1] - (py / d) * 40], [u[0] + (px / d) * 40, u[1] + (py / d) * 40]], S.top === "robe" ? "#e0a52c" : S.topCol2 ?? lt(C, 0.4), S.top === "robe" ? 14 : 10); }); }
    else { const m: P2 = [sh[0] + (a.e[0] - sh[0]) * 0.62, sh[1] + (a.e[1] - sh[1]) * 0.62], Q = limb([sh[0], sh[1] - 2], [(sh[0] + m[0]) / 2, (sh[1] + m[1]) / 2], m, S.top === "blouse" ? [56 * W, 72 * W, 58 * W] : [58 * W, 60 * W, 60 * W]); form(g, Q, S.top === "blouse" || S.top === "vest" ? S.topCol2 ?? C : C, { dx: 8 }); if (S.top === "jersey") inside(g, Q, () => { g.strokeStyle = S.trims?.[0] ?? "#1f3f9a"; g.lineWidth = 9; const px = -(m[1] - sh[1]), py = m[0] - sh[0], d = Math.hypot(px, py) || 1; g.beginPath(); g.moveTo(m[0] - (px / d) * 50, m[1] + 14 - (py / d) * 50); g.lineTo(m[0] + (px / d) * 50, m[1] + 14 + (py / d) * 50); g.stroke(); }); }
    if (kind === "hold") { if (H) drawHeld(g, H, hc, f); drawHand(g, a.t, H?.kind === "candle" || H?.kind === "farol" ? (n === "R" ? 1.35 : -1.35) : ang, "hold", S.skin, W, fl); } else if (H) drawHeld(g, H, hc, f);
  }); void layer;
};
const drawOver = (g: G, S: Spec, p: Pose, k: Skel, back: boolean) => {
  const tor = k.tor, sh = k.sh, W = k.W; g.save(); g.translate(...k.hip); g.rotate(p.lean);
  if (S.top === "ruana") { const sw = p.sway * 8, P = new Path2D(); P.moveTo(-28, -tor - 2); P.bezierCurveTo(-sh * 0.8, -tor + 4, -sh * 1.16, -tor + 34, -sh * 1.46 + sw, -tor * 0.3); P.quadraticCurveTo(-sh * 1.0 + sw, -tor * 0.12, -sh * 0.5 + sw, 22); P.quadraticCurveTo(sw, 52, sh * 0.5 + sw, 22); P.quadraticCurveTo(sh * 1.0 + sw, -tor * 0.12, sh * 1.46 + sw, -tor * 0.3); P.bezierCurveTo(sh * 1.16, -tor + 34, sh * 0.8, -tor + 4, 28, -tor - 2); P.quadraticCurveTo(0, -tor + 34, -28, -tor - 2);
    for (let i = 0; i <= 26; i++) { const u = i / 26, x = -sh * 1.44 + u * sh * 2.88 + sw, y = -tor * 0.3 + (1 - (u * 2 - 1) ** 2) * (tor * 0.3 + 38) * 0.98; line(g, [[x, y - 6], [x + 1, y + 20]], lt(S.topCol, 0.35), 4); }
    form(g, P, S.topCol, { dx: 16 }); inside(g, P, () => { const cs = [S.topCol2 ?? "#fff4dc", dk(S.topCol, 0.35), "#e0a52c"]; [-0.96, -0.76, 0.76, 0.96].forEach((u, i) => { line(g, [[u * 34, -tor], [u * sh * 0.95, -tor * 0.5], [u * sh * 1.22 + sw, 40]], cs[0], 17); line(g, [[u * 34, -tor], [u * sh * 0.95, -tor * 0.5], [u * sh * 1.22 + sw, 40]], cs[1 + (i % 2)], 6); }); line(g, [[0, -tor + 20], [2, -tor * 0.4], [sw, 46]], rgba(dk(S.topCol, 0.7), 0.45), 4); }); if (!back) [-1, 1].forEach((q) => form(g, poly([[q * 2, -tor + 28], [q * 25, -tor - 10], [q * 42, -tor + 12], [q * 22, -tor + 40]]), "#fff4dc", { dx: 5 })); }
  if (S.top === "labcoat" || S.top === "parka") { const L = S.top === "labcoat" ? k.leg * 0.5 : k.leg * 0.2, w = sh * 0.96, sw = p.sway * 10, c = S.topCol; [-1, 1].forEach((q) => { const P = blob([[q * 7, -30], [q * w * 0.84, -34], [q * w * 1.0, L * 0.4], [q * w * 1.1 + sw, L], [q * w * 0.5 + sw, L + 10], [q * 16 + sw, L]]); form(g, P, c, { dx: 10 }); if (!back) line(g, [[q * w * 0.34, 12], [q * w * 0.78, 4]], rgba(dk(c, 0.6), 0.5), 5); }); }
  if (S.top === "toga") { const c = S.topCol2 ?? "#d8283a", P = new Path2D(); P.moveTo(-sh * 0.98, -tor + 34); P.quadraticCurveTo(-sh * 0.4, -tor - 14, -14, -tor + 4); P.bezierCurveTo(sh * 0.5, -tor * 0.55, sh * 1.1, -tor * 0.1, sh * 1.12, k.leg * 0.36); P.bezierCurveTo(sh * 0.3, k.leg * 0.3, -sh * 0.7, -tor * 0.1, -sh * 0.98, -tor + 34); form(g, P, lt(S.topCol, 0.1), { dx: 14 }); inside(g, P, () => { for (let i = 0; i < 6; i++) line(g, [[-sh * 0.9 + i * 14, -tor + 40 + i * 4], [i * 16, -tor * 0.3 + i * 10], [sh * 1.05, k.leg * 0.05 + i * 26]], i % 2 ? "rgba(255,255,255,.35)" : "rgba(60,20,70,.2)", 6); line(g, [[-14, -tor + 4], [sh * 0.5, -tor * 0.55], [sh * 1.1, -tor * 0.1], [sh * 1.12, k.leg * 0.36]], c, 15); }); }
  if (S.wear?.over) S.wear.over(g, { tor, sh, wa: sh * 0.8, hp: sh * 0.85, leg: k.leg, W, turn: p.turn, sway: p.sway, back, f: 0 });
  if (S.shawl) { const P = blob([[-24, -tor - 6], [-sh * 0.9, -tor + 14], [-sh * 1.12, -tor * 0.52], [-sh * 0.5, -tor * 0.42], [0, -tor * 0.16], [sh * 0.5, -tor * 0.42], [sh * 1.12, -tor * 0.52], [sh * 0.9, -tor + 14], [24, -tor - 6], [0, -tor + 26]]); form(g, P, S.shawl, { dx: 12 }); inside(g, P, () => { g.strokeStyle = lt(S.shawl!, 0.5); g.lineWidth = 3; for (let r = 0; r < 6; r++) for (let i = -7; i <= 7; i++) { g.beginPath(); g.arc(i * 19 + (r % 2) * 9, -tor + 10 + r * 25, 10, 0.2, 2.94); g.stroke(); } }); for (let i = -6; i <= 6; i++) { const x = (i / 6) * sh * 1.02, y = -tor * 0.16 - Math.abs(i / 6) * tor * 0.32; line(g, [[x, y], [x, y + 16]], lt(S.shawl, 0.35), 4); } form(g, ell(0, -tor * 0.8, 11, 11), "#ffd23f", { dx: 4 }); }
  if (S.mochila) { line(g, [[-sh * 0.7, -tor + 8], [sh * 0.2, -tor * 0.5], [sh * 0.86, -10]], "#e8dcc0", 11); line(g, [[-sh * 0.7, -tor + 8], [sh * 0.2, -tor * 0.5], [sh * 0.86, -10]], "#6a4a34", 4); const P = blob([[sh * 0.56, -14], [sh * 1.32, -14], [sh * 1.42, 56], [sh * 1.2, 96], [sh * 0.66, 96], [sh * 0.46, 56]]); form(g, P, "#efe4cc"); inside(g, P, () => { g.fillStyle = "#5a3a2a"; for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const x = sh * 0.5 + i * 18 + (r % 2) * 9, y = 6 + r * 28; g.fill(poly([[x, y], [x + 8, y + 9], [x, y + 18], [x - 8, y + 9]])); } }); }
  void W; g.restore();
};

/** paints one figure (albedo only) */
export const paintFigure = (g: G, S: Spec, p: Pose, f: number, o: { held?: { L?: Held; R?: Held }; back?: boolean; blink?: number } = {}) => {
  const k = skeleton(S, p), back = !!o.back; drawBody(g, S, p, k, back);
  const head = () => { g.save(); g.translate(k.neck[0], k.neck[1]); g.rotate(p.lean * 0.6 + p.tilt); g.translate(p.turn * 5, (-80 + 4 * k.k + p.nod * 5) * k.head); g.scale(k.head, k.head); drawHead(g, S, p, k, f, o.blink ?? 1, back); g.restore(); };
  const over = S.top === "ruana" || S.shawl;
  if (back) { drawArms(g, S, p, k, o.held ?? {}, f, "all"); drawOver(g, S, p, k, back); head(); }
  else if (over) { drawArms(g, S, p, k, {}, f, "upper"); drawOver(g, S, p, k, back); head(); // redraw forearms above the cloth
    g.save(); const c = new Path2D(); [k.L, k.R].forEach((a) => { const m: P2 = [a.e[0] + (a.t[0] - a.e[0]) * 0.35, a.e[1] + (a.t[1] - a.e[1]) * 0.35]; const d = Math.atan2(a.t[1] - a.e[1], a.t[0] - a.e[0]); const u: P2 = [-Math.sin(d) * 70, Math.cos(d) * 70], w: P2 = [Math.cos(d) * 360, Math.sin(d) * 360]; c.addPath(poly([[m[0] + u[0], m[1] + u[1]], [m[0] - u[0], m[1] - u[1]], [m[0] - u[0] * 4 + w[0], m[1] - u[1] * 4 + w[1]], [m[0] + u[0] * 4 + w[0], m[1] + u[1] * 4 + w[1]]])); }); g.clip(c); drawArms(g, S, p, k, o.held ?? {}, f, "lower"); g.restore(); }
  else { drawOver(g, S, p, k, back); head(); drawArms(g, S, p, k, o.held ?? {}, f, "all"); }
  return k;
};
/** albedo canvas -> lit canvas: multiply by (ambient + warm pools), then a crisp inner rim light */
export const relight = (out: HTMLCanvasElement, A: HTMLCanvasElement, tmp: HTMLCanvasElement, L: FLight, sc: number, ox = OX, oy = OY) => {
  const w = A.width, h = A.height, t = ctx(tmp), g = ctx(out); const X = (x: number) => (x + ox) * sc, Y = (y: number) => (y + oy) * sc;
  t.globalCompositeOperation = "source-over"; t.fillStyle = L.amb; t.fillRect(0, 0, w, h); t.globalCompositeOperation = "lighter";
  (L.pts ?? []).forEach((p) => { if (p.k <= 0.01) return; const R = p.r * sc, a = Math.min(1, p.k); t.fillStyle = rg(t, X(p.x), Y(p.y), 0, R, [[0, rgba(p.col, a)], [0.25, rgba(p.col, a * 0.72)], [0.6, rgba(p.col, a * 0.24)], [1, rgba(p.col, 0)]]); t.fillRect(X(p.x) - R, Y(p.y) - R, 2 * R, 2 * R); });
  if (L.under && L.under[1] > 0.01) { t.fillStyle = lg(t, 0, Y(0), 0, Y(-760), [[0, rgba(L.under[0], Math.min(1, L.under[1]))], [0.45, rgba(L.under[0], L.under[1] * 0.4)], [1, rgba(L.under[0], 0)]]); t.fillRect(0, 0, w, h); }
  g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); g.drawImage(A, 0, 0); g.globalCompositeOperation = "multiply"; g.drawImage(tmp, 0, 0); g.globalCompositeOperation = "destination-in"; g.drawImage(A, 0, 0);
  if (L.rim) { const [c, dx, dy] = L.rim; t.globalCompositeOperation = "copy"; t.drawImage(A, 0, 0); t.globalCompositeOperation = "source-in"; t.fillStyle = c; t.fillRect(0, 0, w, h); t.globalCompositeOperation = "destination-out"; t.drawImage(A, dx * sc, dy * sc); g.globalCompositeOperation = "screen"; g.globalAlpha = L.rimK ?? 0.9; g.drawImage(tmp, 0, 0); g.globalAlpha = 1; }
  g.globalCompositeOperation = "source-over";
};

export type FigOpt = { x: number; z: number; y?: number; sc?: number; flip?: boolean; seed?: number; ry?: number; back?: boolean; k?: number; held?: { L?: Held; R?: Held }; shadow?: number; name?: string };
export class Figure {
  card: THREE.Mesh; t: THREE.CanvasTexture; A: HTMLCanvasElement; B: HTMLCanvasElement; C: HTMLCanvasElement; sc: number; u: number; sk!: Skel; held: { L?: Held; R?: Held }; back: boolean; seed: number; sh: THREE.Mesh | null = null; tall: number;
  constructor(public S: Stage, public spec: Spec, public h: number, public o: FigOpt) {
    if (o.flip) this.spec = { ...spec, mirror: true }; this.sc = o.sc ?? 1; const w = Math.round(FW * this.sc), H = Math.round(FH * this.sc); this.A = canvas(w, H); this.B = canvas(w, H); this.C = canvas(w, H); this.t = tex(this.B); this.held = o.held ?? {}; this.back = !!o.back; this.seed = o.seed ?? 1;
    const k = skeleton(spec, base); this.tall = k.leg + k.tor + 180; this.u = h / this.tall; // metres per unit
    const geo = new THREE.PlaneGeometry(FW * this.u, FH * this.u); geo.translate((FW / 2 - OX) * this.u, (OY - FH / 2) * this.u, 0);
    const m = new THREE.MeshBasicMaterial({ map: this.t, transparent: true, alphaTest: 0.3, depthWrite: true, toneMapped: false, side: THREE.DoubleSide, fog: false }); m.color.setScalar(o.k ?? 1.2);
    this.card = new THREE.Mesh(geo, m); if (o.flip) this.card.scale.x = -1; this.at(o.x, o.y ?? 0, o.z); this.card.rotation.y = o.ry ?? 0; S.root.add(this.card);
    if (o.shadow !== 0) { this.sh = S.flat(ctex("shadow", shadowBlob), { w: h * 0.62, d: h * 0.2, x: o.x, z: o.z + 0.02, y: (o.y ?? 0) + 0.008, op: o.shadow ?? 0.85 }); this.sh.renderOrder = 40; }
    // framing probe (vve.py framing): face box with the hat, and the feet
    S.tracked.push({ name: o.name ?? `fig${S.tracked.length}`, obj: this.card, back: this.back, feet: () => this.world(0, 0), head: () => { if (!this.sk) this.sk = skeleton(this.spec, base); const [x, y] = this.sk.neck, q = this.sk.head, c = y - 80 * q, up = (!spec.hat || spec.hat === "hijab" ? 112 : spec.hat === "mitre" || spec.hat === "tophat" || spec.hat === "chef" ? 200 : 170) * q; return ([[-84 * q, -up], [84 * q, -up], [-84 * q, 90 * q], [84 * q, 90 * q]] as P2[]).map(([a, b]) => this.world(x + a, c + b)); } });
  }
  at(x: number, y: number, z: number) { this.card.position.set(x, y, z); this.card.renderOrder = 1000 + Math.round(z * 100); if (this.sh) this.sh.position.set(x, y + 0.008, z + 0.02); }
  draw(f: number, p: Pose, L: FLight) {
    const g = ctx(this.A), q = (f + this.seed * 37) % (74 + (this.seed % 5) * 11), blink = q < 2 ? 0.4 : q < 4 ? 0.05 : q < 6 ? 0.5 : 1;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.A.width, this.A.height); g.setTransform(this.sc, 0, 0, this.sc, OX * this.sc, OY * this.sc);
    this.sk = paintFigure(g, this.spec, p, f, { held: this.held, back: this.back, blink });
    const pts = [...(L.pts ?? [])]; (["L", "R"] as const).forEach((n) => { const h = this.held[n], c = this.handU(n); if (h?.kind === "candle" && this.lit > 0) pts.push({ x: c[0], y: c[1] - 100, r: 430, col: "#ffb060", k: 0.95 * this.lit }); if (h?.kind === "farol" && this.lit > 0) pts.push({ x: c[0], y: c[1] - 230, r: 420, col: h.col, k: 0.8 * this.lit }); });
    relight(this.B, this.A, this.C, { ...L, pts }, this.sc); this.t.needsUpdate = true;
  }
  lit = 1;
  handU(n: "L" | "R"): P2 { const a = n === "L" ? this.sk.L : this.sk.R; const ang = Math.atan2(a.t[1] - a.e[1], a.t[0] - a.e[0]), W = this.sk.W; return [a.t[0] + 14 * W * Math.cos(ang), a.t[1] + 14 * W * Math.sin(ang)]; }
  /** world position of a point given in figure units */
  world(x: number, y: number): V3 { const v = new THREE.Vector3(x * this.u, -y * this.u, 0.004); this.card.updateMatrixWorld(); v.applyMatrix4(this.card.matrixWorld); return [v.x, v.y, v.z]; }
  /** wick position of a held candle */
  wick(n: "L" | "R" = "R"): V3 { const [x, y] = this.handU(n), h = this.held[n]; return this.world(x, y + 10 - (h?.kind === "candle" ? h.h ?? 92 : 40)); }
}
/** still sprite of a figure for crowds (cached by key) */
export const figSprite = (key: string, S: Spec, p: Pose, L: FLight, o: { sc?: number; back?: boolean; held?: { L?: Held; R?: Held }; f?: number } = {}) => ctex("fig" + key, () => { const sc = o.sc ?? 0.4, w = Math.round(FW * sc), h = Math.round(FH * sc), A = canvas(w, h), B = canvas(w, h), C = canvas(w, h), g = ctx(A); g.setTransform(sc, 0, 0, sc, OX * sc, OY * sc); paintFigure(g, S, p, o.f ?? 0, { back: o.back, held: o.held }); relight(B, A, C, L, sc); return B; });
