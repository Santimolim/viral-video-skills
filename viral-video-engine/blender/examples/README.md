# Example shot files (`shots3d.py`) from the five benchmark videos

Copy one next to a storyboard as `src/videos/SLUG/shots3d.py`; shot ids must match the storyboard scene ids.

| File | Shows |
|---|---|
| `t01-luna_shots3d.py` | Moon/Earth orbit, tidal locking, per-frame spin integration |
| `t02-gps_shots3d.py` | phone in the sky, satellite constellation, signal rings, trilateration shells, clocks, city drift |
| `t04-eclipse_shots3d.py` | total eclipse (dome fade, corona, horizon glow), relief map with animated umbra band + pin coordinates, tear-off calendar |
| `t05-semilla_shots3d.py` | desert palms, mesa height-field, lit drawer dust, pot + sprout growth with DOF |
| `procrastinacion_shots3d.py` | sunset hill with lit storm cloud, glass head, phone with apps, ghost future self, brains, sitting figure with aura |

The t04 relief map needs its textures (not shipped, regenerate in ~10 s):
`python blender/region_textures.py STUDIO src/videos/t04-eclipse/tex3d iberia -11 5.5 34.8 44.6 724`
