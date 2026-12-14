---
name: viral-video-engine
description: Turn a one-line prompt into a finished vertical short-form explainer video (9:16 MP4 + editable Remotion project) in the "illustrated explainer reel" style reverse-engineered from 16 viral Spanish curiosity reels — dark stylised-3D sets rendered in Blender, one hero object per shot, word-by-word karaoke captions with a boxed keyword, gold number chips, constant camera motion, hard cuts on the narration, loop ending + CTA. Handles concept, fact-checked script, storyboard, illustration, animation, neural voiceover, original music/SFX, render, automated QA and correction. Use when the user asks for a reel/short/TikTok/vertical video "about X", an explainer/curiosity/psychology/science/story video, "like those viral curiosity reels", or invokes VIRAL VIDEO ENGINE.
---

# VIRAL VIDEO ENGINE

A virtual studio that goes from *"Crea un video de 35 segundos sobre por qué procrastinamos"* to a rendered, QA-checked MP4
plus its editable source. Proven on five full productions (`evaluations/benchmark-report.md`); the 38 s F2 example with
its QA report ships in `assets/examples/procrastinacion/` and its source in `assets/studio-template/`.

**Autonomy contract** (`core/global-rules.md`): never stop to ask about framework, style, scenes or voice — pick defaults,
document them, deliver. Ask only for things that are impossible to infer (a brand name the video must show, private facts)
or when the environment blocks production (no Node/FFmpeg). Never pretend a check ran when it did not.

## Pipeline (run it in this order; each step names its module)
| # | Step | Read | Produces |
|---|---|---|---|
| 0 | Environment | `development/technology-selection.md` | `python scripts/vve.py doctor` → JSON; `init-studio` once |
| 1 | Interpret the prompt | `core/master-orchestrator.md` §1 | `brief.md` (from `templates/production-brief.md`) |
| 2 | Research & facts | `creative/scriptwriting.md` §Facts | `sources.md` with links; no invented numbers |
| 3 | Concept & style family | `creative/creative-director.md`, `references/REFERENCE_STYLE_BIBLE.md` §3 | family F1–F5 + visual metaphor + concept colour |
| 4 | Script | `creative/script-playbook.md` (templates from 16 refs) + `creative/scriptwriting.md` | `narration.txt` (≈ 2.9 words/s × target seconds) |
| 5 | Voice + word timings | `audio/audio-engine.md` §1 | `vve.py voice SLUG` → voice.wav + words.json |
| 6 | Storyboard | `storyboard/storyboard-engine.md` | `storyboard.json` (word-anchored shots + elements) |
| 7 | Sets & animation | `blender/README.md`, `design/design-system.md`, `animation/motion-system.md` | `shots3d.py` (3D sets, component `Plate`) → `vve.py render3d SLUG --still …` look check → full `render3d`; SVG `scenes.tsx` only as fallback |
| 8 | Validate | `quality-control/qc-protocol.md` §1 | `vve.py validate SLUG` must PASS |
| 9 | Look check | `quality-control/qc-protocol.md` §3 | `vve.py stills SLUG t1,t2,…` → inspect the sheet, fix, repeat |
| 10 | Sound | `audio/audio-engine.md` §2–3 | `vve.py music / sfx / mix SLUG` → mix.wav −14 LUFS |
| 11 | Render + QA | `quality-control/qc-protocol.md` §2 | `vve.py render SLUG` → MP4 + qa/report.md + sheets |
| 12 | Correct | `quality-control/qc-protocol.md` §4 | loop 9→11, **max 3 rounds**, then report residual issues |
| 12b | Viewer pass | `visor` skill | retention / drop points / hook / script verdict → fix → re-check (max 2 rounds) |
| 13 | Deliver | `core/master-orchestrator.md` §5 | `vve.py package SLUG` + `templates/delivery-report.md` |

Minimal command run (from the skill folder, studio defaults to `~/Videos/viral-video-engine/studio`):
```bash
python scripts/vve.py doctor && python scripts/vve.py init-studio
python scripts/vve.py new mi-video --style golden --title "¿Por qué procrastinamos?"
#   write src/videos/mi-video/narration.txt
python scripts/vve.py voice mi-video
#   write storyboard.json (component "Plate") + shots3d.py
python scripts/vve.py validate mi-video && python scripts/vve.py render3d mi-video --still 0.5,1.5 --pct 50
python scripts/vve.py render3d mi-video && python scripts/vve.py stills mi-video 0.5,4,9,15
python scripts/vve.py music mi-video && python scripts/vve.py sfx mi-video && python scripts/vve.py mix mi-video
python scripts/vve.py render mi-video && python scripts/vve.py package mi-video
```

