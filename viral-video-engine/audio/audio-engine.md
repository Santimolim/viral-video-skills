# Audio engine

Measured target (research/motion-and-audio-analysis.md): narration 2.6–3.5 words/s, male voice F0 ≈ 110–150 Hz, music bed
quiet under speech and audible in pauses, integrated loudness ≈ −14.5 LUFS, short airy whooshes on cuts, soft pops on chips.
Everything below is produced by `scripts/vve.py` + `scripts/audio_synth.py`; no third-party music or SFX is used.

## 1. Voice + word timings — `vve.py voice SLUG`
1. Reads `src/videos/SLUG/narration.txt` (plain text, final punctuation; numbers written as the viewer should read them,
   e.g. `20.200`, `1959`, `1 minuto y 48 segundos`).
2. **TTS**: `edge-tts` neural voice (default `es-CO-GonzaloNeural`, `--rate +6%`; alternatives `es-MX-JorgeNeural`,
   female `es-CO-SalomeNeural`, English `en-US-AndrewNeural`). Requires network.
3. **Word boundaries** from the TTS stream. Edge sometimes returns *one* boundary for several words ("unos 27 días") or
   reads digits as one token; `align_tokens` splits multi-word boundaries by spoken length (digits weigh 4×), then maps
   them 1:1 onto the script tokens so captions keep the script's punctuation and capitals.
4. **Pause compression** (`--max-pause 0.55`): silences longer than 0.55 s are shortened and all later timings shifted —
   reference narration never leaves dead air.
5. Writes `public/SLUG/voice.wav` (48 kHz mono) and `src/videos/SLUG/words.json` `[{w,s,e}]`; prints duration and words/s.
   Aim for 2.7–3.5 w/s; if slower, raise `--rate` (max +12 %), if faster, cut words.

**Recorded voice instead of TTS**: put `public/SLUG/voice_user.wav` and run `vve.py voice SLUG` — it aligns your recording
against the script with faster-whisper (`scripts/transcribe_words.py`, CPU fallback) and keeps your audio untouched.

Check after voicing: print `words.json` with indices (`python -c` one-liner in docs/usage.md) — scene boundaries use `wN`.

## 2. Music — `vve.py music SLUG [--mood warm|cosmic|bright|stage|none] [--seed N]`
Original procedural pad: generic diatonic chord loops (4 chords, 2.5–5 s bars) built from detuned sines, soft bells,
one-pole low-pass, fade in/out. Mood defaults by style: golden → warm, nocturne → cosmic, studio → bright, stage → none
(F3 refs are voice + SFX only). Change `--seed` for a different bell pattern. Replace `public/SLUG/music.wav` with any
track you own the rights to — the mixer accepts any WAV.

### 2b. Song excerpts — `vve.py music-edit SLUG` (scripts/music_edit.py)
When the user supplies real songs (the story is *about* a song), edit a bed from excerpts in `src/videos/SLUG/music_edit.json`.
Every segment is **RMS-matched** (`target_rms_db`, default −20) so two songs mastered 7 dB apart sit at the same level,
and the effects tell the story in sound:
- `brake` — turntable stop (speed + pitch to 0) on the word where the mood turns ("nació **llorando**"); follow it with a
  `crackle` SFX instead of digital silence.
- `rewind` — reversed, accelerating tape chatter for "rebobina / años atrás".
- `speedup` — the song accelerates into the next one ("le **suben la velocidad**").
- `radio` — band-pass + soft clip for "la escuchan en una radio".
- `drone` — low tension pad to fill a scene that has no music (a trial, a wait) — never leave > 1 s of digital silence.
Lambada v3 (`src/videos/lambada/music_edit.json`) is the worked example. Rights: user-supplied commercial songs are a
publishing risk — say so in the delivery report.

