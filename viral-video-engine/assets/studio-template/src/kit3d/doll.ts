// Articulated 3D "doll" characters (R14-style glossy toy figures, coloured clothes, simple expressive faces).
// Joint groups with tapered limbs; pose functions are pure functions of the frame.
// v3: faces (eyes + highlight, brows, mouth set, blink, tear), sturdier limbs, real hair shapes, draped poncho with
// vertical weave, smaller tilted hats + chullo, 3 dance styles.
import * as THREE from "three";
import { canvas, ctx } from "./paint";

export type Outfit = {
  skin: string; shirt: string; pants: string; shoes: string; hair?: string; hairStyle?: "short" | "bun" | "long" | "curly"; long?: boolean;
  hat?: string; chullo?: string[]; poncho?: string[]; beret?: string; glasses?: boolean; print?: "stripes" | "flowers" | "number"; printCol?: string; num?: string; skirt?: string;
};
const mats = new Map<string, THREE.Material>();
export const std = (col: string, rough = 0.5, map?: THREE.Texture) => {
  const k = col + rough + (map ? map.uuid : "");
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial(map ? { color: col, roughness: rough, metalness: 0, map } : { color: col, roughness: rough, metalness: 0 }));
  return mats.get(k)!;
};
const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const texMemo = new Map<string, THREE.Texture>();
const shirtTex = (o: Outfit) => {
  const k = `${o.shirt}|${o.print}|${o.printCol}|${o.num}`;
  if (texMemo.has(k)) return texMemo.get(k)!;
  const c = canvas(512, 256), g = ctx(c);
  g.fillStyle = o.shirt; g.fillRect(0, 0, 512, 256);
  if (o.print === "stripes") { g.fillStyle = o.printCol ?? "#fff"; for (let y = 10; y < 256; y += 34) g.fillRect(0, y, 512, 12); }
  if (o.print === "flowers") { g.fillStyle = o.printCol ?? "#fff"; for (let i = 0; i < 60; i++) { const x = (i * 97) % 512, y = (i * 53) % 256; for (let p = 0; p < 5; p++) { g.beginPath(); g.ellipse(x + Math.cos(p * 1.26) * 9, y + Math.sin(p * 1.26) * 9, 7, 4, p * 1.26, 0, 7); g.fill(); } } }
  if (o.print === "number") { g.fillStyle = o.printCol ?? "#fff"; g.font = "900 120px 'Segoe UI', Arial"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.num ?? "8", 256, 120); }
  const t = tex(c); texMemo.set(k, t); return t;
};
/** aguayo-style weave: vertical bands (u runs round the lathe) + a diamond border near the hem */
const ponchoTex = (cols: string[]) => {
  const k = "poncho3" + cols.join(); if (texMemo.has(k)) return texMemo.get(k)!;
  const c = canvas(1024, 512), g = ctx(c);
  g.fillStyle = cols[0]; g.fillRect(0, 0, 1024, 512);
  let x = 0, i = 1; while (x < 1024) { const w = 10 + ((i * 29) % 26); g.fillStyle = cols[i % cols.length]; g.fillRect(x, 0, w * 0.55, 512); x += w * 1.6; i++; }
  g.fillStyle = cols[1 % cols.length]; g.fillRect(0, 430, 1024, 70);
  g.fillStyle = cols[2 % cols.length]; for (let d = 0; d < 1024; d += 40) { g.beginPath(); g.moveTo(d, 465); g.lineTo(d + 20, 440); g.lineTo(d + 40, 465); g.lineTo(d + 20, 490); g.fill(); }
  g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, 500, 1024, 12);
  const t = tex(c); texMemo.set(k, t); return t;
};
const knitTex = (cols: string[]) => {
  const k = "knit" + cols.join(); if (texMemo.has(k)) return texMemo.get(k)!;
  const c = canvas(512, 256), g = ctx(c);
  cols.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, (i * 256) / cols.length, 512, 256 / cols.length + 1); });
  g.fillStyle = "rgba(255,255,255,.55)"; for (let x = 0; x < 512; x += 32) for (let y = 30; y < 256; y += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16, y - 12); g.lineTo(x + 32, y); g.lineTo(x + 16, y + 12); g.fill(); }
  const t = tex(c); texMemo.set(k, t); return t;
};

