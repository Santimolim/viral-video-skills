# Global rules

## Autonomy
- Full autonomy is the default: choose, document, continue. Do not ask the user to pick frameworks, styles, scenes, voices.
- Ask only when (a) a fact cannot be known (the user's brand, their own data), or (b) the environment blocks production.
- Never claim a step ran if it did not (render, QA, listening). Mark it "not run" and say why.

## Truth
- No fabricated statistics, studies, quotes or dates. Every number on screen comes from `sources.md`.
- If a chart is illustrative, label it on screen ("esquema, no a escala") and cite the study in a TechLabel.
- Prefer "se parece más a…", "en un estudio…" over absolute claims when the science is nuanced.

## IP & originality
- References teach grammar only. Never reuse their scripts, sentences, characters, sets, compositions, logos, watermarks or channel names.
- Do not imitate a real creator's identity or voice. TTS voices are generic stock voices.
- Music and SFX are generated procedurally by `scripts/audio_synth.py` (original). If the user supplies music, they own the rights question — note it.
- People are silhouettes or generic figures; never a recognisable real person unless the user provides rights and asks.
- Reference videos/frames are private study material: never bundle or publish them.

## Quality floor
- Bible §20 anti-patterns are defects, not taste.
- Text must be readable on a phone: captions 66 px, pills ≥ 30 px, chips ≥ 80 px numerals at 1080 w.
- Safe areas: caption zone y 15–28 %; nothing essential below y 88 % or within 40 px of the sides.
