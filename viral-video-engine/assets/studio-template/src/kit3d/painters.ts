// "La Lambada nació llorando" painters (paper-theatre language of objetos-calle/parable + sin-luna/lunar).
import { geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore json without types
import atlas from "world-atlas/countries-50m.json";
import { canvas, ctx, grain, lg, neon, poly, rg, rng, rr, vlg } from "./paint";

// ------------------------------------------------------------------ vinyl + turntable (lie flat)
export const vinyl = (label: [string, string], text: string, sub = "") => {
  const S = 1024, c = canvas(S, S), g = ctx(c), cx = S / 2, r = rng(3);
  g.fillStyle = rg(g, cx, cx, 0, 500, [[0, "#1c1a20"], [0.9, "#0d0c10"], [1, "#050407"]]); g.beginPath(); g.arc(cx, cx, 500, 0, 7); g.fill();
  for (let k = 190; k < 494; k += 3) { g.strokeStyle = `rgba(${r() < 0.5 ? "70,66,80" : "0,0,0"},${0.25 + r() * 0.3})`; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cx, k, 0, 7); g.stroke(); }
  [250, 330, 410].forEach((k) => { g.strokeStyle = "rgba(0,0,0,.8)"; g.lineWidth = 5; g.beginPath(); g.arc(cx, cx, k, 0, 7); g.stroke(); });
  g.strokeStyle = "rgba(120,110,130,.5)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cx, 498, 0, 7); g.stroke();
  g.fillStyle = rg(g, cx - 40, cx - 40, 10, 190, [[0, label[0]], [1, label[1]]]); g.beginPath(); g.arc(cx, cx, 180, 0, 7); g.fill();
  g.strokeStyle = "rgba(255,240,210,.55)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cx, 166, 0, 7); g.stroke();
  g.fillStyle = "#FFF6DD"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `800 ${text.length > 12 ? 30 : 40}px 'Segoe UI', Arial, sans-serif`; g.fillText(text, cx, cx - 82);
  if (sub) { g.font = "700 24px 'Segoe UI', Arial, sans-serif"; g.fillStyle = "rgba(255,246,221,.8)"; g.fillText(sub, cx, cx + 86); }
  g.fillStyle = "#0b0a0e"; g.beginPath(); g.arc(cx, cx, 14, 0, 7); g.fill();
  return c;
};
/** static glossy reflections on the record (additive, does not rotate) */
export const vinylSheen = () => {
  const S = 1024, c = canvas(S, S), g = ctx(c);
  g.save(); g.beginPath(); g.arc(S / 2, S / 2, 496, 0, 7); g.arc(S / 2, S / 2, 186, 0, 7, true); g.clip("evenodd");
  g.filter = "blur(18px)";
  g.fillStyle = "rgba(255,225,180,.55)"; g.fill(poly([[S / 2, S / 2], [S / 2 - 140, 0], [S / 2 - 40, 0]]));
  g.fillStyle = "rgba(255,200,150,.35)"; g.fill(poly([[S / 2, S / 2], [S / 2 + 160, S], [S / 2 + 60, S]]));
  g.restore();
  return c;
};
export const plinth = () => {
  const w = 1600, h = 1200, c = canvas(w, h), g = ctx(c), r = rng(5);
  g.fillStyle = vlg(g, 0, h, ["#5a2c14", "#3a1a0a", "#2a1206"]); g.fill(rr(0, 0, w, h, 60));
  for (let i = 0; i < 120; i++) { const y = r() * h; g.strokeStyle = `rgba(${r() < 0.5 ? "20,8,2" : "160,90,40"},${0.07 + r() * 0.08})`; g.lineWidth = 1 + r() * 4; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 80) g.lineTo(x, y + Math.sin(x * 0.005 + i) * 10); g.stroke(); }
  g.strokeStyle = "rgba(255,200,140,.45)"; g.lineWidth = 6; g.stroke(rr(8, 8, w - 16, h - 16, 54));
  g.fillStyle = rg(g, 620, 600, 400, 560, [[0, "#141217"], [0.92, "#2a2730"], [1, "#4a4652"]]); g.beginPath(); g.arc(620, 600, 540, 0, 7); g.fill(); // platter
  // knobs + speed buttons
  [[1380, 980], [1460, 980]].forEach(([x, y]) => { g.fillStyle = rg(g, x - 8, y - 8, 4, 40, [[0, "#f0d9a8"], [1, "#8a6a3a"]]); g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill(); });
  g.fillStyle = "#e8604c"; g.beginPath(); g.arc(1420, 860, 12, 0, 7); g.fill();
  grain(g, 8, 5);
  return c;
};
export const tonearm = () => {
  const w = 600, h = 1200, c = canvas(w, h), g = ctx(c);
  g.fillStyle = rg(g, 470, 160, 10, 110, [[0, "#e8e2d8"], [1, "#6a6670"]]); g.beginPath(); g.arc(470, 160, 100, 0, 7); g.fill();
  g.strokeStyle = lg(g, 470, 160, 200, 1000, [[0, "#f4efe6"], [1, "#9a96a0"]]); g.lineWidth = 26; g.lineCap = "round"; g.beginPath(); g.moveTo(470, 160); g.lineTo(420, 700); g.lineTo(230, 1010); g.stroke();
  g.fillStyle = "#2a2730"; g.save(); g.translate(220, 1040); g.rotate(0.5); g.fill(rr(-40, -60, 80, 130, 14)); g.restore();
  return c;
};

