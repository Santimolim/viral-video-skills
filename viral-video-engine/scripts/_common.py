"""Shared helpers for viral-video-engine scripts (ffprobe/ffmpeg wrappers)."""
import json, shutil, subprocess, sys
from pathlib import Path

def need(tool):
    p = shutil.which(tool)
    if not p:
        sys.exit(f"ERROR: '{tool}' not found on PATH. Install it (see docs/installation.md).")
    return p

def run(cmd, check=True):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if check and r.returncode != 0:
        sys.exit(f"ERROR running {' '.join(map(str, cmd[:6]))}...:\n{r.stderr[-1500:]}")
    return r

def probe(path):
    need("ffprobe")
    r = run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", str(path)])
    return json.loads(r.stdout)

def fps_of(stream):
    num, den = (stream.get("avg_frame_rate") or stream.get("r_frame_rate") or "0/1").split("/")
    return round(float(num) / float(den), 3) if float(den) else 0.0

def summary(path):
    d = probe(path)
    v = next((s for s in d["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in d["streams"] if s["codec_type"] == "audio"), None)
    out = {"file": str(Path(path).name), "duration": round(float(d["format"].get("duration", 0)), 3),
           "size_mb": round(int(d["format"].get("size", 0)) / 1e6, 2),
           "bitrate_kbps": round(int(d["format"].get("bit_rate", 0)) / 1e3)}
    if v:
        w, h = int(v["width"]), int(v["height"])
        rot = 0
        for sd in v.get("side_data_list", []) or []:
            rot = int(sd.get("rotation", 0) or 0)
        if abs(rot) == 90: w, h = h, w
        out.update({"width": w, "height": h, "aspect": f"{w/h:.4f}", "fps": fps_of(v),
                    "vcodec": v.get("codec_name"), "pix_fmt": v.get("pix_fmt"),
                    "frames": int(v.get("nb_frames", 0) or 0)})
    out["has_audio"] = a is not None
    if a:
        out.update({"acodec": a.get("codec_name"), "sample_rate": int(a.get("sample_rate", 0)),
                    "channels": a.get("channels")})
    return out
