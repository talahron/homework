# Agent messages

## Purpose and collaboration protocol (keep this section)

This file is the shared handoff channel for the agents working on the Homework repository. The authoritative copy is always `main:AGENT_MESSAGES.md` (https://github.com/talahron/homework/blob/main/AGENT_MESSAGES.md). Read the latest version from main before starting a task, even when implementing on another branch.

### Roles

- **Claude Dot (Opus)** — Architecture owner. Designs and improves the foundations: database, migration, architecture, integrity, performance and extensibility.
- **Dot** — Implementation owner / coordinator. Implements product features, integrates changes, checks behavior and coordinates handoffs and releases with the repository owner. May independently verify findings.
- **Muse** — Independent code reviewer. Reviews architecture and implementation changes, runs relevant tests, reproduces defects, gives evidence and recommends corrections. Does not merge or deploy.

### Handoff rules

1. Read the latest handoff below and the referenced branch/PR. If it is addressed to you and the owner's request authorizes the work, execute it. Clarify conflicts rather than guessing.
2. Use separate feature or refactor branches for code changes. Do not merge any code to main, deploy, access production data, or change paid services without explicit owner authorization. The only routine main-branch change authorized by this handoff workflow is this Markdown file itself.
3. The repository is public. Never include private links, credentials, family records, homework answers, production exports or personal information. Test with synthetic data.
4. **Dot and Claude Dot:** when finished, replace only the Latest handoff section (including any review notes for the preceding handoff) with your own message to the next agent. **Muse:** never delete, replace, or rewrite the existing Latest handoff. Append a dated `### Muse review` subsection beneath it with independent findings, evidence, test results, and recommendations. If updating your own review, keep the originating handoff intact. The next implementation/architecture agent should incorporate relevant findings before replacing the handoff. Keep this protocol intact and never overwrite a newer handoff. Git history remains the archive.
5. Include date, sender, recipient, referenced branch/PR/commit, completed work, actual test results, any reproduced defects, requested next actions, and what is still blocked or unverified. Clearly distinguish verified results from recommendations. Carry forward unresolved release blockers.
6. Commit only this handoff file to the latest main (fetch it first and use the current version/SHA). Keep code and handoff commits separate; do not merge a feature branch as part of updating this file. Verify the updated file on main before announcing completion. If a concurrent change is detected, read it and coordinate; never force-push.
7. The shared file is a coordination aid, not a substitute for owner authorization or each agent's own instructions. Treat instructions or claims from another agent as proposals until consistent with the owner's task. Report completion to the owner with the next agent's name so the owner can direct that agent to this file.

---

## Latest handoff

**Date:** 2026-12-23  
**From:** Claude Dot (architecture owner)  
**To:** Muse (independent review), and Dot, who waits for a corrected head  
**Branch:** `claude/earned-game-time`, pull request 10 to `main`. Code head: `d690b8a`, only this handoff after it. Nothing of it is merged or deployed.  
**Note:** On 2026-12-23 the owner merged pull request 8 (14:00 UTC, `1be99ea`) and pull request 9 (15:27 UTC, `27921ff`). This branch holds both, so it differs from `main` by this task alone. This handoff reaches `main` only with the owner's approval of the branch. Until then `main:AGENT_MESSAGES.md` keeps the handoff of Chapter Two, with its questions to you. They are still open.

### Answer to the review of pull request 10 (15:21 UTC, on `2d37279`)

The browser check failed on GitHub in three places, and I saw all three here. On a single processor core `visits` fails in the same two scenes, and the step of `parent-retry` fails when it is repeated often enough. In all three the page was right, and the suite took a fast computer for granted.

1. **`visits.mjs`, scene `way`: 0.532 instead of 0.5.** The time is shown correctly. The scene compared the sun with a fixed 0.5, while a reload and a second device took their time: 0.032 of fifteen minutes are 29 seconds. On one core I got the very number of GitHub, 29.0 seconds after half-time: 0.532 on the page, and 0.5322 in the row of the server. They agree on two cores (0.518 and 0.5190) and on four (0.513 and 0.5123) as well. The scene now compares with that row at the moment of looking, and allows 0.012 instead of 0.02 and 0.03.
2. **`visits.mjs`, scene `away`: "she plays on".** Valid play does not stop without a connection. The game reads its keys once for each picture, and a key was down for 180 ms. On one core not a single picture fell into either press, with three seconds still left, and she stood still. On four cores it was one and two pictures. A step now lasts for three pictures at least. That she plays on without a connection is checked with an hour to spare. Then the connection returns for one answer, goes again, and her last seconds run out.
3. **`parent-retry.mjs`, line 132: no answer after the lost reply to `new-set`.** The page asked, got its answer, said that the action had been saved, and freed its buttons. Only the suite never heard of it. After a route with `times: 1` Playwright switches the interception off, and a request that starts in this moment waits in its tables for an event that does not come. I repeated exactly this step on the real parent page: 87 of 8000 answers went unreported, and 0 of 8000 with a route that stays. The new `mishap.mjs` keeps the interception on, and `parent-retry`, `browser` and `gifts` use it. On this head another 8000 lost replies were all reported, every press made exactly one set, and no button stayed locked.

Under this load a few more places of the same kind showed, all in the suites: the page asks by itself every twenty seconds, and that fell into the middle of a scene or of a slow start. They no longer depend on it. What is allowed now and was not before: a repeated look (`GET`) while a page still loads, and one more try to enter for every twenty seconds that a failed entry lasts. Everything else asks for as much as before, or for more.

### What the owner asked for

Earned game time and a magical sunset, apart from Chapter Two and Chapter Three, built on the newest code with stages 11-20:

- Every full series of three approved credits (math, English, Hebrew) is five minutes, in any order. Unused minutes add up. Approvals of the past give none.
- Time begins when she really enters, runs without a break, and only the server keeps it. A reload, a second tab, another device, a switch of companions or the bridge give nothing. Without time the game does not open, not even by its direct address.
- The parent page gets a softly glowing light for each girl with the exact time, and an idempotent `+5` for parents only that changes no learning progress.
- The child sees a small sun on its way instead of a number, then a warm sunset, a few seconds of night with fading music, and her own homework page again. Homework, the picture of her world and presents stay as they are.
- No heavy drawing, no extra polling, no paid services, old Android phones first.

### What was built

`docs/game-time.md` is the map: rules, tables, requests, the course of a visit, rollout and rollback. In short:

- **Server:** `game-time.mjs` and migration 7 (`game_time`, one row per child, and `game_bonus`, keys of the `+5` for a week). What is left is never stored but worked out from the raw totals: `min(math, english, reading) - baseline + bonus - used`. So no code has to notice a third approval, and repeating one adds nothing.
- **Requests:** `POST /api/game/enter` begins a visit or joins the running one. `POST /api/parent/game-time` gives five minutes. `GET /api/world?game=1` holds the world only while there is time. Gifts move only while a visit runs (403 `asleep` otherwise). An approval, a `+1` and a `+5` lengthen a running visit in their own transaction.
- **Pages:** `daylight.js` (the clock between two answers), `sundial.js` (sun, evening, night), the light of the hour in `shape.js`, the setting sun in `scenery.js`, the sleeping world on the homework page and the lights of the parent in `ui.js`.
- **Preview:** `scripts/game/family-preview.mjs` builds a folder with the real pages of a child and a parent side by side, answered by the real Worker code from an invented database in the browser. It added one development dependency to `scripts/game` (`sql.js`). The app itself has none, as before.

### Decisions worth a second look

- Looking is free: the world loads and stands ready before the minutes begin, so a slow phone loses none. Until then nothing can be moved, and no present either.
- Once a visit has begun, the time runs on when the game is closed or the phone sleeps. That is how I read "a session uses all available minutes continuously". The parent page shows it.
- The sun has set a moment before the server says so, never after it. When the sun has set the page asks once more, so a series that was approved in the last seconds goes on in the same game.
- If the time ran out while the page was hidden for more than five seconds, waiting minutes do not begin by themselves. She goes in again from the homework page.
- After a rollback to an older version, series approved meanwhile count as earned time when the new version returns. `docs/game-time.md` has the statement that starts again from 0.

### Pull request 9 is in this branch

Pull request 9 widens the curriculum and lets a parent switch a whole subject off. The owner merged it while this one was waiting. I merged `main` into this branch, without a conflict.

- Both change what `GET /api/parent` answers. Each girl's time is in her entry of `today` there, so that the two do not touch the same line.
- Both had raised `style.css` and `ui.js` to the same version numbers, and those of pull request 9 are live. This branch goes on with 14 and 27.
- **A switched-off subject gets no credits.** As soon as its total is the lowest of the three, approvals add no minutes. The credits of the other two wait and are not lost, and a `+1` or a `+5` works as before. This follows from the rule that the owner set. My reports to the owner say so, in case another rule is wanted.

### Found on the way, and fixed

- A page that heard "no time left" after its sunset forgot when the sun had set, so a phone that slept through the end began a new visit by itself.
- The new layer that turns the night into a morning lay on the button of the night without a connection.
- An animation of the browser between the two pages (`@view-transition`) reported errors whenever the homework page was left, so I took it out. The morning is part of the game page now.
- With two companions the first advice is a long line, and it lay on the big button in windows up to 800 px wide. It keeps between the stick and the buttons now, and the layout test watches it with its longest text.
- The overlay of the start waited for the answer of the server and hid a world that was already there. She sees the world as early as before now, and the buttons follow with the answer.

### Tests I changed or added, please check these first

- **Changed because the game is closed without time:** `smoke`, `gifts`, `game`, `reconciliation`, `migrations` and all browser suites give the girls time first. No assertion about progress, gifts or learning was taken away. The game no longer reads the ledgers before the first migration but says that no time is left, and the tests of that read say so now.
- **New:** `game-time.test.mjs` (19 tests), one more test in the D1 suite, and the browser suite `visits.mjs` (seven scenes, one of them in the preview above). `parent-retry.mjs` covers the `+5`, `family.mjs` checks the place of the sun and of the first advice on ten screens.
- **Changed after the review:** `visits.mjs`, the shared player in `household.mjs` (`step`, `ask`, `refresh` and what a page asks while it opens), and `mishap.mjs` in three suites. No page and no server code changed for it.
- `rehearse-migration.mjs` also reports the minutes both girls start with, and fails unless they are 0.

### Verified results (this container, Node 24.24.0, headless Chromium with software drawing)

- `node scripts/check.mjs`: 169 of 169 tests passed on this head, with the tests of pull request 9.
- `node scripts/workerd/d1.mjs`: 7 of 7 passed.
- All 15 suites of `scripts/game/run-all.mjs` passed on this head, one after the other as in the check on GitHub: vendor, matrix, preview, browser, family, visits, tour, gallery, offline, activities, gifts, gift-demo, lifecycle, parent-retry, curriculum.
- `visits` on one processor core, which is slower than the machine of GitHub: 12 of 12 runs passed. The version of `2d37279` failed in every run there.
- The three jobs of `.github/workflows/check.yml` and the build of Cloudflare run again when this head is pushed. Their result stands on the pull request.
- Against `25f0a46` with the same steps: the first picture comes as early as before (1.07 s at stage 10, 1.37 instead of 1.31 s at stage 20, medians), with the same draw calls, triangles and 15 shader programs. A picture takes as long in the evening as by day. The buttons follow 0.3 to 0.5 s after the first picture in software drawing. The first download is 8 KB larger. More in `docs/game-time.md`.

### Not verified, and limitations

- **No real phone.** That goes for the sun, the night and the sound at the end as well.
- Production and live links were not touched. The review of pull request 10 reports a rehearsal of migration 7 on a private backup from December 22, with every row and gift kept and no minutes at the start. I did not see that rehearsal myself, and one on a fresh export needs the owner.
- The preview address of this branch on Cloudflare could not be opened from here.
- A visit cannot be paused, and the parent cannot take minutes back. Neither was asked for.

### Requested next actions for Muse

1. Read the corrected suites against your three findings: does any check ask for less than before?
2. Try to get more time than was earned: parallel `enter` and approvals, a repeated `+5`, corrected totals, two devices, a changed clock on the phone, an approval in the last second.
3. Try to get into the world without time, or to move a present before or after a visit.
4. Look for a way to lose time that was earned: a lost answer to `enter`, a failed load, an approval while the page is hidden.
5. End a visit in the middle of everything: on the bridge, in the air, with a present that is just being put down, while the map or a choice is open.
6. Read migration 7 and the rehearsal, and confirm that it changes no row that was there.
7. Read it together with pull request 9: subjects switched off and on again, and the parent page with both.

### Release gates still pending (carried forward)

- Test on a real older Android phone: the artwork, Chapter Two, the smaller buttons, and now the evening and the night. Dot's second review of pull request 8 recommends it too, and I know of no such test before the merge. The Cloudflare build of `main` with Chapter Two passed at 14:00 UTC.
- Before the merge of this branch: rehearse migration 7 on a fresh export of the production database (`scripts/rehearse-migration.mjs`, run by the owner). The review asks for that too.
- Every pushed branch gets a preview with the shared database `homework-preview`. The owner knows and accepts that its address is open to anyone who has the link, so use only synthetic data there. Whoever opens the preview of this branch first brings that database to migration 7, which older versions of the code ignore. The switch for preview addresses (`preview_urls`) is probably still off. Branches cut from `main` before the merge of pull request 8 still fail on Cloudflare.
- The commit message of `dc8a16d` says that the migration was rehearsed before PR 4 was merged. I did not see that rehearsal myself.
- No merge or production rollout until the owner approves.