export type J = "hips" | "spine" | "neck" | "head" | "shL" | "elL" | "shR" | "elR" | "hipL" | "knL" | "hipR" | "knR" | "handL" | "handR";
const limb = (parent: THREE.Object3D, len: number, r0: number, r1: number, m: THREE.Material) => {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 20, 1), m); mesh.position.y = -len / 2; parent.add(mesh);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(r0, 18, 12), m); parent.add(cap);
  return mesh;
};
const HEAD_R = 0.118, HEAD_Y = 0.11;
const EYE = new THREE.MeshStandardMaterial({ color: "#120c0a", roughness: 0.12, metalness: 0 });
const SPEC = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
const MOUTH = new THREE.MeshStandardMaterial({ color: "#5a1e1a", roughness: 0.5 });
const TEAR = new THREE.MeshStandardMaterial({ color: "#9fd8ff", roughness: 0.05, metalness: 0, emissive: "#3a8ad0", emissiveIntensity: 0.9, transparent: true, opacity: 0.92 });
class RoundedLens extends THREE.CylinderGeometry { constructor() { super(0.03, 0.03, 0.012, 20); this.rotateX(Math.PI / 2); this.scale(1.15, 0.85, 1); } }

export class Doll {
  root = new THREE.Group();
  j = {} as Record<J, THREE.Group>;
  hipY = 0.93;
  /** face state written by poses (mood -1 sad .. 1 happy, wow 0..1 open mouth), blended by blend() */
  mood = 0; wow = 0; t = 0; seed = 0;
  private eyes: THREE.Object3D[] = [];
  private brows: THREE.Mesh[] = [];
  private mSmile: THREE.Mesh; private mFrown: THREE.Mesh; private mFlat: THREE.Mesh; private mO: THREE.Mesh;
  private tearM: THREE.Mesh;
  constructor(public o: Outfit, height = 1.7, seed = 0) {
    this.seed = seed;
    const g = (name: J, parent: THREE.Object3D, x = 0, y = 0, z = 0) => { const n = new THREE.Group(); n.position.set(x, y, z); parent.add(n); this.j[name] = n; return n; };
    const skin = std(o.skin, 0.5), pants = std(o.pants, 0.6), shoes = std(o.shoes, 0.35), shirtM = std(o.shirt, 0.5, shirtTex(o));
    const sleeve = std(o.shirt, 0.5);
    const hips = g("hips", this.root, 0, this.hipY, 0);
    const pel = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 16), o.skirt ? std(o.skirt, 0.6) : pants); pel.scale.set(1.05, 0.75, 0.82); hips.add(pel);
    if (o.skirt) { const sm = new THREE.MeshStandardMaterial({ color: o.skirt, roughness: 0.6, side: THREE.DoubleSide }); const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.32, 0.46, 28, 1, true), sm); sk.position.y = -0.2; hips.add(sk); }
    const spine = g("spine", hips, 0, 0.02, 0);
    const prof: [number, number][] = [[0.135, 0], [0.145, 0.07], [0.138, 0.18], [0.16, 0.32], [0.19, 0.42], [0.175, 0.48], [0.105, 0.52], [0.05, 0.535]];
    const torso = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 32, Math.PI, Math.PI * 2), shirtM); torso.scale.z = 0.7; spine.add(torso);
    if (o.poncho) {
      const pp: [number, number][] = [[0.06, 0.56], [0.15, 0.545], [0.235, 0.5], [0.275, 0.43], [0.29, 0.33], [0.295, 0.2], [0.305, 0.06], [0.315, -0.04]];
      const pm = new THREE.MeshStandardMaterial({ map: ponchoTex(o.poncho), roughness: 0.85, side: THREE.DoubleSide });
      const po = new THREE.Mesh(new THREE.LatheGeometry(pp.map(([r, y]) => new THREE.Vector2(r, y)), 40), pm); po.scale.z = 0.66; spine.add(po);
    }
    const neck = g("neck", spine, 0, 0.52, 0);
    const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.1, 14), skin); nk.position.y = 0.04; neck.add(nk);
    const head = g("head", neck, 0, 0.08, 0);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R, 36, 28), skin); hd.scale.set(0.94, 1.06, 0.98); hd.position.y = HEAD_Y; head.add(hd);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), skin); nose.position.set(0, HEAD_Y - 0.008, 0.112); nose.scale.set(0.9, 0.85, 1); head.add(nose);
    [-1, 1].forEach((s) => { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), skin); ear.position.set(s * 0.108, HEAD_Y, -0.005); ear.scale.set(0.5, 1, 0.8); head.add(ear); });
    // face
    [-1, 1].forEach((s) => {
      const e = new THREE.Group(); e.position.set(s * 0.042, HEAD_Y + 0.016, 0.1); head.add(e);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.0175, 16, 12), EYE); ball.scale.set(0.85, 1.15, 0.55); e.add(ball);
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), SPEC); sp.position.set(0.006, 0.008, 0.009); e.add(sp);
      e.rotation.y = s * 0.32; this.eyes.push(e);
      const br = new THREE.Mesh(new THREE.CapsuleGeometry(0.0055, 0.03, 4, 8), std(o.hair ?? "#2a1a10", 0.6)); br.rotation.z = Math.PI / 2; br.position.set(s * 0.044, HEAD_Y + 0.054, 0.1); br.rotation.y = s * 0.3; head.add(br); this.brows.push(br);
    });
    const mouthAt = (m: THREE.Mesh) => { m.position.set(0, HEAD_Y - 0.045, 0.106); head.add(m); return m; };
    this.mSmile = mouthAt(new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0055, 6, 18, Math.PI), MOUTH)); this.mSmile.rotation.z = Math.PI; this.mSmile.position.y += 0.012;
    this.mFrown = mouthAt(new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0055, 6, 18, Math.PI), MOUTH)); this.mFrown.position.y -= 0.01;
    this.mFlat = mouthAt(new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.03, 4, 8), MOUTH)); this.mFlat.rotation.z = Math.PI / 2;
    this.mO = mouthAt(new THREE.Mesh(new THREE.SphereGeometry(0.019, 14, 10), MOUTH)); this.mO.scale.set(0.9, 1.15, 0.4);
    this.tearM = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), TEAR); this.tearM.scale.set(0.8, 1.25, 0.7); this.tearM.visible = false; head.add(this.tearM);
    // hair
    if (o.hair && !o.hat && !o.chullo) {
      const hm = std(o.hair, 0.65), st = o.hairStyle ?? "short";
      const cap = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R * 1.07, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), hm);
      cap.scale.set(0.96, 1.05, 1.04); cap.position.set(0, HEAD_Y + 0.008, -0.012); cap.rotation.x = -0.42; head.add(cap);
      const back = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R * 1.04, 24, 16), hm); back.scale.set(0.95, 0.9, 0.7); back.position.set(0, HEAD_Y - 0.01, -0.04); head.add(back);
      if (st === "bun") { const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 18, 12), hm); b.position.set(0, HEAD_Y + 0.07, -0.1); head.add(b); }
      if (st === "long") { const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14), hm); l.scale.set(1.05, 1.5, 0.55); l.position.set(0, HEAD_Y - 0.08, -0.07); head.add(l); }
      if (st === "curly") for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const c = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), hm); c.position.set(Math.cos(a) * 0.085, HEAD_Y + 0.07 + Math.sin(i * 1.7) * 0.015, Math.sin(a) * 0.07 - 0.03); head.add(c); }
    }
    if (o.hat) {
      const hm = std(o.hat, 0.6), hat = new THREE.Group(); hat.position.set(0, HEAD_Y + 0.085, -0.01); hat.rotation.x = -0.22; head.add(hat);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.15, 0.012, 32), hm); hat.add(brim);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.098, 0.11, 24), hm); crown.position.y = 0.06; hat.add(crown);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.024, 24), std("#c0302a", 0.5)); band.position.y = 0.018; hat.add(band);
      const hr = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R * 1.04, 24, 16), std(o.hair ?? "#0a0806", 0.7)); hr.scale.set(0.95, 0.85, 0.7); hr.position.set(0, HEAD_Y - 0.005, -0.045); head.add(hr);
    }
    if (o.chullo) {
      const km = new THREE.MeshStandardMaterial({ map: knitTex(o.chullo), roughness: 0.9 });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R * 1.08, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), km); cap.scale.set(0.97, 1.12, 1.03); cap.position.set(0, HEAD_Y + 0.006, -0.01); cap.rotation.x = -0.3; head.add(cap);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 16), km); tip.position.set(0, HEAD_Y + 0.15, -0.04); tip.rotation.x = -0.3; head.add(tip);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), std(o.chullo[1] ?? "#f2b33d", 0.9)); pom.position.set(0, HEAD_Y + 0.2, -0.06); head.add(pom);
      [-1, 1].forEach((s) => { const fl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), km); fl.scale.set(0.45, 1.3, 0.8); fl.position.set(s * 0.105, HEAD_Y - 0.04, -0.015); head.add(fl); });
    }
    if (o.beret) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 12), std(o.beret, 0.7)); b.scale.set(1.05, 0.38, 1.05); b.position.set(0.02, HEAD_Y + 0.1, -0.02); b.rotation.z = -0.25; head.add(b); }
    if (o.glasses) {
      const gm = new THREE.MeshStandardMaterial({ color: "#0c0c10", roughness: 0.08, metalness: 0.3 });
      [-1, 1].forEach((s) => { const l = new THREE.Mesh(new RoundedLens(), gm); l.position.set(s * 0.043, HEAD_Y + 0.016, 0.116); l.rotation.y = s * 0.25; head.add(l); });
      const br = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.008, 0.01), gm); br.position.set(0, HEAD_Y + 0.03, 0.112); head.add(br);
      this.eyes.forEach((e) => (e.visible = false));
    }
    // arms
    ([["L", 1], ["R", -1]] as const).forEach(([s, k]) => {
      const sh = g(("sh" + s) as J, spine, k * 0.205, 0.45, 0);
      limb(sh, 0.29, 0.062, 0.05, sleeve);
      const el = g(("el" + s) as J, sh, 0, -0.29, 0);
      limb(el, 0.26, 0.049, 0.04, o.long ? sleeve : skin);
      const hand = g(("hand" + s) as J, el, 0, -0.27, 0);
      const hm = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12), skin); hm.scale.set(0.8, 1.1, 0.62); hm.position.y = -0.025; hand.add(hm);
      const th = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), skin); th.scale.set(0.8, 1.4, 0.8); th.position.set(-k * 0.035, -0.012, 0.02); hand.add(th);
    });
    ([["L", 1], ["R", -1]] as const).forEach(([s, k]) => {
      const hp = g(("hip" + s) as J, hips, k * 0.088, -0.03, 0);
      limb(hp, 0.44, 0.088, 0.066, pants);
      const kn = g(("kn" + s) as J, hp, 0, -0.44, 0);
      limb(kn, 0.42, 0.064, 0.048, pants);
      const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.13, 6, 14), shoes); shoe.rotation.x = Math.PI / 2; shoe.position.set(0, -0.445, 0.05); shoe.scale.set(1, 1, 0.72); kn.add(shoe);
    });
    this.root.scale.setScalar(height / 1.7);
    this.root.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    [this.tearM, ...this.eyes.flatMap((e) => e.children)].forEach((m) => { (m as THREE.Mesh).castShadow = false; });
    this.face();
  }
  reset(t = this.t) { (Object.keys(this.j) as J[]).forEach((k) => this.j[k].rotation.set(0, 0, 0)); this.j.hips.position.set(0, this.hipY, 0); this.mood = 0; this.wow = 0; this.t = t; }
  r(k: J, x = 0, y = 0, z = 0) { this.j[k].rotation.set(x, y, z); }
  snap() { const ks = Object.keys(this.j) as J[]; return { r: ks.map((k) => [this.j[k].rotation.x, this.j[k].rotation.y, this.j[k].rotation.z]), p: this.j.hips.position.toArray(), m: this.mood, w: this.wow }; }
  /** pose a, pose b, blend k (0 = a) */
  blend(a: () => void, b: () => void, k: number) {
    if (k <= 0) return a(); if (k >= 1) return b();
    a(); const A = this.snap(); b(); const B = this.snap(); const ks = Object.keys(this.j) as J[];
    ks.forEach((key, i) => this.j[key].rotation.set(...(A.r[i].map((v, c) => v + (B.r[i][c] - v) * k) as [number, number, number])));
    this.j.hips.position.set(...(A.p.map((v, c) => v + (B.p[c] - v) * k) as [number, number, number]));
    this.mood = A.m + (B.m - A.m) * k; this.wow = A.w + (B.w - A.w) * k; this.face();
  }
  /** apply mood/wow + blink to the face meshes */
  face() {
    const m = this.mood, w = this.wow;
    this.mSmile.visible = m > 0.2 && w < 0.5; this.mFrown.visible = m < -0.2 && w < 0.5; this.mFlat.visible = Math.abs(m) <= 0.2 && w < 0.5; this.mO.visible = w >= 0.5;
    this.mSmile.scale.setScalar(0.7 + 0.3 * Math.min(1, m));
    const ph = (((this.t + this.seed * 37) % 113) + 113) % 113, bl = ph < 4 ? 0.12 : 1;
    this.eyes.forEach((e) => (e.scale.y = bl * (m < -0.2 ? 0.8 : 1) * (1 + 0.25 * w)));
    this.brows.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = Math.PI / 2 + s * (m < 0 ? 0.45 * m : 0.12 * m); b.position.y = (this.o.glasses ? 0.014 : 0) + HEAD_Y + 0.054 + 0.012 * w + (m < 0 ? 0.004 * -m : 0); });
  }
  /** a tear running down the left cheek; k 0..1 = travel */
  tear(k: number) { this.tearM.visible = k > 0.01 && k < 0.99; this.tearM.position.set(0.05, HEAD_Y - 0.075 * k, 0.098 - 0.01 * k); }
}

