# Prompt: textures and materials agent
Read the common brief, then the props, art and set files. Folder: review/textures. Compare 1:1 crops with the quality bar.
Judge every surface: the subject in macro and in mass, liquids, glass, wood, cloth, metal, food, soil, leaves, walls, floors. Say which look like
plastic, clumped, flat, blurry or low resolution, repeated, z-fighting or aliased.
Then deliver recipes that can be pasted, as `.ts` files in your folder: geometry, normal/bump/roughness maps, clearcoat and environment, segment
counts for one hero vs hundreds of instances, and how to place masses so each piece reads (spacing, size and tone variance, contact darkening).
Offline render: quality first, under about 0.4 s per frame. Give the import line, the call that replaces the old one, and the order to do them in.
Start from `src/kit3d/materials.ts` (water, sand, turf, rock, facades, steel, sky cloth) and `tabletop.ts` (wood): propose a new recipe only where they do not fit.
