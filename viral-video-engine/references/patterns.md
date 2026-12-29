# Visual pattern catalogue (reusable recipes)
Each recipe = what the refs do (grammar) + how to build it with the kit. Pick 3–6 per video; never all.

| # | Pattern | When | Recipe (kit) | Ref evidence |
|---|---|---|---|---|
| P1 | **Globe + pins + beams** | any place/geography fact | `Globe mode=night rotate` + `Pin` per place on its name word; camera pull-back on cut | R03 R04 R07 |
| P2 | **Altitude / size ruler** | heights, depths, sizes | tall set + `Ruler` marks + `NumberChip` counting while camera tilts | R04 R03 |
| P3 | **Card-grid ratio** | "X de cada Y" | `CardGrid n=Y highlight=X` + chip "X de Y" counting | R04 |
| P4 | **Scale comparison** | abstract size → familiar object | hero + everyday object side by side, chip on each | R06 R07 |
| P5 | **Exploded view** | "what's inside" | hero parts translate outward with stagger, TechLabels | R06 R01 |
| P6 | **Silhouette parable** | lessons, emotions | `GoldenSky+Sun+Hills+Figure`, concept glow colour | R12 R10 |
| P7 | **Phone insert** | modern-life behaviour | `Phone` with chat/notification UI inside a scene | R12 R09 R01 |
| P8 | **Step pills on hero** | tutorials | `Pill variant=step` above hero, `KeyRow` below | R11 |
| P9 | **Choice CTA** | engagement ending | `ChoiceList` / `BigNumerals` + comment bubbles | R13 R02 |
| P10 | **Count-up payoff** | the key number | `NumberChip from=0` on the number word | R04 R10 R06 |
| P11 | **Beam from object** | "sends", "measures", "sees" | `Glow` + animated beam path | R04 R08 |
| P12 | **Line-art reveal** | maps, constellations, networks | SVG path draw-on (`Path` with `draw`) | R03 R07 |
| P13 | **Scale dive** | micro mechanism | continuous `Camera` zoom 1→6 into a detail, swap set at peak | R01 |
| P14 | **Act colour shift** | twist / time jump | change family or tint (blue → red) for the final act | R05 R13 R12 |
| P15 | **Brain/mind glyph** (ours) | psychology mechanisms | `BrainGlyph` glow inside a head silhouette | derived from P6 |
| P16 | **Map lights up** (★) | "where", spread, "only in X", regional differences | dark map; glowing points switch on region by region on the stressed words; place pills sit on the map; time chips ("7 DIC · noche") per region | R19 |
| P17 | **Gauge in the set** (★) | durations, heights, counts | the number lives on an object inside the scene: stopwatch over the city, floor ruler on a building, clock on the map, km chip along a line, plate on a facade | R20 R19 |
| P18 | **Energy grid** (★) | "X times more" | N glowing dots fill row by row, chip "×N" counts with them | R20 |
| P19 | **Vignette row** (★) | lists (colours, countries, types) | one small scene per item, the frame tints to the item's colour, same camera move each time | R18 R19 |
| P20 | **Recurring set, new state** (★) | the whole video | 3–5 hero sets revisited; each return shows a changed state (lit, broken, flooded, counted) instead of a new set | R20 R16 |
| P21 | **Cut-away block** (★) | hidden mechanisms (ground, body, machine) | 3D section block with labelled layers; the mechanism glows along the cut | R20 |

## Code for the favourites' patterns (kit3d, three.js)
| # | Build it with | Example |
|---|---|---|
| P16 map lights up | `world3d.map3d` / `route3d` / `pin3d` + `gauges.glowPoints` switched on with `fAt(id, word)` | lambada (Andes map) |
| P17 gauge in the set | `gauges.stopwatch(S, {hud:true, sx, sy})`, `gauges.countChip(S, {from, to, unit, f0, dur})`, `gauges.rulerCanvas` | luz-del-sol (stopwatch 8:20, 300.000 km/s, 150.000.000 km) |
| P18 energy grid | `gauges.dotGrid` filled row by row + `countChip` "×N" | — |
| P19 vignette row | one `Stage` per item, same `path()` camera keys, `Built.grade.tint` per item colour | — |
| P20 recurring set, new state | one set builder function reused by several shots with a different state (`hillSet` in shots 1 and 6 of luz-del-sol: sunset → pill "hace 8 min 20 s") | luz-del-sol, `_starter-3d` |
| P21 cut-away block | layered `Stage.card`s or boxes with `litMat`; glow along the cut with `live.beam` | — |
| place / payoff pills | `gauges.pillCanvas(text, {dot})` on a `Stage.card` with `fog = false`, popped with `backOut` | luz-del-sol shot 6 |


## From our own videos (mechanics that worked; the subject changes every time)
| # | Pattern | Use for | Mechanics | On velitas it was | Elsewhere it could be |
|---|---|---|---|---|---|
| P22 | **The place switches on** | hook, "everything changed when…" | the set starts in state A in frame 0; a front runs away from the camera on the key verb and leaves state B; the last seconds run it backwards for the loop | candles along a street | frost over a field, shutters opening, desks lighting up, a tide |
| P23 | **Argument in three cuts** | disagreement, versus | wide of both around the object of the fight → close A with bubble → close B with bubble → wide while the object changes | the hour to light candles | two scientists and a jar, two cooks and a pot |
| P24 | **An object of the set is the clock** | hours, waiting, ageing | something that empties, melts, grows or piles up at the pace of the narration; a dial chip only if the exact hour matters | a candle with hours engraved | a bath draining, a beard growing, bread rising |
| P25 | **Split world** | "unos… otros…", before / after | one frame, two halves with their own light, each with its person and pill; the second half switches on at its word | two cities at two hours | rich / poor, with / without sleep |
| P26 | **Running gag** | retention, comments | one small thing with a want, in every set, that pays off at the end | a cat and a dog | a thief, a pigeon, a lost shoe, an intern |
| P27 | **Labels with a tail** | several items at once | chips around the drawing, each tail pointing at its item; never the label on the item | cities on a map | organs, parts of an engine |
