---
name: viral-video-engine
description: Turn a one-line prompt into a finished vertical short-form explainer video (9:16 MP4 + editable Remotion project) in the "illustrated explainer reel" style reverse-engineered from 20 viral Spanish curiosity reels (5 of them the user's favourites) — lit 3D sets rendered with three.js inside Remotion (Blender plates optional), few recurring sets that change state, light that switches on when the narration names something, numbers shown as gauges inside the set, word-by-word karaoke captions with a coloured keyword, music-synced "alive" camera/light, hard cuts on the narration, loop ending + CTA. Handles concept, fact-checked script, storyboard, sets, animation, voice (user's take or neural TTS), music/SFX, render, automated QA, a measured comparison with the references, and a viewer-retention pass. Use when the user asks for a reel/short/TikTok/vertical video "about X", an explainer/curiosity/psychology/science/story/tradition video, "like those viral curiosity reels", or invokes VIRAL VIDEO ENGINE.
---

# VIRAL VIDEO ENGINE

A virtual studio that goes from *"Crea un video de 35 segundos sobre por qué procrastinamos"* to a rendered, QA-checked MP4
plus its editable source. Productions so far: procrastinación (SVG kit), objetos-calle, sin-luna, lambada v1–v5,
luz-del-sol and velitas v3, whose drawing the user approved (`evaluations/benchmark-report.md`).

**Autonomy contract** (`core/global-rules.md`): never stop to ask about framework, style, scenes or voice — pick defaults,
document them, deliver. Ask only for things that are impossible to infer (a brand name the video must show, private facts)
or when the environment blocks production (no Node/FFmpeg). Never pretend a check ran when it did not.

**The user's taste, in order** (memory + `references/REFERENCE_STYLE_BIBLE.md` §0b): (1) the favourites R16–R20 win every
tie; (2) it must feel *alive* — light, colour, depth and the music move the picture ("muerto/apagado" = failure);
(3) no boxed caption keywords (colour mode); (4) few sets that change, not a new set per sentence;
(5) beautiful specific drawing: illustrated people (`kit3d/figure.ts`), never ball-joint dolls; crisp, dense, local sets;
easter eggs in every scene ("feo / genérico / suave" = failure, QC §3 items 16–17). A high `style_match` does not prove this;
(6) **extreme care with framing and the platform safe zone** (QC §3 item 18): nobody cut, nothing under the captions or the app
buttons, no prop over a face, in every setup including its last frame;
(7) **a new world every time**: "no siempre será la misma historia ni los mismos personajes". Keep the way of drawing (bible §0c); design
place, light, palette, cast, gauge and gag from THIS script (`creative/world-design.md`). Nothing is carried over from an earlier video.

## Pipeline (run it in this order; each step names its module)
| # | Step | Read | Produces |
|---|---|---|---|
| 0 | Environment | `development/technology-selection.md` | `python scripts/vve.py doctor` → JSON; `init-studio` once |
| 1 | Interpret the prompt | `core/master-orchestrator.md` §1 | `brief.md` (from `templates/production-brief.md`) |
| 2 | Research & facts | `creative/scriptwriting.md` §Facts | `sources.md` with links; no invented numbers |
| 3 | Concept, world, cast | `creative/world-design.md`, `creative/creative-director.md`, bible §0b + §0c + §3, `references/styles/F1–F6` | family + `world.md` filled (place, light, hues, cast, gauge, gag) + 2–5 recurring sets + the state change of every sentence |
| 4 | Script | `viral-script-writer` skill (or `creative/script-playbook.md`) | `narration.txt`; lint with `viral-script-writer/scripts/check_script.py` |
| 5 | Voice + word timings | `audio/audio-engine.md` §1 | user's take → `public/SLUG/voice_user.wav`, else edge-tts; `vve.py voice SLUG` → words.json |
| 6 | Storyboard | `storyboard/storyboard-engine.md` | `storyboard.json`: one scene per shot (`component` + `props.shot`), in-world `events` |
| 6a | Idea agents (if the user allows agents) | `quality-control/agents/README.md` | ideas + easter eggs agents on the script and world sheet → recurring thread, hook, eggs per shot |
| 7 | Sets & animation | `development/kit3d.md`, `animation/motion-system.md`, `references/patterns.md` | `shots.ts` (kit3d builders, word-anchored with `fAt`) + `scenes.tsx` (`makeScene3D`) |
| 8 | Validate | `quality-control/qc-protocol.md` §1 | `vve.py validate SLUG` must PASS |
| 9 | Framing + look check | `quality-control/qc-protocol.md` §3 | `vve.py framing SLUG` (no render needed, ~20–45 s) until 0 blockers → `vve.py stills SLUG t1,t2,…` with the first/middle/last frame of every setup → inspect, fix, repeat |
| 10 | Sound | `audio/audio-engine.md` §2–3 | `vve.py music|music-edit` → `vve.py beats` → `sfx` → `mix` (−14 LUFS) |
| 11 | Render + QA | `quality-control/qc-protocol.md` §2 | `vve.py render SLUG` → MP4 + qa/report.md + style_match/report.md |
| 12 | Correct | `quality-control/qc-protocol.md` §4 | loop 9→11, **max 3 rounds**, then report residual issues |
| 12a | Review crew (if the user allows agents) | `quality-control/agents/README.md` | textures + lighting + functioning + eggs audit in parallel on the first render → apply → framing inspector on the final render |
| 12b | Viewer pass | `visor` skill (`vve.py visor SLUG`) | hook vs favourites, drop points, script verdict → fix → re-check (max 2 rounds) |
| 13 | Deliver | `core/master-orchestrator.md` §5 | `vve.py package SLUG` + `templates/delivery-report.md` |