// ------------------------------------------------------------------ poses (t in frames); each sets mood/wow and applies the face
const S = Math.sin;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const P = <A extends any[]>(fn: (d: Doll, t: number, ...a: A) => void) => (d: Doll, t: number, ...a: A) => { d.reset(t); fn(d, t, ...a); d.face(); };
export const pose = {
  idle: P((d, t, seed: number = 0) => {
    const b = S((t + seed * 13) / 22);
    d.r("spine", 0.02 * b, 0, 0); d.r("head", 0.03 * S((t + seed * 7) / 40), 0.15 * S((t + seed * 11) / 70), 0);
    d.r("shL", 0.05, 0, 0.12); d.r("shR", 0.05, 0, -0.12); d.r("elL", -0.2); d.r("elR", -0.2); d.mood = 0.4;
  }),
  /** style 0 salsa arms, 1 arms up wave, 2 hand-on-hip + pump; amp ~1 */
  dance: P((d, t, beat: number, seed: number = 0, amp: number = 1, style: number = -1) => {
    const st = style >= 0 ? style : seed % 3, p = ((t + seed * 5) / beat) * Math.PI, s = S(p), c = Math.cos(p), b = Math.abs(s);
    d.j.hips.position.x = 0.07 * s * amp; d.j.hips.position.y = d.hipY - 0.05 * b * amp;
    d.r("hips", 0, 0.22 * c * amp, 0.15 * s * amp); d.r("spine", 0.06, -0.3 * c * amp, -0.2 * s * amp);
    d.r("hipL", -0.12 - 0.35 * Math.max(0, s) * amp, 0, 0.05); d.r("knL", 0.65 * Math.max(0, s) * amp + 0.1);
    d.r("hipR", -0.12 - 0.35 * Math.max(0, -s) * amp, 0, -0.05); d.r("knR", 0.65 * Math.max(0, -s) * amp + 0.1);
    if (st === 0) {
      d.r("shL", -0.6 - 0.3 * c * amp, 0, 0.4 + 0.25 * s * amp); d.r("elL", -1.5 + 0.35 * s);
      d.r("shR", -0.6 + 0.3 * c * amp, 0, -0.4 + 0.25 * s * amp); d.r("elR", -1.5 - 0.35 * s);
    } else if (st === 1) {
      d.r("shL", -0.2, 0, 2.3 + 0.3 * s * amp); d.r("elL", -0.5 - 0.3 * b); d.r("shR", -0.2, 0, -2.3 + 0.3 * s * amp); d.r("elR", -0.5 - 0.3 * b);
    } else {
      d.r("shL", 0.15, 0, 0.75); d.r("elL", -2.0); d.r("shR", -1.3 - 0.6 * b * amp, 0, -0.35); d.r("elR", -0.5 + 0.3 * c);
    }
    d.r("head", 0.1 * b - 0.05, 0.18 * c, 0.1 * s); d.mood = 1;
  }),
  sad: P((d, t, k: number) => {
    d.r("spine", 0.25 * k); d.r("neck", 0.3 * k); d.r("head", 0.2 * k, 0.03 * S(t / 30), 0);
    d.r("shL", 0.1 * k, 0, 0.08); d.r("shR", 0.1 * k, 0, -0.08); d.r("elL", -0.25); d.r("elR", -0.25);
    d.j.hips.position.y = d.hipY - 0.02 * k; d.mood = -k;
  }),
  charango: P((d, t, mood: number = 0.3) => {
    d.r("spine", 0.06, 0.12, 0); d.r("head", 0.12, -0.2, 0.05);
    d.r("shL", -0.95, 0, -0.3); d.r("elL", -1.05); d.r("shR", -0.55, 0, 0.4); d.r("elR", -1.4 + 0.2 * S(t * 1.1)); d.mood = mood;
  }),
  flute: P((d, t, mood: number = 0.3) => {
    d.r("spine", -0.04); d.r("head", -0.05 + 0.03 * S(t / 15), 0, 0);
    d.r("shL", -1.0, 0, -0.32); d.r("elL", -1.75); d.r("shR", -0.95, 0, 0.32); d.r("elR", -1.7); d.mood = mood;
  }),
  drum: P((d, t, beat: number, mood: number = 0.3) => {
    const h = Math.max(0, S((t / beat) * Math.PI)); d.r("spine", 0.05); d.r("head", 0.1 * h);
    d.r("shL", -0.5, 0, -0.25); d.r("elL", -1.2); d.r("shR", -0.7 - 0.5 * (1 - h), 0, 0.15); d.r("elR", -0.9 - 0.6 * (1 - h)); d.mood = mood;
  }),
  sit: P((d, t) => {
    d.j.hips.position.y = 0.47; d.r("hipL", -1.45, 0, 0.1); d.r("hipR", -1.45, 0, -0.1); d.r("knL", 1.5 + 0.1 * Math.max(0, S(t / 7.6))); d.r("knR", 1.45);
    d.r("spine", 0.1); d.r("head", 0.04, 0.12 * S(t / 60), 0); d.r("shL", -0.35, 0, -0.1); d.r("elL", -1.1); d.r("shR", -0.3, 0, 0.1); d.r("elR", -1.15); d.mood = 0.1;
  }),
  cheer: P((d, t, k: number) => {
    const b = Math.abs(S(t / 6)) * k; d.j.hips.position.y = d.hipY + 0.06 * b;
    d.r("shL", 0, 0, 0.12 + 2.5 * k); d.r("elL", -0.3 * k); d.r("shR", 0, 0, -0.12 - 2.5 * k); d.r("elR", -0.3 * k); d.r("head", -0.25 * k); d.mood = 1; d.wow = k;
  }),
  surprise: P((d, t, k: number) => {
    d.r("spine", -0.12 * k); d.r("head", -0.15 * k); d.r("shL", -0.5 * k, 0, 0.12 + 0.9 * k); d.r("elL", -1.6 * k); d.r("shR", -0.5 * k, 0, -0.12 - 0.9 * k); d.r("elR", -1.6 * k); d.mood = 0.5; d.wow = k;
  }),
  listen: P((d, t) => { // hand to chin, leaning, nodding to the beat
    d.r("spine", 0.1, 0.2, 0); d.r("head", 0.14 + 0.06 * Math.abs(S(t / 7.65)), 0.3, 0.1); d.r("shR", -0.9, 0, 0.3); d.r("elR", -2.2); d.r("shL", 0, 0, 0.15); d.r("elL", -0.2); d.r("knL", 0.1); d.r("hipL", -0.1); d.mood = 0.6;
  }),
  point: P((d, t, k: number) => { // right arm points forward-down, head bobbing
    d.r("spine", 0.05, -0.15, 0); d.r("head", 0.12 + 0.05 * Math.abs(S(t / 7.65)), -0.2, 0); d.r("shR", -1.2 * k, 0, 0.15); d.r("elR", -0.15); d.r("shL", 0.05, 0, 0.15); d.r("elL", -0.3); d.mood = 1; d.wow = 0.6 * k;
  }),
  crouch: P((d, t) => { // kneeling at a radio, nodding
    d.j.hips.position.y = 0.52; d.r("hipL", -1.7, 0, 0.12); d.r("knL", 2.3); d.r("hipR", -0.6, 0, -0.1); d.r("knR", 1.9);
    d.r("spine", 0.35); d.r("head", -0.1 + 0.08 * Math.abs(S(t / 7.65)), 0, 0); d.r("shR", -1.0, 0, 0.2); d.r("elR", -0.6); d.r("shL", -0.4, 0, -0.1); d.r("elL", -1.2); d.mood = 1;
  }),
  worried: P((d, t) => {
    d.r("spine", 0.05); d.r("head", 0.05, 0.12 * S(t / 40), 0); d.r("shL", -0.6, 0, -0.35); d.r("elL", -1.7); d.r("shR", -0.6, 0, 0.35); d.r("elR", -1.7); d.mood = -0.5;
  }),
};

