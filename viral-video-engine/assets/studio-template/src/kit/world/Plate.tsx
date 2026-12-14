import React from "react";
import { AbsoluteFill, OffthreadVideo, getStaticFiles, staticFile } from "remotion";
import { FONTS } from "../config";

/** Pre-rendered 3D shot (Blender, `vve.py render3d`) for one storyboard scene: public/<slug>/shots/<sceneId>.mp4.
 *  Used when scene.component === "Plate". props.filter = CSS filter for looks such as archive sepia. Shows a labelled placeholder until the shot exists. */
export const Plate: React.FC<{ __slug: string; __id: string; src?: string; filter?: string }> = ({ __slug, __id, src, filter }) => {
  const file = src ?? `${__slug}/shots/${__id}.mp4`;
  const exists = getStaticFiles().some((f) => f.name === file);
  if (!exists) {
    return (
      <AbsoluteFill style={{ background: "repeating-linear-gradient(45deg,#0B1022 0 40px,#10172E 40px 80px)", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: FONTS.sans, color: "#9FB8FF", fontSize: 40, fontWeight: 700, textAlign: "center" }}>3D shot not rendered<br />{file}</div>
      </AbsoluteFill>
    );
  }
  return <OffthreadVideo src={staticFile(file)} muted style={{ width: 1080, height: 1920, filter }} />;
};
