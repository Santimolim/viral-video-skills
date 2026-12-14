# Motion, editing & audio measurements

Raw numbers behind the rules in `../references/REFERENCE_STYLE_BIBLE.md`. Produced with `scripts/detect_scenes.py`,
`scripts/analyze_audio.py`, `scripts/transcribe_words.py` and 10 fps strips (`create_contact_sheet.py --start --end --every 0.1`).

## 1. Cuts and shot length [M]
| Ref | Dur | Cuts | Mean shot | Median-ish feel | Mean motion | Note |
|---|---|---|---|---|---|---|
| R01 | 87.1 | 7 | 10.9 | long continuous dives | 1.01 | |
| R02 | 56.6 | 4 | 11.3 | | 0.45 | |
| R03 | 89.6 | 14 | 6.0 | | 0.69 | |
| R04 | 87.7 | 16 | 5.2 | | 1.00 | first second motion 6.0 (opening reveal) |
| R05 | 98.7 | 9 | 9.9 | | 0.89 | |
| R06 | 93.0 | 20 | 4.4 | | 0.92 | |
| R07 | 92.9 | 11 | 7.7 | | 0.88 | |
| R08 | 86.2 | 16 | 5.1 | | 1.50 | |
| R09 | 47.7 | 1 | 23.9 | one room, one camera path | 1.51 | |
| R10 | 90.2 | 13 | 6.4 | | 0.61 | |
| R11 | 73.7 | 3 | 18.4 | one object | 0.63 | |
| R12 | 70.4 | 6 | 10.1 | | 0.31 | calmest |
| R13 | 52.1 | 15 | 3.3 | fly-throughs | 3.12 | most kinetic |

Motion = mean absolute luma difference between consecutive frames × 100 (90×160 downscale). Static hold ≈ 0.05; slow push ≈ 0.3–1; fast reveal ≈ 5+.

**Visual change rate [O]**: although cuts are 4–11 s apart, *something new appears every 1.5–2.5 s* inside the shot (pin, chip, label, card, beam, figure pose). Counted on R04 0–20 s: 11 overlay events + 3 cuts in 20 s → one visual event every ~1.4 s.

## 2. Transition anatomy (R04, 10 fps strips) [M/O]
- **Cut on word** (2.77 s): cut lands on the stressed word "uno"; no flash, no blur. Incoming globe shot starts ~120 % scale and pulls back to 100 % in ≈ 0.6 s (ease-out), then drifts.
- **Cut on sentence boundary** (9.38 s): cut inside the 0.4–1.0 s breath pause; new caption chunk "¿Qué" appears 0.07 s after the cut.
- **Caption chunk exit**: whole chunk blurs + fades in ≈ 0.1 s (10.05 s frame shows the blur state).
- **Overlay build** (44.4–46.4 s): cards pop with ≈ 70 ms stagger, each scale ≈ 0.8→1 with a slight tilt→0 (spring with small overshoot); counter steps 2→5→8 over ≈ 0.6 s; gold borders follow the counter; a final blur turns 2 cards into "cloudy" cards.
- **Keyword box**: appears ≈ 0.1 s after its word turns white (3.25 → 3.35 s), scale-in from ~95 %.

## 3. Camera [O]
- Every shot moves: slow push-in or pull-back (≈ 2–6 % scale over the shot), slow tilt (R04 mountain ruler tilts up while chip counts), lateral drift (globe rotates under pins).
- Opening second is the fastest move of the video (R04 dome → reveal; R13 wheel swing; R01 pen pushes into glass).
- Scale dives (R01 phone → grid → tile) use continuous zoom through ~3 levels instead of cuts.
- No handheld shake anywhere; no Dutch angles except R13 fly-through.

## 4. Narration [M]
| Ref | Words | Words/s | First word | F0 median (Hz) | F0 p10–p90 |
|---|---|---|---|---|---|
| R01 | 300 | 3.48 | 0.0 | 125 | 88–205 |
| R04 | 225 | 2.59 | 0.0 | 133 | 110–185 |
| R11 | 194 | 2.67 | 0.0 | 148 | 116–213 |
| R12 | 200 | 2.90 | 0.0 | 133 | 106–197 |
| R02 / R05 / R09 / R10 / R13 | – | – | – | 138 / 131 / 123 / 138 / 110 | |

- All narrators fall in the adult-male pitch range with a wide intonation span (p90 ≈ 1.5× median → expressive, not monotone). [M]
- Accent: Latin-American Spanish (seseo, "carro", "celular") [O from transcripts]. Voice gender/identity beyond pitch: [?] not claimed.
- Sentence pauses 0.4–0.6 s typical (mean gap in pauses ≥ 0.3 s: 0.42–0.58 s; R13 0.84 s). [M]
- Delivery is short declarative sentences, 6–14 words, many with a colon reveal ("Primero, altura." "Resultado: 8 de cada 10").

## 5. Mix [M]
| Ref | Integrated LUFS | True peak | LRA | Pause RMS (dBFS) | Pause spectral centroid | Interpretation |
|---|---|---|---|---|---|---|
| R01 | −14.1 | +0.6 | 2.4 | −50 | 2.6 kHz | near-silent bed / room |
| R02 | −21.0 | −5.0 | 2.6 | −62 | 3.4 kHz | voice only |
| R04 | −14.8 | −0.1 | 4.6 | −49 | 2.9 kHz (tonal) | very quiet bed |
| R05 | −14.6 | −0.4 | 3.9 | −37 | 0.74 kHz tonal | soft pad |
| R09 | −14.3 | −0.7 | 2.9 | −53 | 2.6 kHz | near-silent |
| R10 | −14.2 | −0.3 | 2.3 | −41 | 4.2 kHz | ambience (crackle/air) |
| R11 | −14.2 | −0.4 | 3.5 | −73 | – | voice only |
| R12 | −14.2 | −0.8 | 2.8 | −35 | 0.67 kHz tonal | soft pad |
| R13 | −14.4 | −0.2 | 3.3 | −27.5 | 1.1 kHz | audible music |

- Target: **−14 LUFS integrated, true peak ≤ −1 dBTP** (refs run hotter at −0.1…+0.6 dBTP — we keep the loudness but not the overs).
- Music, when present, sits ~20–25 dB under the voice during speech; never competes. Low LRA (2.3–4.8) → heavy voice compression/levelling.
- SFX: transcripts and onset density (4.2–7.2 onsets/s, mostly syllables) show no prominent hits; **[I]** subtle UI pops/whooshes at most. Our default: very soft synthesized pops on chip/card entries, −24 dB under voice.
