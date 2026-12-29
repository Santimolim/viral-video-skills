// 2.5D paper-theatre stage: painted cards standing in a 3D space (parallax), additive light layers, dust.
import * as THREE from "three";
import { cached, canvas, ctex, ctx, dotSprite, glowSprite, rg, rng, shadowBlob, tex } from "./paint";
const bokehDisc = () => { const c = canvas(128, 128), g = ctx(c); g.fillStyle = rg(g, 64, 64, 0, 64, [[0, "rgba(255,255,255,.55)"], [0.7, "rgba(255,255,255,.75)"], [0.86, "rgba(255,255,255,.45)"], [1, "rgba(255,255,255,0)"]]); g.fillRect(0, 0, 128, 128); return c; };
import { GROUND, LAMP_HEAD, lightCone, lightPool, streetLamp } from "./scenery";

export type V3 = [number, number, number];
export type CardOpt = { w: number; x?: number; y?: number; z?: number; anchor?: "bottom" | "center" | "left-bottom"; add?: boolean; k?: number; op?: number; rz?: number; ry?: number; rx?: number; bias?: number; flip?: boolean; tint?: string };
type Src = HTMLCanvasElement | THREE.Texture;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const backOut = (u: number) => { const x = clamp01(u), s = 1.9; return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2; };
export const ramp = (f: number, a: number, d: number) => clamp01((f - a) / d);

export class Stage {
  root = new THREE.Group();
  ticks: ((f: number) => void)[] = [];
  sky: THREE.Mesh | null = null;
  cones: { m: THREE.Mesh; level: number }[] = [];
  dust: { pts: THREE.Points; base: Float32Array; r: Float32Array } | null = null;

  /** things the framing probe must keep inside the safe zone: people (head corners + feet) and important cards */
  tracked: { name: string; obj: THREE.Object3D; head?: () => V3[]; feet?: () => V3; back?: boolean }[] = [];
  /** mark a card (calendar, map, sign, gauge) as "must be readable": checked by `vve.py framing` */
  track<M extends THREE.Object3D>(obj: M, name: string) { this.tracked.push({ name, obj }); return obj; }

