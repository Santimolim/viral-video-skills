// Framing probe: projects every tracked person, tracked card and HUD item of a shot to 1080x1920 pixels, at the first,
// middle and last frame of every camera setup (and every 10 frames between). Runs only when REMOTION_FRAMING=1 (set by
// `vve.py framing SLUG`), prints one JSON per shot and never changes the picture.
import * as THREE from "three";
import { Cam, Stage, V3, applyCam } from "./stage";

/** platform safe zone on 1080x1920 (TikTok + Reels + Shorts UI); below y1 the buttons eat the right edge up to x1b */
export const SAFE = { x0: 65, x1: 950, x1b: 910, yb: 860, y0: 250, y1: 1480, cap0: 288, cap1: 538 };
/** a camera that knows the frames where it cuts */
export type CutCam = ((f: number) => Cam) & { at?: number[] };
type Box = [number, number, number, number];

const shown = (o: THREE.Object3D | null): boolean => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
const alpha = (o: THREE.Object3D) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; return m && !Array.isArray(m) ? m.opacity : 1; };

/** painted part of a card in 0..1 (cards carry transparent margins, bubble tails, shadows) */
const inked = new Map<string, Box>();
const ink = (m: THREE.Mesh): Box => {
  const had = inked.get(m.uuid); if (had) return had;
  let r: Box = [0, 0, 1, 1]; const src = ((m.material as THREE.MeshBasicMaterial).map?.image ?? null) as HTMLCanvasElement | null;
  if (src?.getContext) { const w = 96, h = Math.max(8, Math.round((w * src.height) / src.width)), k = document.createElement("canvas"); k.width = w; k.height = h; const g = k.getContext("2d")!; g.drawImage(src, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data; let a = w, b = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 90) { a = Math.min(a, x); b = Math.min(b, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } if (x1 > 0) r = [a / w, b / h, (x1 + 1) / w, (y1 + 1) / h]; }
  inked.set(m.uuid, r); return r;
};

/** opacity map of a card, 64 px wide; people are repainted every frame, so theirs is read again each time */
type AMap = { w: number; h: number; d: Uint8ClampedArray };
const amaps = new Map<string, AMap | null>();
const amap = (m: THREE.Mesh, key: string): AMap | null => {
  if (amaps.has(key)) return amaps.get(key)!;
  const src = ((m.material as THREE.MeshBasicMaterial).map?.image ?? null) as HTMLCanvasElement | null; let r: AMap | null = null;
  if (src?.width) { const w = 64, h = Math.max(8, Math.round((w * src.height) / src.width)), k = document.createElement("canvas"); k.width = w; k.height = h; const g = k.getContext("2d")!; try { g.drawImage(src, 0, 0, w, h); r = { w, h, d: g.getImageData(0, 0, w, h).data }; } catch { r = null; } }
  amaps.set(key, r); return r;
};

export const probeFraming = (id: number, S: Stage, n: number, cam: CutCam, tick: (f: number) => void) => {
  const c = new THREE.PerspectiveCamera(38, 9 / 16, 0.05, 400), v = new THREE.Vector3();
  const px = (p: V3): [number, number, number] => { v.set(...p).applyMatrix4(c.matrixWorldInverse); const z = -v.z; v.set(...p).project(c); return [(v.x * 0.5 + 0.5) * 1080, (0.5 - v.y * 0.5) * 1920, z]; };
  const box = (P: V3[]): { b: Box; z: number } | null => { const q = P.map(px); if (q.some((a) => a[2] < 0.06)) return null; const X = q.map((a) => a[0]), Y = q.map((a) => a[1]); return { b: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)].map(Math.round) as Box, z: +(q.reduce((s, a) => s + a[2], 0) / q.length).toFixed(2) }; };
  const cardBox = (m: THREE.Mesh) => { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!, [u0, v0, u1, v1] = ink(m), W = b.max.x - b.min.x, H = b.max.y - b.min.y, L = b.min.x + u0 * W, R = b.min.x + u1 * W, T = b.max.y - v0 * H, B = b.max.y - v1 * H; m.updateWorldMatrix(true, false); return box([[L, B], [R, B], [L, T], [R, T]].map(([x, y]) => { const q = new THREE.Vector3(x, y, 0).applyMatrix4(m.matrixWorld); return [q.x, q.y, q.z] as V3; })); };
  // what stands between the lens and each face: 25 rays per face, painted pixels only
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), own = new Map(S.tracked.filter((t) => t.head).map((t) => [t.obj, t.name]));
  const covers = (f: number, who: THREE.Object3D, b: Box, z: number) => {
    const M: THREE.Mesh[] = []; S.root.traverseVisible((o) => { const m = o as THREE.Mesh, q = m.material as THREE.Material; if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || m === who || Array.isArray(q) || q.blending !== THREE.NormalBlending || q.opacity < 0.5 || (q.transparent && m.renderOrder < who.renderOrder)) return; M.push(m); });
    const N = new Map<string, number>(); ray.near = 0.05; ray.far = Math.max(0.06, z - 0.05);
    for (let i = 0; i < 25; i++) { const x = b[0] + ((i % 5) + 0.5) / 5 * (b[2] - b[0]), y = b[1] + (Math.floor(i / 5) + 0.5) / 5 * (b[3] - b[1]); if (x < 0 || x > 1080 || y < 0 || y > 1920) continue; ray.setFromCamera(ndc.set((x / 1080) * 2 - 1, 1 - (y / 1920) * 2), c);
      for (const h of ray.intersectObjects(M, false)) { const m = h.object as THREE.Mesh, person = own.get(m); if ((m.material as THREE.Material).transparent && h.uv) { const A = amap(m, person ? m.uuid + f : m.uuid); if (A && A.d[(Math.min(A.h - 1, Math.floor((1 - h.uv.y) * A.h)) * A.w + Math.min(A.w - 1, Math.floor(h.uv.x * A.w))) * 4 + 3] < 128) continue; } const n = person ?? (S.tracked.find((t) => t.obj === m)?.name || m.name || `object at z ${m.getWorldPosition(v).z.toFixed(1)}`); N.set(n, (N.get(n) ?? 0) + 1); break; } }
    return [...N].map(([n, k]) => [n, +(k / 25).toFixed(2)] as [string, number]).filter((q) => q[1] >= 0.12);
  };
  const at = [...new Set([0, ...(cam.at ?? [])])].sort((a, b) => a - b).filter((a) => a < n);
  const setups = at.map((a, i) => {
    const e = (at[i + 1] ?? n) - 1, F = new Set([a, Math.round((a + e) / 2), e]); for (let f = a + 10; f < e - 3; f += 10) F.add(f);
    const frames = [...F].sort((p, q) => p - q).map((f) => {
      tick(f); applyCam(c, cam(f), S); c.updateMatrixWorld(true); c.matrixWorldInverse.copy(c.matrixWorld).invert(); S.root.updateMatrixWorld(true);
      const people = S.tracked.filter((t) => t.head && shown(t.obj) && alpha(t.obj) > 0.1).flatMap((t) => { const h = box(t.head!()), b = t.feet ? px(t.feet()) : null; return h ? [{ n: t.name, face: h.b, z: h.z, feet: b ? [Math.round(b[0]), Math.round(b[1])] : null, back: !!t.back, by: t.back ? [] : covers(f, t.obj, h.b, h.z) }] : []; });
      const cards = S.tracked.filter((t) => !t.head && shown(t.obj) && alpha(t.obj) > 0.1).flatMap((t) => { const b = cardBox(t.obj as THREE.Mesh); return b ? [{ n: t.name, box: b.b, z: b.z }] : []; });
      const hud = S.hudItems.flatMap((h, i) => { const m = h.grp.children[0] as THREE.Mesh; if (!m || !shown(m) || alpha(m) < 0.1) return []; const b = cardBox(m); return b && b.b[2] - b.b[0] > 24 ? [{ n: h.name ?? `hud${i}`, box: b.b }] : []; });
      return { f, people, cards, hud };
    });
    return { k: i, a, e, frames };
  });
  console.log("[[framing]]" + JSON.stringify({ shot: id, len: n, setups }));
};
export const framingOn = () => typeof process !== "undefined" && process.env.REMOTION_FRAMING === "1";
