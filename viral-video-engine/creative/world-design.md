# World design — a new world for every video
**The story decides the world.** What the user approved on velitas is a WAY of drawing (bible §0c), not a street, a night, a cat or
those characters. Two videos in a row must not look like the same place with another script. Fill `src/videos/SLUG/world.md` before
writing any shot; `vve.py validate` warns while it is the empty one, while `cast.ts` is still the starter's, or when code is imported
from another video.

## 1. From the script to the place (10 minutes, on paper)
1. **When and where, exactly.** "Rome" is not enough: "a tavern in Rome, AD 80, noon". Abstract topic (inflation, sleep, habits): choose
   the everyday place where it hurts (the till, the bed at 3 a.m., the desk), not a void with icons.
2. **The light that changes.** Pick a `LIGHT` preset (night, dusk, day, dawn, indoor, cold) and what in THIS story switches it: an oven
   opens, the sun crosses, a screen wakes, a wave goes over. Night is not the default: choose it only if the story happens at night.
3. **Three hues + one accent.** Take them from the subject (terracotta, bone, dark olive + wine red), not from the last video. The accent
   belongs to the thing the narration explains. The band behind the captions (y 288–538) stays dark or quiet in every light.
4. **2–4 places, each used at least twice** and different on return (open/closed, full/empty, before/after). That is where retention
   and coherence come from; a new set per sentence looks cheap.
5. **Five objects only this story has.** If they would fit in any video (generic tree, generic house, sparkles), replace them.
6. **The gauge.** The number shown by a physical thing of that place: loaves on a shelf, grain in a scale, floors of a tower.

## 2. Cast (2–5 people)
For each one: who, what they WANT in the story, the garment only they wear, the object in their hand, what they do in the hook.
- They must be told apart in a black silhouette: vary height, build, hair or hat, and posture. Give each a colour nobody else has.
- Clothes, skin and hair come from the place and time; check them (source in `world.md`). No costume cliché for a living culture.
- `Spec` covers common garments and hats. Anything else is painted: `wear: { torso, over, head }`, `held: { kind: "paint", draw }`.
- Never reuse a character from an earlier video unless the user asks for a series.
- No people in the topic (planets, cells, machines)? Then the hero is the object; add one human only for scale or reaction.

## 3. Life and jokes
Choose them from the place: what lives there, what people leave lying around, what the signs say. Plan per scene in
`creative/easter-eggs.md`. A cat and a dog were the velitas gag: the next video needs another one.

## 4. Six topics worked out (to show the range, not to copy)
| Topic | Place and light | Cast | Gauge | Gag |
|---|---|---|---|---|
| Why we yawn | bus at 6 a.m., cold blue → sun in the window | driver, student, nurse off shift | yawns lighting seats one by one | a baby who never yawns |
| How a volcano cools the planet | farm in 1816, grey noon, snow in June | farmer, daughter, bread seller | thermometer nailed to the barn | the scarecrow gets more clothes each time |
| Coffee vs. tea | counter split in two, warm / green | two stall owners | two towers of cups | a customer who only wants water |
| Why your phone dies in the cold | ski lift, white day | skier, lift operator | battery bar made of ice | a snowman charging a phone |
| The first vending machine | temple porch in Roman Egypt, noon sun | priest, inventor, thief | coins on the lever's plate | the thief tries a new trick every time |
| Compound interest | kitchen table over 40 years, light by decade | the same woman ageing | jars on a shelf that need a bigger shelf | the calendar photo changes |

(Topics and years here are examples of design; check the facts before using any of them.)

## 5. Building it
`world(S, "day")` → `outdoor(…)` or `room(…)` → `things(…)` for the middle distance → **paint the five specific objects yourself** with
`card()` → people → `cuts()`. The presets are the stage floor, not the finished set: a shot made only of presets looks generic.
`street()` and `town.ts` are a Colombian colonial street at night: use them only when the story happens there.

## 6. Test before animating
Look at one still per place, small, without captions:
- Can somebody who has not read the script say where and when it is?
- Cover the people: is it still THIS story? Cover the place: do the people still tell it?
- Put it beside the last delivered video: a different light, palette, cast and gag? If two of the four match, change them.

## When the subject is a thing (food, product, tool, body part)
Learned by comparing our own video with a reference on the same audio. People carry the story, but the thing must still be the star:
- **Scale**: in at least half of the setups the thing fills 60 % or more of the frame width. Tables with people around them do not count.
- **Go in early**: in the first 1-1.5 s the camera enters, opens or crosses the thing. Do not only show it from outside.
- **Surface**: one macro setup with real relief (bump or displacement, pits, wet shine, scratches). Smooth plastic does not make anyone hungry.
- **Quiet background** in those macros: one tone + soft light, so the thing reads at once and the captions stay clean.
- **More motion in macros**: things fall, spin, float past the lens. Aim for `motion` 3-4.5; people scenes can stay near 2.
- Plan it in the storyboard: mark each setup P (people) or T (thing) and count them before drawing.

## The gag must not disgust
A recurring gag is seen ten times, so test it before drawing it: would someone who dislikes it still finish the video?
- No insects, vermin, dirt or body fluids as character, gag or easter egg, however cute the drawing. With food it is worse.
  (An insect with a suitcase in a food video was the first thing the user asked to delete.)
- If the script itself names one, show its trace (a hole, a bite mark) and move on.
- Prefer an object of the place that changes state (a label, a lid, a light, a sign) over an animal mascot.
