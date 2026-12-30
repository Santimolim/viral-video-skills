# kit3d — the three.js stage engine (default look since 2026-12)

`assets/studio-template/src/kit3d/` (copied into the studio by `init-studio`; the live copy is `studio/src/kit3d/`).
Extracted from objetos-calle (Stage, painters), sin-luna (lit planets) and lambada (dolls, world3d, alive layer).
**A new video never imports from another video's folder**: copy `_starter-3d` (`vve.py new SLUG --style 3d`).

## Files
| file | what | key exports |
|---|---|---|
| `Scene3D.tsx` | the scene component factory: composer Render → Sanitize → DOF → HUD layer → Smear → Bloom → Grade, alive layer, caption scrim | `makeScene3D({timing, build, look})`, `Built`, `Look` |
| `stage.ts` | the per-shot scene graph | `Stage` (`card`, `flat`, `hud`, `skyCard`, `glow`, `shadow`, `lamp`, `addDust`, `addBokeh`), `path(keys, f)`, `applyCam`, easings `glide/easeOut/backOut/ramp` |
| `timing.ts` | word-anchored timing | `makeTiming(words, SHOT_START)` → `shotT0`, `shotLen`, `fAt(id, wordIdx)`, `find(text)` |
| `post.ts` | grade + NaN guard | `Grade` (exact sRGB transfer, S-curve, falloff, soft shoulder, tinted floor), `Sanitize`, `MOODS` |
| `live.ts` | music + light | `setHits(beats)`, `pulse(t)`, `hitCount`, `beam/aimBeam/setBeam`, `Smear` |
| `gauges.ts` | favourites' info pieces (P16–P21) | `pillCanvas`, `countChip`, `stopwatch`, `dotGrid`, `glowPoints`, `rulerCanvas`, `liveTex` |
| `figure.ts` | **people (default)**: Canvas2D illustrated characters, redrawn every frame, standing in the 3D set as cards | `Figure(S, spec, heightM, {x,z,y,flip,seed,back,held,shadow})` → `.draw(f, pose, light)`; `act.*` (stand, walk, run, candle, shield, lift, point, shrug, cheer, dance, sit, pray), `mixPose`, `figSprite` (static crowds) |
| `town.ts` | detailed Colombian colonial town at night: only for a story that happens there (`cat`, `dog`, `warmLight`, `cobbles` serve anywhere) | `buildHouse` + `HOUSES` (painted facades + emissive map + relief), `cobbles`, `sidewalk`, `wire`, `lanternString`, `candleField` (hundreds, instanced), `heroFlame`, `warmLight`, `cat`, `dog`, `prop` |
| `places.ts` | **places for any story (start here with `director.ts`)**: light presets, grounds, horizons, rooms, props | `LIGHT`, `world`, `shotLight`, `ground`, `outdoor`, `room`, `plinth`, `things` |
| `director.ts` | **directing helpers**: setups, overlays, people, crowds, fire, rockets; `street` is ONE example place (Colombia, night) | `cuts`, `push`, `FRAME.full/waist/kid`, `crispLook`, `BLOOM`, `pop`, `out`, `hudCard`, `pill`, `say`, `card`, `backdrop`, `person`, `crowd`, `sprites`, `dome` + `SKY`, `mountains`, `hillLights`, `fire`, `rockets`, `street` |
| `framing.ts` | the probe behind `vve.py framing` (runs only with `REMOTION_FRAMING=1`, never changes the picture) | `SAFE`, `CutCam` |
| `doll.ts` | articulated glossy dolls with faces (**the user finds them ugly and generic: objects/toys only, not people**) | `Doll(outfit, height, seed)`, `pose.*` (idle, dance, sad, sit, cheer, surprise, listen, point, crouch, worried, charango, flute, drum), `d.blend(a, b, k)` |
| `world3d.ts` | lit 3D props & places | `rig`, `floor`, `house`, `bulbString`, `palm3d`, `map3d/route3d/pin3d`, `seaPlane`, `andesTerrain`, `desk`, `confetti`, `pulseRing`, `signpost` … |
| `planets.ts` | space | `litMat`, `earth()`, `moon()`, `spaceSky`, `sunBall`, `corona`, sea/sand/reef textures, spot cone/pool |
| `painters.ts`, `scenery.ts`, `props2d.ts`, `character2d.ts` | Canvas2D painted cards | skies (`duskSky`, `nightSky`), `hill`, `sunDisc`, house rows, lamps, maps (`saMap`, `mapProj`), furniture, silhouettes, neon icons |

