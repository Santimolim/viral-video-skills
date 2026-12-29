#!/usr/bin/env python3
"""Detect the low-end hits of a music bed -> beats.json [[time_s, strength 0-1], ...] for the three.js "alive" layer.

    python beats.py music.wav beats.json [--lo 35 --hi 160 --gap 0.25 --k 2.6]

Method (proven on the Lambada bed): spectral flux of the 35-160 Hz band (kick + bass), local adaptive threshold
(median + k·MAD over ±1 s, k 2.6), peaks at least `gap` s apart, strength = 0.9·(flux / p90 of the hits). Calibrated on the Lambada
bed: ~2.5 hits/s, about half of them "strong" (>= 0.55). A beat grid (librosa beat_track)
was rejected: it locked to a 3/2 tempo ratio on a real song. Feed the result to kit3d `setHits()`.
"""
import argparse, json, sys
import numpy as np
import soundfile as sf


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("wav"); ap.add_argument("out")
    ap.add_argument("--lo", type=float, default=35); ap.add_argument("--hi", type=float, default=160)
    ap.add_argument("--gap", type=float, default=0.25); ap.add_argument("--k", type=float, default=2.6)
    a = ap.parse_args()
    y, sr = sf.read(a.wav, always_2d=True)
    y = y.mean(1)
    hop, win = 512, 2048
    n = 1 + max(0, (len(y) - win) // hop)
    if n < 4:
        json.dump([], open(a.out, "w")); print("audio too short"); return
    w = np.hanning(win)
    freqs = np.fft.rfftfreq(win, 1 / sr)
    band = (freqs >= a.lo) & (freqs <= a.hi)
    mags = np.empty((n, band.sum()))
    for i in range(n):
        seg = y[i * hop:i * hop + win] * w
        mags[i] = np.abs(np.fft.rfft(seg))[band]
    mags = np.log1p(mags * 20)
    flux = np.maximum(np.diff(mags, axis=0), 0).sum(1)
    flux = np.concatenate([[0], flux])
    t = np.arange(n) * hop / sr
    k = int(sr / hop)  # ~1 s window
    hits = []
    last = -1e9
    for i in range(1, n - 1):
        lo, hi = max(0, i - k), min(n, i + k)
        loc = flux[lo:hi]; med = np.median(loc); mad = np.median(np.abs(loc - med)) + 1e-9
        if flux[i] > med + a.k * mad * 1.4826 and flux[i] >= flux[i - 1] and flux[i] >= flux[i + 1] and t[i] - last >= a.gap:
            hits.append([float(t[i]), float(flux[i])])
            last = t[i]
    if hits:  # strength relative to the hits themselves: p90 hit -> 0.9 (Lambada reference: p10 .25 / p50 .6 / p90 .9)
        v = np.array([h[1] for h in hits]); ref = np.percentile(v, 90) or 1.0
        hits = [[round(h[0], 3), round(float(min(1.0, 0.9 * (h[1] / ref))), 3)] for h in hits]
    json.dump(hits, open(a.out, "w"))
    strong = sum(1 for h in hits if h[1] >= 0.55)
    dur = len(y) / sr
    print(f"{len(hits)} hits ({strong} strong) in {dur:.1f} s -> {a.out}  ({len(hits) / max(dur, 1e-3):.2f}/s)")


if __name__ == "__main__":
    sys.exit(main())
