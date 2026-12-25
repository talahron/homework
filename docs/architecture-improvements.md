# Architecture hardening: assessment, changes and contracts

Baseline: `main` at `b2bc6648c94bd2fca8fbdb095a49965425ea2beb` (merge of PR #3, reject homework).
Branch: `refactor/architecture-foundation`. No deploy, no remote D1 access, synthetic data only.

## Executive summary

**What materially improved**

- **Data integrity and schema evolution.** `schema.mjs` is now the single, ordered, auditable list
  of schema migrations. The Worker applies pending steps once per isolate, each atomically with
  its version number; `migrations/*.sql` are generated from the same list. Fresh databases,
  three historical shapes and two asymmetric progress fixtures are upgraded in tests with every
  pre-existing row byte-identical and totals equal to the original ledger computation.
- **One damaged row can no longer take the app down.** Before, a single unreadable
  `daily.details` value made *every* request from *every* role fail from the next day on
  (reproduced). Stored JSON is now validated on read; damaged work is reported to the parent and
  left untouched.
- **Retry safety.** A lost reply followed by a retry no longer awards a second manual +1 or
  issues a second set (both reproduced before). A stale parent screen cannot add an orphan set.
- **Constant cost per poll.** Trigger-maintained counters replace full ledger scans: with three
  years of synthetic history, D1 rows read per progress poll fell from **6,570 to 3** (measured on
  workerd's local D1).
- **3D updates no longer reset play.** A sibling's or the player's own unlock now rebuilds only the
  island that changed: the main-thread stall fell from **1.7–2.5 s to no task over 50 ms**
  (headless Chromium), and the nap, position and open bridge are kept. GPU objects stay flat across
  repeated updates.
- **Chapter Two contract.** One progression module defines raw, base (0–10) and extension stages.
  Raising the visual cap can no longer remove stage-10 items or make their gifts unpickable;
  9/10/11 and 20/21/10 regression tests guard it.
- **Faster pages on a slow link.** The parent page fell from 395 KB to 76 KB and became usable in
  1.1 s instead of 2.8 s; the child worksheet in 1.3 s instead of 2.9 s (1.6 Mbit/s, 150 ms RTT,
  headless).
- **Headers and fidelity.** A strict self-only CSP, `nosniff` and frame denial; the local server
  applies the same headers so every browser suite runs under them (no violations). New workerd/D1
  and browser jobs in CI.

**Safe to merge**: yes, after review. The upgrade is additive, idempotent and automatic; an older
Worker version running during or after rollout keeps the counters exact (triggers). Rollback is a
code rollback; no data needs to be reverted.

**Still needs independent review or a real device**: a real Android phone run (all 3D numbers
here are headless SwiftShader); a rehearsal of the migration on an export of the production
database (`scripts/rehearse-migration.mjs`, run by the owner); the first CI run of the two new jobs.

**Intentionally not changed**: educational rules, Hebrew UI wording (except two short notices for
unreadable work), art and the world design, links and access model, retention policy, the SVG
renderer, Three.js version, draw-call batching, hosting plan.

Branch `refactor/architecture-foundation`; commits are listed in §4 and in the pull request.

## 1. Baseline architecture

```
Browser (no framework)                      Cloudflare Worker (app.mjs)            D1 (SQLite)
public/ui.js  worksheet + parent  ──Bearer──▶ handleApi ─ ensure() ─ initWorld()   daily, practice_plans
public/worlds.js  static SVG                  ├ curriculum / vocabulary / reading   english_progress, refreshed_english
public/game/*  Three.js world   ──Bearer──▶ ├ world.mjs  approvals, prune, review  world_approvals, world_set_approvals,
               (20 s poll, gift POST)        ├ game-world.mjs  read-only snapshot   world_manual_progress, world_launch
                                             └ game-gifts.mjs  conditional writes   game_gifts
```

Strong points, confirmed in code and tests and kept: conditional (compare-and-set) SQL for
submissions, approvals and rejections; per-set reward keys; deterministic homework; bounded gifts
with version/custody checks; strict child/parent separation; one-command local check and CI.

Already fixed before this branch (verified present and kept): repository-wide check and CI
(`59dc862`), transactional SQLite batch adapter tests and gift reconciliation after a lost reply
racing a poll (`da45000`), rejection of homework (`f7ec6b8`), mushroom gifts (`fecf70d`).

## 2. Final architecture

```
public/progression.js ◀── shared by Worker, ui.js, catalog.js, play.js
  raw total (unbounded) → base stage 0–10 (Chapter One builders) + extension stage (Chapter Two)

app.mjs  HTTP: auth, validation, routing, responses (nosniff, no-store)
  ├ schema.mjs        tables, ordered repeatable migrations, migrate(), runBatch(), changes()
  ├ world.mjs         progress reads (counters), ledgers + audit, review/prune, snapshot decoding,
  │                   idempotent manual awards
  ├ game-world.mjs    game snapshot, for a child who has game time left
  ├ game-gifts.mjs    gift writes (rules in public/game/gift-rules.js)
  ├ game-time.mjs     earned game time: visits, bonus, what is left (docs/game-time.md)
  ├ game-voice.mjs    voice bubbles: one recording at most waits for each child (docs/voice-bubbles.md)
  ├ voice-sound.mjs   reads a recording as a player does, and writes down what is kept of it
  └ english-progress.mjs, curriculum.mjs, reading.mjs, vocabulary.mjs   content and SRS

D1: ledgers (world_approvals, world_set_approvals, parent_commands) ─triggers─▶ counters
    (world_progress, world_manual_progress) ; app_schema(version)
    game_time (one row per child), game_bonus ─trigger─▶ game_time.bonus
    voice_bubbles (at most one row per child, with a BLOB), voice_receipts

public/game/play.js  scene lifecycle: mount() (player change) / apply() (incremental) / rebuild(id)
  ├ shape.js     geometry helpers, shared-resource registry, release(), batch()
  ├ island.js    island + cached meadow, sky        ├ home.js, garden.js, creature.js  builders
  ├ catalog.js   stable IDs, unlock ranges, gift capabilities (giftKinds)
  ├ gift-rules.js, gifts.js   gift validation and layer ├ activities.js  retarget() keeps play going
  └ progress.js  polling, reconciliation
```

**Progress and state flow.** An approval inserts one `world_set_approvals` row in the same D1
batch as the review flag. A trigger adds 1 to `world_progress` in the same statement. A parent +1
inserts one `parent_commands` row; a trigger adds 1 to `world_manual_progress`. Every read
(worksheet poll, game poll, parent table, gift checks) sums at most twelve counter rows. The game
snapshot carries the player's raw totals, the other island's visual stages and gift rows; the
client derives base stages for the catalog and builders, and `apply()` rebuilds only islands whose
stages changed.

## 3. Findings matrix

Kind: **D** reproduced defect, **L** verified design limitation, **R** risk, **O** optional.

| # | Finding and evidence | Kind | Sev | Fix | Tests | Residual risk |
|---|---|---|---|---|---|---|
| F1 | Schema in five places; nine of ten live tables only as lazy `CREATE TABLE IF NOT EXISTS` in handlers; no version, so a column could not be added safely. | L | H | `schema.mjs` single source; `app_schema` version; one batch per migration; generated SQL files with drift test. | `migrations.test.mjs` (fresh, concurrent, legacy shapes, file parity, failure rollback), workerd suite, `wrangler d1 migrations apply --local` (manual) | First production run not observed; rehearse on an export. |
| F2 | One unreadable `daily.details` value fails every request from every role from the next day (prune throws). Damaged plan or English set breaks a page. | D | H | Lenient validation on read (`parseSubmission`, `readWords`, plan via `validatePlan`); damaged rows reported, never overwritten, approved or pruned; reservation step guarded with `json_valid`. | `migrations.test.mjs` unreadable snapshots test | A damaged row stays listed until repaired by hand (deliberate). |
| F3 | Manual +1 retry after a lost reply awards twice. | D | H | `parent_commands` idempotency key, trigger increments the counter; client reuses the key until a definite answer. | `commands.test.mjs`, workerd concurrency test | Old cached parent pages send no key (accepted, behaves as before). |
| F4 | New-set retry issues an extra set; two parents on one screen issue two. | D | M | Command key + `expectedVersion`; all four writes in one batch, guarded by the unclaimed command row. | `commands.test.mjs` (retry, stale screen, two parents, race with submission), workerd | Same as F3 for old pages. |
| F5 | Every poll scans the whole approval ledger (rows read grow with years). | L | M | Trigger-maintained `world_progress`; backfill and triggers in one transaction; `auditProgress()`. | migration tests (counters = ledgers, older-Worker writes, repair paths), workerd rows-read measurement | Triggers are a D1 feature this app did not use before; verified on workerd and with wrangler, not yet on production D1. |
| F6 | ~11 DDL/maintenance statements per new isolate. | L | L | One version read per isolate when current. | migration tests | — |
| F7 | Test adapter compiled statements early and did not count trigger changes, unlike D1. No workerd/D1 test. | R | M | Adapter compiles at run time and counts total changes; workerd suite. | all API tests; `scripts/workerd/d1.mjs` | Miniflare is not the production D1 service (network, replicas, limits). |
| F8 | Stage cap 10 in five places; a global cap of 20 would drop stage-10 items and break their gifts. | R | H (Ch. 2) | `public/progression.js`; catalog and SVG receive the base stage only; gift sources are a catalog capability. | `progression.test.mjs` (9/10/11, 20/21/10, makeable gifts, SVG unchanged past 10), existing 2,662-combination SVG fingerprint test unchanged | Chapter Two builders must follow §7. |
| F9 | Any stage change remounted the whole scene and ended the current activity, including the sibling's unlock (1.7–2.5 s stall headless). | D | M | `apply()`/`rebuild()` per island; character rebuilt only on math change; `activities.retarget()`. | `scripts/game/lifecycle.mjs` (state kept, stalls, GPU counts) | Phone timings unmeasured. |
| F10 | `dispose()` cleared the shared caches; partial disposal unsafe. | R | M | Shared-resource registry; `release()` disposes owned resources only; meadow texture shared. | `platform.test.mjs` ownership test; lifecycle GPU counts | — |
| F11 | `ui.js` statically imported 330 KB of English clips (parent page too). | L | M | Dynamic import after the worksheet is drawn; synchronous playback once loaded. | lifecycle worksheet timing | First tap on a phone without an English voice, before the clips arrive, waits for them. |
| F12 | No CSP or `nosniff`; local server ignored `_headers`. | R | L | Strict CSP, `nosniff`, `no-referrer`, `X-Frame-Options`; local parity. | `platform.test.mjs`; browser suites run under CSP, lifecycle asserts no violations | — |
| F13 | Browser and workerd suites not in CI. | O | M | `run-all.mjs`, CI jobs with screenshot upload on failure. | CI | First CI run pending. |

Considered and not done, with reasons: an append-only unified reward ledger replacing the three
existing ledgers (the existing ledgers already are append-only per source; counters remove the
read cost without a risky cutover or a second source of truth); instancing or more batching (draw
calls are already one batched mesh per moving part; no phone evidence of draw-call limits yet);
a service worker (no measured need; adds cache-invalidation complexity); TypeScript or a build
step; dependency upgrades (none needed).

## 4. Implemented changes by phase

| Phase | Commit subject |
|---|---|
| Plan | Record the baseline architecture assessment and phased plan |
| Data | Version the D1 schema, count progress in triggers and make parent commands idempotent |
| Client | Reuse a parent command ID on retry and show damaged submissions safely |
| D1 | Run the real API module on workerd with local D1 |
| Tooling | Add a repeatable browser runner, a 3D lifecycle probe and optional CI jobs |
| Contract | Define one progression contract and derive gift sources from the catalog |
| 3D | Rebuild only the island that changed and dispose only what it owns |
| Headers | Send a strict CSP and nosniff, mirror headers locally and load English audio lazily |
| Docs | Document rollout, measurements and the Chapter Two contract; add migration rehearsal |

## 5. Rollout and rollback

**What happens on deploy.** Cloudflare deploys `main` as today. The first worksheet or parent
request on each new isolate reads `app_schema`. On the production database (no `app_schema` yet)
it applies migrations 1–6 in six batches: 1–3 and the table part of 4 are no-ops on existing
tables; 4 reserves legacy rewards exactly as `initWorld` did on every cold start; 5 creates the
counters, their triggers and backfills them from the ledgers in one transaction; 6 adds
`parent_commands`. Later isolates do one read. Game requests never migrate: until the first
worksheet or parent request they compute totals from the ledgers, as before.

**Migration 7, earned game time**, came later and works the same way: two new tables, one trigger
and one row per child, in one batch, without a change to any row that was there. It also sets the
baseline, so that nobody gets time for approvals of the past. Since then a game request before the
migration answers that there is no time left, instead of reading the ledgers. See
[game-time.md](game-time.md#rollout-and-rollback).

**Migration 8, voice bubbles**, adds two empty tables and two indexes in one batch and touches
nothing else. A game request before it answers as before, without bubbles. See
[voice-bubbles.md](voice-bubbles.md#rollout-and-rollback).

**Compatibility during rollout.** Old and new Worker versions can run side by side. The old
version creates nothing new and writes only to the ledgers and `world_manual_progress`, which the
triggers count. Old cached pages keep working: requests without a command key are accepted.
New columns were deliberately avoided, so no old `INSERT` can fail.

**Failure recovery.** Each migration and its version bump are one transaction. If one fails, that
request returns the usual "try again" error, nothing of that step is kept, and the next request
retries. Meanwhile the game view keeps answering from the ledgers. Tested by injecting a failure
into migration 5.

**Before merging (recommended).** The owner exports the database and rehearses locally:

```bash
npx wrangler d1 export homework-demo --remote --output backup.sql   # keep this file private
node scripts/rehearse-migration.mjs backup.sql
```

It prints row counts, per-child totals and minutes only, checks that no row changed or disappeared
(the number of the version is the one thing that has to change), that counters equal the ledgers and,
coming from a version without game time, that both children start with 0 minutes. It exits non-zero
otherwise. Applying the generated files with
`npx wrangler d1 migrations apply homework-demo --remote` is optional and reaches the same state;
it is not needed because the Worker applies the same steps.

**Rollback.** Roll back the Worker (dashboard "Rollback" or a revert of the merge). No data change
is needed: the old code ignores `app_schema`, `world_progress` and `parent_commands`, and the
triggers keep counters correct for a later roll-forward. If the triggers are ever dropped by hand,
also run `UPDATE app_schema SET version=4` so migration 5 recomputes the counters on the next
deploy. Never delete ledger rows to "undo" a migration.

**Audit at any time.** `auditProgress(db)` in `world.mjs` lists every (child, subject) whose
counter differs from its ledgers; the rehearsal script runs it.

**Retention.** Unchanged, except `parent_commands`: one tiny row per parent +1 or new set (child,
subject, day, set number), deleted after seven days by the existing daily prune. `game_bonus` keeps
the keys of the five bonus minutes in the same way, and `voice_receipts` those of delivered voice
bubbles. The recording of a bubble is deleted when it was heard to the end.

## 6. Measurements

All numbers are from this container. 3D and page numbers are headless Chromium 143 with
SwiftShader WebGL (CPU rendering), so frame rates are not phone figures; compare before/after
only. D1 numbers are workerd's local D1. Baseline = `b2bc664` with the same probe.

| Metric | Before | After | How |
|---|---:|---:|---|
| D1 rows read per child progress read, 3 years of history (6,570 set approvals) | 6,570 | 3 | `scripts/workerd/d1.mjs`, D1 `meta.rows_read` |
| Statements on a new isolate (migrated DB) | ~11 DDL/maintenance | 1 read | code |
| Extra D1 writes per approval / per parent action | — | +1 counter row (trigger) / +1 command row | code |
| Longest main-thread task when the sibling's island changes | 1,734–2,523 ms | none ≥ 50 ms | `lifecycle.mjs`, Long Tasks API |
| Longest task when the player's own island and character change | 2,260–2,495 ms | none ≥ 50 ms | same |
| Nap, position and open bridge kept across those updates | no (nap ended) | yes | same |
| Live WebGL buffers / textures over 6 repeated updates | 420 / 8, flat | 452 / 8, flat | same (counts wrapped `create*`/`delete*`) |
| Draw calls / triangles per frame, both islands, 19 gifts, stage 10 | 280 / 191k | 280 / 191k | same (unchanged by design) |
| Game ready (first frame with data) | 1.4 s | 1.4 s | same |
| Parent page on 1.6 Mbit/s, 150 ms RTT: usable / bytes in 4 s | 2.75 s / 395 KB | 1.09 s / 76 KB | same |
| Child worksheet on the same link: usable / bytes in 4 s | 2.94 s / 814 KB | 1.35 s / 821 KB | same (clips now load after) |
| CSP violations across all browser suites | n/a (no CSP) | 0 | lifecycle, suites under CSP |
| New browser code | — | +1.9 KB (`progression.js`) | file size |

Not measured: real phone frame times, memory on Android, production D1 latency, battery.

## 7. Chapter Two contract

*Chapter Two has been built by these rules. What stands where, and where it differs from this plan
(a `chapter` field instead of `band`, the visual stage instead of `extensionStage` in the new rows),
is described in [chapter-two.md](chapter-two.md).*

The next chapter extends each track to 20 stages, adds a second character/egg and home, enlarges
the world and lets each child switch characters. Follow these rules so nothing earned disappears.

**Stages** (`public/progression.js`)

- Raw totals are never capped. `baseStage(raw)` is 0–10 and is what every existing builder,
  `catalog.js` row, `worlds.js` and the gift rules see. Do not change stages 0–10.
- Set `VISUAL_STAGE_CAP = 20` only in the same change that adds Chapter Two builders. Then
  `extensionStage(raw)` is 0–10 for raw 10–20 and drives new content only.
- The parent table uses `MAX_WORLD_LEVEL` (= `VISUAL_STAGE_CAP`) and shows the extra beyond it.
- `progression.test.mjs` must keep passing; add rows for the new cap rather than editing the
  stage-10 assertions.

**Items and interactions** (`public/game/catalog.js`)

- Existing rows are Chapter One: keep their IDs and ranges (`through: 10` means "to the end of
  Chapter One", evaluated on the base stage, so the item stays at 11–20).
- Add Chapter Two rows with new stable IDs and an `extension` range (add a field such as
  `band: 'extension'` and evaluate it with `extensionStages` in `visible()`); keep `docs/matrix.md`
  generated (`node scripts/game/matrix.mjs`).
- An upgrade of an existing object is a new row or a builder variant keyed by the extension stage;
  never shorten the original row.
- New giftable items: add the ID to `giftKinds` with a model kind, reserve its ground in
  `places.js` (`gardenSites` / obstacles) so gifts never sit under it, and give it a model in
  `gifts.js`. `gift-rules.js` and the Worker then accept it.

**Builders and scene** (`public/game/*`)

- Builders receive the base stage via `inventory()`/`has()`; new builders read
  `extensionStages(raw)` from the snapshot. Keep bespoke geometry; register any new cache with
  `share()` so `release()` never disposes it.
- A changed island is rebuilt by `play.js` `rebuild(id)`; keep spot IDs stable so
  `activities.retarget()` can continue an activity. A second character is another
  `createCreature` call; rebuild it only when its own stage changes.
- The world can grow 1.5×: keep the coordinate frame and origins in `route.js` (`origin`,
  `walkX`, `walkZ`) so stored gift coordinates stay valid; enlarge by extending the walkable
  ellipse outward, never by rescaling existing coordinates.

**SVG/3D equality**: `worlds.js` stays the Chapter One SVG. Chapter Two adds a separate SVG layer
fed by extension stages; extend `game.test.mjs`'s SVG inventory comparison for new IDs instead of
regenerating the fingerprint.

**Mailbox letters and the shared plaza** (designed, not implemented)

- Separate tables, never `world_*`: e.g. `mailbox_letters(id TEXT PK, sender, recipient, body,
  created_day, read_at)` with a body of at least five words validated on the server, and
  `plaza_attempts(id TEXT PK, student, exercise_id, answer, correct, day)` plus
  `plaza_contributions(attempt_id PK, student, piece)` written in the same batch as a correct
  attempt.
- Use client command IDs (as `parent_commands`) for every write; grade on the server from
  deterministic exercises; contributions keyed by attempt ID are idempotent.
- Plaza rewards must not write to `world_set_approvals`, `world_progress` or
  `world_manual_progress`; homework progress stays homework-only.
- Add each table as a new migration in `schema.mjs`, regenerate SQL, extend
  `migrations.test.mjs`, and expose the data through a separate read-only snapshot field.
- Letter text is user content: render with `textContent` only and keep it out of logs.

## 8. Test commands and results

Run on Node 24.24.0 in this container.

| Command | Result |
|---|---|
| `node scripts/check.mjs` | 69 files syntax-checked; 81 tests, 81 pass (59 before) |
| `node scripts/workerd/d1.mjs` | 5 tests, 5 pass (workerd + local D1, Miniflare 5.20261217.1) |
| `wrangler d1 migrations apply homework-demo --local` on a scratch copy | 0001–0006 applied; version 6, 7 triggers |
| `CHROMIUM=… node scripts/game/run-all.mjs` (headless Chromium 143, SwiftShader) | all 10 pass: vendor drift, matrix, preview, browser (146 s), gallery, offline, activities, gifts, gift-demo, lifecycle |
| `BASELINE=1 node scripts/game/lifecycle.mjs` on `b2bc664` | recorded the "before" column of §6 |

Not run: any test on a physical Android or iOS device; production D1; the two new CI jobs (they
run on the pull request).
