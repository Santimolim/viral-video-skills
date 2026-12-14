// STARTER — family F4 Bright studio (marketing / social psychology / everyday tech). Captions switch to the light theme.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Phone, StudioRoom, useSceneTime } from "../../kit";

/** Bright room with a table; a phone (or your product prop) as hero object. */
export const Room: React.FC = () => {
  const { t } = useSceneTime();
  return (
    <AbsoluteFill>
      <StudioRoom lamp tableY={1240} />
      <Phone x={540} y={1060 + Math.sin(t * 1.2) * 8} w={320} ui="notifs" rot={-6} glow="#2E77EB"
        msgs={[{ text: "Nuevo mensaje" }, { text: "Oferta por tiempo limitado" }]} />
    </AbsoluteFill>
  );
};

export const SCENES = { Room };
