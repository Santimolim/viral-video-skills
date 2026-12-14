# Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `Could not find composition SLUG` | registry not regenerated | any of `vve.py validate/stills/voice` rewrites `src/videos/registry.ts` |
| `Scene component X not found` / validator error "not exported in SCENES" | component missing from `export const SCENES = {…}` | add it |
| Functions in props are `undefined` in Studio | Remotion serialises `defaultProps` | pass data, not functions; Root already wraps each video |
| `anchor not found: @palabra` | word changed after re-voicing, or accent/case variant | use `wN` indices (print words.json with indices) or `@palabra#2` |
| Captions drift on numbers | old aligner; edge-tts merges "unos 27 días" into one boundary | fixed in `align_tokens` (splits multi-word boundaries); re-run `voice` |
| `interpolate` / NaN errors | anchor resolved to Infinity (missing prop) | `prog()` is guarded; check the prop anchor exists |
| Black band at top/bottom (QA FAIL "uncovered edges") | camera translated past the set | smaller `x/y` in camera keys, or `settle`; `free: true` only if the set overpaints |
| QA "static holds" | a shot with no camera move and no animation | add a preset (`push` 0.04) or subject sway |
| Caption-zone brightness warning | bright sky/ocean behind white captions | darken scene top or add a top gradient overlay inside the scene |
| `faster-whisper` TypeError `metadata_errors` (PyAV) | PyAV/whisper version mismatch | already bypassed: audio is decoded with ffmpeg → numpy |
| `UnicodeEncodeError: 'charmap'` on Windows | console code page | `export PYTHONIOENCODING=utf-8` |
| `python -I` cannot import cv2 | isolated mode hides user site-packages | run with `python -P` |
| Grey/washed colours in stills | mjpeg full-range extraction | scripts use `-pix_fmt yuvj420p`; final MP4 is re-encoded to tv-range yuv420p |
| Music crash "operands could not be broadcast" | very short final chord segment (fixed) | update `audio_synth.py` (adsr clamps to segment length) |
| TTS fails / offline | no network or edge endpoint change | retry; `--voice es-MX-JorgeNeural`; or record `public/SLUG/voice_user.wav` and run `voice` (whisper alignment) |
| Disk filling up | Remotion keeps webpack bundles | delete `studio/.remotion-tmp/remotion-webpack-bundle-*` and `out/*/video_raw.mp4` of finished videos |
| Render very slow | high `--scale` or many blur filters | stills at `--scale 0.5`; avoid > 6 large `blur()` filters per frame |


## 3D plates (Blender)
| Symptom | Cause / fix |
|---|---|
| "3D shot not rendered" placeholder in stills | `vve.py render3d SLUG` has not produced `public/SLUG/shots/<id>.mp4` yet (or the scene id differs from the `SHOTS` key). |
| Render stopped half-way (session closed, timeout) | `vve.py render3d SLUG --resume` — existing `f_####.jpg` frames are skipped. |
| People/objects half sunk into the ground | Join-built meshes must have their origin at the base: `person()` applies location; do the same for custom joins. |
| Planet fully lit, no terminator | Hero key/rim AREA lights also hit the planet → `V.light_only(lamp, [hero])`. `earth(sun_dir=…)` only places the city lights; the SUN lamp makes the shading. |
| Bokeh/DOF invisible | Scenes are in metres; at 4 m an f/1.2 lens barely blurs. Use `dof=0.3` or move the camera closer. |
| `KeyError … key "W" not found` | Noise `W` input exists only in 4D mode; offset the vector instead. |
| HIP warning in the log | Harmless on NVIDIA machines (AMD backend probe). |
| Slow renders | `--pct 50 --samples 16` for drafts; OptiX denoiser is always on. |

## A black rectangle covers part of the frame for a few frames (three.js shots)
Symptom: QA reports an "unplanned visual jump" at an odd time, and the frame shows a big black block that a single
`remotion still` reproduces. Cause: one NaN/Inf pixel in the HDR buffer. The bloom mip chain then spreads it into a block.
The usual source is `ExtrudeGeometry` with bevel on a large or complex polygon (map countries), which creates degenerate
triangles with NaN normals that only show from some camera poses. Fix: after the extrude, replace non-finite or
zero-length normals with (0,1,0) (see `fiesta/world3d.ts` `map3d`). Keep the `Sanitize` pass
(`min(max(c,0),48)`) right after the RenderPass, before bloom. Do not rely on `isnan()`, because ANGLE/D3D can compile
it away. To find the offending mesh, render the frame as a still and bisect by hiding `S.root` children.
