# Benchmark report

## v1.3 (2026-12-28): kit3d engine + measured reference match
Test video **luz-del-sol** ("Si el Sol se apagara…", 81 words, 25.7 s, F1, kit3d `makeScene3D`, two recurring sets, a
stopwatch and two count chips as gauges, edge-tts placeholder voice, cosmic music + `beats.py` hits).
| Round | change | QA | match vs favourites R16–R20 | black px |
|---|---|---|---|---|
| 1 | first full render | PASS (−14.1 LUFS, TP −1.3) | 74.1 % | 28 % |
| 2 | grade fixed to exact sRGB (was pow 2.2), navy space sky, space sat 1.15 | PASS | 79.9 % | 5.4 % |
| 3 | caption scrim tinted navy instead of near-black, hill shots expo 1.14, hotter Sun core | PASS | **94.6 %** | 0.0 % |
Residual: highlights p95 0.62 (refs 0.66–0.74), motion 1.6 (refs 2.0–4.5), and the Sun sits behind the caption in two
space shots (readable on the scrim, but move hero suns below y 0.32 in the next video).

### Skill made global (2026-12-29)
User: "tiene que ser global, no siempre será la misma historia ni los mismos personajes". The starter still had the velitas street and
the docs mixed the way of drawing with that video's content. Now: `places.ts`, wider wardrobe, neutral starter, `world-design.md`,
validator warnings. Checked with stills only (no full video yet) on five unrelated placeholder worlds: lab, Rome, city at dusk, snow, kitchen.
| velitas | v1 | v2 | v3 |
|---|---|---|---|
| `style_match` vs favourites | 88.1 % | 90.9 % | 95.8 % |
| the user | "feos, genérico, suave" | loved people and depth, asked for framing care and more detail | "me encantó" |
| badly framed setups (agent) | not checked | 25 | round 2: 9 · round 3: 1 (fixed and checked in the final render, no round 4) |
`vve.py framing` missed that last one (a calendar over an eye of a small background face); the new face-cover rule catches it.
The metric rose 3 points between a version they disliked and one they loved: it measures light, colour and pace, not drawing or framing.

### Same-audio benchmark: cafe-tinto vs R17 (2026-12-29, private): first full video with the global skill
R17's audio + transcript only, new cast, sets and running gag; our pictures were finished before opening the reference. **Not fully blind**
(the skill was distilled from refs that include R17). Two full renders; the second fixed 3 framing/overlay details found on the MP4.
| | ours | R17 |
|---|---|---|
| `style_match` vs favourites | 96.1 % | n/a |
| hard cuts / other visible changes | 15 / 36 | 15 / 18 |
| cuts within 0.1 s of a word start | 100 % | 47 % |
| motion / big jumps per minute | 2.3 / 13.8 | 4.7 / 29.8 |
| median luma / colourfulness | 0.25 / 0.25 | 0.28 / 0.23 |
Both chose, independently: a transparent look into the cup, drum + roast dial, sacks leaving, burnt rice pot, growing up with a cup, chocolate + caramel.
**R17 does better:** the object is the star and huge (cup, bean, pot, drum fill the frame in almost every shot); at 0.9 s it dives INTO the cup;
real-looking surfaces (pitted bean, enamel, wood); twice the motion; plain background behind each object and an empty caption band.
**Ours does better:** people and a story, a running gag with a payoff, one gauge that comes back, easter eggs, cuts exactly on words.
Lessons, now in `creative/world-design.md`: object scale, enter the object early, surface relief. The user's verdict is still pending.

