# QC protocol

Three automated layers + one visual review + a bounded correction loop. Never claim a check ran if it did not; when a
check cannot run (no FFmpeg, no browser), say so in the delivery report.

## 1. Storyboard validation — `vve.py validate SLUG` (scripts/validate_storyboard.py)
**Errors (must fix):** unknown style · `words.json` empty or not monotonic · `scenes.tsx` missing or without
`export const SCENES = {…}` · anchor not found / unparsable (scenes, elements, element props such as `strikeAt`,
caption highlights) · first scene not at 0 · non-positive scene · scene component missing or not exported in `SCENES` ·
unknown element type · **overlay centred inside the caption band (y 0.15–0.295)**.
**In-world events:** 3D shots declare their events (light on, pop, pose change, camera move) as anchors in the scene
`"events": ["w7", "w12"]`; they count for the event-density check and get a soft SFX in `vve.py sfx`.
**Warnings (fix or justify in the log):** narration starts after 0.35 s · speech rate outside 2.3–3.9 words/s · scene
< 1 s or longer than the style's max shot (F1/F2 12 s, F3 24 s, F4 26 s) · element in/out outside its scene · overlay in
the bottom platform-UI zone (y > 0.88) · Pill/NumberChip/Plaque/Pin text > 28 chars · no visual event for > 4 s ·
> 1 highlighted keyword in a caption chunk · fewer highlights than max(2, chunks/5) · no CTA verb in the last ~7 s ·
ending does not loop to the opening set (same component or `props.loop`).
Writes `out/SLUG/storyboard_report.json`.

## 2. Render QA — runs automatically after `vve.py render SLUG` (scripts/validate_render.py), or `vve.py qa SLUG`
| Check | Rule | Level |
|---|---|---|
| resolution / fps | 1080×1920, 30 fps (or storyboard meta) | FAIL |
| audio stream present | — | FAIL |
| codec / pixel format | h264, yuv420p (tv range), aac | WARN |
| duration | within 0.25 s of last word + tail | WARN |
| black frames | mean luma < 3 % | FAIL |
| uncovered frame edges | outer band black and flat while the inside is lit (camera moved past the set) | FAIL |
| white/flash frames | ≤ 6 | WARN |
| static holds | frame diff < 0.00035 for ≥ 1.0 s (108×192 proxy) | WARN |
| unplanned visual jumps | diff > 0.12 away from planned cuts | WARN |
| planned cuts without visible change | — | WARN |
| caption-zone brightness | background median > 0.5 in > 10 % of samples (white text unreadable) | WARN |
| loudness / true peak | −14 ± 1.5 LUFS, ≤ −0.5 dBTP | WARN |
| voice start / A/V sync | first audio < 0.35 s and within 0.15 s of the first caption word | WARN |
| clipping / end fade | 0 clipped samples; last 0.2 s below −30 dB | WARN |
Outputs `out/SLUG/qa/report.md|json`, `sheet.jpg` (1 frame / 1.5 s) and `scene_starts.jpg` (0.6 s into every scene).
Verdict: FAIL if any FAIL; "PASS with warnings"; PASS.

## 2b. Reference match — runs after QA (`vve.py style SLUG`, scripts/style_match.py)
Measures the render (luma p5/p50/p95, % pure black, saturation, colourfulness, warmth, big jumps/min, visible changes/s,
motion, longest still, caption-band luma, LUFS) and scores each metric against the p10–p90 range of the favourites
(`--set fav`, default), all 20 refs (`all`) or one family (`family --family F1`). Writes `out/SLUG/style_match/report.md`
(table + "what to change, worst first") and `sheet.jpg` (our frames above R16–R20). Target ≥ 80 % vs the favourites.
It is informational (never blocks), but every metric scored < 0.7 must be fixed or explained in the delivery report.
Baseline 2026-12-28 vs favourites: procrastinación 77 %, objetos-calle v3 77 %, sin-luna 84 %, lambada v3 80 %,
lambada v5 65 % (clipped highlights, too many big jumps, too colourful) — numbers measure closeness to the references,
not taste: the user preferred v5's liveliness, so keep the life and fix the clipping/jumps.

