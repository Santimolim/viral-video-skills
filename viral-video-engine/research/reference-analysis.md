# Reference analysis — per-video deconstruction

Method: contact sheet every 2 s (all 13), cut detection (HSV-histogram Bhattacharyya > 0.28 or mean |Δluma| > 0.22),
per-second motion energy, EBU R128 loudness, pause map, pitch (pYIN), word transcripts (R01, R04, R11, R12),
10 fps strips around transitions (R04 2.3–3.5 s, 8.9–10.1 s, 16.4–20 s, 44.2–46.6 s), full-res frames for measurement.

Legend: **[O]** observed in frames, **[M]** measured by script, **[I]** inferred, **[?]** unknown.

---

## Cross-reference findings (the shared grammar)

1. **[O] Identical caption system in all 13**, across 7 different accounts: top-third, centred, word-by-word reveal, past
   words dimmed grey, current word white, 0–1 keyword per phrase wrapped in a blue "design-tool selection box" with two
   round handles. Same font, same size, same position. **[I]** A shared production tool/template is behind all of them
   (R09's caption literally offers "the folder with which you make these videos").
2. **[O] Narration starts on frame 0** — no title card, no logo sting, no silent intro. **[M]** first transcribed word at 0.0 s (R04, R12, R01, R11).
3. **[O] Every shot is a composed illustrated "set" with one hero object**, rendered in a clean stylised-3D look
   (soft global lighting, rounded bevels, no outlines, no photo textures), never stock footage.
4. **[O] Data overlays live in the world**: gold numerals in dark chips, pins with light beams, dashed rulers with pills, staggered card grids, step pills.
5. **[M] Hard cuts are the only transition type detected** (no dissolves found in strips); the moving part is the camera *inside* shots.
6. **[O] Loop endings**: R04, R05, R08, R12 end on (a variant of) the opening set, so a replay feels continuous.
7. **[O] CTA in the last 3–6 s** spoken + captioned: "Envíaselo a…", "Comenta …", "Sígueme…", "Te leo en los comentarios".

---

## R01 — Capacitive touch (Resulta que, 87 s, F1)
- [O] Hero: macro fingertip and stylus over a cross-section of the screen (glass → golden arc "field lines" → RGB LED strip). Tiny letter-spaced labels "CABLES", "CRISTAL", "LANA", "NIÑO CONDUCTOR".
- [O] Recurring hand-holding-phone set (grey knitted glove) as a narrative anchor; lock screen "7:42" UI drawn as illustration.
- [O] Grid zoom: phone → diamond grid of electrodes → 3D tiles with yellow waveforms → numeric readings (85, 100, 81 62 85) — a **continuous dive** across scales.
- [O] Inline emoji icon inside caption ("⚡ electricidad", "🟣 guantes").
- [M] 8 shots, mean 10.9 s (longest shots of the set — the dive is continuous), LUFS −14.1, 6.5 onsets/s (dense delivery 3.5 w/s).
- [O] Ending: in-app DM share UI ("Enviar") mirrors the CTA.

## R02 — Best Colombian cyclist (nicocycling, TikTok, 57 s, F3)
- [O] Three cartoon cyclists with name pills (EGAN/NAIRO/RIGO, each a different colour) on a sunset mountain road; then night stadium podium with spotlights; scoreboard chips "EGAN 1 · NAIRO 0 · RIGO 0" update as the story scores points.
- [O] Number badges "22 años", "110 años" (gold numeral + small unit) — same chip grammar as F1.
- [O] Ending: giant outlined numerals 1 2 3 coloured per character + comment bubbles popping (interactive CTA "Comenta 1, 2 o 3").
- [M] LUFS −21.0 (quieter master), pause floor −62 dBFS (no music bed), 30 pauses ≥ 250 ms.

## R03 — First observatory of the Americas (DichoFácil, 90 s, F1)
- [O] Night globe with city lights; pins "México", "Bogotá" with vertical light beams; arcs between cities with "+35 años" pill.
- [O] Warm wood-desk set (botanical plates, quill, candle) for the historic part; 3D tower with floor-count ruler (1–5) overlay; sundial light beam on floor with "12:00" chip.
- [O] Ending: constellation lines morph into a map outline (line-art reveal).
- [M] 15 shots, mean 6.0 s.

## R04 — San Pedro Mártir sky (DichoFácil, 88 s, F1) — *measured in detail*
- [O] Structure: claim (0–6 s) → question ("¿Qué tiene esta montaña…?" 9.5 s) → "Primero, altura" / "Segundo…" / "Tercero, oscuridad" → "Resultado: 8 de cada 10 noches" → deeper fact (telescope, 1979, mirror) → analogy ("más ancho que una cama matrimonial") → callback to opening dome.
- [M] Cut at 2.77 s lands on the word "uno"; incoming globe shot starts full-bleed and **pulls back ~20 % in 0.6 s** then settles.
- [M] Cut at 9.38 s exactly on the sentence boundary (pause 8.5–9.5 s).
- [O] 16.4–20 s: the altitude ruler — dashed lines with "1.000 m / 1.500 m / 2.000 m" pills, a big gold chip counting 170 → 260 → 1.440 → 2.800 m as camera tilts up the mountain.
- [O] 44.4–46.4 s "Resultado: 8 de cada 10": 10 cards pop in with ~70 ms stagger and slight tilt→settle (spring), then a counter chip "2 de 10 → 5 de 10 → 8 de 10" counts while cards gain gold borders; 2 cards turn to blurred clouds.
- [M] Caption: font ≈ 64–70 px at 1080 w, line pitch 80 px, block centred on x=540, first line baseline ≈ y 385 (20 %); keyword box stroke #2E77EB; dim words ≈ #787D8D; gold numerals ≈ #EFD28C; chip bg ≈ #131A28.
- [M] 2.59 words/s, sentence pauses 0.4–1.0 s, LUFS −14.8, TP −0.1, quiet tonal bed at ≈ −49 dBFS in pauses.

## R05 — Brightest thing is a black hole (DichoFácil, 99 s, F1)
- [O] Accretion disk (warm white/orange streak rings) + black sphere as recurring hero; galaxy, sun with "×40", quasar targeting brackets "ESTRELLA / CUÁSAR" (green/orange corner brackets).
- [O] Analogies as set changes: water drain (cyan, top view), rubbing hands (heat) — everyday object rendered in the same lighting.
- [O] Late section switches to a pink/red nebula background (colour shift = act change).
- [M] Music bed in pauses ≈ −37 dBFS, centroid ≈ 740 Hz (low pad) — the most audible bed among F1.

## R06 — Mexican CubeSats (DichoFácil, 93 s, F1)
- [O] Hero CubeSat (blue solar panels, PCB green) on a cloud-white "lab" floor with bokeh; scale comparisons with real objects (mug, milk carton "1 kg", ruler "10 cm"); exploded view (panels fly off).
- [O] Day-side Earth with clouds, orbital line, "26.909 km/h → 27.000 km/h" chip; volcano (Popocatépetl) top view with smoke trail and dashed path.
- [M] 21 shots, mean 4.4 s (the fastest-cut DichoFácil piece).

## R07 — Large Millimeter Telescope (DichoFácil, 93 s, F1)
- [O] Dish on mountaintop above a cloud sea; size comparisons: soccer pitch under dish ("50 m"), donut on the Moon ("una dona en la Luna"), FAST 500 m dish.
- [O] Wave as glowing gold sine with "1 mm" bracket chip; wireframe globe with interferometry lines (Hawái, Arizona, Chile, Polo Sur, Puebla pins).
- [O] Ending on the dish again (loop).

## R08 — Irazú satellite (DichoFácil, 86 s, F1, forest + space)
- [O] Two sets alternate: teak forest (sensor on trunk, calendar sheet "ENERO/DICIEMBRE", measuring tape chip "10,95 cm") and Earth orbit with flag-faced CubeSat. Flat-cartoon motorbike "cartero" analogy (the only flat 2D set in F1 → analogies may break style).
- [O] Green chips for time ("1 s", "11 s"), gold for quantities ("27.000 km/h", "100 kg de CO2"), white "meses" chips.
- [M] Highest motion energy among DichoFácil (1.5).

## R09 — Mere-exposure effect (Nadjim, 48 s, F4)
- [O] Bright grey studio: white tiled wall, pendant lamp cone of light, table, chair; cards with abstract symbols; thermometers "bueno / malo"; count pills "×1 ×5 ×25"; wall filling with repeated logo; phone music-player UI "2 veces escuchada → 47 veces".
- [M] Only 2 detected cuts in 48 s: one continuous camera choreography (push/dolly) inside one room.
- [O] Brand red (#D8262E-like) is the only saturated colour.

## R10 — Gracián's Oráculo manual (Filosofía de Vencedores, 90 s, F2)
- [O] Candle-lit warm interiors (amber #C98A3A / brown), black silhouettes with gold rim light, gold serif plaques "REGLA 5", "REGLA 144", 3D portrait busts (Gracián, Schopenhauer) with nameplates.
- [O] Night exterior with moon and mountains; glowing blue path trail under walking silhouettes; city of lit windows for "today" (past→present shift).
- [O] Flying-paper burst + counter "289 → 296 reglas" at the end.
- [M] High-centroid ambience in pauses (≈ 4.2 kHz, −41 dBFS) → **[I]** crackle/room tone.

## R11 — Rubik cube in 5 steps (Yicloi Santos, 74 s, F3)
- [O] One centred cube on deep navy radial background for the whole video; it rotates, splits into 3 layers with "capa 1/2/3" pills; grey "unsolved" stickers vs coloured solved stickers.
- [O] Step pill on top of cube (colour-coded per step: teal, orange, blue, yellow, green); move notation chips row below (R U R' U') with the current move highlighted in orange + plain-language subtitle ("derecha al revés").
- [O] "43.252.003.274.489.856.000" huge number with "combinaciones" pill.
- [M] Voice only (pause floor −73 dBFS), 4 shots.

## R12 — Two arrows (Filosofía de Vencedores, 70 s, F2)
- [O] Giant sun disc (#FFE7A8 → orange) behind plum mountain silhouettes, black figure silhouette with warm rim; **neon violet glow** marks the "second arrow" (the self-inflicted one) — colour encodes the concept.
- [O] Second set: night city, full moon, lit windows; modern temptations (phone, burger, shopping bags) pop as flat icons next to the figure.
- [O] Phone chat UI ("Te dejan en visto") as a flat illustrated insert.
- [O] Ends with meditating monk silhouette and sun (loop to the parable).
- [M] 6 cuts, mean shot 10 s, lowest motion (0.31): calm, contemplative pacing; music bed ≈ −35 dBFS, centroid ≈ 670 Hz.

## R13 — Generation ship (La Previa Picks, 52 s, F1 variant)
- [O] Spinning wheel ship in space; fly-through down a corridor (very fast camera, motion energy up to 14); capsule wall grid (blue → red "666" mood shift).
- [O] CTA: stacked choice pills "LAS VENTANAS / LOS MOTORES / LA 666" with icons, labelled "Elige en comentarios".
- [M] 720×1280 30 fps, 16 cuts, mean shot 3.3 s, motion 3.1 (most kinetic reference), music bed −27.5 dBFS (loudest bed), active speech ratio only 0.44.

---

## R14 — Jordan vs LeBron stats duel (CómoSeHace, 62 s, F5 spotlight arena)
- One continuous 3D arena (dark purple, bokeh, hardwood floor, overhead spotlight cones) — only 7 hard cuts; the camera glides/cranes between "stations" and objects morph (ball → hoop → bars).
- 2D vector players (flat shaded, jersey numbers, no faces detail) standing in the 3D arena = "2D characters in a 3D stage".
- Data is physical: glossy red vs gold columns that grow, stacks of numbered coins/discs, rows of trophies, a scoreboard card; big red/gold numerals in dark chips ("30,1 puntos", "6 × MVP").
- Rim/spot lighting does all the work: volumetric beams, floor light pool, specular highlights on balls/trophies, bloom on gold.
- Loop: opens and ends on the giant basketball.

## R15 — "Rey de Copas" trophy count (SIN VAR, 44 s, F5)
- Two hard cuts in 44 s: green sunburst (rotating rays) hall of fame → dark navy spotlight podium → back to green.
- Hero = shield/crest centred, crown drops on it, trophies multiply in a grid around it (count = narration), stars orbit.
- Podium section: single silver cup on a black plinth with gold year plate, light cone from above, dust, flag rising behind.
- Gold chip numerals ("37", "7") and a gold ribbon banner ("REY DE COPAS"). Watermark top-right.

## R16 — Earth with Saturn's rings (Mentes Hipotéticas, 145 s, F1)
- Photoreal Earth (textured sphere, blue atmosphere rim) + stylised ring in a starfield; most transitions are camera moves through one space (9 cuts in 145 s).
- "View from the ground" act switches to FLAT 2D layered landscapes (gradient sky, white-capped mountain silhouettes, savanna tree) with the ring as a bright arc — 2D plates in front of a 3D element.
- Scale inserts: a 3-storey building next to ring rocks with a "10 m" ruler; rocket crossing debris.
- Overlays: gold "1.500 km" chips, blue "8.000 km" chips, small dark caption tags ("invierno en el norte"), source line ("Ilustración", journal name) bottom.

## Differences that matter (do not average them away)
| Axis | F1 Nocturne | F2 Golden parable | F3 Stage object | F4 Bright studio |
|---|---|---|---|---|
| Topics | science, space, geography, tech, history | philosophy, psychology, stories | tutorials, rankings, games | marketing, social psychology |
| Light | night/space, cool blue + gold accents | backlit sun / candle, rim light | single key on deep navy | soft daylight, pendant lamp |
| Mean shot | 4.4–10.9 s | 6.4–10 s | 11–18 s (few cuts, object transforms) | 24 s (one continuous move) |
| Motion energy | 0.7–1.5 (R13: 3.1) | 0.3–0.6 | 0.45–0.63 | 1.5 |
| Bed | quiet pad −37…−50 dBFS | pad/ambience −35…−41 | none | very quiet |


## R17 — what's really in your tinto (Porvenir café de origen, 52 s, F6, brand) ★
Textured semi-real painted objects on warm light: cup on wood, beans floating over caustics, a beetle-bored bean macro,
a pasilla pile, tin + sack on teal tiles, an extruded Colombia map with sacks leaving it, a roaster drum with gauge and
flames, a burnt-rice pot as the analogy, a mug whose shadow shows years, a green-bokeh tasting scene (chocolate,
caramel, cherries floating), the farm + product bag only at the reveal, a top-down grid of cups. Cuts every 3–7 s.
Script: question hook → name the hidden thing → why (export history) → analogy → reframe ending → identity CTA.

## R18 — what each candle colour means (La Otra Mitad del Amén, 62 s, F6) ★
Flat-vector colonial street at night, paper lanterns, wet-floor reflections with glow, only 2 hard cuts: the camera
travels the street. Each candle colour gets a vignette and tints the frame. A cream flash into the faith beat; a small
verse chip. Ends on a wide street full of candles + "¿de qué color va a ser la tuya?".

## R19 — velitas only in Colombia (Curious Dan, 70 s, F6) ★
Navy night palette. Candle street → star-like glows → South America map where Colombia lights up city by city → clock on
the map → St Peter's dome with "1854" plate and crowd with candles → ship crossing the ocean → Guatemala devil bonfire,
Nicaragua Virgin with candies → map with country pills → Bogotá/Medellín "7 DIC · noche" vs Barranquilla waterfront at
dawn "8 DIC · madrugada" → map flashes twice → comment bubbles over Latin America → calendar pages 7 vs 8 → back to the
street + creator badge at "sígueme".

## R20 — magnitude-10 earthquake (Mentes Hipotéticas, 98 s, F1) ★
Four recurring sets: Earth globe on stars (fault glowing, km chips, 1/3-of-the-world arc, wave rings 4 h → 22 h,
"bell" vibration rings, Japan trench 3.000 km / "1 vez cada 10.000 años"), a seismograph drum (9,5 + 0,5 chips,
grid of ×32 glowing dots, ×5 / ×6 Chile), a cut-away fault block (labelled plates, spring load, glowing rupture line),
and a sunset seaside city (stopwatch 00:11 → 60:00, swaying towers, liquefaction tipping buildings, wave with floor
ruler 6 → 14). Ends on the globe with "¿Qué otra catástrofe quieres ver?".