// ------------------------------------------------------------------ fiesta / radio / bus / lights
export const boombox = () => {
  const w = 1000, h = 640, c = canvas(w, h), g = ctx(c);
  g.strokeStyle = "#2a2028"; g.lineWidth = 26; g.beginPath(); g.moveTo(240, 140); g.quadraticCurveTo(500, -10, 760, 140); g.stroke();
  g.fillStyle = lg(g, 0, 120, 0, h, [[0, "#d8452e"], [0.5, "#a42c22"], [1, "#5a1410"]]); g.fill(rr(40, 130, w - 80, h - 150, 46));
  g.fillStyle = "rgba(255,220,180,.35)"; g.fillRect(70, 150, w - 140, 8);
  [[250, 420], [750, 420]].forEach(([x, y]) => {
    g.fillStyle = rg(g, x, y, 10, 150, [[0, "#3a3036"], [0.7, "#141014"], [1, "#2a2026"]]); g.beginPath(); g.arc(x, y, 150, 0, 7); g.fill();
    g.strokeStyle = "rgba(255,200,150,.5)"; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 150, 0, 7); g.stroke();
    g.fillStyle = rg(g, x - 10, y - 10, 2, 50, [[0, "#6a5a60"], [1, "#1a1418"]]); g.beginPath(); g.arc(x, y, 48, 0, 7); g.fill();
  });
  g.fillStyle = "#1a1418"; g.fill(rr(390, 230, 220, 110, 14));
  g.fillStyle = "#ffcf6b"; g.fill(rr(405, 245, 190, 40, 8)); g.fillStyle = "#3a2010"; g.font = "800 28px 'Segoe UI'"; g.textAlign = "center"; g.fillText("FM 89.5", 500, 274);
  for (let i = 0; i < 5; i++) { g.fillStyle = "#f0d9a8"; g.fillRect(410 + i * 38, 300, 26, 22); }
  grain(g, 8, 8);
  return c;
};
export const bus = () => {
  const w = 1600, h = 700, c = canvas(w, h), g = ctx(c);
  g.fillStyle = lg(g, 0, 60, 0, 600, [[0, "#2a1a3a"], [1, "#100a18"]]); g.fill(rr(40, 60, w - 80, 520, 70));
  g.fillStyle = "#f2b33d"; g.fillRect(40, 400, w - 80, 26);
  for (let i = 0; i < 7; i++) { g.fillStyle = rg(g, 220 + i * 190, 230, 10, 120, [[0, "#ffe7b0"], [1, "#f2a040"]]); g.fill(rr(150 + i * 190, 140, 150, 170, 18)); }
  [[330, 600], [1270, 600]].forEach(([x, y]) => { g.fillStyle = "#0a0810"; g.beginPath(); g.arc(x, y, 92, 0, 7); g.fill(); g.fillStyle = "#6a6070"; g.beginPath(); g.arc(x, y, 36, 0, 7); g.fill(); });
  g.fillStyle = rg(g, 1530, 470, 2, 60, [[0, "rgba(255,240,200,1)"], [1, "rgba(255,220,150,0)"]]); g.fillRect(1470, 410, 120, 120);
  return c;
};
export const stringLights = (seed: number, cols: string[]) => {
  const w = 2048, h = 512, c = canvas(w, h), g = ctx(c), r = rng(seed);
  g.strokeStyle = "rgba(20,10,20,.9)"; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 60); g.quadraticCurveTo(w / 2, 420, w, 60); g.stroke();
  for (let i = 1; i < 22; i++) {
    const t = i / 22, x = t * w, y = (1 - t) * (1 - t) * 60 + 2 * (1 - t) * t * 420 + t * t * 60 + 18, col = cols[Math.floor(r() * cols.length)];
    g.fillStyle = rg(g, x, y, 0, 46, [[0, "rgba(255,255,240,1)"], [0.25, col], [1, "rgba(0,0,0,0)"]]); g.fillRect(x - 46, y - 46, 92, 92);
  }
  return c;
};
export const palm = (seed: number) => {
  const w = 900, h = 1600, c = canvas(w, h), g = ctx(c), r = rng(seed);
  g.strokeStyle = "#140a10"; g.lineCap = "round"; g.lineWidth = 46; g.beginPath(); g.moveTo(420, 1600); g.quadraticCurveTo(380, 900, 520, 340); g.stroke();
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI + (i / 8) * Math.PI + (r() - 0.5) * 0.3, L = 300 + r() * 120;
    g.fillStyle = "#140a10"; g.beginPath(); g.moveTo(520, 340);
    const ex = 520 + Math.cos(a) * L, ey = 340 + Math.sin(a) * L * 0.6 + L * 0.35;
    g.quadraticCurveTo(520 + Math.cos(a) * L * 0.5, 340 + Math.sin(a) * L * 0.6 - 60, ex, ey); g.quadraticCurveTo(520 + Math.cos(a) * L * 0.5, 340 + Math.sin(a) * L * 0.4, 520, 360); g.fill();
  }
  return c;
};

