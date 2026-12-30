# Storyboard engine

The storyboard is data: `src/videos/SLUG/storyboard.json`, rendered by the generic kit renderer (`kit/Video.tsx`).
Write it **after** `vve.py voice` (it anchors to real word timings) and validate with `vve.py validate SLUG`.

## Schema
```jsonc
{
 "meta": { "slug": "x", "title": "…", "style": "3d|nocturne|golden|stage|studio", "family": "F1…F6", "fps": 30, "width": 1080, "height": 1920,
           "audio": "x/mix.wav", "tail": 1.2 /* s after last word */, "duration": null /* override */ },
 "captions": { "highlights": ["@pereza", "w42"], "breaks": ["w17"], "icons": { "@electricidad": "⚡" }, "theme": "dark|light", "hide": false, "mode": "color" /* favourites: coloured keyword, no box */, "accent": "#FFD24A" },
 "scenes": [
  { "id": "s01_hook", "from": 0, "to": null /* default: next scene's from */, "component": "Hilltop", "props": { … },
    "camera": { "preset": "push|pull|driftL|driftR|tiltUp|tiltDown|none", "amount": 0.05,
                "keys": [ { "t": 0, "s": 1.4, "x": 0, "y": 60, "r": 0 }, { "t": 1, "s": 1.04 } ], "origin": [0.5, 0.8], "settle": true },
    "transition": "cut|flash",
    "events": ["w12", "w17"] /* in-world events drawn by kit3d shot code (light on, pop, pose change): count for event density + get a soft SFX */,
    "elements": [ { "type": "NumberChip", "in": "@cinco-0.05", "out": "@nada", "layer": "screen|world", "props": { "value": 5, "from": 0, "unit": "min", "x": 0.5, "y": 0.37 } } ],
    "note": "narration of this shot + intent" }
 ]
}
```

## Anchors (time references) — prefer words over seconds
| Form | Meaning |
|---|---|
| `2.5` | absolute seconds |
| `w12` / `w12e` | start / end of word index 12 (0-based; see the list printed by `vve.py voice`) |
| `@palabra` / `@palabra#2` / `@palabra^e` | 1st / 2nd occurrence (accent- and case-insensitive), `^e` = word end |
| `@palabra+0.2` / `w12-0.05` | with offset in seconds |
| `s03_id` | start of another scene |
| `end` | end of video |
**Scene boundaries: use `wN`** (unambiguous). Words that repeat ("es", "el", "en", "y") make `@word` ambiguous — the validator reports the resolved time so you can spot it.

## Timing rules (Bible §10–11, §15)
1. First scene `from: 0`. Each scene ends where the next starts (hard cut).
2. Cut in the breath before a sentence (`wN` of its first word) or on a stressed word mid-sentence.
3. Shot length 2–7 s typical; > 12 s only for F3/F4 single-object choreography.
4. Elements appear 0–3 frames before their word: `"in": "@word-0.05"`.
5. A visual event every 1.5–2.5 s (validator warns > 4 s).
6. The first shot carries the largest camera move (reveal); the last shot reuses the first set (`props.loop: true` if it intentionally differs).

## kit3d videos (default)
One scene = one three.js shot: `"component": "<name in SCENES>", "props": { "shot": k }`; the scene `from` must equal
`SHOT_START[k-1]` in `shots.ts`. Everything inside the shot (chips, pills, light changes) is code timed with
`T.fAt(k, wordIdx)`, so the storyboard lists those moments in `"events"` instead of `elements`. The last scene sets
`"props": { "shot": n, "loop": true }` and its last framing equals the first shot's (P20 loop).

## Element types (kit/registry.tsx)
Screen layer (UI, positions `x`,`y` as fractions of the frame, centre anchored):
`NumberChip` `Pill` `TechLabel` `Plaque` `StrikeWord` `KeyRow` `IconPop` `Pin` `Ruler` `Brackets` `CardGrid` `Bars` `ChoiceList` `BigNumerals`.
World layer (moves with the camera, design-px coordinates): `Glow` `Particles` `Paper` `Phone` `StormCloud` `BrainGlyph` `HeadProfile` `Figure` `Globe`.
Full prop lists: `development/architecture.md` §Kit API.

## Continuity
- Same set = same component + same props family (sun position, ground line) so cuts between them feel like one world.
- Concept colour never changes meaning. Characters keep facing direction across a cut unless the story turns them.
- A number shown once keeps its chip style for the rest of the video.

## Pace budget (measured on the same audio, 2026-12-29)
The favourite science reel runs 98 s with 9 hard cuts and 4 sets; ours on the same voice had 36 cuts. Retention was not measured, but the many-cut version leaves big
moments no room. Default for science and "what if" topics: **10 to 18 cuts per 100 s, a set stays 8 s or more and changes state inside the shot** (light, gauge,
line growing) instead of cutting. Keep more cuts for lists, rankings and music videos. Name the parts of every diagram with a small label.
