#!/usr/bin/env python3
"""Word-level transcription with faster-whisper (used for reference analysis AND for timing our own voiceover).
Usage: python transcribe_words.py MEDIA OUT.json [--model small] [--lang es]
Output JSON: {"language","duration","words":[{"w","s","e"}], "wps", "segments":[...]}"""
import argparse, json, sys
from pathlib import Path
try:
    from faster_whisper import WhisperModel
except ImportError:
    sys.exit("ERROR: pip install faster-whisper")
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("media"); ap.add_argument("out")
ap.add_argument("--model", default="small"); ap.add_argument("--lang", default=None)
ap.add_argument("--prompt", default=None, help="initial prompt: the known script text improves accuracy")
a = ap.parse_args()
import subprocess, tempfile, numpy as np, soundfile as sf
_wav = Path(tempfile.mkdtemp()) / "a.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.media, "-vn", "-ac", "1", "-ar", "16000", str(_wav)], check=True)
audio = sf.read(str(_wav), dtype="float32")[0]
try:
    m = WhisperModel(a.model, device="cuda", compute_type="float16")
    segs, info = m.transcribe(audio, language=a.lang, word_timestamps=True, initial_prompt=a.prompt, vad_filter=False)
    segs = list(segs)
except Exception:
    m = WhisperModel(a.model, device="cpu", compute_type="int8")
    segs, info = m.transcribe(audio, language=a.lang, word_timestamps=True, initial_prompt=a.prompt, vad_filter=False)
    segs = list(segs)
words = [{"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)} for s in segs for w in (s.words or [])]
speech = sum(w["e"] - w["s"] for w in words)
span = (words[-1]["e"] - words[0]["s"]) if words else 0
res = {"language": info.language, "duration": round(info.duration, 2), "n_words": len(words),
       "wps": round(len(words) / span, 2) if span else 0, "first_word_at": words[0]["s"] if words else None,
       "words": words, "segments": [{"s": round(s.start, 2), "e": round(s.end, 2), "text": s.text.strip()} for s in segs]}
Path(a.out).write_text(json.dumps(res, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"{len(words)} words, {res['wps']} words/s, lang={info.language} -> {a.out}")
