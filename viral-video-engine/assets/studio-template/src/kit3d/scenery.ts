// Backgrounds, street furniture, people silhouettes, glowing icons and plaques.
import { geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore json without types
import atlas from "world-atlas/countries-50m.json";
import { G, canvas, ctx, ell, grain, lg, neon, poly, rg, rimmed, rng, rr, vlg } from "./paint";

// ------------------------------------------------------------------ skies
export const nightSky = () => {
  const w = 1024, h = 2048, c = canvas(w, h), g = ctx(c), r = rng(41);
  g.fillStyle = vlg(g, 0, h, ["#060a1c", "#0d1640", "#1b2a5e", "#2f3d72", "#46527f"]); g.fillRect(0, 0, w, h);
  // milky way band (diagonal), soft blobs + dark dust lanes
  for (let i = 0; i < 520; i++) {
    const t = r(), x = w * (0.95 - t * 0.9) + (r() - 0.5) * 260, y = h * (0.02 + t * 0.5) + (r() - 0.5) * 220, R = 30 + r() * 110;
    const col = r() < 0.5 ? "170,160,230" : r() < 0.6 ? "230,200,240" : "140,170,240";
    g.fillStyle = rg(g, x, y, 0, R, [[0, `rgba(${col},${0.05 + r() * 0.05})`], [1, `rgba(${col},0)`]]); g.fillRect(x - R, y - R, R * 2, R * 2);
  }
  for (let i = 0; i < 90; i++) {
    const t = r(), x = w * (0.95 - t * 0.9) + (r() - 0.5) * 120, y = h * (0.02 + t * 0.5) + (r() - 0.5) * 90, R = 20 + r() * 60;
    g.fillStyle = rg(g, x, y, 0, R, [[0, "rgba(6,8,24,.22)"], [1, "rgba(6,8,24,0)"]]); g.fillRect(x - R, y - R, R * 2, R * 2);
  }
  for (let i = 0; i < 2600; i++) {
    const x = r() * w, y = r() * h * 0.85, a = (0.25 + r() * 0.75) * (1 - y / (h * 0.95)), s = r() < 0.92 ? 0.6 + r() * 0.9 : 1.4 + r() * 1.2;
    g.fillStyle = `rgba(${230 + r() * 25},${230 + r() * 25},255,${a})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
  }
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h * 0.6, L = 8 + r() * 16;
    g.fillStyle = rg(g, x, y, 0, L, [[0, "rgba(255,255,255,.9)"], [1, "rgba(200,210,255,0)"]]); g.fillRect(x - L, y - L, L * 2, L * 2);
    g.strokeStyle = "rgba(220,230,255,.55)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - L * 1.6, y); g.lineTo(x + L * 1.6, y); g.moveTo(x, y - L * 1.6); g.lineTo(x, y + L * 1.6); g.stroke();
  }
  grain(g, 7, 41);
  return c;
};

export const duskSky = () => {
  const w = 1024, h = 2048, c = canvas(w, h), g = ctx(c), r = rng(9);
  g.fillStyle = vlg(g, 0, h, ["#6a1838", "#b42f42", "#e8553a", "#ff8c45", "#ffc060"]); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { const y = h * (0.15 + r() * 0.45), x = r() * w, L = 120 + r() * 300; g.fillStyle = `rgba(255,190,150,${0.03 + r() * 0.05})`; g.fill(rr(x - L / 2, y, L, 6 + r() * 14, 10)); }
  grain(g, 7, 9);
  return c;
};

/** big low sun disc (drawn as its own layer so it can bloom) */
export const sunDisc = () => {
  const c = canvas(1024, 1024), g = ctx(c);
  g.fillStyle = rg(g, 512, 512, 0, 512, [[0, "rgba(255,246,200,1)"], [0.3, "rgba(255,236,160,1)"], [0.372, "rgba(255,222,130,1)"], [0.378, "rgba(255,170,100,.42)"], [0.55, "rgba(255,140,90,.16)"], [1, "rgba(255,120,80,0)"]]);
  g.fillRect(0, 0, 1024, 1024);
  return c;
};

// ------------------------------------------------------------------ houses
type HouseOpt = { mode: "night" | "dusk" | "far"; seed: number; n: number };
/** a row of Canadian suburban houses, gables + porches + chimneys; lit windows */
export const houseRow = (o: HouseOpt) => {
  const w = 4096, h = 1100, c = canvas(w, h), g = ctx(c), r = rng(o.seed);
  const night = ["#3a1c2c", "#12303c", "#4a2016", "#1a2444", "#3a2a18", "#162a3a"];
  const dusk = o.mode === "far" ? "#7a3352" : "#3a1730";
  let x = 40;
  for (let i = 0; i < o.n; i++) {
    const hw = 520 + r() * 260, wallH = 380 + r() * 170, roofH = 170 + r() * 110, base = h - 10;
    const col = o.mode === "night" ? night[Math.floor(r() * night.length)] : dusk;
    const top = base - wallH;
    // chimney
    const chx = x + hw * (0.15 + r() * 0.6);
    g.fillStyle = o.mode === "night" ? "#2a2433" : dusk; g.fillRect(chx, top - roofH * 0.9, 46, roofH * 0.9);
    // walls
    g.fillStyle = col; g.fillRect(x, top, hw, wallH);
    if (o.mode === "night") {
      g.fillStyle = lg(g, x, top, x + hw, base, [[0, "rgba(120,150,255,.06)"], [1, "rgba(0,0,15,.55)"]]); g.fillRect(x, top, hw, wallH);
      g.fillStyle = "rgba(0,0,0,.08)"; for (let y = top + 22; y < base; y += 26) g.fillRect(x, y, hw, 2);
    }
    // roof
    const ov = 30;
    g.fillStyle = o.mode === "night" ? "#1d1a28" : dusk;
    g.fill(poly([[x - ov, top + 6], [x + hw / 2, top - roofH], [x + hw + ov, top + 6]]));
    if (o.mode === "night") { g.strokeStyle = "rgba(170,180,230,.35)"; g.lineWidth = 5; g.beginPath(); g.moveTo(x - ov, top + 6); g.lineTo(x + hw / 2, top - roofH); g.stroke(); }
    // windows
    const lit = (k: number) => o.mode !== "far" && r() < k;
    const win = (wx: number, wy: number, ww: number, wh: number) => {
      if (lit(o.mode === "night" ? 0.6 : 0.5)) {
        g.fillStyle = rg(g, wx + ww / 2, wy + wh / 2, 2, ww, [[0, "#FFE7A8"], [0.6, "#FFC163"], [1, "#E58B3A"]]); g.fillRect(wx, wy, ww, wh);
        g.save(); g.filter = "blur(18px)"; g.fillStyle = "rgba(255,190,90,.35)"; g.fillRect(wx - 14, wy - 14, ww + 28, wh + 28); g.restore();
      } else if (o.mode === "night") { g.fillStyle = "#151b30"; g.fillRect(wx, wy, ww, wh); g.fillStyle = "rgba(150,170,230,.15)"; g.fill(poly([[wx, wy + wh], [wx + ww * 0.6, wy], [wx + ww, wy], [wx + ww * 0.3, wy + wh]])); }
      else return;
      g.fillStyle = o.mode === "night" ? "#2a2430" : dusk; g.fillRect(wx + ww / 2 - 4, wy, 8, wh); g.fillRect(wx, wy + wh / 2 - 4, ww, 8);
      if (o.mode === "night") { g.fillStyle = "rgba(230,225,235,.5)"; g.fillRect(wx - 8, wy + wh, ww + 16, 10); }
    };
    const ww = 90, wh = 120;
    win(x + hw * 0.18, top + wallH * 0.18, ww, wh); win(x + hw * 0.62, top + wallH * 0.18, ww, wh);
    win(x + hw * 0.5 - 40, top - roofH * 0.55, 80, 90);
    // porch + door
    const dx = x + hw * (0.12 + r() * 0.5);
    g.fillStyle = o.mode === "night" ? "#2b2030" : dusk; g.fillRect(dx - 30, base - 230, 160, 230);
    if (o.mode === "night") { g.fillStyle = "#1c1824"; g.fillRect(dx, base - 200, 100, 200); g.fillStyle = "#e9c46a"; g.fillRect(dx + 80, base - 100, 10, 10); }
    if (o.mode !== "far" && r() < 0.6) { g.save(); g.filter = "blur(12px)"; g.fillStyle = "rgba(255,200,110,.55)"; g.fill(ell(dx + 50, base - 235, 40, 26)); g.restore(); g.fillStyle = "#FFE2A0"; g.fill(ell(dx + 50, base - 238, 8, 8)); }
    x += hw + 140 + r() * 180;
    if (x > w - 500) break;
  }
  grain(g, 7, o.seed);
  return c;
};

// ------------------------------------------------------------------ trees / bushes
/** maple tree silhouette with a leafy edge; night = cool body + warm lamp rim, dusk = flat dark */
export const mapleTree = (mode: "night" | "dusk", seed = 3) => {
  const w = 1400, h = 1700, r = rng(seed);
  const leaves: number[][] = [];
  for (let i = 0; i < 260; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); leaves.push([700 + Math.cos(a) * d * 520, 640 + Math.sin(a) * d * 430, 40 + r() * 70]); }
  const edge: number[][] = [];
  for (let i = 0; i < 160; i++) { const a = (i / 160) * Math.PI * 2 + r() * 0.03, x = 700 + Math.cos(a) * (560 + r() * 30), y = 640 + Math.sin(a) * (470 + r() * 30); if (y <= 1000) edge.push([x, y, 14 + r() * 18]); }
  const shape = (g: G) => {
    g.lineCap = "round"; g.lineWidth = 70; g.beginPath(); g.moveTo(700, 1690); g.quadraticCurveTo(690, 1300, 700, 1000); g.stroke();
    g.lineWidth = 28; [[700, 1150, 470, 860], [700, 1080, 930, 820], [700, 1000, 640, 700]].forEach(([a, b, x, y]) => { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + x) / 2 + 40, (b + y) / 2, x, y); g.stroke(); });
    leaves.forEach(([x, y, s]) => { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); });
    edge.forEach(([x, y, s]) => { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); });
  };
  if (mode === "dusk") return rimmed(w, h, shape, { body: ["#24091a", "#12040c"], rim: "rgba(255,170,100,.7)", dir: [0.3, -1], width: 4, glow: 0 });
  return rimmed(w, h, shape, { body: ["#111a2e", "#060910"], rim: "rgba(140,160,220,.3)", dir: [0.5, -1], width: 3, glow: 0 });
};

export const bushes = (mode: "night" | "dusk", seed = 5) => {
  const w = 1600, h = 300, r = rng(seed);
  const bs = Array.from({ length: 70 }, () => [r() * w, 40 + r() * 70]);
  const shape = (g: G) => { bs.forEach(([x, s]) => { g.beginPath(); g.arc(x, h - s * 0.6, s, 0, 7); g.fill(); }); g.fillRect(0, h - 40, w, 40); };
  return mode === "night"
    ? rimmed(w, h, shape, { body: ["#0d1322", "#05070d"], rim: "rgba(120,140,190,.25)", dir: [0.3, -1], width: 3, glow: 0 })
    : rimmed(w, h, shape, { body: ["#1a0812", "#0c0408"], rim: "rgba(255,150,90,.45)", dir: [0.3, -1], width: 3, glow: 0 });
};

// ------------------------------------------------------------------ hills (dusk)
export const hill = (col: string, seed: number, amp: number, grass = false) => {
  const w = 2048, h = 700, c = canvas(w, h), g = ctx(c), r = rng(seed);
  const pts: number[][] = [];
  for (let i = 0; i <= 32; i++) { const x = (i / 32) * w; pts.push([x, 220 + Math.sin(i * 0.4 + seed) * amp + Math.sin(i * 1.3 + seed * 2) * amp * 0.3]); }
  g.fillStyle = col; g.fill(poly([...pts, [w, h], [0, h]]));
  if (grass) {
    g.strokeStyle = col; g.lineWidth = 3;
    for (let i = 0; i < 500; i++) { const x = r() * w, k = Math.min(31, Math.floor((x / w) * 32)), y = pts[k][1] + ((pts[k + 1][1] - pts[k][1]) * ((x / w) * 32 - k)); g.beginPath(); g.moveTo(x, y + 4); g.quadraticCurveTo(x + (r() - 0.5) * 10, y - 20 - r() * 26, x + (r() - 0.5) * 24, y - 30 - r() * 34); g.stroke(); }
    g.strokeStyle = "rgba(255,170,100,.65)"; g.lineWidth = 4; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  }
  grain(g, 6, seed);
  return c;
};

// ------------------------------------------------------------------ ground (night street), x in [-24,24] z in [-16,10]
export const GROUND = { x0: -24, x1: 24, z0: -16, z1: 10, curb: 0.25, walk0: -2.6 };
export const streetGround = (mode: "night" | "dusk") => {
  const w = 2048, h = 1110, c = canvas(w, h), g = ctx(c), r = rng(77);
  const zy = (z: number) => ((z - GROUND.z0) / (GROUND.z1 - GROUND.z0)) * h;
  const N = mode === "night";
  g.fillStyle = N ? "#0a0e19" : "#341218"; g.fillRect(0, 0, w, h);
  // lawn
  g.fillStyle = N ? "#070d0c" : "#2a0e16"; g.fillRect(0, 0, w, zy(GROUND.walk0));
  // sidewalk slabs
  const y0 = zy(GROUND.walk0), y1 = zy(GROUND.curb);
  g.fillStyle = N ? "#181d2c" : "#46182a"; g.fillRect(0, y0, w, y1 - y0);
  g.fillStyle = N ? "rgba(10,14,30,.45)" : "rgba(20,5,12,.4)"; for (let x = 0; x < w; x += 64) g.fillRect(x, y0, 3, y1 - y0);
  // curb
  g.fillStyle = N ? "#3c4460" : "#c0603e"; g.fillRect(0, y1 - 6, w, 8);
  g.fillStyle = N ? "#121726" : "#1c0a14"; g.fillRect(0, y1 + 2, w, 10);
  // road + dashed centre line
  const yc = zy(6.4);
  g.fillStyle = N ? "#d8c27a" : "#c98a5a"; for (let x = 0; x < w; x += 130) g.fillRect(x, yc, 70, 7);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${N ? "190,200,255" : "255,200,180"},${r() * 0.05})`; g.fillRect(r() * w, y1 + r() * (h - y1), 2, 2); }
  grain(g, 8, 77);
  return c;
};

// ------------------------------------------------------------------ street lamp + light cone + pool
export const streetLamp = () => {
  const w = 600, h = 2300, c = canvas(w, h), g = ctx(c);
  // pole (x 120) with arm to the right, head at x ~ 470, y ~ 120
  g.fillStyle = lg(g, 100, 0, 150, 0, [[0, "#3a4566"], [0.35, "#56638a"], [1, "#151a2a"]]); g.fill(rr(104, 170, 40, 2100, 8));
  g.fillStyle = vlg(g, 2150, 2300, ["#2a3350", "#141a2a"]); g.fill(rr(84, 2160, 80, 140, 10));
  g.lineWidth = 24; g.lineCap = "round"; g.strokeStyle = "#2c3654";
  g.beginPath(); g.moveTo(124, 260); g.bezierCurveTo(124, 90, 260, 80, 470, 110); g.stroke();
  g.strokeStyle = "rgba(150,165,210,.5)"; g.lineWidth = 6; g.beginPath(); g.moveTo(118, 260); g.bezierCurveTo(118, 86, 260, 72, 470, 100); g.stroke();
  g.fillStyle = vlg(g, 90, 150, ["#56638a", "#1d2438"]); g.fill(poly([[380, 140], [410, 96], [540, 96], [570, 140]]));
  g.fillStyle = "#FFF2C8"; g.fill(ell(475, 142, 80, 12));
  return c;
};
/** head position on the lamp canvas, as fractions (for glow placement) */
export const LAMP_HEAD = { u: 475 / 600, v: 142 / 2300 };

export const lightCone = () => {
  const w = 512, h = 1024, c = canvas(w, h), g = ctx(c);
  g.save(); g.filter = "blur(3px)";
  g.fillStyle = vlg(g, 0, h, ["rgba(255,240,200,1)", "rgba(255,230,180,.6)", "rgba(255,222,165,.32)"]);
  g.fill(poly([[232, 0], [280, 0], [496, h], [16, h]]));
  g.globalCompositeOperation = "destination-out"; g.filter = "blur(40px)";
  g.fillStyle = "rgba(0,0,0,.35)"; g.fill(poly([[250, 0], [262, 0], [330, h], [182, h]]));
  g.restore();
  return c;
};
export const lightPool = () => {
  const c = canvas(512, 256), g = ctx(c);
  g.setTransform(1, 0, 0, 0.5, 0, 0);
  g.fillStyle = rg(g, 256, 256, 0, 256, [[0, "rgba(255,230,170,.75)"], [0.5, "rgba(255,210,140,.3)"], [1, "rgba(255,200,130,0)"]]);
  g.fillRect(0, 0, 512, 512);
  return c;
};

// ------------------------------------------------------------------ globe with Canada lit
export const globe = () => {
  const S = 1400, c = canvas(S, S), g = ctx(c), R = 600, cx = S / 2, cy = S / 2;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const topo = atlas as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const countries = (feature(topo, topo.objects.countries) as any).features as any[];
  const canada = countries.find((f) => f.id === "124");
  const proj = geoOrthographic().rotate([98, -52, 0]).scale(R).translate([cx, cy]).clipAngle(90);
  const path = geoPath(proj, g);
  // atmosphere halo
  g.fillStyle = rg(g, cx, cy, R * 0.95, R * 1.14, [[0, "rgba(90,160,255,.55)"], [0.4, "rgba(60,120,255,.18)"], [1, "rgba(40,80,255,0)"]]); g.fillRect(0, 0, S, S);
  // ocean
  g.fillStyle = rg(g, cx - R * 0.35, cy - R * 0.4, R * 0.1, R * 1.1, [[0, "#1d3a78"], [0.6, "#0f2152"], [1, "#081236"]]);
  g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  // graticule
  g.strokeStyle = "rgba(120,170,255,.10)"; g.lineWidth = 1.5; g.beginPath(); path(geoGraticule10()); g.stroke();
  // other land
  countries.forEach((f) => { if (f.id === "124") return; g.beginPath(); path(f); g.fillStyle = "#1b2d52"; g.fill(); g.strokeStyle = "rgba(110,150,220,.18)"; g.lineWidth = 1; g.stroke(); });
  // Canada
  g.beginPath(); path(canada); g.fillStyle = "#2c4a86"; g.fill();
  g.save(); g.filter = "blur(10px)"; g.strokeStyle = "rgba(140,200,255,.9)"; g.lineWidth = 10; g.beginPath(); path(canada); g.stroke(); g.restore();
  g.strokeStyle = "#cfe6ff"; g.lineWidth = 2.2; g.beginPath(); path(canada); g.stroke();
  // terminator-ish shading + rim
  g.fillStyle = rg(g, cx - R * 0.4, cy - R * 0.45, R * 0.2, R * 1.2, [[0, "rgba(255,255,255,.06)"], [0.7, "rgba(0,0,20,0)"], [1, "rgba(0,0,20,.45)"]]);
  g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.strokeStyle = "rgba(150,200,255,.7)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
  grain(g, 6, 2);
  return { c, proj };
};
/** real Canadian cities [lon, lat, weight] - city lights cluster around them */
export const CITIES: [number, number, number][] = [
  [-79.38, 43.65, 1], [-73.57, 45.5, 0.9], [-123.12, 49.28, 0.85], [-114.07, 51.05, 0.7], [-113.49, 53.55, 0.65], [-75.7, 45.42, 0.6],
  [-97.14, 49.9, 0.55], [-71.21, 46.81, 0.5], [-79.87, 43.26, 0.5], [-80.49, 43.45, 0.4], [-81.25, 42.98, 0.4], [-63.57, 44.65, 0.4],
  [-123.37, 48.43, 0.4], [-106.67, 52.13, 0.35], [-104.62, 50.45, 0.35], [-119.5, 49.89, 0.3], [-52.71, 47.56, 0.3], [-66.65, 45.96, 0.25],
  [-83.03, 42.31, 0.3], [-72.54, 46.34, 0.25], [-71.9, 45.4, 0.25], [-84.33, 46.52, 0.2], [-89.25, 48.38, 0.2], [-122.8, 53.9, 0.2],
];

// ------------------------------------------------------------------ people (side view silhouettes, facing right)
export type Pose = { mode: "walk" | "stand" | "carry" | "lower" | "surprise"; phase?: number; k?: number };
export const PERSON = { w: 560, h: 1120, footY: 1080, heightM: 1.78 };
export const personShape = (p: Pose) => (g: G) => {
  const cx = 270, fy = PERSON.footY, ph = (p.phase ?? 0) * Math.PI * 2, k = p.k ?? 0;
  const walking = p.mode === "walk" || p.mode === "carry";
  const bob = walking ? -Math.abs(Math.sin(ph)) * 14 + 7 : 0;
  const crouch = p.mode === "lower" ? k * 120 : 0;
  const lean = p.mode === "lower" ? 0.05 + k * 0.45 : p.mode === "surprise" ? -0.12 * k : walking ? 0.05 : 0.02;
  const hip = { x: cx - (p.mode === "lower" ? k * 60 : 0), y: fy - 465 + bob + crouch };
  g.lineCap = "round"; g.lineJoin = "round";
  const limb = (x: number, y: number, a1: number, l1: number, a2: number, l2: number, wd: number, end: (x: number, y: number) => void) => {
    const kx = x + Math.sin(a1) * l1, ky = y + Math.cos(a1) * l1, ex = kx + Math.sin(a2) * l2, ey = ky + Math.cos(a2) * l2;
    g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(kx, ky); g.lineTo(ex, ey); g.stroke(); end(ex, ey);
  };
  const shoe = (x: number, y: number) => { g.beginPath(); g.ellipse(x + 26, y + 14, 50, 22, 0, 0, 7); g.fill(); };
  const sw = walking ? 0.42 * Math.sin(ph) : 0;
  if (p.mode === "lower") {
    // knees bend: thigh forward, shin back to the planted feet
    const th = 0.25 + k * 0.9;
    limb(hip.x, hip.y, th, 230, -0.25 - k * 0.5, 235, 66, shoe);
  } else {
    const b1 = walking ? 0.6 * Math.max(0, -Math.cos(ph)) : 0, b2 = walking ? 0.6 * Math.max(0, Math.cos(ph)) : 0;
    limb(hip.x, hip.y, sw, 232, sw - b1, 232, 66, shoe);
    limb(hip.x, hip.y, -sw, 232, -sw - b2, 232, 66, shoe);
  }
  // torso (coat)
  const sh = { x: hip.x + Math.sin(lean) * 330, y: hip.y - Math.cos(lean) * 330 };
  const n = { x: Math.cos(lean), y: Math.sin(lean) }; // across-body axis
  const P = (b: { x: number; y: number }, across: number, along: number) => [b.x + n.x * across + Math.sin(lean) * along, b.y + n.y * across - Math.cos(lean) * along];
  g.beginPath();
  const pts = [P(hip, -74, -70), P(hip, 70, -70), P(hip, 64, 40), P(sh, 70, -20), P(sh, 44, 20), P(sh, -40, 26), P(sh, -66, -10), P(hip, -70, 60)];
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) { const [x, y] = pts[i], [px, py] = pts[i - 1]; g.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); }
  g.closePath(); g.fill();
  // neck, head, beanie
  const hd = P(sh, 12, 110);
  g.lineWidth = 46; g.beginPath(); g.moveTo(...(P(sh, 4, 10) as [number, number])); g.lineTo(hd[0], hd[1] + 20); g.stroke();
  g.beginPath(); g.ellipse(hd[0], hd[1], 58, 68, lean, 0, 7); g.fill();
  g.beginPath(); g.moveTo(hd[0] + 52, hd[1] - 4); g.lineTo(hd[0] + 72, hd[1] + 14); g.lineTo(hd[0] + 52, hd[1] + 22); g.fill(); // nose
  g.beginPath(); g.ellipse(hd[0] - 2, hd[1] - 34, 64, 52, lean, Math.PI, 0); g.fill();
  g.fillRect(hd[0] - 66, hd[1] - 40, 132, 26);
  g.beginPath(); g.arc(hd[0] - 10, hd[1] - 98, 22, 0, 7); g.fill();
  // scarf tail
  const sc = P(sh, -30, 10);
  g.lineWidth = 28; g.beginPath(); g.moveTo(sc[0], sc[1]); g.quadraticCurveTo(sc[0] - 50, sc[1] + 60 + (walking ? Math.sin(ph * 2) * 10 : 0), sc[0] - 70, sc[1] + 130); g.stroke();
  // arms
  const as = P(sh, 6, -26);
  const hand = (x: number, y: number) => { g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); };
  if (p.mode === "carry") { limb(as[0], as[1], 0.55, 180, 1.55, 160, 48, hand); }
  else if (p.mode === "lower") { limb(as[0], as[1], 0.25 + lean, 190, 0.35 + lean, 170, 48, hand); }
  else if (p.mode === "surprise") { limb(as[0], as[1], 0.9 * k + 0.1, 180, 2.4 * k + 0.2, 160, 48, hand); limb(as[0], as[1], -0.6 * k - 0.05, 180, -1.6 * k + 0.1, 160, 48, hand); }
  else { limb(as[0], as[1], -sw * 0.9, 185, -sw * 0.9 + 0.35, 170, 48, hand); limb(as[0], as[1], sw * 0.9, 185, sw * 0.9 + 0.35, 170, 48, hand); }
};
export const person = (p: Pose, light: "dusk" | "night") =>
  light === "dusk"
    ? rimmed(PERSON.w, PERSON.h, personShape(p), { body: ["#3a1a20", "#14080c"], rim: "rgba(255,200,120,.95)", dir: [0.55, -0.85], width: 7, glow: 9, glowA: 0.5 })
    : rimmed(PERSON.w, PERSON.h, personShape(p), { body: ["#2a2f46", "#0e101c"], rim: "rgba(255,214,140,.95)", dir: [0.75, -0.65], width: 7, glow: 9, glowA: 0.45 });

