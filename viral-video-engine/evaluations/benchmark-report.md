# Benchmark report — v1.1.0 (2026-12-03): rendered 3D sets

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
- Renderer is SVG/React 2.5D. Stylised-3D looks of the references (soft global illumination, PBR materials, detailed
  characters) are approximated with gradients, rim light and glow; a Blender/three.js hero path is documented
  (development/technology-selection.md) but not implemented.
- Every video still needs ~120–170 lines of new scene code written by Claude; the kit removes boilerplate but the sets are
  bespoke by design (originality rule). Production time is dominated by this plus visual review.
- Voice: edge-tts neural voices only (online). No emotional direction/SSML styles in this version.
- Music: procedural pads/bells — clean and royalty-free but generic; replace `music.wav` for premium output.
- Only Spanish was produced in tests; English works through `--voice en-US-…` but was not benchmarked.
- F3/F4 families have starters and tokens but no full benchmark video.
- Static-hold and brightness detectors are heuristics; they cannot judge composition, so the visual review stays mandatory.
