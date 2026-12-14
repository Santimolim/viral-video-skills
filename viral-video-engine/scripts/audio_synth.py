#!/usr/bin/env python3
"""Original procedural audio (no licensed material): music beds, UI sound effects and the final mix.
  music OUT.wav --dur 36 --mood warm|cosmic|bright|stage|none [--seed 7]
  sfx   OUT.wav --dur 36 --events events.json        (events: [{"t":1.2,"kind":"pop|cut|flash|gavel|thump|crackle|horn|sparkle","gain":1,"dur":1.5}])
  mix   OUT.wav --voice v.wav [--music m.wav --music-db -22] [--sfx s.wav --sfx-db -20] [--tail 1.2]
Mix: voice levelled, music ducked under speech (sidechain envelope), loudness -14 LUFS, true peak <= -1 dBTP (ffmpeg loudnorm 2-pass)."""
import argparse, json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
try:
    import soundfile as sf
except ImportError:
    sys.exit("ERROR: pip install soundfile numpy")
SR = 48000

def adsr(n, a, r):
    e = np.ones(n); A, R = min(int(a * SR), n // 2), min(int(r * SR), n - n // 2)
    if A: e[:A] = np.linspace(0, 1, A)
    if R: e[-R:] *= np.linspace(1, 0, R)
    return e

def voice(freq, dur, kind="pad", seed=0):
    t = np.arange(int(dur * SR)) / SR; rs = np.random.default_rng(seed)
    if kind == "pad":  # detuned soft saws filtered by averaging -> warm pad
        y = sum(np.sin(2 * np.pi * freq * (1 + d) * t + rs.uniform(0, 6)) * (0.6 ** k) for k, d in enumerate([0, 0.004, -0.005, 0.0021]))
        y += 0.25 * np.sin(2 * np.pi * freq * 2 * t) + 0.12 * np.sin(2 * np.pi * freq * 3 * t)
        return y * (0.8 + 0.2 * np.sin(2 * np.pi * 0.15 * t))
    if kind == "bell":
        return sum(np.sin(2 * np.pi * freq * m * t) * np.exp(-t * (2.5 + k * 1.5)) * g for k, (m, g) in enumerate([(1, 1), (2.76, 0.4), (5.4, 0.2)]))
    return np.sin(2 * np.pi * freq * t)

MOODS = {  # chord progressions in Hz (original, generic diatonic material)
    "warm":   {"chords": [[130.8, 164.8, 196.0, 246.9], [110.0, 130.8, 164.8, 196.0], [87.3, 130.8, 174.6, 220.0], [98.0, 146.8, 196.0, 246.9]], "bar": 4.0, "bell": 0.10},
    "cosmic": {"chords": [[110.0, 164.8, 246.9, 329.6], [98.0, 146.8, 220.0, 329.6], [87.3, 130.8, 220.0, 261.6], [98.0, 146.8, 196.0, 293.7]], "bar": 5.0, "bell": 0.14},
    "bright": {"chords": [[261.6, 329.6, 392.0], [220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [196.0, 246.9, 293.7]], "bar": 2.5, "bell": 0.18},
    "stage":  {"chords": [[146.8, 220.0, 293.7], [130.8, 196.0, 261.6]], "bar": 4.0, "bell": 0.0},
}

def music(dur, mood, seed):
    n = int(dur * SR); out = np.zeros(n)
    if mood == "none": return out
    M = MOODS[mood]; rs = np.random.default_rng(seed); bar = M["bar"]; t0 = 0.0; k = 0
    while t0 < dur:
        ch = M["chords"][k % len(M["chords"])]; L = min(bar + 1.5, dur - t0)
        i0 = int(t0 * SR); seg = sum(voice(f, L, "pad", seed + j) for j, f in enumerate(ch)) / len(ch)
        seg *= adsr(len(seg), 1.2, 1.5); out[i0:i0 + len(seg)] += seg[: n - i0]
        if M["bell"]:
            for b in range(int(bar / (bar / 4))):
                if rs.random() < 0.55:
                    bt = t0 + b * bar / 4; f = ch[rs.integers(len(ch))] * 4
                    bl = voice(f, 2.0, "bell") * M["bell"]; j0 = int(bt * SR)
                    out[j0:j0 + len(bl)] += bl[: max(0, n - j0)]
        t0 += bar; k += 1
    # gentle low-pass (one-pole) + fade in/out
    y = onepole(out, 0.12)
    y *= adsr(n, 1.5, 2.0)
    return y / (np.abs(y).max() + 1e-9) * 0.5

def sfx(dur, events):
    n = int(dur * SR); out = np.zeros(n); rs = np.random.default_rng(3)
    for e in events:
        i0 = int(e["t"] * SR)
        if e["kind"] == "pop":   # soft UI pop: short sine blip with pitch drop
            L = int(0.09 * SR); t = np.arange(L) / SR; f = 900 * np.exp(-t * 18) + 420
            s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 38) * 0.5
        elif e["kind"] in ("cut", "flash"):  # airy whoosh ending on the cut
            L = int(0.32 * SR); t = np.arange(L) / SR; nz = rs.standard_normal(L)
            y = onepole(nz, 0.08)
            s = y * np.sin(np.pi * t / t[-1]) ** 2 * (1.2 if e["kind"] == "flash" else 0.7); i0 -= L // 2
        elif e["kind"] == "gavel":  # wooden knock: hard click + body thump + short room tail
            L = int(0.45 * SR); t = np.arange(L) / SR; nz = rs.standard_normal(L)
            click = onepole(nz, 0.5) * np.exp(-t * 160)
            body = np.sin(2 * np.pi * 190 * t * (1 - 0.15 * t)) * np.exp(-t * 28) + 0.5 * np.sin(2 * np.pi * 420 * t) * np.exp(-t * 45)
            s = (click * 1.4 + body) * 0.9
        elif e["kind"] == "thump":  # paper slap / soft impact
            L = int(0.22 * SR); t = np.arange(L) / SR; nz = onepole(rs.standard_normal(L), 0.25)
            s = (nz * np.exp(-t * 60) + 0.6 * np.sin(2 * np.pi * 90 * t) * np.exp(-t * 30)) * 0.8
        elif e["kind"] == "crackle":  # vinyl surface noise in a silence (dur s)
            L = int(e.get("dur", 1.5) * SR); t = np.arange(L) / SR
            s = onepole(rs.standard_normal(L), 0.05) * 0.06
            for k in rs.integers(0, L - 200, int(e.get("dur", 1.5) * 38)): s[k:k + 60] += rs.standard_normal(60) * np.exp(-np.arange(60) / 9) * (0.2 + 0.5 * rs.random())
            s *= np.minimum(1, np.minimum(t / 0.08, (t[-1] - t) / 0.25)) * 0.8
        elif e["kind"] == "horn":  # two-tone bus horn
            L = int(0.42 * SR); t = np.arange(L) / SR
            sq = lambda f: np.tanh(4 * np.sin(2 * np.pi * f * t))
            s = onepole((sq(370) + sq(466)) * np.where(t < 0.16, 1, np.where(t < 0.2, 0, 1)), 0.18) * np.minimum(1, t / 0.01) * np.minimum(1, (t[-1] - t) / 0.04) * 0.35
        elif e["kind"] == "sparkle":  # confetti / magic: a run of tiny bell pings
            L = int(0.9 * SR); s = np.zeros(L)
            for k in range(14):
                f = 1800 + 2400 * rs.random(); o = int(k * 0.05 * SR); tt = np.arange(L - o) / SR
                s[o:] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 18) * 0.25
        else:
            continue
        s = s * e.get("gain", 1.0)
        i0 = max(0, i0); out[i0:i0 + len(s)] += s[: max(0, n - i0)]
    return out / (np.abs(out).max() + 1e-9) * 0.5 if np.abs(out).max() > 0 else out

