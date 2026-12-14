#!/usr/bin/env python3
"""Extract frames adaptively: an even grid plus extra frames right after every cut.
Usage: python extract_frames.py VIDEO OUTDIR [--every 1.0] [--scenes scenes.json] [--times 1.2,3.4] [--width 540]"""
import argparse, json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from _common import need, summary

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("video"); ap.add_argument("outdir")
ap.add_argument("--every", type=float, default=1.0, help="grid spacing in seconds (0 = no grid)")
ap.add_argument("--scenes", help="detect_scenes.py JSON; adds a frame 0.15 s after each cut")
ap.add_argument("--times", help="comma-separated extra timestamps")
ap.add_argument("--width", type=int, default=540)
a = ap.parse_args(); need("ffmpeg")
dur = summary(a.video)["duration"]
ts = set()
if a.every > 0:
    t = 0.05
    while t < dur: ts.add(round(t, 2)); t += a.every
if a.scenes:
    for c in json.loads(Path(a.scenes).read_text())["cuts"]: ts.add(round(min(c + 0.15, dur - 0.05), 2))
if a.times: ts |= {float(x) for x in a.times.split(",") if x}
out = Path(a.outdir); out.mkdir(parents=True, exist_ok=True)
for t in sorted(ts):
    f = out / f"t{t:07.2f}.jpg"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", a.video, "-frames:v", "1", "-pix_fmt", "yuvj420p",
                    "-vf", f"scale={a.width}:-2", "-q:v", "3", str(f)], check=False)
print(f"{len(ts)} frames -> {out}")