// ------------------------------------------------------------------ cassette
export const cassette = () => {
  const w = 1400, h = 900, c = canvas(w, h), g = ctx(c);
  g.fillStyle = lg(g, 0, 0, 0, h, [[0, "#3a3440"], [1, "#16131a"]]); g.fill(rr(20, 20, w - 40, h - 40, 50));
  g.fillStyle = lg(g, 0, 80, 0, 520, [[0, "#f4e9d8"], [1, "#d9c7a6"]]); g.fill(rr(110, 90, w - 220, 470, 26));
  g.fillStyle = "#e8604c"; g.fillRect(110, 150, w - 220, 26); g.fillStyle = "#f2b33d"; g.fillRect(110, 180, w - 220, 14);
  g.fillStyle = "#3b2610"; g.font = "700 54px 'Segoe UI', Arial"; g.textAlign = "left"; g.fillText("MIX 1989 ▸ 1981", 150, 270);
  g.fillStyle = "#1a161e"; g.fill(rr(300, 330, 800, 190, 95));
  g.fillStyle = "rgba(90,60,40,.9)"; g.fill(rr(520, 370, 360, 110, 10));
  g.fillStyle = "#0e0c10"; g.fill(poly([[330, h - 20], [400, 700], [1000, 700], [1070, h - 20]]));
  return c;
};
export const reel = () => {
  const S = 512, c = canvas(S, S), g = ctx(c);
  g.fillStyle = "#f4efe6"; g.beginPath(); g.arc(256, 256, 120, 0, 7); g.fill();
  g.fillStyle = "#1a161e"; for (let i = 0; i < 6; i++) { g.save(); g.translate(256, 256); g.rotate((i / 6) * Math.PI * 2); g.fillRect(-14, 70, 28, 50); g.restore(); }
  g.beginPath(); g.arc(256, 256, 44, 0, 7); g.fill();
  return c;
};

