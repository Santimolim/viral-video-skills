// STARTER CAST — placeholders. Replace every person with the people of THIS story (creative/world-design.md §2).
// `vve.py validate` warns while this file is still the starter's. Wardrobe: figure.ts `Spec`; anything missing (a uniform,
// an armour, a hairstyle) is painted with `wear`, and any object in the hand with { kind: "paint", draw }.
import { Spec } from "../../kit3d/figure";
export const CAST = {
  hero: { skin: "#c08a62", hair: "#2b1512", style: "pony", top: "tee", topCol: "#7a86a8", topCol2: "#ffffff", bottom: "pants", botCol: "#4a5270", shoes: "#e8e8f0" },
  other: { male: true, skin: "#8a5636", hair: "#1c1010", style: "short", top: "tee", topCol: "#a8a2b4", topCol2: "#ffffff", bottom: "pants", botCol: "#5a5668", shoes: "#e8e8f0" },
} satisfies Record<string, Spec>;
