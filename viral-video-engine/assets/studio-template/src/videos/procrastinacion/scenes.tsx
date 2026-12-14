// Scenes for "¿Por qué procrastinamos?" — family F2 Golden parable (references/styles/F2-golden-parable.md).
// Every set is original: hilltop desk under a giant sun, a head with a violet "emotion" brain, night city with a future self.
import React from "react";
import { AbsoluteFill } from "remotion";
import {
  BrainGlyph, Desk, Figure, Glow, GoldenSky, HeadProfile, Hills, NightCity, Paper, Particles, Phone, StormCloud,
  clamp, easeInOut, easeOut, mix, prog, springT, useAnchor, useSceneTime, type Anchor,
} from "../../kit";

const VIOLET = "#B26BFF";
const GOLDC = "#FFC56B";
const GROUND = 1448;

const Crest: React.FC<{ y?: number }> = ({ y = GROUND }) => (
  <svg style={{ position: "absolute", left: 0, top: 0 }} width={1080} height={1920}>
    <path d={`M0,${y + 260} C200,${y + 110} 380,${y + 2} 540,${y - 3} C720,${y - 8} 880,${y + 92} 1080,${y + 190} L1080,1920 L0,1920 Z`} fill="#0B0306" />
    <path d={`M0,${y + 260} C200,${y + 110} 380,${y + 2} 540,${y - 3} C720,${y - 8} 880,${y + 92} 1080,${y + 190}`} fill="none" stroke="#FFB36B" strokeOpacity={0.35} strokeWidth={3} />
  </svg>
);

/** Animated colour between two hex colours at an anchor. */
const useColorAt = (a: string, b: string, at?: Anchor, dur = 0.6) => {
  const { t } = useSceneTime(); const anchor = useAnchor();
  if (at === undefined) return a;
  const p = prog(t, anchor(at), anchor(at) + dur);
  const h = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [A, B] = [h(a), h(b)];
  return "#" + A.map((v, i) => Math.round(mix(v, B[i], p)).toString(16).padStart(2, "0")).join("");
};

/** S1 / S8 / S11 — the hilltop desk. variant: hook | truco | end */
export const Hilltop: React.FC<{ variant?: "hook" | "truco" | "end"; goldAt?: Anchor; cloudOutAt?: Anchor; loop?: boolean }> =
  ({ variant = "hook", goldAt, cloudOutAt }) => {
  const { t } = useSceneTime();
  const paperColor = useColorAt(variant === "end" ? GOLDC : VIOLET, GOLDC, variant === "truco" ? goldAt : undefined);
  const deskX = 560;
  const pose = variant === "end" ? "sitWrite" : "sitSlump";
  return (
    <AbsoluteFill>
      <GoldenSky sunX={540} sunY={variant === "end" ? 1230 : 1150} sunR={variant === "end" ? 360 : 330} />
      <Hills layers={[{ y: 1250, amp: 140, color: "#6A2A3E", seed: 11, freq: 0.8 }, { y: 1400, amp: 90, color: "#3D1628", seed: 23, freq: 1.1 }]} />
      <Crest />
      <Particles n={26} seed={4} color="#FFE2A8" area={[150, 900, 780, 600]} size={2.4} rise={18} />
      <Glow x={deskX + 150} y={GROUND - 250} r={variant === "truco" ? 260 : 220} color={paperColor} intensity={0.75} pulse={0.06} />
      <Desk x={deskX} y={GROUND} />
      <Figure x={deskX - 62} y={GROUND - 120} scale={1.05} pose={pose} rimDx={-4} rimDy={-3} />
      <Paper x={deskX + 165} y={GROUND - 262 + Math.sin(t * 1.6) * 6} w={104} color={paperColor} rot={-8} glow={variant === "end" ? 0.8 : 1} />
      {variant === "truco" ? <StormCloud x={deskX + 165} y={GROUND - 470} scale={0.85} tin={0} shrinkAt={cloudOutAt} /> : null}
    </AbsoluteFill>
  );
};

