# Technology selection engine

## 1. Inspect first
`python scripts/vve.py doctor` → node, npm, python modules, ffmpeg/ffprobe, blender, network, disk, studio readiness, recommendation.
Never assume a package: if `missing` is non-empty, install it (`pip install …`, `vve.py init-studio`) or choose the fallback.

## 2. Decision table
| Need | Choice | Why |
|---|---|---|
| Captions, overlays, 2.5D illustrated sets, frame-exact sync (all refs) | **Remotion + React/SVG kit** (default) | data-driven, word-anchored, editable, deterministic |
| **Scene sets (default since v1.1)** | **Blender Cycles 3D plates**: `shots3d.py` per video → `vve.py render3d` → kit `Plate` (`<OffthreadVideo>`) under the Remotion captions/overlays | the refs are lit, textured 3D renders; SVG sets scored 6.5–7.5/10 on illustration depth. See `blender/README.md` |
| No Blender / no time for GPU render | SVG kit sets (`scenes.tsx`) — keep `props.svgComponent` so a storyboard can switch back | report "flat 2.5D fallback" in the delivery report |
| Small rotating 3D insert inside an SVG scene | three.js (`@remotion/three`) | only for the fallback path |
| Audio synthesis, mixing, loudness | Python (numpy/soundfile) + FFmpeg | `scripts/audio_synth.py` |
| Voice | edge-tts (online) → faster-whisper alignment of a recorded voice (offline) | word timings drive everything |
| Analysis / QA | Python + OpenCV + FFmpeg | `scripts/*.py` |
| Batch transcode, platform variants | FFmpeg | |
Pick the simplest option that reaches the look. Do not add GSAP/Framer Motion/MoviePy: Remotion's frame-driven model already covers them and they break determinism.

## 3. Versions pinned in the template
remotion / @remotion/* 4.0.445, React 19.2.3, TypeScript 5.9.3, d3-geo 3.1.1, topojson-client 3.1.0, world-atlas 2.0.2 (Natural Earth, public domain).
Fonts: Figtree + Cormorant Garamond via `@remotion/google-fonts` (needs network at first render; falls back to Segoe UI/Arial).

## 4. Fallbacks
| Missing | Fallback |
|---|---|
| Node/npm | Install Node LTS (strongly preferred). If impossible, a Python/PIL frame renderer (draw each frame, pipe to ffmpeg) can be written ad hoc reusing words.json and the caption rules — **not shipped with this skill**; tell the user quality and effort will be worse |
| Network (TTS/fonts/npm) | recorded `public/SLUG/voice_user.wav` + whisper alignment; system fonts; offline npm cache |
| FFmpeg | required — stop and ask the user to install it (docs/installation.md) |
| GPU | strongly recommended for 3D plates (NVIDIA + OptiX: ≈ 1.5–4 s per 1080×1920 frame, 30 s video ≈ 25–60 min); the Remotion pass stays CPU |