// ------------------------------------------------------------------ Andes
export const andesSky = (mode: "dawn" | "sunset") => {
  const w = 1024, h = 2048, c = canvas(w, h), g = ctx(c), r = rng(mode === "dawn" ? 3 : 4);
  g.fillStyle = vlg(g, 0, h, mode === "dawn" ? ["#0c1838", "#1c3266", "#3c5a9a", "#8a9cc8", "#f0c8a8", "#ffd9b0"] : ["#2a0e14", "#6e1e2a", "#b8443a", "#e8804c", "#f8b860", "#ffe0a0"]);
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < (mode === "dawn" ? 500 : 120); i++) { const y = r() * h * 0.45; g.fillStyle = `rgba(255,255,255,${(0.2 + r() * 0.6) * (1 - y / (h * 0.45))})`; g.beginPath(); g.arc(r() * w, y, 0.6 + r() * 1.4, 0, 7); g.fill(); }
  for (let i = 0; i < 14; i++) { const x = r() * w, y = h * (0.45 + r() * 0.25), rx = 120 + r() * 260; g.fillStyle = rg(g, x, y, 0, rx, [[0, mode === "dawn" ? "rgba(255,220,210,.18)" : "rgba(255,210,150,.22)"], [1, "rgba(255,220,200,0)"]]); g.save(); g.translate(x, y); g.scale(1, 0.18); g.beginPath(); g.arc(0, 0, rx, 0, 7); g.restore(); g.fill(); }
  grain(g, 5, 9);
  return c;
};
export const mountains = (seed: number, body: [string, string], snow: string, rim: string, peaks = 5) => {
  const w = 2048, h = 900, c = canvas(w, h), g = ctx(c), r = rng(seed);
  const pts: number[][] = [[0, h * 0.75]];
  for (let i = 0; i < peaks; i++) {
    const x0 = ((i + 0.15 + r() * 0.3) / peaks) * w, top = 60 + r() * 260;
    pts.push([x0 - 120 - r() * 80, 380 + r() * 160], [x0 - 30, top + 60], [x0, top], [x0 + 50, top + 70], [x0 + 140 + r() * 80, 400 + r() * 140]);
  }
  pts.push([w, h * 0.7], [w, h], [0, h]);
  const p = poly(pts);
  g.fillStyle = lg(g, 0, 0, 0, h, [[0, body[0]], [1, body[1]]]); g.fill(p);
  g.save(); g.clip(p);
  // snow caps: everything above y = snowline
  g.fillStyle = snow; g.globalAlpha = 0.95; g.fillRect(0, 0, w, 210 + r() * 40);
  g.globalAlpha = 1;
  // lit faces: right-hand flank of every peak a bit lighter
  g.fillStyle = lg(g, 0, 0, w, 0, [[0, "rgba(255,255,255,0)"], [0.5, "rgba(255,255,255,.06)"], [1, "rgba(0,0,0,.12)"]]); g.fillRect(0, 0, w, h);
  g.restore();
  g.strokeStyle = rim; g.lineWidth = 4; g.beginPath(); pts.slice(0, -3).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  grain(g, 6, seed);
  return c;
};
export const village = (mode: "dawn" | "sunset") => {
  const w = 2048, h = 520, c = canvas(w, h), g = ctx(c), r = rng(12);
  g.fillStyle = mode === "dawn" ? "#141c34" : "#2a0e14"; g.fillRect(0, 420, w, 100);
  let x = 30;
  while (x < w - 120) {
    const bw = 110 + r() * 120, bh = 90 + r() * 70, y = 430 - bh;
    g.fillStyle = mode === "dawn" ? "#1c2442" : "#3a1418"; g.fillRect(x, y, bw, bh + 10);
    g.fillStyle = mode === "dawn" ? "#3a2a3a" : "#6e1e2a"; g.fill(poly([[x - 12, y + 6], [x + bw / 2, y - 40], [x + bw + 12, y + 6]]));
    if (r() < 0.7) { g.fillStyle = "#ffcf7a"; g.fillRect(x + bw * 0.3, y + bh * 0.35, 18, 22); }
    if (r() < 0.25) { g.fillStyle = mode === "dawn" ? "#1c2442" : "#3a1418"; g.fillRect(x + bw - 30, y - 60, 16, 50); }
    x += bw + 10 + r() * 40;
  }
  // church
  const cx = w * 0.55; g.fillStyle = mode === "dawn" ? "#222c4e" : "#4a1a20"; g.fillRect(cx, 190, 120, 240); g.fill(poly([[cx - 10, 195], [cx + 60, 120], [cx + 130, 195]])); g.fillRect(cx + 50, 80, 20, 50); g.fillRect(cx + 38, 96, 44, 12);
  g.fillStyle = "#ffcf7a"; g.fill(rr(cx + 44, 250, 32, 50, 16));
  return c;
};
export const condor = () => {
  const w = 800, h = 300, c = canvas(w, h), g = ctx(c);
  g.fillStyle = "#0c0a12";
  g.beginPath(); g.moveTo(400, 150); g.quadraticCurveTo(250, 60, 20, 120); g.lineTo(60, 135); g.lineTo(40, 150); g.lineTo(90, 155); g.lineTo(80, 172); g.quadraticCurveTo(260, 150, 400, 175);
  g.quadraticCurveTo(540, 150, 720, 172); g.lineTo(710, 155); g.lineTo(760, 150); g.lineTo(740, 135); g.lineTo(780, 120); g.quadraticCurveTo(550, 60, 400, 150); g.fill();
  g.beginPath(); g.ellipse(400, 165, 40, 20, 0, 0, 7); g.fill(); g.beginPath(); g.arc(400, 140, 14, 0, 7); g.fill();
  g.fillStyle = "#f4efe6"; g.beginPath(); g.ellipse(400, 152, 20, 6, 0, 0, 7); g.fill();
  return c;
};
export const mist = () => { const c = canvas(1024, 256), g = ctx(c); g.fillStyle = rg(g, 512, 128, 0, 512, [[0, "rgba(255,255,255,.55)"], [1, "rgba(255,255,255,0)"]]); g.setTransform(1, 0, 0, 0.25, 0, 96); g.fillRect(0, -400, 1024, 1024); return c; };
export const rock = (mode: "dawn" | "sunset") => {
  const w = 1200, h = 600, c = canvas(w, h), g = ctx(c);
  const p = poly([[0, h], [80, 300], [300, 180], [600, 140], [900, 200], [1120, 330], [w, h]]);
  g.fillStyle = lg(g, 0, 140, 0, h, mode === "dawn" ? [[0, "#2a3456"], [1, "#0e1226"]] : [[0, "#4a1a1c"], [1, "#1a0b10"]]); g.fill(p);
  g.strokeStyle = mode === "dawn" ? "rgba(200,210,255,.5)" : "rgba(255,190,120,.7)"; g.lineWidth = 6; g.beginPath(); g.moveTo(80, 300); g.lineTo(300, 180); g.lineTo(600, 140); g.lineTo(900, 200); g.lineTo(1120, 330); g.stroke();
  return c;
};
export const charango = () => {
  const w = 700, h = 260, c = canvas(w, h), g = ctx(c);
  g.fillStyle = lg(g, 0, 40, 0, 220, [[0, "#e8a050"], [1, "#7a3a14"]]); g.beginPath(); g.ellipse(170, 130, 150, 100, 0, 0, 7); g.fill();
  g.fillStyle = "#2a1206"; g.beginPath(); g.arc(200, 130, 34, 0, 7); g.fill();
  g.fillStyle = "#4a2410"; g.fill(rr(300, 112, 330, 36, 10)); g.fill(rr(610, 98, 80, 64, 14));
  g.strokeStyle = "rgba(255,246,221,.8)"; g.lineWidth = 2; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(80, 118 + i * 6); g.lineTo(650, 118 + i * 6); g.stroke(); }
  return c;
};

