// Post effects for the three.js stage: reference grade + NaN guard.
// Defaults were tuned with scripts/style_match.py against the favourite references (R16-R20):
// refs sit at luma p5 0.03-0.07 (never pure black), p50 0.13-0.28, p95 0.66-0.74 (hot but not clipped).
import * as THREE from "three";
import { Effect } from "postprocessing";

/** S-curve contrast around a low pivot, mid-tone saturation, light falloff around the shot focus, hot highlights,
 *  and a tinted floor (darks keep the scene colour instead of going pure black). */
const frag = /* glsl */ `
uniform float contrast; uniform float pivot; uniform float sat; uniform float black; uniform vec2 focus; uniform vec2 rad; uniform float fall;
uniform vec3 shadowTint; uniform float expo; uniform float hot; uniform vec3 floorCol;
// exact sRGB transfer both ways: the canvas output encodes linear -> sRGB with the piecewise curve, so grading in a
// pow(1/2.2) space and returning with pow(2.2) crushed every dark value to black (0.035 -> 0.008 on screen). Found with
// style_match on the luz-del-sol test (black 28 % vs refs 2 %).
vec3 toSRGB(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
vec3 toLin(vec3 c) { c = max(c, 0.0); return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c)); }
void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 p = toSRGB(inputColor.rgb);
  vec2 d = (uv - focus) * vec2(1.0, 1.7778);
  float f = smoothstep(rad.x, rad.y, length(d));
  p *= mix(1.0, fall, f) * 0.9 * expo;
  float l = dot(p, vec3(0.2126, 0.7152, 0.0722));
  float l2 = clamp((l - pivot) * contrast + pivot, 0.0, 4.0);
  p *= l > 1e-4 ? l2 / l : 0.0;
  float lh = dot(p, vec3(0.2126, 0.7152, 0.0722));
  p *= 1.0 + hot * smoothstep(0.42, 0.85, lh);
  // soft shoulder: highlights roll off instead of clipping. It must be MONOTONIC: the first version, p/(1+max(p-.78,0)*1.6),
  // went back down above 0.78 (2.6 -> 0.67), so flames and suns came out grey with lime edges (found on velitas).
  p = mix(p, 0.66 + 0.29 * (1.0 - exp(-(p - 0.66) / 0.5)), step(vec3(0.66), p));
  float lm = dot(p, vec3(0.2126, 0.7152, 0.0722));
  float w = smoothstep(0.02, 0.25, lm) * (1.0 - smoothstep(0.75, 1.0, lm));
  p = mix(vec3(lm), p, 1.0 + (sat - 1.0) * w);
  p = p + shadowTint * (1.0 - smoothstep(0.0, 0.22, lm));
  p = max(p - black, 0.0) / (1.0 - black);
  // tinted floor: never pure black (refs black_pct ~1-2 %)
  p = max(p, floorCol * (1.0 - smoothstep(0.0, 0.1, lm)) + p * smoothstep(0.0, 0.1, lm));
  outputColor = vec4(toLin(p), inputColor.a);
}`;
export type GradeSet = { focus?: [number, number]; rad?: [number, number]; fall?: number; contrast?: number; sat?: number; tint?: [number, number, number]; expo?: number; hot?: number; floor?: [number, number, number] };
export class Grade extends Effect {
  constructor() {
    super("Grade", frag, { uniforms: new Map<string, THREE.Uniform>([
      ["contrast", new THREE.Uniform(1.25)], ["pivot", new THREE.Uniform(0.32)], ["sat", new THREE.Uniform(1.35)], ["black", new THREE.Uniform(0.0)],
      ["focus", new THREE.Uniform(new THREE.Vector2(0.5, 0.45))], ["rad", new THREE.Uniform(new THREE.Vector2(0.3, 0.95))], ["fall", new THREE.Uniform(0.6)],
      ["shadowTint", new THREE.Uniform(new THREE.Vector3(0.03, 0.035, 0.08))], ["expo", new THREE.Uniform(1)], ["hot", new THREE.Uniform(0.18)],
      ["floorCol", new THREE.Uniform(new THREE.Vector3(0.035, 0.04, 0.085))],
    ]) });
  }
  set(o: GradeSet) {
    const u = this.uniforms;
    if (o.focus) (u.get("focus")!.value as THREE.Vector2).set(o.focus[0], 1 - o.focus[1]);
    if (o.rad) (u.get("rad")!.value as THREE.Vector2).set(...o.rad);
    if (o.fall !== undefined) u.get("fall")!.value = o.fall;
    if (o.contrast !== undefined) u.get("contrast")!.value = o.contrast;
    if (o.sat !== undefined) u.get("sat")!.value = o.sat;
    if (o.expo !== undefined) u.get("expo")!.value = o.expo;
    if (o.hot !== undefined) u.get("hot")!.value = o.hot;
    if (o.tint) (u.get("shadowTint")!.value as THREE.Vector3).set(...o.tint);
    if (o.floor) (u.get("floorCol")!.value as THREE.Vector3).set(...o.floor);
  }
}

/** NaN/Inf guard before bloom: one bad HDR pixel (degenerate normal, additive overflow in the half-float buffer) is
 *  spread by the bloom mip chain into a black block covering half the frame. Sanitize first, then bloom. */
export class Sanitize extends Effect {
  constructor() {
    super("Sanitize", /* glsl */ `void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
      // no isnan(): ANGLE/D3D may compile it away. GPU max/min return the non-NaN operand, so this flushes NaN to 0.
      vec3 c = min(max(inputColor.rgb, vec3(0.0)), vec3(48.0));
      outputColor = vec4(c, inputColor.a); }`);
  }
}

/** grade presets per light mood (shadow tint + floor colour); pick one per shot */
export const MOODS: Record<string, { tint: [number, number, number]; floor: [number, number, number] }> = {
  night: { tint: [0.03, 0.035, 0.09], floor: [0.045, 0.055, 0.12] },   // navy (R16, R19, R20: luma p50 ~0.12-0.15)
  space: { tint: [0.03, 0.03, 0.08], floor: [0.045, 0.05, 0.12] },
  warm: { tint: [0.075, 0.035, 0.02], floor: [0.07, 0.04, 0.025] },     // amber (R17)
  dusk: { tint: [0.075, 0.026, 0.045], floor: [0.06, 0.03, 0.05] },
  dawn: { tint: [0.025, 0.035, 0.08], floor: [0.03, 0.04, 0.08] },
  map: { tint: [0.015, 0.04, 0.06], floor: [0.02, 0.045, 0.07] },
  candle: { tint: [0.05, 0.03, 0.06], floor: [0.045, 0.035, 0.07] },   // R18 street
};
