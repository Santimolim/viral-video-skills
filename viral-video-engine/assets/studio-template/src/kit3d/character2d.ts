// Silhouette character matched to R10/R12: geometric rigid segments (tapered quads with angled joints), round bald
// head with ear + profile (nose, lips, chin), knee-length coat, chunky rounded shoes. Near-black body with a warm
// gradient toward the light, and a CRISP solid rim = an offset copy of the silhouette toward the light (no blur).
import { G, canvas, ctx, lg } from "./paint";

export type Pose = { mode: "walk" | "stand" | "carry" | "lower" | "surprise"; phase?: number; k?: number };
export const PERSON = { w: 600, h: 1120, footY: 1085, heightM: 1.78 };

type P = [number, number];
const add = (a: P, ang: number, L: number): P => [a[0] + Math.sin(ang) * L, a[1] + Math.cos(ang) * L];

/** tapered segment a->b, widths wa/wb, with a round joint cap at a */
const seg = (g: G, a: P, b: P, wa: number, wb: number, cap = true) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  g.beginPath();
  g.moveTo(a[0] + (nx * wa) / 2, a[1] + (ny * wa) / 2); g.lineTo(b[0] + (nx * wb) / 2, b[1] + (ny * wb) / 2);
  g.lineTo(b[0] - (nx * wb) / 2, b[1] - (ny * wb) / 2); g.lineTo(a[0] - (nx * wa) / 2, a[1] - (ny * wa) / 2); g.closePath(); g.fill();
  if (cap) { g.beginPath(); g.arc(a[0], a[1], wa / 2, 0, 7); g.fill(); }
};

