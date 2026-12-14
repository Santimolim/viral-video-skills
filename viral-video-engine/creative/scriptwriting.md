# Scriptwriting engine

> **Read `creative/script-playbook.md` first** — hook types, skeleton, body devices, endings, CTA bank and 7 templates
> learned from the full transcripts of all 16 references. This file keeps the short rules.

## Shape (Bible §16–17, measured on R04/R11/R12)
| Beat | Time | Job | Example (procrastinación demo) |
|---|---|---|---|
| Hook | 0–3 s | myth-bust or surprising claim about the viewer's world | "Procrastinar no es pereza." |
| Reframe | 3–6 s | the real answer in one line | "Es tu cerebro huyendo de una emoción." |
| Mechanism | 6–60 % | 2–3 numbered or causal beats, each with a concrete image | ansiedad / aburrimiento / miedo → alivio → celular |
| Surprise fact | mid | sourced study/number | future self ≈ another person (fMRI) |
| Turn | 70 % | what to do / twist | "bajar la amenaza: cinco minutos" |
| Payoff fact | 80–90 % | second sourced fact that rewards staying | self-forgiveness study |
| CTA + loop | last 3–6 s | share to a specific person; echoes the hook set | "Envíaselo a quien lo deja todo para mañana." |

## Sentence rules
- 6–14 words per sentence; one idea each. Colon reveals: "Primero, altura." / "Resultado: 8 de cada 10."
- Numbered beats when there are ≥ 2 reasons ("Primero… Segundo… Tercero…").
- Speak to "tú". Present tense. No "hola", no "en este video".
- Each sentence must be drawable — if no image comes to mind, rewrite it.
- Numbers as digits in narration.txt when they will appear on screen (TTS reads "2.800" correctly in es).
- Word budget: seconds × 2.85 (median of the 16 refs; human voice) — TTS at +8 % lands ≈ 3.0 w/s, so use × 2.9 for TTS.
- Target 50–90 s; median sentence 10 words with 1–3-word punch fragments.

## Facts
1. List every claim in `sources.md`: claim · source (author, year, venue, URL) · confidence.
2. Use web search when available; prefer primary papers, agencies, encyclopaedias. Two sources for surprising numbers.
3. Without web access: only textbook-level facts, conservative wording, and mark "unverified online" in the delivery report.
4. Never round in a misleading direction; never invent a percentage to fill a chart (use relative bars + "esquema").

## Keyword highlights (captions.highlights)
One per caption chunk at most, ~1 in 2–3 chunks: the noun/number carrying new information (pereza, emoción, celular, cinco, mañana).

## Output
`narration.txt` = plain text exactly as spoken (punctuation drives caption chunking). Keep a copy of the beat table in brief.md.