// ------------------------------------------------------------------ map of South America (lies flat)
export const MAP = { w: 2048, h: 2048 };
export const saMap = () => {
  const { w, h } = MAP, c = canvas(w, h), g = ctx(c), r = rng(2);
  g.fillStyle = vlg(g, 0, h, ["#0b3550", "#0a2c46", "#08223a"]); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(120,190,230,${0.04 + r() * 0.06})`; g.lineWidth = 2; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + r() * 60, y); g.stroke(); }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const topo = atlas as any; const cs = (feature(topo, topo.objects.countries) as any).features as any[];
  const proj = mapProj(); const path = geoPath(proj, g);
  const HI: Record<string, string> = { "068": "#2fa59a", "604": "#e8604c", "076": "#f2b33d" };
  g.save(); g.filter = "blur(14px)"; g.fillStyle = "rgba(0,0,0,.55)"; g.translate(10, 18); cs.forEach((f) => { g.beginPath(); path(f); g.fill(); }); g.restore();
  cs.forEach((f) => {
    g.beginPath(); path(f);
    g.fillStyle = HI[f.id] ? HI[f.id] : "#4a3a3c"; g.fill();
    g.strokeStyle = "rgba(255,240,210,.35)"; g.lineWidth = 2; g.stroke();
  });
  // Andes ridge highlight
  g.save(); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 10; g.filter = "blur(4px)"; g.beginPath();
  [[-78, 2], [-77, -8], [-72, -15], [-68, -20], [-69, -28], [-70, -36], [-72, -45]].forEach(([lo, la], i) => { const [x, y] = proj([lo, la])!; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.restore();
  grain(g, 6, 3);
  return c;
};
export const mapProj = () => geoMercator().center([-62, -18]).scale(1900).translate([MAP.w / 2, MAP.h / 2]);
export const PLACES: Record<string, [number, number]> = { lapaz: [-68.15, -16.5], lima: [-77.04, -12.05], bahia: [-39.06, -16.45], porto: [-39.06, -16.45] };

// ------------------------------------------------------------------ court
export const gavel = () => {
  const w = 900, h = 500, c = canvas(w, h), g = ctx(c);
  g.fillStyle = lg(g, 0, 120, 0, 380, [[0, "#c88a52"], [0.5, "#7a4220"], [1, "#3a1a0a"]]); g.fill(rr(60, 120, 360, 200, 40));
  g.fillStyle = "#f2b33d"; g.fillRect(110, 120, 22, 200); g.fillRect(350, 120, 22, 200);
  g.fillStyle = lg(g, 0, 190, 0, 260, [[0, "#b07040"], [1, "#4a2410"]]); g.fill(rr(400, 195, 470, 50, 25));
  g.fillStyle = "rgba(255,230,190,.45)"; g.fillRect(80, 132, 320, 10);
  return c;
};
export const block = () => { const c = canvas(600, 220), g = ctx(c); g.fillStyle = lg(g, 0, 0, 0, 220, [[0, "#a86a3a"], [1, "#3a1a0a"]]); g.fill(rr(40, 40, 520, 160, 30)); g.fillStyle = "rgba(255,220,170,.4)"; g.fillRect(70, 52, 460, 8); return c; };
export const documentTex = (stamp: boolean) => {
  const w = 800, h = 1040, c = canvas(w, h), g = ctx(c), r = rng(4);
  g.fillStyle = lg(g, 0, 0, w, h, [[0, "#fbf1de"], [1, "#e2cfa8"]]); g.fillRect(0, 0, w, h);
  g.fillStyle = "#3b2610"; g.font = "700 48px Georgia, serif"; g.textAlign = "center"; g.fillText("DEMANDA", w / 2, 120);
  g.font = "400 26px Georgia, serif"; g.fillText("Los Kjarkas  vs.  «Lambada»", w / 2, 175);
  for (let i = 0; i < 16; i++) { g.fillStyle = "rgba(60,40,20,.35)"; g.fillRect(80, 240 + i * 42, 640 * (0.6 + r() * 0.4), 10); }
  if (stamp) { g.save(); g.translate(w / 2, 820); g.rotate(-0.18); g.strokeStyle = "#c0302a"; g.lineWidth = 12; g.strokeRect(-260, -80, 520, 160); g.fillStyle = "#c0302a"; g.font = "900 96px 'Segoe UI', Arial"; g.fillText("GANADA", 0, 34); g.restore(); }
  grain(g, 10, 6);
  return c;
};

// ------------------------------------------------------------------ icons
export const iconNote = () => neon(512, 512, (g) => { g.beginPath(); g.moveTo(200, 380); g.lineTo(200, 120); g.lineTo(380, 90); g.lineTo(380, 340); g.stroke(); g.beginPath(); g.ellipse(160, 385, 44, 34, -0.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(340, 345, 44, 34, -0.3, 0, 7); g.fill(); }, "#FFC86B", 14);
export const iconTear = () => neon(512, 512, (g) => { g.beginPath(); g.moveTo(256, 80); g.bezierCurveTo(330, 200, 380, 260, 380, 320); g.arc(256, 320, 124, 0, Math.PI); g.bezierCurveTo(132, 260, 182, 200, 256, 80); g.stroke(); }, "#7FC8FF", 16);
export const iconSun = () => neon(512, 512, (g) => { g.beginPath(); g.arc(256, 256, 90, 0, 7); g.stroke(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.beginPath(); g.moveTo(256 + Math.cos(a) * 130, 256 + Math.sin(a) * 130); g.lineTo(256 + Math.cos(a) * 180, 256 + Math.sin(a) * 180); g.stroke(); } }, "#FFB45C", 14);
export const iconSpeed = () => neon(512, 512, (g) => { [[90, 170, 330], [60, 256, 380], [90, 342, 330]].forEach(([x0, y, x1]) => { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }); g.beginPath(); g.moveTo(360, 150); g.lineTo(460, 256); g.lineTo(360, 362); g.stroke(); }, "#FF8A5C", 16);
