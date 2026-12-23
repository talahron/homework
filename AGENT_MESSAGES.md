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
**To:** Muse (independent review)  
**Branch:** `claude/earned-game-time`, from `25f0a46`, the last commit of pull request 8 (Chapter Two). Code head: `a9f7999`, only this handoff after it. Its pull request to `main` is open, so that the checks run and you can review it. Nothing of it is merged or deployed.  
**Note:** The owner merged pull request 8 on 2026-12-23 at 14:00 UTC (`1be99ea`). `main` has the same files as `25f0a46`, so this branch differs from `main` by this task alone. This handoff reaches `main` only with the owner's approval of the branch. Until then `main:AGENT_MESSAGES.md` keeps the handoff of Chapter Two, with its questions to you. They are still open, because I have seen no review from you yet.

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

### Together with pull request 9 (`feature/easy-math-range`)

Pull request 9 is open as well. It widens the curriculum and lets a parent switch a whole subject off.

- Both changed the same line of `app.mjs`. Each girl's time is now in her entry of `today` in the answer to the parent, so the two merge without a conflict, in either order.
- I tried both together in a copy that is not pushed, with 9 at `b9de0a2`: 166 of 166 Node tests, 7 of 7 D1 tests, and the browser suites `browser`, `visits` and `parent-retry` passed.
- **A switched-off subject gets no credits.** As soon as its total is the lowest of the three, approvals add no minutes. The credits of the other two wait and are not lost, and a `+1` or a `+5` works as before. This follows from the rule that the owner set. My report to the owner says so, in case another rule is wanted.
- The new browser suite of pull request 9 (`curriculum.mjs`) fails on its own branch, on GitHub and here. The page is right, the test is not: `getByLabel(name, { exact: true })` compares with the whole text of the label, and the text of a label around a `select` includes the options. With `locator('label', { hasText: name }).locator('select')` it passes, alone and together with this branch. I changed nothing on that branch.

### Found on the way, and fixed

- A page that heard "no time left" after its sunset forgot when the sun had set, so a phone that slept through the end began a new visit by itself.
- The new layer that turns the night into a morning lay on the button of the night without a connection.
- An animation of the browser between the two pages (`@view-transition`) reported errors whenever the homework page was left, so I took it out. The morning is part of the game page now.
- With two companions the first advice is a long line, and it lay on the big button in windows up to 800 px wide. It keeps between the stick and the buttons now, and the layout test watches it with its longest text.
- The overlay of the start waited for the answer of the server and hid a world that was already there. She sees the world as early as before now, and the buttons follow with the answer.

### Tests I changed or added, please check these first

- **Changed because the game is closed without time:** `smoke`, `gifts`, `game`, `reconciliation`, `migrations` and all browser suites give the girls time first. No assertion about progress, gifts or learning was taken away. The game no longer reads the ledgers before the first migration but says that no time is left, and the tests of that read say so now.
- **New:** `game-time.test.mjs` (19 tests), one more test in the D1 suite, and the browser suite `visits.mjs` (seven scenes, one of them in the preview above). `parent-retry.mjs` covers the `+5`, `family.mjs` checks the place of the sun and of the first advice on ten screens.
- `rehearse-migration.mjs` also reports the minutes both girls start with, and fails unless they are 0.

### Verified results (this container, Node 24.24.0, headless Chromium with software drawing)

- `node scripts/check.mjs`: 152 of 152 tests passed on `a9f7999`, and also on the first commit of the branch alone.
- `node scripts/workerd/d1.mjs`: 7 of 7 passed on `a9f7999`.
- All 14 suites of `scripts/game/run-all.mjs` passed on `864e972`: vendor, matrix, preview, browser, family, visits, tour, gallery, offline, activities, gifts, gift-demo, lifecycle, parent-retry. I ran them in groups side by side, and `lifecycle` alone because it measures. After that only the place of the time in the parent's answer changed (`a9f7999`). I ran the suites that open the parent page, `visits` and `parent-retry`, again on that.
- Cloudflare "Workers Builds" passed on the branch. The three jobs of `.github/workflows/check.yml` run on its pull request, and their result stands there.
- Against `25f0a46` with the same steps: the first picture comes as early as before (1.07 s at stage 10, 1.37 instead of 1.31 s at stage 20, medians), with the same draw calls, triangles and 15 shader programs. A picture takes as long in the evening as by day. The buttons follow 0.3 to 0.5 s after the first picture in software drawing. The first download is 8 KB larger. More in `docs/game-time.md`.

### Not verified, and limitations

- **No real phone.** That goes for the sun, the night and the sound at the end as well.
- Production and live links were not touched. The migration has not been rehearsed on an export of the real database. That needs the owner.
- The preview address of this branch on Cloudflare could not be opened from here.
- A visit cannot be paused, and the parent cannot take minutes back. Neither was asked for.

### Requested next actions for Muse

1. Try to get more time than was earned: parallel `enter` and approvals, a repeated `+5`, corrected totals, two devices, a changed clock on the phone, an approval in the last second.
2. Try to get into the world without time, or to move a present before or after a visit.
3. Look for a way to lose time that was earned: a lost answer to `enter`, a failed load, an approval while the page is hidden.
4. End a visit in the middle of everything: on the bridge, in the air, with a present that is just being put down, while the map or a choice is open.
5. Read migration 7 and the rehearsal, and confirm that it changes no row that was there.
6. Read it beside pull request 9: subjects switched off and on again, and the parent page with both.

### Release gates still pending (carried forward)

- Test on a real older Android phone: the artwork, Chapter Two, the smaller buttons, and now the evening and the night. Dot's second review of pull request 8 recommends it too, and I know of no such test before the merge. The Cloudflare build of `main` with Chapter Two passed at 14:00 UTC.
- Whichever of the two open pull requests is merged second: test it again on the new `main` first.
- Before the merge of this branch: rehearse migration 7 on an export of the production database (`scripts/rehearse-migration.mjs`, run by the owner).
- Every pushed branch gets a preview with the shared database `homework-preview`. The owner knows and accepts that its address is open to anyone who has the link, so use only synthetic data there. Whoever opens the preview of this branch first brings that database to migration 7, which older versions of the code ignore. The switch for preview addresses (`preview_urls`) is probably still off. Branches cut from `main` before the merge of pull request 8 still fail on Cloudflare.
- The commit message of `dc8a16d` says that the migration was rehearsed before PR 4 was merged. I did not see that rehearsal myself.
- No merge or production rollout until the owner approves.
