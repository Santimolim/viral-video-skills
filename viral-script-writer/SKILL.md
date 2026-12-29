---
name: viral-script-writer
description: Write a ready-to-record Spanish script for a vertical viral reel/short/TikTok (45–90 s) from a one-line idea, using the hook → question → beats → escalation → callback → CTA structure learned from 20 viral Spanish curiosity reels (5 of them the user's favourites: R16–R20). Researches and sources the facts, picks one of 7 templates (cómo funciona, récord/orgullo local, versus/ranking, qué pasaría si, historia, parábola/psicología, tutorial), times it to ~2.85 words/s, and returns the script plus a beat table with visual notes, caption keywords and sources. Use when the user asks for "un guion", "guion para un reel/TikTok/short", "escríbeme el texto del video sobre X", gives a video idea and wants the narration, or wants hook/CTA variations. Script only — for the full video use viral-video-engine.
---

# Viral script writer

Turns an idea ("¿por qué el cielo es azul?", "Messi vs Cristiano", "objetos que la gente deja en la calle en Canadá")
into a script in the style of the reference reels. Full method: `references/playbook.md` (read it every time — the
skeleton, hook types, body devices, endings, CTA bank and templates A–G live there).

## Workflow
1. **Brief** (don't ask unless something blocks you; use defaults): language Spanish, neutral Latin-American ("tú",
   celular, carro, plata) unless the user's idea is for Spain; length 60 s (≈ 170 words) unless told; audience =
   the country the topic belongs to.
2. **Template**: pick A–G from playbook §7 by the idea's shape. A versus idea → C, a "what if" → D, a person → E, etc.
3. **Facts**: research with web search (standard mode first). Collect 5–8 facts, each with a source; two sources for
   surprising numbers. If you cannot verify a fact, drop it or mark it "(sin verificar)". Never invent numbers.
   Pick the most surprising fact for the 60–75 % escalation slot.
4. **Write hook, question and callback first** — the ending must mirror the hook (playbook §2.6, §5). Offer the open-loop
   ending when the topic allows (last line + first line read as one sentence).
5. **Write the beats**: ~10 words per sentence, a punch fragment every few lines, every number followed by an everyday
   scale, every invisible mechanism explained with a daily-life analogy, "Pero" turns, self-asked mini-questions.
6. **Check**: run `python scripts/check_script.py guion.txt --target 60` (word count, duration at 2.85 w/s, sentence
   lengths, questions, turns, CTA, numbers without scale hints — spelled-out numbers too —, Spain-only words, and the
   favourites' checks: hook type, a twist in sentence 2, a "No es que… es que…" reframe, identity CTA "Envíaselo a
   quien…" + a comment question). Fix what it flags; `--json` for machine output, `--spain` for a Spain audience. Then the manual checklist in
   playbook §8. Confirm no sentence is copied from a reference.
7. **Deliver** in the format below. If the user then wants the video, hand off to the `viral-video-engine` skill
   (its step 4 accepts this narration as-is).

## Output format (reply in Spanish)
```
**Título interno:** … · **Plantilla:** C (versus) · **Duración:** ~62 s (176 palabras)

### Guion (para grabar)
<texto corrido exactamente como se dice; una frase por línea>

### Mapa de beats
| # | Tiempo | Texto | Qué se ve | Palabra clave (subtítulo) |
|---|---|---|---|---|

### Fuentes
- dato → fuente (enlace)

### Variantes
- 2 ganchos alternativos · 1 cierre alternativo · 1 CTA alternativo
```
"Qué se ve" = one drawable image per beat (hero object, number as a physical thing, comparison) so the script is
ready for storyboard. Palabra clave = the one word per caption chunk that carries new info (number or noun).

## Rules
- Mechanics only from the references: never reuse their sentences, jokes, topics, characters or CTAs verbatim.
- No greeting, no "en este video", no "dale like y suscríbete" alone; first word is already content.
- Facts conservative and sourced; health/legal/finance claims hedged and sourced to institutions.
- Human voice target 2.85 words/s; if the user will use TTS, budget × 2.9.
- Keep the user's own wording when they give a draft; improve structure, not their voice, unless asked.
