// STARTER — family F1 Nocturne (science / space / tech / geography). Replace these sets with original ones for your topic.
// Rules: one hero object per shot, dark navy world, gold/cyan accents, nothing important in y 15–28 % (captions).
import React from "react";
import { AbsoluteFill } from "remotion";
import { Globe, Glow, Moon, NightSky, Particles, Satellite, SignalRings, useSceneTime } from "../../kit";

/** Hook / loop set: night globe with a satellite passing. */
export const Hero: React.FC<{ center?: [number, number] }> = ({ center = [-20, 20] }) => {
  const { lt } = useSceneTime();
  return (
    <AbsoluteFill>
      <NightSky top="#04060E" mid="#0D1838" bottom="#060B1C" haze seed={3} />
      <Glow x={540} y={1180} r={600} color="#2E5BFF" intensity={0.3} />
      <Globe x={540} y={1180} r={400} mode="night" center={center} spin={6} />
      <Satellite x={200 + lt * 60} y={760} scale={0.35} rot={-10} />
      <Particles n={24} seed={2} color="#BFD0FF" area={[60, 700, 960, 1100]} size={2} rise={10} />
    </AbsoluteFill>
  );
};

/** Detail set: one object under a spotlight of stars (swap the Moon for your hero object). */
export const Detail: React.FC = () => {
  const { t } = useSceneTime();
  return (
    <AbsoluteFill>
      <NightSky top="#03050C" mid="#0A1230" bottom="#050915" haze={false} seed={11} />
      <SignalRings x={540} y={1150} r={600} n={3} period={2} />
      <Moon x={540} y={1150} r={300} spin={t * 0.3} />
    </AbsoluteFill>
  );
};

export const SCENES = { Hero, Detail };