  /** light that every person in this shot receives by default (set by places.world) */
  people: { amb: string; rim?: [string, number, number]; rimK?: number; pts?: { x: number; y: number; r: number; col: string; k: number }[]; under?: [string, number] } | null = null;
  hudItems: { grp: THREE.Group; sx: number; sy: number; w: number; name?: string }[] = [];
  /** screen-locked card (plaques/chips): w = fraction of frame width, sx/sy = centre in frame fractions */
  hud(src: Src, o: { w: number; sx: number; sy: number; add?: boolean; k?: number; name?: string }) {
    const grp = new THREE.Group(); this.root.add(grp);
    const m = this.card(src, { w: 1, anchor: "center", add: o.add, k: o.k });
    this.root.remove(m); grp.add(m);
    const mm = m.material as THREE.MeshBasicMaterial; mm.depthTest = false; m.renderOrder = 300000;
    this.hudItems.push({ grp, sx: o.sx, sy: o.sy, w: o.w, name: o.name });
    return m;
  }
  private material(src: Src, o: { add?: boolean; k?: number; op?: number; tint?: string }) {
    const map = src instanceof THREE.Texture ? src : tex(src);
    const m = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, opacity: o.op ?? 1,
      blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide });
    m.color.setScalar(o.k ?? 1);
    if (o.tint) m.color.set(o.tint);
    return m;
  }
  /** upright card facing +z */
  card(src: Src, o: CardOpt) {
    const img = (src instanceof THREE.Texture ? src.image : src) as HTMLCanvasElement;
    const h = (o.w * img.height) / img.width;
    const geo = new THREE.PlaneGeometry(o.w, h);
    if (o.anchor === "bottom" || o.anchor === undefined) geo.translate(0, h / 2, 0);
    if (o.anchor === "left-bottom") geo.translate(o.w / 2, h / 2, 0);
    const mesh = new THREE.Mesh(geo, this.material(src, o));
    mesh.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
    mesh.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
    if (o.flip) mesh.scale.x = -1;
    mesh.renderOrder = Math.round(((o.z ?? 0) + (o.bias ?? 0)) * 100);
    this.root.add(mesh);
    return mesh;
  }
  /** horizontal decal lying on the ground */
  flat(src: Src, o: { w: number; d: number; x?: number; z?: number; y?: number; add?: boolean; k?: number; op?: number; bias?: number }) {
    const geo = new THREE.PlaneGeometry(o.w, o.d); geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, this.material(src, o));
    mesh.position.set(o.x ?? 0, o.y ?? 0.004, o.z ?? 0);
    mesh.renderOrder = Math.round(((o.z ?? 0) + (o.bias ?? -0.6)) * 100);
    this.root.add(mesh);
    return mesh;
  }
  ground(src: Src, apron = 0x0c0f1a, w = GROUND.x1 - GROUND.x0, d = GROUND.z1 - GROUND.z0) {
    const geo = new THREE.PlaneGeometry(w, d); geo.rotateX(-Math.PI / 2);
    const map = src instanceof THREE.Texture ? src : tex(src);
    const m = new THREE.MeshBasicMaterial({ map, toneMapped: false });
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set((GROUND.x0 + GROUND.x1) / 2, 0, (GROUND.z0 + GROUND.z1) / 2);
    mesh.renderOrder = -100000;
    this.root.add(mesh);
    // dark apron beyond the painted ground
    const ap = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: apron, toneMapped: false }));
    ap.position.y = -0.01; ap.renderOrder = -100001; this.root.add(ap);
    return mesh;
  }
  /** a sky card glued to the camera (infinitely far, no parallax) */
  skyCard(src: Src) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 2), this.material(src, {}));
    (mesh.material as THREE.MeshBasicMaterial).transparent = false; (mesh.material as THREE.MeshBasicMaterial).depthTest = false; (mesh.material as THREE.MeshBasicMaterial).depthWrite = false;
    mesh.renderOrder = -200000; this.sky = mesh; this.root.add(mesh);
    return mesh;
  }
  glow(x: number, y: number, z: number, w: number, color: string, k: number) {
    const m = this.card(ctex("glow", glowSprite), { w, x, y, z, anchor: "center", add: true, k, bias: 0.05 });
    (m.material as THREE.MeshBasicMaterial).color.set(color).multiplyScalar(k);
    return m;
  }
  shadow(x: number, z: number, w: number, op = 0.75) {
    return this.flat(ctex("shadow", shadowBlob), { w, d: w * 0.36, x, z, op, bias: -0.3 });
  }
  /** street lamp: pole at x, lamp head ~(x+0.70, 4.32). Returns a setter for the light level 0..1 */
  lamp(x: number, z: number, level = 1) {
    const H = 4.6, w = (H * 600) / 2300;
    this.card(ctex("lamp", streetLamp), { w, x: x + (0.5 - 124 / 600) * w, z, bias: -0.2 });
    const hx = x + (LAMP_HEAD.u - 124 / 600) * w, hy = H * (1 - LAMP_HEAD.v);
    const cone = this.card(ctex("cone", lightCone), { w: hy * 0.34, x: hx, z: z + 0.05, add: true, k: 1, op: 0.24, bias: -0.15 });
    const pool = this.flat(ctex("pool", lightPool), { w: 3.6, d: 1.9, x: hx, z: z + 0.55, add: true, k: 1.1 });
    const g1 = this.glow(hx, hy - 0.04, z + 0.06, 0.8, "#ffe2a8", 3.2);
    const g2 = this.glow(hx, hy - 0.1, z + 0.06, 1.6, "#ffcf87", 0.6);
    const entry = { m: cone, level };
    this.cones.push(entry);
    const set = (v: number) => {
      entry.level = v;
      (cone.material as THREE.MeshBasicMaterial).opacity = 0.24 * v;
      (pool.material as THREE.MeshBasicMaterial).opacity = v;
      (g1.material as THREE.MeshBasicMaterial).opacity = v; (g2.material as THREE.MeshBasicMaterial).opacity = v;
    };
    set(level);
    return { set, hx, hy };
  }
  /** golden dust motes drifting inside a box */
  addDust(n: number, box: [number, number, number, number, number, number], color = "#ffd79a", size = 0.03, seed = 3) {
    const r = rng(seed), base = new Float32Array(n * 3), rr = new Float32Array(n);
    for (let i = 0; i < n; i++) { base[i * 3] = box[0] + r() * (box[1] - box[0]); base[i * 3 + 1] = box[2] + r() * (box[3] - box[2]); base[i * 3 + 2] = box[4] + r() * (box[5] - box[4]); rr[i] = r(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));
    const mat = new THREE.PointsMaterial({ map: cached("tex:dot", () => tex(dotSprite())), size, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    mat.color.set(color).multiplyScalar(2.2);
    const pts = new THREE.Points(geo, mat); pts.renderOrder = 100000; this.root.add(pts);
    const h = box[3] - box[2];
    this.ticks.push((f) => {
      const p = geo.attributes.position.array as Float32Array;
      for (let i = 0; i < n; i++) {
        const k = rr[i], t = f / 30;
        p[i * 3] = base[i * 3] + Math.sin(t * (0.4 + k) + k * 20) * 0.08;
        p[i * 3 + 1] = box[2] + ((base[i * 3 + 1] - box[2] + t * (0.05 + k * 0.08)) % h);
        p[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * (0.3 + k) + k * 9) * 0.05;
      }
      geo.attributes.position.needsUpdate = true;
    });
  }
  /** out-of-focus light discs far behind the hero (R14/R15 backdrop bokeh) */
  addBokeh(n: number, box: [number, number, number, number, number, number], cols: string[], seed = 5) {
    const r = rng(seed), tx = cached("tex:bokeh", () => tex(bokehDisc()));
    for (let i = 0; i < n; i++) {
      const m = this.card(tx, { w: 0.15 + r() * 0.55, x: box[0] + r() * (box[1] - box[0]), y: box[2] + r() * (box[3] - box[2]), z: box[4] + r() * (box[5] - box[4]), anchor: "center", add: true, op: 0.12 + r() * 0.3, bias: 0 });
      (m.material as THREE.MeshBasicMaterial).color.set(cols[Math.floor(r() * cols.length)]).multiplyScalar(1.2);
      const ph = r() * 6, sp = 0.3 + r(), y0 = m.position.y, o0 = (m.material as THREE.MeshBasicMaterial).opacity;
      this.ticks.push((f) => { m.position.y = y0 + Math.sin(f / 40 * sp + ph) * 0.06; (m.material as THREE.MeshBasicMaterial).opacity = o0 * (0.75 + 0.25 * Math.sin(f / 25 * sp + ph)); });
    }
  }
  tick(f: number) { this.ticks.forEach((t) => t(f)); }
}

// ------------------------------------------------------------------ camera
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type Key = { f: number; pos: V3; look: V3; fov?: number; roll?: number };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lv = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** smootherstep glides between keys + a slow creep toward the look point (no hold is ever static) */
export const path = (keys: Key[], f: number, creep = 0.002): Cam => {
  let k0 = keys[0], k1 = keys[0];
  for (let i = 0; i < keys.length; i++) { if (keys[i].f <= f) k0 = keys[i]; if (keys[i].f > f) { k1 = keys[i]; break; } k1 = keys[i]; }
  const u = k1.f > k0.f ? glide((f - k0.f) / (k1.f - k0.f)) : 0;
  const pos = lv(k0.pos, k1.pos, u), look = lv(k0.look, k1.look, u);
  const c = Math.min(0.2, f * creep) * 0.3;
  return { pos: [pos[0] + (look[0] - pos[0]) * c, pos[1] + (look[1] - pos[1]) * c, pos[2] + (look[2] - pos[2]) * c], look,
    fov: lerp(k0.fov ?? 38, k1.fov ?? 38, u), roll: (lerp(k0.roll ?? 0, k1.roll ?? 0, u) * Math.PI) / 180 };
};
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
export const applyCam = (cam: THREE.PerspectiveCamera, c: Cam, st: Stage) => {
  cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
  cam.fov = c.fov; cam.near = 0.05; cam.far = 400; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (st.sky) {
    const d = 300; cam.getWorldDirection(fwd);
    st.sky.position.copy(cam.position).addScaledVector(fwd, d); st.sky.quaternion.copy(cam.quaternion);
    const h = 2 * d * Math.tan(((c.fov * Math.PI) / 180) / 2) * 1.08;
    st.sky.scale.set(h * 0.6, h * 0.5, 1); // plane is 1x2 -> h tall, 0.6h wide (>= 9:16)
  }
  // a volumetric cone only reads from a distance; up close it would wash the whole frame
  st.cones.forEach(({ m, level }) => {
    const d = cam.position.distanceTo(m.position);
    (m.material as THREE.MeshBasicMaterial).opacity = 0.24 * level * Math.max(0.12, Math.min(1, (d - 2.5) / 3.5));
  });
  if (st.hudItems.length) {
    cam.getWorldDirection(fwd); right.set(1, 0, 0).applyQuaternion(cam.quaternion); up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    const d = 1, hh = 2 * d * Math.tan(((c.fov * Math.PI) / 180) / 2), ww = (hh * 9) / 16;
    st.hudItems.forEach(({ grp, sx, sy, w }) => {
      grp.position.copy(cam.position).addScaledVector(fwd, d).addScaledVector(right, (sx - 0.5) * ww).addScaledVector(up, (0.5 - sy) * hh);
      grp.quaternion.copy(cam.quaternion); grp.scale.setScalar(w * ww);
    });
  }
};
