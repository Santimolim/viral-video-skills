# 3D plates (Blender) — the default look for sets

The references are stylised **3D renders**: real lighting and soft shadows, materials with texture (rock, wood, metal,
skin), glow and bloom, depth of field. Flat SVG cannot reach that, so every scene's *set* is rendered in Blender (Cycles,
GPU) as a "plate" clip, and Remotion keeps doing what it is best at on top of it: captions, chips, pills, timing, audio.

```
storyboard.json scene  {"id": "s01_hook", "component": "Plate", "camera": {"preset": "none"}, "props": {...}, "elements": [...overlays...]}
shots3d.py             SHOTS = {"s01_hook": build_fn, ...}         # same ids; build_fn(V, T) builds + animates the 3D scene
vve.py render3d SLUG   -> Blender renders each shot -> public/SLUG/shots/<id>.mp4 -> kit Plate plays it under the overlays
```
The camera moves in 3D (true parallax), so the 2D camera of Plate scenes is `none`.

## Workflow
1. `vve.py voice SLUG`, write `storyboard.json` (component `"Plate"` for every scene, overlays as before).
2. Write `src/videos/SLUG/shots3d.py` (examples: `blender/examples/` — one per benchmark video).
3. Look check: `vve.py render3d SLUG --still 0.5,1.6 --pct 50 --samples 24` → `out/SLUG/shots3d_sheet.jpg` (seconds are local to each shot). Iterate.
4. Full render: `vve.py render3d SLUG` (100 %, 32 samples + OptiX denoise). One shot only: `--shots s05_pull`.
5. `vve.py stills SLUG …` now shows plates + overlays together; then `render` as usual.

Cost on an RTX 4060 laptop (measured): ≈ 1.2–3 s per 1080×1920 frame at 32 samples → a 25–38 s video ≈ 20–45 min. Without an NVIDIA GPU set
`--samples 16 --pct 75` or expect several hours on CPU.

## `T` — scene timing inside a builder
`T.n` frames in the shot · `T.fps` · `T.dur` seconds · `T.props` the scene's storyboard props ·
`T.f(anchor)` local frame (1-based) of any storyboard anchor (`"w12"`, `"@palabra"`, seconds) · `T.s(anchor)` local seconds.
Key every visual reaction to the word it illustrates: `V.ease_keys(obj, "scale", [(1,(0,0,0)), (T.f("w9"),(0,0,0)), (T.f("w9")+8,(1,1,1))])`.

## `V` — vve3d helpers
| Group | Functions |
|---|---|
| Scene | `setup()` (runner calls it), `star_world(density, milky, tilt)` night sky with two star layers + milky way, `bloom(size, threshold)`, `motion_blur(shutter)` |
| Camera / light | `rig_camera(lens, shift_y, dof)` → (cam, target) with track-to; `camera()`, `light(kind, loc, energy, color, look, size)`, `aim()` |
| Animation | `ease_keys(obj, path, [(frame, value)])` (bezier auto-clamped), `linear(obj)`; per-frame integration pattern in the t01 example (`spin_keys`) |
| Materials | `mat(name, base, rough, metal)`, `emissive(name, color, strength)`, `moon_material()` (procedural craters: bowl + raised rim at 3 scales, maria on the near side), node helpers `_n`, `_math`, `crater_field` |
| Objects — space | `moon(r, marker)`, `earth(r, night, atmo, sun_dir, clouds, borders)` (Natural Earth textures, city lights, clouds, atmosphere, relief bump), `satellite(scale)`, `glow_disk`, `arc_tube` (sweep via `bevel_factor_end`), `dashed_ring`, `glow_shell(r)` (fresnel bubble), `wave_ring` (signal pulse), `corona(...)` + `sky_dome` + `horizon_glow` (eclipses) |
| Objects — world | `golden_world(sun_dir)` sunset sky with sun disk, `haze(loc, size)`, `dunes(...)`, `mesa(r, h)` plateau, `date_palm(h)`, `tree(h)`, `storm_cloud(size)` (+ flicker socket), `city(n)` night grid, `relief_map(texdir, name, path=…)` 3D map from `region_textures.py` with animatable eclipse/route band (`ctl['reveal']`, `ctl['shadow']`) and `xyz(lon, lat)` for pins |
| Objects — props & people | `phone(screen=…)` + `screen_map_material` / `screen_apps_material`, `clock(r)` (hand pivots), `map_pin`, `calendar_page(lines)`, `cabinet()` (drawer that slides), `pot()`, `sprout()`, `brain(size)` (glow socket), `hand(skin)`, `person(height, pose, sit)` (silhouette, origin at the feet), `ghost_material`, `rim_glass_material`, `text_obj` |
| Utilities | `solid_copy(root)` (join a built object into one mesh for cheap `.copy()` instances), `rounded_box`, `light_only(lamp, objs)` (light linking: keep hero key/rim lights off planets/backgrounds), `dust(n, lit)` + `drift_keys`, `wood_material`, `sand_material` |

Every `*_socket` returned by a builder can be animated with `ease_keys(socket, "default_value", …)`.
Print screen positions for Remotion overlays with `bpy_extras.object_utils.world_to_camera_view` (see the t04 `s05_path` and
t05 `s02_masada` examples: pin labels / Pin overlays are placed from those printed coordinates).

Earth textures are generated once from `world-atlas` (Natural Earth, public domain) by `earth_textures.py` into `blender/tex/`.
Regional relief maps: `python blender/region_textures.py STUDIO src/videos/SLUG/tex3d NAME lon0 lon1 lat0 lat1 [iso_numeric_focus]`.

Interrupted renders: `vve.py render3d SLUG --resume` keeps the frames already on disk.
Looks without re-rendering: Plate takes `props.filter` (CSS filter, e.g. `sepia(0.85)` for an archive flashback).

## Look rules for plates (from the style bible)
- One hero object, centre-weighted, lit by a warm key from one side and a cool rim from behind; glow disk behind heroes.
- Keep y 15–28 % (caption band) free of bright detail: aim heroes with `shift_y ≈ 0.06–0.09` so they sit at 55–62 % height.
- Dark environment (world ambient 0.12): light defines the shapes, not the sky.
- Every shot moves: dolly/arc the camera (5–30 %), plus subject motion (spin, orbit, pulse) — no static plates.
- Motion blur on; DOF only on close-ups of objects (f/2.8).
- Overlays (chips, pills) stay in Remotion; never bake text into a plate.
