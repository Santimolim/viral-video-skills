// "Alive" layer shared by every shot: music-hit pulses, volumetric beams, motion smear.
// Everything is a pure function of the absolute time (Remotion renders frames out of order, in many tabs).
// Hits come from `vve.py beats SLUG` -> src/videos/SLUG/beats.json ([time s, strength 0-1]); call setHits() once
// at module load of the video (import beats from "../beats.json"; setHits(beats)). With no hits, pulse() is 0.
import * as THREE from "three";
import { Effect } from "postprocessing";

let H: [number, number][] = [];
export const setHits = (hits: [number, number][]) => { H = [...hits].sort((a, b) => a[0] - b[0]); };
const lastIdx = (t: number) => { let lo = 0, hi = H.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (H[m][0] <= t) { r = m; lo = m + 1; } else hi = m - 1; } return r; };
/** decaying envelope of the latest hits (0-1). minStr filters weak hits (camera punches use only strong ones). */
export const pulse = (t: number, decay = 0.16, minStr = 0) => {
  let s = 0;
  for (let i = lastIdx(t); i >= 0 && t - H[i][0] < decay * 6; i--) {
    if (H[i][1] < minStr) continue;
    s = Math.max(s, H[i][1] * Math.exp(-(t - H[i][0]) / decay));
  }
  return Math.min(1, s);
};
/** number of strong hits so far (for alternating directions / colours) */
export const hitCount = (t: number, minStr = 0.55) => { let n = 0; for (let i = 0; i <= lastIdx(t); i++) if (H[i][1] >= minStr) n++; return n; };

// ------------------------------------------------------------------ volumetric beam (additive cone with soft edges)
const beamVert = /* glsl */ `
varying vec3 vN; varying vec3 vV; varying float vY;
void main() {
  vY = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;
const beamFrag = /* glsl */ `
uniform vec3 col; uniform float k;
varying vec3 vN; varying vec3 vV; varying float vY;
void main() {
  float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);   // soft at the silhouette
  float len = smoothstep(0.0, 0.35, vY) * (0.35 + 0.65 * vY);      // brightest near the source (top), fades to the floor
  gl_FragColor = vec4(col * k * edge * len, 1.0);
}`;
export type Beam = { m: THREE.Mesh; mat: THREE.ShaderMaterial; base: number };
/** a light shaft from `from` toward `to`, cone half-angle `ang` (rad). Opacity is set per frame with setBeam. */
export const beam = (parent: THREE.Object3D, from: THREE.Vector3Tuple, to: THREE.Vector3Tuple, ang: number, col: string, k = 0.5): Beam => {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), len = a.distanceTo(b);
  const geo = new THREE.CylinderGeometry(0.02, Math.tan(ang) * len, len, 48, 1, true); geo.translate(0, -len / 2, 0);
  const mat = new THREE.ShaderMaterial({ vertexShader: beamVert, fragmentShader: beamFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { col: { value: new THREE.Color(col) }, k: { value: k } } });
  const m = new THREE.Mesh(geo, mat); m.position.copy(a); m.renderOrder = 200000;
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), b.clone().sub(a).normalize());
  parent.add(m); return { m, mat, base: k };
};
export const aimBeam = (B: Beam, to: THREE.Vector3Tuple) => {
  const d = new THREE.Vector3(...to).sub(B.m.position).normalize(); B.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d);
};
export const setBeam = (B: Beam, k: number) => { B.mat.uniforms.k.value = B.base * k; B.m.visible = k > 0.002; };

// ------------------------------------------------------------------ motion smear (whip pans)
const smearFrag = /* glsl */ `
uniform float amount; uniform vec2 dir;
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  if (amount < 0.0005) { outputColor = inputColor; return; }
  vec4 acc = vec4(0.0);
  for (int i = 0; i < 24; i++) { float t = float(i) / 23.0 - 0.5; acc += texture2D(inputBuffer, uv + dir * amount * t); }
  outputColor = acc / 24.0;
}`;
export class Smear extends Effect {
  constructor() {
    super("Smear", smearFrag, { uniforms: new Map<string, THREE.Uniform>([["amount", new THREE.Uniform(0)], ["dir", new THREE.Uniform(new THREE.Vector2(1, 0))]]) });
  }
  set(amount: number, dx = 1, dy = 0) { this.uniforms.get("amount")!.value = amount; (this.uniforms.get("dir")!.value as THREE.Vector2).set(dx, dy); }
}
