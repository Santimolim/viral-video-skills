// Real 3D sets for "La Lambada nació llorando": lit geometry + shadow-casting lights, toy-like stylised props
// (R14 look: glossy smooth shapes, one strong key light, coloured fill, dark falloff handled by the grade).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { geoPath } from "d3-geo";
import { feature } from "topojson-client";
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore json without types
import atlas from "world-atlas/countries-50m.json";
import { canvas, ctex, ctx, grain, lg, rg, rng, rr, vlg } from "./paint";
import type { Stage, V3 } from "./stage";
import { std } from "./doll";
import { MAP, mapProj } from "./painters";

export const tx = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const shadowAll = (o: THREE.Object3D, cast = true, receive = true) => { o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = cast; m.receiveShadow = receive; } }); return o; };
export const glowMat = (col: string, k: number) => { const m = new THREE.MeshBasicMaterial({ color: col, toneMapped: false }); m.color.multiplyScalar(k); return m; };

// ------------------------------------------------------------------ lights
export type RigOpt = {
  key?: { pos: V3; target?: V3; col: string; i: number; box?: number; map?: number };
  spot?: { pos: V3; target: V3; angle: number; pen?: number; col: string; i: number };
  hemi: [string, string, number];
  fills?: { pos: V3; col: string; i: number; dist?: number }[];
};
export const rig = (S: Stage, o: RigOpt) => {
  const R = S.root;
  R.add(new THREE.HemisphereLight(o.hemi[0], o.hemi[1], o.hemi[2]));
  let key: THREE.DirectionalLight | THREE.SpotLight | null = null;
  if (o.key) {
    const L = new THREE.DirectionalLight(o.key.col, o.key.i); L.position.set(...o.key.pos);
    L.target.position.set(...(o.key.target ?? [0, 0, 0])); R.add(L, L.target);
    L.castShadow = true; const b = o.key.box ?? 8, sc = L.shadow.camera as THREE.OrthographicCamera;
    sc.left = -b; sc.right = b; sc.top = b; sc.bottom = -b; sc.near = 0.5; sc.far = 200;
    L.shadow.mapSize.set(o.key.map ?? 2048, o.key.map ?? 2048); L.shadow.bias = -0.0004; L.shadow.normalBias = 0.02; L.shadow.radius = 4;
    key = L;
  }
  if (o.spot) {
    const L = new THREE.SpotLight(o.spot.col, o.spot.i, 0, o.spot.angle, o.spot.pen ?? 0.6, 0); L.position.set(...o.spot.pos);
    L.target.position.set(...o.spot.target); R.add(L, L.target);
    L.castShadow = true; L.shadow.mapSize.set(2048, 2048); L.shadow.bias = -0.0003; L.shadow.normalBias = 0.015; L.shadow.radius = 5; L.shadow.camera.near = 0.5; L.shadow.camera.far = 40;
    key = L;
  }
  (o.fills ?? []).forEach((f) => { const p = new THREE.PointLight(f.col, f.i, f.dist ?? 0, 0); p.position.set(...f.pos); R.add(p); });
  return key;
};
/** lit floor that receives shadows */
export const floor = (S: Stage, col: string, o: { w?: number; d?: number; x?: number; z?: number; map?: THREE.Texture; rough?: number; rep?: number } = {}) => {
  const m = new THREE.MeshStandardMaterial(o.map ? { color: col, roughness: o.rough ?? 0.8, map: o.map } : { color: col, roughness: o.rough ?? 0.8 });
  if (o.map && o.rep) { o.map.wrapS = o.map.wrapT = THREE.RepeatWrapping; o.map.repeat.set(o.rep, o.rep * ((o.d ?? 60) / (o.w ?? 60))); }
  const p = new THREE.Mesh(new THREE.PlaneGeometry(o.w ?? 60, o.d ?? 60).rotateX(-Math.PI / 2), m);
  p.position.set(o.x ?? 0, 0, o.z ?? 0); p.receiveShadow = true; S.root.add(p); return p;
};
/** triangular roof prism, ridge along x (alongX) or z */
export const prism = (len: number, halfW: number, h: number, m: THREE.Material, alongX = true) => {
  const sh = new THREE.Shape([new THREE.Vector2(-halfW, 0), new THREE.Vector2(halfW, 0), new THREE.Vector2(0, h)]);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); geo.translate(0, 0, -len / 2); if (alongX) geo.rotateY(Math.PI / 2);
  return new THREE.Mesh(geo, m);
};
export const add = <T extends THREE.Object3D>(S: Stage, o: T, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; S.root.add(o); return o; };