## A video = three files
```
src/videos/SLUG/shots.ts    makeTiming(words, SHOT_START) · LOOK per shot · SHOTS[id](S, n, id) => Built
src/videos/SLUG/scenes.tsx  export const SCENES = { Name: makeScene3D({ timing: T, build: buildShot, look: LOOK }) }
src/videos/SLUG/storyboard.json  scenes [{ from: "wN", component: "Name", props: { shot: k }, events: ["wA", "wB"] }]
```
`Built` = `{ cam(f), tick?(f), mood, energy?(f), expo?(f), fog?, env?, grade? }`. `mood` picks the grade's shadow tint
and floor colour (`night`, `space`, `warm`, `dusk`, `dawn`, `map`, `candle`). `Look` = `{ energy, rim: [colA, colB, k],
dof: [bokeh, sharpRange m, focus | null], whipIn?, whipOut? }`.

## Rules learned (each cost a render)
- **Everything is a pure function of the frame.** Remotion renders frames out of order in many tabs: no accumulated
  state, seeds depend on the shot id (`new Doll(o, h, id * 100 + i)`), integrate angles with a loop over frames.
- **Frame maths for 9:16:** at vertical fov 40° the horizontal half-angle is only ~11.6°. A subject 2.6 m away must sit
  within ±0.5 m of the camera axis or it is cut by the frame edge. Compose vertically (Sun above, Earth below).
- **Keep the caption band (y 15–28 %) dark:** suns, skies and glows go below y 0.32 or behind the scrim; the QA flags
  bright caption bands, `style_match` reports `caption_luma`.
- **Painted hill/landscape cards:** a `hill()` card is ~0.34 × its width tall and the crest sits 480/700 of the card
  above its base — place `y = crest − 0.234·w` or the card covers the sky and the sun (luz-del-sol round 1).
- **Fog washes additive cards:** set `material.fog = false` on sun discs and labels in fogged shots.
- **Chips**: `countChip` sizes itself to the final value; on screen use `hud: true` (sx, sy in frame fractions,
  sy ≥ 0.335 or 0.74 when a head is there); world-placed chips get cut by the narrow 9:16 frustum.
- **Glow colours:** additive white-yellow cores turn lime under the grade's saturation → tint suns `#ffe2c0` and lower
  `grade.sat` (~1.15) in space shots.
- **Dolls:** `pop3(obj, …)` overwrites scale — pass the object's real scale (a doll of height h has scale h/1.7);
  turntable label angle 0 = upright to a +z camera.
- **Never skip `Sanitize` before bloom** (one NaN pixel → half-frame black block).
- **The grade must use the exact sRGB curve** (`toSRGB`/`toLin` in post.ts). The old `pow(1/2.2)…pow(2.2)` round
  trip crushed every shadow to pure black (black_pct 26–47 % vs refs ~2 %). Videos made before 2026-12-28
  (objetos-calle, sin-luna, lambada) still carry the old grade in their own folders.

## Look targets (measured, `research/reference-metrics.json`, favourites R16–R20)
luma p5 0.031–0.069 · p50 0.126–0.278 · p95 0.66–0.74 · black ≤ 2.3 % · HSV sat 0.46–0.65 · 0.40–0.58 visible changes/s ·
7–24 big jumps/min · −14.2 LUFS. Check with `vve.py style SLUG` after every render.

## Lessons about light and small props (from a night video)
- The highlight roll-off must be monotonic (see post.ts): hot things go white-gold, never grey.
- Pieces that belong to that one story (rebuild your own; look at the technique only): `candles` (instanced wax + flame + halo + floor
  pool, hundreds at once), `candleClock` (melting hour gauge), `flame`, `dome` (animated gradient sky + stars), `street`/`casa`
  (colonial street), `farol`, `calendar`, `virgin`, `ship`, `sea`, `bonfire`, `hourDial`, `inHand` (prop that follows a doll hand).
