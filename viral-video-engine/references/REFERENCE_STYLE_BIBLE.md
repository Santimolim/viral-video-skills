# REFERENCE STYLE BIBLE — "Illustrated Explainer Reel"

The permanent visual knowledge base of VIRAL VIDEO ENGINE. Built from 13 reference reels (inventory:
`../research/reference-inventory.md`; raw measurements: `../research/motion-and-audio-analysis.md`;
per-video notes: `../research/reference-analysis.md`). Tags: **[O]** observed · **[M]** measured · **[I]** inferred · **[?]** unknown.

> Originality rule: we reproduce the *grammar* (layout, timing, hierarchy, motion behaviour), never the references'
> scripts, characters, compositions, logos or watermarks. Every video gets its own story, sets and objects.

---

## 0b. Addendum — batch 3, the user's FAVOURITES (R16 ★, R17–R20 ★, added 2026-12-13)
The user called these "los que más me gustan". When a choice is in doubt, these win over every older rule.
Links: `REFERENCE_LINKS.md`. Evidence: contact sheets every 1.5 s, cut detection, whisper transcripts, loudness and luma.

Measured (same 1 fps 108×192 method; HSV saturation median, so this is not the batch-2 chroma number):
| | luma med / p10 | sat med | cuts | LUFS / peak | words/s |
|---|---|---|---|---|---|
| R17 coffee | 0.27 / 0.10 | 0.70 | 10 in 52 s | −14.2 / −0.8 | 3.17 |
| R18 candle colours | 0.27 / 0.05 | 0.42 | 2 in 62 s | −14.1 / −1.4 | 2.83 |
| R19 velitas map | 0.13 / 0.04 | 0.65 | 13 in 70 s | −14.2 / −0.2 | 3.10 |
| R20 magnitude 10 | 0.15 / 0.05 | 0.55 | 6 in 98 s | −14.3 / −0.5 | 2.75 |
| (R16 rings) | 0.12 / 0.06 | 0.59 | 9 in 145 s | −14.2 | — |
| our Lambada v5 | 0.27 / 0.06 | 0.56 | — | −14.1 | — |

What they share (the reasons they are favourites):
1. **Few sets, many states.** Each video has 3–5 hero sets that are revisited and changed, never thrown away. R20 = a globe,
   a seismograph drum, a cut-away fault block and a seaside city, each coming back with a new state. R19 = a candle
   street, a map of Colombia, St Peter's dome, a ship and a Caribbean waterfront. The viewer learns the set once, then
   watches it change. A new set appears only for a new idea.
2. **Light IS the information.** On dark navy, the meaning glows. Candles fill a map city by city (R19), a fault line
   burns orange as it "breaks" (R20), a grid of 32 glowing dots *is* "32 times more energy", ring waves pulse across the
   globe. Light is not decoration: it switches on when the narration names something. (This is the fix for "muerto".)
3. **Every number is a physical gauge in the set.** Clock on the map (time of lighting), stopwatch 00:11 → 60:00 over the
   city (an hour of shaking), a floor ruler on a building 6 → 14 floors (wave height), a km chip counting 1.000 → 14.000
   along the fault, "1/3 de la vuelta al mundo" as an arc around the globe, a "1854" gold plate on the building, day
   chips "7 DIC · noche" vs "8 DIC · madrugada". Small dark pill with a big orange/gold number + a small unit word.
4. **One drawable metaphor per sentence.** Burnt rice pot = over-roasted coffee (R17), skyscrapers swaying like grass,
   buildings tipping over whole on liquefied sand, the planet ringing like a bell (R20), a ship crossing the ocean = "the
   news crossed the ocean" (R19). If a sentence has no picture, the script is rewritten, not the shot.
5. **Lists become a row of vignettes with one colour each.** R18: each candle colour gets its own little scene (family,
   old man with a plant, a table with bread, a man at a blue door) and the screen takes that candle's colour.
   R19: each country gets its own scene (devil bonfire, Virgin with candies and crowd, coloured houses at dawn).
6. **Places are labelled on the object.** Small pills sitting on the map/scene ("Medellín", "Bogotá", "Quimbaya, Quindío",
   "Barranquilla", "Placa del océano", "Continente"). Local identity is a hook: the viewer looks for *their* city.
