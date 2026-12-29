// "Sin Luna" painters: lit 3D spheres (Earth / Moon) with painted equirect textures, seaside night set, reef,
// spinning top, fossil coral, neon icons. Same paper-theatre language as objetos-calle/parable (cards + bloom + grade).
import * as THREE from "three";
import { geoEquirectangular, geoPath } from "d3-geo";
import { feature } from "topojson-client";
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore json without types
import atlas from "world-atlas/countries-50m.json";
import { G, canvas, ctx, grain, lg, neon, poly, rg, rng, rr, vlg } from "./paint";

// ------------------------------------------------------------------ lit sphere material
const vert = /* glsl */ `
varying vec3 vN; varying vec3 vW; varying vec2 vUv;
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const frag = /* glsl */ `
uniform sampler2D map; uniform vec3 L; uniform vec3 amb; uniform vec3 rimC; uniform float rimK; uniform float spec; uniform float gain; uniform float wrap; uniform float alpha;
varying vec3 vN; varying vec3 vW; varying vec2 vUv;
void main() {
  vec4 t = texture2D(map, vUv);
  vec3 N = normalize(vN), V = normalize(cameraPosition - vW), l = normalize(L);
  float nd = dot(N, l);
  float d = smoothstep(-wrap, 0.55, nd);
  vec3 c = t.rgb * (amb + d * gain);
  float ocean = clamp((t.b - max(t.r, t.g)) * 6.0, 0.0, 1.0);
  c += spec * ocean * pow(max(dot(reflect(-l, N), V), 0.0), 28.0) * vec3(1.0, 0.95, 0.85) * d;
  float fr = pow(1.0 - max(dot(N, V), 0.0), 2.6);
  c += rimC * fr * rimK * (0.25 + 0.75 * smoothstep(-0.3, 0.5, nd));
  gl_FragColor = vec4(c, t.a * alpha);
}`;
export type LitOpt = { L: [number, number, number]; amb?: [number, number, number]; rim?: string; rimK?: number; spec?: number; gain?: number; wrap?: number; transparent?: boolean; add?: boolean };
export const litMat = (map: THREE.Texture, o: LitOpt) => new THREE.ShaderMaterial({
  vertexShader: vert, fragmentShader: frag, transparent: !!o.transparent || !!o.add, depthWrite: !o.transparent && !o.add,
  blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
  uniforms: {
    map: { value: map }, L: { value: new THREE.Vector3(...o.L) }, amb: { value: new THREE.Vector3(...(o.amb ?? [0.02, 0.03, 0.06])) },
    rimC: { value: new THREE.Color(o.rim ?? "#5aa0ff") }, rimK: { value: o.rimK ?? 1.2 }, spec: { value: o.spec ?? 0 },
    gain: { value: o.gain ?? 1.35 }, wrap: { value: o.wrap ?? 0.12 }, alpha: { value: 1 },
  },
});
const T = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t; };

// ------------------------------------------------------------------ Earth / Moon textures (equirectangular)
export const earthTex = () => {
  const w = 2048, h = 1024, c = canvas(w, h), g = ctx(c), r = rng(17);
  g.fillStyle = vlg(g, 0, h, ["#0a2350", "#0f3a7a", "#1554a6", "#1a5fb4", "#1554a6", "#0f3a7a", "#0a2350"]); g.fillRect(0, 0, w, h);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const topo = atlas as any; const land = feature(topo, topo.objects.countries) as any;
  const proj = geoEquirectangular().scale(w / (2 * Math.PI)).translate([w / 2, h / 2]);
  const path = geoPath(proj, g);
  // shallow shelf glow around the coasts
  g.save(); g.filter = "blur(10px)"; g.strokeStyle = "rgba(70,170,220,.55)"; g.lineWidth = 16; g.beginPath(); path(land); g.stroke(); g.restore();
  g.save(); g.beginPath(); path(land); g.clip();
  g.fillStyle = vlg(g, 0, h, ["#f2f4f8", "#e6ecef", "#5d7a3c", "#3f6e2e", "#a8915a", "#c4a468", "#3d7a2c", "#2f6a28", "#3d7a2c", "#c4a468", "#a8915a", "#557a3a", "#9aa59a", "#f2f4f8"]);
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2200; i++) { const x = r() * w, y = r() * h, R = 4 + r() * 22; g.fillStyle = `rgba(${r() < 0.5 ? "30,60,20" : "200,170,110"},${0.08 + r() * 0.12})`; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
  g.fillStyle = "#eef2f6"; g.fillRect(0, h * 0.9, w, h * 0.1); g.fillRect(0, 0, w, h * 0.06);
  g.restore();
  g.fillStyle = "rgba(238,242,246,.9)"; g.fillRect(0, h * 0.93, w, h * 0.07);
  grain(g, 6, 3);
  return c;
};
export const cloudTex = () => {
  const w = 2048, h = 1024, c = canvas(w, h), g = ctx(c), r = rng(23);
  for (let i = 0; i < 1500; i++) {
    const lat = (r() - 0.5) * 2, band = Math.abs(lat) < 0.12 || (Math.abs(lat) > 0.35 && Math.abs(lat) < 0.7);
    if (!band && r() < 0.6) continue;
    const x = r() * w, y = h / 2 + lat * h * 0.45, rx = 8 + r() * 46, ry = rx * (0.18 + r() * 0.22);
    g.fillStyle = rg(g, x, y, 0, rx, [[0, `rgba(255,255,255,${0.16 + r() * 0.3})`], [1, "rgba(255,255,255,0)"]]);
    g.save(); g.translate(x, y); g.scale(1, ry / rx); g.beginPath(); g.arc(0, 0, rx, 0, 7); g.restore(); g.fill();
  }
  return c;
};
export const moonTex = () => {
  const w = 1024, h = 512, c = canvas(w, h), g = ctx(c), r = rng(9);
  g.fillStyle = "#c9c4ba"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 3000; i++) { const x = r() * w, y = r() * h, R = 1 + r() * 6; g.fillStyle = `rgba(${r() < 0.5 ? "90,88,84" : "235,232,225"},${0.08 + r() * 0.12})`; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
  // maria (near side, around u .5)
  const maria: [number, number, number][] = [[0.47, 0.36, 70], [0.53, 0.42, 60], [0.43, 0.48, 80], [0.56, 0.3, 45], [0.6, 0.45, 50], [0.4, 0.38, 50], [0.5, 0.56, 40], [0.36, 0.52, 55]];
  maria.forEach(([u, v, R]) => { g.fillStyle = rg(g, u * w, v * h, R * 0.3, R, [[0, "rgba(98,96,96,.85)"], [1, "rgba(98,96,96,0)"]]); g.beginPath(); g.arc(u * w, v * h, R, 0, 7); g.fill(); });
  for (let i = 0; i < 220; i++) {
    const x = r() * w, y = 30 + r() * (h - 60), R = 2 + r() ** 3 * 26;
    g.fillStyle = "rgba(70,68,66,.35)"; g.beginPath(); g.arc(x + R * 0.15, y + R * 0.15, R, 0, 7); g.fill();
    g.strokeStyle = "rgba(245,242,235,.5)"; g.lineWidth = Math.max(1, R * 0.2); g.beginPath(); g.arc(x - R * 0.1, y - R * 0.1, R, 0, 7); g.stroke();
  }
  // a rayed crater (Tycho-like)
  g.strokeStyle = "rgba(250,248,240,.22)"; g.lineWidth = 3; for (let i = 0; i < 24; i++) { const a = r() * 7, L = 60 + r() * 140; g.beginPath(); g.moveTo(0.47 * w, 0.75 * h); g.lineTo(0.47 * w + Math.cos(a) * L, 0.75 * h + Math.sin(a) * L * 0.6); g.stroke(); }
  grain(g, 10, 4);
  return c;
};
export type Planet = { grp: THREE.Group; body: THREE.Mesh; clouds?: THREE.Mesh; atmo?: THREE.Mesh; mats: THREE.ShaderMaterial[] };
const texMemo = new Map<string, THREE.Texture>();
const memoT = (k: string, f: () => HTMLCanvasElement) => { if (!texMemo.has(k)) texMemo.set(k, T(f())); return texMemo.get(k)!; };
/** lit Earth sphere (+ cloud shell + additive atmosphere shell) */
export const earth = (root: THREE.Object3D, R: number, L: [number, number, number], o: { clouds?: boolean; atmo?: number } = {}): Planet => {
  const grp = new THREE.Group(); root.add(grp);
  const m = litMat(memoT("earth", earthTex), { L, rim: "#6fb4ff", rimK: 1.4, spec: 0.55, gain: 1.45, amb: [0.012, 0.02, 0.05] });
  const body = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 64), m); grp.add(body);
  const mats = [m];
  let clouds: THREE.Mesh | undefined, atmo: THREE.Mesh | undefined;
  if (o.clouds === true) {
    const cm = litMat(memoT("clouds", cloudTex), { L, rim: "#9cc8ff", rimK: 0.2, gain: 1.5, amb: [0.01, 0.01, 0.02], transparent: true });
    clouds = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, 96, 48), cm); grp.add(clouds); mats.push(cm);
  }
  const am = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    uniforms: { L: { value: new THREE.Vector3(...L) }, k: { value: o.atmo ?? 1 } },
    vertexShader: `varying vec3 vN; varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 L; uniform float k; varying vec3 vN; varying vec3 vW; void main(){ vec3 V=normalize(cameraPosition-vW); float f=pow(clamp(1.0-abs(dot(normalize(vN),V)),0.,1.),1.6); float s=smoothstep(-0.4,0.6,dot(normalize(vN),normalize(L))); float a=pow(smoothstep(0.0,0.9,f),3.0)*(1.0-smoothstep(0.92,1.0,f)*0.0); gl_FragColor=vec4(vec3(0.3,0.6,1.3)*a*(0.15+s)*k,1.0); }`,
  });
  atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.09, 96, 48), am); grp.add(atmo);
  return { grp, body, clouds, atmo, mats };
};
export const moon = (root: THREE.Object3D, R: number, L: [number, number, number]): Planet => {
  const grp = new THREE.Group(); root.add(grp);
  const m = litMat(memoT("moon", moonTex), { L, rim: "#cfd8ff", rimK: 0.25, gain: 1.55, amb: [0.012, 0.012, 0.018], wrap: 0.04 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 48), m); grp.add(body);
  return { grp, body, mats: [m] };
};

// ------------------------------------------------------------------ skies / backdrops
export const spaceSky = () => {
  const w = 1024, h = 2048, c = canvas(w, h), g = ctx(c), r = rng(77);
  g.fillStyle = vlg(g, 0, h, ["#02030a", "#050a1e", "#0a1232", "#060b22", "#02030a"]); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const t = r(), x = w * (0.1 + t * 0.85) + (r() - 0.5) * 300, y = h * (0.9 - t * 0.8) + (r() - 0.5) * 300, R = 40 + r() * 140, col = r() < 0.5 ? "90,80,200" : "60,120,230"; g.fillStyle = rg(g, x, y, 0, R, [[0, `rgba(${col},${0.03 + r() * 0.04})`], [1, `rgba(${col},0)`]]); g.fillRect(x - R, y - R, R * 2, R * 2); }
  for (let i = 0; i < 2400; i++) { const x = r() * w, y = r() * h, s = r() < 0.94 ? 0.5 + r() * 0.9 : 1.4 + r() * 1.4; g.fillStyle = `rgba(${220 + r() * 35},${225 + r() * 30},255,${0.25 + r() * 0.75})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  grain(g, 5, 77);
  return c;
};
/** moonlit sea surface (lies flat). Near = bottom of the canvas. */
export const seaTex = () => {
  const w = 1024, h = 2048, c = canvas(w, h), g = ctx(c), r = rng(31);
  g.fillStyle = vlg(g, 0, h, ["#3a4f86", "#1d2d5c", "#122048", "#0b1636", "#070e26"]); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) { const y = r() * h, x = r() * w, L = 6 + (y / h) * 60, a = 0.05 + r() * 0.08; g.strokeStyle = r() < 0.5 ? `rgba(120,150,220,${a})` : `rgba(2,6,20,${a * 2})`; g.lineWidth = 1 + (y / h) * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + L, y); g.stroke(); }
  return c;
};
/** moon glitter path on the water (additive, lies flat) */
export const glitterTex = (seed = 5) => {
  const w = 512, h = 2048, c = canvas(w, h), g = ctx(c), r = rng(seed);
  for (let i = 0; i < 5200; i++) {
    const y = r() * h, sp = 40 + (y / h) * 200, x = w / 2 + (r() + r() + r() - 1.5) * sp, L = 3 + (y / h) * 22 * r(), a = (0.3 + r() * 0.6) * (1 - Math.abs(x - w / 2) / (sp * 1.6));
    if (a <= 0) continue; g.strokeStyle = `rgba(255,236,200,${a})`; g.lineWidth = 0.7 + (y / h) * 1.6; g.beginPath(); g.moveTo(x - L / 2, y); g.lineTo(x + L / 2, y); g.stroke();
  }
  return c;
};
export const sandTex = () => {
  const w = 1024, h = 1024, c = canvas(w, h), g = ctx(c), r = rng(12);
  g.fillStyle = vlg(g, 0, h, ["#1a2140", "#2a2a45", "#3a3348", "#2c2536"]); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "190,180,210" : "10,10,25"},${0.04 + r() * 0.06})`; g.fillRect(r() * w, r() * h, 2, 2); }
  for (let i = 0; i < 40; i++) { const y = r() * h; g.strokeStyle = "rgba(150,160,210,.07)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 8); g.stroke(); }
  return c;
};
/** foam line (additive, lies flat; wide in x) */
export const foamTex = () => {
  const w = 2048, h = 128, c = canvas(w, h), g = ctx(c), r = rng(8);
  g.save(); g.filter = "blur(3px)";
  for (let i = 0; i < 700; i++) { const x = r() * w, y = 64 + (r() - 0.5) * 40 * r(), L = 10 + r() * 90; g.strokeStyle = `rgba(220,230,255,${0.12 + r() * 0.35})`; g.lineWidth = 1 + r() * 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + L, y + (r() - 0.5) * 4); g.stroke(); }
  g.restore();
  return c;
};
export const moonDisc = () => {
  const S = 1024, c = canvas(S, S), g = ctx(c), R = 300;
  g.fillStyle = rg(g, S / 2, S / 2, R * 0.9, S / 2, [[0, "rgba(210,225,255,.55)"], [0.25, "rgba(150,180,255,.18)"], [1, "rgba(120,150,255,0)"]]); g.fillRect(0, 0, S, S);
  g.save(); g.beginPath(); g.arc(S / 2, S / 2, R, 0, 7); g.clip();
  g.drawImage(moonTex(), 256, 0, 512, 512, S / 2 - R, S / 2 - R, R * 2, R * 2);
  g.fillStyle = rg(g, S / 2 - R * 0.25, S / 2 - R * 0.25, R * 0.2, R * 1.1, [[0, "rgba(255,255,250,.35)"], [0.7, "rgba(255,255,255,0)"], [1, "rgba(30,30,60,.35)"]]); g.fillRect(0, 0, S, S);
  g.restore();
  return c;
};
export const headland = (seed: number, col: string, amp: number, light?: boolean) => {
  const w = 2048, h = 400, c = canvas(w, h), g = ctx(c), r = rng(seed);
  const pts: number[][] = []; for (let i = 0; i <= 40; i++) { const x = (i / 40) * w; pts.push([x, 260 - Math.max(0, Math.sin(i * 0.17 + seed) * amp + Math.sin(i * 0.61 + seed) * amp * 0.3 + (r() - 0.5) * 8)]); }
  g.fillStyle = col; g.fill(poly([...pts, [w, h], [0, h]]));
  g.strokeStyle = "rgba(170,190,255,.25)"; g.lineWidth = 3; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  if (light) { const x = w * 0.78, y = pts[31][1]; g.fillStyle = "#0c1024"; g.fillRect(x - 6, y - 60, 12, 62); g.fillStyle = rg(g, x, y - 64, 0, 30, [[0, "rgba(255,230,170,1)"], [1, "rgba(255,200,120,0)"]]); g.fillRect(x - 30, y - 94, 60, 60); }
  return c;
};
export const rocks = (seed: number) => {
  const w = 1024, h = 400, c = canvas(w, h), g = ctx(c), r = rng(seed);
  for (let i = 0; i < 6; i++) {
    const x = 80 + r() * 860, rw = 80 + r() * 160, rh = 60 + r() * 140, p = poly([[x - rw, h], [x - rw * 0.8, h - rh * 0.6], [x - rw * 0.3, h - rh], [x + rw * 0.4, h - rh * 0.9], [x + rw, h - rh * 0.3], [x + rw * 1.05, h]]);
    g.fillStyle = lg(g, x, h - rh, x, h, [[0, "#232a48"], [1, "#090b18"]]); g.fill(p);
    g.save(); g.clip(p); g.strokeStyle = "rgba(190,205,255,.55)"; g.lineWidth = 5; g.beginPath(); g.moveTo(x - rw * 0.8, h - rh * 0.6); g.lineTo(x - rw * 0.3, h - rh); g.lineTo(x + rw * 0.4, h - rh * 0.9); g.stroke(); g.restore();
  }
  return c;
};

// ------------------------------------------------------------------ tide cross-section
export const beachProfile = () => {
  const w = 2048, h = 1024, c = canvas(w, h), g = ctx(c), r = rng(4);
  const p = poly([[0, h], [0, 760], [700, 700], [1300, 520], [1800, 380], [w, 340], [w, h]]);
  g.fillStyle = lg(g, 0, 340, 0, h, [[0, "#6b5a6a"], [0.35, "#3a2f48"], [1, "#120e1e"]]); g.fill(p);
  g.save(); g.clip(p);
  for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "230,210,220" : "10,8,20"},${0.05 + r() * 0.06})`; g.fillRect(r() * w, 300 + r() * (h - 300), 3, 3); }
  for (let k = 1; k < 5; k++) { g.strokeStyle = `rgba(10,8,20,${0.18})`; g.lineWidth = 10; g.beginPath(); g.moveTo(0, 760 + k * 60); g.lineTo(700, 700 + k * 60); g.lineTo(1300, 520 + k * 60); g.lineTo(1800, 380 + k * 60); g.lineTo(w, 340 + k * 60); g.stroke(); }
  g.restore();
  g.strokeStyle = "rgba(255,225,190,.75)"; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 760); g.lineTo(700, 700); g.lineTo(1300, 520); g.lineTo(1800, 380); g.lineTo(w, 340); g.stroke();
  return c;
};
/** water body seen in cross-section: top edge bright (it's the surface), dark body */
export const waterSection = () => {
  const w = 2048, h = 1024, c = canvas(w, h), g = ctx(c), r = rng(6);
  g.fillStyle = vlg(g, 0, h, ["rgba(70,120,220,.92)", "rgba(28,60,150,.94)", "rgba(10,24,70,.97)", "rgba(4,10,34,1)"]); g.fillRect(0, 12, w, h);
  for (let i = 0; i < 300; i++) { const y = 30 + r() * h, x = r() * w; g.strokeStyle = `rgba(150,190,255,${0.05 + r() * 0.08})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + r() * 80, y); g.stroke(); }
  g.save(); g.filter = "blur(6px)"; g.fillStyle = "rgba(190,220,255,.9)"; g.fillRect(0, 6, w, 14); g.restore();
  g.fillStyle = "#e8f2ff"; g.beginPath(); g.moveTo(0, 14); for (let x = 0; x <= w; x += 32) g.lineTo(x, 10 + Math.sin(x * 0.02) * 5); g.lineTo(w, 20); g.lineTo(0, 20); g.fill();
  return c;
};
export const dashLine = (col: string) => {
  const c = canvas(2048, 32), g = ctx(c);
  g.save(); g.filter = "blur(4px)"; g.fillStyle = col; for (let x = 0; x < 2048; x += 64) g.fillRect(x, 8, 38, 16); g.restore();
  g.fillStyle = "#fff6dd"; for (let x = 0; x < 2048; x += 64) g.fillRect(x, 13, 38, 6);
  return c;
};

// ------------------------------------------------------------------ reef
export const waterBack = () => {
  const w = 1024, h = 2048, c = canvas(w, h), g = ctx(c), r = rng(19);
  g.fillStyle = vlg(g, 0, h, ["#2c7fa8", "#135a86", "#0a3560", "#061d3c", "#030c20"]); g.fillRect(0, 0, w, h);
  g.save(); g.globalCompositeOperation = "lighter"; g.filter = "blur(18px)";
  for (let i = 0; i < 12; i++) { const x = 200 + r() * 600, s = 20 + r() * 50; g.fillStyle = `rgba(160,220,255,${0.05 + r() * 0.06})`; g.fill(poly([[x - s, 0], [x + s, 0], [x + s * 4 + (x - 512) * 0.8, h * 0.9], [x - s * 4 + (x - 512) * 0.8, h * 0.9]])); }
  g.restore();
  g.fillStyle = rg(g, 520, 140, 0, 300, [[0, "rgba(235,245,255,.55)"], [1, "rgba(200,230,255,0)"]]); g.fillRect(0, 0, w, 600);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(200,230,255,${0.05 + r() * 0.12})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 2.5, 0, 7); g.fill(); }
  return c;
};
export const coral = (seed: number, cols: [string, string], kind: "branch" | "fan" | "brain") => {
  const w = 1024, h = 1024, c = canvas(w, h), g = ctx(c), r = rng(seed);
  g.lineCap = "round";
  if (kind === "brain") {
    const p = new Path2D(); p.ellipse(512, 840, 380, 200, 0, Math.PI, 0); p.lineTo(892, 1024); p.lineTo(132, 1024); p.closePath();
    g.fillStyle = rg(g, 420, 700, 40, 420, [[0, cols[0]], [1, cols[1]]]); g.fill(p);
    g.save(); g.clip(p); g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 9;
    for (let i = 0; i < 26; i++) { g.beginPath(); let x = 140 + r() * 740, y = 680 + r() * 300; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 90; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = "rgba(255,240,230,.5)"; g.lineWidth = 8; g.beginPath(); g.ellipse(512, 840, 372, 192, 0, Math.PI * 1.1, Math.PI * 1.7); g.stroke(); g.restore();
    return c;
  }
  const br = (x: number, y: number, a: number, L: number, lw: number, d: number) => {
    const x2 = x + Math.sin(a) * L, y2 = y - Math.cos(a) * L;
    g.strokeStyle = lg(g, x, y, x2, y2, [[0, cols[1]], [1, cols[0]]]); g.lineWidth = lw; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + (r() - 0.5) * 30, (y + y2) / 2, x2, y2); g.stroke();
    if (d <= 0) { g.fillStyle = cols[0]; g.beginPath(); g.arc(x2, y2, lw * 0.62, 0, 7); g.fill(); return; }
    const n = kind === "fan" ? 3 : 2;
    for (let i = 0; i < n; i++) br(x2, y2, a + (i - (n - 1) / 2) * (kind === "fan" ? 0.42 : 0.6) + (r() - 0.5) * 0.3, L * (0.72 + r() * 0.12), lw * 0.74, d - 1);
  };
  br(512, 1024, 0, 240, kind === "fan" ? 34 : 58, kind === "fan" ? 5 : 4);
  return c;
};
export const reefFloor = () => {
  const w = 1024, h = 1024, c = canvas(w, h), g = ctx(c), r = rng(29);
  g.fillStyle = vlg(g, 0, h, ["#0b2a48", "#123a58", "#1d4a62", "#264f60"]); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "160,200,220" : "2,10,25"},${0.04 + r() * 0.06})`; g.fillRect(r() * w, r() * h, 3, 3); }
  // caustics
  g.strokeStyle = "rgba(170,230,255,.12)"; g.lineWidth = 3; for (let i = 0; i < 160; i++) { const x = r() * w, y = r() * h, R = 10 + r() * 30; g.beginPath(); g.ellipse(x, y, R, R * 0.5, 0, 0, 5); g.stroke(); }
  return c;
};