/** S2 — head silhouette, violet brain flees from an emotion storm. */
export const MindHead: React.FC<{ fleeAt?: Anchor; stormAt?: Anchor }> = ({ fleeAt, stormAt }) => {
  const { t } = useSceneTime(); const anchor = useAnchor();
  const f = fleeAt !== undefined ? prog(t, anchor(fleeAt), anchor(fleeAt) + 0.5, easeOut) : 0;
  const shake = f > 0 && f < 1 ? Math.sin(t * 60) * 4 * (1 - f) : 0;
  return (
    <AbsoluteFill>
      <GoldenSky sunX={760} sunY={1240} sunR={380} />
      <Hills layers={[{ y: 1500, amp: 120, color: "#3D1628", seed: 5, freq: 1 }]} />
      <HeadProfile x={440} y={1930} scale={2.55} />
      <BrainGlyph x={440 - 70 * f + shake} y={1930 - 2.55 * 238} scale={1.9} color={VIOLET} level={0.8 + 0.2 * f} />
      {stormAt !== undefined ? <StormCloud x={800} y={800} scale={0.85} tin={stormAt} /> : null}
    </AbsoluteFill>
  );
};

/** S4 — the phone as instant relief. */
export const Temptation: React.FC<{ phoneAt?: Anchor }> = ({ phoneAt = 0 }) => (
  <AbsoluteFill>
    <GoldenSky sunX={300} sunY={1200} sunR={300} top="#2E1226" mid="#6E2C34" horizon="#D9703A" />
    <Hills layers={[{ y: 1550, amp: 90, color: "#2A0F1C", seed: 8, freq: 1 }]} />
    <HeadProfile x={300} y={1990} scale={2.1} />
    <Glow x={700} y={1080} r={420} color="#8B5CF6" intensity={0.55} pulse={0.05} />
    <Phone x={720} y={1090} w={330} rot={8} tin={phoneAt} ui="notifs" time="23:41"
      msgs={[{ text: "❤️ 12 nuevos me gusta", at: "@toque" }, { text: "▶️ Video recomendado", at: "@toque+0.25" }, { text: "💬 Ale: ¿viste esto?", at: "@el#2" }]} />
  </AbsoluteFill>
);

/** S5 / S7 — night city: present self and a future self that reads as a stranger. */
export const CityFuture: React.FC<{ futureAt?: Anchor; giveAt?: Anchor; arriveAt?: Anchor; mode?: "meet" | "give" }> =
  ({ futureAt, giveAt, arriveAt, mode = "meet" }) => {
  const { t, p } = useSceneTime(); const anchor = useAnchor();
  const fa = futureAt !== undefined ? prog(t, anchor(futureAt), anchor(futureAt) + 0.7) : 1;
  const ax = mode === "meet" ? mix(250, 330, easeInOut(p)) : 360;
  const g0 = giveAt !== undefined ? anchor(giveAt) : Infinity, g1 = arriveAt !== undefined ? anchor(arriveAt) : g0 + 1;
  const gp = prog(t, g0, g1, easeInOut);
  return (
    <AbsoluteFill>
      <NightCity seed={12} moonX={820} moonY={700} groundY={1560} />
      <Figure x={ax} y={1560 - 206 * 1.5} scale={1.5} pose={mode === "meet" ? "walk" : [{ at: 0, pose: "stand" }, { at: giveAt ?? 0, pose: "give" }]} rim="#9DB4FF" rimDx={4} rimDy={-3} />
      <Figure x={780} y={1560 - 206 * 1.5} scale={1.5} facing={-1} pose="stand" rim={VIOLET} rimDx={-4} rimDy={-3} opacity={0.25 + 0.6 * fa} fill="#120A1E" />
      {mode === "give" ? <>
        <Glow x={mix(470, 660, gp)} y={1250 - Math.sin(gp * Math.PI) * 90} r={170} color={VIOLET} intensity={0.8} />
        <Paper x={mix(470, 660, gp)} y={1250 - Math.sin(gp * Math.PI) * 90} w={86} color={VIOLET} rot={mix(-10, 12, gp)} />
      </> : null}
    </AbsoluteFill>
  );
};

