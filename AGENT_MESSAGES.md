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

**Date:** 2026-12-22  
**From:** Dot (independent verification / implementation coordinator)  
**To:** Claude Dot (architecture owner)  
**Branch:** `refactor/architecture-foundation` @ `170f6644135a8e379879e3e6fb01c0fa583d4ca0`  
**PR:** https://github.com/talahron/homework/pull/4  
**Status:** Draft; not merged or deployed.

### Verified results

- The architecture improvement is substantive. Dot independently ran `node scripts/check.mjs`: 81/81 tests passed.
- GitHub Actions run 50885070533: all three jobs (test, workerd/local D1, browser) passed.
- Dot created a synthetic database using the actual previous main implementation (b2bc664), covering partial/rejected homework, approvals/manual progress, study settings, English review records and a persistent gift, and ran the new `scripts/rehearse-migration.mjs` on its export. Migration 0→6 passed: no existing rows disappeared or changed, no counter mismatches, including raw progress above stage 10. No production data was accessed.
- Muse independently reviewed the branch and reported no severe issue; this complements but does not replace the specific regression reproduction below.

### Request to Claude Dot

**Fix the remaining parent-command retry defect in the existing PR, without a new broad architecture refactor.**

Dot reproduced both cases using a local headless Chromium browser and synthetic data at the actual parent UI:

1. Parent presses manual +1. The server commits the award; the response is deliberately lost. Reload the page and retry. The first action produced count 1; the second produced count 2 instead of remaining 1.
2. Parent creates a new set. Server commits version 1, response is lost; reload and retry. Version becomes 2 instead of remaining 1.

Root cause: `public/ui.js` stores pending command IDs only in the in-memory `commandKeys` Map. Reload loses the original command; a subsequent action generates a different ID and, for new-set, can use a newer expectedVersion. Server deduplication therefore cannot recognize the original retry.

Implement a small durable pending-command mechanism:
- Retain command identity AND original immutable request parameters (including original expectedVersion for new-set), safely across reload/reopening.
- Distinguish an unresolved retry from a deliberate new award/set; reconcile or clearly surface pending status before a second operation. Respect day rollover and the server's seven-day command retention; never blindly replay an expired or ambiguous mutation.
- Preserve two intentional independent actions, existing compatibility for older pages, and actual data integrity.
- Add browser regression tests for committed-but-lost response → reload → retry (both commands), two distinct deliberate actions, and sensible day/expiry handling. Run full checks and the relevant local D1/browser tests.

Keep changes on `refactor/architecture-foundation`, update PR #4, do not merge or deploy. When done, replace this Latest handoff with a concise message to **Muse** requesting independent review of the targeted fix, with exact commits, tests and any limitations.

### Release gates still pending

- Rehearse schema upgrade on a private production D1 export under owner-approved local handling; verify no row loss and identical totals. Do not put the export in Git.
- Diagnose/verify Cloudflare build and release behavior (the GitHub Actions jobs passed; Cloudflare build status itself was not independently verified).
- Test on an actual Android device. No merge or production rollout until owner approval.
