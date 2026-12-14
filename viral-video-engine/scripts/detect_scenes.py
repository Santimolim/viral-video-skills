#!/usr/bin/env python3
"""Detect cuts / big visual changes and measure motion energy per second.
Uses OpenCV frame differencing on a downscaled copy (fast, no extra deps).
Usage: python detect_scenes.py VIDEO [--threshold 0.28] [--out scenes.json]
Output: cuts (seconds), shot lengths, mean shot length, per-second motion energy."""
import argparse, json, sys
from pathlib import Path
import numpy as np
try:
    import cv2
except ImportError:
    sys.exit("ERROR: opencv-python required (pip install opencv-python numpy)")

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("video"); ap.add_argument("--threshold", type=float, default=0.28,
    help="histogram distance (0-1) above which a frame counts as a cut")
ap.add_argument("--min-gap", type=float, default=0.25, help="min seconds between cuts")
ap.add_argument("--out")
a = ap.parse_args()
cap = cv2.VideoCapture(a.video)
if not cap.isOpened(): sys.exit(f"ERROR: cannot open {a.video}")
fps = cap.get(cv2.CAP_PROP_FPS) or 30
prev_h = prev_g = None; cuts = []; energy = []; i = 0; black = []
while True:
    ok, f = cap.read()
    if not ok: break
    s = cv2.resize(f, (90, 160)); g = cv2.cvtColor(s, cv2.COLOR_BGR2GRAY)
    hsv = cv2.cvtColor(s, cv2.COLOR_BGR2HSV)
    h = cv2.calcHist([hsv], [0, 1, 2], None, [8, 4, 4], [0, 180, 0, 256, 0, 256]); cv2.normalize(h, h)
    if g.mean() < 12: black.append(round(i / fps, 2))
    if prev_h is not None:
        d = cv2.compareHist(prev_h, h, cv2.HISTCMP_BHATTACHARYYA)
        pix = float(np.abs(g.astype(int) - prev_g.astype(int)).mean()) / 255
        energy.append(pix)
        t = i / fps
        if (d > a.threshold or pix > 0.22) and (not cuts or t - cuts[-1] >= a.min_gap):
            cuts.append(round(t, 3))
    prev_h, prev_g = h, g; i += 1
dur = i / fps
bounds = [0.0] + cuts + [dur]
shots = [round(bounds[k + 1] - bounds[k], 3) for k in range(len(bounds) - 1)]
per_sec = [round(float(np.mean(energy[int(s * fps):int((s + 1) * fps)] or [0])) * 100, 2) for s in range(int(dur) + 1)]
res = {"video": Path(a.video).name, "fps": round(fps, 3), "frames": i, "duration": round(dur, 3),
       "cuts": cuts, "n_shots": len(shots), "shot_lengths": shots,
       "mean_shot": round(float(np.mean(shots)), 3), "median_shot": round(float(np.median(shots)), 3),
       "cuts_per_10s": round(len(cuts) / dur * 10, 2) if dur else 0,
       "motion_energy_per_sec": per_sec, "mean_motion": round(float(np.mean(energy or [0])) * 100, 2),
       "black_frames_s": black[:50], "n_black_frames": len(black)}
txt = json.dumps(res, indent=1)
if a.out: Path(a.out).write_text(txt)
print(txt)
