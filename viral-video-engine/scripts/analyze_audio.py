#!/usr/bin/env python3
"""Audio analysis: loudness (EBU R128), peak, speech/silence map, onset density, waveform PNG.
Usage: python analyze_audio.py MEDIA [--png wave.png] [--out audio.json]"""
import argparse, json, re, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
from _common import need, run

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("media"); ap.add_argument("--png"); ap.add_argument("--out")
a = ap.parse_args(); need("ffmpeg")
r = run(["ffmpeg", "-hide_banner", "-nostats", "-i", a.media, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], check=False)
tail = r.stderr[r.stderr.rfind("Summary:"):]
num = lambda k: (lambda m: float(m.group(1)) if m else None)(re.search(k + r":\s+(-?[\d.]+)", tail))
res = {"file": Path(a.media).name, "integrated_lufs": num("I"), "lra": num("LRA"), "true_peak_dbtp": num("Peak")}
if res["integrated_lufs"] is None:
    res["has_audio"] = False; print(json.dumps(res, indent=1)); sys.exit(0)
res["has_audio"] = True
wav = Path(tempfile.mkdtemp()) / "a.wav"
run(["ffmpeg", "-v", "error", "-y", "-i", a.media, "-vn", "-ac", "1", "-ar", "16000", str(wav)])
import soundfile as sf
x, sr = sf.read(str(wav)); hop = sr // 50  # 20 ms
rms = np.sqrt(np.convolve(x ** 2, np.ones(hop) / hop, "same"))[::hop] + 1e-9
db = 20 * np.log10(rms)
floor = np.percentile(db, 10); thr = max(floor + 10, -45)
active = db > thr
# silence gaps >= 0.25 s
gaps = []; start = None
for i, v in enumerate(active):
    if not v and start is None: start = i
    if v and start is not None:
        if (i - start) * 0.02 >= 0.25: gaps.append([round(start * 0.02, 2), round(i * 0.02, 2)])
        start = None
res.update({"duration": round(len(x) / sr, 2), "active_ratio": round(float(active.mean()), 3),
            "noise_floor_db": round(float(floor), 1), "pauses_ge_250ms": gaps[:80], "n_pauses": len(gaps),
            "clipped_samples": int((np.abs(x) > 0.999).sum())})
try:
    import librosa
    y, _ = librosa.load(str(wav), sr=sr)
    on = librosa.onset.onset_detect(y=y, sr=sr, units="time")
    res["onsets_per_sec"] = round(len(on) / (len(y) / sr), 2)
    tempo = librosa.beat.beat_track(y=y, sr=sr)[0]
    res["tempo_bpm_estimate"] = round(float(np.atleast_1d(tempo)[0]), 1)
    S = np.abs(librosa.stft(y)); cent = librosa.feature.spectral_centroid(S=S, sr=sr)
    res["spectral_centroid_hz"] = round(float(np.median(cent)))
except Exception as e:
    res["librosa"] = f"skipped: {e}"
if a.png:
    from PIL import Image, ImageDraw
    W, H = 1600, 220; im = Image.new("RGB", (W, H), (18, 18, 22)); d = ImageDraw.Draw(im)
    n = len(db)
    for px in range(W):
        seg = db[int(px * n / W):max(int((px + 1) * n / W), int(px * n / W) + 1)]
        v = (max(seg.max(), -60) + 60) / 60
        d.line([(px, H / 2 - v * H / 2.2), (px, H / 2 + v * H / 2.2)], fill=(90, 200, 255) if v * 60 - 60 > thr else (70, 70, 90))
    for s in range(int(len(x) / sr) + 1):
        X = int(s * sr / len(x) * W); d.line([(X, H - 10), (X, H)], fill=(255, 255, 255)); d.text((X + 2, H - 22), str(s), fill=(200, 200, 200))
    im.save(a.png)
txt = json.dumps(res, indent=1)
if a.out: Path(a.out).write_text(txt)
print(txt)
