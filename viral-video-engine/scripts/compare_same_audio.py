#!/usr/bin/env python3
"""Blind benchmark: our video vs a reference that shares the SAME audio, second by second.

    python compare_same_audio.py OURS.mp4 REF.mp4 --out DIR [--words words.json] [--every 5] [--video]

Protocol: build the video from the audio + words only, do not open the reference until ours is final, then run this.
Writes compare.md (metrics side by side, cuts and visible changes per 10 s, how well changes land on words),
pairs_XX.jpg (same second, ours above / reference below) and, with --video, side_by_side.mp4.
The reference is private study material: keep these outputs local, never publish them.
"""
import argparse, json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from style_match import ORDER, measure

FPS = 15


def luma(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps={FPS},scale=54:96:flags=area,format=rgb24", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, 96, 54, 3).astype(np.float32) / 255


def cuts_events(a):
    a = a[:, 28:]  # below the caption band: the captions themselves are not visual events
    d = np.abs(np.diff(a, axis=0)).mean(axis=(1, 2, 3)); cuts, ev = [], []
    for i in range(len(d)):
        loc = np.median(d[max(0, i - 8):i + 9])
        peak = d[i] >= d[max(0, i - 3):i + 4].max()
        if peak and d[i] > max(0.05, 4 * loc): cuts.append((i + 1) / FPS)
        elif peak and d[i] > max(0.008, 1.8 * loc): ev.append((i + 1) / FPS)
    return cuts, ev


def grab(path, t):
    r = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.2f}", "-i", path, "-frames:v", "1", "-vf", "scale=270:480", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    return Image.frombytes("RGB", (270, 480), r) if len(r) == 270 * 480 * 3 else Image.new("RGB", (270, 480))


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("ours"); p.add_argument("ref"); p.add_argument("--out", required=True); p.add_argument("--words"); p.add_argument("--times"); p.add_argument("--every", type=float, default=5); p.add_argument("--video", action="store_true")
    a = p.parse_args(); os.makedirs(a.out, exist_ok=True)
    m = [measure(x)[0] for x in (a.ours, a.ref)]
    ce = [cuts_events(luma(x)) for x in (a.ours, a.ref)]
    dur = min(x["duration_s"] for x in m)
    L = ["# Same-audio comparison", "", "| metric | ours | reference |", "|---|---|---|"] + [f"| {k} | {m[0][k]} | {m[1][k]} |" for k in ORDER]
    L += [f"| hard cuts | {len(ce[0][0])} | {len(ce[1][0])} |", f"| other visible changes (below captions) | {len(ce[0][1])} | {len(ce[1][1])} |"]
    if a.words:
        ws = np.array([w["s"] for w in json.load(open(a.words, encoding="utf-8"))])
        for n, i in (("cuts", 0), ("changes", 1)):
            v = [float(np.mean([np.abs(ws - t).min() <= 0.1 for t in c[i]]) * 100) if c[i] else 0 for c in ce]
            L.append(f"| {n} landing within 0.1 s of a word start | {v[0]:.0f} % | {v[1]:.0f} % |")
    L += ["", "| seconds | our cuts | ref cuts | our changes | ref changes |", "|---|---|---|---|---|"]
    for s in range(0, int(dur) + 1, 10):
        f = lambda v: sum(s <= t < s + 10 for t in v)
        L.append(f"| {s}-{s + 10} | {f(ce[0][0])} | {f(ce[1][0])} | {f(ce[0][1])} | {f(ce[1][1])} |")
    L += ["", "our cuts: " + ", ".join(f"{t:.1f}" for t in ce[0][0]), "", "ref cuts: " + ", ".join(f"{t:.1f}" for t in ce[1][0])]
    open(os.path.join(a.out, "compare.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")
    ts = [float(x) for x in a.times.split(",")] if a.times else list(np.arange(0.5, dur, a.every))
    for k in range(0, len(ts), 8):
        g = ts[k:k + 8]; im = Image.new("RGB", (270 * len(g), 1000), (14, 14, 18)); dr = ImageDraw.Draw(im)
        for i, t in enumerate(g):
            im.paste(grab(a.ours, t), (270 * i, 20)); im.paste(grab(a.ref, t), (270 * i, 520)); dr.text((270 * i + 6, 4), f"{t:.1f}s OURS", fill=(255, 210, 74)); dr.text((270 * i + 6, 504), f"{t:.1f}s REF", fill=(140, 200, 255))
        im.save(os.path.join(a.out, f"pairs_{k // 8 + 1:02d}.jpg"), quality=88)
    if a.video:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.ours, "-i", a.ref, "-filter_complex", "[0:v]fps=30,scale=720:1280,setsar=1[a];[1:v]fps=30,scale=720:1280,setsar=1[b];[a][b]hstack=shortest=1[v]", "-map", "[v]", "-map", "0:a", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart", os.path.join(a.out, "side_by_side.mp4")], check=True)
    print("\n".join(L))


if __name__ == "__main__":
    main()
