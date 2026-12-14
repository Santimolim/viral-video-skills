# Usage

## Through Claude (normal use)
Ask for the video in one line; the skill runs the whole pipeline autonomously (SKILL.md table) and reports back with the
MP4, the editable project zip and the QA report:
> Crea un video de 35 segundos sobre por qué procrastinamos.
> Make a 40-second reel explaining how noise-cancelling headphones work.

Optional constraints in the prompt override defaults: duration, language/voice ("voz femenina"), style ("estilo nocturno",
"tipo parábola dorada"), CTA ("que pidan comentar"), facts that must appear, words to avoid.

## By hand (the same commands Claude runs)
```bash
S=~/.claude/skills/viral-video-engine/scripts/vve.py; cd ~/Videos/viral-video-engine/studio
python -P $S new mi-video --style nocturne --title "La Luna sí gira"    # nocturne | golden | stage | studio
$EDITOR src/videos/mi-video/narration.txt                               # ≈ 2.9 words per second
python -P $S voice mi-video                                             # voice.wav + words.json
python -P -c "import json;w=json.load(open('src/videos/mi-video/words.json',encoding='utf-8'));print(' '.join(f'{i}:{x[\"w\"]}' for i,x in enumerate(w)))"
$EDITOR src/videos/mi-video/storyboard.json src/videos/mi-video/scenes.tsx   # scenes start at wN of each sentence
python -P $S validate mi-video
python -P $S stills mi-video 0.6,4,8,12,16                              # look at out/mi-video/stills_sheet.jpg
python -P $S music mi-video && python -P $S sfx mi-video && python -P $S mix mi-video
python -P $S render mi-video                                            # MP4 + qa/report.md + sheets
python -P $S package mi-video                                           # out/mi-video/mi-video_project.zip
```
Live preview / manual tweaking: `npx remotion studio` in the studio folder (pick the composition by slug).

## Editing an existing video
- Timing: change `from` / `in` / `out` anchors in `storyboard.json` (no re-voicing needed).
- Text on screen: element `props.text` / `value`.
- Look: the scene components in `scenes.tsx` (React + SVG; see development/architecture.md).
- Human voice: save the recording (reading `narration.txt` exactly) as `public/SLUG/voice_user.wav` → `voice SLUG` (aligns
  it with faster-whisper instead of TTS) → check that the `wN` anchors still fall on the right words → `sfx` → `mix` →
  `render3d SLUG` (3D plates bake word timings, so re-render them) → `render SLUG`.
- Narration: edit `narration.txt` → `voice` → check that `wN` indices still match sentences → `sfx` → `mix` → `render`.

## Outputs
`out/SLUG/SLUG.mp4` (final) · `out/SLUG/qa/` (report.md, sheet.jpg, scene_starts.jpg) · `out/SLUG/storyboard_report.json` ·
`out/SLUG/SLUG_project.zip` (portable editable project: `npm install && npx remotion studio`).
