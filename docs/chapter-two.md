# Chapter Two: a growing family (stages 11–20)

How the second chapter is built, where everything stands, and what had to be
adapted. What appears at each stage, with its action, is listed in the generated
[matrix](matrix.md). How to play is in [game.md](game.md).

## Progression

- `public/progression.js`: `VISUAL_STAGE_CAP` is 20, the base stage stays capped at 10. Raw totals are never capped, so somebody who already had 14 sees stage 14 at once, without a backfill or a new write.
- `public/game/catalog.js`: every row belongs to chapter 1 or 2. Rows of the first chapter are still judged by the base stage and rows of the second by the visual stage, so nothing that was unlocked at 10 can disappear.
- The snapshot decoder, the visiting island, the parent table, the worksheet picture and the 3D builders all read the visual stages. The three subjects never wait for each other.
- No schema change, no migration, no new endpoint. The only write of this chapter is still the gift. ([Earned game time](game-time.md) came after it and has its own.)

## Two companions

- `phoenix.js` and `rabbit.js` each build ten stages: egg (11), hatchling (12–14), juvenile (15–16), young adult (17–19) and mature (20). Proportions change between these groups, and every stage also adds feathers, fur, markings or light of its own. Both expose the interface of `creature.js`.
- The rabbit has no wings. Her two ears are the wings: soft ears on the ground, and see-through sails with visible ribs when she glides.
- The phoenix keeps one face through all her ages: calm teal eyes under a soft lid with a hair-fine line of gold, a small bent beak, a sun drop between the brows and one teal row in the wing. A chick of down turns into a slender bird with the neck of a swan, whose brow runs into her beak in one line. `heads` in `phoenix.js` holds both ages, and the size of the head per stage stands in the list above it. She looks up with her neck, so that the camera, which looks down at her, always sees her face.
- Each of her wings is one `fan` in `anatomy.js`: five rows of broad feathers that open, trail behind the beat, and lie flat in layers of their own when they are folded. `phoenix.js` mixes two flights. On the spot she hovers upright and faces the player; on her way she stretches out, banks and glides between the beats.
- `wake` in `effects.js` draws the light she leaves behind: a ribbon from both wing tips and from the end of the train, and a ring over the grass where she takes off and lands. It uses the shader of the rabbit's comet, so nothing new has to be compiled. With reduced motion there is no such light, as before.
- `companions.js` runs the two friends of one girl. The two small pictures (from math 12), or X on a keyboard, hand the controls and the camera to the other one. Whoever is left behind lands, rests, looks around and joins in when asked. The choice lives in memory only.
- The pictures on these two buttons are the drawings of the homework page at the stage she has reached. `scripts/game/faces.mjs` cuts the face out of the drawing, leaves out every shape that the circle cannot show, and writes one small SVG per stage to `public/game/faces/`: twenty in all, as the first friend is grown up by then. The game only names the file, and draws nothing for it. Run the script after changing a drawing in `worlds.js` or `worlds-two-friends.js`; `companions.test.mjs` fails until it was run.
- A present belongs to the girl and not to a companion. Switching never sends, cancels or repeats a request.
- The egg cannot be played. It stands on ground that was always reserved, glows, and rocks when somebody comes near or touches it.
- `gestures.js` describes every performance once, in body-neutral channels (head, lean, lift, turn, reach, squash). Each companion maps them to her own anatomy (`calm` in `anatomy.js`), eggs included.
- Her tail feathers and the light of the comet are flat, so `balance` and `trailing` in `anatomy.js` let them swing across behind her when she turns round, and keep them open to the viewer in between. Both faces are drawn, and `companions.test.mjs` measures from six directions how much of them the camera sees and that they never sink into the grass. Beside a friend on that side she turns to her, so her train hides nobody.

## Buttons

- Everything that can be pressed is measured by one length, `--b` in `game.css`: 34 px on phones and 40 px on larger screens. The other controls are multiples of it, so they stay in proportion.
- The buttons are small so that the world is seen, but each takes a touch up to 4 px beside it and 7 px above and below. `family.mjs` checks on nine screen sizes that a finger 20 px off the middle still presses the right one, and that nothing overlaps.

## Island

- The walkable ellipse grows in depth only, from 21.1 × 11.9 to 21.1 × 17.85: exactly 1.5 times the area. Both landings of the bridge, every old coordinate and the rules for presents stay as they were (`route.js`).
- New features stand only outside the ellipse where presents may lie, or on ground that was always reserved (`groveSites` in `places.js`). A present from the first chapter is never under or behind a new model.
- When reading runs ahead of math, each garden feature sits on a small floating terrace that touches the rim, at the coordinates it keeps after the island has grown.

## Home

- The house grows upwards inside its old footprint in every combination of levels. The kitchenette fills the free back wall of the ground floor (12–14). The third storey holds the bathroom (15), and from 16 also the private bedroom behind its own wall and doorway.
- Nothing from the first chapter moves. The second bed stands in the shared bedroom at 11–15 and moves to its own room at 16. The gallery, the instrument and the plants of the shared living corner (20) stand on the middle floor, next to the first bed, the dresser and the library.
- `rooms.js` models the rooms, `props.js` the things that companions hold, eat and wear.

## Garden and bridge

- `grove.js` and `trees.js` model the garden, `vistas.js` the three views of the lookout, `effects.js` everything that glows, drips or flies.
- The bridge has two halves. Each side shows the rails, the lanterns and the entrance of its own reading level, and crossing works the same at every combination.

## Activities

- `routines.js` is one table of all new activities: duration, where she stands, pose, props, particles and notes. `activities.js` runs it with the engine of the first chapter: approach, one action button, a visible result, and walking away ends it.
- When an object has several uses, up to four pictures appear above the button (snack, dish, hat, framed picture). Nothing that is chosen there is stored.