- Frame check for every shot: no flame, pill or dial over a face; no white wall or bunting behind the caption (`scrim: 1.45` helps).
- Random city lights need `rng`, not `(i * k) % n` (it draws visible diagonals).

## Illustrated cast + dense sets (velitas v2, 2026-12-28)
The user on v1 (glossy ball-joint dolls, plain boxes, strong blur): "los personajes se ven feos, el 3D está muy mal hecho,
faltan detallitos tipo easter eggs, se ve muy genérico y suave". v1 scored 88 % on `style_match`: those metrics see light,
colour and pace, **not drawing quality**. What replaced it:
- **People are drawings, sets are 3D.** Clothes with drape, shaped hair, brows/eyes/mouth, a real garment per person
  (whatever is specific to THAT person, place and time). No outlines, no ball joints, no shared mannequin body.
- **Light the drawing:** albedo × (dark ambient + warm pools at the flames), then a crisp 4 px INNER rim. Thicker reads as a
  double edge. If skin goes muddy raise the ambient, never the rim.
- **Cards:** alphaTest 0.3 + depthWrite; `mirror` in the spec keeps shirt numbers and text readable on flipped cards.
  Skirts look bad seated: seat people in trousers. `candle` = one hand out; `shield` (two hands) only in close-ups.
- **Crisp:** DOF off (`dof: [0, 5, null]`), `bloom: { k: 0.62, thr: 0.95, radius: 0.55 }` in `makeScene3D`. Blur everywhere
  reads as "suave". Use DOF only for a macro insert.
- **If it is night, night is dark and the lights are the subject:** deep sky, 2–3 hues, wet-floor streaks under every flame, tiny far lights for scale.
- **Hard cuts inside a long shot** (wide → face → hands) instead of one slow drift.
- **Density:** each set needs a foreground, a middle and a far layer, plus wear and use: signs, grilles, pots, wires, tiles.
- **Framing at fov 40–42 (9:16):** full-body adult ≈ camera z 5.2–5.9; pair waist-up ≈ 3.4–3.8; keep people within x ±0.6 at z 0.
  Look-at y ≈ 1.1–1.45 puts the head at y 30–35 % and leaves the caption band clear.
- **Living sets** (what `town.ts` has for a Colombian street; paint the equivalent for your place)**:** `shopInside` (shopkeeper, goods, "HOY NO FÍO, MAÑANA SÍ"), posters, `plasticChair`, `bike`, `crate`, `stool`,
  `bigPlant`, `lightPole`, `football`, `decal(manhole)`. `buildHouse(…, { hd: true })` for houses seen in close-up; `sign: ""` when the
  sign would sit behind the caption. `cat`/`dog` are painted at 2× with fur, collar and rim light.
- `Look.whip` (default 0.6 rad): use ~0.28, a big whip shows an empty set for its first frames.

## Directing with director.ts (velitas v3, 2026-12-29)
`vve.py new SLUG --style 3d` copies a NEUTRAL skeleton: `world.md` to fill, `cast.ts` with two placeholder people, a place that changes, a
two-person shot with cuts inside, a gauge, a loop. Replace the place, the light, the people and the objects (`creative/world-design.md`).
```ts
cam: cuts([[0, push([0.2,1.2,6], [0,1.25,0], 40, [0,1.2,5.8], fB)], [fB, push(…)], [fC, push(…)]])   // the probe reads the cut frames
const a = person(S, CAST.girl, 1.14, -0.1, 0.6, { name: "girl", candle: "#ffd23f", sc: 1.35 });      // a.go(f, act.candle(f), 1)
bubble(f, fB, fC, true);                                                                              // hard: full size until the cut
S.track(card(S, "calendar", …), "calendar");                                                          // must stay readable
```
Lessons that cost a render:
- **`fAt` cuts can come 4–7 frames early** when a setup would be too short for its bubble (J-cut): 0.6 s of full-size text minimum.
- **Flames over people:** `candleField(…, { order: 1600 })` when the candles stand in front of characters. Points are drawn at 900 and
  people at 1000+, so without it the wax shows and the flame does not.