/** S6 — three "brain scan" cards: you today vs you in 10 years vs another person. */
export const BrainCompare: React.FC<{ at1?: Anchor; at2?: Anchor; at3?: Anchor; eqAt?: Anchor }> = ({ at1 = 0, at2, at3, eqAt }) => {
  const { t } = useSceneTime(); const anchor = useAnchor();
  const cards = [
    { at: at1, label: "TÚ HOY", color: "#FFD27A", level: 1 },
    { at: at2 ?? at1, label: "TÚ EN 10 AÑOS", color: VIOLET, level: 0.45 },
    { at: at3 ?? at1, label: "OTRA PERSONA", color: VIOLET, level: 0.45 },
  ];
  const eq = eqAt !== undefined ? springT(t - anchor(eqAt), 220, 14) : 0;
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 55% at 50% 55%, #3A1838 0%, #1C0B1C 55%, #0B0408 100%)" }}>
      <Particles n={40} seed={9} color="#C9A7FF" size={2} rise={10} />
      {cards.map((c, i) => {
        const p = springT(t - anchor(c.at), 200, 14);
        const x = 185 + i * 355, y = 1000;
        return (
          <div key={i} style={{ position: "absolute", left: x - 160, top: y - 270, width: 320, height: 500, borderRadius: 28,
            background: "linear-gradient(170deg, rgba(255,255,255,.08), rgba(255,255,255,.02))", border: `2px solid ${c.color}55`,
            boxShadow: `0 0 40px ${c.color}22, 0 20px 40px rgba(0,0,0,.5)`, opacity: clamp(p * 1.5), transform: `translateY(${(1 - p) * 40}px) scale(${0.85 + 0.15 * p})` }}>
            <div style={{ position: "absolute", inset: 0 }}>
              <BrainGlyph x={160} y={210} scale={1.35} color={c.color} level={c.level} />
              <Glow x={160 + 80} y={185} r={90} color={c.color} intensity={c.level * 0.9} pulse={0.1} />
            </div>
            <div style={{ position: "absolute", bottom: 26, width: "100%", textAlign: "center", fontFamily: "Figtree", fontWeight: 800, fontSize: 27,
              letterSpacing: 2, color: "#fff" }}>{c.label}</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 717, top: 1000 - 40, transform: `translate(-50%,-50%) scale(${eq})`, fontFamily: "Figtree", fontWeight: 900,
        fontSize: 96, color: "#FFE9C2", textShadow: `0 0 24px ${VIOLET}` }}>≈</div>
    </AbsoluteFill>
  );
};

/** S9 — forgiveness: the figure gets up, the light warms. */
export const Forgive: React.FC<{ standAt?: Anchor }> = ({ standAt = 0 }) => {
  const { t } = useSceneTime(); const anchor = useAnchor();
  const sp = prog(t, anchor(standAt), anchor(standAt) + 0.6, easeInOut);
  return (
    <AbsoluteFill>
      <GoldenSky sunX={540} sunY={1120} sunR={mix(330, 380, sp)} horizon="#F59A45" />
      <Hills layers={[{ y: 1250, amp: 140, color: "#6A2A3E", seed: 11, freq: 0.8 }, { y: 1400, amp: 90, color: "#3D1628", seed: 23, freq: 1.1 }]} />
      <Crest />
      <Glow x={480} y={GROUND - 200} r={mix(150, 330, sp)} color={GOLDC} intensity={0.6 + 0.3 * sp} />
      <Particles n={50} seed={21} color="#FFE2A8" area={[200, 800, 680, 700]} size={2.6} rise={40 * (0.4 + sp)} />
      <Desk x={560} y={GROUND} />
      <Figure x={mix(498, 470, sp)} y={mix(GROUND - 120, GROUND - 206, sp)} scale={1.05} pose={[{ at: 0, pose: "sitSlump" }, { at: standAt, pose: "stand" }]} />
    </AbsoluteFill>
  );
};

/** S10 — background for the study bars (bars/labels are storyboard elements). */
export const StudyBg: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 60% at 50% 60%, #4A1D2E 0%, #22101A 55%, #0B0408 100%)" }}>
    <Particles n={30} seed={31} color="#FFD9A0" size={2} rise={8} />
    <Glow x={540} y={1650} r={520} color="#FF9F43" intensity={0.35} />
  </AbsoluteFill>
);

export const SCENES = { Hilltop, MindHead, Temptation, CityFuture, BrainCompare, Forgive, StudyBg };
