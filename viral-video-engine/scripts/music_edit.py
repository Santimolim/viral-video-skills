"""Edit a music bed from song excerpts with storytelling effects (VIRAL VIDEO ENGINE, audio step).

  python music_edit.py spec.json OUT.wav

spec.json:
{
  "dur": 68.6, "sr": 48000, "target_rms_db": -20,
  "sources": {"L": "path/a.mp3", "K": "path/b.mp3"},
  "segments": [
    {"src": "L", "in": 30.0, "at": 0.0, "until": 3.35, "fade_in": 0.0, "fade_out": 0.05,
     "fx": [{"type": "brake", "start": 2.62, "dur": 0.7}]},              # turntable stop (pitch + speed to 0)
    {"src": "L", "in": 80.2, "at": 12.93, "until": 14.95, "fx": [{"type": "rewind", "speed": [1.5, 5]}]},  # tape rewind
    {"src": "K", "in": 24, "at": 15.0, "until": 43.75,
     "fx": [{"type": "radio", "start": 36.88, "end": 42.9}, {"type": "speedup", "start": 42.95, "dur": 0.8, "to": 1.8}]},
    {"type": "drone", "at": 54.8, "until": 58.7, "notes": [55, 82.4], "gain_db": -8}
  ]
}
Times in "fx" are absolute output seconds. Each segment is RMS-matched to target_rms_db (+ gain_db), so songs mastered
at different loudness sit at the same level; then fades are applied and segments are summed (overlaps = crossfades).
Digital silence between segments is allowed but QA flags gaps > 1 s: fill them with a drone/crackle or an effect.
"""
import json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
import soundfile as sf

def load(path, sr):
    tmp = Path(tempfile.mkdtemp()) / "x.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-ar", str(sr), "-ac", "2", str(tmp)], check=True)
    x, _ = sf.read(str(tmp)); return x

def varispeed(x, pos0, rates, sr):
    """read x starting at pos0 (samples) with per-output-sample rate array (negative = backwards)"""
    pos = pos0 + np.concatenate([[0], np.cumsum(rates[:-1])])
    pos = np.clip(pos, 0, len(x) - 2); i = pos.astype(int); fr = (pos - i)[:, None]
    return x[i] * (1 - fr) + x[i + 1] * fr

def onepole_lp(x, fc, sr):
    a = 1 - np.exp(-2 * np.pi * fc / sr)
    try:
        from scipy.signal import lfilter
        return lfilter([a], [1, a - 1], x, axis=0)
    except ImportError:
        y = np.zeros_like(x); acc = np.zeros(x.shape[1])
        for k in range(len(x)): acc += a * (x[k] - acc); y[k] = acc
        return y

def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)

def build(spec):
    sr = spec.get("sr", 48000); n = int(spec["dur"] * sr); out = np.zeros((n, 2))
    srcs = {k: load(v, sr) for k, v in spec.get("sources", {}).items()}
    tgt = spec.get("target_rms_db", -20)
    for s in spec["segments"]:
        a, b = int(s["at"] * sr), int(min(spec["dur"], s["until"]) * sr); L = b - a
        if L <= 0: continue
        if s.get("type") == "drone":
            t = np.arange(L) / sr; y = np.zeros(L)
            for k, f in enumerate(s.get("notes", [55.0])):
                for det in (-0.6, 0, 0.6): y += np.sin(2 * np.pi * (f + det) * t + k) / 3
                y += 0.25 * np.sin(2 * np.pi * 2 * f * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.3 * t))
            y *= 0.6 + 0.4 * np.sin(2 * np.pi * t / max(1.0, L / sr) * 0.5) ** 2
            seg = np.stack([y, y], 1)
        else:
            x = srcs[s["src"]]; p0 = int(s["in"] * sr); rates = np.ones(L)
            fx = s.get("fx", [])
            for e in fx:
                if e["type"] == "brake":
                    i0 = int((e["start"] - s["at"]) * sr); d = int(e["dur"] * sr)
                    u = np.clip((np.arange(L) - i0) / d, 0, 1); rates = rates * (1 - u) ** 1.6
                if e["type"] == "speedup":
                    i0 = int((e["start"] - s["at"]) * sr); d = int(e["dur"] * sr)
                    u = np.clip((np.arange(L) - i0) / d, 0, 1); rates = rates * (1 + (e.get("to", 1.8) - 1) * u ** 1.5)
                if e["type"] == "rewind":
                    lo, hi = e.get("speed", [1.5, 5.0]); u = np.arange(L) / L
                    rates = -(lo + (hi - lo) * np.sin(np.pi * u / 2) ** 2)
            seg = varispeed(x, p0, rates, sr)
            for e in fx:
                if e["type"] == "brake":  # silence once stopped
                    i1 = int((e["start"] + e["dur"] - s["at"]) * sr); seg[i1:] = 0
                if e["type"] == "rewind":  # thin, bright tape chatter
                    seg = seg - onepole_lp(seg, 500, sr); seg *= 0.7
                if e["type"] == "radio":
                    i0, i1 = int((e["start"] - s["at"]) * sr), int((e["end"] - s["at"]) * sr)
                    part = seg[i0:i1]; bp = onepole_lp(part, 3200, sr); bp = bp - onepole_lp(bp, 450, sr)
                    bp = np.tanh(bp * 2.2) / 1.6; w = np.ones(len(part)); r = int(0.12 * sr)
                    w[:r] = np.linspace(0, 1, r); w[-r:] = np.linspace(1, 0, r)
                    seg[i0:i1] = part * (1 - w[:, None]) + bp * w[:, None] * 1.6
        live = seg[np.abs(seg).max(1) > 1e-4]
        if len(live): seg = seg * 10 ** ((tgt - rms_db(live) + s.get("gain_db", 0)) / 20)
        fi, fo = int(s.get("fade_in", 0.02) * sr), int(s.get("fade_out", 0.05) * sr)
        if fi: seg[:fi] *= np.linspace(0, 1, fi)[:, None]
        if fo: seg[-fo:] *= np.linspace(1, 0, fo)[:, None]
        out[a:b] += seg[: n - a]
    return out, sr

if __name__ == "__main__":
    if len(sys.argv) < 3: sys.exit(__doc__)
    spec = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    y, sr = build(spec)
    pk = np.abs(y).max()
    if pk > 0.98: y *= 0.98 / pk
    sf.write(sys.argv[2], y, sr); print(f"music bed -> {sys.argv[2]} ({len(y) / sr:.2f} s, {len(spec['segments'])} segments)")
