# Architecture hardening: assessment and plan

Baseline: `main` at `b2bc6648c94bd2fca8fbdb095a49965425ea2beb` (merge of PR #3, reject homework).
Branch: `refactor/architecture-foundation`. No deploy, no remote D1 access, synthetic data only.

Baseline checks: `node scripts/check.mjs` on Node 24.24.0 → 59 tests, 59 pass.
`CHROMIUM=… node scripts/game/browser.mjs` → all nine scenarios pass in headless Chromium 143
(SwiftShader WebGL). This is a desktop container, not a phone.

## 1. Baseline architecture

```
Browser (no framework)                      Cloudflare Worker (app.mjs)            D1 (SQLite)
public/ui.js  worksheet + parent  ──Bearer──▶ handleApi ─ ensure() ─ initWorld()   daily, practice_plans
public/worlds.js  static SVG                  ├ curriculum / vocabulary / reading   english_progress, refreshed_english
public/game/*  Three.js world   ──Bearer──▶ ├ world.mjs  approvals, prune, review  world_approvals, world_set_approvals,
               (20 s poll, gift POST)        ├ game-world.mjs  read-only snapshot   world_manual_progress, world_launch
                                             └ game-gifts.mjs  conditional writes   game_gifts
```

Strong points, confirmed in code and tests: conditional (compare-and-set) SQL for submissions,
approvals and rejections; per-set reward keys; deterministic homework; bounded gifts with
version/custody checks; strict child/parent separation; one-command local check and CI.

Already fixed before this branch (verified present and kept): repository-wide check and CI
(`59dc862`), transactional SQLite batch adapter tests and gift reconciliation after a lost reply
racing a poll (`da45000`), rejection of homework (`f7ec6b8`), mushroom gifts (`fecf70d`).

## 2. Findings

Severity: H high, M medium, L low. Kind: **D** reproduced defect, **L** verified design limitation,
**R** risk, **O** optional improvement.

| # | Finding and evidence | Kind | Sev |
|---|---|---|---|
| F1 | Schema defined in five places (`migrations/0001–0003`, `app.mjs`, `world.mjs`, `english-progress.mjs`, `game-gifts.mjs`). Nine of ten live tables exist only as lazy `CREATE TABLE IF NOT EXISTS` in request handlers; no version, so a future column cannot be added safely. | L | H |
| F2 | One unreadable JSON value in `daily.details` throws in `prunePast` on the next day, so **every** request from every role returns 500 until a developer repairs D1. A damaged plan or English set breaks that child's page. Reproduced. | D | H |
| F3 | Manual +1 is not idempotent: a lost reply followed by a retry awards twice. Reproduced (intended 1, got 2). | D | H |
| F4 | New set is not idempotent: a retry issues an extra set; two parents on the same screen issue two. Reproduced. | D | M |
| F5 | Every progress read (worksheet poll every 10 s, game poll every 20 s, parent page) scans the whole approval ledger. Rows read grow linearly with years of use. | L | M |
| F6 | Each new isolate runs ~13 DDL/maintenance statements (`ensure` + `initWorld`). | L | L |
| F7 | Test adapter differs from D1: it compiles statements before a batch runs (D1 compiles when executed) and reports `changes` without trigger effects (D1 includes them). No test runs on workerd/D1. | R | M |
| F8 | Stage cap 10 is repeated in five places (`world.mjs`, `catalog.js`, `worlds.js`, `ui.js`, `game-world.mjs`). Raising one global cap to 20 would drop every catalog item whose range ends at 10 and make those gifts unpickable (the trap described in the brief). | R | H for Chapter Two |
| F9 | Any visual change (including the sibling's unlock) remounts the whole 3D scene: both islands, sky canvases, meadow canvas, creature; the player's activity, flight and path are reset. Reproduced in Chromium. | D | M |
| F10 | `dispose()` disposes and clears the global geometry/material caches, so disposing one island would invalidate resources still used by the other. Only safe for a full remount today. | R | M |
| F11 | `ui.js` statically imports the 330 KB `english-audio.js`, so the parent page and the first render of the child page wait for it. | L | M |
| F12 | Static assets have no CSP or `nosniff`; API JSON lacks `nosniff`. The local server does not apply `public/_headers`, so tests never see production headers. | R | L |
| F13 | Browser suites and a workerd suite are not runnable in CI. | O | M |

## 3. Plan (phases, each kept green and committed separately)

1. **Data integrity and schema evolution (F1, F2, F5, F6, F7).** `schema.mjs` becomes the single
   ordered list of repeatable migrations, applied atomically per step at runtime and exported to
   `migrations/*.sql`. Trigger-maintained progress counters replace ledger scans while the ledgers
   stay authoritative and auditable. Stored JSON is validated on read; damaged rows are reported and
   never overwritten or pruned. The SQLite adapter matches D1 semantics.
2. **Retry safety (F3, F4).** Parent commands carry a client idempotency key and the new set an
   expected version. Concurrency tests check the durable state.
3. **Real Worker/D1 semantics (F7, F13).** A workerd + local D1 suite (Miniflare) runs the real
   Worker module, migrations, triggers, batches and concurrent requests; optional CI jobs.
4. **Progression and item contract (F8).** One shared module defines raw, base (Chapter One) and
   extension stages; catalog and gift rules derive from it; regression tests at 9/10/11, 20/21/10.
5. **3D lifecycle and performance (F9, F10, F11).** Ownership-aware disposal, per-island
   incremental updates that keep the player's state, cached static textures, lazy audio data,
   measured before and after.
6. **Headers and developer experience (F12).** CSP and `nosniff` tested in the browser suites.

Results, measurements, rollout instructions and the Chapter Two contract are added below as each
phase lands.
