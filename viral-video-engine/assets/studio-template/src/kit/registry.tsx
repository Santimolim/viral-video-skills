import React from "react";
import { BigNumerals, Brackets, Bars, CardGrid, ChoiceList, Pin, Ruler } from "./overlays/groups";
import { IconPop, KeyRow, NumberChip, Pill, Plaque, StrikeWord, TechLabel, useEl } from "./overlays/chips";
import { BrainGlyph, Glow, HeadProfile, Paper, Particles, Phone, StormCloud } from "./world/props";
import { Figure } from "./world/Figure";
import { Globe } from "./world/Globe";
import { Moon, Orbit, Satellite, SignalRings, Sprout } from "./world/objects";
import type { Anchor } from "./types";

/** Wrap a world component so it can be placed from storyboard JSON with in/out times (fades in/out). */
function timed<P extends object>(C: React.FC<P>): React.FC<P & { tin?: Anchor; tout?: Anchor }> {
  const W: React.FC<P & { tin?: Anchor; tout?: Anchor }> = ({ tin, tout, ...rest }) => {
    const { env, visible } = useEl(tin, tout);
    if (!visible) return null;
    return <div style={{ position: "absolute", inset: 0, opacity: env }}><C {...(rest as P)} /></div>;
  };
  return W;
}

/** Element types available to storyboard.json `elements[].type`. Keep in sync with scripts/validate_storyboard.py. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const ELEMENTS: Record<string, React.FC<any>> = {
  NumberChip, Pill, TechLabel, Plaque, KeyRow, IconPop, StrikeWord,
  Pin, Ruler, Brackets, CardGrid, Bars, ChoiceList, BigNumerals,
  Glow: timed(Glow), Particles: timed(Particles), Paper: timed(Paper), Phone, StormCloud, BrainGlyph: timed(BrainGlyph),
  HeadProfile: timed(HeadProfile), Figure: timed(Figure), Globe: timed(Globe),
  Moon: timed(Moon), Orbit: timed(Orbit), Satellite: timed(Satellite), SignalRings: timed(SignalRings), Sprout: timed(Sprout),
};
