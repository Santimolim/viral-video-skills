// Canvas2D painting helpers for the "illustrated parable" look (R04 / R10 / R12 family):
// flat vector shapes, soft gradients, rim-lit silhouettes, glowing line icons, fine grain. No ink outlines.
import * as THREE from "three";

export type G = CanvasRenderingContext2D;
export const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
export const ctx = (c: HTMLCanvasElement) => c.getContext("2d", { willReadFrequently: false })!;
export const rng = (seed: number) => { let s = Math.floor(seed) % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

const memo = new Map<string, unknown>();
export const cached = <T,>(k: string, f: () => T): T => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k) as T; };

export const tex = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
  return t;
};
export const ctex = (k: string, f: () => HTMLCanvasElement) => cached("tex:" + k, () => tex(cached("cv:" + k, f)));

type Stops = [number, string][];
export const lg = (g: G, x0: number, y0: number, x1: number, y1: number, s: Stops) => { const r = g.createLinearGradient(x0, y0, x1, y1); s.forEach(([o, c]) => r.addColorStop(o, c)); return r; };
export const rg = (g: G, x: number, y: number, r0: number, r1: number, s: Stops, x1 = x, y1 = y) => { const r = g.createRadialGradient(x, y, r0, x1, y1, r1); s.forEach(([o, c]) => r.addColorStop(o, c)); return r; };
export const vlg = (g: G, y0: number, y1: number, cols: string[]) => lg(g, 0, y0, 0, y1, cols.map((c, i) => [i / Math.max(1, cols.length - 1), c] as [number, string]));

export const rr = (x: number, y: number, w: number, h: number, r: number | number[]) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
export const ell = (x: number, y: number, rx: number, ry: number) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); return p; };
export const poly = (pts: number[][], close = true) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (close) p.closePath(); return p; };

/** Fine monochrome grain on painted pixels (the references carry a subtle print texture). */
export const grain = (g: G, amt = 9, seed = 7) => {
  const { width: w, height: h } = g.canvas; const id = g.getImageData(0, 0, w, h); const d = id.data; const r = rng(seed);
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const n = (r() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(id, 0, 0);
};

/**
 * A volume part: gradient fill, soft inner edge darkening (form), light rim on the lit edge. dir = light direction
 * in canvas space (0,-1 = from above).
 */
export const part = (g: G, p: Path2D, fill: CanvasGradient | string, o: { rim?: string; rimW?: number; dark?: number; dir?: [number, number]; box?: [number, number, number, number] } = {}) => {
  g.fillStyle = fill; g.fill(p);
  g.save(); g.clip(p);
  const dk = o.dark ?? 0.3;
  if (dk > 0) { g.filter = "blur(16px)"; g.strokeStyle = `rgba(25,10,4,${dk})`; g.lineWidth = 46; g.stroke(p); g.filter = "none"; }
  if (o.rim) {
    const [x, y, w, h] = o.box ?? [0, 0, g.canvas.width, g.canvas.height];
    const [dx, dy] = o.dir ?? [0, -1];
    const cx = x + w / 2, cy = y + h / 2, R = Math.max(w, h) / 2;
    g.strokeStyle = lg(g, cx + dx * R, cy + dy * R, cx, cy, [[0, o.rim], [0.55, "rgba(0,0,0,0)"]]);
    g.lineWidth = o.rimW ?? 12; g.stroke(p);
  }
  g.restore();
};

/** Soft blurred shadow shape (ambient occlusion under/between parts). */
export const ao = (g: G, p: Path2D, a = 0.45, blur = 18) => { g.save(); g.filter = `blur(${blur}px)`; g.fillStyle = `rgba(20,8,2,${a})`; g.fill(p); g.restore(); };

/** Silhouette with an inner light rim on the side facing the light + a soft halo (R10/R12 people and trees). */
export const rimmed = (w: number, h: number, shape: (g: G) => void, o: { body: [string, string]; rim: string; dir: [number, number]; width: number; glow: number; glowA?: number }) => {
  const S = canvas(w, h), s = ctx(S);
  s.fillStyle = s.strokeStyle = "#000"; shape(s);
  s.globalCompositeOperation = "source-in";
  const [dx, dy] = o.dir;
  s.fillStyle = lg(s, w / 2 + (dx * w) / 2, h / 2 + (dy * h) / 2, w / 2 - (dx * w) / 2, h / 2 - (dy * h) / 2, [[0, o.body[0]], [1, o.body[1]]]);
  s.fillRect(0, 0, w, h);
  const R = canvas(w, h), r = ctx(R);
  r.fillStyle = r.strokeStyle = o.rim; shape(r);
  r.globalCompositeOperation = "destination-out"; r.translate(-dx * o.width, -dy * o.width);
  r.fillStyle = r.strokeStyle = "#000"; shape(r);
  const out = canvas(w, h), g = ctx(out);
  if (o.glow > 0) { g.filter = `blur(${o.glow}px)`; g.globalAlpha = o.glowA ?? 0.6; g.drawImage(R, 0, 0); g.filter = "none"; g.globalAlpha = 1; }
  g.drawImage(S, 0, 0); g.drawImage(R, 0, 0);
  return out;
};

/** Glowing line icon (R10 crown style): wide soft halo + crisp core stroke. */
export const neon = (w: number, h: number, draw: (g: G) => void, col: string, lw: number) => {
  const c = canvas(w, h), g = ctx(c);
  g.lineCap = g.lineJoin = "round";
  g.strokeStyle = g.fillStyle = col;
  g.save(); g.filter = `blur(${lw * 2.2}px)`; g.globalAlpha = 0.8; g.lineWidth = lw * 2.6; draw(g); g.restore();
  g.save(); g.filter = `blur(${lw * 0.6}px)`; g.lineWidth = lw * 1.4; draw(g); g.restore();
  g.strokeStyle = g.fillStyle = "#FFF6DD"; g.lineWidth = lw * 0.55; draw(g);
  return c;
};

export const glowSprite = () => cached("cv:glow", () => {
  const c = canvas(256, 256), g = ctx(c);
  g.fillStyle = rg(g, 128, 128, 0, 128, [[0, "rgba(255,255,255,1)"], [0.18, "rgba(255,255,255,.55)"], [0.45, "rgba(255,255,255,.14)"], [1, "rgba(255,255,255,0)"]]);
  g.fillRect(0, 0, 256, 256); return c;
});
export const dotSprite = () => cached("cv:dot", () => {
  const c = canvas(64, 64), g = ctx(c);
  g.fillStyle = rg(g, 32, 32, 0, 32, [[0, "rgba(255,255,255,1)"], [0.35, "rgba(255,255,255,.6)"], [1, "rgba(255,255,255,0)"]]);
  g.fillRect(0, 0, 64, 64); return c;
});
export const shadowBlob = () => cached("cv:shadow", () => {
  const c = canvas(256, 128), g = ctx(c);
  g.fillStyle = rg(g, 128, 64, 0, 128, [[0, "rgba(0,0,0,.85)"], [0.45, "rgba(0,0,0,.5)"], [1, "rgba(0,0,0,0)"]]);
  g.setTransform(1, 0, 0, 0.5, 0, 32); g.fillRect(0, 0, 256, 256); return c;
});
