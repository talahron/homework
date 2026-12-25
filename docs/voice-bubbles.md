# Voice bubbles

A child walks to the bubble blower of her world, speaks for five seconds, and a soap bubble carries her real
voice over the bridge to her sister. It waits there until it has been heard. This page describes the rules,
what is kept and for how long, the way of a bubble, and what happens when something goes wrong. How it looks to
the family is described in Hebrew in [game.md](game.md#בועות-קול).

It is no chat. There is no text, no list, no choice of a recipient and no history, and nothing outside the game
says that a bubble has come.

## The rules

- **Two stations**, one in each world. Both appear at the same moment: when one of the two girls has come to
  stage 11 in any subject. So whatever is sent has a place to wait in, it can be answered, and nobody has to
  catch up first. Each girl uses the one in her own world, with either of her companions.
- **The recipient** is always the other sister, also when she is not in the game.
- **Five seconds at most.** The recording is sent by itself when they are over. Until then she can cancel.
- **One bubble waits for each girl.** As long as hers is unheard, the button at the station says who has not
  heard it, and nothing new is recorded. An unheard recording is never replaced.
- **Heard to the end, it is deleted**, at once and for good. A bubble that was not heard to the end stays. If her device
  finds no sound in one, she can let it go herself, and nothing else does.
- Bubbles belong to a visit. They need [game time](game-time.md) and cost none beyond the seconds that pass, and
  they give nothing: no minutes, no approvals, no progress and no new thing in the world.

## Privacy

- The microphone is asked for in one place (`record` in `voice.js`), after a press at the station. Its tracks are
  stopped when the five seconds are over, when she cancels, walks away, crosses the bridge or changes to her other
  companion, when the page is hidden or left, and at sunset.
- The permission policy of the site forbids the microphone everywhere but under `/game/` (`public/_headers`).
- A recording is in three places at most: in the memory of the page until the server has it, in one row of D1
  until it was heard, and in the memory of the page that plays it. It is in no file, log, cache or address. Every
  answer is `no-store`, and an id says nothing without the personal key of the girl it was sent to.
- Sender and recipient follow from that key. A request cannot name either of them. The parent's key cannot listen.
- Cloudflare D1 keeps a history of the whole database for restoring it
  ([Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)): 7 days on the free plan. Within that
  time the owner of the account could bring back an earlier state, with a recording that was deleted since. An export
  of the database holds a recording that waits at that moment. Both are only in the owner's hands.

## Where it is kept

Migration 8 (`schema.mjs`, `migrations/0008_voice_bubbles.sql`) adds two empty tables and two indexes. No existing
table, row or trigger changes.

| `voice_bubbles`, at most one row per child | |
| --- | --- |
| `recipient` | who will hear it, the primary key |
| `id` | the key that the recording page has made |
| `audio` | the recording, a BLOB of 1 to 49,152 bytes. Five seconds are about 14 KB |

`voice_receipts` holds the key, the sender and the day of each delivered bubble, for seven days like the other
command keys. That is what a repeated request needs, and it knows nothing of the sound: a bubble that was
delivered once is not delivered again, even if it has been heard since.

## Requests (`game-voice.mjs`)

`GET /api/world?game=1` has one more entry once the stations stand: `voice: { waiting, sent }`. These are the keys of
the bubble that waits for her and of her own that is still unheard, or `null`. The index `voice_bubbles_signs`
answers it, so the look every twenty seconds never opens a recording. The page does not ask more often than before.

| `/api/game/voice?id=…` | |
| --- | --- |
| `POST` | sends the recording in the body. 200 and `{ voice }`, also when the same key comes again. 409 `waiting`: the last one is still unheard, and nothing was saved |
| `GET` | the recording, for the girl it was sent to. 404 `gone` for everybody else and when it was heard |
| `DELETE` | she has heard it to the end. It deletes exactly this one, never a newer one, and is answered the same again |
| `DELETE …&unplayable=<SHA-256>` | her device finds no sound in it, and she lets it go, see below. Only the recording with exactly this print goes. 409 `kept`: something else is kept here than what has arrived, and it stays |

`POST` and `GET` need a running visit (403 `asleep`) and the stations (403 `locked`). `DELETE` also works after sunset,
so that a voice heard in the last second does not come back.

## What is a recording (`voice-sound.mjs`)

What is accepted takes the only place that waits for her. So before anything is saved, the Worker reads the file the
way a player does, and refuses with 400 `invalid`:

- **The file.** WebM, at most 48 KB, one segment, one track. No element reaches over the end of the one that holds it,
  and only the segment and its clusters may be without a size, as a recorder writes them. The type that the request
  names has to fit too, but it is not believed. The table refuses a larger row as well.
- **The clock.** Where every cluster and block begins, in the unit that the file names (`TimestampScale`, and the scale
  of the track). The clock never runs backwards or ahead of its own sound, and at the end it shows at most six seconds.
  So do the packets, and a length that the file claims has to agree. Five seconds that play for eighty are refused.
- **The head of the sound.** `OpusHead` with its 19 bytes, one or two channels in the plain order, the same number as
  in the track, and no more to skip than a real encoder does.
- **Every packet**, by the rules of RFC 6716, 3.4: the number and the sizes of its frames fit into it. At least one
  second of sound in all.

What is kept is then written anew (`asVoice()`): a plain head and the packets one after the other. Nothing else of the
file that came is left, not even the name of the program that made it. 21,000 damaged copies of real recordings were
shown to the Worker and to Chromium: the browser played every one that the Worker had accepted.

## A bubble without a sound

If a browser finds no sound in a bubble, it is fetched once more, because it may have been damaged on its way. If that
does not help either, the browser has to play another recording, a moment of silence that `voice.js` brings along:

- **It cannot play that one.** The device is at fault: "המכשיר הזה לא מצליח להשמיע בועות. הבועה תחכה לך".
- **It can.** She is told so, and that she may choose: "לא הצלחנו להשמיע את הבועה. היא תחכה לך, ואפשר גם לפוצץ אותה".

None of this deletes anything. A device can fail with a recording that another one plays, so the bubble stays, and nobody
but herself takes it away. As long as she is at the station, two small pictures stand above its button: listening, which
is what the button does as well, and a bubble that bursts. Only a touch on that one lets it go (`letGo()` in
`bubbles.js`), and a touch in the first 0.6 seconds after it has appeared does not count. The Worker then deletes it only
if exactly what it keeps has arrived on her device, byte for byte. If not, the way was at fault, and it stays: "הבועה שלמה.
אפשר לנסות להקשיב שוב". When it is gone, the place is free, and she can ask her sister for another one.

She may also go on to something else while the page waits for the connection, the decoder or the print of the file. After
each of these steps `listen()` looks whether she still listens, and does nothing more if she does not.

## The way of a bubble (`bubbles.js`)

| | |
| --- | --- |
| **Recording** | A small bubble comes out of the ring and swells as long as she speaks, by the same step with every number. After five seconds it is more than twice as wide, and with that size it leaves and crosses the bridge (`swell()`). The numbers 5 to 1 stand inside it, and the film trembles with her voice. Her companion blows, and the music falls silent |
| **Closing** | The film closes behind the voice, and the bubble hovers before the ring with a heart inside until the server has it |
| **The flight** | Only after the server's answer. It rises, drifts along a curve over the arch of the bridge and the water, and sinks to the other station, 9.8 seconds. The camera goes along and then back to her |
| **Waiting** | Over the station of her sister, until it is heard. If they both play, it arrives at the next look of that page, within twenty seconds. It comes to her and shows her the way, see below |
| **Listening** | It comes down to her, its film moves with the voice, and it dissolves from the top at the end. Her sister sees that hers was heard |

`course()` is the way: one curve through the real places of the two stations and the bridge, the same for both girls
and only mirrored. A test follows it through both finished worlds and finds nothing nearer than its film.

The film (`soap.js`) is one shader on one flat piece that always faces the camera. For each point it works out both
walls of a round bubble that is a little out of round. The colours come from the thickness of the film, as in a real
one: light that is reflected on both of its sides, for three wavelengths. The bubble mirrors the sky of the world it is
in, and that changes on the way. There is no physics engine, no picture file and no second picture of the world.

**How she learns that a bubble waits** (`beckon.js`). Nothing is written anywhere. The bubble itself, with a rose heart
inside, greets her in the middle of the picture, above her companion, for three seconds. Then it floats to the rim, on
the side where her station is, and waits there. Now and then it nudges in that direction, and small bubbles run ahead of
it. A touch on it is enough: her companion goes to the station, from anywhere, also down the stairs or home over the
bridge. While the camera moves, a touch also counts where the bubble was in the last half second: her finger lands where
she saw it, and on a slow phone it is somewhere else by then. Nothing is heard and nothing is asked for before she presses
the button there. As soon as the station is in the picture, the bubble settles in its own place above it. Over the whole
island, seen from afar, it stands above the station like a pin in a map.

- A bubble that was there before her greets her when she enters. One that arrives while she plays comes in from the side
  of the station with four soft notes. If she can see the station, she sees it arrive there instead.
- It never disturbs: as long as she is on the swing, asleep or at anything else, it waits, and it comes when she is free.
- It is no element of the page but the same bubble at another place in the world. The camera has no perspective, so
  what looks right on the picture is right in the world. It keeps clear of all buttons on every screen.

**The place** is behind the lamp of the bridge, at the rim of the old ground. It was free at every stage from 11 to
20 and is not reached by anything that is reserved: no thing, way or activity is nearer than a companion needs, and no
present can be put there, because presents keep more distance from that edge. A test checks it against every stage.

**Reduced motion**: the bubble does not sway, the picture changes instead of travelling, a wide view shows both
stations and the bridge between them, and there are no drops and no trail. It still swells while she speaks, because that
is how she sees the time pass. A bubble that waits is in the middle of the picture first and then at the rim, without a
way in between.

## When something goes wrong

She is told that a bubble was delivered only when the server has said so.

| | |
| --- | --- |
| No permission, no microphone, or it is in use | A line says which of the three. The film goes back into the ring, and nothing was sent |
| She cancels, walks away, another app comes to the front, or a call takes the microphone | The recording ends and is forgotten |
| Not a sound, not even a rustle | "לא שמענו כלום". Nothing is sent |
| No connection, or the server is not well | The bubble waits over her own station and keeps her voice. It tries again after 1, 3 and 8 seconds, when the connection returns, with every look at the server and when she presses, for two and a half minutes. Then it bursts and says so |
| The answer is lost | The same key is sent again and changes nothing. The next look at the server can answer it too |
| Her last bubble is still unheard, from another device | It bursts, and a line says who has not heard the last one |
| Listening is broken off, by herself, the connection, a hidden page or a file that does not sound | The bubble goes back up and stays |
| The files for the bubbles do not come | She is told, and the next touch asks again. They are fetched before they are imported (`parts.js`), because many browsers, Chrome 145 among them, never repeat an import that has failed |
| Heard, but the server does not know it | The page tells it again with every look, and does not offer her the same bubble twice |
| Two devices of one girl | Both see the bubble. When it was heard on one of them, it dissolves on the other |
| Fewer than eight seconds left | "כבר ערב. נפריח בועה בפעם הבאה", and no recording begins |
| The night comes | Recording and listening end. What was not sent is forgotten, and what was not heard to the end stays |
| She has a present in her hands | She puts it down first, as before every other activity |
| A browser that cannot record WebM with Opus | A line says so. Hearing works wherever the browser can decode it |

## What it costs

No service, subscription or package is new. A bubble is about 14 KB on its way in and once more on its way out, and a
dozen small writes in D1 with its indexes. That is far below the free limits of Workers and D1.

Measured with the same steps on the same machine, software drawing, medians of nine, seven and three runs, before →
now. These numbers compare versions. They are not phone numbers.

| Shaked's world | Stage 10 | Stage 12 | Stage 20 |
| --- | ---: | ---: | ---: |
| First picture of the world | 0.47 → 0.48 s | 0.53 → 0.54 s | 0.60 → 0.60 s |
| … with a processor four times slower and a slow connection | | 3.71 → 3.79 s | 4.00 → 4.04 s |
| Draw calls, own island / both | 22 / 34 as before | | 37 / 58 → 38 / 60 |

- The game downloads 341 KB instead of 332 KB (gzip) at the start. Everything about voices and bubbles, 22 KB, comes
  only when she is near the station or a bubble waits.
- On a phone-sized screen at stage 20 a picture takes 34 to 38 ms with a bubble and without one, and our own code
  1.2 to 1.7 ms of it. She stands at the station in 20 draw calls, speaks in 22, listens in 25, and the flight takes 29.
- The bubble that shows her the way takes two draw calls, 26 instead of 24 in the middle of her world, and less than one
  millisecond. When it is gone, nothing of it stays.
- The first flight builds the other world, as opening the bridge always did. That happens while the bubble closes.
- After ten bubbles in each direction there are as many buffers, textures, shader programs and audio contexts as after
  the first, and the memory differs by less than 1 MB of 42.
- When the stations appear while the bridge is open, both worlds are rebuilt in one step, once: a pause of 0.10 to 0.16 s
  instead of 0.06 to 0.11 s.

## Rollout and rollback

- The first worksheet or parent request after the deploy applies migration 8. Until then the world is as before,
  without stations. Rehearse it on an export, as described in
  [architecture-improvements.md](architecture-improvements.md#5-rollout-and-rollback).
- A page that was open during the deploy has no station until it is loaded again.
- Going back to the old version needs no change of data: it does not know the two tables. A recording that waits then
  stays where it is until the new version returns. To delete it, run `DELETE FROM voice_bubbles;`.

## Trying it without a server

```sh
node scripts/game/family-preview.mjs <folder> sisters
```

builds a folder with the real games of both sisters side by side, answered by the real Worker code from an invented
database in the browser. On a phone one world is open at a time. The stage can be chosen, the connection can be taken
away, and a short tune stands in for the voice where a page may not use the microphone. Serve the folder over HTTP and
open its `index.html`. Everything is forgotten when it is closed.

## Tests

| | |
| --- | --- |
| `voice.test.mjs` | the rules through the real API: both directions, access of every key, repeated, parallel and late requests, an unheard bubble, no recording in an ordinary look, visits, stages, files that are no voice, the upgrade |
| `bubbles.test.mjs` | the place at every stage, a world that is otherwise the same, the way without obstacles, what the button says, the one place that opens the microphone, a listening that is stopped at each of its steps |
| `companions.test.mjs`, `frame.test.mjs` | every companion at every stage speaks and listens, the budget of draw calls, the shader |
| `migrations.test.mjs` | the new tables on every old shape of the database, the rehearsal |
| `scripts/workerd/d1.mjs` | recordings byte for byte through workerd and local D1, with parallel requests |
| `scripts/game/bubbles.mjs` | the real pages with a real recorder: every line of the table above, both directions with one of them away, both at once, two devices, sunset, stage 10 to 11, reduced motion, and the preview |

Recordings in these tests are made by the browser from its test signal, or built from silence
(`scripts/voice-sample.mjs`). No real voice is in the repository.

## To confirm, and limits

- Not tried on a real phone. Everything here ran in Chromium with software drawing and a test signal instead of a
  microphone. On the old Android phones it is worth looking at: the question for the microphone, the loudness of a
  recorded voice, and how smooth the flight is.
- The place of the stations, and the rule that both appear when one girl has come to stage 11, are choices. The place is
  `bubbleSite` in `places.js`, the rule is `blowers` in `voice-rules.js`.
- A voice that the server does not have yet is lost when the page is closed.
- On a device that plays no bubble at all, one stays, and as long as it does, no new one can be sent to that girl. She
  can hear it on another device, or it can be deleted as above.
