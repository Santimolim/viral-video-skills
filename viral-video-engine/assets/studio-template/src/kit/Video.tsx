import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Camera } from "./Camera";
import { Caption } from "./Caption";
import { DESIGN, STYLES } from "./config";
import { clamp } from "./ease";
import { ELEMENTS } from "./registry";
import { Plate } from "./world/Plate";
import { resolveAnchor, SceneClock, VideoContext } from "./time";
import type { SceneSpec, Storyboard, Word } from "./types";

export type ScenesMap = Record<string, React.FC<any>>;

/** Resolve scene windows: each scene runs until the next scene's start (hard cuts). */
export function resolveScenes(sb: Storyboard, words: Word[], duration: number) {
  const starts: Record<string, number> = {};
  const raw = sb.scenes.map((s) => resolveAnchor(s.from, words, duration, {}, 0));
  sb.scenes.forEach((s, i) => (starts[s.id] = raw[i]));
  return sb.scenes.map((s, i) => {
    const from = raw[i];
    const to = s.to !== undefined ? resolveAnchor(s.to, words, duration, starts) : i + 1 < raw.length ? raw[i + 1] : duration;
    return { spec: s, from, to, starts };
  });
}

const FlashOverlay: React.FC<{ color?: string }> = ({ color = "#FFF6E0" }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ background: color, opacity: clamp(1 - f / 6) * 0.85 }} />;
};

const SceneBody: React.FC<{ spec: SceneSpec; scenes: ScenesMap; from: number; to: number; slug: string }> = ({ spec, scenes, from, to, slug }) => {
  // "Plate" = pre-rendered 3D shot for this scene (built in, no SCENES entry needed)
  const Comp = spec.component === "Plate" ? Plate : scenes[spec.component];
  if (!Comp) throw new Error(`Scene component not found: ${spec.component}`);
  const els = spec.elements ?? [];
  const render = (layer: "world" | "screen") =>
    els.filter((e) => (e.layer ?? "screen") === layer).map((e, k) => {
      const El = ELEMENTS[e.type];
      if (!El) throw new Error(`Unknown element type: ${e.type}`);
      return <El key={layer + k} tin={e.in} tout={e.out} {...(e.props ?? {})} />;
    });
  return (
    <SceneClock.Provider value={{ start: from, end: to }}>
      <Camera spec={spec.camera}>
        <Comp {...(spec.props ?? {})} __slug={slug} __id={spec.id} />
        {render("world")}
      </Camera>
      {render("screen")}
      {spec.transition === "flash" ? <FlashOverlay /> : null}
    </SceneClock.Provider>
  );
};

export const Video: React.FC<{ storyboard: Storyboard; words: Word[]; scenes: ScenesMap }> = ({ storyboard, words, scenes }) => {
  const { fps, width, height, durationInFrames } = useVideoConfig();
  const duration = durationInFrames / fps;
  const style = storyboard.meta.style ?? "nocturne";
  const resolved = useMemo(() => resolveScenes(storyboard, words, duration), [storyboard, words, duration]);
  const pal = STYLES[style] ?? STYLES.nocturne;
  const scale = Math.min(width / DESIGN.w, height / DESIGN.h);
  return (
    <VideoContext.Provider value={{ words, duration, style, sceneStarts: resolved[0]?.starts ?? {} }}>
      <AbsoluteFill style={{ background: pal.bgBottom }}>
        <AbsoluteFill style={{ width: DESIGN.w, height: DESIGN.h, transformOrigin: "0 0",
          transform: `translate(${(width - DESIGN.w * scale) / 2}px, ${(height - DESIGN.h * scale) / 2}px) scale(${scale})`, overflow: "hidden" }}>
          {resolved.map(({ spec, from, to }) => {
            const f0 = Math.round(from * fps), f1 = Math.round(to * fps);
            if (f1 <= f0) return null;
            return (
              <Sequence key={spec.id} from={f0} durationInFrames={f1 - f0} name={spec.id}>
                <SceneBody spec={spec} scenes={scenes} from={f0 / fps} to={f1 / fps} slug={storyboard.meta.slug} />
              </Sequence>
            );
          })}
          {/* vignette keeps edges calm and the caption zone readable */}
          <AbsoluteFill style={{ pointerEvents: "none",
            background: "radial-gradient(ellipse 85% 70% at 50% 55%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 100%)" }} />
          {storyboard.captions?.hide ? null : (
            <Caption breaks={storyboard.captions?.breaks} highlights={storyboard.captions?.highlights} mode={storyboard.captions?.mode} accent={storyboard.captions?.accent}
              icons={storyboard.captions?.icons} theme={storyboard.captions?.theme} />
          )}
        </AbsoluteFill>
        {storyboard.meta.audio ? <Audio src={staticFile(storyboard.meta.audio)} /> : null}
      </AbsoluteFill>
    </VideoContext.Provider>
  );
};