// ------------------------------------------------------------------ glowing line icons
export const iconComment = () => neon(512, 512, (g) => { g.beginPath(); g.roundRect(80, 90, 352, 250, 70); g.stroke(); g.beginPath(); g.moveTo(170, 336); g.lineTo(140, 430); g.lineTo(250, 340); g.stroke(); [190, 256, 322].forEach((x) => { g.beginPath(); g.arc(x, 215, 14, 0, 7); g.fill(); }); }, "#FFC86B", 16);
export const iconHeart = () => neon(512, 512, (g) => { g.beginPath(); g.moveTo(256, 420); g.bezierCurveTo(60, 300, 70, 110, 190, 110); g.bezierCurveTo(230, 110, 250, 140, 256, 170); g.bezierCurveTo(262, 140, 282, 110, 322, 110); g.bezierCurveTo(442, 110, 452, 300, 256, 420); g.closePath(); g.stroke(); }, "#FF6FA0", 18);
export const iconQuestion = () => neon(512, 512, (g) => { g.beginPath(); g.moveTo(170, 170); g.bezierCurveTo(170, 60, 350, 60, 345, 170); g.bezierCurveTo(342, 240, 256, 240, 256, 320); g.stroke(); g.beginPath(); g.arc(256, 410, 18, 0, 7); g.fill(); }, "#FFC86B", 20);
export const iconRecycle = () => neon(512, 512, (g) => {
  const arrow = (a: number) => { g.save(); g.translate(256, 270); g.rotate(a); g.beginPath(); g.moveTo(-120, 70); g.lineTo(-20, -110); g.stroke(); g.beginPath(); g.moveTo(-60, -95); g.lineTo(-20, -112); g.lineTo(-8, -68); g.stroke(); g.restore(); };
  [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach(arrow);
}, "#7CF0A0", 16);
export const iconLeaf = () => neon(256, 256, (g) => { g.beginPath(); g.moveTo(128, 30); g.lineTo(150, 90); g.lineTo(215, 70); g.lineTo(185, 130); g.lineTo(225, 150); g.lineTo(150, 165); g.lineTo(140, 225); g.lineTo(116, 225); g.lineTo(106, 165); g.lineTo(31, 150); g.lineTo(71, 130); g.lineTo(41, 70); g.lineTo(106, 90); g.closePath(); g.stroke(); }, "#FFB45C", 8);
export const redRing = () => neon(512, 512, (g) => { g.beginPath(); g.arc(256, 256, 170, 0, 7); g.stroke(); }, "#FF4A4A", 14);

// ------------------------------------------------------------------ plaques (R10 style: light gold plate, dark serif)
export const plaque = (text: string) => {
  const fs = 92, pad = 56;
  const m = ctx(canvas(10, 10)); m.font = `700 ${fs}px Georgia, 'Times New Roman', serif`;
  const tw = m.measureText(text).width + text.length * fs * 0.06;
  const w = Math.ceil(tw + pad * 2 + 40), h = 200, c = canvas(w, h), g = ctx(c);
  g.save(); g.filter = "blur(14px)"; g.fillStyle = "rgba(255,200,110,.45)"; g.fill(rr(14, 18, w - 28, h - 36, 14)); g.restore();
  g.fillStyle = lg(g, 0, 26, 0, h - 26, [[0, "#FBEBC0"], [0.45, "#EED197"], [1, "#C79F55"]]); g.fill(rr(20, 26, w - 40, h - 52, 10));
  g.strokeStyle = "rgba(110,75,25,.6)"; g.lineWidth = 3; g.stroke(rr(32, 38, w - 64, h - 76, 6));
  g.fillStyle = "rgba(255,255,255,.55)"; g.fillRect(30, 30, w - 60, 4);
  g.font = `700 ${fs}px Georgia, 'Times New Roman', serif`; g.textBaseline = "middle"; g.fillStyle = "#3B2610";
  let x = pad + 20; for (const ch of text) { g.fillText(ch, x, h / 2 + 4); x += g.measureText(ch).width + fs * 0.06; }
  return c;
};
/** R04 number chip: dark rounded chip, gold numeral */
export const chip = (text: string) => {
  const fs = 150, m = ctx(canvas(10, 10)); m.font = `800 ${fs}px 'Segoe UI', Arial, sans-serif`;
  const w = Math.ceil(m.measureText(text).width + 140), h = 240, c = canvas(w, h), g = ctx(c);
  g.fillStyle = "rgba(14,18,32,.88)"; g.fill(rr(10, 10, w - 20, h - 20, 40));
  g.strokeStyle = "rgba(255,255,255,.14)"; g.lineWidth = 3; g.stroke(rr(10, 10, w - 20, h - 20, 40));
  g.font = `800 ${fs}px 'Segoe UI', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = lg(g, 0, 50, 0, 190, [[0, "#F8D898"], [1, "#E2BC66"]]); g.fillText(text, w / 2, h / 2 + 8);
  return c;
};
