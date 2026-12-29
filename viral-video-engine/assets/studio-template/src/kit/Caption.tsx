import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CAPTION, CAPTION_THEMES, DESIGN } from "./config";
import { clamp, prog, springT } from "./ease";
import { resolveAnchor, useVideo } from "./time";
import type { Anchor, Word } from "./types";

/** Split words into caption chunks (REFERENCE_STYLE_BIBLE §5 "Chunking"). Returns start indices. */
export function buildChunks(words: Word[], forced: number[] = []): number[] {
  const starts: number[] = [0];
  let len = 0, chars = 0;
  for (let i = 1; i < words.length; i++) {
    const prev = words[i - 1].w, cur = words[i];
    len++; chars += prev.length + 1;
    const gap = cur.s - words[i - 1].e;
    const hardPunct = /[.?!:;…»"]$/.test(prev);
    const comma = /,$/.test(prev);
    const nextChars = chars + cur.w.length;
    // keep "8 de 10" / "2.800 metros" style number groups together
    const numberGlue = /^\d/.test(prev) && !hardPunct && !comma && nextChars <= CAPTION.maxCharsPerChunk + 6;
    const brk = forced.includes(i) || hardPunct || (comma && len >= 3) || gap > CAPTION.pauseBreak ||
      (!numberGlue && (len >= CAPTION.maxWordsPerChunk || nextChars > CAPTION.maxCharsPerChunk));
    if (brk) { starts.push(i); len = 0; chars = 0; }
  }
  return starts;
}

const Handle: React.FC<{ x: string; y: string; color: string; s: number }> = ({ x, y, color, s }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 15, height: 15, marginLeft: -7.5, marginTop: -7.5, borderRadius: 99,
    background: color, border: "2.5px solid #fff", transform: `scale(${s})`, boxShadow: "0 1px 4px rgba(0,0,0,.4)" }} />
);

/** mode "box" = outlined keyword with handles (default); "color" = keyword in an accent colour with a soft glow and a small pop, no frame */
export const Caption: React.FC<{ breaks?: Anchor[]; highlights?: Anchor[]; icons?: Record<string, string>; theme?: string; mode?: "box" | "color"; accent?: string }> = ({ breaks = [], highlights = [], icons = {}, theme, mode = "box", accent = "#FFD24A" }) => {
  const { words, duration, style } = useVideo();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const th = CAPTION_THEMES[theme ?? (style === "studio" ? "light" : "dark")];

  const { starts, hl, iconAt } = useMemo(() => {
    const idxOf = (a: Anchor) => {
      const sec = resolveAnchor(a, words, duration);
      let best = 0;
      words.forEach((w, i) => { if (Math.abs(w.s - sec) < Math.abs(words[best].s - sec)) best = i; });
      return best;
    };
    const forced = breaks.map(idxOf);
    const hl = new Set(highlights.map(idxOf));
    const iconAt: Record<number, string> = {};
    Object.entries(icons).forEach(([a, ic]) => { iconAt[idxOf(a)] = ic; });
    return { starts: buildChunks(words, forced), hl, iconAt };
  }, [words, duration, breaks, highlights, icons]);

  if (!words.length) return null;
  // current chunk = last chunk whose first word has started (minus lead)
  let ci = 0;
  for (let k = 0; k < starts.length; k++) if (words[starts[k]].s - CAPTION.wordLead <= t) ci = k;
  const a = starts[ci], b = ci + 1 < starts.length ? starts[ci + 1] : words.length;
  const nextStart = ci + 1 < starts.length ? words[starts[ci + 1]].s - CAPTION.wordLead : Infinity;
  const exitDur = CAPTION.exitFrames / fps;
  const exitP = clamp((t - (nextStart - exitDur)) / exitDur);
  const chunk = words.slice(a, b);
  const revealDur = CAPTION.revealFrames / fps;

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", top: CAPTION.top * DESIGN.h, left: (DESIGN.w - CAPTION.maxWidth) / 2, width: CAPTION.maxWidth,
        textAlign: "center", fontFamily: CAPTION.fontFamily, fontSize: CAPTION.fontSize, fontWeight: CAPTION.fontWeight,
        lineHeight: CAPTION.lineHeight, letterSpacing: -0.3, opacity: 1 - exitP, filter: exitP > 0 ? `blur(${exitP * 8}px)` : undefined,
      }}>
        {chunk.map((w, k) => {
          const i = a + k;
          const on = w.s - CAPTION.wordLead;
          const next = i + 1 < words.length ? words[i + 1].s - CAPTION.wordLead : Infinity;
          const rp = clamp((t - on) / revealDur);
          const isActive = t >= on && (t < next || i === b - 1);
          const isHl = hl.has(i);
          const colorMode = mode === "color";
          const color = colorMode && isHl ? accent : isActive || isHl ? th.active : colorMode ? "#AEB3C2" : th.past;
          const boxP = isHl && !colorMode ? springT(t - on - CAPTION.boxDelay, 260, 18) : 0;
          const popP = isHl && colorMode ? springT(t - on, 320, 14) : 1;
          const popS = isHl && colorMode ? 1 + 0.07 * Math.sin(Math.PI * clamp(popP)) * (1 - clamp(t - on - 0.35, 0, 1)) : 1;
          return (
            <React.Fragment key={i}>
              <span style={{ display: "inline-block", position: "relative", margin: isHl && colorMode ? "0 0.14em" : "0 0.05em", opacity: rp,
                transform: `translateY(${(1 - rp) * 10}px) scale(${popS})`, filter: rp < 1 ? `blur(${(1 - rp) * 5}px)` : undefined,
                color, textShadow: colorMode && isHl ? `0 0 22px ${accent}88, ${th.shadow}` : th.shadow, isolation: "isolate" }}>
                {iconAt[i] ? <span style={{ marginRight: "0.25em", fontSize: "0.9em" }}>{iconAt[i]}</span> : null}
                {isHl && boxP > 0.01 ? (
                  <span style={{ position: "absolute", left: iconAt[i] ? "1.15em" : -8, right: -8, top: 4, bottom: 2,
                    border: `3px solid ${th.box}`, background: th.boxFill, borderRadius: 7, opacity: clamp(boxP * 1.4),
                    transform: `scale(${0.94 + 0.06 * boxP})`, zIndex: -1 }}>
                    <Handle x="0%" y="0%" color={th.handle} s={clamp(boxP)} />
                    <Handle x="100%" y="100%" color={th.handle} s={clamp(boxP)} />
                  </span>
                ) : null}
                {w.w}
              </span>{" "}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** Helper for scenes: is a word index currently spoken? */
export const useWordProgress = (fromSec: number, durSec = 0.25) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return prog(frame / fps, fromSec, fromSec + durSec);
};
