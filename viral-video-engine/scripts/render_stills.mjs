// Render several stills with ONE bundle (much faster than `remotion still` per frame).
// Usage: node render_stills.mjs STUDIO_DIR COMPOSITION_ID OUT_DIR f1,f2,f3 [scale]
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import fs from "node:fs";

const [studio, compId, outDir, framesArg, scaleArg] = process.argv.slice(2);
if (!studio || !compId || !outDir || !framesArg) { console.error("usage: node render_stills.mjs STUDIO COMP OUT f1,f2 [scale]"); process.exit(2); }
const req = createRequire(path.join(path.resolve(studio), "package.json"));
const load = async (m) => import(pathToFileURL(req.resolve(m)).href);
const { bundle } = await load("@remotion/bundler");
const { selectComposition, renderStill } = await load("@remotion/renderer");
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(path.resolve(studio), "src", "index.ts") });
const composition = await selectComposition({ serveUrl, id: compId });
const frames = framesArg.split(",").map(Number).filter((f) => !Number.isNaN(f));
for (const f of frames) {
  const frame = Math.min(Math.max(0, f), composition.durationInFrames - 1);
  const out = path.join(outDir, `f${String(frame).padStart(5, "0")}.jpg`);
  await renderStill({ serveUrl, composition, frame, output: out, imageFormat: "jpeg", jpegQuality: 88, scale: Number(scaleArg ?? 0.5) });
  console.log("still", frame, "->", out);
}