### Round 2 of the same benchmark: cafe-tinto2 (2026-12-29, private): built from the reports of the agent crew
The user disliked the insect gag and asked for agents (ideas, functioning, textures, lighting, easter eggs). Same audio, all shots redone.
| | v1 | v2 | R17 |
|---|---|---|---|
| `style_match` vs favourites | 96.1 % | 91.5 % (day scenes are brighter and more colourful than the set) | n/a |
| motion / big jumps per minute | 2.3 / 13.8 | 3.2 / 21.8 | 4.7 / 29.8 |
| hard cuts / other visible changes | 15 / 36 | 17 / 40 | 15 / 18 |
| cuts within 0.1 s of a word start | 100 % | 94 % | 47 % |
QA: pass, one warning (in-shot cuts). The lint still shows one intended blocker (the dive into the cup). The framing agent found 5 blockers on the first
render that no script had caught: a tape that changed hands, a plate behind an apron, a scoop over the dial word, a hand over a label, a loop with a bus popping in.
They were fixed and checked by the author on stills and frame strips; the agent did not run again.
**R17 still does better:** plainer backgrounds behind each object, more motion, an emptier caption band. **Lesson:** a lower style score can be the right
choice when the story needs daylight; read the metric together with the picture. The user's verdict on v2 is pending.

### Same-audio benchmark: terremoto-10 vs R20 (2026-12-29, private): agent crew from the first render
R20's audio + transcript only; pictures finished before opening the reference. **Not fully blind** (the skill was distilled from refs that include R20).
Four reviewers on render 1 (lighting, functioning, textures, framing + eggs), all applied; framing checked again on render 2; render 3 is final.
| | render 1 | final | R20 |
|---|---|---|---|
| `style_match` vs favourites | 92.6 % | 95.3 % | n/a |
| framing blockers, automatic probe | 49 before the first render, 3 after it | 0 | n/a |
| framing blockers, agent looking at the MP4 | 9 | 1 on render 2, fixed and checked on stills by the author | n/a |
| hard cuts / other visible changes | n/a | 36 / 53 | 9 / 26 |
| cuts within 0.1 s of a word start | n/a | 97 % | 67 % |
| motion / big jumps per minute | 3.7 / 22 | 3.5 / 22.6 | 2.7 / 9.2 |
| colourfulness | n/a | 0.225 | 0.123 |
Both chose, independently: drum recorder, 1 vs 32 balls, coast line of the Americas with a km counter and a third-of-the-world arc, towers bending, a tower
falling whole, wave next to a building with counted floors, rings over the globe, trenches off Japan.
**R20 does better:** calm. Four sets, 9 cuts, one object on a dark empty background, one accent colour, photographic Earth, labels on the plates and trenches.
**Ours does better:** people and a thread (the lost 10 that is screwed back), numbers as objects, cuts on words, easter eggs that pay off.
**Lessons:** we are 4x busier than the reference in cuts. For a science topic plan 10 to 18 cuts per 100 s and let one set live 8 s or more; name the parts of a
diagram; one accent colour per shot. The user's verdict is pending.

**v2 after user feedback (2026-12-29).** The user found four props ugly and the camera "muy genérico" although v1 scored 95.3 %. The score did not see either.
| | v1 | v2 first render | v2 delivered | favourites p10–p90 |
|---|---|---|---|---|
| `style_match` | 95.3 % | 85.3 % | 85.6 % | n/a |
| big jumps/min | 22.6 | 45.8 | 42.8 | 7–24 |
| motion | 3.5 | 6.4 | 6.4 | 2–4.5 |
| hard cuts | 36 | 20 | 20 | n/a |
Lessons: slowing long moves changed the numbers very little, because the picture is still replaced; only merging or shortening moves helps. v2 stays above
the range on purpose: most cuts became moves inside one take. The framing probe still lists 27 blockers, nearly all inside moves.
The QA "uncovered edge" at 53.0 s was a false alarm (dark groove of the table touching the border): open the frame before believing or dismissing it.

