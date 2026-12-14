// STARTER — family F2 Golden parable (psychology / philosophy / human stories). Replace with original sets for your topic.
// Rules: giant warm sun, plum hills, black silhouettes with a warm rim, one concept colour (e.g. violet = emotion).
import React from "react";
import { AbsoluteFill } from "remotion";
import { Desk, Figure, Glow, GoldenSky, Hills, Paper, Particles, useSceneTime } from "../../kit";

const GROUND = 1448;

/** Hook / loop set: a figure at a desk on a hilltop under the sun. */
export const Hilltop: React.FC<{ pose?: string }> = ({ pose = "sitSlump" }) => {
  const { t } = useSceneTime();
  return (
    <AbsoluteFill>
      <GoldenSky sunX={540} sunY={1150} sunR={330} />
      <Hills layers={[{ y: 1250, amp: 140, color: "#6A2A3E", seed: 11, freq: 0.8 }, { y: 1400, amp: 90, color: "#3D1628", seed: 23, freq: 1.1 }, { y: 1530, amp: 40, color: "#0B0306", seed: 5, freq: 0.6 }]} />
      <Particles n={26} seed={4} color="#FFE2A8" area={[150, 900, 780, 600]} size={2.4} rise={18} />
      <Glow x={710} y={GROUND - 250} r={220} color="#B26BFF" intensity={0.7} pulse={0.06} />
      <Desk x={560} y={GROUND} />
      <Figure x={498} y={GROUND - 120} scale={1.05} pose={pose} />
      <Paper x={725} y={GROUND - 262 + Math.sin(t * 1.6) * 6} w={104} color="#B26BFF" rot={-8} />
    </AbsoluteFill>
  );
};

/** Walk set: a silhouette walking along a ridge (parables, journeys). */
export const Ridge: React.FC = () => (
  <AbsoluteFill>
    <GoldenSky sunX={760} sunY={1180} sunR={380} />
    <Hills layers={[{ y: 1380, amp: 120, color: "#3D1628", seed: 9, freq: 0.9 }, { y: 1560, amp: 50, color: "#0B0306", seed: 2, freq: 0.7 }]} />
    <Figure x={430} y={1400} scale={1.2} pose="walk" />
  </AbsoluteFill>
);

export const SCENES = { Hilltop, Ridge };
