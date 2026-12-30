# Review agents (only when the user allows agents)
One agent = one job, read-only, evidence first. The crew was asked for by the user ("agentes que den ideas, que verifiquen el funcionamiento,
texturas, iluminación… uno que se encargue de los easter eggs") and is now part of the method.

| Agent | Job | When | Prompt |
|---|---|---|---|
| Ideas | thread, hook, what each shot shows | with the storyboard, before drawing; again if a version feels generic | `ideas.md` |
| Easter eggs | eggs that live in the set and never steal the scene | with the storyboard; audit on the first render | `easter-eggs.md` |
| Camera director | camera plan with one idea, then the moves | after the storyboard; again if the camera feels generic or frantic | `camera-director.md` |
| Textures | materials, recipes to paste | first look-check stills or first render | `textures.md` |
| Lighting | light source, subject priority, colour story, one light event per word | same moment, in parallel | `lighting.md` |
| Functioning | everything works: timing, text, hands, logic, loop, code | first full render | `functioning.md` |
| Framing inspector | framing + safe zone | after `vve.py framing` is clean, on every full render that will be delivered | `framing-inspector.md` |
| Detail inspector | drawing and richness | optional, same render | `detail-inspector.md` |

**Order:** ideas + eggs (storyboard) → draw → first render → textures + lighting + functioning + eggs audit, all in parallel → apply → second render → framing
inspector → deliver. Write the common brief first: `BRIEF-template.md`.

What it gave the first time (one 52 s video that had passed the automatic QA at 96 % style match): a day farm that read as night, two suns, beans that
un-roasted, a bus and a ship moving backwards, a man standing inside a table, and a recurring thread better than ours.

How to use them well:
1. Fix what the machine already knows first (`vve.py validate`, `vve.py framing`), so agents spend their eyes on what it cannot see.
2. Give full paths, the storyboard text, the user's literal likes and dislikes, and the helpers they may name in their fixes.
3. Do not edit the code they are reading: start the next version in a copy of the folder.
4. Agents contradict each other and ask for too much. You decide: bugs first, then what carries the story, then polish. Tell the user what was left out.
5. Apply, render stills of exactly those times, look at them yourself, then render.
6. **Check the fixes for side effects.** Ending overlays 7 frames early left bubbles on screen for 0.35 s. Resume the SAME agent
   (SendMessage) for round 2: it remembers what it asked for.
7. Two rounds are normal. A third one means the shot must be redesigned, not nudged.
8. **User marks on screenshots:** one agent per marked item, each owning one file (`parts/<item>.ts`), so they work in parallel without clashes. You
   integrate, then judge the result in motion: parts that look right on stills can add up to a restless video.