- **Things that fall or fly** (candy, confetti, sparks) go BEHIND the faces (`renderOrder` under 1000 and a z behind them).
- **Texture cache keys must hold every option** that changes the painting (sign, keeper, size) or the old picture shows as a ghost.
- **Background people:** put them in the gaps between the front heads, never on the same camera ray (x/distance must differ by ≥ 0.05).
- **A map that names a country:** nothing on top of that country at that word (compass, ship, houses come later or beside it).
- Hide whoever is not in a setup (`F.card.visible = …`, candle strength 0) instead of hoping the edge hides them.
- **Slightly more detail in the background life** (dog, cat, shops, pavement) is what the user asked for once the people worked:
  fur strokes, collar and bell, goods on shelves, posters with a joke. Paint at 2× whatever fills more than 8 % of the frame.

## Places and wardrobe for any story (`places.ts`, `figure.ts`, 2026-12-29)
```ts
const L = world(S, "day", { key: "#fff0d0" });                        // sky, sun, fog AND how people are lit (S.people)
outdoor(S, L, { ground: "sand", far: "ruins", seed: 4 });             // or room(S, L, { floor: "tile", dress: ["board", "shelf"], board: ["pH 7"] })
things(S, L, [["column", -1.9, -2.5, 2.6], ["barrel", 1.7, -1.2, 0.8, { col: "#7a4a2a" }]]);
const v = person(S, CAST.vet, 1.64, -0.3, 0.2, { name: "vet", sc: 1.3 });
return { ...shotLight(L), tick: …, cam: cuts([…]) };
```
- grounds: grass, sand, snow, stone, asphalt, earth, wood, tile, marble · horizons: city, hills, mountains, forest, desert, sea, village,
  ruins, factory, none · light: night, dusk, day, dawn, indoor, cold.
- tops: also tee, hoodie, suit, labcoat, toga, parka, vest · hats: cap, hardhat, chef, crown, laurel, tophat, hijab, helmet · `print`, `trims`.
- not in the list? `wear: { torso, over, head }` paints any garment and `held: { R: { kind: "paint", draw: (g, f) => … } }` any object.
- `room(…).close(v)` hides board, clock and pictures in close-ups, where they would sit behind the captions.
- The sky top is deep in every preset because the captions live there: keep that when you override `sky`.
- Tested on five unrelated worlds (`studio/src/videos/test-mundos`): lab, Rome, city at dusk, snow, kitchen. Placeholders only: a real video
  still needs its own five painted objects, or it looks generic.

## Transparent, granular and hot things (technique only, 2026-12-29)
- **See-through scan of any object** (cup, suitcase, engine, body): two copies of the same lathe/mesh, the solid one with `clippingPlanes: [keep]`,
  the glowing Fresnel edge copy with `[open]`, both planes at the scan height, a bright ring on the line. `Scene3D` enables local clipping.
  Stop the plane 3 mm under the base: exactly at the base the bottom flickers (z-fighting). Drop the flat bottom from the glowing copy.
- **Many small solids** (beans, coins, seeds, pills): one `InstancedMesh` with vertex colours, `frustumCulled = false`, tint per instance. One hero
  copy with the detailed geometry in close-ups. In a drum use nested radii and speeds, or they line up as a ring.
- **Character inside a solid**: `depthTest = false`, renderOrder over the filling, colour × 1.3, or it disappears.
- **Steam and smoke**: 3 soft cards with fog off and rising phase; never a thin line in front of a face (it reads as a scar).
- **"Shhh"**: `hR: [-0.38, -0.04], kR: "point", aR: 0, bR: 1` (elbow down). With the elbow up the forearm hides the face, and a raised finger
  beside the face can be read as a rude gesture. Check every hand pose at full size.
- **Tail**: the 4th argument of `makeTiming` must equal `meta.tail` (`validate` warns).

