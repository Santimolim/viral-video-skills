// Hero objects, painted as soft-shaded vector illustrations lit from a warm lamp above (no outlines).
// Every painter returns a canvas; `W` tables give the real-world width in metres for each.
import { ao, canvas, ctx, ell, grain, lg, part, poly, rg, rr, vlg } from "./paint";

const RIM = "rgba(255,232,175,1)";

/** Mustard velvet armchair. v: "ok" | "torn" (gash on the left arm) | "noleg" (front-right leg missing) */
export const armchair = (v: "ok" | "torn" | "noleg" = "ok") => {
  const c = canvas(1000, 920), g = ctx(c);
  // legs first (behind the base)
  const leg = (x: number, tilt: number) => {
    const p = poly([[x - 26, 760], [x + 26, 760], [x + 14 + tilt, 880], [x - 10 + tilt, 880]]);
    g.fillStyle = vlg(g, 760, 880, ["#4a2c17", "#21130a"]); g.fill(p);
    g.fillStyle = "#c99a4a"; g.fill(rr(x - 12 + tilt, 868, 26, 14, 4));
  };
  leg(170, -14); if (v !== "noleg") leg(830, 14);
  leg(330, -4); leg(670, 4);
  // back
  const back = rr(175, 70, 650, 470, [150, 150, 40, 40]);
  part(g, back, vlg(g, 70, 540, ["#FFCB62", "#D88F2A", "#7A410F"]), { rim: RIM, dark: 0.35, box: [175, 70, 650, 470] });
  // tufting
  g.save(); g.clip(back);
  g.strokeStyle = "rgba(90,45,10,.28)"; g.lineWidth = 7; g.filter = "blur(2px)";
  [380, 500, 620].forEach((x) => { g.beginPath(); g.moveTo(x, 150); g.quadraticCurveTo(x + 6, 320, x, 480); g.stroke(); });
  g.filter = "none";
  [[380, 230], [500, 215], [620, 230], [440, 360], [560, 360]].forEach(([x, y]) => { g.fillStyle = "rgba(80,38,8,.55)"; g.fill(ell(x, y, 9, 8)); g.fillStyle = "rgba(255,220,150,.35)"; g.fill(ell(x - 2, y - 3, 4, 3)); });
  g.restore();
  ao(g, rr(230, 470, 540, 70, 30), 0.55, 16);
  // seat cushion + front base
  const base = rr(215, 600, 570, 180, 34);
  part(g, base, vlg(g, 600, 780, ["#A8641E", "#5E300C", "#2E1505"]), { dark: 0.3 });
  ao(g, rr(250, 590, 500, 30, 14), 0.5, 10);
  const seat = rr(245, 480, 510, 150, 54);
  part(g, seat, vlg(g, 480, 630, ["#FFD77A", "#E39C35", "#9A5718"]), { rim: RIM, dark: 0.3, box: [245, 480, 510, 150] });
  g.fillStyle = "rgba(255,240,200,.25)"; g.fill(rr(290, 492, 420, 16, 8));
  // arms (rolled)
  const arm = (x: number) => {
    ao(g, rr(x + (x < 500 ? 150 : -40), 420, 90, 330, 40), 0.45, 18);
    const p = rr(x, 330, 215, 450, [100, 100, 30, 30]);
    part(g, p, vlg(g, 330, 780, ["#FFCC66", "#D08A2A", "#6A3510"]), { rim: RIM, dark: 0.34, box: [x, 330, 215, 450] });
    g.save(); g.clip(p);
    g.fillStyle = rg(g, x + 107, 370, 0, 90, [[0, "rgba(255,236,180,.45)"], [1, "rgba(255,236,180,0)"]]); g.fillRect(x, 300, 215, 200);
    g.strokeStyle = "rgba(90,45,10,.3)"; g.lineWidth = 6; g.beginPath(); g.ellipse(x + 107, 400, 72, 40, 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke();
    g.restore();
  };
  arm(80); arm(705);
  if (v === "torn") {
    // gash with stuffing on the left arm front
    const gash = poly([[120, 560], [168, 548], [210, 575], [190, 610], [140, 618], [112, 590]]);
    g.fillStyle = "#3a1d08"; g.fill(gash);
    g.fillStyle = "#efe4cf"; g.fill(ell(160, 585, 32, 20)); g.fillStyle = "#d8cbb2"; g.fill(ell(170, 592, 18, 10));
    g.strokeStyle = "rgba(60,28,6,.7)"; g.lineWidth = 4;
    [[118, 556, 100, 540], [205, 572, 226, 560], [150, 620, 146, 646]].forEach(([a, b, x, y]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); });
  }
  // light from the lamp (upper-left): darken the right/bottom, specular sheen on rolled tops
  g.save(); g.globalCompositeOperation = "source-atop";
  g.fillStyle = lg(g, 120, 120, 940, 900, [[0, "rgba(255,240,200,.18)"], [0.45, "rgba(0,0,0,0)"], [1, "rgba(30,10,0,.5)"]]); g.fillRect(0, 0, 1000, 920);
  g.filter = "blur(5px)"; g.fillStyle = "rgba(255,248,225,.75)";
  g.fill(rr(300, 92, 300, 14, 7)); g.fill(rr(120, 350, 120, 12, 6)); g.fill(rr(745, 350, 110, 12, 6)); g.fill(rr(300, 494, 330, 10, 5));
  g.filter = "blur(2px)"; g.fillStyle = "rgba(255,255,245,.9)"; g.fill(rr(330, 96, 150, 6, 3)); g.fill(rr(140, 354, 60, 5, 3));
  g.restore();
  grain(g, 10, 3);
  return c;
};
/** loose chair leg (for the "partes rotas" break) */
export const chairLeg = () => {
  const c = canvas(80, 140), g = ctx(c);
  g.fillStyle = vlg(g, 0, 140, ["#5a3519", "#21130a"]); g.fill(poly([[14, 6], [66, 6], [52, 126], [28, 126]]));
  g.fillStyle = "#e8d2a6"; g.fill(poly([[14, 6], [30, 0], [44, 10], [58, 0], [66, 6], [50, 16], [28, 14]]));
  g.fillStyle = "#c99a4a"; g.fill(rr(28, 120, 26, 14, 4));
  return c;
};