### Same-audio benchmark: velitas vs R19 (2026-12-28, private)
R19's audio + transcript only; our pictures were finished before opening the reference (`scripts/compare_same_audio.py`).
**Not fully blind**: the skill was distilled from refs that include R19, and its thumbnails had been seen earlier.
| | ours | R19 |
|---|---|---|
| hard cuts / other visible changes | 14 / 38 | 10 / 21 |
| changes within 0.1 s of a word start | 71 % | 67 % |
| median luma / colourfulness | 0.26 / 0.27 | 0.13 / 0.15 |
All ten R19 cuts have one of ours within ~0.4 s (sentence starts). Both chose, independently: candle street, clock,
ship + lit coast, devil on a pyre, lantern corridor, palms + sunrise, 7 / 8 calendars.
**R19 does better:** half the brightness and half the colours, so its candles really glow; ONE map comes back in three stretches (~22 of 70 s) and
tells you where you are; hundreds of tiny lights give scale; the caption band stays empty.
**Ours does better:** people with faces and actions, the melting candle-clock as one recurring gauge, depth.
Lessons: (1) when the subject IS a light, build the set at luma p50 ~0.13 and 2-3 hues; (2) geography scripts need one
returning map; (3) nothing bright behind y 0.15-0.28; (4) proofread the whisper transcript ("al anochecer" came out as
"a la noche ser") before anchoring shots.

