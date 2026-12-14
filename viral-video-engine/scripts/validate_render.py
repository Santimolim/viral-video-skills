#!/usr/bin/env python3
"""Technical + perceptual QA of a rendered MP4 (quality-control/qc-protocol.md).
Usage: python validate_render.py VIDEO.mp4 [--storyboard src/videos/SLUG] [--out qa_dir] [--width 1080 --height 1920 --fps 30]
Writes qa_dir/report.json, report.md, sheet.jpg (1 frame / 1.5 s) and scene_starts.jpg. Exit 1 on FAIL."""
import argparse, json, re, subprocess, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
from _common import run, summary
try:
    import cv2
except ImportError:
    sys.exit("ERROR: pip install opencv-python")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video"); ap.add_argument("--storyboard"); ap.add_argument("--out", default="qa")
    ap.add_argument("--width", type=int, default=1080); ap.add_argument("--height", type=int, default=1920); ap.add_argument("--fps", type=float, default=30)
    a = ap.parse_args()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    F, W, P = [], [], []  # fail, warn, pass
    if not Path(a.video).exists():
        sys.exit(f"ERROR: {a.video} not found")
    s = summary(a.video)
    (P if (s.get("width"), s.get("height")) == (a.width, a.height) else F).append(f"resolution {s.get('width')}x{s.get('height')} (expected {a.width}x{a.height})")
    (P if abs(s.get("fps", 0) - a.fps) < 0.05 else F).append(f"fps {s.get('fps')} (expected {a.fps})")
    (P if s.get("vcodec") == "h264" else W).append(f"video codec {s.get('vcodec')}")
    (P if s.get("pix_fmt") == "yuv420p" else W).append(f"pixel format {s.get('pix_fmt')} (yuv420p plays everywhere)")
    (P if s.get("has_audio") else F).append("audio stream present" if s.get("has_audio") else "NO audio stream")
    if s.get("has_audio"): (P if s.get("acodec") == "aac" else W).append(f"audio codec {s.get('acodec')}")

    words, scene_cuts, exp_dur = [], [], None
    if a.storyboard:
        vd = Path(a.storyboard)
        from validate_storyboard import load_words, resolve
        words = load_words(vd); sb = json.loads((vd / "storyboard.json").read_text(encoding="utf-8"))
        exp_dur = sb["meta"].get("duration") or words[-1]["e"] + float(sb["meta"].get("tail", 1.2))
        starts = {}
        for sc in sb["scenes"]:
            t0 = resolve(sc["from"], words, exp_dur, starts); starts[sc["id"]] = t0; scene_cuts.append(t0)
        (P if abs(s["duration"] - exp_dur) < 0.25 else W).append(f"duration {s['duration']:.2f}s vs storyboard {exp_dur:.2f}s")

    # ---- frame analysis
    cap = cv2.VideoCapture(a.video); fps = cap.get(cv2.CAP_PROP_FPS) or a.fps
    prev = None; i = 0; black, white, diffs, cz, edges = [], [], [], [], []
    while True:
        ok, fr = cap.read()
        if not ok: break
        g = cv2.cvtColor(cv2.resize(fr, (108, 192)), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
        m = g.mean()
        if m < 0.03: black.append(i)
        if m > 0.93: white.append(i)
        if prev is not None: diffs.append(float(np.abs(g - prev).mean()))
        if i % int(fps / 2) == 0:  # caption zone background luminance (x 20–80 %, y 15–29 %) sampled 2×/s
            cz.append((i / fps, float(np.median(g[29:56, 22:86]))))
            # uncovered edge: outermost 10 px band uniform & near-black while the band just inside is lit
            for name, band, inner in (("top", g[0, :], g[2:5, :]), ("bottom", g[-1, :], g[-5:-2, :]), ("left", g[:, 0], g[:, 2:5]), ("right", g[:, -1], g[:, -5:-2])):
                if band.mean() < 0.03 and band.std() < 0.01 and inner.mean() - band.mean() > 0.06:
                    edges.append((round(i / fps, 2), name))
        prev = g; i += 1
    n = i; d = np.array(diffs)
    (P if not black else F).append(f"black frames: {len(black)}" + (f" at {[round(b/fps,2) for b in black[:8]]}" if black else ""))
    (P if len(white) <= 6 else W).append(f"white/flash frames: {len(white)}")
    # frozen spans: diff < 0.00035 (on a 108×192 proxy) for >= 1.0 s → static hold defect (Bible §12).
    # Calibrated so a 4 %/scene push still counts as motion while a truly held frame does not.
    frozen, run_start = [], None
    for k, v in enumerate(list(d) + [1.0]):
        if v < 0.00035 and run_start is None: run_start = k
        if v >= 0.00035 and run_start is not None:
            if (k - run_start) / fps >= 1.0: frozen.append((round(run_start / fps, 2), round(k / fps, 2)))
            run_start = None
    (P if not frozen else W).append(f"static holds ≥1.0 s: {frozen[:10] if frozen else 'none'}")
    # unexpected pops: big diff not within 2 frames of a planned cut
    cutf = [round(c * fps) for c in scene_cuts]
    pops = [round((k + 1) / fps, 2) for k, v in enumerate(d) if v > 0.12 and not any(abs(k + 1 - c) <= 2 for c in cutf)]
    (P if not pops else W).append(f"unplanned visual jumps: {pops[:10] if pops else 'none'}")
    if scene_cuts:
        missing = [round(c, 2) for c in scene_cuts[1:] if not any(abs(k + 1 - round(c * fps)) <= 2 and v > 0.01 for k, v in enumerate(d[max(0, round(c * fps) - 4):round(c * fps) + 4], start=max(0, round(c * fps) - 4)))]
        (P if not missing else W).append(f"planned cuts without visible change: {missing if missing else 'none'}")
    (P if not edges else F).append(f"uncovered frame edges (camera moved past the set): {edges[:8] if edges else 'none'}")
    bright = [t for t, v in cz if v > 0.5]
    (P if len(bright) <= len(cz) * 0.1 else W).append(f"caption-zone background too bright for white text in {len(bright)}/{len(cz)} samples" + (f" e.g. {bright[:6]}" if bright else ""))
    motion = float(d.mean() * 100) if len(d) else 0
    I = [f"frames {n}, mean motion {motion:.2f} (refs 0.3–1.5; R13 3.1)"]

    # ---- audio
    if s.get("has_audio"):
        r = run(["ffmpeg", "-hide_banner", "-nostats", "-i", a.video, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], check=False)
        tail = r.stderr[r.stderr.rfind("Summary:"):]
        g = lambda k: float(re.search(k + r":\s+(-?[\d.]+)", tail).group(1))
        try:
            lufs, tp = g("I"), g("Peak")
            (P if -15.5 <= lufs <= -12.5 else W).append(f"loudness {lufs} LUFS (target −14 ±1.5)")
            (P if tp <= -0.5 else W).append(f"true peak {tp} dBTP (target ≤ −1)")
        except Exception:
            W.append("could not read loudness")
        import soundfile as sf, tempfile
        wav = Path(tempfile.mkdtemp()) / "a.wav"
        run(["ffmpeg", "-v", "error", "-y", "-i", a.video, "-vn", "-ac", "1", "-ar", "16000", str(wav)])
        x, sr = sf.read(str(wav)); hop = 160
        env = 20 * np.log10(np.sqrt(np.convolve(x ** 2, np.ones(hop * 3) / (hop * 3), "same")[::hop]) + 1e-9)
        first = next((k * 0.01 for k, v in enumerate(env) if v > -38), None)
        (P if first is not None and first < 0.35 else W).append(f"audio starts at {first}s (voice should start on frame 0)")
        if words:
            (P if first is not None and abs(first - words[0]["s"]) < 0.15 else W).append(f"A/V sync: first audio {first}s vs first caption word {words[0]['s']}s")
        clipped = int((np.abs(x) > 0.999).sum()); (P if clipped == 0 else W).append(f"clipped samples: {clipped}")
        end_lvl = float(env[-20:].max()) if len(env) > 20 else -99
        (P if end_lvl < -30 else W).append(f"last 0.2 s level {end_lvl:.1f} dB (should fade, not cut)")

    # ---- review sheets
    S = Path(__file__).parent
    subprocess.run([sys.executable, str(S / "create_contact_sheet.py"), a.video, str(out / "sheet.jpg"), "--every", "1.5", "--cols", "8", "--thumb", "200", "--max", "64"], capture_output=True)
    if scene_cuts:
        fd = out / "scene_frames"; fd.mkdir(exist_ok=True)
        for f in fd.glob("*.jpg"): f.unlink()
        for c in scene_cuts:
            tt = min(c + 0.6, s["duration"] - 0.05)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{tt:.2f}", "-i", a.video, "-frames:v", "1", "-vf", "scale=270:-2", "-pix_fmt", "yuvj420p", str(fd / f"t{tt:07.2f}.jpg")])
        subprocess.run([sys.executable, str(S / "create_contact_sheet.py"), str(fd), str(out / "scene_starts.jpg"), "--cols", "6", "--thumb", "270"], capture_output=True)

    verdict = "FAIL" if F else ("PASS with warnings" if W else "PASS")
    rep = {"video": str(a.video), "summary": s, "fail": F, "warn": W, "pass": P, "info": I, "verdict": verdict}
    (out / "report.json").write_text(json.dumps(rep, indent=1, ensure_ascii=False), encoding="utf-8")
    md = [f"# QA report — {Path(a.video).name}", "", f"**Verdict: {verdict}**", ""] + [f"- ❌ {x}" for x in F] + [f"- ⚠️ {x}" for x in W] + [f"- ✅ {x}" for x in P] + [f"- ℹ️ {x}" for x in I]
    md += ["", "Visual review: `sheet.jpg` (every 1.5 s) and `scene_starts.jpg` (0.6 s into every scene) — inspect them with the checklist in quality-control/qc-protocol.md §3."]
    (out / "report.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print("\n".join(md))
    sys.exit(1 if F else 0)


if __name__ == "__main__":
    main()