// ------------------------------------------------------------------ textures
export const woodTex = (base: [string, string] = ["#6a3418", "#3a1a0a"], seed = 5) => cachedTx("wood" + base.join() + seed, () => {
  const w = 1024, h = 1024, c = canvas(w, h), g = ctx(c), r = rng(seed);
  g.fillStyle = vlg(g, 0, h, [base[0], base[1], base[0]]); g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) { const y = r() * h; g.strokeStyle = `rgba(${r() < 0.5 ? "20,8,2" : "190,110,50"},${0.06 + r() * 0.08})`; g.lineWidth = 1 + r() * 5; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 64) g.lineTo(x, y + Math.sin(x * 0.004 + i) * 12); g.stroke(); }
  grain(g, 7, seed); return c;
});
const txMemo = new Map<string, THREE.Texture>();
export const cachedTx = (k: string, f: () => HTMLCanvasElement) => { if (!txMemo.has(k)) txMemo.set(k, tx(f())); return txMemo.get(k)!; };
const facade = (col: string, seed: number, trim: string) => cachedTx("fac" + col + seed, () => {
  const w = 512, h = 640, c = canvas(w, h), g = ctx(c), r = rng(seed);
  g.fillStyle = col; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(0,0,0,.08)"; for (let i = 0; i < 40; i++) g.fillRect(r() * w, r() * h, 20 + r() * 80, 6 + r() * 20);
  g.fillStyle = trim; g.fillRect(0, h - 60, w, 60); g.fillRect(0, 0, w, 26);
  const win = (x: number, y: number, ww: number, hh: number, lit: boolean) => {
    g.fillStyle = trim; g.fill(rr(x - 12, y - 12, ww + 24, hh + 24, 8));
    g.fillStyle = lit ? lg(g, 0, y, 0, y + hh, [[0, "#ffe2a0"], [1, "#ff9a50"]]) : "#2a2030"; g.fill(rr(x, y, ww, hh, 4));
    g.fillStyle = trim; g.fillRect(x + ww / 2 - 4, y, 8, hh);
  };
  win(70, 110, 110, 150, r() < 0.6); win(w - 180, 110, 110, 150, r() < 0.6);
  win(70, 360, 110, 150, r() < 0.5);
  g.fillStyle = trim; g.fill(rr(w - 210, 330, 150, h - 330, [70, 70, 0, 0])); g.fillStyle = "#5a2a14"; g.fill(rr(w - 196, 346, 122, h - 346, [60, 60, 0, 0]));
  grain(g, 8, seed); return c;
});

// ------------------------------------------------------------------ turntable (record player on a wooden plinth)
export const VINYL_C: V3 = [-0.36, 0.42, -0.2];
export const turntable3d = (S: Stage, labels: THREE.Texture[]) => {
  const g = new THREE.Group();
  const pl = new THREE.Mesh(new RoundedBoxGeometry(3.3, 0.34, 2.5, 4, 0.08), std("#ffffff", 0.45, woodTex())); pl.position.y = 0.17; g.add(pl);
  const feet = [[-1.4, -1.05], [1.4, -1.05], [-1.4, 1.05], [1.4, 1.05]];
  feet.forEach(([x, z]) => { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.06, 20), std("#1a1618", 0.4)); f.position.set(x, -0.0, z); g.add(f); });
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.06, 64), new THREE.MeshStandardMaterial({ color: "#8a8690", metalness: 0.85, roughness: 0.3 }));
  platter.position.set(VINYL_C[0], 0.37, VINYL_C[2]); g.add(platter);
  const rec = new THREE.Group(); rec.position.set(VINYL_C[0], 0.4, VINYL_C[2]); g.add(rec);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.025, 72), std("#0c0b0e", 0.25)); rec.add(body);
  const discs = labels.map((t, i) => {
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, transparent: i > 0, opacity: 1, color: "#d8d0c8" });
    const d = new THREE.Mesh(new THREE.CircleGeometry(1.0, 96).rotateX(-Math.PI / 2), m); d.position.y = 0.0135 + i * 0.0004; rec.add(d); return d;
  });
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 12), new THREE.MeshStandardMaterial({ color: "#d8d4dc", metalness: 1, roughness: 0.2 })); spindle.position.set(VINYL_C[0], 0.45, VINYL_C[2]); g.add(spindle);
  // tonearm
  const metal = new THREE.MeshStandardMaterial({ color: "#d8d4dc", metalness: 0.9, roughness: 0.25 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 32), std("#1e1b20", 0.35)); base.position.set(1.05, 0.4, -0.85); g.add(base);
  const arm = new THREE.Group(); arm.position.set(1.05, 0.52, -0.85); g.add(arm);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 16), metal); post.position.y = -0.03; arm.add(post);
  const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 24), std("#2a2730", 0.3)); cw.rotation.x = Math.PI / 2; cw.position.z = -0.22; arm.add(cw);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.45, 14), metal); tube.rotation.x = Math.PI / 2; tube.position.set(0, 0, 0.66); arm.add(tube);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.05, 0.2, 2, 0.015), std("#1a1618", 0.3)); head.position.set(-0.04, -0.06, 1.42); head.rotation.y = 0.35; arm.add(head);
  const armYaw = (k: number) => { arm.rotation.y = -0.52 + 0.1 * k; arm.rotation.x = 0.03; }; armYaw(0);
  const rest = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 10), metal); rest.position.set(1.35, 0.42, 0.25); g.add(rest);
  // knobs + pilot light
  [[1.05, 0.85], [1.35, 0.85]].forEach(([x, z]) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.07, 28), new THREE.MeshStandardMaterial({ color: "#e8d2a0", metalness: 0.7, roughness: 0.3 })); k.position.set(x, 0.375, z); g.add(k); });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), glowMat("#ff5a3a", 4)); led.position.set(1.2, 0.35, 1.05); g.add(led);
  shadowAll(g); discs.forEach((d) => (d.castShadow = false));
  S.root.add(g);
  const setLabel = (i: number, k: number) => discs.forEach((d, j) => { const m = d.material as THREE.MeshStandardMaterial; if (j === 0) return; m.opacity = j === i ? k : 0; d.visible = j === i && k > 0.001; });
  return { g, rec, setLabel, spin: (a: number) => (rec.rotation.y = -a), armYaw };
};

