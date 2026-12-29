# Technology selection engine

## 1. Inspect first
`python scripts/vve.py doctor` → node, npm, python modules, ffmpeg/ffprobe, blender, network, disk, studio readiness, recommendation.
Never assume a package: if `missing` is non-empty, install it (`pip install …`, `vve.py init-studio`) or choose the fallback.

## 2. Decision table
| Need | Choice | Why |
|---|---|---|
| Captions, overlays, frame-exact sync (all refs) | **Remotion** (kit `Video` + `Caption`) | data-driven, word-anchored, editable, deterministic |
| **Scene sets (default since 2026-12)** | **three.js stage inside Remotion: `kit3d`** (`makeScene3D`, `vve.py new SLUG --style 3d`, see `kit3d.md`) | lit 3D sets with painted cards, dolls, planets, maps; alive layer synced to the music; renders in the same pass as the captions; the user approved this look (lambada v5) |
| Photoreal hero that three.js can't reach (dense terrain, glass, volumetrics) | Blender Cycles plates: `shots3d.py` → `vve.py render3d` → kit `Plate` | GPU path tracing; 1.5–4 s/frame; only for that hero |
| No GPU / no WebGL | SVG kit sets (`scenes.tsx`, starters nocturne/golden/stage/studio) | report "flat 2.5D fallback" in the delivery report |
| Audio synthesis, mixing, loudness, beat hits | Python (numpy/soundfile) + FFmpeg | `scripts/audio_synth.py`, `scripts/beats.py` |
| Voice | the user's take (ElevenLabs or recorded) aligned with faster-whisper; edge-tts as placeholder | word timings drive everything |
| Analysis / QA / reference comparison | Python + OpenCV + FFmpeg | `validate_render.py`, `style_match.py`, `visor_prep.py` |
| Batch transcode, platform variants | FFmpeg | |
Pick the simplest option that reaches the look. Do not add GSAP/Framer Motion/MoviePy: Remotion's frame-driven model already covers them and they break determinism.
Do not use `@react-three/postprocessing <EffectComposer>`: under Remotion's ThreeCanvas it draws nothing; kit3d builds a
manual `postprocessing` composer rendered in `useFrame(…, 1)`. `remotion.config.ts` needs `setChromiumOpenGlRenderer("angle")`.

## 3. Versions pinned in the template
remotion / @remotion/* 4.0.445, three 0.171, postprocessing 6.39.6, @react-three/fiber 9, React 19.2.3, TypeScript 5.9.3, d3-geo 3.1.1, topojson-client 3.1.0, world-atlas 2.0.2 (Natural Earth, public domain).
Fonts: Figtree + Cormorant Garamond via `@remotion/google-fonts` (needs network at first render; falls back to Segoe UI/Arial).

## 4. Fallbacks
| Missing | Fallback |
|---|---|
| Node/npm | Install Node LTS (strongly preferred). If impossible, a Python/PIL frame renderer (draw each frame, pipe to ffmpeg) can be written ad hoc reusing words.json and the caption rules — **not shipped with this skill**; tell the user quality and effort will be worse |
| Network (TTS/fonts/npm) | recorded `public/SLUG/voice_user.wav` + whisper alignment; system fonts; offline npm cache |
| FFmpeg | required — stop and ask the user to install it (docs/installation.md) |
| GPU | recommended for kit3d (WebGL via ANGLE; a 27 s video renders in ~5 min on an RTX 4060 laptop) and required for Blender plates (NVIDIA + OptiX: ≈ 1.5–4 s per 1080×1920 frame, 30 s video ≈ 25–60 min); the Remotion pass stays CPU |
