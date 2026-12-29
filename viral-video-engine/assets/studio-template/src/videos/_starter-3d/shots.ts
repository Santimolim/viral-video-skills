// _starter-3d — a neutral skeleton: NO story, NO country, NO century. It shows the method, you bring the world.
// 1. Fill world.md (creative/world-design.md): time, place, light, 3 hues, cast, objects only this story has, running gag.
// 2. Replace cast.ts and the two place builders below. If a viewer could guess you started from here, redo them.
// 3. After `vve.py voice SLUG`: SHOT_START = word index of each sentence start (= storyboard `from`), then the fAt(id, N).
// 4. `vve.py framing SLUG` until 0 blockers, then stills of every setup.
// Kept from the favourites (bible §0b): 3-5 sets that come back CHANGED, light that reacts when something is named, every
// number as a gauge in the set, last frame = first framing.
import words from "./words.json";
import beats from "./beats.json";
import { Built, Look, Stage, V3, countChip, glide, makeTiming, path, ramp, setHits } from "../../kit3d";
import { act, mixPose } from "../../kit3d/figure";
import { BLOOM, FRAME, crispLook, cuts, person, pill, push, say } from "../../kit3d/director";
import { outdoor, room, shotLight, things, world } from "../../kit3d/places";
import { CAST } from "./cast";

setHits(beats as [number, number][]);
// shot starts (word indices) — one per storyboard scene: hook · body · loop + CTA
export const T = makeTiming(words as { w: string; s: number; e: number }[], [0, 10, 22]);
const fAt = T.fAt;
export { BLOOM };
export const LOOK: Record<number, Look> = Object.fromEntries([1, 2, 3].map((i) => [i, crispLook(0.6, "#ffe0b0", "#a0c8ff", 0.15)]));

// ------------------------------------------------------------------ the places of this story (each returns its light)
const placeA = (S: Stage) => { const L = world(S, "dusk"); outdoor(S, L, { ground: "stone", far: "hills" }); things(S, L, [["lamp", -1.3, -1.8, 2.8], ["tree", 1.6, -3, 2.8], ["bench", 1.1, -1.3, 0.75]]); return L; };
const placeB = (S: Stage) => { const L = world(S, "indoor"), R = room(S, L, { wall: "#5a6a9a", dress: ["window", "shelf", "rug", "plant"] }); return { L, R }; };
const OPEN = { pos: [0.3, 1.2, 5.9] as V3, look: [0, 1.25, 0] as V3, fov: 40 };   // first framing = last framing

const SHOTS: Record<number, (S: Stage, n: number, id: number) => Built> = {
  // HOOK — someone DOES something in frame 0; the reaction lands on the key word
  1: (S, n, id) => {
    const L = placeA(S), a = person(S, CAST.hero, 1.6, 0, 0, { name: "hero", seed: 3, sc: 1.35 }), fK = fAt(id, 5);
    return { ...shotLight(L), tick: (f) => a.go(f, mixPose(act.walk(f, 0, 15), act.shrug(f, 1), glide(ramp(f, fK, 10)))), cam: push(OPEN.pos, OPEN.look, OPEN.fov, [0, 1.2, 5.2], n, 2, 0), energy: (f) => 0.7 + 0.5 * ramp(f, fK, 8) };
  },
  // BODY — hard cuts inside the shot (both -> A -> B), a bubble that lives exactly as long as its setup, the number as a gauge
  2: (S, n, id) => {
    const { L, R } = placeB(S), a = person(S, CAST.hero, 1.6, -0.42, 0, { name: "hero", seed: 3, sc: 1.35 }), b = person(S, CAST.other, 1.7, 0.42, 0, { name: "other", seed: 6, flip: true, sc: 1.35 });
    const fB = fAt(id, 14), fC = fAt(id, 18), q = say(S, "¿Y eso", "cuánto es?", "#2f6fd0", 0.46, 0.6, 0.335, -1), chip = countChip(S, { from: 0, to: 1000000, unit: "km", at: [0, 0, 0], w: 0.56, f0: fC + 4, dur: 24, hud: true, sx: 0.47, sy: 0.715 }), wide = FRAME.full(0), A = FRAME.waist(-0.4), B = FRAME.waist(0.4);
    return { ...shotLight(L), tick: (f) => { R.close(f >= fB); a.F.card.visible = f < fC; b.F.card.visible = f < fB || f >= fC; // nobody ends up as a slice at the edge
      a.go(f, f >= fB ? act.shrug(f, 1) : act.point(f, 1)); b.go(f, mixPose(act.stand(f, 3), act.lift(f, 3, { kR: "open" }), glide(ramp(f, fC, 12)))); q(f, fB, fC, true); chip(f); },
      cam: cuts([[0, push([0.2, 1.2, 6.0], wide.look, wide.fov, wide.pos, fB, 2, 0)], [fB, push([-0.3, 1.35, 3.7], A.look, A.fov, A.pos, fC - fB, -3, -1)], [fC, push([0.3, 1.35, 3.8], B.look, B.fov, B.pos, n - fC, 3, 1)]]), energy: (f) => 0.6 + 0.5 * ramp(f, fC, 6) };
  },
  // REFRAME + CTA — back to place A, changed by what we learned; ends on the opening framing
  3: (S, n, id) => {
    const L = placeA(S), a = person(S, CAST.hero, 1.6, 0, 0, { name: "hero", seed: 3, sc: 1.35 }), p = pill(S, "dato clave", 0.42), fP = fAt(id, 24), fC = fAt(id, 28);
    return { ...shotLight(L), tick: (f) => { a.go(f, mixPose(act.cheer(f, 1, 0.5), act.walk(f, 0, 15), glide(ramp(f, fC, 14)))); p(f, fP, fC); },
      cam: (f) => path([{ f: 0, pos: [-0.3, 1.3, 4.4], look: [0, 1.3, 0], fov: 40, roll: -2 }, { f: n, pos: OPEN.pos, look: OPEN.look, fov: OPEN.fov, roll: 2 }], f, 0), energy: (f) => 0.6 + 0.5 * ramp(f, fC, 8) };
  },
};
export const buildShot = (id: number, S: Stage, n: number): Built => SHOTS[id](S, n, id);