export const fridge = () => {
  const c = canvas(620, 1340), g = ctx(c);
  g.fillStyle = "#222"; g.fill(rr(70, 1270, 60, 60, 8)); g.fill(rr(490, 1270, 60, 60, 8));
  const body = rr(40, 30, 540, 1250, [200, 200, 36, 36]);
  part(g, body, lg(g, 40, 0, 580, 0, [[0, "#9DC6B8"], [0.35, "#CDE7DC"], [0.75, "#A9D0C3"], [1, "#5E8C80"]]), { rim: "rgba(255,246,215,.9)", dark: 0.28, box: [40, 30, 540, 1250] });
  g.save(); g.clip(body);
  g.fillStyle = vlg(g, 30, 1280, ["rgba(255,236,190,.28)", "rgba(0,0,0,0)", "rgba(10,30,30,.35)"]); g.fillRect(0, 0, 620, 1340);
  // door split + gasket
  g.fillStyle = "rgba(20,50,45,.55)"; g.fillRect(40, 452, 540, 10); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(40, 462, 540, 3);
  // specular streak
  g.filter = "blur(10px)"; g.fillStyle = "rgba(255,255,255,.38)"; g.fill(rr(110, 60, 44, 1180, 22)); g.filter = "none";
  g.restore();
  const handle = (y: number, h: number) => {
    g.fillStyle = "rgba(10,30,30,.35)"; g.fill(rr(474, y + 10, 34, h, 16));
    g.fillStyle = lg(g, 460, 0, 500, 0, [[0, "#f2f2f2"], [0.4, "#9aa3a6"], [1, "#4e5558"]]); g.fill(rr(462, y, 34, h, 16));
  };
  handle(250, 170); handle(520, 300);
  g.fillStyle = "#d8b25e"; g.fill(rr(250, 500, 120, 26, 8)); g.fillStyle = "#8b6a2c"; g.fill(rr(262, 508, 96, 10, 4));
  grain(g, 8, 5);
  return c;
};