## 3. Visual review checklist (stills sheet before render, `qa/sheet.jpg` after)
Score each item pass / weak / fail. Any **fail** blocks delivery.
1. Frame 0 is a composed, lit scene with the hero object — not a title card, not black.
2. Every shot has ONE readable hero object; it sits in y 0.30–0.85 and is not covered by an overlay.
3. Captions: nothing drawn behind them in y 0.15–0.285 that hurts reading; coloured keyword on the right word.
4. Overlays do not overlap each other or the hero's face/silhouette; text ≥ 24 px at 1080 width.
5. Numbers always have a visual (chip / grid / ruler); every illustrative chart says "esquema, no a escala".
6. Colour discipline: family palette (style file) + at most one concept colour; no pure white backgrounds in F1/F2.
7. Motion: camera or subject moves in every frame pair of the sheet (compare neighbours).
8. Story: sheet read left→right tells the script without audio; the last frame mirrors the first (loop).
9. Originality: nothing resembles a reference's characters, logos, watermarks or exact compositions.
10. Facts on screen match `sources.md` (dates, units, names, decimal separators in the video's language).

11. **Caption band contrast**: the karaoke caption sits on a dark band in every shot (snowy peaks, yellow map countries,
    sunset skies and white paper behind it fail). Fix with a top scrim in the scene component (Lambada:
    `linear-gradient(rgba(6,5,12,.62) 0 → 0 at 38 %)`) *and* by composing the set so its brightest element is below 30 %.
12. **Plaques never repeat the caption.** A gold plaque saying LENTA while the caption says "Lenta." is noise. Plaques are
    for proper nouns the viewer must remember and the punch (¿BRASILEÑA?, ¡GANARON!); everything else is shown in the
    world (light turns cold for "triste", a close-up for "charango", a microphone for "graba", a stamped document).
    Plaques/chips live at sy 0.335 only if no head is there; otherwise sy 0.74.
13. **Characters read on a phone**: faces (eyes + brows + mouth) with an expression that matches the line, no figure
    cut by the frame edge (portrait horizontal FOV is only ~23° at fov 40: frame 2+ people from ≥ 2.5 m), no prop that
    hides a face, no additive glow / bloom blob behind a character (sun discs, glitter strips — check k and alignment).
14. **Viewer pass**: run the `visor` skill on the render (`vve.py visor SLUG`: retention, drop points, script, hook vs
    favourites). The editor checks how well it is made; the Visor checks whether anyone keeps watching.
15. **Favourites check** (bible §0b): few sets that change state, light switches on when named, numbers as gauges in
    the set, places labelled on the object, the last frame = the first framing.

16. **Drawing gate (judged by eye at 1080×1920, blocks delivery).** `style_match` cannot see it: velitas v1 scored 88 % and
    the user called it ugly and generic. Open 4+ full-size frames, one next to a favourite, and answer yes to all:
    would you keep this character as an illustration (face, hair, clothes with folds, hands)? · could this set only be in THIS
    place (real signs, objects, architecture)? · are the edges crisp? · does the frame still show something new after 2 s?
17. **Easter eggs (≥ 1 per scene, listed in the delivery report with times).** One running gag that crosses the video (e.g. a
    cat hidden in every set), 2–3 local in-jokes a native would comment on, one mini-story in the background with a payoff.
    They stay small, outside the caption band, and never compete with the hero object.

18. **Framing gate (blocks delivery).** Check the first, middle AND last frame of every camera setup, including the hard cuts
    inside a shot (velitas v2 passed the automatic QA with 25 setups badly framed). Three passes, cheapest first:
    a. `vve.py framing SLUG` — projects every person, tracked card and HUD item without rendering (~20–45 s). Fix all BLOCKERs, read
       the NITs. It needs `Figure`/`person()`, `cuts()`, `S.hud(…, { name })` and `S.track(card, "calendar")` for important cards.
    b. `vve.py stills` of every setup, or `vve.py framing SLUG --sheets` once there is an MP4 (safe zone drawn on each setup).
    c. The framing inspector agent on the MP4 (`quality-control/agents/`). It sees what geometry cannot: painted faces cut by the
       edge, candles whose flame is hidden, a compass over the country being named, half a prop, text too short to read.
    - **Platform safe zone** (TikTok + Reels + Shorts): x 65–950, y 250–1480 of 1080×1920; right limit 910 below y 860. Captions,
      bubbles, pills, clocks, badges, labels, main faces and the key object of the line stay inside. Never `sy` 0.78–0.9 for
      overlays: use 0.70–0.74, or 0.32–0.35 when nothing is there. Feet, floor and extras may go outside.
    - Nothing bright, no hat/head/sign/garland/moon behind the caption (y 288–538): tallest head or hat starts at y ≥ 29 %.
    - No face, hand or held object cut by an edge at the LAST frame of a push-in; hide characters that end up as slices.
    - Bubbles point at who speaks and never cover a face; overlays are gone BEFORE the cut (`out()` in kit3d/director). In setups
      under 1.5 s use the `hard` mode (full size until the cut): text needs ≥ 0.6 s at full size or it should not exist. If two
      setups are too short for a label each, use ONE label across the cut ("Bogotá y Medellín").
    - The probe also shoots 25 rays at each face and reports what covers it (props, neighbours), painted pixels only.
    - Things painted INSIDE a texture (a shopkeeper in a facade, a statue in a skyline) get cut too: the probe cannot see them.
    When the user allows agents, give this check to a dedicated framing inspector that only reads the MP4 and the code and
    reports measured boxes; apply its fixes, render stills, then have it check the new render.

## 4. Correction loop
For each defect: locate (storyboard vs scene code vs kit) → smallest fix → `vve.py validate` → `vve.py stills SLUG <times of
the defect>` → re-render only when the stills are clean. **Max 3 rounds per defect**; after that, deliver with the defect
listed under "residual issues" in the delivery report. Log every round in `out/SLUG/production-log.md`.

Typical fixes: overlay collision → move `y` by 0.04–0.07 or change `in`; caption over a bright sky → darken the sky top
or add a top gradient in the scene; edge FAIL → reduce camera translation or add `settle`; static hold → add a camera
preset or a subject loop (`Math.sin(lt)` sway); bright flash warnings → shorten `flash`; loudness out → re-run `mix`.
