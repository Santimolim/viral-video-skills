"""Visor — prepare a short-form video for a viewer-retention review.

  python visor_prep.py VIDEO.mp4 --out DIR [--words words.json] [--voice voice.wav] [--script narration.txt] [--refs REFS_DIR]
  --refs (default ~/Videos/viral-video-engine/refs_raw): also writes hook_vs_refs.jpg = our 0-3 s next to the 0-3 s of
  the user's favourite references (R16-R20) at 2 fps, and a hook benchmark block in timeline.md

Writes to DIR:
  hook.jpg          first 3 s at 10 fps (30 tiles, timestamped) — the stop-scroll test
  strip_NN.jpg      the whole video at 2 fps, 12 s per sheet (24 tiles, timestamped, cut markers)
  metrics.json      per-second signals (see below) + detected flags
  timeline.md       human-readable per-second table + flags, the Visor reads this next to the sheets

Per-second signals (all measured, none guessed):
  change     mean absolute frame difference (0-255 scale) -> how much the picture moves
  cut        hard cut detected in that second
  novelty    1 - max similarity (colour histogram) to anything shown more than 4 s earlier -> is this new to the eye?
  cap_luma   mean luma of the caption band (y 15-30 %) -> readability of the karaoke captions on top
  loud       audio RMS dBFS of the final mix
  words      words spoken in that second (from words.json) + the sentence being spoken
  pitch_st   (if --voice) semitone spread of the voice inside the second -> flat delivery shows as ~0
Flags: static (change < 2.5 for >= 2 s), repeat (novelty < 0.12 for >= 3 s), dark_caption_band (cap_luma > 150),
silence (mix < -45 dBFS for >= 0.6 s), fast_speech (> 4.2 w/s), slow_speech (< 1.6 w/s over a sentence),
long_sentence (> 16 words), monotone (pitch spread < 1.5 st over a sentence), late_first_word (> 0.4 s).
"""
import argparse, json, subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

def probe(v):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(v)], capture_output=True, text=True)
    return float(r.stdout.strip())

def frames(v, fps, w, h, t0=0.0, dur=None):
    d = Path(tempfile.mkdtemp())
    cmd = ["ffmpeg", "-v", "error", "-y", "-ss", str(t0), "-i", str(v)] + (["-t", str(dur)] if dur else []) + ["-vf", f"fps={fps},scale={w}:{h}", str(d / "f%05d.png")]
    subprocess.run(cmd, check=True)
    return [Image.open(p).convert("RGB") for p in sorted(d.glob("f*.png"))]

def font(sz):
    for f in ("C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf", "/System/Library/Fonts/Helvetica.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"):
        try: return ImageFont.truetype(f, sz)
        except OSError: pass
    return ImageFont.load_default()

