#!/usr/bin/env python3
"""Tile frames from a folder (or a video) into labelled contact sheets.
Usage: python create_contact_sheet.py FRAMES_DIR_OR_VIDEO OUT.jpg [--cols 6] [--thumb 240] [--every 1.0] [--max 48]
When given a video, frames are sampled every --every seconds. Labels show the timestamp."""
import argparse, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(Path(__file__).parent))

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("src"); ap.add_argument("out")
ap.add_argument("--cols", type=int, default=6); ap.add_argument("--thumb", type=int, default=240)
ap.add_argument("--every", type=float, default=1.0); ap.add_argument("--max", type=int, default=48)
ap.add_argument("--start", type=float, default=0.0); ap.add_argument("--end", type=float, default=None)
a = ap.parse_args()
src = Path(a.src); tmp = None
if src.is_file():
    from _common import summary
    dur = summary(src)["duration"]; end = min(a.end or dur, dur)
    tmp = Path(tempfile.mkdtemp()); t = a.start + 0.05; k = 0
    while t < end and k < a.max:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", str(src), "-frames:v", "1", "-pix_fmt", "yuvj420p",
                        "-vf", f"scale={a.thumb}:-2", str(tmp / f"t{t:07.2f}.jpg")], check=False)
        t += a.every; k += 1
    src = tmp
files = sorted(src.glob("*.jpg")) + sorted(src.glob("*.png"))
files = files[:a.max]
if not files: sys.exit("ERROR: no frames found")
ims = [Image.open(f).convert("RGB") for f in files]
w = a.thumb; h = int(ims[0].height * w / ims[0].width)
rows = (len(ims) + a.cols - 1) // a.cols
sheet = Image.new("RGB", (a.cols * w, rows * (h + 22)), (20, 20, 20))
d = ImageDraw.Draw(sheet)
try: font = ImageFont.truetype("arial.ttf", 15)
except OSError: font = ImageFont.load_default()
for i, (im, f) in enumerate(zip(ims, files)):
    x, y = (i % a.cols) * w, (i // a.cols) * (h + 22)
    sheet.paste(im.resize((w, h)), (x, y + 22))
    d.text((x + 4, y + 3), f.stem.lstrip("tf").lstrip("0") or "0", fill=(255, 220, 0), font=font)
Path(a.out).parent.mkdir(parents=True, exist_ok=True)
sheet.save(a.out, quality=85); print(f"sheet {len(ims)} frames -> {a.out}")
