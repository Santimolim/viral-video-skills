# Prompt: camera director (fill the {…})
You are the camera director of a vertical video (1080×1920, {FPS} fps). Only camera and framing: not props, not colour, not text.

Script with word times: {words.json}. Sets and people: {shots.ts}. Helpers: `kit3d/strokes.ts`. Method: `animation/motion-system.md`, "A camera with
an idea". What the user said about the last version, word for word: {feedback}.

1. Write one sentence: what the camera IS in this story. It must come from this script, not from an earlier video.
2. Write the plan as a table BEFORE any code: shot, first frame, last frame, lens, height, what the move reveals, word it lands on, seconds of rest.
   Mark 3–5 signature moves, each used once. Say which shots stay quiet and why.
3. Implement it only in {cams.ts}. Do not touch props. Every camera is a pure function of the frame; list the real cuts for the framing probe.
4. Limits: safe zone x 65–950, y 250–1480; captions y 288–538; flat people face +z (orbit ≤ 25° or turn them). At most one move per shot that
   replaces the whole picture. Target ≤ 24 big jumps/min and motion ≤ 4.5 in `vve.py style`; if you go over, name the moves that justify it.
5. Check: stills at the start, middle and end of each move; `vve.py framing`; then a low-resolution draft watched as strips. A blocker at rest is a
   bug. A blocker for 1–3 frames inside a move is acceptable: list them.

Report: the sentence, the table, signature moves, measured numbers, known weak points, and what you did not check.
