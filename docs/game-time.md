# Earned game time

Three approvals, one of each subject, open the world for five minutes. This page describes the rules,
where they live, and how a visit ends. How it looks to the family is described in Hebrew in
[game.md](game.md#זמן-משחק).

## The rules

- A **series** is one math, one English and one Hebrew credit, in any order and on any day. The number of
  full series is `min(math, english, reading)` of the raw totals, so submitted work, legacy daily credits
  and the parent's `+1` for practice on paper count alike.
- Every new series is one **part** of five minutes. Parts add up until she plays and are never lost.
- A subject that the parent has switched off gets no new credits. As soon as its total is the lowest of the
  three, approvals complete no new series. Nothing is lost: the credits of the other subjects wait, and each
  later credit of the missing one completes a series.
- One **visit** uses everything she has, without a break. Whatever is earned while it runs is added to the
  same visit.
- What was approved before this version earned its place in the world, but no game time: both girls start
  with 0 minutes, and the count begins with the next full series.
- The parent's `+5` gives one part and touches no approval and no total.

## Where it is kept

Migration 7 (`schema.mjs`, `migrations/0007_game_time.sql`) adds two small tables and one trigger. No
existing table, row or trigger changes.

| `game_time`, one row per child | |
| --- | --- |
| `baseline` | full series on the day of the rollout |
| `bonus` | parts given by a parent |
| `used` | parts already handed to a visit |
| `since`, `ends` | the current or last visit, in milliseconds of the server's clock |
| `path` | how far its sun had come at `since`, 0–1 |

`game_bonus` holds the idempotency key of each `+5` for seven days, like `parent_commands`. Its insert
trigger adds the part, so a repeated request adds nothing.

The parts that are waiting are never stored. They are always worked out again:

```
waiting = max(0, min(math, english, reading) - baseline + bonus - used)
```

So nothing has to notice "the third approval". A partial or repeated approval does not change the
minimum, and a correction by hand can neither give time twice nor make it negative.

## How a visit runs (`game-time.mjs`)

- `enterGame` starts a visit if none is running and parts are waiting: `ends = now + parts × 5 minutes`, in
  one conditional statement. If a visit is running it changes nothing, so a reload, a second tab, another
  device or two requests at the same moment all join the same visit.
- `extendVisit` hands new parts to a running visit. It is part of the same batch as the approval, the legacy
  credit, the `+1` or the `+5` that earned them. For a child who is not playing it changes nothing.
- `timeLeft` only reads: `{ left, running, sun }`, with the milliseconds left and the way of the sun. A
  reading never writes, and no clock of a browser is ever asked.
- Time runs by the server's clock from the first moment of the visit until `ends`, also when the game is
  closed or the phone sleeps.

| Request | Who | |
| --- | --- | --- |
| `GET /api/world?game=1` | the child | the world and her time. Without time left the answer holds only `{ student, time }` |
| `POST /api/game/enter` | the child | the same answer, and a visit begins if time is waiting |
| `POST /api/game/gift` | the child | as before, but only while a visit runs. Otherwise 403 `asleep` |
| `POST /api/parent/game-time` | the parent | `{ student, commandId }`: one part. The key is required, and 409 says that it was used for the other girl |

`GET /api/today` and `GET /api/world` tell a child her own time as `time`. `GET /api/parent` tells the parent
both, each in the entry of that girl in `today`.
Neither the game nor the pages ask more often than before. A visit adds two requests, one when it begins
and one when its sun has set.

## What she sees

- **Homework page** (`worldSection` in `ui.js`): the picture stays. With time it is the way in, and a line
  says how many minutes wait. Without time it lies in moonlight, has no link, and says what wakes it.
- **Before the visit** (`main.js`): looking is free. The snapshot and the modules load as before, and the time
  begins only when the world stands ready on a visible page. Loading, a phone that cannot show 3D and a page
  opened in the background cost no minutes. She sees the world as early as before. The buttons follow when the
  server has answered that the visit has begun, and until then nothing can be moved.
- **The sun** (`sundial.js`): one small sun for each world, on a curve of 380 tiny steps from left to right. It
  has no numbers. More time makes it slower from where it stands, never back.
- **The clock** (`daylight.js`): counts down between two answers of the server. It counts from the question and
  not from the answer, and of two clocks it believes the one that moved more, because one of them stands
  still while a phone sleeps. So the page may close a moment before the server, never after it.
- **Sunset**: in the last 90 seconds the colours of the world turn warm, and the sun of the mountains goes down
  behind the peaks. All of it is one factor on the light that every shader already had (`daytime` in
  `shape.js`), so there is no new shader program.
- **Night**: at 0 every input lets go and nothing new starts. A present stays in her hands and an activity may
  end in peace. The friends lie down, the music fades, the night sky covers the world, and after 5.4 seconds a
  short morning leads to her own homework page. The page asks the server once more at sunset: if a series was
  approved in the last seconds, the night draws back and the same game goes on.
- **Without a connection** the night comes all the same. The page then waits with a button instead of sending
  her to an address that cannot open.
- **Reduced motion**: the sun still moves in its small steps and the colours still change, but the parent's
  light, the glad sun and the fades of the page stand still.

The parent's page shows one light for each girl: it glows while she has time, with whole minutes while they
wait and minutes and seconds while she plays, and it is an empty ring with 0 otherwise.

## What it costs

The same steps on the same machine as in [chapter-two.md](chapter-two.md#measurements), software drawing, medians
of nine and of seven runs. These numbers compare versions. They are not phone numbers.

| Shaked's world | Stage 10 before | Stage 10 now | Stage 20 before | Stage 20 now |
| --- | ---: | ---: | ---: | ---: |
| First picture of the world | 1.07 s | 1.07 s | 1.31 s | 1.37 s |
| … with a processor four times slower and a slow connection | 4.22 s | 4.27 s | 4.88 s | 5.00 s |
| Buttons after the first picture | 0 s | 0.31 s | 0 s | 0.49 s |
| Draw calls, own island / both | 22 / 34 | 22 / 34 | 37 / 58 | 37 / 58 |
| Shader programs | 15 | 15 | 15 | 15 |
| Download of the game, gzip | 330 KB | 338 KB | 338 KB | 346 KB |

The buttons wait for two or three of the slow pictures of software drawing, between which the page handles the
answer. In the evening a picture takes as long as by day, with 0.8 ms of our own code in both. The homework
pages are 2 KB larger.

## Rollout and rollback

- The first worksheet or parent request after the deploy applies migration 7 and sets the baseline in the same
  transaction. Until then the game answers that there is no time, and does not fail.
- Rehearse it on an export, as described in
  [architecture-improvements.md](architecture-improvements.md#5-rollout-and-rollback). The report shows the
  minutes both girls start with, and fails unless they are 0.
- An older version of the Worker beside the new one approves without `extendVisit`. Nothing is lost: the part
  waits, is counted in every reading, and is handed over at the next approval or entry.
- Going back to the old version needs no change of data; the game is then open again as it was. Series approved
  meanwhile count as earned time when the new version returns. To start again from 0 minutes instead, run
  `DELETE FROM game_time; UPDATE app_schema SET version=6 WHERE id=1;` before that deploy.

## Trying it without a server

```sh
node scripts/game/family-preview.mjs <folder>
```

builds a folder with the real homework page, the real game and the real parent page side by side. The real
Worker code answers them from an invented database in the browser (`sql.js`, a development dependency of
`scripts/game` only), and one clock for all three can run ten times faster or jump to the sunset. Serve the
folder over HTTP and open its `index.html`. Everything is forgotten when it is closed.

`scripts/game/preview.mjs` still builds the single file for looking at all stages. It is always noon there.

## Tests

| | |
| --- | --- |
| `game-time.test.mjs` | the rules through the real API: partial, full and unequal totals, three series = 15 minutes, repeated and parallel requests, bonus, corrections, access, expiry, and the clock and the colours of the page |
| `migrations.test.mjs` | baseline for every old shape of the database, a failed step, the rehearsal |
| `reconciliation.test.mjs` | going in waits for the look before it, asks once, and knows when it asked |
| `scripts/workerd/d1.mjs` | the same accounting on workerd with local D1, with parallel requests |
| `scripts/game/visits.mjs` | the real pages: asleep and awake, direct address, countdown, reload, second device, bridge, more time, sunset with a present, on the swing, on the bridge, in the air and at the telescope, a night that draws back, no connection, a page in the background, and the preview above |
| `scripts/game/parent-retry.mjs` | `+5` with a lost request, a lost answer and a second press |

In these tests a visit is moved in time in the database instead of waiting for minutes (`playtime.mjs`).
