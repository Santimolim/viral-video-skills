# Delivery report — {{TITLE}}

| | |
|---|---|
| Final video | `out/{{SLUG}}/{{SLUG}}.mp4` — {{duration}} s · 1080×1920 · 30 fps · H.264/AAC · {{size}} MB |
| Editable project | `out/{{SLUG}}/{{SLUG}}_project.zip` (Remotion source, storyboard, mix, reports) |
| Style family · concept | F? {{name}} · {{metaphor}} |
| Voice | {{voice id, rate}} — words/s {{wps}} |
| Music / SFX | original procedural (`audio_synth.py`, mood {{mood}}) — no third-party audio |
| Loudness | {{LUFS}} LUFS · TP {{dBTP}} dBTP |
| Automated QA | storyboard: {{PASS/…}} · render: {{PASS/…}} (`out/{{SLUG}}/qa/report.md`) |
| Visual review | qc-protocol §3: {{n}} pass · {{n}} weak · 0 fail |
| Correction rounds | {{n}} — {{what changed}} |

## Sources (every on-screen fact)
- [title](url) — fact used

## Decisions taken autonomously
- {{decision}} — because {{reason}}

## Residual issues / limitations
- {{honest list; "none found" only if the checks above actually ran}}

## How to edit and re-render
```bash
cd ~/Videos/viral-video-engine/studio
npx remotion studio                          # live preview; edit src/videos/{{SLUG}}/storyboard.json or scenes.tsx
python <skill>/scripts/vve.py validate {{SLUG}} && python <skill>/scripts/vve.py render {{SLUG}}
```
Change the narration → `vve.py voice` → re-check `wN` scene anchors → `sfx` + `mix` → `render`.
