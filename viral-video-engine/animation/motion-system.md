# Motion system

All timing is in seconds from word anchors; all easing from `kit/ease.ts`.

## Easing vocabulary
| Name | Use | Code |
|---|---|---|
| ease-out (quint-ish) | entrances, draws, counters | `easeOut`, `prog(t,a,b)` |
| ease-in-out | camera keys, object travel | `easeInOut` |
| spring (overshoot ≈ 6 %) | pops of chips, pills, cards, icons | `springT(t - a, 200, 14)` |
| envelope | element life: pop in 0.22 s, out 0.16 s | `envelope(t, in, out)` |
Never linear motion for visible objects (only for continuous loops: rotation, particle drift).

## Entrances / exits (Bible §9, §11)
- Chip/pill pop: scale 0.82→1 spring + fade, 6–9 frames; count-up 0.45–0.8 s.
- Cards: stagger 0.07 s, tilt ±8° → 0.
- Pins: dot pops, ring pulses every 1.6 s, beam draws 0.45 s.
- Lines/beams/rulers: draw-on 0.3–0.5 s.
- Exits: 0.16 s fade/scale-down, or let the hard cut remove them.

## Camera (`kit/Camera.tsx`, Bible §12)
- Presets: `push` (default, 5 %), `pull`, `driftL/R`, `tiltUp/Down`; `keys` for choreography; `settle: true` = cut+settle (118 %→100 % in 0.55 s).
- Opening shot: largest move (e.g. keys s 1.42 → 1.08 in 55 % of the shot).
- Amount guide: calm F2 4–8 %, F1 5–10 %, energetic 12 %+. Holds never static (QA flags ≥ 1 s frozen).
- The camera clamps itself so the world always covers the frame; design sets ~10 % larger than needed when you plan big moves.

## Kinetic typography
Captions are automatic. Extra text animation only for: StrikeWord (myth-busting), NumberChip count-up, TechLabel typewriter.
No bouncing words, no per-letter jitter, no 3D spinning text.

## Character animation (Figure rig)
`pose` can be a timeline `[{at:"@word", pose:"sitSlump"}, {at:"@word2", pose:"stand"}]` (0.4 s blends). Poses:
stand, walk (auto cycle), sit, sitSlump, sitWrite, sitPhone, slump, despair, phone, reach, give, turnAway, meditate.
Root = hip; when switching sit → stand interpolate `y` too (see `Forgive` in the example).

## Transitions
Default hard cut. `transition: "flash"` once per video max (twist/reveal). Scale dives = camera keys to 3–6× then cut at the peak.

## "Alive" layer for three.js scenes (lambada v5, 2026-12-06)
The user called v4 "muerto, apagado". The production was correct but flat. What fixed it is now built into the shared
engine: `kit3d/live.ts` (`setHits`, `pulse`, beams, `Smear`) and `kit3d/Scene3D.tsx` (rim lights, punch, bloom/exposure
breathing, DOF, whips) — every `makeScene3D` video gets it; tune it per shot with `LOOK[id]` (energy, rim, dof, whipIn/Out)
and `Built.energy(f)`. Beats: `vve.py beats SLUG` (scripts/beats.py) after the music. Details:
- **Music-driven pulses.** Detect the low-end hits of the music bed (35–160 Hz spectral flux peaks, local threshold,
  ≥ 0.22 s apart) into `beats.json` [t, strength]. Avoid the librosa beat grid: on the Lambada it locked to a 3/2 ratio.
  `pulse(t)` gives a decaying envelope. On strong hits (≥ 0.55) the fov punches −1.7° and the roll kicks. On every hit,
  exposure breathes +7 %, bloom +0.55, rim lights +70 %, and street bulbs flash and chase. Everything is scaled by a
  per-shot `energy` curve that drops to 0 when the story turns sad.
- **Coloured camera-relative rim lights:** two point lights (decay 2) placed 2 m behind the subject, ±1.5 m to the side.
  Magenta/cyan for party shots, gold/blue for the Andes. Glossy dolls get coloured edges.
- **Less flat fill:** hemisphere light ×0.72. The grade: saturation 1.42, contrast 1.3, edge falloff lifted.
- **Miniature lens:** postprocessing `DepthOfFieldEffect` with `target` = the subject (per shot; the camera's look
  point is often far behind the subject). Bokeh 2.5–5, sharp range 0.9–2.2 m. On maps it gives a tilt-shift look.
  HUD chips/plaques go on layer 1 and are drawn by a second `RenderPass` (clear false, ignoreBackground) **after**
  the depth of field, so they stay sharp.
- **Backgrounds never empty:** coloured bokeh discs and additive volumetric beams (`beam()`: an open cone with a
  fresnel-faded shader) sweeping over voids such as the turntable, court windows and valley light shafts.
- **Whip pans** between chosen shots: the camera yaws 0.6 rad over the last 6 and the first 7 frames, in the same
  direction, with a `Smear` directional-blur pass.
- **Captions:** `"captions": {"mode": "color", "accent": "#FFD24A"}`. The keyword is coloured with a glow and pop,
  without the outlined box. The user dislikes the boxed keyword.

## A camera with an idea (three.js videos)
Feedback that created this section: "se siente muy genérico el movimiento de cámara, encuadres". Twelve slow frontal push-ins are not a camera plan.
1. **One sentence first.** Before any key, write what the camera IS in this story (a needle, a guest at the table, a falling object, a page being
   turned). Every move must follow from that sentence. A new video gets a new sentence.
2. **Plan per shot, in a table:** start frame, end frame, lens, height, what the move reveals, the word it lands on, where it is still. Two shots in
   a row never share height + distance + direction.
3. **Three to five signature moves per video**, each used once: through an object, one dolly zoom, a flight along the subject, a detail that turns
   out to be part of the wide, a fall with the thing that falls. The rest is quiet.
4. **Strokes** (`kit3d/strokes.ts`): `flow(first, [[at, duration, target, ease], …])`; strokes add up, so overlapping ones bend into arcs. `hits` only
   on 1–2 words per shot. `alive` = breathing; ground tremor goes mostly in the SET, not in the lens.
5. **Budget: distance, not speed.** Making a long move slower does not calm it: the picture is replaced all the same. Merge two moves into one,
   or shorten the travel. At most one move per shot may replace the whole picture; big moves last 18–45 frames; 6–10 frame whips are for one or two moments.
   Check with `vve.py style SLUG`: the favourites sit at 7–24 big jumps/min and motion 2–4.5. Above that needs a reason.
6. **Faces on the way.** People half in frame during a rest are a mistake; during a move of a few frames they are fine. If a face is sliced
   at rest, widen the lens, move the person, or leave them out of that setup.
7. **Judge it moving.** Render a draft (`npx remotion render … --scale 0.35`, about 60 % of the full time; the scale must give whole pixels), then look at
   2 fps sheets and at every 6th frame around each move. Stills cannot show a frantic camera.
