# Master orchestrator

Coordinates every module. Keep a running `out/SLUG/production-log.md` (decisions + why) — it becomes the delivery report.

## 1. Interpret the prompt → brief
Extract (infer when absent, write the inference down):
| Field | Rule when missing |
|---|---|
| Topic / question | the noun phrase of the prompt; rephrase as the viewer's question ("¿Por qué…?") |
| Objective | explain / tell a story / teach steps / rank / persuade |
| Audience | general 16–35 mobile viewers, no prior knowledge |
| Language | language of the prompt; Spanish → Latin-American. Voice: the user's own take when given (ElevenLabs mp3 → `public/SLUG/voice_user.wav`); placeholder TTS `es-CO-GonzaloNeural` (alt `es-MX-JorgeNeural`; female `es-CO-SalomeNeural`) |
| Duration | as asked; else 60 s (refs 44–100 s, favourites 52–98 s). Words = seconds × 2.9 (±10 %) |
| Platform | Reels/TikTok/Shorts → 1080×1920, 30 fps |
| Tone | curious, confident, warm; never clickbait lies |
| Main message | one sentence the viewer should repeat |
| CTA | "Envíaselo a quien [hábito concreto]" + one personal comment question (favourites R17–R19) unless the user asks otherwise |
Write it to `src/videos/SLUG/brief.md` using `templates/production-brief.md`.

## 2. Decide (decision engine)
1. **Style family** — `creative/creative-director.md` §2 table (topic → F1–F6). One family, optionally a second "act" family. Then the 3–5 recurring sets and the state change of every sentence (bible §0b).
2. **Technology** — `development/technology-selection.md` (default: Remotion + kit3d three.js stage; Blender plates only for a photoreal hero; SVG kit as fallback).
3. **Research depth** — factual claims → `creative/scriptwriting.md` §Facts (web search when available; otherwise only well-established facts, phrased conservatively, flagged in the report).
4. **Audio** — TTS if online (`vve.py doctor` → network), else recorded voice or captions-only with a clear limitation note.

## 3. Produce (follow SKILL.md table). Gates:
- G1 script: hook ≤ 6 s, question by 10 s, numbered beats, twist, CTA, loop line; word budget met.
- G2 storyboard: `vve.py validate` PASS (warnings reviewed and either fixed or justified in the log).
- G3 look: stills sheet reviewed against `quality-control/qc-protocol.md` §3; no item scored "fail".
- G4 render: `validate_render.py` verdict not FAIL; warnings fixed or justified.
- G5 style: `vve.py style SLUG` ≥ 80 % vs the favourites (or the gap explained); black_pct ≤ 2.5 %.
- G6 viewer: the Visor would not swipe before the payoff (hook ≥ 7/10).

## 4. Error handling
| Failure | Action |
|---|---|
| anchor not found | the word changed after re-voicing → use `wN` indices or `@word#n`; re-run validate |
| Remotion "component not found" | scene not exported in `SCENES` of scenes.tsx |
| TTS fails | retry once; then `es-MX-JorgeNeural`; then ask for `voice_user.wav` (vve aligns it with whisper) |
| render crash | read the first `Error` line; most are runtime exceptions inside a scene — reproduce with `vve.py stills` at that frame |
| disk full | delete `STUDIO/.remotion-tmp/remotion-webpack-bundle-*` of finished projects (docs/troubleshooting.md) |
Never loop more than 3 correction rounds on the same defect; report it instead.

## 5. Deliver
`vve.py package SLUG` → `out/SLUG/SLUG_project.zip` (editable source + mix + MP4 + reports). Fill `templates/delivery-report.md`:
final MP4 path, duration, style family, sources, QA verdict + residual warnings, how to edit/re-render.