// ------------------------------------------------------------------ fiesta street props
export const house = (S: Stage, x: number, z: number, w: number, h: number, col: string, seed: number, ry = 0) => {
  const g = new THREE.Group(), trim = "#f6ecd6";
  const side = std(col, 0.85), fac = new THREE.MeshStandardMaterial({ map: facade(col, seed, trim), roughness: 0.85 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3), [side, side, side, side, fac, side]); b.position.y = h / 2; g.add(b);
  const cor = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.18, 3.2), std(trim, 0.7)); cor.position.y = h + 0.05; g.add(cor);
  const roof = prism(w + 0.3, 1.75, 1.0, std("#b0502e", 0.7)); roof.position.y = h + 0.12; g.add(roof);
  shadowAll(g); return add(S, g, x, 0, z, ry);
};
/** bulbs hanging on a sagging wire between two points; returns the bulb meshes */
export const bulbString = (S: Stage, a: V3, b: V3, n: number, cols: string[], sag = 0.5) => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  S.root.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.012, 5), std("#1a1418", 0.6)));
  return Array.from({ length: n }, (_, i) => {
    const p = curve.getPoint((i + 0.5) / n);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), glowMat(cols[i % cols.length], 3.2)); m.position.copy(p).add(new THREE.Vector3(0, -0.08, 0)); S.root.add(m); return m;
  });
};
export const palm3d = (S: Stage, x: number, z: number, h: number, seed: number, lean = 0.15) => {
  const g = new THREE.Group(), r = rng(seed);
  const pts = Array.from({ length: 8 }, (_, i) => { const u = i / 7; return new THREE.Vector3(Math.sin(u * 1.4) * lean * h, u * h, 0); });
  const curve = new THREE.CatmullRomCurve3(pts);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.13, 10), std("#7a5634", 0.85));
  const pos = trunk.geometry.attributes.position as THREE.BufferAttribute; // taper
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / h, c = curve.getPoint(Math.min(1, Math.max(0, y))); const k = 1.25 - 0.55 * y; pos.setX(i, c.x + (pos.getX(i) - c.x) * k); pos.setZ(i, c.z + (pos.getZ(i) - c.z) * k); }
  trunk.geometry.computeVertexNormals(); g.add(trunk);
  const top = curve.getPoint(1), leaf = std("#2f7a3a", 0.6), leaf2 = std("#3f9446", 0.6);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + r() * 0.3, L = 1.5 + r() * 0.5;
    const lg2 = new THREE.Group(); lg2.position.copy(top); lg2.rotation.y = a; g.add(lg2);
    const fr = new THREE.Group(); fr.rotation.z = -0.25 - r() * 0.35; lg2.add(fr);
    for (let k = 0; k < 5; k++) { const u = k / 5; const s = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 6), k % 2 ? leaf : leaf2); s.scale.set(L * 0.22, 0.04, 0.55 - u * 0.35); s.position.set(u * L, -u * u * L * 0.55, 0); s.rotation.z = -u * 0.9; fr.add(s); }
  }
  [0, 1, 2].forEach((i) => { const c = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), std("#5a3a1a", 0.5)); c.position.copy(top).add(new THREE.Vector3(Math.cos(i * 2.1) * 0.12, -0.12, Math.sin(i * 2.1) * 0.12)); g.add(c); });
  shadowAll(g, true, false); return add(S, g, x, 0, z);
};
export const boombox3d = (scale = 1) => {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.52, 0.3, 4, 0.06), std("#d03a2a", 0.35)); body.position.y = 0.26; g.add(body);
  const grill = std("#141016", 0.6), rim = new THREE.MeshStandardMaterial({ color: "#d8d4dc", metalness: 0.9, roughness: 0.25 });
  [-0.29, 0.29].forEach((x) => {
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 36), rim); r1.position.set(x, 0.24, 0.155); g.add(r1);
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 36), grill); sp.rotation.x = Math.PI / 2; sp.position.set(x, 0.24, 0.15); g.add(sp);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 10), rim); cap.scale.z = 0.5; cap.position.set(x, 0.24, 0.17); g.add(cap);
  });
  const deck = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.16, 0.03, 2, 0.01), std("#2a2228", 0.3)); deck.position.set(0, 0.25, 0.155); g.add(deck);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 10, 30, Math.PI), std("#1a1418", 0.4)); handle.position.set(0, 0.5, 0); g.add(handle);
  [-0.38, -0.3, 0.3, 0.38].forEach((x, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.04), i < 2 ? std("#f2b33d", 0.4) : std("#e8e2d8", 0.4)); b.position.set(x, 0.535, 0.06); g.add(b); });
  g.scale.setScalar(scale); return shadowAll(g);
};
export const bus3d = () => {
  const g = new THREE.Group();
  const paint = std("#f2b33d", 0.35), red = std("#d0402e", 0.4), glass = new THREE.MeshStandardMaterial({ color: "#1a2a3a", roughness: 0.1, metalness: 0.4 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(5.2, 1.9, 2.1, 5, 0.22), paint); body.position.y = 1.35; g.add(body);
  const stripe = new THREE.Mesh(new RoundedBoxGeometry(5.22, 0.3, 2.12, 2, 0.08), red); stripe.position.y = 0.75; g.add(stripe);
  const win = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.6, 2.14, 2, 0.08), glass); win.position.set(-0.1, 1.75, 0); g.add(win);
  const ws = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.8, 1.8, 2, 0.04), glass); ws.position.set(2.58, 1.7, 0); g.add(ws);
  const rack = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 1.7), std("#3a2a20", 0.6)); rack.position.set(-0.3, 2.37, 0); g.add(rack);
  [["#2fa59a", -1.2], ["#e8604c", -0.4], ["#7a4a8a", 0.5]].forEach(([c, x]) => { const bag = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.35, 0.8, 2, 0.08), std(c as string, 0.7)); bag.position.set(x as number, 2.6, 0.1); g.add(bag); });
  const tire = std("#141214", 0.8), hub = new THREE.MeshStandardMaterial({ color: "#c8c4cc", metalness: 0.8, roughness: 0.3 });
  [-1.7, 1.7].forEach((x) => [-1, 1].forEach((s) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 24), tire); w.rotation.x = Math.PI / 2; w.position.set(x, 0.42, s * 1.0); g.add(w); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.32, 16), hub); h.rotation.x = Math.PI / 2; h.position.copy(w.position); g.add(h); }));
  [[2.62, 0.95, 0.75], [2.62, 0.95, -0.75]].forEach(([x, y, z]) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), glowMat("#fff0c0", 3)); l.position.set(x, y, z); g.add(l); });
  return shadowAll(g);
};

