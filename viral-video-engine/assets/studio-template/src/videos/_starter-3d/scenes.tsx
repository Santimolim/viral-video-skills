// _starter-3d: every storyboard scene is one kit3d shot (props.shot). Rename `Main` if you like; keep SCENES.
import { makeScene3D } from "../../kit3d";
import { BLOOM, LOOK, T, buildShot } from "./shots";

const Main = makeScene3D({ timing: T, build: buildShot, look: LOOK, scrim: 1.15, bloom: BLOOM });
export const SCENES = { Main };
