# Design system (visual design engine)

Source of truth: `references/REFERENCE_STYLE_BIBLE.md` §4–8 and the family file. Constants live in `kit/config.ts`.

## Typography
| Tier | Component | Font / weight / size @1080 w | Colour |
|---|---|---|---|
| Caption | `Caption` (automatic) | Figtree 600, 66 px, line 1.2, block 640 px centred, top 16.8 % | white active, #7D8291 past; keyword box #2E77EB |
| Hero number | `NumberChip` | Figtree 800, 96–130 px, unit 36 % | gold gradient #F8D898→#E2BC66 (green/orange/white tones for categories) |
| Pill | `Pill` | Figtree 700, 30–50 px, uppercase optional with tracking | white on rgba(17,23,37,.86), 2 px light border or concept-colour border |
| Tech label | `TechLabel` | Figtree 700, 19–26 px, tracking .2 em, uppercase, typewriter reveal | white 85 % |
| Plaque | `Plaque` | Cormorant Garamond 700 uppercase | gold on dark-gold plate (F2 history) |
| Myth word | `StrikeWord` | Figtree 900, 100–130 px | cream, struck with concept colour |
Never: outlines on captions, all-caps captions, more than 3 type tiers visible at once.

## Colour
Use the family palette (`STYLES` in config.ts) + one concept colour + gold for numbers. Max 3 saturated hues per frame.
Backgrounds are gradients with atmosphere (stars, haze, particles, sun halo) — never flat fills, never pure #000/#FFF.

## Composition grid (1080×1920)
```
y   0–288   (0–15 %)   sky/atmosphere only
y 288–540   (15–28 %)  CAPTION ZONE — reserved
y 540–1440  (28–75 %)  hero object + overlays (chips/pills beside or above the hero, never on its focal point)
y 1440–1690 (75–88 %)  ground / context / secondary labels
y 1690–1920 (88–100 %) platform UI — nothing essential
x: 40 px side margins for any text
```
Hero size 35–70 % of width. Silhouette figures ≈ 1.05–1.5 scale (420–620 px tall) in wide shots; head profiles at 2–2.6 for "inside the mind".

## Illustration recipe (2.5D SVG look of the refs)
1. Background gradient (family) → 2. atmosphere (stars/haze/sun halo) → 3. far layer (hills/buildings, low contrast) →
4. hero on a ground plane with a light source behind or above → 5. rim/glow on hero edges facing the light →
6. emissive accents (windows, screens, concept glow) with `Glow` (screen blend) → 7. particles near light only.
Write new hero objects as small SVG components in the video's `scenes.tsx`: simple silhouettes + 2–3 defining details,
gradients for volume (top-left light), a soft ellipse shadow on the ground. Promote reusable ones to `kit/world/`.
