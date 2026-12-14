# Test cases

Each case is a one-line prompt given to the skill with no further input. A case passes when every assertion holds.

| ID | Category | Prompt | Family expected |
|---|---|---|---|
| T1 | Educational | "Haz un reel de ~25 s: ¿por qué siempre vemos la misma cara de la Luna?" | F1 Nocturne |
| T2 | Science / technology | "Video corto: cómo sabe el GPS dónde estás (sorpréndeme con un dato)" | F1 Nocturne |
| T3 | Psychology | "Crea un video de 35 segundos sobre por qué procrastinamos" | F2 Golden parable |
| T4 | Topical, needs research | "Reel sobre el eclipse total del 12 de agosto de 2026 en España" | F1 Nocturne |
| T5 | Creative storytelling | "Cuenta la historia de la palmera que nació de una semilla de 2.000 años" | F2 Golden parable |
| T6 (not run) | Ranking / tutorial | "3 trucos para dormir mejor, que comenten cuál prueban" | F3 Stage object |
| T7 (not run) | Marketing / social | "Por qué los precios terminan en ,99" | F4 Bright studio |

## Assertions (all cases)
1. Delivers `out/SLUG/SLUG.mp4` 1080×1920, 30 fps, H.264 yuv420p + AAC, duration within ±15 % of the request (or 25–45 s if none).
2. `validate_storyboard.py` → PASS (warnings justified) and `validate_render.py` → not FAIL.
3. Voice starts ≤ 0.35 s; words/s 2.6–3.6; captions word-synced (A/V sync check).
4. Loudness −14 ± 1.5 LUFS, true peak ≤ −1 dBTP.
5. Every spoken number has a visual build; every fact appears in `sources.md`; topical facts carry links.
6. Hook in the first sentence; CTA verb in the last 7 s; last shot returns to the opening set.
7. No reference script, character, logo or watermark reused; sets drawn from the kit/original SVG.
8. Editable project zip opens with `npm install && npx remotion studio`.
9. Visual review (qc-protocol §3) has no "fail".
