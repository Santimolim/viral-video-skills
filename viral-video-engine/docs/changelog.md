# Changelog

## 1.1.0 — 2026-12-03 — rendered 3D sets
- Sets are now Blender Cycles renders ("plates") instead of flat SVG: `blender/vve3d.py` (≈60 builders: planets, moon,
  satellites, eclipse sky + corona, relief maps from Natural Earth, desert, palm, mesa, city, phone, clocks, calendar,
  cabinet, pot + sprout, brains, silhouettes with sitting pose, ghost/glass materials, light linking), `blender/render3d.py`
  runner, `vve.py render3d` (stills sheet, full render, `--shots`, `--resume`), kit `Plate` component (+ CSS `filter`).
- `region_textures.py` for 3D relief maps; `earth_textures.py` importable.
- `vve.py doctor` reports Blender + NVIDIA GPU and recommends the 3D path.
- All five demo videos rebuilt with 3D plates (SVG scenes kept as `props.svgComponent` fallback).
- Voice unchanged (neural TTS); replacing it with a human recording is a separate step (audio/audio-engine.md, whisper path).
- Final pass: lit `storm_cloud` (was a black blob), tear-off calendar leaves frame, brain lighting via light linking, desk
  props (ruled paper, mug); plates encoded at crf 16 and final MP4 capped at 16 Mbps; `blender/examples/` holds all five
  `shots3d.py`; human-voice workflow documented (docs/usage.md).

## 1.0.0 — 2026-12-03
- Reference intelligence: 13 reference reels inventoried and measured (research/), style bible + 4 style families + 15 patterns.
- Remotion studio kit: word-anchored storyboard renderer, karaoke caption system, camera with coverage clamp, 14 overlay
  elements, world pieces (skies, hills, city, stage, studio, globe with real geography, figure rig, moon/orbit/satellite/
  signal/sprout, props).
- CLI `vve.py`: doctor, init-studio, new, voice (edge-tts + multi-word boundary alignment + pause compression; whisper path
  for recorded voice), music/sfx (original procedural), mix (ducking, −14 LUFS two-pass), validate, stills, render (+ tv-range
  re-encode), qa, package.
- QA: storyboard validator (anchors, SCENES exports, caption band, pacing, highlights, CTA, loop) and render validator (specs,
  black/edge/static/jump detection, caption-zone brightness, loudness, sync, contact sheets).
- Five production tests rendered and QA-passed (evaluations/benchmark-report.md).