## 3. SFX + mix
- `vve.py sfx SLUG` derives events from the storyboard: every scene cut → whoosh centred on the cut (flash → stronger),
  every pop-in element (NumberChip, Pill, Pin, Plaque, CardGrid, IconPop, ChoiceList, BigNumerals, Brackets, KeyRow) →
  soft pitch-drop pop. Events are saved in `out/SLUG/events.json`.
  Scene `"transition": "none"` drops the whoosh (e.g. when a `rewind` already covers the cut), `"cut_gain"` scales it.
- Story SFX anchored to words in storyboard `"sfx": [{"at": "w131", "kind": "gavel", "offset": -0.1, "gain": 1}]` —
  kinds: `pop`, `cut`, `flash`, `gavel` (wood knock), `thump` (paper slap / soft impact), `crackle` (`dur`, vinyl
  surface noise), `horn` (two-tone bus horn), `sparkle` (confetti pings). Put one on every physical event the eye sees
  (gavel strike, paper landing, confetti, a radio switching on).
- `vve.py mix SLUG [--music-db -22] [--sfx-db -20] [--no-music] [--no-sfx]`:
  voice + music (RMS-matched to the voice then −22 dB, **ducked 45 %** under speech — storyboard `meta.duck` overrides it, use 0.55 under songs with vocals with a 300 ms release) + SFX (peak
  −20 dB re voice) → 0.4 s fade-out → bus compressor (3:1, −24 dB) + limiter → **two-pass loudnorm −14 LUFS, TP −1.5 dBTP**
  → `public/SLUG/mix.wav`, which the composition plays.
- Measured on the five test renders: −14.1 … −14.2 LUFS, true peak −1.1 … −1.4 dBTP.

## Tuning guide
| Symptom | Fix |
|---|---|
| Music masks consonants | `--music-db -25` |
| Pops feel cheap / too many | `--sfx-db -24`, or remove pop-in elements that do not mark a beat |
| Voice sounds rushed | `--rate +2%` and/or cut words; never compress pauses below 0.4 s |
| Robotic number reading | write the number as words in narration ("veintisiete") and show digits in a NumberChip |
| Silence at start | voice must start ≤ 0.35 s (QA checks it); trim leading silence or remove leading punctuation |

## 1b. Patching lines of an existing voice (script fixes without re-recording everything)
Proven on lambada v4 (2026-12-06). Use it when the Visor or a review changes a few sentences.
1. Generate **only the changed sentences**, in the same voice and with the same settings (for ElevenLabs: same voice,
   model, stability and similarity). Include the sentence before and after each change so the prosody fits, and write
   numbers the way the original was written ("mil novecientos ochenta y cuatro"). Leave the user's editor text as you
   found it.
2. Align the take: `transcribe_words.py take.wav take_whisper.json --model small --lang es --prompt "<text>"`.
3. Splice old and new at the **lowest-energy 10 ms point** between two words. Match the take's speech RMS to the old
   voice. Cap pauses inside the take at ~0.32 s. Use 8 ms fades.
4. Added pauses (to split a long sentence, or to calm a rushed one) go only where the original had real silence. Measure
   the 20 ms on each side of the inserted silence: it must be below −35 dBFS. Connected speech such as "Así que la…" at
   −17 dB sounds like a hiccup: do not cut there.
5. Remap every word index (`SHOT_START`, every `fAt(id, N)`, storyboard `from`/`sfx` `wN`) with an old→new table.
   Remap the times in `music_edit.json` with a warp built from kept-word anchors, and extend the last segment to the new
   end. Fix the caption text (whisper spellings, punctuation, «quotes»).
6. Never overwrite the source voice while iterating: read the old voice from a backup (`out/SLUG/backup_*/`).
Then run `validate` → `music-edit` → `sfx` → `mix` → stills of the changed seconds → `render`.

## Proofread the transcript
When the words come from whisper (user voice without script), read the whole text for sense before choosing shot anchors: mishearings are
burned into the captions and removing a word shifts every later index (velitas: "al anochecer" -> "a la noche ser").
