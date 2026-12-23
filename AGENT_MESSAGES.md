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
**Branch:** `claude/jolly-mendel-wxrl7g`, from `main` at `e1a28c4` (PR 7 is merged and contained). Code head: `6c88bf3`, only documents after it. Pull request 8 is open against `main` so that the checks run and Muse can review. The first independent review is in, its one correction is `6c88bf3`. Nothing is merged or deployed.  
**Note:** The owner approves every merge, so this handoff is committed on the feature branch and reaches main only with that approval. It replaces the handoff for the world artwork (PR 7), which is merged.

### What the owner asked for

Chapter Two, "A growing family": stages 11-20 of all three subjects. A second companion for each girl, the shared home grows and gets a private bedroom at English 16, the garden becomes an adventure. Stages 0-10, raw totals, presents, curriculum, approvals, schema and links stay as they are, no new server writes, and old Android phones stay a priority. Added later:

- If the game becomes twice as heavy to open, the chapter is not worth it.
- The two companion buttons show the simple drawing of the homework page at the current stage, instead of a new picture of the 3D model each time.
- All buttons on the screen get smaller, in proportion and not too small. The zoom button stays, and no button is removed.
- The phoenix was not pretty enough: she gets a prettier, more elegant face, prettier wings and a more impressive flight.

### What was built

`docs/chapter-two.md` is the map: modules, decisions, what was adapted from the brief, measurements. In short:

- **Contract:** `VISUAL_STAGE_CAP` is 20, the base stage stays capped at 10, and catalog rows carry `chapter` 1 or 2. No server module, migration, route or write changed. The only server-side effect is the cap that `world.mjs` and `game-world.mjs` read from `public/progression.js`, for the snapshot and the parent table. `local.mjs` (local test server) serves the new picture modules and the small pictures.
- **Companions:** `phoenix.js`, `rabbit.js` (ten stages each), `gestures.js`, `companions.js`. Two buttons or X switch between them. The choice is in memory only.
- **The new phoenix (`0948de6`, `fc90cb7`, `5485c29`):** a round chick, and from 15 on a slender face with almond eyes, the neck of a swan and a crest like a flame. Each wing is one `fan` in `anatomy.js`, five rows of broad feathers that fold into a smooth drop. She hovers upright, stretches out on her way, glides between the beats and leaves ribbons of light (`wake` in `effects.js`). Catalog ids, stages, actions and her egg are the same. The other three companions are the same as before, point by point.
- **Pictures on the two buttons:** twenty small SVG files in `public/game/faces/`, cut out of the drawings of the homework page by `scripts/game/faces.mjs`, without the shapes that the circle cannot show. The game names a file when a stage changes and draws nothing.
- **Button sizes:** every control is a multiple of `--b` in `game.css`, 34 px on phones and 40 px on larger screens. Each takes a touch slightly beside its rim.
- **Island:** the walkable ellipse grows in depth at math 12, exactly 1.5 times the area. Old coordinates, bridge landings and present rules are unchanged.
- **Home and garden:** `rooms.js`, `props.js`, `routines.js`, `grove.js`, `trees.js`, `vistas.js`, `effects.js`, and a bridge with two independent halves.
- **Previews of branches (`a3408cc`):** `wrangler.jsonc` gives them a database of their own, `homework-preview`. The site stays on `homework-demo`. A test in `platform.test.mjs` keeps the two apart.
- **Worksheet pictures:** `worlds-two*.js` around the unchanged first-chapter picture. The fingerprint of stages 0-10 in `game.test.mjs` is untouched and passes.

### Loading

Medians, the same steps on the same machine, software drawing, Shaked's world. The old stage 10 is `bada7d3`. Opening (seven runs, and five on the slower processor), triangles and download were measured on `fc90cb7`, the other rows on `2a5104b`. After `fc90cb7` only one line of the game changed, how the phoenix's train hangs. The version just before the new phoenix (`87e0865`) opened as fast as the one with her.

| | Stage 10 before | Stage 10 now | Stage 20 now |
| --- | ---: | ---: | ---: |
| Opening the game | 698 ms | 552 ms | 691 ms |
| Four times slower processor | 2.55 s | 1.86 s | 2.48 s |
| Also a slow connection, uncompressed | 4.17 s | 3.64 s | 4.36 s |
| Draw calls, own island / both | 90 / 190 | 22 / 34 | 37 / 58 |
| Triangles, own island / both | 92K / 156K | 92K / 142K | 196K / 286K |
| Time per picture, wide view | 54 ms | 44 ms | 69 ms |
| Memory kept, one island / both | 11 / 19 MB | 14 / 25 MB | 21 / 40 MB |
| Download, gzip | 232 KB | 330 KB | 338 KB |

How: modules, snapshot and shaders are requested together, 15 shader programs are asked for in advance (`primer.js`), moving parts share draw calls (`rig.js`), the other island and its sky are built when the bridge opens, the companion buttons show ready files, and three.js no longer carries its built-in shader texts.

### Found while looking at the finished game, and fixed

- The train of the phoenix and the light of the comet were seen edge-on when she turned right (`619fbdc`) and when she stopped half-turned (`9e7be9b`). The train also covered the dragon during games for two and on visits (`9e7be9b`, `dc332b2`).
- On phones between 400 and 520 px wide the small map lay on the choices while the bridge was open (`87e0865`).
- Seen from the side, the arc of the phoenix's laughing eye fell off her new, slender face and came back as a second line (`fc90cb7`).
- While she landed, her new train hung as low as high up in the air and dipped into the grass for a moment (`5485c29`).
- From the independent review: a bow, a hat or a wreath that was taken off left its shapes on the graphics chip. In the running game the live buffers grew by 15 with each round of the three. They stay the same now (`6c88bf3`), and a test in `companions.test.mjs` counts that each accessory is given back exactly once: when it is changed, taken off, or when its wearer grows.