## Prompt interpretation defaults (`core/master-orchestrator.md`)
Language = language of the prompt (es → Latin-American voice `es-CO-GonzaloNeural`), 1080×1920, 30 fps, H.264/AAC,
captions on, duration = asked (else 40 s; refs run 48–99 s), CTA = share-to-a-friend. All overridable in `storyboard.json.meta`.

## Style knowledge (load only what the job needs)
- `references/REFERENCE_STYLE_BIBLE.md` — the visual language (caption system, colour, motion, pacing, hooks, anti-patterns). Read §1, §5, §9–12, §16–17, §20 for every video.
- `references/styles/F1-nocturne.md` (science/space/tech/geo) · `F2-golden-parable.md` (psychology/philosophy/stories) · `F3-stage-object.md` (tutorials/rankings) · `F4-bright-studio.md` (marketing/social psych) · `F5-spotlight-arena.md` (sports/rankings/versus/counts). Read §0 of the bible first (batch-2 lessons: one continuous lit 3D stage, few cuts, glossy hero objects, physical data).
- `references/REFERENCE_LINKS.md` — the list of ALL references (R01–R20) with topic and family (links kept private in the public repo); ★ marks the user's favourites (R16–R20). Bible §0b explains why they work: few sets with many states, light carries the meaning, every number is a gauge in the set, one metaphor per sentence, identity CTA. Read §0b before every storyboard.
- `references/patterns.md` — 15 reusable shot recipes (globe+pins, ruler, card-grid ratio, scale comparison, silhouette parable…).
- `research/` — evidence (inventory of the 13 refs, measurements). Only needed to extend or challenge the rules.

## Non-negotiables (checked by `validate_storyboard.py` / `validate_render.py`)
1. Voice and a composed, moving scene from frame 0; no title cards, no fade from black.
1b. Captions always on a dark band (scrim + composition); no digital silence > 1 s in the mix unless it is a deliberate
   beat covered by an effect (record brake + crackle).
2. Caption = kit `Caption` (top third, word-by-word, ≤ 1 boxed keyword per chunk); nothing else in y 15–28 %.
3. Every shot moves (camera preset or keys); a visual event (cut, chip, pill, pin, pose change) every ≈ 1.5–2.5 s, never > 4 s.
4. Hard cuts on sentence pauses or stressed words; transitions limited to cut / cut+settle / one flash.
5. Every number gets a visual build (NumberChip count-up, CardGrid, Ruler); every fact is sourced; illustrative charts say "esquema, no a escala".
6. Ending loops to the opening set and carries a spoken + captioned CTA in the last 3–6 s.
7. Original script, sets and characters — never reuse a reference's script, art, logo or watermark (`core/global-rules.md` §IP).
8. Master −14 LUFS, true peak ≤ −1 dBTP, no black frames, 1080×1920 yuv420p.

## 3D doll characters + lit sets (three.js path, Lambada v3)
Reusable modules in the studio: `src/videos/lambada/fiesta/doll.ts` (articulated glossy dolls with faces — mood/wow
expressions, blink, tear; 3 dance styles; poses idle/dance/sad/charango/flute/drum/sit/cheer/surprise/listen/point/
crouch/worried; outfits with hair styles, hat, chullo, poncho, beret, glasses) and `fiesta/world3d.ts` (rig with shadows,
turntable, street houses, bulb strings, palms, boombox, bus, cassette, Andes terrain + adobe village, extruded map +
growing route, sea plane, signpost, mic stand, confetti, pulse rings, desk + gavel + paper). Rules learned:
- Every spoken beat gets an in-world event (light change, pose/expression change, prop pop, camera move) — not a plaque.
- `pop3(obj, f, f0, s)` overwrites scale: pass the object's real scale (a doll of height h has scale h/1.7).
- Seeds of per-character noise (blink) must depend on the shot, not on build order (Remotion renders in many tabs).
- Turntable/record label text: angle 0 = text upright to a camera on +z; stop the record on that angle for a reveal.

## When things fail
`docs/troubleshooting.md` (Remotion props serialisation, anchors not found, TTS offline → record/whisper path, disk usage of
bundles, PyAV/whisper decode issue). Technology fallbacks: `development/technology-selection.md` §4.

## Files
`core/` orchestration & rules · `creative/` concept + script · `storyboard/` schema & timing · `design/` look ·
`animation/` motion · `development/` tech choice, kit API · `audio/` voice/music/mix · `quality-control/` checks & loop ·
`templates/` brief, script, storyboard, delivery report · `scripts/` CLI + analysis/QA tools · `assets/studio-template/`
Remotion studio (kit + starters + example) · `evaluations/` test cases & benchmark · `docs/` install/usage/troubleshooting.