## Pictures

- `public/worlds.js` draws stages 0–10 exactly as before. `worlds-two.js` with `worlds-two-friends.js`, `worlds-two-garden.js` and `worlds-two-home.js` compose the grown picture around it in a wider view box. The worksheet page loads them only for a world above stage 10.

## Loading and drawing

A phone has to do less for each new thing than it did before, or the second chapter would open twice as slowly as the first. Measurements are in [the last section](#measurements).

- **Opening.** `index.html` names every module (`modulepreload`), so they arrive together and not one after another. `main.js` asks for the snapshot at the same moment. The shaders are requested before the snapshot is there (`primer.js`), and the driver compiles them while the models are built. The two companion buttons show ready files. The sky and the landscape of a world are painted when it first comes into view, and the other island is built when the bridge opens.
- **Few programs.** The whole game links 15 shader programs, 9 of them for the first picture. ([Voice bubbles](voice-bubbles.md) came later and bring one more, when a bubble is near.) One program draws every painted surface, one draws all pictures and plain colours, one all water. Solid and see-through things share a program. A new material must use one of them or be added to `primer.js`: `browser.mjs` fails when something needs a program that was not asked for, and all page suites fail when one is linked while playing.
- **Few draw calls.** `batch()` bakes everything that stands still into one mesh, as before. `rig()` (`rig.js`) does the same for what moves: up to 40 parts share one draw call, and their places are handed to the shader right before. Groups are moved, turned, scaled and hidden as if each of them were still on its own. Parts whose points change draw themselves. On the few chips without room for 40 places, everything draws itself.
- **Little work per frame.** An object's place is worked out again only after it moved. Groups that became empty when they were baked leave the scene. The page is written to only when something changed.
- **A smaller engine.** `scripts/game/vendor.mjs` leaves the texts of the built-in shaders out of three.js, because the game draws with its own.

## Adapted from the brief

- The home did not get wider but higher: the ground beside it may hold presents.
- Bathroom and private bedroom share the third storey. Its floor is as deep as the house and slightly wider than the storeys below, so the furniture up there is a little smaller than downstairs.
- The laundry basket stands on top of the washing machine, and there is one washstand with two bowls: teeth on the left, paws on the right.
- Accessories, the switch and the framed picture are not remembered after a reload, as no new writes were allowed. A bow, a hat or a wreath is seen on the companion herself, not in the small picture on her button.

## Tests

- `chapter-two.test.mjs`, `frame.test.mjs`, `platform.test.mjs` and `flicker.test.mjs` run on the real models without a browser: unlocks in mixed combinations, reachability of every action, presents clear of every new model, the bridge, both companions at all stages, and the budget of draw calls and shaders.
- `scripts/game/browser.mjs` builds all 126 stages in a browser and asks every shader whether it compiled. `tour.mjs` uses every new thing in the real page, `family.mjs` plays with both companions (arrival, switch, a present in flight, unlocks while playing, visits, small screens, reduced motion), and `lifecycle.mjs` measures stages 10 and 20 with the same steps.

## Measurements

Headless Chromium with software drawing, the same steps and the same machine, with nothing
beside it. Medians; Shaked's world. These numbers compare versions. They are not phone numbers.

| | Stage 10 before this chapter | Stage 10 now | Stage 20 now |
| --- | ---: | ---: | ---: |
| Opening the game | 711 ms | 546 ms | 688 ms |
| … with a processor four times slower | 2.47 s | 2.01 s | 2.49 s |
| … and a slow connection (150 ms, 5.4 Mbit/s, not compressed) | 4.17 s | 3.64 s | 4.36 s |
| Draw calls per picture, own island / both | 90 / 190 | 22 / 34 | 37 / 58 |
| Triangles, own island / both | 92K / 156K | 92K / 142K | 196K / 286K |
| Shader programs in the whole game | 11 | 15 | 15 |
| Buffers on the graphics chip, both islands | 992 | 151 | 250 |
| Time per picture, wide view / on the way to the bridge | 54 / 44 ms | 44 / 40 ms | 69 / 54 ms |
| … of it in our own code | 1.1 / 1.5 ms | 0.9 / 1.1 ms | 1.4 / 2.2 ms |
| Pause when the sister's island grows | 109 ms | 76 ms | 116 ms |
| Memory kept by the page, one island / both | 11 / 19 MB | 14 / 25 MB | 21 / 40 MB |
| Download, gzip | 232 KB | 330 KB | 338 KB |

Before the work on loading, stage 20 opened in 949 ms and needed 175 draw calls for one island.
The opening was measured once more when the phoenix had got her new wings and flight: 698 ms
for the old stage 10, 552 ms at stage 10 and 691 ms at stage 20 now. With a processor four times slower
it is 2.55, 1.86 and 2.48 s. She opens as fast as the version just before her (641 ms both, in one
session). Her flight takes the same draw calls and no new shader program, and about 1 ms more of our own
code per picture on that slower processor.

Her finer head came last, on 2026-12-24. It takes the same draw calls, 2 to 5 % more triangles on her and
2 KB more to download. The game opens as fast as before it: 544 ms before and 524 ms after at stage 12,
599 and 619 ms at stage 20 (medians of nine runs that differ by more than 100 ms among themselves).

What stays heavier at stage 20: twice the triangles, because there is twice as much to see, and
106 KB more to download the first time. Software drawing charges far more for triangles than a
graphics chip does. The resolution is limited (1.35 on phones) and drops by itself when pictures
take too long. A real older Android phone has not been tested.