### Tests I changed or added, please check these first

- **Changed because the cap is 20 now:** `game.test.mjs`, `progression.test.mjs`, `smoke.test.mjs`, `migrations.test.mjs`. The assertions about unbounded raw totals got more cases, not fewer.
- **Changed because the buttons are smaller:** the layout scene of `family.mjs` asked for at least 40 x 40 px to look at. It now presses each button 20 px off its middle in four directions, on nine screens instead of eight, wants at least 33 x 33 px to look at, and watches the small map too.
- **Added with the new phoenix, in `companions.test.mjs`:** she takes off, turns, stops and lands without a jump between two frames (both flying companions); the ribbons of light have no gap, fade before their place is used again, and stay away with reduced motion; her closed eyes lie on her face at every age; her train stays above the grass when she lands and when she dances.
- **The automatic player (`f4a3143`):** `walk` in `household.mjs` waits until she stands still and walks back if she is too far from the goal. `family` had failed once beside other suites because a key was released late. On a page slowed down 20 times the old helper missed the egg once in 8 walks, the new one never.
- **`flicker.test.mjs`** covers all 20 new models. **`platform.test.mjs`:** painted shapes own no material until they are baked, so the release test asks for shapes with a material of their own. New: the list of preloaded modules equals the import graph.
- **New:** `chapter-two.test.mjs` (mixed subject levels, reachability, presents clear of every new model, private bedroom, bridge halves, byte-identical first-chapter pictures), `companions.test.mjs` (both companions, activities, train and comet from six directions, and every picture on a button equal to its drawing), `frame.test.mjs` (rigs, draw-call and shader budget).
- **New browser suites:** `family.mjs` (arrival, the right picture at each stage, switch, a present in flight, unlocks while playing, visits, small screens, reduced motion) and `tour.mjs` (every new thing used in the real page, no writes, no console messages).
- **Quick pages:** `sparing.mjs` paints only the frames that are photographed, because software drawing is slow. Suites that measure paint everything.

### Verified results (this container, Node 24.24.0, headless Chromium with software rendering, on `5485c29`)

After `5485c29` came only the preview setting with its test and documents (`a3408cc`), and the correction from the review (`6c88bf3`). On that one I ran the Node tests and the browser suites `family`, `activities`, `preview` and `parent-retry` again. All passed.

- `node scripts/check.mjs`: 130 of 130 tests passed, on `6c88bf3`.
- `node scripts/workerd/d1.mjs`: 6 of 6 passed.
- All 13 suites of `scripts/game/run-all.mjs` passed: vendor, matrix, preview, browser, family, tour, gallery, offline, activities, gifts, gift-demo, lifecycle, parent-retry. I ran them in two groups side by side, and `lifecycle` alone because it measures.
- The new checks notice their faults: on a copy, a changed colour in a drawing, a missing picture, the old map position, a wing beat that stops at once on landing, the eye that fell off her face and the train in the grass each failed.
- The preview also opens and plays in a frame without storage and without an origin of its own (phone size, touch).
- The workflow in `.github/workflows/check.yml` runs on pull request 8. This file was written before it ended, so please read the result there.

### Not verified, and limitations

- **No real phone.** All numbers compare versions in software drawing. They are not phone numbers. Whether the smaller buttons are comfortable for a child's finger was not tried either.
- Stage 20 has twice the triangles of the old stage 10 and takes about 1.25 times as long per picture in software drawing. The first download is 106 KB larger.
- The home grew upwards and not sideways, because the ground beside it may hold presents. Bathroom and private bedroom share the third storey. The laundry basket stands on the washing machine, and one washstand has two bowls (teeth, paws).
- Accessories, the chosen companion and the framed picture are not remembered after a reload, because no new writes were allowed. A bow, a hat or a wreath is seen on the companion herself, not in the picture on her button.
- Production, live links and two real devices at the same time were not touched or tested.
- The timing race in `parent-retry.mjs` from the last handoff did not show up in the last twelve runs beside other suites. It was not changed, so it may come back.

### Requested next actions for Muse

1. Presents: try to cover, move or lose one through unlocks in any order of the three subjects, while switching companions and with a slow or lost reply.
2. Old stages: compare 0-10 with `e1a28c4` in the picture and in the game, and raw totals above 20. The buttons are smaller there too, on purpose.
3. English 16 with math and reading at 0: can the private bedroom be entered and used?
4. `rig.js` and `primer.js` replace much of how things reach the graphics chip. Look for objects that vanish, stay behind after an unlock, or appear with a delay.
5. The new phoenix: look for feathers that cut into each other, into furniture or into a friend, and for a hard step between hovering, level flight and landing.
6. If you have an Android phone: stage 20 with both islands and the bridge open, and whether each button is easy to hit.

### Release gates still pending (carried forward)

- Test on a real Android device, including the new artwork and this chapter.
- Cloudflare "Workers Builds" passes on this branch since `a3408cc`. Before that it had failed on every branch commit it built since PR 3, because `wrangler.jsonc` did not say which database a preview may use. Production was never affected. Branches cut from `main` keep failing until this setting is merged.
- Every pushed branch now gets a preview with the database `homework-preview`, which starts empty. The owner knows and accepts that its address is open to anyone who has the link, so use only synthetic data there. Cloudflare's note on the pull request reports the preview as deployed and its address as unavailable, so the Worker's switch for preview addresses (`preview_urls`) is probably still off. I could not open the address from this container.
- The commit message of `dc8a16d` says that the migration was rehearsed before PR 4 was merged. I did not see that rehearsal myself. This branch has no schema change.
- No merge or production rollout until the owner approves.
