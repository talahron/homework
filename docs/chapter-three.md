# Chapter Three: magical abilities (stages 21–40)

Nothing new stands on the islands in this chapter. The four companions who are already there learn forty
abilities, ten each, and show them when they are asked to. This page describes the rule, the magic wand,
every ability, how a show is made, how to install the four voices, and what is tested. How to play is
described in Hebrew in [game.md](game.md#הפרק-השלישי-קסמים-שלבים-2140).

## The rule

```
shared stage = min(raw math, raw English, raw reading), at most 40
```

- Every shared stage from 21 to 40 teaches one ability, for good. The odd ones belong to the companion who was
  there first (dragon, winged cat), the even ones to the second (phoenix, moon rabbit). Math 24, reading 22 and
  English 20 give none yet. When English comes to 21, the dragon has her first one.
- `sharedStage` and `abilityStages` in `public/progression.js` work this out from the raw totals each time. It is
  saved nowhere, so nothing can be earned twice, used up or lost, and whoever already had more than 20 in all
  three subjects has her abilities at once. There is no migration, no new request and no new write.
- Stages 0–20 are what they were. The pictures still end at 20, and each subject still grows its own part of the
  world by itself. The game's snapshot already held the raw totals of the girl who plays.
- `public/abilities.js` holds the forty names. The worksheet says how many abilities she has and what the last one
  is, the parent table how many of twenty and what comes next. A girl who has not come near 21 is not told about it.

## The magic wand

- One small button above the stick (key C), there only when the companion in the lead has learned something and is
  free. With a present or a dish in her hands, at a voice bubble or during another activity it is away.
- It opens a fan (`fan.js`) with her own abilities and nothing else: up to five on a page, and a second page. The
  names are written as large as their blade allows. A tap beside it, the cross or Escape close it. The keyboard has
  arrows, Enter and Escape.
- Something new lets the wand shine until she looks, and a line says so, while she plays and also when she comes back
  after the series was approved. If it is her friend who has learned it, the line names her, and the wand shines once
  the friend is in the lead. For this the browser keeps one number for each companion, the stage at which her fan was
  opened last on this device. Nothing else depends on it.
- While she performs, the large button says "לסיים". That button, a step, a tap on the ground, flying, or the other
  companion end the show at any moment, and she stands where the show had taken her, always on firm ground.
- She performs where there is room: `clearing` in `spells.js` looks for the nearest free ground. She walks out of
  the house and off the bridge first. What needs a place of the island (the lagoon, the falls, the crystals) happens
  there, and in a world that does not have it yet, in the open. Her friend sits down beside it and watches.

## The abilities

| | Shaked | s | |
| ---: | --- | ---: | --- |
| 21 | 🐉 קול הדרקונית | 4.0 | Her own voice: she lifts her head, listens with a tilt, and calls |
| 22 | 🐦 קול הפניקס | 4.4 | Her own voice: she stands tall, her crest rises, and her song ends in a bow |
| 23 | 🐉 מכחול הזנב | 10.6 | The tip of her tail paints a line, a spiral and a flower on the grass. She hops into the middle, and it blooms |
| 24 | 🐦 נוצת המשאלה | 9.8 | A golden feather leaves her train, dances and teases her. She leaps, catches it and puts it back |
| 25 | 🐉 משב כנפיים קסום | 7.6 | A deep breath, one wing and then the other: a wave runs through the plants of the garden, one after another |
| 26 | 🐦 מראת האגם | 9.8 | She meets herself in the lagoon, made of light, and ripples run from her beak like feathers |
| 27 | 🐉 הד הרים | 9.0 | A small roar, arcs of light from mountain to mountain, and a happy surprise when the echo comes back |
| 28 | 🐦 שירת השחר | 9.8 | An original melody of nine notes. Each wakes another plume, and at the end all of them shine together |
| 29 | 🐉 תעופה דרך הקשת | 9.8 | She breathes three rainbow hoops and flies a slalom through them. Each falls into sparks behind her |
| 30 | 🐦 גלימת השמש | 9.8 | Ribbons from her train wind round her as a cloak, and open again in a short flight |
| 31 | 🐉 פסל האור | 10.6 | Three breaths become a dragon of light who copies her, and goes with a kiss on the nose |
| 32 | 🐦 קליגרפיית הנוצות | 11.2 | She paints a sunflower in the air with her train and flies round it while it opens |
| 33 | 🐉 מגן הכנפיים | 9.8 | A gust bends two flowers of the garden. She shelters them under both wings until it has passed |
| 34 | 🐦 מקלעת המפל | 10.0 | She gathers light at the waterfall and throws it out of a whirl as a fan of all colours |
| 35 | 🐉 קסם הקריסטלים | 10.8 | Her tail wakes the crystals, a ray jumps between them and draws a picture of light above |
| 36 | 🐦 קן של זהב | 11.0 | She lays a nest of golden feathers with her beak, rests in it, and it scatters in a circle |
| 37 | 🐉 נשימת האביב | 12.0 | She flies over the garden, and her breath wakes flowers, trees and water in a wave of colour |
| 38 | 🐦 מרוץ השמש | 13.0 | From the grass into the sky, a rainbow from her tail, gold over the whole world, and home through her own light |
| 39 | 🐉 **מלכת הרי הדרקונים** | 20.6 | Finale. A crown drawn into the evening sky, a flight round the castle, garden, falls and bridge in gold, and a coronation |
| 40 | 🐦 **לידת השחר** | 20.4 | Finale. The light of the world gathers in a bud. She rises from it like the sun, ribbons stay over the mountains, and a flower opens for her landing |

| | Yuval | s | |
| ---: | --- | ---: | --- |
| 21 | 🐈 קול החתולה | 4.2 | Her own voice: ears and whiskers, a small meow, a slow blink and a purr |
| 22 | 🐇 קול ארנבת החלל | 3.8 | Her own voice: up go the ears, a tiny call, and a hop |
| 23 | 🐈 חוט הכוכבים | 9.8 | A thread of stars slips between her legs. She winds it up and plays ball with it |
| 24 | 🐇 קפיצת אפס כבידה | 9.0 | A slow rise, half a turn with folded paws, and the landing of an astronaut |
| 25 | 🐈 הליכה על חוט ירח | 9.2 | She walks along a ray of moonlight, bows and jumps down |
| 26 | 🐇 אוזני הסקייטרית | 9.4 | She skates just above the ground. Each ear steers one curve, and she ends in a pirouette |
| 27 | 🐈 אלופת שיווי המשקל | 8.8 | Up on her front paws, half a turn, and three stars to juggle with her hind paws |
| 28 | 🐇 אוריגמי האוזניים | 9.0 | Her ears fold into a heart and a crescent. Then she hides behind them, and is there again |
| 29 | 🐈 הצלת כוכב נופל | 9.8 | A star falls. She catches it on her back between the wings, and takes it home |
| 30 | 🐇 ארנבת השביט | 10.0 | Ears spread like sails, she draws three low curves with the light of a comet |
| 31 | 🐈 חתולת העננים | 11.0 | She curls up on a cloud just large enough for one cat, dreams, stretches and jumps down |
| 32 | 🐇 תזמורת האוזניים | 9.2 | She conducts. Each ear has a side, a light and a sound of its own, and four jumps give the beat |
| 33 | 🐈 קרקס החישוקים | 9.4 | A leap, a somersault and a spin through three hoops, and a landing on a star |
| 34 | 🐇 הקפת כוכבי לכת | 10.4 | Her ears draw three small planets into their course, and her hops make them faster and slower |
| 35 | 🐈 פסנתר הכפות | 10.8 | Stars light up only under her paws, each with its note. She rolls over and plays a rising scale |
| 36 | 🐇 שער הירח | 10.8 | Her ears draw a gate of light. She leaps through it in slow motion and lands on the other side |
| 37 | 🐈 רקדנית האגם | 11.2 | She glides over the lagoon, and every touch of a front paw makes ripples. She ends sitting on the shore |
| 38 | 🐇 גלישה על טבעת שבתאי | 11.8 | A wide ring of light. She surfs round it, leans with her ears, and breaks it into stars |
| 39 | 🐈 **קרקס הכוכבים המלכותי** | 19.0 | Finale. A stage of light in the sky, leaps from crescent to crescent, a falling star, a last somersault, and two paw prints of stars that dance |
| 40 | 🐇 **רקדנית הגלקסיות** | 20.6 | Finale. Her tail draws the arms of a galaxy, her ears send rings into orbit, and she glides home through its middle in a rain of stars |

The lengths of the four voices are those of the silent performance. With a file, she performs as long as it sounds.

## Installing the four voices

The four owner-approved CC0 sound effects are bundled as high-quality MP3 previews in `public/game/`. The exact
sources and creators are listed in `THIRD_PARTY_NOTICES.md`. No clips were edited or substituted. If a file fails to
load or decode, its companion still performs silently, with the same movement and arcs of light.

1. Put the short file into `public/game/`, named like `voice-dragon.m4a`. `.m4a` and `.mp3` play everywhere. 0.5 to 6
   seconds and at most 100 KB, with as little silence as possible at the beginning.
2. Write its name into the list at the top of `public/game/voices.js`: `dragon`, `phoenix`, `cat` or `rabbit`.
3. Run `node scripts/check.mjs`. It fails if a file is missing, too large or named in another way.

Nothing else has to be changed. Her mouth follows how loud the file is, sixty times a second, and the performance takes
as long as the file does. The file is fetched when that companion's fan is opened for the first time, never with the
page. If it has not come 2.5 seconds after she was chosen, she performs without it. It plays through the volume of the
game, so the sound button, a hidden page and the sunset silence it, and ending the show ends it. The roar of ability 27
uses the dragon's file too, more quietly for the echo.

## How a show is made

| | |
| --- | --- |
| `wand.js` | the button. The only part of the chapter that is loaded with the game |
| `fan.js`, `fan.css` | the menu and the forty signs, drawn as lines |
| `spells.js` | the engine: finds the place, turns an ability into an activity, plays its music, moves the camera, and takes everything back at the end |
| `spells-dragon.js`, `-phoenix`, `-cat`, `-rabbit` | the ten abilities of each companion: a few numbers, a melody and one function |
| `lightwork.js` | the kit that they are built with: strokes, trails, rings, discs, feathers, flowers, sprays of motes, rays, the wave through the plants, a twin of light, an open mouth |
| `voices.js` | the four voices and the music box |

An ability is a row of data and one function that makes what it needs and answers with functions of the seconds: where
she is, her pose, single joints on top of it, the light, and what the camera looks at. The head of `spells.js` lists the
fields. A new ability is a new row, a name and a sign. Nothing else has to know of it.

- It runs through `activities.js` like everything else, so walking, buttons, the other companion, a hidden page and the
  night end it in the ways that already existed.
- **Everything is made when the show begins and given back when it ends**: geometry, buffers, the wave in the plants,
  the light over the world, and what was lent, such as the leaf boat that floats aside.
- Everything that shines uses one small shader for strokes and shapes and one for motes, whose points move on the
  graphics chip. They are compiled while the fan opens and kept until the world is left, so no picture waits for them.
  The stars of a flight, which the shows borrow, are asked for at the same moment, however early she opens the menu.
  A mirror image or a twin needs one more, which is asked for when that show begins. No picture file is used.
- Waves through the garden and other light over the world are numbers for the shaders that draw it anyway. No scene is
  built again.
- The sun and its evening go on. Time does not stop for a show, and nothing is earned by one.

**Reduced motion**: each ability is one still picture of its most beautiful moment, which comes and goes softly in 3.4
seconds with three quiet notes. She does not fly or turn, and walks only if there is no room where she is.

## Measurements

Headless Chromium with software drawing (SwiftShader) on a container with four cores, 390 × 844, nothing else running.
"Before" is `claude/voice-bubbles` (`e451772`), "after" this chapter at `458c141`. The numbers compare two versions of
the game with each other. They do not say how fast an old phone is.

**Loading** (median of nine runs, and of seven with a processor four times slower and a slow connection)

| | Before | After |
| --- | ---: | ---: |
| First picture at stage 10 | 433 ms | 433 ms |
| First picture at stage 12 | 490 ms | 496 ms |
| First picture at stage 20 | 553 ms | 553 ms |
| Slow, stage 12 | 3,711 ms | 3,784 ms |
| Slow, stage 20 | 3,969 ms | 4,002 ms |
| Sent before the first picture, compressed | 340.1 KB | 345.8 KB |

The rest, 45 to 50 KB with the book of one companion, comes when the wand is touched for the first time.

| | Usual | Slow |
| --- | ---: | ---: |
| First touch of the wand until the fan is open | 241 ms | 659 ms |
| Every later touch | 4 ms | 16 ms |
| From the choice until the show begins | 89 ms | 154 ms |
| The same for a finale | 87 ms | 155 ms |
| Longest pause in all of this | 0 to 71 ms | 50 to 86 ms |

**Drawing one picture.** With the clock held still, one picture every 0.4 seconds of all forty shows was drawn and timed
by itself up to its last pixel, the best of four.

| | Standing still | Shows, mean of each | Dearest single picture |
| --- | ---: | ---: | ---: |
| Dragon | 39.1 ms | 33.4 to 40.8 ms | 53.9 ms (39) |
| Phoenix | 46.3 ms | 36.6 to 45.4 ms | 53.4 ms (40) |
| Cat | 38.0 ms | 34.4 to 46.9 ms | 49.6 ms (35) |
| Rabbit | 40.9 ms | 33.8 to 38.3 ms | 47.6 ms (40) |

On average a show costs 0.93 times what standing still costs, because the camera comes closer and draws less of the
island. The dearest single picture costs 1.4 times as much. A show adds up to 27 draw calls to the 24 to 28 of the
world.

In real time, all forty one after the other: 37 ms from picture to picture in the median (33 to 47), standing still 36
to 47. The game's own code takes 1.4 to 2.2 ms of it, standing still 1.3 to 1.7. The longest single pause was 132 ms,
in the first show after the world was built.

**The busiest scene:** both islands built, the bridge open, all four companions there.

| | Before | After |
| --- | ---: | ---: |
| On the way over the open bridge, one picture | 46.8 and 47.1 ms | 41.3 and 45.3 ms |
| Wide view over both islands | 48.4 and 46.9 ms | 44.9 and 43.7 ms |
| Standing beside the open bridge, time between two pictures | 38.5 and 33.3 ms | 43.3 and 37.9 ms |
| Finale of the dragon and the cat there (39) | | 39.2 and 38.6 ms |
| Finale of the phoenix and the rabbit there (40) | | 38.4 and 35.1 ms |
| The game's own code in one picture of a finale | | 1.9 to 2.2 ms |

Two runs of the same version differ by up to 15 %, so the differences between the first two columns are noise: draw
calls and triangles of the world are the same before and after (22 and 34 at stage 10, 38 and 60 at stage 20, for the
own island and for both).

**Memory.** Ten rounds with six of the largest shows of the dragon and the phoenix (31, 37, 39, 26, 34, 40), every
second round cut short: 145 buffers, 11 textures and 19 shader programs after the first round and after each of the
others, and a heap of 28.7 to 29.6 MB. The browser suite asks for the same exact equality after each of the forty.

## Tests

| | |
| --- | --- |
| `progression.test.mjs` | the shared stage: uneven, missing and very large totals, each stage in turn, the worksheet and the parent table read the same rule |
| `abilities.test.mjs` | forty different names and signs. All of them on the real models without a browser: smooth, in time, on firm ground at the end, with nothing left behind, also when they are cut short, repeated ten times, begun in difficult places, in the air or on a deck, or shown as a still picture. The voices without files, and with one |
| `frame.test.mjs`, `platform.test.mjs` | the shaders, and that nothing of the chapter arrives before the wand is touched |
| `scripts/game/abilities.mjs` | the real page: every ability from the tap to its end with the buffers and textures counted, the unlock rule while she plays and while she is away, the fan on six screens and with the keys, everything that ends a show, the bridge, the house and a younger world, sound on and off, a voice that is there and one that is missing, a book that does not come or comes too late, no connection, sunset, reduced motion, worksheet and parent page |

## Choices, and what is open

- **Not tried on a real phone.** The measurements above compare versions with software drawing. On the old Android
  phones it is worth looking at the four finales, 34 and 37.
- **The four sounds are missing**, as agreed. The performances are ready for them.
- The mountains are painted on the sky, so the echo of 27 is drawn as arcs over them.
- In 26 and 37 the boat on the lagoon floats aside for a few seconds and comes home by itself.
- 33 shelters two flowers of the garden that is there. 37 lets blossoms of light open over the beds, and the garden is
  its old self afterwards.
- In 35, 39 and 40 it becomes evening for a few seconds, so that the light can be seen. The performers keep part of
  their own colours.
- The bridge in 39 is drawn in light also while it is closed.