const shapeOf = (p: Pose) => (g: G) => {
  const cx = 280, fy = PERSON.footY, ph = (p.phase ?? 0) * Math.PI * 2, k = p.k ?? 0;
  const walking = p.mode === "walk" || p.mode === "carry";
  const sw = walking ? 0.4 * Math.sin(ph) : 0;
  const lean = p.mode === "lower" ? 0.06 + k * 0.3 : p.mode === "surprise" ? -0.1 * k : walking ? 0.06 : 0.02;
  const THIGH = 228, SHIN = 215, SHOE = 44;
  // legs relative to hip (0,0)
  let l1: [number, number], l2: [number, number];
  if (p.mode === "lower") { l1 = [0.15 + k * 0.75, -0.15 - k * 0.45]; l2 = [-0.1 + k * 0.55, -0.25 - k * 0.5]; }
  else if (walking) {
    const b1 = 0.65 * Math.max(0, -Math.cos(ph)), b2 = 0.65 * Math.max(0, Math.cos(ph));
    l1 = [sw, sw - b1]; l2 = [-sw, -sw - b2];
  } else { l1 = [0.05, 0.0]; l2 = [-0.06, -0.02]; }
  const legDrop = (l: [number, number]) => Math.cos(l[0]) * THIGH + Math.cos(l[1]) * SHIN;
  const hipY = fy - SHOE + 4 - Math.max(legDrop(l1), legDrop(l2));
  const hip: P = [cx - (p.mode === "lower" ? k * 70 : 0), hipY + (walking ? Math.abs(Math.sin(ph)) * 4 : 0)];
  const leg = (l: [number, number]) => {
    const kn = add(hip, l[0], THIGH), an = add(kn, l[1], SHIN);
    seg(g, hip, kn, 100, 82); seg(g, kn, an, 82, 66);
    // chunky rounded shoe (bean), toe forward
    g.beginPath(); g.ellipse(an[0] + 34, an[1] + SHOE * 0.42, 70, SHOE * 0.7, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(an[0] - 6, an[1] + 8, 40, 30, 0, 0, 7); g.fill();
  };
  leg(l2); leg(l1);
  // torso + coat (knee length, flared)
  const up = (o: P, along: number, across: number): P => [o[0] + Math.sin(lean) * along + Math.cos(lean) * across, o[1] - Math.cos(lean) * along + Math.sin(lean) * across];
  const sh = up(hip, 330, 0);
  g.beginPath();
  const pts: P[] = [up(hip, -170, -112), up(hip, -170, 104), up(hip, 60, 82), up(hip, 250, 88), up(sh, 0, 74), up(sh, 16, 44), up(sh, 18, -56), up(sh, 0, -82), up(hip, 200, -92), up(hip, 40, -96)];
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
  // neck + head with profile
  const nk0 = up(sh, 6, 4), nk1 = up(sh, 64, 10);
  seg(g, nk0, nk1, 54, 46, false);
  const hc = up(sh, 122, 6), hx = hc[0], hy = hc[1];
  g.beginPath(); g.ellipse(hx, hy, 66, 72, lean, 0, 7); g.fill();
  g.beginPath(); g.ellipse(hx - 54, hy + 8, 15, 21, 0, 0, 7); g.fill(); // ear (back)
  g.beginPath(); // face profile: brow, nose, lips, chin
  g.moveTo(hx + 30, hy - 40); g.lineTo(hx + 58, hy - 14); g.lineTo(hx + 76, hy + 10); g.lineTo(hx + 58, hy + 18);
  g.lineTo(hx + 64, hy + 30); g.lineTo(hx + 56, hy + 40); g.lineTo(hx + 52, hy + 56); g.lineTo(hx + 20, hy + 66); g.lineTo(hx, hy); g.closePath(); g.fill();
  // arms
  const shJ = up(sh, -14, 4);
  const arm = (a1: number, a2: number) => { const el = add(shJ, a1 + lean, 200), wr = add(el, a2 + lean, 178); seg(g, shJ, el, 66, 54); seg(g, el, wr, 54, 46); g.beginPath(); g.ellipse(wr[0] + Math.sin(a2 + lean) * 16, wr[1] + Math.cos(a2 + lean) * 16, 28, 32, a2, 0, 7); g.fill(); };
  if (p.mode === "carry") { arm(0.5, 1.5); arm(0.62, 1.6); }
  else if (p.mode === "lower") { arm(0.25 + 0.2 * (1 - k), 0.5 + 0.9 * (1 - k)); arm(0.35 + 0.2 * (1 - k), 0.6 + 0.9 * (1 - k)); }
  else if (p.mode === "surprise") { arm(0.15 + 0.9 * k, 0.3 + 2.2 * k); arm(-0.1 - 0.7 * k, 0.2 - 1.6 * k); }
  else { arm(-sw * 0.85, -sw * 0.85 + 0.3); arm(sw * 0.85, sw * 0.85 + 0.3); }
};

export type Look = { body: [string, string]; rim: string; dir: [number, number]; width: number };
export const LOOKS: Record<"dusk" | "night", Look> = {
  dusk: { body: ["#4a2418", "#140806"], rim: "#FFD9A4", dir: [-0.55, -0.83], width: 11 },
  night: { body: ["#3a2a2a", "#0c0b12"], rim: "#FFD58C", dir: [0.8, -0.6], width: 10 },
};

/** crisp offset rim (R10): copy of the silhouette shifted toward the light, body drawn on top */
export const person = (p: Pose, light: "dusk" | "night") => {
  const L = LOOKS[light], { w, h } = PERSON, s = shapeOf(p);
  const out = canvas(w, h), g = ctx(out);
  g.save(); g.translate(L.dir[0] * L.width, L.dir[1] * L.width); g.fillStyle = L.rim; s(g); g.restore();
  const B = canvas(w, h), b = ctx(B);
  b.fillStyle = "#000"; s(b); b.globalCompositeOperation = "source-in";
  b.fillStyle = lg(b, w / 2 + L.dir[0] * w * 0.5, h / 2 + L.dir[1] * h * 0.5, w / 2 - L.dir[0] * w * 0.2, h / 2 - L.dir[1] * h * 0.2, [[0, L.body[0]], [1, L.body[1]]]);
  b.fillRect(0, 0, w, h);
  g.drawImage(B, 0, 0);
  return out;
};