export const microwave = () => {
  const c = canvas(820, 500), g = ctx(c);
  const body = rr(20, 20, 780, 440, 34);
  part(g, body, vlg(g, 20, 460, ["#7b8592", "#4a515c", "#262a31"]), { rim: "rgba(255,230,180,.85)", dark: 0.3, box: [20, 20, 780, 440] });
  const win = rr(70, 75, 500, 330, 18);
  g.fillStyle = lg(g, 70, 75, 570, 405, [[0, "#253039"], [1, "#0b0f14"]]); g.fill(win);
  g.save(); g.clip(win); g.fillStyle = "rgba(255,255,255,.12)"; g.fill(poly([[160, 75], [300, 75], [170, 405], [30, 405]])); g.restore();
  g.fillStyle = "#1a1e24"; g.fill(rr(610, 75, 150, 330, 14));
  g.fillStyle = "#7CF2A2"; g.font = "bold 46px 'Segoe UI', Arial"; g.textAlign = "center"; g.fillText("12:00", 685, 132);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { g.fillStyle = "#3c434d"; g.fill(rr(626 + k * 44, 170 + r * 50, 34, 34, 8)); g.fillStyle = "rgba(255,255,255,.15)"; g.fill(rr(626 + k * 44, 170 + r * 50, 34, 8, 4)); }
  g.fillStyle = "#1a1e24"; g.fill(rr(70, 456, 60, 30, 6)); g.fill(rr(690, 456, 60, 30, 6));
  grain(g, 8, 6);
  return c;
};

/** floor lamp; on = shade lit from inside */
export const floorLamp = (on: boolean) => {
  const c = canvas(360, 1500), g = ctx(c);
  g.fillStyle = lg(g, 170, 0, 190, 0, [[0, "#f1d48a"], [1, "#7a5a22"]]); g.fillRect(170, 380, 20, 1060);
  g.fillStyle = vlg(g, 1420, 1490, ["#e2bf6c", "#6e4f1c"]); g.fill(ell(180, 1460, 120, 30));
  const shade = poly([[90, 60], [270, 60], [340, 400], [20, 400]]);
  part(g, shade, on ? vlg(g, 60, 400, ["#FFF1CF", "#FFE0A0", "#FFC96B"]) : vlg(g, 60, 400, ["#EAD9B5", "#C9AC7A", "#8E7246"]), { dark: on ? 0.05 : 0.3, rim: on ? undefined : RIM, box: [20, 60, 320, 340] });
  g.fillStyle = on ? "#FFE9B0" : "#5b4a33"; g.fill(ell(180, 400, 160, 16));
  grain(g, 7, 9);
  return c;
};

export const pictureFrame = () => {
  const c = canvas(640, 520), g = ctx(c);
  const fr = rr(10, 10, 620, 500, 10);
  part(g, fr, lg(g, 10, 10, 630, 510, [[0, "#F6D98A"], [0.5, "#C99A3E"], [1, "#6E4E18"]]), { dark: 0.25 });
  g.fillStyle = "rgba(60,40,10,.5)"; g.fillRect(64, 64, 512, 392);
  // painting: sunset over hills
  g.save(); g.beginPath(); g.rect(70, 70, 500, 380); g.clip();
  g.fillStyle = vlg(g, 70, 450, ["#3B2A5C", "#C5546A", "#F7A65A"]); g.fillRect(70, 70, 500, 380);
  g.fillStyle = "#FFE3A0"; g.fill(ell(390, 330, 70, 70));
  g.fillStyle = "#7a3550"; g.fill(poly([[70, 360], [200, 270], [330, 350], [460, 290], [570, 340], [570, 450], [70, 450]]));
  g.fillStyle = "#3b1830"; g.fill(poly([[70, 410], [250, 360], [420, 420], [570, 390], [570, 450], [70, 450]]));
  g.restore();
  grain(g, 8, 11);
  return c;
};

export const box = () => {
  const c = canvas(760, 660), g = ctx(c);
  // open flaps
  g.fillStyle = vlg(g, 40, 220, ["#E4BB7E", "#B98A4D"]); g.fill(poly([[90, 210], [40, 80], [330, 120], [370, 210]]));
  g.fillStyle = vlg(g, 40, 220, ["#D8AC6C", "#A87A40"]); g.fill(poly([[390, 210], [430, 110], [700, 70], [650, 210]]));
  g.fillStyle = "#3d2613"; g.fill(poly([[90, 210], [650, 210], [610, 250], [130, 250]]));
  const front = poly([[80, 230], [560, 230], [560, 640], [80, 640]]);
  part(g, front, vlg(g, 230, 640, ["#D5A464", "#B07C40", "#7A5228"]), { rim: RIM, dark: 0.22, box: [80, 230, 480, 410] });
  const side = poly([[560, 230], [680, 200], [680, 590], [560, 640]]);
  part(g, side, vlg(g, 200, 640, ["#A87842", "#6E4A22"]), { dark: 0.2 });
  g.fillStyle = "rgba(240,220,170,.55)"; g.fillRect(290, 230, 60, 410);
  g.fillStyle = "rgba(90,55,20,.5)"; g.font = "bold 40px Georgia"; g.fillText("↑↑", 120, 300);
  grain(g, 9, 13);
  return c;
};