// ------------------------------------------------------------------ cassette
const cassetteLabel = () => cachedTx("casLabel", () => {
  const w = 1024, h = 640, c = canvas(w, h), g = ctx(c);
  g.fillStyle = lg(g, 0, 0, 0, h, [[0, "#f6ecda"], [1, "#e0cdaa"]]); g.fillRect(0, 0, w, h);
  g.fillStyle = "#2fa59a"; g.fillRect(0, 60, w, 34); g.fillStyle = "#e8604c"; g.fillRect(0, 100, w, 16); g.fillStyle = "#f2b33d"; g.fillRect(0, 122, w, 10);
  g.fillStyle = "#3b2610"; g.font = "700 64px 'Segoe UI', Arial"; g.textAlign = "left"; g.fillText("Llorando se fue", 60, 230);
  g.font = "600 40px 'Segoe UI', Arial"; g.fillStyle = "rgba(59,38,16,.75)"; g.fillText("Bolivia · 1981", 60, 290);
  g.fillStyle = "#1a161e"; g.fill(rr(170, 340, 684, 230, 115));
  grain(g, 8, 3); return c;
});
export const cassette3d = () => {
  const g = new THREE.Group();
  const shell = std("#2a2530", 0.3);
  const body = new THREE.Mesh(new RoundedBoxGeometry(2.6, 1.65, 0.28, 4, 0.08), shell); g.add(body);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.375), new THREE.MeshStandardMaterial({ map: cassetteLabel(), roughness: 0.75 })); lab.position.set(0, 0.06, 0.142); g.add(lab);
  const win = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.36, 0.02, 2, 0.08), new THREE.MeshStandardMaterial({ color: "#3a2a24", roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.55 })); win.position.set(0, -0.2, 0.155); g.add(win);
  const reels = [-0.5, 0.5].map((x) => {
    const r = new THREE.Group(); r.position.set(x, -0.2, 0.146); g.add(r);
    const hubM = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 32), std("#f4efe6", 0.35)); hubM.rotation.x = Math.PI / 2; r.add(hubM);
    for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.03), std("#1a161e", 0.5)); const a = (i / 6) * Math.PI * 2; t.position.set(Math.cos(a) * 0.08, Math.sin(a) * 0.08, 0.01); t.rotation.z = a + Math.PI / 2; r.add(t); }
    return r;
  });
  const tape = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.012, 40), std("#4a2a18", 0.4)); tape.rotation.x = Math.PI / 2; tape.position.set(-0.5, -0.2, 0.138); g.add(tape);
  [-0.95, -0.4, 0.4, 0.95].forEach((x) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 12), new THREE.MeshStandardMaterial({ color: "#c8c4cc", metalness: 1, roughness: 0.2 })); s.rotation.x = Math.PI / 2; s.position.set(x, 0.66, 0); g.add(s); });
  const lip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.3), shell); lip.position.set(0, -0.78, 0.02); g.add(lip);
  return { g: shadowAll(g), reels };
};