def sheet(imgs, labels, cols, path, marks=()):
    w, h = imgs[0].size; rows = (len(imgs) + cols - 1) // cols
    S = Image.new("RGB", (cols * w, rows * (h + 22)), (18, 18, 18)); d = ImageDraw.Draw(S); F = font(15)
    for i, (im, lb) in enumerate(zip(imgs, labels)):
        x, y = (i % cols) * w, (i // cols) * (h + 22)
        S.paste(im, (x, y + 22)); d.text((x + 4, y + 3), lb, fill=(255, 210, 90) if i in marks else (220, 220, 220), font=F)
        if i in marks: d.rectangle([x, y + 22, x + w - 1, y + 22 + h - 1], outline=(255, 80, 60), width=3)
    S.save(path, quality=88)

def mmss(t): return f"{int(t // 60)}:{t % 60:04.1f}"

def hist(a):
    q = (a // 32).astype(int); idx = q[..., 0] * 64 + q[..., 1] * 8 + q[..., 2]
    hh = np.bincount(idx.ravel(), minlength=512).astype(float); return hh / hh.sum()

def audio_rms(v, sr=16000):
    d = Path(tempfile.mkdtemp()) / "a.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(v), "-ac", "1", "-ar", str(sr), str(d)], check=True)
    import soundfile as sf
    x, _ = sf.read(str(d)); return x, sr

def pitch_track(x, sr, hop=0.02):
    """crude autocorrelation f0 (70-400 Hz) every hop s; 0 where unvoiced"""
    n = int(0.04 * sr); H = int(hop * sr); out = []
    lo, hi = int(sr / 400), int(sr / 70)
    for i in range(0, len(x) - n, H):
        w = x[i:i + n] * np.hanning(n)
        if np.sqrt(np.mean(w ** 2)) < 0.01: out.append(0.0); continue
        ac = np.correlate(w, w, "full")[n - 1:]; ac /= ac[0] + 1e-9
        k = lo + int(np.argmax(ac[lo:hi])); out.append(sr / k if ac[k] > 0.45 else 0.0)
    return np.array(out), hop

FAV = ["R16", "R17", "R18", "R19", "R20"]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video"); ap.add_argument("--out", required=True); ap.add_argument("--words"); ap.add_argument("--voice"); ap.add_argument("--script")
    ap.add_argument("--refs", default=str(Path.home() / "Videos" / "viral-video-engine" / "refs_raw"))
    a = ap.parse_args(); out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    dur = probe(a.video)
    # hook: 0-3 s at 10 fps
    hk = frames(a.video, 10, 216, 384, 0, 3.0)
    sheet(hk, [f"{i / 10:.1f}s" for i in range(len(hk))], 10, out / "hook.jpg")
    # hook next to the favourites' hooks (0, 0.5 ... 3.0 s); refs are private study material, the sheet stays local
    rows, labels = [], []
    ours = frames(a.video, 2, 216, 384, 0, 3.5)[:7]
    rows += ours; labels += [f"NOSOTROS {i / 2:.1f}s" for i in range(len(ours))]
    for rid in FAV:
        rp = Path(a.refs) / f"{rid}.mp4"
        if rp.exists():
            fr_ = frames(str(rp), 2, 216, 384, 0, 3.5)[:7]
            rows += fr_; labels += [f"{rid} {i / 2:.1f}s" for i in range(len(fr_))]
    if len(rows) > len(ours):
        sheet(rows, labels, 7, out / "hook_vs_refs.jpg")
    # whole video at 4 fps for metrics, 2 fps for sheets
    fr = frames(a.video, 4, 108, 192)
    arr = [np.asarray(f).astype(np.int16) for f in fr]
    diff = [0.0] + [float(np.abs(arr[i] - arr[i - 1]).mean()) for i in range(1, len(arr))]
    hists = [hist(x) for x in arr]
    cuts = [i for i in range(1, len(arr)) if diff[i] > 38 or (diff[i] > 18 and 1 - np.minimum(hists[i], hists[i - 1]).sum() > 0.45)]
    nov = []
    for i in range(len(arr)):
        old = [j for j in range(0, max(0, i - 16))]
        nov.append(1.0 if not old else float(1 - max(np.minimum(hists[i], hists[j]).sum() for j in old)))
    cap = [float(x[int(0.15 * 192):int(0.30 * 192)].mean()) for x in arr]
    x, sr = audio_rms(a.video)
    N = int(np.ceil(dur)); sec = []
    W = json.loads(Path(a.words).read_text(encoding="utf-8")) if a.words else []
    # sentences from words (punctuation)
    sents, cur = [], []
    for w in W:
        cur.append(w)
        if w["w"].rstrip("»\"'").endswith((".", "?", "!", "…", ":")): sents.append(cur); cur = []
    if cur: sents.append(cur)
    pt = None
    if a.voice:
        import soundfile as sf
        v, vsr = sf.read(a.voice); v = v.mean(1) if v.ndim > 1 else v
        if vsr != 16000:
            idx = np.arange(0, len(v), vsr / 16000).astype(int); v = v[idx[idx < len(v)]]
        pt, phop = pitch_track(v, 16000)
    def st_spread(t0, t1):
        if pt is None: return None
        seg = pt[int(t0 / phop):int(t1 / phop)]; seg = seg[seg > 0]
        return None if len(seg) < 5 else float(np.std(12 * np.log2(seg / np.median(seg))))
    for s in range(N):
        i0, i1 = s * 4, min(len(arr), s * 4 + 4)
        a0, a1 = int(s * sr), int(min(len(x), (s + 1) * sr))
        loud = 20 * np.log10(np.sqrt(np.mean(x[a0:a1] ** 2)) + 1e-9) if a1 > a0 else -120
        ws = [w for w in W if s <= w["s"] < s + 1]
        sn = next((" ".join(w["w"] for w in S_) for S_ in sents if S_[0]["s"] <= s + 0.5 <= S_[-1]["e"] + 0.3), "")
        sec.append({"t": s, "change": round(float(np.mean(diff[i0:i1])) if i1 > i0 else 0, 1), "cut": any(i0 <= c < i1 for c in cuts),
                    "novelty": round(float(np.mean(nov[i0:i1])) if i1 > i0 else 0, 2), "cap_luma": round(float(np.mean(cap[i0:i1])) if i1 > i0 else 0),
                    "loud": round(float(loud), 1), "words": " ".join(w["w"] for w in ws), "sentence": sn, "pitch_st": st_spread(s, s + 1)})
    flags = []
    def runs(pred, minlen):
        r, st = [], None
        for i, e in enumerate(sec + [None]):
            ok = e is not None and pred(e)
            if ok and st is None: st = i
            if not ok and st is not None:
                if i - st >= minlen: r.append((st, i))
                st = None
        return r
    for s0, s1 in runs(lambda e: e["change"] < 2.5 and not e["cut"], 2): flags.append({"t0": s0, "t1": s1, "flag": "static", "note": "imagen casi quieta"})
    for s0, s1 in runs(lambda e: e["novelty"] < 0.12, 3): flags.append({"t0": s0, "t1": s1, "flag": "repeat", "note": "se parece a algo ya visto"})
    for s0, s1 in runs(lambda e: e["cap_luma"] > 150, 1): flags.append({"t0": s0, "t1": s1, "flag": "bright_caption_band", "note": "subtítulo sobre fondo claro"})
    # audio silences at 100 ms resolution
    hop = int(0.1 * sr); fr_db = [20 * np.log10(np.sqrt(np.mean(x[i:i + hop] ** 2)) + 1e-9) for i in range(0, len(x) - hop, hop)]
    st = None
    for i, d in enumerate(fr_db + [0]):
        if d < -45 and st is None: st = i
        if d >= -45 and st is not None:
            if i - st >= 6: flags.append({"t0": st / 10, "t1": i / 10, "flag": "silence", "note": "silencio total en la mezcla"})
            st = None
    if W and W[0]["s"] > 0.4: flags.append({"t0": 0, "t1": W[0]["s"], "flag": "late_first_word", "note": "la voz tarda en entrar"})
    sent_rows = []
    for S_ in sents:
        t0, t1 = S_[0]["s"], S_[-1]["e"]; n = len(S_); rate = n / max(0.3, t1 - t0); sp = st_spread(t0, t1)
        txt = " ".join(w["w"] for w in S_); sent_rows.append({"t0": round(t0, 2), "t1": round(t1, 2), "words": n, "wps": round(rate, 2), "pitch_st": None if sp is None else round(sp, 2), "text": txt})
        if n > 16: flags.append({"t0": t0, "t1": t1, "flag": "long_sentence", "note": f"{n} palabras: {txt[:60]}"})
        if rate > 4.2: flags.append({"t0": t0, "t1": t1, "flag": "fast_speech", "note": f"{rate:.1f} pal/s"})
        if rate < 1.6 and n >= 4: flags.append({"t0": t0, "t1": t1, "flag": "slow_speech", "note": f"{rate:.1f} pal/s"})
        if sp is not None and sp < 1.5 and n >= 4: flags.append({"t0": t0, "t1": t1, "flag": "monotone", "note": f"variación de tono {sp:.1f} semitonos"})
        gaps = [S_[k + 1]["s"] - S_[k]["e"] for k in range(n - 1)]
    pauses = [{"t": round(W[k]["e"], 2), "gap": round(W[k + 1]["s"] - W[k]["e"], 2)} for k in range(len(W) - 1) if W[k + 1]["s"] - W[k]["e"] > 0.5]
    # sheets: 2 fps, 24 tiles (12 s) per sheet, cut tiles marked
    fr2 = fr[::2]; cut_tiles = {c // 2 for c in cuts}
    for k in range(0, len(fr2), 24):
        sheet(fr2[k:k + 24], [mmss((k + i) / 2) for i in range(len(fr2[k:k + 24]))], 8, out / f"strip_{k // 24 + 1:02d}.jpg", marks={c - k for c in cut_tiles if k <= c < k + 24})
    flags.sort(key=lambda f: f["t0"])
    meta = {"video": str(a.video), "duration": round(dur, 2), "cuts": [round(c / 4, 2) for c in cuts], "mean_shot": round(dur / (len(cuts) + 1), 2),
            "seconds": sec, "sentences": sent_rows, "pauses_over_0.5s": pauses, "flags": flags}
    (out / "metrics.json").write_text(json.dumps(meta, indent=1, ensure_ascii=False), encoding="utf-8")
    L = [f"# Visor timeline — {Path(a.video).name}", f"duración {dur:.1f} s · {len(cuts)} cortes · plano medio {meta['mean_shot']} s", "",
         "| t | cambio | corte | novedad | luz subt. | dB | palabras |", "|---|---|---|---|---|---|---|"]
    for e in sec: L.append(f"| {mmss(e['t'])} | {e['change']} | {'✂' if e['cut'] else ''} | {e['novelty']} | {e['cap_luma']} | {e['loud']} | {e['words']} |")
    L += ["", "## Frases", "| inicio | fin | pal | pal/s | tono (st) | texto |", "|---|---|---|---|---|---|"]
    for r in sent_rows: L.append(f"| {mmss(r['t0'])} | {mmss(r['t1'])} | {r['words']} | {r['wps']} | {r['pitch_st'] if r['pitch_st'] is not None else '–'} | {r['text']} |")
    L += ["", "## Señales automáticas (no son veredictos: el Visor decide)"] + [f"- {mmss(f['t0'])}–{mmss(f['t1'])} **{f['flag']}** — {f['note']}" for f in flags]
    # hook benchmark against the favourites (measured on their transcripts, criterios.md §1b)
    if W:
        first_end = next((i for i, w in enumerate(W) if w["w"].rstrip("»\"'").endswith((".", "?", "!", "…"))), len(W) - 1)
        q_end = next((W[i]["e"] for i, w in enumerate(W) if "?" in w["w"]), None)
        n3 = sum(1 for w in W if w["s"] < 3)
        L += ["", "## Gancho vs favoritos (R16–R20)", "| medida | nosotros | favoritos |", "|---|---|---|",
              f"| primera palabra | {W[0]['s']:.2f} s | 0,00 s (los 5) |",
              f"| fin de la 1.ª frase | {W[first_end]['e']:.1f} s ({first_end + 1} pal) | 2,6–5,2 s (9–17 pal) |",
              f"| la 1.ª frase es pregunta | {'sí' if '?' in W[first_end]['w'] else 'no'} | sí (los 5) |",
              f"| primera pregunta termina | {'—' if q_end is None else f'{q_end:.1f} s'} | 2,6–5,2 s |",
              f"| palabras en 0–3 s | {n3} | 9–10 |",
              "Mira `hook_vs_refs.jpg`: en los favoritos el sujeto (globo, taza, calle con velas) está compuesto y encendido desde el fotograma 0."]
    if a.script and Path(a.script).exists(): L += ["", "## Guion", Path(a.script).read_text(encoding="utf-8")]
    (out / "timeline.md").write_text("\n".join(L), encoding="utf-8")
    print(f"visor prep -> {out} ({len(cuts)} cuts, {len(flags)} flags, {len(list(out.glob('strip_*.jpg')))} strips)")

if __name__ == "__main__":
    main()