def load(p):
    x, sr = sf.read(p, always_2d=False)
    if x.ndim > 1: x = x.mean(1)
    if sr != SR:
        tmp = Path(tempfile.mkdtemp()) / "r.wav"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", p, "-ar", str(SR), "-ac", "1", str(tmp)], check=True); x, _ = sf.read(str(tmp))
    return x

def onepole(x, a):
    try:
        from scipy.signal import lfilter
        return lfilter([a], [1, a - 1], x)
    except ImportError:
        y = np.zeros_like(x); acc = 0.0
        for i in range(len(x)):
            acc += a * (x[i] - acc); y[i] = acc
        return y

def db(x): return 10 ** (x / 20)

def mix(a):
    v = load(a.voice); n = len(v) + int(a.tail * SR); out = np.zeros(n); out[: len(v)] += v
    # speech envelope on 10 ms frames (fast), 300 ms release, for ducking the music under the voice
    hop = int(0.01 * SR); nf = len(v) // hop
    fr = np.sqrt((v[: nf * hop].reshape(nf, hop) ** 2).mean(1) + 1e-12)
    speech = (20 * np.log10(fr + 1e-9) > -40).astype(float)
    k = np.exp(-np.arange(30) / 10.0)
    envf = np.minimum(1, np.convolve(speech, k, "full")[:nf])
    env = np.interp(np.arange(len(v)), np.arange(nf) * hop + hop / 2, envf)
    duck = np.ones(n); duck[: len(v)] = 1 - a.duck * env
    vr = np.sqrt((v ** 2).mean()) + 1e-9
    if a.music:
        m = load(a.music)[:n]; m = np.pad(m, (0, n - len(m)))
        m *= vr / (np.sqrt((m ** 2).mean()) + 1e-9) * db(a.music_db) * duck; out += m
    if a.sfx:
        s = load(a.sfx)[:n]; s = np.pad(s, (0, n - len(s)))
        pk = np.abs(s).max() + 1e-9; s *= (np.abs(v).max() / pk) * db(a.sfx_db); out += s
    out[-int(0.4 * SR):] *= np.linspace(1, 0, int(0.4 * SR))
    tmp = Path(tempfile.mkdtemp()) / "pre.wav"; sf.write(str(tmp), out / (np.abs(out).max() + 1e-9) * 0.7, SR)
    # gentle bus compression (refs LRA 2-5) then two-pass loudnorm -> -14 LUFS, <= -1 dBTP
    comp = tmp.with_name("comp.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af", "acompressor=threshold=-24dB:ratio=3:attack=4:release=90:makeup=4,alimiter=limit=0.7:attack=2:release=40",
                    str(comp)], check=True)
    tmp = comp
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(tmp), "-af", "loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json", "-f", "null", "-"], capture_output=True, text=True)
    i0 = r.stderr.rfind("{"); js = json.loads(r.stderr[i0:r.stderr.index("}", i0) + 1])
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=7:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:"
          f"measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af", af, "-ar", str(SR), a.out], check=True)
    print(f"mix -> {a.out} ({n / SR:.2f} s)")

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument("mode", choices=["music", "sfx", "mix"]); ap.add_argument("out")
ap.add_argument("--dur", type=float, default=30); ap.add_argument("--mood", default="warm"); ap.add_argument("--seed", type=int, default=7)
ap.add_argument("--events"); ap.add_argument("--voice"); ap.add_argument("--music"); ap.add_argument("--sfx")
ap.add_argument("--music-db", type=float, default=-22); ap.add_argument("--sfx-db", type=float, default=-20); ap.add_argument("--tail", type=float, default=1.2); ap.add_argument("--duck", type=float, default=0.45, help="music gain reduction under speech (0.45 = -5 dB)")
a = ap.parse_args()
if a.mode == "music":
    sf.write(a.out, music(a.dur, a.mood, a.seed), SR); print(f"music ({a.mood}) -> {a.out}")
elif a.mode == "sfx":
    ev = json.loads(Path(a.events).read_text()) if a.events else []
    sf.write(a.out, sfx(a.dur, ev), SR); print(f"sfx ({len(ev)} events) -> {a.out}")
else:
    if not a.voice: sys.exit("ERROR: --voice required")
    mix(a)