Past productions measured with the same tool (old grade bug included):
| video | vs favourites | vs all 20 | main gaps |
|---|---|---|---|
| procrastinación (SVG/Blender) | 77.1 % | 90.7 % | black, p5 |
| objetos-calle v3 | 77.2 % | 89.3 % | black, p5 |
| sin-luna | 83.5 % | 90.3 % | black |
| lambada v3 | 79.7 % | 98.1 % | black |
| lambada v5 (the user's favourite cut) | 64.6 % | 83.2 % | p95 0.91 clipped, too many big jumps, too colourful |
The `_starter-3d` scaffold (`vve.py new SLUG --style 3d`) was tested end to end: scaffold → tsc clean → stills of all
three shots.

# v1.1.0 (2026-12-03): rendered 3D sets

v1.0 scored 6.5–7.5/10. The main gap was illustration depth: flat SVG sets against the references' rendered 3D.
In v1.1 every set of the five videos is re-made as a Blender 5.2 Cycles plate (RTX 4060 laptop, OptiX, 32 samples +
denoise, AgX, bloom, motion blur, DOF on close-ups). Scripts, voice, captions, overlays and music are unchanged.

## Measured results (v1.1 renders)
| Test | Duration | Plates | Plate render time | Render QA | Loudness | Mean motion* |
|---|---|---|---|---|---|---|
| T1 Luna | 25.5 s | 9 | ≈ 20 min | PASS | −14.2 | 0.69 |
| T2 GPS | 29.6 s | 9 | ≈ 57 min (GPU shared) | PASS | −14.2 | 1.56 |
| T3 Procrastinación | 38.5 s | 11 | ≈ 54 min + 2 re-renders | PASS | −14.1 | 0.47 |
| T4 Eclipse 2026 | 27.4 s | 9 | ≈ 53 min | PASS, 1 warning: the planned calendar page flip at 22.9 s | −14.1 | 0.55 |
| T5 Semilla | 28.6 s | 9 | ≈ 24 min | PASS | −14.1 | 0.61 |

*Mean motion is higher than in v1.0 (0.34–0.40) because the 3D camera and subjects move constantly. All values are inside the references' range.

## Scores v1.1 (1–10, judged against the 13 reference reels)
| Criterion | T1 | T2 | T3 | T4 | T5 | v1.0 → v1.1 |
|---|---|---|---|---|---|---|
| Visual fidelity to the style bible | 9 | 9 | 8.5 | 9 | 9 | 6–8 → 8.5–9 |
| Illustration quality (lighting, materials, depth) | 9 | 8.5 | 8 | 9 | 9 | 5–8 → 8–9 |
| Motion & pacing | 8.5 | 8.5 | 8 | 8.5 | 8 | 6–7 → 8–8.5 |
| Captions / overlays | 9 | 9 | 9 | 9 | 9 | unchanged |
| Audio | 6 | 6 | 6 | 6 | 6 | unchanged: TTS voice, generic music (human voice planned) |
| **Overall graphics** | **9** | **8.5** | **8.5** | **9** | **9** | |

## Where graphics still fall short of a 10 (honest)
- People are faceless mannequin silhouettes. That works for backlit sunset shots (T3, T4), but a reference with detailed
  characters is still richer. Rigged, stylised characters would be the next step.
- Some props are simple primitives: the T3 desk and brains, the T5 hand. They are readable, but not hero-quality.
- The 3D is procedural (no sculpted or scanned assets), so organic detail such as trees, clouds and palms is stylised,
  not photo-real. This matches the references' stylised look more than it limits it.
- Every set is bespoke code (`shots3d.py`, ≈ 150–250 lines per video). A new video costs 20–60 min of GPU time plus
  look-check iterations.

## Defects found and fixed in v1.1
| Defect | Fix |
|---|---|
| people sank 1.17 m into the ground ("pawns"), hiding the glass head | `_finish_person` applies location; origin is now at the feet |
| background render died when the session ended | `render3d --resume` |
| planets lit by area key lights | `light_only` (light linking) |
| storm cloud rendered as a black blob against the sunset | new `storm_cloud` material (darker underside, fresnel edge, inner glow) + fill lights linked only to the cloud |
| eclipse watchers blocked the sun; corona overexposed | spacing formula; steeper corona falloff |
| tear-off calendar page stopped behind the caption band | page now flies out of frame |
| floor glare under the brains | rim/key lights linked to the brains only |
| mesa looked like a pie, leaves faceted, dust read as stars | height-field mesa, NURBS fronds, lit dust + linked fill |

---

# Benchmark report — v1.0.0 (2026-12-03, SVG sets; kept for comparison)

Five production tests were fully produced (script → voice → storyboard → scenes → sound → render → QA → package) on a
Windows 11 laptop (Node 24.13, FFmpeg 8.0.1, Python 3.14, CPU render). T6/T7 (F3 Stage, F4 Studio) were **not** produced
as full videos; their starters were only smoke-tested (`new → voice → validate → stills`, all PASS, frames inspected).

## Measured results
| Test | Family | Duration | Words · w/s | Scenes · sets · overlays | Storyboard | Render QA | Loudness · TP | Mean motion* |
|---|---|---|---|---|---|---|---|---|
| T1 Luna | F1 | 25.5 s | 83 · 3.42 | 9 · 7 · 17 | PASS | PASS (0 warn) | −14.2 · −1.4 | 0.38 |
| T2 GPS | F1 | 29.6 s | 87 · 3.07 | 9 · 7 · 17 | PASS | PASS (0 warn) | −14.2 · −1.4 | 0.39 |
| T3 Procrastinación | F2 | 38.5 s | 116 · 3.11 | 11 · 7 · 19 | PASS | PASS (0 warn) | −14.1 · −1.4 | 0.34 |
| T4 Eclipse 2026 | F1 | 27.4 s | 83 · 3.17 | 9 · 3 · 13 | PASS | PASS (0 warn) | −14.1 · −1.3 | 0.40 |
| T5 Semilla | F2 | 28.6 s | 75 · 2.74 | 9 · 4 · 15 | PASS | PASS (0 warn) | −14.1 · −1.1 | 0.38 |
*mean absolute frame difference ×100 on a 108×192 proxy; the 13 references measure 0.3–1.5 (R13 3.1).

All five: 1080×1920, 30 fps, H.264 yuv420p (tv range) + AAC, voice from frame 0, no black frames, no uncovered edges,
no static holds ≥ 1 s, CTA + loop ending, packaged as editable zip. A packaged project was re-installed from its zip in
a clean folder to check portability (see "Portability" below).

## Scores (1–10, judged against the 13 reference reels, not against our own checklist)
| Criterion | T1 | T2 | T3 | T4 | T5 | Notes |
|---|---|---|---|---|---|---|
| Hook (first 3 s) | 8 | 8 | 8 | 7 | 7 | myth-strike / paradox openings work; T4/T5 open on a statement, less tension |
| Script clarity & facts | 8 | 8 | 7 | 8 | 8 | T3 cites studies from memory; T1/T2 facts textbook-level, not web-verified this run |
| Visual fidelity to the style bible | 7 | 6 | 7 | 8 | 7 | layouts, palettes, captions, chips match; sets are flat SVG, far below the refs' rendered 3D richness |
| Illustration quality | 6 | 5 | 6 | 8 | 6 | eclipse/corona strongest; T2 phone UI empty, T1 hand-on-top crude, T5 sprout off-style |
| Motion & pacing | 7 | 7 | 7 | 7 | 6 | cut every ~2.8 s, constant camera; T5 Masada shot drifts 3+ s with little action |
| Captions | 9 | 9 | 9 | 9 | 9 | word-synced karaoke, one boxed keyword per chunk; numbers aligned after the aligner fix |
| Audio | 6 | 6 | 6 | 6 | 6 | clean −14 LUFS mix; neural TTS is flatter than the refs' human narration; procedural music is generic |
| Technical QA | 9 | 9 | 9 | 9 | 9 | all automated checks pass |
| **Overall (not an average)** | **7** | **6.5** | **7** | **7.5** | **6.5** | competent, shippable explainers; not yet at the visual level of the best references |

No test scores 10 anywhere a human viewer would notice: the main gap to the references is illustration depth (lighting,
materials, characters) and voice performance.

## Defects found and fixed during the tests (correction loop)
| Found in | Defect | Fix (now in the skill) |
|---|---|---|
| T1–T5 voice | captions drifted on numbers: edge-tts returned one boundary for "unos 27 días" | `align_tokens` splits multi-word boundaries by spoken length |
| T1 music | crash on a final chord segment shorter than attack+release | `adsr` clamps to segment length |
| T1 | scenes file lacked `SCENES` export → runtime error | validator now errors on non-exported components |
| T2 | CTA "Guárdalo" not recognised (accent) | CTA regex accepts `gu[aá]rd` |
| T4 | Oviedo/Burgos labels collided; tech labels hidden behind corona/calendar; bright ocean under captions | label offsets, moved labels, top gradient in map scene |
| T4 | on-screen label said the 2027 eclipse crosses the *north* — wrong | corrected to *sur de España* after checking sources |
| T5 | palm crown collided with CTA pill; plaque covered sprout; pill on figure's head; tiny pin labels | palm lowered, overlays moved, `Pin.labelSize` (default 34) |
| F4 starter | pendant lamp hung inside the caption band | lamp shade moved below y 0.31 |
| T4 (found in portability test) | "Mallorca" pin on open sea: 110m land data omits the Balearics | `Globe` switches to Natural Earth 50m land when r > 900 |

## Portability
`t04-eclipse_project.zip` was extracted into an empty folder, `npm install` (exit 0) → `npx tsc --noEmit` (clean) →
`npx remotion still … --frame=400` rendered correctly. The skill's `assets/studio-template` kit is byte-identical to the
studio kit used for the five renders (`diff -r`).

## Known limitations (honest)
- (v1.0 note, superseded) The SVG renderer approximated 3D; since v1.3 the three.js kit3d stage is the default and
  Blender plates are the photoreal option.
- Every video still needs ~120–170 lines of new scene code written by Claude; the kit removes boilerplate but the sets are
  bespoke by design (originality rule). Production time is dominated by this plus visual review.
- Voice: edge-tts neural voices only (online). No emotional direction/SSML styles in this version.
- Music: procedural pads/bells — clean and royalty-free but generic; replace `music.wav` for premium output.
- Only Spanish was produced in tests; English works through `--voice en-US-…` but was not benchmarked.
- F3/F4 families have starters and tokens but no full benchmark video.
- Static-hold and brightness detectors are heuristics; they cannot judge composition, so the visual review stays mandatory.
