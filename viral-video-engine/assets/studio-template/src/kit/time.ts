import React, { createContext, useContext } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { Anchor, Word } from "./types";

export const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ.]/g, "").replace(/\.$/, "");

export type VideoCtx = { words: Word[]; duration: number; style: string; sceneStarts: Record<string, number> };
export const VideoContext = createContext<VideoCtx>({ words: [], duration: 0, style: "nocturne", sceneStarts: {} });
export const useVideo = () => useContext(VideoContext);

/** Resolve an anchor to absolute seconds. Throws a readable error for typos (caught by validate_storyboard.py first). */
export function resolveAnchor(a: Anchor | undefined, words: Word[], duration: number, sceneStarts: Record<string, number> = {}, fallback = 0): number {
  if (a === undefined || a === null) return fallback;
  if (typeof a === "number") return a;
  let s = String(a).trim();
  let off = 0;
  const m = s.match(/^(.*?)([+-]\d*\.?\d+)$/);
  if (m && m[1].length) { s = m[1]; off = parseFloat(m[2]); }
  if (s === "end") return duration + off;
  if (/^\d*\.?\d+$/.test(s)) return parseFloat(s) + off;
  const wm = s.match(/^w(\d+)(e?)$/);
  if (wm) {
    const w = words[Math.min(+wm[1], words.length - 1)];
    if (!w) return fallback + off;
    return (wm[2] ? w.e : w.s) + off;
  }
  if (s.startsWith("@")) {
    const [txt, nth] = s.slice(1).split("#");
    const end = txt.endsWith("^e");
    const key = norm(end ? txt.slice(0, -2) : txt);
    let count = 0;
    for (const w of words) {
      if (norm(w.w) === key) { count++; if (count === (nth ? +nth : 1)) return (end ? w.e : w.s) + off; }
    }
    throw new Error(`Anchor not found: ${a}`);
  }
  if (s in sceneStarts) return sceneStarts[s] + off;
  throw new Error(`Bad anchor: ${a}`);
}

export const useAnchor = () => {
  const { words, duration, sceneStarts } = useVideo();
  return (a: Anchor | undefined, fb = 0) => resolveAnchor(a, words, duration, sceneStarts, fb);
};

/** Absolute time in seconds (works inside Sequences via the passed offset). */
export const useSeconds = (offsetSec = 0) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f / fps + offsetSec;
};

export const SceneClock = createContext<{ start: number; end: number }>({ start: 0, end: 0 });
/** Inside a scene: { t: absolute s, lt: local s, d: scene duration, p: 0..1 } */
export const useSceneTime = () => {
  const { start, end } = useContext(SceneClock);
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = f / fps;
  const t = start + lt;
  return { t, lt, d: end - start, p: Math.min(1, Math.max(0, lt / Math.max(0.001, end - start))), start, end };
};
export const h = React.createElement;