// ------------------------------------------------------------------ Andes terrain (displaced heightfield, flat-shaded, snow by height)
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const ridged = (x: number, y: number) => { let s = 0, a = 0.55, f = 1; for (let o = 0; o < 5; o++) { s += a * (1 - Math.abs(vnoise(x * f, y * f) * 2 - 1)) ** 2; a *= 0.5; f *= 2.03; } return s; };
const sstep = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const andesHeight = (x: number, z: number) => {
  // v3: the big range sits far back (z < -35) so it reads as distant peaks above a valley, not a wall
  const far = sstep(-32, -90, z), near = Math.abs(x) > 10 ? sstep(10, 24, Math.abs(x)) * sstep(2, -14, z) : 0;
  const big = ridged(x * 0.025 + 3.1, z * 0.03) * 40 * far;
  const mid = ridged(x * 0.07, z * 0.07 + 7) * 6 * Math.max(near, sstep(-14, -32, z) * (1 - far * 0.6));
  const roll = (vnoise(x * 0.25, z * 0.25) - 0.5) * 0.5 * sstep(5, 12, Math.hypot(x, z + 3));
  return big + mid + roll;
};
export const andesTerrain = (S: Stage, mode: "dawn" | "sunset") => {
  const W = 260, D = 190, geo = new THREE.PlaneGeometry(W, D, 260, 190).rotateX(-Math.PI / 2);
  geo.translate(0, 0, -D / 2 + 14);
  const p = geo.attributes.position as THREE.BufferAttribute, cols = new Float32Array(p.count * 3);
  const C = mode === "dawn"
    ? { grass: new THREE.Color("#9a8a4e"), grass2: new THREE.Color("#6f7a44"), rock: new THREE.Color("#6a5262"), snow: new THREE.Color("#d6dcee") }
    : { grass: new THREE.Color("#b8803e"), grass2: new THREE.Color("#8a6a3a"), rock: new THREE.Color("#7a4a44"), snow: new THREE.Color("#fff0dc") };
  const tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = andesHeight(x, z); p.setY(i, h);
    const sn = sstep(22, 30, h + (vnoise(x * 0.2, z * 0.2) - 0.5) * 6), rk = sstep(3, 10, h);
    tmp.copy(C.grass).lerp(C.grass2, vnoise(x * 0.15, z * 0.15)).lerp(C.rock, rk).lerp(C.snow, sn);
    cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo.toNonIndexed(), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92 }));
  m.receiveShadow = true; m.castShadow = false; S.root.add(m); return m;
};
export const adobe = (S: Stage, x: number, z: number, w: number, d: number, h: number, ry: number, seed: number) => {
  const g = new THREE.Group(), r = rng(seed);
  const wall = std(["#d8b08a", "#c89a72", "#e2c4a0", "#f0e6d6"][seed % 4], 0.9);
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall); b.position.y = h / 2; g.add(b);
  const roof = prism(w + 0.3, d / 2 + 0.2, d * 0.32, std(r() < 0.6 ? "#a84a2e" : "#8a6a4a", 0.75)); roof.position.y = h; g.add(roof);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.95, 0.05), std("#4a2a18", 0.6)); door.position.set(w * 0.2, 0.475, d / 2 + 0.02); g.add(door);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.05), std("#2a2030", 0.4)); win.position.set(-w * 0.22, h * 0.6, d / 2 + 0.02); g.add(win);
  shadowAll(g); return add(S, g, x, andesHeight(x, z), z, ry);
};
export const church = (S: Stage, x: number, z: number, ry = 0) => {
  const g = new THREE.Group(), wall = std("#f2ece0", 0.85), roof = std("#a84a2e", 0.75);
  const nave = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 5), wall); nave.position.y = 1.2; g.add(nave);
  const nr = prism(5.2, 1.4, 1.0, roof, false); nr.position.y = 2.4; g.add(nr);
  const tw = new THREE.Mesh(new THREE.BoxGeometry(1.3, 4.6, 1.3), wall); tw.position.set(-0.6, 2.3, 2.2); g.add(tw);
  const bell = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.7, 1.36), std("#2a2030", 0.5)); bell.position.set(-0.6, 4.0, 2.2); g.add(bell);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.1, 4), roof); cap.rotation.y = Math.PI / 4; cap.position.set(-0.6, 5.15, 2.2); g.add(cap);
  const cr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.06), std("#f2b33d", 0.3)); cr.position.set(-0.6, 5.95, 2.2); g.add(cr);
  const crx = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.06), std("#f2b33d", 0.3)); crx.position.set(-0.6, 6.0, 2.2); g.add(crx);
  shadowAll(g); return add(S, g, x, andesHeight(x, z), z, ry);
};
export const rock3d = (r: number, col: string, seed: number) => {
  const geo = new THREE.IcosahedronGeometry(r, 2), p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)); const k = 0.8 + 0.35 * vnoise(v.x * 2 + seed, v.y * 2 + v.z * 1.3); v.multiplyScalar(k); p.setXYZ(i, v.x, Math.max(v.y * 0.7, -r * 0.2), v.z); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, flatShading: true, roughness: 0.95 })); m.castShadow = true; m.receiveShadow = true; return m;
};