// ------------------------------------------------------------------ spinning top, table, hand
export const topTex = () => {
  const w = 1024, h = 256, c = canvas(w, h), g = ctx(c);
  const cols = ["#d8452e", "#f0c060", "#2a62b8", "#f0c060"];
  for (let i = 0; i < 16; i++) { g.fillStyle = cols[i % 4]; g.fillRect((i * w) / 16, 0, w / 16 + 1, h); }
  g.fillStyle = "rgba(255,255,255,.08)"; for (let y = 0; y < h; y += 12) g.fillRect(0, y, w, 3);
  grain(g, 10, 2);
  return c;
};
export const topGeometry = () => {
  const pts: THREE.Vector2[] = [];
  const prof: [number, number][] = [[0.0, 0.0], [0.03, 0.02], [0.12, 0.14], [0.26, 0.3], [0.38, 0.42], [0.42, 0.48], [0.4, 0.53], [0.3, 0.58], [0.08, 0.62], [0.06, 0.66], [0.06, 0.8], [0.04, 0.84], [0.0, 0.85]];
  prof.forEach(([x, y]) => pts.push(new THREE.Vector2(x, y)));
  return new THREE.LatheGeometry(pts, 96);
};
export const tableTex = () => {
  const w = 1024, h = 1024, c = canvas(w, h), g = ctx(c), r = rng(51);
  g.fillStyle = vlg(g, 0, h, ["#2a1408", "#4a240e", "#6a3614", "#4a240e"]); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { const y = r() * h; g.strokeStyle = `rgba(${r() < 0.5 ? "20,8,2" : "150,90,40"},${0.08 + r() * 0.1})`; g.lineWidth = 1 + r() * 4; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x * 0.006 + i) * 10); g.stroke(); }
  return c;
};
export const warmBack = () => {
  const w = 1024, h = 2048, c = canvas(w, h), g = ctx(c), r = rng(61);
  g.fillStyle = vlg(g, 0, h, ["#0a0406", "#1c0a08", "#3a1a0e", "#1c0a08", "#080304"]); g.fillRect(0, 0, w, h);
  g.fillStyle = rg(g, w / 2, h * 0.52, 0, 700, [[0, "rgba(255,150,70,.35)"], [1, "rgba(255,120,60,0)"]]); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 30; i++) { const x = r() * w, y = h * 0.3 + r() * h * 0.4, R = 20 + r() * 60; g.fillStyle = rg(g, x, y, 0, R, [[0, `rgba(255,${150 + r() * 60},90,${0.08 + r() * 0.12})`], [1, "rgba(255,150,90,0)"]]); g.fillRect(x - R, y - R, R * 2, R * 2); }
  grain(g, 6, 61);
  return c;
};
export const hand = () => {
  const w = 800, h = 700, c = canvas(w, h), g = ctx(c);
  const draw = (q: G) => {
    q.beginPath(); q.ellipse(400, 260, 190, 120, 0.12, 0, 7); q.fill(); // palm (from above, open)
    [[-150, -0.55, 200], [-60, -0.18, 250], [30, 0.08, 255], [120, 0.32, 225]].forEach(([dx, a, L]) => { q.save(); q.translate(400 + dx, 300); q.rotate(a); q.beginPath(); q.roundRect(-30, 0, 60, L, 30); q.fill(); q.restore(); });
    q.save(); q.translate(570, 230); q.rotate(-1.1); q.beginPath(); q.roundRect(-34, 0, 68, 190, 34); q.fill(); q.restore(); // thumb
    q.beginPath(); q.roundRect(260, -40, 270, 220, 80); q.fill(); // wrist
  };
  g.save(); g.translate(-8, -10); g.fillStyle = "#FFD9A4"; draw(g); g.restore();
  const B = canvas(w, h), b = ctx(B); b.fillStyle = "#000"; draw(b); b.globalCompositeOperation = "source-in"; b.fillStyle = lg(b, 0, 0, w, h, [[0, "#e0a27a"], [0.5, "#a8603e"], [1, "#3a1a10"]]); b.fillRect(0, 0, w, h);
  g.drawImage(B, 0, 0);
  return c;
};