Minimal command run (from the skill folder, studio defaults to `~/Videos/viral-video-engine/studio`):
```bash
python scripts/vve.py doctor && python scripts/vve.py init-studio
python scripts/vve.py new mi-video --style 3d --title "¿Por qué procrastinamos?"   # copies _starter-3d (kit3d)
#   fill world.md and design cast.ts for THIS story (validate warns while they are the starter's)
#   write src/videos/mi-video/narration.txt (lint it with viral-script-writer/scripts/check_script.py)
python scripts/vve.py voice mi-video                 # or put the user's take in public/mi-video/voice_user.wav first
#   set SHOT_START (word indices) in shots.ts + storyboard scenes/events, write the shot builders
python scripts/vve.py music mi-video && python scripts/vve.py beats mi-video
python scripts/vve.py validate mi-video && python scripts/vve.py framing mi-video   # 0 blockers before looking at pictures
python scripts/vve.py stills mi-video 0.5,4,9,15
python scripts/vve.py sfx mi-video && python scripts/vve.py mix mi-video
python scripts/vve.py render mi-video                # QA + style match vs the favourites run automatically
python scripts/vve.py visor mi-video                 # then the Visor procedure
python scripts/vve.py package mi-video
```

## Prompt interpretation defaults (`core/master-orchestrator.md`)
Language = language of the prompt (es → Latin-American; the user's own ElevenLabs take when given, placeholder voice
`es-CO-GonzaloNeural`), 1080×1920, 30 fps, H.264/AAC, captions on in `"mode": "color"`, duration = asked (else 60 s;
refs run 44–100 s), CTA = "Envíaselo a quien [hábito concreto]" + one personal comment question.

## Style knowledge (load only what the job needs)
- `references/REFERENCE_STYLE_BIBLE.md` — read **§0b (the favourites) and §0c (the approved house look) first**, then §0, §1, §5, §9–12, §16–17, §20.
- `references/styles/F1-nocturne.md` (science/space/geo) · `F2-golden-parable.md` (psychology/stories) · `F3-stage-object.md`
  (tutorials) · `F4-bright-studio.md` (marketing) · `F5-spotlight-arena.md` (sports/versus) · `F6-illuminated-storybook.md`
  (traditions/culture/food, ★ R17–R19).
- `references/REFERENCE_LINKS.md` — links of all 20 references (R01–R20), ★ = favourites.
- `references/patterns.md` — 27 shot recipes; P16–P21 come from the favourites (`kit3d/gauges.ts`), P22–P27 from our own work (mechanics, any topic).
- `creative/world-design.md` — from the script to place, light, palette, cast and gag; six worked topics.
- `creative/easter-eggs.md` — running gag, local jokes, density checklist (plan it with the storyboard).
- `research/reference-metrics.json` — measured look of every reference (used by `vve.py style`).

## Non-negotiables (checked by `validate_storyboard.py` / `validate_render.py` / `style_match.py`)
1. Voice and a composed, lit, moving scene from frame 0; no title cards, no fade from black. The first sentence asks the
   video's question (favourites: question ends at 2.6–5.2 s).
2. Captions = kit `Caption` (top third, word-by-word, ≤ 1 coloured keyword per chunk, no box); always on a dark band
   (scene scrim + composition); nothing else in y 15–28 %.
3. Few sets, many states: 3–5 recurring sets; every sentence changes something in the set; a visual event every
   ≈ 1.5–2.5 s, never > 4 s (declare in-world events in the storyboard `events`).
4. Every number is a gauge in the set (count chip, stopwatch, ruler, dot grid) with an everyday scale; every fact is
   sourced; illustrative charts say "esquema, no a escala".
5. Alive layer on: music hits (`beats.json`) pulse camera, rim lights, bloom and exposure, scaled by per-shot energy.
6. Ending loops to the opening set (same framing) and carries a spoken + captioned CTA in the last 3–6 s.
6b. **Framing**: `vve.py framing SLUG` has 0 blockers, and a person or an agent has looked at every setup (QC §3 item 18).
    Each scene holds ≥ 1 easter egg and one gag crosses the whole video (`creative/easter-eggs.md`).
7. Look within the references' envelope: `vve.py style` match ≥ 80 % vs the favourites, black_pct ≤ 2.5 %, no clipped
   highlights (p95 ≤ 0.80). Report the number in the delivery report.
8. Original script, sets and characters — never reuse a reference's script, art, logo or watermark (`core/global-rules.md` §IP).
9. Master −14 LUFS, true peak ≤ −1 dBTP, no black frames, 1080×1920 yuv420p.

## When things fail
`docs/troubleshooting.md` (dark frames crushed to black = grade transfer, NaN black blocks = Sanitize, Remotion props
serialisation, anchors not found, TTS offline → whisper alignment, disk usage of bundles). Fallbacks:
`development/technology-selection.md` §4.

## Files
`core/` orchestration & rules · `creative/` concept + script · `storyboard/` schema & timing · `design/` look ·
`animation/` motion + alive layer · `development/` tech choice, kit API, **kit3d.md** · `audio/` voice/music/mix ·
`quality-control/` checks, loop & **agent prompts** · `templates/` brief, script, storyboard, delivery report · `scripts/` CLI + analysis/QA
tools (`framing_probe.mjs` + `framing_lint.py`, `safe_zone_sheet.py`, `style_match.py`, `beats.py`) · `assets/studio-template/` Remotion studio (`src/kit` SVG kit, `src/kit3d` three.js
engine, `_starter-3d` + SVG starters, examples) · `blender/` optional Cycles plates · `evaluations/` tests & benchmark ·
`docs/` install/usage/troubleshooting.