// ------------------------------------------------------------------ extruded South America
const SA = { lon: [-92, -30], lat: [-58, 14] };
export const MAPW = 9;
export const mapW = (px: number, py: number): [number, number] => [(px / MAP.w - 0.5) * MAPW, (py / MAP.h - 0.5) * MAPW];
export const map3d = (S: Stage) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const topo = atlas as any; const cs = (feature(topo, topo.objects.countries) as any).features as any[];
  const proj = mapProj(); void geoPath;
  const HI: Record<string, [string, number]> = { "068": ["#f2b33d", 0.32], "604": ["#e8604c", 0.22], "076": ["#3a9a5e", 0.2] };
  const g = new THREE.Group(); const meshes: Record<string, THREE.Mesh[]> = {}; const badPolys: string[] = [];
  cs.forEach((f) => {
    const polys: number[][][][] = f.geometry?.type === "Polygon" ? [f.geometry.coordinates] : f.geometry?.type === "MultiPolygon" ? f.geometry.coordinates : [];
    polys.forEach((rings) => {
      const [lo, la] = rings[0][0];
      if (lo < SA.lon[0] || lo > SA.lon[1] || la < SA.lat[0] || la > SA.lat[1]) return;
      const toV = (ring: number[][]) => ring.map(([a, b]) => { const [px, py] = proj([a, b])!; const [x, z] = mapW(px, py); return new THREE.Vector2(x, -z); });
      const outer = toV(rings[0]); if (outer.length < 4) return;
      const shape = new THREE.Shape(outer); rings.slice(1).forEach((h) => shape.holes.push(new THREE.Path(toV(h))));
      const [col, dep] = HI[f.id] ?? ["#6a5658", 0.1];
      const geo = new THREE.ExtrudeGeometry(shape, { depth: dep, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 });
      geo.rotateX(-Math.PI / 2);
      // guard: a self-intersecting coastline can triangulate into spikes / non-finite vertices that, from one camera pose,
      // rasterise as a huge black occluder (Lambada v3 frame 986). Drop any polygon whose vertices leave the map area.
      const pa = geo.attributes.position.array as Float32Array; let bad = false;
      for (let k = 0; k < pa.length; k++) if (!Number.isFinite(pa[k]) || Math.abs(pa[k]) > MAPW * 2) { bad = true; break; }
      if (bad) { badPolys.push(f.id); return; }
      // degenerate bevel triangles get NaN normals -> one NaN pixel at some camera poses -> bloom spreads it into a black block
      const na = geo.attributes.normal.array as Float32Array;
      for (let k = 0; k < na.length; k += 3) if (!Number.isFinite(na[k]) || !Number.isFinite(na[k + 1]) || !Number.isFinite(na[k + 2]) || na[k] * na[k] + na[k + 1] * na[k + 1] + na[k + 2] * na[k + 2] < 1e-8) { na[k] = 0; na[k + 1] = 1; na[k + 2] = 0; }
      const m = new THREE.Mesh(geo, std(col, HI[f.id] ? 0.45 : 0.75)); m.castShadow = true; m.receiveShadow = true; g.add(m);
      (meshes[f.id] ??= []).push(m);
    });
  });
  if (badPolys.length) console.warn('map3d dropped polygons', badPolys.join(','));
  S.root.add(g);
  // ocean
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#0c3a58", roughness: 0.35, metalness: 0.1, map: cachedTx("ocean", () => {
    const c = canvas(1024, 1024), gg = ctx(c), r = rng(2); gg.fillStyle = "#ffffff"; gg.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 1400; i++) { gg.strokeStyle = `rgba(150,210,240,${0.25 + r() * 0.3})`; gg.lineWidth = 2; const x = r() * 1024, y = r() * 1024; gg.beginPath(); gg.moveTo(x, y); gg.lineTo(x + 14 + r() * 40, y); gg.stroke(); }
    return c;
  }) }));
  sea.position.y = -0.01; sea.receiveShadow = true; S.root.add(sea);
  return { g, meshes, proj };
};
export const route3d = (S: Stage, P: [number, number], Q: [number, number], bend: number, lift: number) => {
  const mid = new THREE.Vector3((P[0] + Q[0]) / 2 - (Q[1] - P[1]) * bend, lift, (P[1] + Q[1]) / 2 + (Q[0] - P[0]) * bend);
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(P[0], 0.36, P[1]), mid, new THREE.Vector3(Q[0], 0.26, Q[1]));
  const TS = 120, RS = 8;
  const geo = new THREE.TubeGeometry(curve, TS, 0.028, RS);
  const m = new THREE.Mesh(geo, glowMat("#ffc46a", 2.4)); S.root.add(m);
  const glow = new THREE.Mesh(new THREE.TubeGeometry(curve, TS, 0.07, RS), new THREE.MeshBasicMaterial({ color: "#ff9a3a", transparent: true, opacity: 0.25, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); S.root.add(glow);
  const grow = (u: number) => { const n = Math.floor(TS * Math.max(0, Math.min(1, u))) * RS * 6; geo.setDrawRange(0, n); glow.geometry.setDrawRange(0, n); m.visible = glow.visible = n > 0; };
  grow(0);
  return { curve, grow };
};
export const pin3d = (S: Stage, x: number, z: number, y: number, col: string) => {
  const g = new THREE.Group();
  const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 10), new THREE.MeshStandardMaterial({ color: "#e8e4ec", metalness: 0.8, roughness: 0.3 })); st.position.y = 0.25; g.add(st);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), glowMat(col, 2.2)); hd.position.y = 0.52; g.add(hd);
  shadowAll(g, true, false); return add(S, g, x, y, z);
};
export const miniRecord = (t: THREE.Texture, r = 0.38) => {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.03, 48), std("#0c0b0e", 0.25)); g.add(b);
  const d = new THREE.Mesh(new THREE.CircleGeometry(r, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.28, transparent: true })); d.position.y = 0.016; g.add(d);
  b.castShadow = true; return { g, top: d };
};

