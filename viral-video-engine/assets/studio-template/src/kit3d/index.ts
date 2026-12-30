// kit3d — the three.js stage engine of VIRAL VIDEO ENGINE (extracted from objetos-calle, sin-luna and lambada).
// Start a new video from src/videos/_starter-3d (copy it), never import from another video's folder.
export * from "./stage";          // Stage (cards, hud chips, glows, dust, bokeh), Cam/Key, path(), applyCam(), easings
export * from "./paint";          // Canvas2D painting helpers (gradients, rim-lit shapes, neon icons, grain)
export * from "./post";           // Grade (reference grade + tinted floor + soft shoulder), Sanitize, MOODS
export * from "./live";           // setHits/pulse/hitCount (music), beam/aimBeam/setBeam, Smear
export * from "./timing";         // makeTiming(words, SHOT_START): shotT0, shotLen, fAt, find
export * from "./gauges";         // pillCanvas, countChip, stopwatch, dotGrid, glowPoints, rulerCanvas
export * from "./framing";        // SAFE zone, CutCam, framing probe behind `vve.py framing SLUG`
export { makeScene3D, DEFAULT_LOOK } from "./Scene3D";
export type { Built, Look, Scene3DConfig } from "./Scene3D";
// Directing helpers: ./director (cuts, push, pop, out, hudCard, pill, say, dial, card, backdrop, person, crowd, fire, rockets, street)
// Places for any story: ./places (world(S, light), outdoor, room, plinth) + your own painters
// Libraries (import directly from the file to keep bundles small):
//   ./strokes     camera as strokes: flow, needle, plunge, crane, ride, hits, alive, take, two (motion-system.md "A camera with an idea")
//   ./doll        articulated glossy 3D dolls with faces, outfits and poses
//   ./world3d     rig() lights, floor, houses, palms, bulbs, map3d/route3d/pin3d, sea, terrain, desk, confetti, rings
//   ./planets     litMat, earth(), moon(), spaceSky, sea/sand/reef textures, spot cones, corona
//   ./painters    Canvas2D painters: vinyl, boombox, bus, mountains, village, saMap + mapProj, document, icons
//   ./scenery     night/dusk skies, house rows, trees, street lamp + cone/pool, globe card, plaque, chip, icons
//   ./props2d     painted furniture/objects cards; ./character2d rim-lit silhouette people