// ------------------------------------------------------------------ fossil coral + pedestal + spot
export const fossil = () => {
  const w = 900, h = 1200, c = canvas(w, h), g = ctx(c), r = rng(71);
  // horn coral, curved cone, tip bottom-left, cup top
  const body = new Path2D(); body.moveTo(330, 1150); body.bezierCurveTo(200, 900, 210, 520, 230, 260); body.lineTo(690, 230); body.bezierCurveTo(640, 560, 520, 900, 380, 1160); body.closePath();
  g.fillStyle = lg(g, 200, 0, 700, 0, [[0, "#f2d6a2"], [0.35, "#d8aa66"], [0.75, "#9a6a34"], [1, "#4a2c12"]]); g.fill(body);
  g.save(); g.clip(body);
  // growth bands (yearly) + fine daily lines
  for (let y = 1150; y > 230; y -= 3.2) { const k = (1150 - y) / 920; g.strokeStyle = `rgba(70,40,12,${0.1 + r() * 0.1})`; g.lineWidth = 1; g.beginPath(); g.ellipse(460 - k * 0, y, 260 * k + 60, 18 + 20 * k, -0.05, 0, Math.PI); g.stroke(); }
  for (let y = 1120; y > 260; y -= 70 + r() * 20) { const k = (1150 - y) / 920; g.strokeStyle = "rgba(60,30,8,.55)"; g.lineWidth = 7; g.beginPath(); g.ellipse(460, y, 260 * k + 60, 18 + 20 * k, -0.05, 0, Math.PI); g.stroke(); g.strokeStyle = "rgba(255,236,190,.35)"; g.lineWidth = 3; g.beginPath(); g.ellipse(460, y - 6, 260 * k + 60, 18 + 20 * k, -0.05, 0, Math.PI); g.stroke(); }
  g.fillStyle = lg(g, 230, 0, 700, 0, [[0, "rgba(255,245,215,.45)"], [0.3, "rgba(255,240,200,0)"], [0.85, "rgba(30,10,0,0)"], [1, "rgba(30,10,0,.5)"]]); g.fillRect(0, 0, w, h);
  g.restore();
  // cup with septa
  g.fillStyle = rg(g, 460, 245, 10, 240, [[0, "#3a200c"], [1, "#7a5026"]]); g.beginPath(); g.ellipse(460, 245, 232, 46, -0.06, 0, 7); g.fill();
  g.strokeStyle = "rgba(240,210,160,.6)"; g.lineWidth = 3; for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2; g.beginPath(); g.moveTo(460, 245); g.lineTo(460 + Math.cos(a) * 225, 245 + Math.sin(a) * 42); g.stroke(); }
  g.strokeStyle = "#fbe7bd"; g.lineWidth = 6; g.beginPath(); g.ellipse(460, 245, 232, 46, -0.06, 0, 7); g.stroke();
  grain(g, 12, 7);
  return c;
};
export const pedestal = () => {
  const w = 900, h = 700, c = canvas(w, h), g = ctx(c);
  g.fillStyle = lg(g, 0, 0, w, 0, [[0, "#1a0c08"], [0.3, "#5a2e1a"], [0.55, "#3a1c10"], [1, "#0c0504"]]); g.fillRect(120, 80, 660, h);
  g.fillStyle = rg(g, 450, 80, 10, 360, [[0, "#c88a52"], [1, "#4a2412"]]); g.beginPath(); g.ellipse(450, 80, 330, 62, 0, 0, 7); g.fill();
  g.strokeStyle = "rgba(255,210,150,.8)"; g.lineWidth = 4; g.beginPath(); g.ellipse(450, 80, 330, 62, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  grain(g, 8, 5);
  return c;
};
export const spotCone = () => {
  const w = 512, h = 1024, c = canvas(w, h), g = ctx(c);
  g.save(); g.filter = "blur(6px)";
  g.fillStyle = vlg(g, 0, h, ["rgba(255,225,170,.9)", "rgba(255,210,150,.4)", "rgba(255,200,140,.18)"]);
  g.fill(poly([[226, 0], [286, 0], [500, h], [12, h]]));
  g.restore();
  return c;
};
export const spotPool = () => {
  const c = canvas(512, 256), g = ctx(c);
  g.setTransform(1, 0, 0, 0.5, 0, 0);
  g.fillStyle = rg(g, 256, 256, 0, 256, [[0, "rgba(255,220,160,.8)"], [0.6, "rgba(255,200,130,.3)"], [1, "rgba(255,190,120,0)"]]);
  g.fillRect(0, 0, 512, 512);
  return c;
};

// ------------------------------------------------------------------ eclipse, axis, icons
export const corona = () => {
  const S = 1024, c = canvas(S, S), g = ctx(c), r = rng(3);
  g.save(); g.filter = "blur(6px)";
  for (let i = 0; i < 90; i++) { const a = r() * 7, L = 220 + r() * 260; g.strokeStyle = `rgba(255,${230 + r() * 25},${200 + r() * 55},${0.08 + r() * 0.15})`; g.lineWidth = 4 + r() * 14; g.beginPath(); g.moveTo(S / 2 + Math.cos(a) * 200, S / 2 + Math.sin(a) * 200); g.lineTo(S / 2 + Math.cos(a) * L, S / 2 + Math.sin(a) * L); g.stroke(); }
  g.restore();
  g.fillStyle = rg(g, S / 2, S / 2, 190, 420, [[0, "rgba(255,250,235,1)"], [0.08, "rgba(255,240,210,.7)"], [0.35, "rgba(255,220,180,.2)"], [1, "rgba(255,200,160,0)"]]); g.fillRect(0, 0, S, S);
  return c;
};
export const sunBall = () => {
  const S = 1024, c = canvas(S, S), g = ctx(c);
  g.fillStyle = rg(g, S / 2, S / 2, 0, S / 2, [[0, "rgba(255,255,245,1)"], [0.36, "rgba(255,245,210,1)"], [0.4, "rgba(255,220,150,.75)"], [0.6, "rgba(255,180,100,.22)"], [1, "rgba(255,150,80,0)"]]); g.fillRect(0, 0, S, S);
  return c;
};
export const blackDisc = () => { const c = canvas(512, 512), g = ctx(c); g.fillStyle = "#020208"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); return c; };
export const ghostRing = () => neon(512, 512, (g) => { g.setLineDash([28, 22]); g.beginPath(); g.arc(256, 256, 190, 0, 7); g.stroke(); }, "#9fc0ff", 9);
export const iconWave = () => neon(512, 512, (g) => { for (let k = 0; k < 2; k++) { g.beginPath(); for (let x = 70; x <= 442; x += 6) { const y = 220 + k * 110 + Math.sin((x - 70) / 372 * Math.PI * 2) * 40; x === 70 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } }, "#7fc8ff", 18);
export const iconClock = () => neon(512, 512, (g) => { g.beginPath(); g.arc(256, 256, 180, 0, 7); g.stroke(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(256 + Math.cos(a) * 150, 256 + Math.sin(a) * 150); g.lineTo(256 + Math.cos(a) * 170, 256 + Math.sin(a) * 170); g.stroke(); } }, "#FFC86B", 16);
export const iconBrake = () => neon(512, 512, (g) => { g.beginPath(); g.arc(256, 256, 180, 0, 7); g.stroke(); g.beginPath(); g.arc(256, 256, 60, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.arc(256 + Math.cos(a) * 120, 256 + Math.sin(a) * 120, 12, 0, 7); g.fill(); } g.beginPath(); g.arc(256, 256, 215, -2.4, -0.7); g.stroke(); }, "#FF8A5C", 16);
export const handLine = (col: string, lw: number) => neon(64, 512, (g) => { g.beginPath(); g.moveTo(32, 480); g.lineTo(32, 60); g.stroke(); }, col, lw);
export const axisLine = () => neon(128, 2048, (g) => { g.beginPath(); g.moveTo(64, 40); g.lineTo(64, 2008); g.stroke(); }, "#FFD58C", 14);
export const ruler = () => {
  const w = 1400, h = 260, c = canvas(w, h), g = ctx(c);
  g.fillStyle = lg(g, 0, 20, 0, 240, [[0, "#FBEBC0"], [0.5, "#EED197"], [1, "#B98E45"]]); g.fill(rr(20, 30, w - 40, 200, 18));
  g.fillStyle = "#3B2610"; for (let i = 0; i <= 50; i++) { const x = 60 + i * 25.6, L = i % 10 === 0 ? 90 : i % 5 === 0 ? 64 : 40; g.fillRect(x - 2, 30, 4, L); if (i % 10 === 0) { g.font = "700 46px 'Segoe UI', Arial"; g.textAlign = "center"; g.fillText(String(i / 10), x, 190); } }
  return c;
};
