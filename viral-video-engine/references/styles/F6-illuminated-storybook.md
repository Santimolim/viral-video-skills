# F6 — Illuminated storybook (traditions · local culture · food & origin · history told as a place) ★
Refs: R17 (coffee), R18 (candle colours), R19 (velitas map). All three are favourites of the user. Kit: `kit3d`, mood
`candle`, `warm` or `night`. Measured: luma p50 0.13–0.28, p5 0.03–0.08, HSV sat 0.41–0.69, 2–13 hard cuts, −14.2 LUFS.

## Look
- A rich illustrated place, lit at night or by warm practical light: colonial street with lanterns (R18/R19), a coffee
  table with caustics (R17). Textured, painterly surfaces (wood grain, burlap, beans, plaster), never flat plastic.
- **Light carries the meaning.** Candles, lanterns and glowing points switch on when the narration names them; a map
  fills with light city by city (pattern P16). The frame takes the colour of the item being talked about (P19).
- Wet-floor reflections and glow under every light; warm key against a cool navy night. Shadows never pure black
  (kit3d `Grade` tinted floor; check `vve.py style SLUG`, black_pct ≤ 2.5 %).
- Places are labelled on the object with small dark pills (`pillCanvas`), dates as day chips ("7 DIC · noche").

## Sets (make your own equivalents, never copy theirs)
3–5 recurring sets, each revisited in a new state: a street (empty → candles → crowd), a regional map (dark → lit →
labelled), one landmark per story beat (a dome, a ship, a waterfront), a close object for the sensory beat (cup,
candle, food), and the opening set again for the loop.

## Overlays
Place pills, day/date chips, a small quote chip for a citation, count chips only for real numbers. Captions in colour
mode (no box: the user dislikes boxed keywords).

## Pacing & sound
One sentence ≈ one state change; hard cuts only between sets (R18 has 2 cuts in 62 s, the street travels).
Warm acoustic or soft festive bed; candle crackle / match strike SFX on the light cues.

## Kit
`kit3d`: `Stage` cards for painted facades and props, `glowPoints` for candles and city lights, `pillCanvas`,
`countChip`, `beam` for lantern cones, `addBokeh` for out-of-focus lights, `world3d.house/bulbString/floor`,
`painters.saMap + mapProj` / `world3d.map3d` for regional maps, `figure.ts` (illustrated people), `places.ts` (any place and light) and, only for a Colombian colonial night, `town.ts`. Starter: `_starter-3d`.