// ------------------------------------------------------------------ props held by dolls
export const charango3d = (scale = 1) => {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), std("#c8803a", 0.35)); body.scale.set(1.25, 0.32, 0.85); g.add(body);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.025, 18), std("#2a1206", 0.8)); hole.rotation.x = -Math.PI / 2; hole.position.set(0.03, 0.036, 0); g.add(hole);
  const nk = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.04), std("#5a2a10", 0.4)); nk.position.set(0.27, 0.01, 0); g.add(nk);
  const hd = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.06), std("#3a1a08", 0.4)); hd.position.set(0.45, 0.01, 0); g.add(hd);
  for (let i = -2; i <= 2; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.5, 4), std("#f4efe6", 0.3)); s.rotation.z = Math.PI / 2; s.position.set(0.2, 0.037, i * 0.007); g.add(s); }
  g.scale.setScalar(scale); g.traverse((m) => ((m as THREE.Mesh).isMesh && (m.castShadow = true)));
  return g;
};
export const drum3d = () => {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 28), [std("#b8443a", 0.5), std("#f1e3c8", 0.6), std("#f1e3c8", 0.6)]); b.rotation.z = Math.PI / 2; g.add(b);
  [-1, 1].forEach((s) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 8, 28), std("#3a1a08", 0.4)); r.rotation.y = Math.PI / 2; r.position.x = s * 0.1; g.add(r); });
  return g;
};
export const stick = (len = 0.3, col = "#3a1a08", r = 0.008) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), std(col, 0.4)); m.position.y = -len / 2; const g = new THREE.Group(); g.add(m); return g; };
