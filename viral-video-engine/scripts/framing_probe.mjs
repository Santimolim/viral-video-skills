// Collects framing data without rendering a video: one tiny still per shot with REMOTION_FRAMING=1; Scene3D prints the
// projected boxes of people, cards and HUD for the whole shot. Usage: node framing_probe.mjs STUDIO COMP OUT.json f1,f2,…
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import fs from "node:fs";

const [studio, compId, outFile, framesArg] = process.argv.slice(2);
if (!studio || !compId || !outFile || !framesArg) { console.error("usage: node framing_probe.mjs STUDIO COMP OUT.json f1,f2"); process.exit(2); }
// Remotion echoes every browser log: keep the probe lines out of the terminal
const write = process.stdout.write.bind(process.stdout);
process.stdout.write = (c, ...r) => (String(c).includes("[[framing]]") ? true : write(c, ...r));
const req = createRequire(path.join(path.resolve(studio), "package.json"));
const load = async (m) => import(pathToFileURL(req.resolve(m)).href);
const { bundle } = await load("@remotion/bundler");
const { selectComposition, renderStill, openBrowser } = await load("@remotion/renderer");
const t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(0) + "s";
const serveUrl = await bundle({ entryPoint: path.join(path.resolve(studio), "src", "index.ts") });
console.log("bundled", secs());
const envVariables = { REMOTION_FRAMING: "1" }, chromiumOptions = { gl: "angle" };
const browser = await openBrowser("chrome", { chromiumOptions });
const composition = await selectComposition({ serveUrl, id: compId, puppeteerInstance: browser, chromiumOptions, envVariables });
const shots = {}, frames = framesArg.split(",").map(Number);
const onBrowserLog = ({ text }) => { const i = text.indexOf("[[framing]]"); if (i >= 0) { try { const d = JSON.parse(text.slice(i + 11)); shots[d.shot] = d; } catch (e) { console.error("unreadable probe line", String(e).slice(0, 120)); } } };
const next = async () => {
  for (let f = frames.shift(); f !== undefined; f = frames.shift()) {
    await renderStill({ serveUrl, composition, frame: Math.min(f, composition.durationInFrames - 1), output: null, imageFormat: "jpeg", scale: 0.1, puppeteerInstance: browser, chromiumOptions, envVariables, onBrowserLog, logLevel: "error" });
  }
};
await Promise.all(Array.from({ length: Number(process.env.STILLS_POOL ?? 3) }, next));
fs.writeFileSync(outFile, JSON.stringify({ comp: compId, fps: composition.fps, shots: Object.values(shots).sort((a, b) => a.shot - b.shot) }));
console.log(`probed ${Object.keys(shots).length} shots`, secs());
await browser.close({ silent: true });
process.exit(0);
