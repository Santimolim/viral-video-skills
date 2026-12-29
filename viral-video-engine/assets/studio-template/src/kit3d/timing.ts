// Word-anchored shot timing for three.js videos. Every shot starts on a word index (SHOT_START) and every in-shot
// event is placed with fAt(id, wordIndex) so a re-voiced take only needs new indices, never new frame numbers.
export type WordT = { w: string; s: number; e: number };

export const makeTiming = (given: WordT[], shotStart: number[], fps = 30, tail = 1.2) => {
  // a fresh starter has no words yet: use a placeholder 0.35 s/word track so the studio still opens
  const words: WordT[] = given.length ? given : Array.from({ length: Math.max(40, ...shotStart.map((i) => i + 12)) }, (_, i) => ({ w: "", s: i * 0.35, e: i * 0.35 + 0.3 }));
  const t0 = (id: number) => Math.round(words[shotStart[id - 1]].s * fps) / fps;
  return {
    fps,
    count: shotStart.length,
    /** absolute start time (s) of a shot, frame-aligned like the Remotion Sequence */
    shotT0: t0,
    /** shot length in frames */
    shotLen: (id: number) => {
      const nx = shotStart[id];
      const end = nx !== undefined ? words[nx].s : words[words.length - 1].e + tail;
      return Math.round((end - words[shotStart[id - 1]].s) * fps);
    },
    /** local frame (inside shot `id`) where word `i` starts, minus a 2-frame lead: picture reacts just before the word */
    fAt: (id: number, i: number, lead = 2) => Math.round((words[Math.min(i, words.length - 1)].s - words[shotStart[id - 1]].s) * fps) - lead,
    /** word index of the first occurrence of `text` at or after word `from` (anchors by text instead of index) */
    find: (text: string, from = 0) => {
      const n = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ]/g, "");
      for (let i = from; i < words.length; i++) if (n(words[i].w) === n(text)) return i;
      throw new Error(`word "${text}" not found after w${from}`);
    },
  };
};
export type Timing = ReturnType<typeof makeTiming>;