export const piggy = () => {
  const c = canvas(900, 700), g = ctx(c);
  const legs = [[230, 0], [330, 1], [560, 1], [660, 0]];
  legs.forEach(([x, f]) => { g.fillStyle = vlg(g, 470, 640, f ? ["#E98FA8", "#9C3F62"] : ["#C9708E", "#7C2F4C"]); g.fill(rr(x, 470, 82, 170, [20, 20, 34, 34])); });
  const body = ell(450, 360, 330, 240);
  g.fillStyle = rg(g, 360, 240, 20, 420, [[0, "#FFD3DE"], [0.4, "#F7A2B8"], [0.8, "#D76A8C"], [1, "#9C3F62"]]); g.fill(body);
  g.save(); g.clip(body); g.filter = "blur(20px)"; g.strokeStyle = "rgba(80,15,40,.35)"; g.lineWidth = 60; g.stroke(body); g.filter = "none"; g.restore();
  // ears
  g.fillStyle = vlg(g, 90, 220, ["#F7A8BC", "#C25A7E"]); g.fill(poly([[560, 170], [610, 70], [680, 190]])); g.fill(poly([[470, 150], [480, 60], [560, 150]]));
  // snout
  const sn = ell(770, 380, 80, 96);
  g.fillStyle = rg(g, 750, 350, 6, 110, [[0, "#FFC2D1"], [1, "#D9688B"]]); g.fill(sn);
  g.fillStyle = "#7d2446"; g.fill(ell(752, 360, 13, 24)); g.fill(ell(792, 362, 13, 24));
  g.fillStyle = "#3a0f22"; g.fill(ell(640, 290, 16, 20));
  // slot
  g.fillStyle = "#4d1430"; g.fill(rr(360, 128, 150, 22, 11)); g.fillStyle = "rgba(255,230,240,.5)"; g.fillRect(366, 152, 138, 3);
  // tail
  g.strokeStyle = "#C25A7E"; g.lineWidth = 16; g.lineCap = "round"; g.beginPath(); g.moveTo(125, 330); g.bezierCurveTo(60, 300, 80, 240, 120, 260); g.bezierCurveTo(150, 280, 110, 320, 80, 300); g.stroke();
  // gloss
  g.filter = "blur(8px)"; g.fillStyle = "rgba(255,255,255,.55)"; g.fill(ell(350, 210, 90, 34)); g.filter = "none";
  grain(g, 7, 17);
  return c;
};

export const coin = () => {
  const c = canvas(256, 256), g = ctx(c);
  g.fillStyle = rg(g, 100, 90, 10, 150, [[0, "#FFF2B8"], [0.45, "#F2C55A"], [1, "#9C6B18"]]); g.fill(ell(128, 128, 120, 120));
  g.strokeStyle = "rgba(120,80,10,.7)"; g.lineWidth = 8; g.stroke(ell(128, 128, 92, 92));
  g.fillStyle = "rgba(120,80,10,.75)"; g.font = "bold 120px Georgia"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("$", 128, 136);
  g.fillStyle = "rgba(255,250,220,.8)"; g.fillText("$", 124, 130);
  return c;
};

export const magnifier = () => {
  const c = canvas(760, 760), g = ctx(c);
  g.save(); g.translate(470, 470); g.rotate(-Math.PI / 4);
  g.fillStyle = lg(g, -34, 0, 34, 0, [[0, "#5a3519"], [0.4, "#8a5a30"], [1, "#2a170b"]]); g.fill(rr(-34, 40, 68, 300, 30));
  g.fillStyle = "#d4af5c"; g.fill(rr(-40, 20, 80, 50, 10));
  g.restore();
  const cx = 300, cy = 300, R = 230;
  g.fillStyle = "rgba(190,225,255,.10)"; g.fill(ell(cx, cy, R, R));
  g.lineWidth = 40; g.strokeStyle = lg(g, 80, 80, 520, 520, [[0, "#FFF0B8"], [0.4, "#D4A94E"], [1, "#6E4C16"]]); g.stroke(ell(cx, cy, R, R));
  g.lineWidth = 5; g.strokeStyle = "rgba(255,255,255,.6)"; g.stroke(ell(cx, cy, R - 22, R - 22));
  g.save(); g.filter = "blur(4px)"; g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = 18; g.lineCap = "round";
  g.beginPath(); g.arc(cx, cy, R - 60, Math.PI * 1.08, Math.PI * 1.42); g.stroke(); g.restore();
  return c;
};

