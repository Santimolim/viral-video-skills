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
| three.js shadows crushed to pure black, `style_match` black_pct 20–50 % | the grade converted with `pow(1/2.2)` / `pow(2.2)` while the canvas encodes with the piecewise sRGB curve (0.035 → 0.008 on screen) | kit3d `post.ts` uses exact `toSRGB`/`toLin`; never re-introduce the pow round trip (found 2026-12-28 on luz-del-sol) |
| painted hill/landscape card hides the sky and the sun | card height ≈ 0.34·w and the crest sits at 480/700 of it | `y = crest − 0.234·w` (see `development/kit3d.md`) |
| sun core / yellow glow turns lime | additive white-yellow + grade saturation | tint `#ffe2c0`, `grade: { sat: 1.15 }` for that shot |
| count chip clipped while counting | fixed canvas width | `countChip` now sizes to the final value; use `hud: true` |
| validator: "no visual event for > 4 s" on a 3D video | in-world events live in shot code | list their anchors in the scene `"events"` (also gives each one a soft SFX) |
| flames, suns, lamps look GREY with lime edges | the first soft shoulder `p/(1+max(p-.78,0)*1.6)` went back down above 0.78: the brighter, the greyer | kit3d `post.ts` uses a monotonic exponential roll-off (0.66 → 0.95), fixed on velitas 2026-12-28; older copies of kit3d need the same line |
| stills take minutes | `render_stills.mjs` did not pass `gl: "angle"` (config is CLI-only), so WebGL ran on the CPU, one frame at a time | fixed: one bundle, one browser, `STILLS_POOL` tabs (default 3), ~12-23 s per sheet. Never run two copies at once (webpack cache clash) |
| `validate` rejects `style: "3d"` | missing in `STYLES` | fixed in `validate_storyboard.py` |
| `vve.py framing` says "No tracked people were found" | people drawn with plain `S.card` | use `person()`/`Figure`, or `S.track(mesh, "name")` for cards that must be readable |
| `vve.py framing` misses a setup | the camera is a hand-made `if (f > …)` | build it with `cuts([...])` from `kit3d/director`, it exposes the cut frames |
| candles stand lit in the gaps but not in front of people | flame points are drawn (order 900) before the people cards (1000+) | `candleField(…, { order: 1600 })` |
| faint words of an old sign on a wall | a texture cache key without one of its options | add the option to the `ctex` key |
| a bubble flashes and nobody can read it | `out()` shrinks it 6 frames before an already short setup ends | pass `hard = true`, cut a few frames earlier, or share one label across the cut |
| a large black rectangle in one shot, the rest is fine | a NaN vertex colour or position: a negative base in `**` / `Math.pow`, often from a curve that overshoots 0 | clamp with `Math.max(0, x)` before the power; look at the last function you repainted first |
| a prop jumps to the other side in one frame | its side comes from `Math.sign()` of something that oscillates | use a fixed side |
