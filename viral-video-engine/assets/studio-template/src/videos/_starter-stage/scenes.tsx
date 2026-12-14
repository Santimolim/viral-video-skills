// STARTER — family F3 Stage object (tutorials / rankings / "3 tips"). Replace with original props for your topic.
// Rules: dark stage, one object under a spotlight, numbered beats, comment-choice ending (ChoiceList / BigNumerals).
import React from "react";
import { AbsoluteFill } from "remotion";
import { Glow, Particles, Stage, useSceneTime } from "../../kit";

/** Spotlit pedestal; put the hero object (SVG/emoji/IconPop element) on it. */
export const Spotlight: React.FC<{ color?: string }> = ({ color = "#9FB8FF" }) => {
  const { t } = useSceneTime();
  return (
    <AbsoluteFill>
      <Stage spot color={color} />
      <Glow x={540} y={1200} r={360} color={color} intensity={0.35} pulse={0.05} />
      <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1} height={1}>
        <ellipse cx={540} cy={1420} rx={260} ry={50} fill="#151A2C" stroke={color} strokeOpacity={0.5} strokeWidth={3} />
        <rect x={300} y={1420} width={480} height={300} fill="#0E1220" />
        <g transform={`translate(540, ${1250 + Math.sin(t * 1.5) * 10}) rotate(${Math.sin(t) * 6})`}>
          <rect x={-90} y={-90} width={180} height={180} rx={28} fill="#2E77EB" stroke="#fff" strokeOpacity={0.4} strokeWidth={4} />
        </g>
      </svg>
      <Particles n={18} seed={5} color="#DDE6FF" area={[200, 700, 680, 700]} size={2} rise={12} />
    </AbsoluteFill>
  );
};

export const SCENES = { Spotlight };
