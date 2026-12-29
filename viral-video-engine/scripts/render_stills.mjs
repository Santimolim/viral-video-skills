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
const { selectComposition, renderStill, openBrowser } = await load("@remotion/renderer");
fs.mkdirSync(outDir, { recursive: true });
const t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(0) + "s";
const serveUrl = await bundle({ entryPoint: path.join(path.resolve(studio), "src", "index.ts") });
console.log("bundled", secs());
// remotion.config.ts is only read by the CLI: without gl "angle" three.js shots fall back to the CPU (several times slower)
const chromiumOptions = { gl: "angle" };
const browser = await openBrowser("chrome", { chromiumOptions });
const composition = await selectComposition({ serveUrl, id: compId, puppeteerInstance: browser, chromiumOptions });
const frames = framesArg.split(",").map(Number).filter((f) => !Number.isNaN(f));
// a few tabs at a time share one bundle and one browser (never start two copies of this script: the webpack cache clashes)
const POOL = Number(process.env.STILLS_POOL ?? 3);
const next = async () => {
  for (let f = frames.shift(); f !== undefined; f = frames.shift()) {
    const frame = Math.min(Math.max(0, f), composition.durationInFrames - 1);
    const output = path.join(outDir, `f${String(frame).padStart(5, "0")}.jpg`);
    await renderStill({ serveUrl, composition, frame, output, imageFormat: "jpeg", jpegQuality: 88, scale: Number(scaleArg ?? 0.5), puppeteerInstance: browser, chromiumOptions });
    console.log("still", frame, "->", output, secs());
  }
};
await Promise.all(Array.from({ length: POOL }, next));
await browser.close({ silent: true });
process.exit(0);
