import React from "react";
import { Composition } from "remotion";
import { loadFont } from "@remotion/google-fonts/Figtree";
import { loadFont as loadSerif } from "@remotion/google-fonts/CormorantGaramond";
import { Video } from "./kit/Video";
import { VIDEO_DEFAULTS } from "./kit/config";
import type { Storyboard, Word } from "./kit/types";
import { VIDEOS } from "./videos/registry";

loadFont("normal", { weights: ["600", "700", "800", "900"], subsets: ["latin", "latin-ext"] });
loadSerif("normal", { weights: ["700"], subsets: ["latin"] });

// Scene components are functions (not serialisable as props), so each video gets its own wrapper component.
const WRAPPED = VIDEOS.map((v) => {
  const C: React.FC<{ storyboard: Storyboard; words: Word[] }> = (p) => <Video {...p} scenes={v.scenes} />;
  return { v, C };
});

export const Root: React.FC = () => (
  <>
    {WRAPPED.map(({ v, C }) => {
      const m = v.storyboard.meta;
      const fps = m.fps ?? VIDEO_DEFAULTS.fps;
      const lastWord = v.words.length ? v.words[v.words.length - 1].e : 5;
      const dur = m.duration ?? lastWord + (m.tail ?? 1.2);
      return (
        <Composition key={v.id} id={v.id} component={C} fps={fps} width={m.width ?? VIDEO_DEFAULTS.width} height={m.height ?? VIDEO_DEFAULTS.height}
          durationInFrames={Math.ceil(dur * fps)} defaultProps={{ storyboard: v.storyboard, words: v.words }} />
      );
    })}
  </>
);