## Table-top close-ups: `kit3d/tabletop.ts` (technique only, 2026-12-29)
Import it from the file (not from the index): `slab, woodMat, studioEnv, macroShadow, layPile, occlude, fbm`.
- `slab(S, w, h, d, at, [light, dark])`: wood whose grain is measured in metres, so a thin edge is not a squeezed copy of the top.
- `macroShadow(L.sun, at, from, half)` inside `tick`: 0.8 for a macro, 2.6 for people at a table, 7 for a full set. The default 14 m shadow map
  gives small things no contact shadow, and they look pasted.
- `layPile(...)` returns seats (position, rotation, size, `k`). Multiply the tint of each instance by `k`: covered pieces go dark and the pile stops
  looking like flat pebbles. Small long pieces (rice, seeds) on a wall need `rotation.set(angle, -a, tilt, "YXZ")`; with XYZ they show their round ends.
- `studioEnv()` as `envMap` on glossy or metal materials only.
- **A thing that goes in a painted container** (tin, sack mouth): the pile sits 5 cm behind the card and below its rim; in an open painted mouth it sits
  2 to 4 cm in front, at the height of the ellipse. Check it at full size: "floating above the rim" is the usual mistake.
- **Decal on a curved body** (label, tape): 4 to 7 mm over the surface. 1.5 mm is eaten by the facets of the mesh and half the word disappears.
- **A half shell** (scoop, trough, bowl): render one still before animating; the open side is easy to get backwards.
- **Colour bands say what it is**: the same burnt rice read as a chocolate cake until the lower half was cream-coloured rice.
- **Day scenes**: sky top no darker than about `#2c86a6`, `grade.fall` 0.92 to 0.95, and `scrim` per shot (`{ 2: 0.5, 10: 0.45 }`). With the full scrim a noon sky
  turns grey-navy and reads as night.
- **One mutable grade per shot**: `const G = grade()`, return `grade: G`, change `G.fall` or `G.sat` in `tick` on the word that changes the mood.

## Painted materials for models and miniatures: `kit3d/materials.ts` (technique only, 2026-12-29)
Import from the file. Everything is painted per pixel once and cached; UVs are in metres so nothing is stretched.
- `seaMat(w, d)` + `foamAt(x, z, d, w, f)`: water grid with vertex colours. 220 x 160 cells costs about 70 ms a frame and reads as water; 110 x 80 reads as plastic.
- `sandMat(w, d)`, `sand(g, k)`: beach, and a cut through the grains (k = how much water). `ground` + `groundUV`: grass with a strip of bare earth.
- `rockMat(cols, seed)` + `splitTop(extrudeGeometry)`: layered rock on the cut faces and another material on whatever looks up.
- `facadeMat(col, seed, nx, ny, lit)`: storeys, blinds, balconies, shops, and windows that emit. `steel()`, `metalEnv()`, `turned()`: metal needs something bright to mirror.
- `cloth(top, mid, bottom, seed, stars, sun)`: a painted sky on a hanging cloth, for stories told with scale models.
Lessons of the same video:
- **Unlit faces burn.** A dial, a clock or a document on `MeshBasicMaterial` ignores the room light: multiply its colour by about 0.6 with a warm tint, and
  lower it further for 10 frames when something else on it must shine.
- **`x ** 1.4` with x slightly under 0 is NaN**, and one NaN vertex colour turns a third of the picture black (bloom spreads it). Clamp before every power.
  Curves (`CatmullRomCurve3`) overshoot below 0 even when all their points are positive.
- **A direction taken from a value that changes sign** (which way a tower falls = sign of its sway) makes the object jump from one side to the other. Fix the side.
- **A tool that works by itself looks like a bug.** Draw the hand (a fist card at the handle, forearm leaving the frame) in every close-up of a tool.
- **`countChip` eases out.** When a model fills at a steady rate next to it, remap the time with `a + d * (1 - cbrt(1 - (f - a) / d))`, so both show the same number.
- **Models in front of people:** put the tall pieces in the gaps between the heads and let the person lean WITH the sway, not against it. The framing probe
  tracks people, gauges and cards, not every prop: buildings over a face are only seen by looking.
- **Desk with two people and an instrument in the middle:** instrument radius up to 0.25, people at +-0.5, camera at 4.2 m with fov 40.