export const beetle = () => {
  const c = canvas(320, 360), g = ctx(c);
  g.strokeStyle = "#140d08"; g.lineWidth = 9; g.lineCap = "round";
  [[-1, 120], [-1, 190], [-1, 250], [1, 120], [1, 190], [1, 250]].forEach(([s, y]) => { g.beginPath(); g.moveTo(160, y); g.lineTo(160 + s * 100, y - 20 + (y - 190) * 0.4); g.lineTo(160 + s * 130, y + 20 + (y - 190) * 0.5); g.stroke(); });
  g.lineWidth = 5; g.beginPath(); g.moveTo(145, 70); g.quadraticCurveTo(110, 20, 90, 18); g.moveTo(175, 70); g.quadraticCurveTo(210, 20, 230, 18); g.stroke();
  g.fillStyle = "#1a120c"; g.fill(ell(160, 85, 40, 32));
  const sh = ell(160, 200, 85, 120);
  g.fillStyle = rg(g, 130, 150, 6, 150, [[0, "#6fc3a2"], [0.25, "#2f6c58"], [1, "#0d1a16"]]); g.fill(sh);
  g.strokeStyle = "rgba(0,0,0,.6)"; g.lineWidth = 4; g.beginPath(); g.moveTo(160, 100); g.lineTo(160, 318); g.stroke();
  g.filter = "blur(5px)"; g.fillStyle = "rgba(220,255,240,.5)"; g.fill(ell(125, 160, 16, 40)); g.filter = "none";
  return c;
};

export const piano = () => {
  const c = canvas(1120, 1000), g = ctx(c);
  g.fillStyle = "#0c0b10"; g.fill(rr(110, 860, 70, 120, 8)); g.fill(rr(940, 860, 70, 120, 8));
  const body = rr(60, 40, 1000, 840, [18, 18, 6, 6]);
  part(g, body, vlg(g, 40, 880, ["#3a3542", "#1c1a22", "#0c0b10"]), { rim: "rgba(255,226,160,.9)", dark: 0.0, box: [60, 40, 1000, 840], rimW: 10 });
  g.fillStyle = vlg(g, 20, 60, ["#4a4452", "#1c1a22"]); g.fill(rr(40, 20, 1040, 50, 10));
  g.fillStyle = "rgba(255,226,160,.85)"; g.fillRect(48, 22, 1024, 5);
  // fallboard + music desk
  g.fillStyle = lg(g, 0, 330, 0, 470, [[0, "#26222d"], [1, "#0f0e13"]]); g.fill(rr(110, 330, 900, 140, 10));
  // keys
  const ky = 480, kh = 120, n = 36, kw = 900 / n;
  g.fillStyle = "#0a090c"; g.fillRect(100, ky - 10, 920, kh + 30);
  for (let i = 0; i < n; i++) { g.fillStyle = vlg(g, ky, ky + kh, ["#F6F0E2", "#D9CFB8"]); g.fill(rr(110 + i * kw + 1, ky, kw - 2, kh, [0, 0, 4, 4])); }
  for (let i = 0; i < n; i++) { const m = i % 7; if (m === 2 || m === 6) continue; g.fillStyle = "#0b0a0e"; g.fill(rr(110 + (i + 1) * kw - kw * 0.3, ky, kw * 0.6, kh * 0.6, 3)); }
  g.fillStyle = "rgba(255,230,170,.35)"; g.fillRect(110, ky, 900, 4);
  // lower panel + pedals
  g.fillStyle = "rgba(255,255,255,.04)"; g.fill(rr(130, 640, 860, 200, 8));
  g.fillStyle = "#c9a14e"; [500, 560, 620].forEach((x) => g.fill(rr(x - 18, 900, 36, 16, 6)));
  g.filter = "blur(14px)"; g.fillStyle = "rgba(255,255,255,.08)"; g.fill(poly([[200, 60], [330, 60], [200, 330], [70, 330]])); g.filter = "none";
  grain(g, 6, 19);
  return c;
};

export const W = { armchair: 1.15, chairLeg: 0.092, fridge: 0.78, microwave: 0.62, floorLamp: 0.42, frame: 0.6, box: 0.72, piggy: 1.0, coin: 0.16, magnifier: 0.9, beetle: 0.12, piano: 1.6 };
export type PropName = keyof typeof W;
export const contactW = (n: PropName) => W[n] * 1.1;
