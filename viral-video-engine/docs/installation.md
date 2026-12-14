# Installation

## 1. Install the skill
Unzip `viral-video-engine.zip` so that `SKILL.md` ends up at one of:
- personal (all projects): `~/.claude/skills/viral-video-engine/SKILL.md`
- project: `<repo>/.claude/skills/viral-video-engine/SKILL.md`

```bash
mkdir -p ~/.claude/skills && unzip viral-video-engine.zip -d ~/.claude/skills/
```
Claude loads it automatically when a request matches the description (e.g. *"Crea un video de 35 segundos sobre…"*).

## 2. System requirements (tested versions)
| Tool | Tested | Notes |
|---|---|---|
| Node.js + npm | 24.13 | Node ≥ 18 works with Remotion 4 |
| FFmpeg + ffprobe | 8.0.1 | must be on PATH |
| Python | 3.14 (3.10+ fine) | run scripts with `python -P` (not `-I`: user site-packages are needed) |
| Python packages | numpy, scipy, opencv-python, soundfile, edge-tts 7.x, faster-whisper (optional) | `pip install numpy scipy opencv-python soundfile edge-tts faster-whisper` |
| Network | TTS (edge-tts), first `npm install`, Google Fonts download at first render | offline: recorded voice + whisper |
| Disk | ~1.2 GB studio (node_modules + Chrome headless) + ~150 MB per video | |
| Blender | ≥ 4.2 (tested 5.2 LTS) | 3D plates; found via `VVE_BLENDER`, PATH or Program Files |
| GPU | NVIDIA recommended (OptiX) | 3D plates ≈ 25–60 min per 30 s video on an RTX 4060 laptop; CPU works but takes hours |

Windows: use Git Bash or PowerShell; set `PYTHONIOENCODING=utf-8` if the console prints accented characters as errors.

## 3. Create the studio (once)
```bash
python ~/.claude/skills/viral-video-engine/scripts/vve.py doctor        # JSON: what is installed + recommendations
python ~/.claude/skills/viral-video-engine/scripts/vve.py init-studio   # copies assets/studio-template -> ~/Videos/viral-video-engine/studio, npm install
```
Other location: `--studio DIR` on every command, or `export VVE_STUDIO=DIR`.

## 4. Verify
```bash
cd ~/Videos/viral-video-engine/studio
python <skill>/scripts/vve.py validate procrastinacion      # bundled example -> PASS
python <skill>/scripts/vve.py stills procrastinacion 1,10    # renders 2 frames -> out/procrastinacion/stills_sheet.jpg
```
