# QA report — procrastinacion.mp4

**Verdict: PASS**

- ✅ resolution 1080x1920 (expected 1080x1920)
- ✅ fps 30.0 (expected 30.0)
- ✅ video codec h264
- ✅ pixel format yuv420p (yuv420p plays everywhere)
- ✅ audio stream present
- ✅ audio codec aac
- ✅ duration 38.50s vs storyboard 38.47s
- ✅ black frames: 0
- ✅ white/flash frames: 0
- ✅ static holds ≥1.0 s: none
- ✅ unplanned visual jumps: none
- ✅ planned cuts without visible change: none
- ✅ uncovered frame edges (camera moved past the set): none
- ✅ caption-zone background too bright for white text in 0/77 samples
- ✅ loudness -14.1 LUFS (target −14 ±1.5)
- ✅ true peak -1.4 dBTP (target ≤ −1)
- ✅ audio starts at 0.13s (voice should start on frame 0)
- ✅ A/V sync: first audio 0.13s vs first caption word 0.05s
- ✅ clipped samples: 0
- ✅ last 0.2 s level -34.2 dB (should fade, not cut)
- ℹ️ frames 1155, mean motion 0.47 (refs 0.3–1.5; R13 3.1)

Visual review: `sheet.jpg` (every 1.5 s) and `scene_starts.jpg` (0.6 s into every scene) — inspect them with the checklist in quality-control/qc-protocol.md §3.