7. **Rich, saturated illustration.** Textured painted objects (R17 beans, burlap sacks, tin, roaster with gauge and
   flames; green bokeh tasting scene), coloured colonial facades, paper lanterns, wet-floor reflections, photoreal-ish
   Earth with clouds. Saturation median 0.55–0.70: colourful, never grey. Warm light against cool night.
8. **Cuts land on sentences, states change every 1.5–3 s.** 2–13 cuts per video, but inside a shot something changes
   on almost every stressed word (a city lights up, a chip counts, a label pops, a wave ring expands). R18 has only
   2 cuts in 62 s: one moving street carries it.
9. **Loop and identity CTA.** R17–R19 end on "Envíaselo a quien…" (a specific person: whoever drinks tinto without
   asking, whoever lights candles with you, that friend who always lights them late); all four ask a comment question
   ("¿de qué color va a ser la tuya?", "¿de qué país eres?"; R20 only asks: "¿Qué otra catástrofe quieres ver? Dímelo
   en comentarios."). Corrected 2026-12-28 after the linter test on the R20 transcript. Comment bubbles pop over the
   map for "cuéntame de qué país eres" (R19). The last shot returns to the first set.
10. **Hook = "¿Sabías/Sabes que…?" or "¿Qué pasaría si…?" + a twist in the 2nd sentence** ("Y ni los colombianos se
    ponen de acuerdo…", "Nunca ha pasado."). Ending reframes the hook ("no es que el tinto sea amargo, es que te
    estaba escondiendo algo"; "no es imposible, es que la Tierra casi nunca se rompe tan a lo grande").
11. **Brand reels work in the same grammar** (R17): the product appears only in the reveal beat ("así es el de nuestra
    finca…") as one shot among the others, and the bag is never the hook.

Captions in these references: top third, white, bold keyword and a thin outlined box on one word. **The user dislikes
boxed keywords in our videos** (2026-12-12): keep our `mode: "color"` caption (coloured keyword with glow, no box).

How to apply in a new video (storyboard checklist):
- [ ] List the 3–5 hero sets first; for every sentence write which set and which *state change* it gets.
- [ ] For every number: which gauge/counter object shows it, and where it sits in the set.
- [ ] Which light turns on when (light cues on stressed words, synced to the alive layer of `animation/motion-system.md`).
- [ ] One colour per list item; place labels on the object for every place name.
- [ ] Last shot = first set; CTA names a specific person + one comment question.

## 0c. How the user wants it DRAWN (approved on velitas v3, 2026-12-29) — valid for any story
Their words: "me gustó mucho, de verdad mucho, lo de los personajes, están mucho mejores, las profundidades". And right after:
"tiene que ser global, no siempre será la misma historia ni los mismos personajes". So the table below is the METHOD; the velitas street,
candles, night, cat, dog and people are ONE result of it and are not reused. World and cast: `creative/world-design.md`.
| Keep in every video (how) | Decide again in every video (what) |
|---|---|
| People = flat illustrated figures (`figure.ts`): big readable eyes, key light on the face, thin rim on the other side | who they are, clothes, era, skin, hair, what they hold |
| Each person has a job in the line (argues, sleeps, points, runs late) | the relationship between them |
| Real 3D depth: near, middle and far layer, sharp, floor that receives the light | the place: street, lab, farm, kitchen, space |
| One light source the eye understands, and it changes with the story | hour and colour of the light: day is as valid as night |
| 3 hues + 1 accent (fewer than you want; R19 still wins here) | which ones |
| Signs of life at three distances; animals and props drawn with material detail (fur, seams, wear) | which animals or objects, if any |
| Setups with intent (wide → face → object), slow push, 1–4° of roll that settles, cuts on words | the order the story needs |
| Compose for x 65–950, y 250–1480 before decorating (`vve.py framing`) | — |

Still below the references: R19 is calmer (10 hard cuts vs our 30+), uses fewer hues and brings back ONE map. Next video: cut less.

## 0. Addendum — batch 2 (R14–R16, added 2026-12-06)
Measured: luma median 0.11–0.14 (p10 0.02–0.06), saturation 0.14–0.16, 60 fps, LUFS −14.1…−14.3 — the same dark,
low-key envelope as batch 1. New lessons (they override older defaults when the topic fits):
1. **Fewer hard cuts, one continuous space.** 2–9 cuts per video (avg shot 9–22 s); scene changes are camera glides,
   cranes and object morphs inside ONE lit 3D stage. Cut only on act changes.
2. **Glossy rendered hero objects** (balls, trophies, columns, globe): real specular highlights, bloom on gold, volumetric
   spot cones, floor light pools, bokeh/star backgrounds. Not flat-painted props.
3. **2D in 3D, done right:** flat vector characters or flat layered landscapes (R14 players, R16 mountains) are placed in
   or in front of a lit 3D stage; the 3D objects and the light carry the depth.
4. **Data is physical:** numbers become things that grow/stack/multiply (columns, coin stacks, trophy grids) + big
   gold/red numerals in dark chips; counts on screen match the narration.
5. **Sunburst / spotlight backdrops** (R15 rotating green rays; R14 overhead cones) as the "set" for a centred hero.

## 1. Executive visual analysis
The references are **narrated micro-documentaries** (48–99 s, Spanish) built as a chain of **illustrated stylised-3D
sets**, each holding **one hero object**, filmed by a **camera that never stops moving**, cut **hard on sentence or word
boundaries**, and annotated by **in-world data overlays** (gold numerals in dark chips, light-beam pins, dashed rulers,
staggered cards). On top sits a **signature karaoke caption**: top third, centred, word-by-word, past words grey, current
word white, one keyword per phrase boxed with a blue "selection box" with round handles. The voice starts on frame 0;
the ending loops back to the opening set and asks for a share/comment.

What makes it recognisable (fingerprint, in priority order):
1. The caption system (§5) — identical in 13/13.
2. Dark, low-key, saturated-accent sets with one glowing focal object (§4, §6) — 12/13.
3. Gold-number chips and pill labels as the only UI (§7) — 11/13.
4. Constant slow camera + hard cuts + overlay beats every ~1.5 s (§9–§11).
5. Claim → question → numbered reasons → number payoff → twist → loop + CTA (§14–§16).

## 2. Common characteristics (13/13 unless noted)
- 9:16, 1080×1920 (R13 720×1280), 60 fps (R09, R13 30 fps). [M]
- Narration from 0.0 s; 2.6–3.5 words/s; LUFS ≈ −14.5. [M]
- No stock footage, no live action, no faces of real narrators, no on-screen presenter. [O]
- No title card, no lower-third branding, no progress bar. [O]
- Captions always present and always the same style. [O]
- Every scene is illustrated specifically for the sentence it accompanies (literal + metaphorical visuals). [O]

## 3. Style families (do not merge them)
| Family | Refs | Use for | Profile |
|---|---|---|---|
| **F1 Nocturne** | R01, R03, R04, R05, R06, R07, R08, R13 | science, space, geography, technology, history-of-science, "how does X work" | `styles/F1-nocturne.md` |
| **F2 Golden parable** | R10, R12 | philosophy, psychology, emotions, life lessons, historical stories | `styles/F2-golden-parable.md` |
| **F3 Stage object** | R02, R11 | tutorials, step-by-step, rankings/versus, quizzes | `styles/F3-stage-object.md` |
| **F4 Bright studio** | R09 | marketing, social psychology, branding, "experiments" | `styles/F4-bright-studio.md` |
| **F5 Spotlight arena** | R14, R15 | sports, rankings, versus, records, "why X is the best", counts | `styles/F5-spotlight-arena.md` |

F1 also includes **R16** (photoreal globe + flat 2D landscape plates).

Family switches inside one video are allowed only as **act changes** (R10 interior → night city; R12 sunset → night
city; R05 space → pink nebula) — at most 2 sets families per video, each held ≥ 2 shots.

## 4. Composition rules
1. **Caption zone is sacred**: y 15–27 % of height holds only the caption; keep hero objects' important detail below 30 %. [M] caption baseline ≈ 20 % (R04 full-res).
2. **One hero, centre-weighted**: hero object occupies 35–70 % of frame width, centred or on the vertical centre line ±10 %. [O] all sheets.
3. **Lower 25 % is ground/context**: terrain, desk, floor, cloud sea, city — rarely data. [O]
4. **Data overlays orbit the hero** at 30–75 % height; numbers are big (chip numeral ≈ 100–120 px at 1080 w) and placed beside or below the hero, never over its focal point. [M] R04 chip 1.440 m ≈ 410×130 px.
5. **Negative space = background atmosphere** (stars, haze, bokeh, sky gradient), never empty flat colour. [O]
6. **Depth in 3 layers**: background atmosphere → hero set → overlays; overlays are flat-shaded UI, sets are lit. [O]
7. Bottom 12 % safe for platform UI: no essential text below y 88 %. [I] platform convention; refs comply.

## 5. Typography rules (the caption system)
| Property | Value | Evidence |
|---|---|---|
| Typeface | geometric humanist sans, round "o", double-storey "a" → **Figtree** (OFL) as stand-in | [O] crops R04/R05/R11/R01 |
| Size | 64–70 px at 1080 w (default 66) | [M] digits 50 px tall, R04 18.05 s |
| Weight | semibold 600 for every word (colour, not weight, carries state) | [O] |
| Line pitch | ≈ 80 px (1.2) | [M] |
| Block | centred on x = 540, max width ≈ 640 px (59 % of width) → 2 lines max, ≈ 16–24 chars/line | [M] "California, sube" = 520 px |
| Position | first baseline ≈ y 20 %; block top ≈ 17 % | [M] |
| Reveal | each word appears at its spoken onset (fade + slight blur-in, ≈ 0.1 s); unrevealed words reserve their layout slot (line already centred for the full chunk) | [O] R04 18.05 s "2.800" sits at final position |
| Active word | white #FFFFFF | [M] |
| Past words | grey ≈ #787D8D (≈ 50 % white over dark bg) | [M] |
| Keyword | 0–1 per chunk; stays white; blue selection box: stroke #2E77EB 3 px, radius 6 px, fill dark-blue ≈ 45 % alpha, padding ≈ 6×2 px, round handles (r ≈ 7 px, #3B82F6 fill + white ring) on top-left and bottom-right corners; appears ≈ 0.1 s after the word | [M]/[O] |
| Inline icon | optional emoji/icon before a keyword (⚡ electricidad) | [O] R01 |
| Chunking | 1–7 words; break at punctuation and breath pauses; numbers and "X de Y" stay together | [O] |
| Chunk exit | whole chunk blurs + fades ≈ 0.1 s when the next chunk's first word starts | [M] |
| Shadow | soft dark shadow for legibility only; no outline, no background box | [O] |

Keyword choice: the noun/number that carries the sentence's new information ("cuatro", "trillones", "8", "electricidad", "monjes", "disparaste"). Never articles, never verbs of saying.

Other text tiers:
- **Chip numerals**: heavy 800, gold gradient #F8D898 → #E9C474 (≈ #EFD28C median) [M]; unit 35–40 % of numeral size, same gold or white.
- **Pills/labels**: 600, 30–36 px, white on dark translucent pill with 1.5 px light border. [O]
- **Tech labels**: tiny uppercase, letter-spacing ≈ 0.18 em, 18–22 px, white 85 %, no background ("CABLES", "LANA"). [O] R01
- **Plaques** (F2 history): gold serif uppercase on dark-gold plate ("REGLA 5"). [O] R10

## 6. Colour system
Shared constants (all families):
- Caption: white / grey #787D8D / keyword blue #2E77EB. [M]
- Gold accent (numbers, highlights, "good"): #EFD28C (range #E9C474–#F8D898). [M]
- Chip background: #131A28 at ~85 % opacity + border rgba(255,255,255,0.14). [M]
- Accents are **light sources**: glows, beams, city lights, sun — saturated colour appears as emitted light, rarely as paint. [O]
- Concept colour coding: one hue = one concept for the whole video (R12 violet = self-inflicted arrow; R02 per-rider colours; R11 per-step colours; R05 green = star, orange = quasar). [O]

Family palettes → see each `styles/*.md`. Contrast: caption zone background luminance must stay ≤ 35 % (dark families) so white text reads; F4 (bright) darkens the caption zone with a soft top gradient. [M] F4 R09 top area ≈ light grey → [I] text legibility relies on shadow.

## 7. Illustration language
- **Stylised 3D, clean CG**: soft global illumination, gentle ambient occlusion, rounded bevels, matte materials, minimal texture (subtle noise on terrain), no outlines. [O]
- **Toy-scale simplification**: objects reduced to recognisable silhouettes + 2–3 detail features (CubeSat = panels + PCB; observatory = dome + slit + red light). [O]
- **Light as storytelling**: beams, glow halos, emissive windows, rim light on silhouettes. [O]
- **Scale comparisons with everyday objects** (mug, milk carton, bed, soccer pitch, donut). [O] R04, R06, R07
- **Flat UI inserts** (phone chat, music player, DM share) drawn as clean vector UI inside a 3D phone. [O] R01, R09, R12
- **Silhouettes** for people in F2 (no facial detail) and featureless glove/hand in F1 → avoids likeness issues. [O]
- **Implementation in this engine**: layered SVG with gradients, blur filters for glow, soft shadow ellipses, highlight
  arcs for bevels (2.5D). Use three.js only when a rotating 3D object is the hero for > 3 s (`development/technology-selection.md`).

## 8. Graphic design components (overlay vocabulary)
| Component | Look | Seen in | Kit component |
|---|---|---|---|
| Number chip | dark rounded rect, gold numeral, small unit, counts up | R02 R04 R06 R07 R08 | `NumberChip` |
| Pill label | small dark pill, white text, light border | R03 R04 R07 R11 | `Pill` |
| Pin + beam | glowing dot, ring pulse, vertical light beam, name pill | R03 R04 R07 | `Pin` |
| Ruler | dashed horizontal lines + value pills at the right | R04 R03 | `Ruler` |
| Card grid | 2×5 cards, staggered pop, gold border on k of n | R04 | `CardGrid` |
| Step pill | colour-coded rounded pill above hero | R11 R02 | `Pill variant=step` |
| Notation row | row of small key chips, current one orange | R11 | `KeyRow` |
| Target brackets | four corner brackets + tiny label | R05 | `Brackets` |
| Choice list | stacked pills with icons "Elige en comentarios" | R13 | `ChoiceList` |
| Scoreboard | row of name+score chips that update | R02 | `KeyRow` with values |
| Tech label | tiny letter-spaced uppercase | R01 | `TechLabel` |
| Bar compare | two/three bars with pills (our addition for stats; refs use cards/chips) | – | `Bars` |

## 9. Motion language
- **Easing**: ease-out for entrances (cubic/quint), spring with small overshoot (damping ≈ 12–14) for pops; ease-in-out for camera; linear never. [O]
- **Entrances**: pop (scale 0.8→1 + fade, 6–9 frames @30), rise (y +20 px → 0), draw-on for lines/beams (0.3–0.5 s), count-up for numbers (0.5–0.8 s). [M] R04 strips
- **Exits**: fast fade/scale-down 4–6 frames, or simply cut away with the shot. [O]
- **Stagger**: 60–80 ms between siblings. [M]
- **Idle life**: twinkling stars, slow glow pulse (period 2–3 s), drifting particles, rotating globe — nothing is fully static. [O]
- **Word-locked**: every overlay event is anchored to the word that names it (appears 0–3 frames before the word onset). [M] keyword box +0.1 s, cut on "uno".

## 10. Transition vocabulary
1. **Hard cut** (default, > 90 % of transitions). On a breath pause, or on a stressed word. [M]
2. **Cut + settle**: incoming shot starts 110–120 % scaled and eases to 100 % in 0.4–0.6 s. [M] R04 2.77 s
3. **Scale dive**: continuous zoom into a detail that becomes the next set (R01). [O]
4. **Fly-through** (energetic topics only): fast forward camera along a corridor (R13). [O]
5. **Light flash** cut (sparingly, max 1 per video, on the reveal/twist). [I]
No dissolves, wipes, spins, page curls, glitch transitions. [M]

## 11. Animation timing (defaults at 30 fps)
| Event | Duration | Anchor |
|---|---|---|
| Caption word reveal | 3 frames | word onset −1 frame |
| Keyword box | 5 frames | onset + 3 frames |
| Chunk exit | 3 frames | next chunk onset |
| Chip pop / count | 8 f pop, 15–24 f count | onset of the number word −2 f |
| Card stagger | 2 f between cards, 8 f each | |
| Pin drop + beam | 6 f dot, 12 f beam draw | place-name onset |
| Cut settle | 12–18 f | cut frame |
| Camera push per shot | 3–6 % scale over shot | whole shot |

## 12. Camera movement
- Always moving: push-in 3–6 % or pull-back, slow pan/tilt, or orbit/rotation of the hero. Static holds ≥ 0.5 s are a defect. [M] static motion ≈ 0.05 never lasts.
- First shot has the biggest move (reveal from close detail or fast pull-back) — the hook's visual energy. [M] R04 first-second energy 6.0 vs mean 1.0.
- Tilt to follow a measured quantity (altitude ruler) — camera motion encodes data. [O] R04
- Never handheld, never shaky.

## 13. Visual storytelling patterns
- **Literal-first**: the noun spoken is the object shown (telescope → telescope). [O]
- **Analogy insert**: a concrete everyday object in the same lighting to explain a mechanism (drain = accretion; rubbing hands = friction heat; bed = mirror size). [O]
- **Scale ladder**: object vs familiar thing → bigger thing → planet. [O] R06, R07
- **Counter payoff**: the key number is built visually (cards fill, counter climbs). [O] R04, R10
- **Colour-as-concept** (violet arrow = self-inflicted pain). [O] R12
- **Past → present shift** by changing set (candle-lit interior → modern city with lit windows). [O] R10, R12

## 14. Audio characteristics
- One narrator, adult male pitch range (median F0 110–148 Hz), Latin-American Spanish, expressive intonation, close-mic dry voice. [M]/[O]
- Music optional: soft tonal pad ≈ 20–25 dB below voice (F1/F2), none in F3. [M]
- Master −14 LUFS, LRA 2–5 (compressed voice). [M]
- No dramatic risers or stingers detected. [I]

## 15. Editing rhythm
- Shot length 4–11 s (F1/F2), up to 18–24 s for single-object/single-room videos (F3/F4). [M]
- A visual event every ≈ 1.5 s (cut or overlay). [M]
- Cuts in pauses (0.4–0.6 s breaths) or on the stressed word. [M]
- Information is delivered in **numbered beats** ("Primero / Segundo / Tercero / Resultado"). [O] R04, R11

## 16. Opening hook
- 0–6 s: a surprising claim *about the viewer's world* ("Esto es México, y su cielo es uno de los cuatro mejores del planeta") or a direct question ("¿Por qué nunca logras…?"). [O]
- Frame 0 is already a finished, lit composition with motion — never a fade-in from black. [O]
- By 10 s, the open question that the video will answer is stated. [O] R04 9.5 s

## 17. Ending
- Callback/loop: return to the opening set or hero (R04, R05, R07, R08, R12). [O]
- CTA in the last 3–6 s, spoken and captioned: share to a specific friend type, comment a keyword/number, follow. [O]
- Last sentence often a twist that re-frames the hook ("Aquí no." / "lo más brillante del universo es lo más oscuro"). [O]

## 18. Common visual patterns (catalogue → `patterns.md`)
Globe-with-pins, altitude ruler, card-grid ratio, scale comparison, exploded view, silhouette parable, phone insert,
step pills on a hero object, choice-list CTA, number count-up, beam-from-object, constellation/line-art reveal.

## 19. Common technical patterns [I]
Programmatic layout (identical captions across accounts), word-level timestamps driving captions and overlays,
pre-rendered stylised 3D sets, 60 fps export, loudness-normalised voice.

## 20. Anti-patterns (never do)
- Stock footage, AI-photoreal people, talking heads, emoji rain, meme sounds.
- Title cards, intros, logo stings, "Hi guys" openings, black fade-ins.
- Captions at the bottom or centre of the frame, all-caps captions, outlined/stroked captions, coloured caption backgrounds, more than one boxed keyword per chunk.
- Random icon carpets, decorative particles without meaning, rotating 3D text.
- Dissolves/wipes/glitch/spin transitions; zoom-punch on every word.
- Static slides (held frames), slideshow of unrelated images.
- Flat empty backgrounds; pure #000 or pure #FFF planes.
- Numbers without a chip/visual build; facts without a visual.
- Using a reference's script, characters, set or watermark.

## 21. Implementation map
| Rule | Where it lives |
|---|---|
| Caption system §5 | `assets/studio-template/src/kit/Caption.tsx` + `kit/config.ts` (CAPTION) |
| Palettes §6 | `kit/config.ts` (STYLES) + `styles/*.md` |
| Overlays §8 | `kit/overlays/*.tsx` |
| Camera §12 | `kit/Camera.tsx` |
| Transitions §10 | `kit/Video.tsx` (`transition` field) |
| Timing §11 | `kit/time.ts`, `storyboard/storyboard-engine.md` |
| Audio §14 | `scripts/vve.py voice|music|mix` |
| Checks | `scripts/validate_storyboard.py`, `scripts/validate_render.py` |

## 22. Evidence table
| Rule | Ref | Time (s) | Observation | Conf. |
|---|---|---|---|---|
| Captions top third, centred | all | all | identical layout across 7 accounts | High [O] |
| Caption size 64–70 px | R04 | 18.05 | digit height 50 px, line pitch 80 px | High [M] |
| Past words grey #787D8D | R04 | 4.05 | sampled "los" pixels | High [M] |
| Keyword box #2E77EB with handles | R04, R11, R05, R01 | 4.05, 14.05, 6.05, 12.05 | crops | High [M] |
| Keyword box lags word by ~0.1 s | R04 | 3.25→3.35 | strip | Med [M] |
| Words reveal in pre-laid slots | R04 | 18.05 | "2.800" at final x before "metros" | High [O] |
| Chunk exits with blur | R04 | 10.05 | blurred chunk frame | Med [O] |
| Narration from 0.0 s | R01 R04 R11 R12 | 0 | transcripts | High [M] |
| 2.6–3.5 words/s | R01 R04 R11 R12 | – | transcripts | High [M] |
| Hard cuts only | R04 strips + all detections | – | no dissolve frames | High [M] |
| Cut on stressed word | R04 | 2.77 | cut on "uno" | Med [M] |
| Cut + settle pull-back | R04 | 2.85–3.45 | globe 120 %→100 % | Med [M] |
| Card stagger 70 ms + count-up | R04 | 44.45–46.05 | 10 cards, 2→5→8 de 10 | High [M] |
| Gold numerals #EFD28C in dark chip #131A28 | R04 | 18.05 | sampled | High [M] |
| Opening has biggest move | R04 | 0–1 | motion 6.0 vs mean 1.0 | Med [M] |
| Visual event every ~1.5 s | R04 | 0–20 | 14 events / 20 s | Med [M] |
| Loop ending | R04 R05 R07 R08 R12 | last 5 s | returns to first set | High [O] |
| CTA last 3–6 s | R02 R05 R09 R10 R11 R12 R13 | end | share/comment/follow | High [O] |
| Numbered beats | R04, R11 | 12.6, 36.4 / steps | "Primero… Tercero", "Paso uno…" | High [O] |
| Concept colour coding | R12, R02, R11, R05 | various | violet arrow; per-rider; per-step; star/quasar | High [O] |
| Silhouette people (F2) | R10, R12 | all | black figures, rim light | High [O] |
| Voice median F0 110–148 Hz | 9 refs | 5–25 | pYIN | High [M] |
| −14.5 LUFS master | 12/13 | – | ebur128 | High [M] |
| Music bed −20…−25 dB under voice or none | 9 refs | pauses | pause RMS | Med [M] |
| Fonts' exact family | – | – | not identifiable with certainty | [?] |
| Original production tool | – | – | not identifiable; programmatic captions inferred | [?]/[I] |