// ------------------------------------------------------------------ beach + court
export const umbrella = (S: Stage, x: number, z: number, cols: string[]) => {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.3, 10), std("#e8e2d8", 0.5)); pole.position.y = 1.15; g.add(pole);
  for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.45, 2, 1, true, (i / 8) * Math.PI * 2, Math.PI / 4), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.7, side: THREE.DoubleSide })); s.position.y = 2.2; g.add(s); }
  g.rotation.z = 0.12; shadowAll(g); return add(S, g, x, 0, z);
};
export const towel = (S: Stage, x: number, z: number, ry: number) => {
  const t = cachedTx("towel", () => { const c = canvas(256, 512), g = ctx(c); ["#e8604c", "#f6ecda", "#2fa59a", "#f6ecda", "#f2b33d"].forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 102.4, 256, 102.4); }); return c; });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 1.8), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.receiveShadow = true; return add(S, m, x, 0.012, z, ry);
};
export const sandTex3d = () => cachedTx("sand3d", () => {
  const c = canvas(1024, 1024), g = ctx(c), r = rng(9); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "120,80,50" : "255,250,240"},${0.05 + r() * 0.12})`; g.fillRect(r() * 1024, r() * 1024, 2, 2); }
  for (let i = 0; i < 60; i++) { g.strokeStyle = "rgba(120,80,50,.06)"; g.lineWidth = 6; const y = r() * 1024; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 14); g.stroke(); }
  return c;
});
export const desk = (S: Stage) => {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new RoundedBoxGeometry(6, 0.18, 3.2, 3, 0.05), std("#ffffff", 0.35, woodTex(["#7a3c18", "#401c0a"], 8))); top.position.y = -0.09; g.add(top);
  const front = new THREE.Mesh(new THREE.BoxGeometry(6, 0.95, 0.15), std("#ffffff", 0.5, woodTex(["#5a2a10", "#2a1206"], 9))); front.position.set(0, -0.6, 1.5); g.add(front);
  shadowAll(g); return add(S, g, 0, 0, -0.8);
};
export const gavel3d = () => {
  const piv = new THREE.Group(); const wood = std("#ffffff", 0.35, woodTex(["#a0602e", "#5a2a10"], 4)), gold = new THREE.MeshStandardMaterial({ color: "#e2b04a", metalness: 0.9, roughness: 0.25 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.72, 16), wood); handle.rotation.z = Math.PI / 2; handle.position.x = -0.36; piv.add(handle);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), wood); piv.add(knob);
  const head = new THREE.Group(); head.position.x = -0.72; piv.add(head);
  const hm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.38, 28), wood); head.add(hm);
  [-0.12, 0.12].forEach((y) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 28), gold); b.position.y = y; head.add(b); });
  [-0.19, 0.19].forEach((y) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.025, 28), wood); c.position.y = y; head.add(c); });
  return shadowAll(piv);
};
export const soundBlock = () => {
  const g = new THREE.Group(); const wood = std("#ffffff", 0.35, woodTex(["#a0602e", "#5a2a10"], 4));
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.14, 40), wood); b.position.y = 0.07; g.add(b);
  const r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.012, 8, 40), new THREE.MeshStandardMaterial({ color: "#e2b04a", metalness: 0.9, roughness: 0.25 })); r.rotation.x = Math.PI / 2; r.position.y = 0.1; g.add(r);
  return shadowAll(g);
};
export const paper = (t: THREE.Texture, w: number, d: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.006, d), [std("#f2e8d4", 0.8), std("#f2e8d4", 0.8), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, color: "#c8bca6" }), std("#f2e8d4", 0.8), std("#f2e8d4", 0.8), std("#f2e8d4", 0.8)]); m.castShadow = true; m.receiveShadow = true; return m; };
export const backdrop = (S: Stage, col: string, z = -6, w = 30, h = 16) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(col, 0.95)); m.position.set(0, h / 2 - 1, z); m.receiveShadow = true; S.root.add(m); return m; };
void rg;

// ------------------------------------------------------------------ v3 additions
/** calm evening sea: gradient water (deep near, glowing horizon) with soft low-contrast swell lines; receives shadows */
export const seaPlane = (S: Stage, o: { near: string; far: string; z?: number; w?: number; d?: number }) => {
  const t = cachedTx("sea3" + o.near + o.far, () => {
    const c = canvas(512, 1024), g = ctx(c), r = rng(12);
    g.fillStyle = vlg(g, 0, 1024, [o.far, o.near]); g.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 260; i++) { const y = r() * 1024, k = y / 1024; g.strokeStyle = `rgba(255,220,200,${0.03 + 0.05 * (1 - k)})`; g.lineWidth = 1 + k * 3; const x = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + r() * 90, y); g.stroke(); }
    return c;
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w ?? 220, o.d ?? 140).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, metalness: 0.05 }));
  m.position.set(0, -0.02, o.z ?? -72); m.receiveShadow = true; S.root.add(m); return m;
};
/** painted wooden signpost; returns the group (pivot at the foot, pop it up) */
export const signpost = (text: string, sub = "") => {
  const g = new THREE.Group();
  const wood = std("#ffffff", 0.7, woodTex(["#9a6a3a", "#5a3418"], 13));
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.6, 0.1), wood); post.position.y = 0.8; g.add(post);
  const face = cachedTx("sign" + text + sub, () => {
    const c = canvas(1024, 400), x = ctx(c); x.fillStyle = vlg(x, 0, 400, ["#c8925a", "#9a6234"]); x.fill(rr(0, 0, 1024, 400, 40));
    x.strokeStyle = "#5a3418"; x.lineWidth = 14; x.stroke(rr(14, 14, 996, 372, 32));
    x.fillStyle = "#2a1408"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 128px 'Segoe UI', Arial"; x.fillText(text, 512, sub ? 165 : 200);
    if (sub) { x.font = "700 64px 'Segoe UI', Arial"; x.fillStyle = "rgba(42,20,8,.8)"; x.fillText(sub, 512, 300); }
    grain(x, 8, 4); return c;
  });
  const board = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.6, 0.06, 2, 0.03), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: face, roughness: 0.75 }), wood]);
  board.position.y = 1.45; board.rotation.z = 0.04; g.add(board);
  return shadowAll(g);
};
/** 1970s studio microphone on a stand, with a REC lamp */
export const micStand3d = () => {
  const g = new THREE.Group(), chrome = new THREE.MeshStandardMaterial({ color: "#d8d4dc", metalness: 0.95, roughness: 0.18 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 28), std("#1a1618", 0.35)); base.position.y = 0.02; g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.3, 10), chrome); pole.position.y = 0.67; g.add(pole);
  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.12, 8, 18), chrome); head.position.y = 1.42; g.add(head);
  [-0.05, 0, 0.05].forEach((y) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.006, 6, 24), std("#2a2630", 0.4)); r.rotation.x = Math.PI / 2; r.position.y = 1.42 + y; g.add(r); });
  const rec = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), glowMat("#ff3a2a", 4)); rec.position.set(0, 0.07, 0.17); g.add(rec);
  shadowAll(g); return { g, rec };
};
/** falling confetti: pure function of frame; call tick(f) with f relative to the burst */
export const confetti = (S: Stage, n: number, box: [number, number, number, number, number, number], cols: string[], seed = 3) => {
  const r = rng(seed), geo = new THREE.PlaneGeometry(0.05, 0.03);
  const ms = cols.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.25 }));
  const P = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(geo, ms[i % ms.length]); m.visible = false; S.root.add(m); return { m, x: box[0] + r() * (box[1] - box[0]), y: box[3] + r() * 0.6, z: box[4] + r() * (box[5] - box[4]), vx: (r() - 0.5) * 0.02, vy: 0.012 + r() * 0.02, a: r() * 6, s: 0.05 + r() * 0.12, d: r() * 6 }; });
  return (f: number) => P.forEach((p) => {
    p.m.visible = f >= 0 && f < 150; if (!p.m.visible) return;
    const t = f, y = p.y - p.vy * t;
    p.m.position.set(p.x + p.vx * t + Math.sin(t * 0.15 + p.d) * 0.08, Math.max(box[2], y), p.z);
    p.m.rotation.set(p.a + t * p.s, p.a * 0.7 + t * p.s * 1.3, t * 0.05);
  });
};
/** expanding glow ring lying on a surface (normal = local +y) */
export const pulseRing = (col: string) => {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  m.material.color.multiplyScalar(2);
  return m;
};
/** low adobe wall (sit height ~0.5) */
export const adobeWall = (len: number, h = 0.5) => {
  const g = new THREE.Group();
  const w = new THREE.Mesh(new RoundedBoxGeometry(len, h, 0.45, 3, 0.06), std("#c89a72", 0.9)); w.position.y = h / 2; g.add(w);
  const cap = new THREE.Mesh(new RoundedBoxGeometry(len + 0.08, 0.08, 0.52, 2, 0.03), std("#a8704a", 0.85)); cap.position.y = h + 0.02; g.add(cap);
  return shadowAll(g);
};
