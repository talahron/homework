# Homework / תרגול חשבון בבית

A mobile-first Hebrew RTL app for daily math, English and reading practice and a shared parent dashboard.
There are two levels. Each opens using the same personal bookmark every day;
a new set starts at midnight in Israel. Answers are graded in the Worker.
Parents see today's status, pending submissions and a simple progress table.
They approve math, English and reading separately and can issue another set.
Drafts stay on the current device until submitted. No paid APIs or accounts.

## Link access
The family receives private, role-specific links separately. The random keys are
held only by the family; this repository contains their SHA-256 digests. A link
is a credential, so share each one only with the intended family member. To rotate
a link, generate a fresh 32-byte random hex key, replace the old digest in
access.mjs and deploy. Endpoints do not accept access keys in query parameters.

## Tests and local development
With Node 24.2+ run `node scripts/check.mjs` from the repository root.
It syntax-checks the app, tests and scripts and runs every root
`*.test.mjs` file. No install, network access or family credentials are required.
Local and API tests use SQLite to simulate the D1 batch operations used here.
Two optional suites use real runtimes (both run in CI on pull requests):

```bash
npm ci --prefix scripts/workerd --ignore-scripts --no-audit --no-fund
node scripts/workerd/d1.mjs        # the API module on workerd with local D1
npm ci --prefix scripts/game --ignore-scripts --no-audit --no-fund
CHROMIUM=/path/to/chromium node scripts/game/run-all.mjs review   # every browser suite
```

See [game checks](docs/game.md#build-and-check) and
[architecture notes](docs/architecture-improvements.md) for details.

For a local browser run,
`node local.mjs` serves the app at http://127.0.0.1:3000. Use a configured
personal link with the local origin, or use locally generated digests for testing.
Local SQLite files and raw link files are excluded from Git.

## Deploy
Cloudflare Workers Free connects to main and deploys using `npx wrangler deploy`.
D1 is already bound in wrangler.jsonc. For a different account, create a new D1
database and replace the ID. `schema.mjs` is the single, ordered list of schema
migrations. The Worker applies any pending step on the first worksheet or parent
request of each isolate, each step atomically with its version number; the
read-only game never migrates. `migrations/*.sql` are generated from the same
list (`node scripts/schema.mjs --write`), so
`npx wrangler d1 migrations apply homework-demo --remote` reaches the same state.
Before merging a schema change, rehearse it on a local export:
`node scripts/rehearse-migration.mjs backup.sql` (see
[rollout](docs/architecture-improvements.md#5-rollout-and-rollback)). Old demo rows are not read by the production dashboard.

Every other branch gets a preview (`npx wrangler preview`) with a database of its
own, `homework-preview`, which starts empty. Anyone with the address can open a
preview, so only synthetic data belongs there.

## Daily practice settings
In the parent dashboard, open the settings for either track. Choose 1–20
exercises, one level, and at least one topic. The count cannot be lower than
the number of selected topics; every selected topic appears in the set.
Saved settings apply on the next explicit parent-issued set, or tomorrow (Israel time) if no new set is issued. They persist until changed.
The already issued set is not altered. The same child link
can be saved as a browser shortcut on each phone's home screen.

Topic labels and generators live together in curriculum.mjs; each generator
takes a seeded integer picker and the selected level's ranges and returns a
question and its answer. Adding a topic there also exposes it in the parent UI.

## English picture vocabulary
The English section is on the same child page after math. Five words by default,
with illustrated cards, English labels and Hebrew meanings. The parent can
set 0–10 pictures per child (0 hides the section); like math, settings apply
on the next new set or tomorrow. One submission button covers all sections and accepts partial work. English
practice is recorded for cards the child taps, not a graded quiz. A parent-issued new set replaces
the vocabulary too, avoiding the previous set when possible. The bank has 120 common words and 26 capital letters (A–Z). Letter cards use the same card count, practice tracking and review schedule as pictures; new letters and words are mixed without displacing due reviews. Existing indices and pre-cutover worksheets are preserved. New words and due reviews share daily slots; a single-word day alternates between introduction and review when both are available.
The browser uses a local English speech voice when available, with precomputed
Flite speech clips as an offline fallback. All assets are served by the Worker
without external paid services. New submissions store a vocabulary snapshot
alongside math; old submissions are read without modification.

Artwork: rasterized Noto Color Emoji glyphs (Google, Noto Emoji project,
https://github.com/googlefonts/noto-emoji), see THIRD_PARTY_NOTICES.md.

## Reading comprehension

After English, each child reads an original Hebrew passage, taps to hear the
question, and types an answer (no microphone or speech-recognition interface).
The single homework submit stores the passage, question and written answer
with the existing math and English submission. No automatic grading of written
answers: parents can review the response and a reference answer before approval.
Parent reading level is independent of math and applies on the next new set or tomorrow in Israel.
Default: easy for Yuval, medium for Shaked. A parent-issued new set picks
a different passage at the configured level. Previously submitted work from the current day can still be reviewed; old submission history was removed at launch.

Reading selection is deterministic by date and level over the curated
`reading-bank.mjs` dataset. No runtime AI calls, model credentials, new data store
or subscription. Add reviewed items with unique stable IDs; retain existing
order and IDs. The adventure bank replaces the original 60 passages for dates starting 2026-12-23; already-issued worksheets and saved submissions keep their original content. There are still 20 active passages per difficulty level. See the reading content guide for difficulty and sources.
The question audio is synthesized offline at build time (Piper Hebrew, Noa voice for the adventure bank);
the small bundled clips play on the same page, with device Hebrew TTS as
fallback. The homework and parent pages never request microphone access; the
only place that does is a [voice bubble](docs/voice-bubbles.md) in the game.
System keyboard dictation is controlled by the phone's keyboard/accessibility
settings, not a website.


To update the question clips once after editing the bank, install the optional
local Piper TTS (1.9.2) package, ffmpeg and Noa Hebrew ONNX voice (see
THIRD_PARTY_NOTICES.md) on a development computer. Then run:

```bash
for level in easy medium hard; do
  node --input-type=module -e "import {READING_BANK} from './reading-bank.mjs'; console.log(JSON.stringify({[process.argv[1]]:READING_BANK[process.argv[1]]}))" "$level" \
  | python scripts/render-reading-audio.py /path/to/noa.onnx --length-scale 1.08 > public/reading-audio-adventure-$level.js
done
```

These tools are never installed or executed on the Cloudflare Worker.


## Separate 3D game

[Play and review instructions](docs/game.md) · [Item and unlock matrix](docs/matrix.md) · [Chapter Two](docs/chapter-two.md) · [Chapter Three](docs/chapter-three.md) · [Earned game time](docs/game-time.md) · [Voice bubbles](docs/voice-bubbles.md)

The optional `/game/` entry uses the same child link fragment and the existing
approval counts. The worksheet keeps the original independent SVG. The standalone
review build uses only synthetic levels and includes an SVG comparison panel.

The world is open while a child has earned time. Every full series of three
approvals, one per subject in any order, is worth five minutes; unused minutes
add up. Time begins when she goes in and runs without a break by the server's
clock. A small sun crosses the sky meanwhile, and after sunset the game leads
back to the same homework page. The parent page shows what each girl has left
and can add five minutes on an exceptional day. The homework, the picture of the
world and every approval stay available without game time.

From stage 11 a bubble blower stands in each world. A girl speaks into it for
five seconds, and a soap bubble carries her voice over the bridge to her sister.
One recording at most waits for each girl, in D1, and it is deleted as soon as
she has heard it to the end.

## Personal worlds and parent approvals
Each child starts with an egg on a bare surface. Math approvals develop the
creature (pink dragon for Shaked, winged cat for Yuval), English approvals
add furnishings to the open castle/spaceship, and reading approvals grow
the surrounding garden. Each subject independently has twenty visual stages.
From stage 11 a second creature joins each family (a phoenix for Shaked, a
moon rabbit for Yuval), the shared home gets more rooms, among them a private
bedroom, and the garden becomes an adventure.
The same local, deterministic SVG renderer composes all combinations; no AI
calls, external assets, stored images, or separate hosting service.

The parent dashboard shows current status, a two-child by three-subject
progress table, and only submissions still awaiting an approval. A parent
can approve each available subject once per set; multiple distinct sets on
one day may each grow the world. Duplicate approvals or extensions of the
same partially completed set cannot double-count its reward. A parent may
approve outstanding work from an earlier day. New rewards are durable keys
(student, day, version, subject); legacy daily rewards are retained without
double-counting already-reviewed open sets. Raw progress continues beyond
stage twenty, capped visually until more stages are added. The parent can also
award a manual +1 for any subject at any time, independent of submissions.
Only six aggregate manual counters are stored, plus a one-week retry key per
parent action so a repeated request cannot award twice; the same total drives the
progress table, worksheet SVG and interactive game. Approval totals are kept in
six counters that database triggers update together with each approval, so a
poll reads a handful of rows however long the family uses the app.

Parents may reject a pending subject or confirm closing all pending subjects
on one card. Rejection is stored with the submission and gives no credit.
It leaves previous approvals and the current questions and answers in place.
Pressing סיימתי again sends the work back for review, including unchanged
rejected subjects. Closed rejected sets can be retired by past-day pruning
once there are no pending subjects.

Once all available subjects are both completed and individually approved, the
answer/question snapshot is cleared from the database. Today's minimal
receipt remains until the day changes to prevent reopening approved work.
Separate unreviewed sets stay in the pending review queue until individually
reviewed, even if another set earned a reward that day. Partial work may be
continued in the same set; reviewed partial work is retained only until that
set or day ends. Reviewed past receipts are removed. At first use
of this update, pre-launch historical submissions are permanently removed
at the owner's request. Math and English settings and all access links
remain the same.

World art is in `public/worlds.js` (stages 0–10) and `public/worlds-two*.js`
(stages 11–20, loaded only for a world that has grown that far). Stages 21–40 are
abilities of the companions in the game, one for each stage that all three subjects
have reached; their names are in `public/abilities.js`. Update only the
local artwork and stage rules to extend the game. The parent authorization and persistence rules
are in `world.mjs` and `app.mjs`. The browser checks approval counts and the active set every
10 seconds while visible, animates growth, and automatically reloads on a
new set or completed approval.

## Spaced English vocabulary
Daily card count is still controlled independently by the parent (0–10).
Each child has one compact row per previously practiced word (at most
146 rows per child) with number of scheduled encounters, last practice day,
and next due date. The queue takes overdue words first, oldest due date
first; it fills remaining slots with unseen words, or the nearest upcoming
review when the whole bank is known. Missed days and changed card counts do
not clear the queue. The set is stable when reopening the same version;
a parent-issued new set deliberately prioritizes words outside the previous set.
Only the latest refreshed vocabulary selection per child is cached. Only a submitted practiced card (not just opening the page)
records the exposure, at most once per word per day. Parent approval does
not advance the schedule a second time.

Suggested intervals after completed due encounters: 1, 3, 7, 14, then 30 days
(repeat monthly). Early supplemental practice does not advance the interval.
Reviewed cards hide the text until tapped, prompting recall and then
revealing the English word and Hebrew meaning with the existing English
audio. This tracks practice exposure, not proven recall/mastery. The exact
intervals are a practical product choice, not a validated individual optimum.

Research background: Cepeda et al. (2009), distributed practice and long-term
retention (https://pubmed.ncbi.nlm.nih.gov/19439395/); Rogers & Cheung (2021),
spacing in primary school L2 vocabulary
(https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/does-it-matter-when-you-review/DFAD98F9D5B1547579EA1CC7D339B85D).
No external API, new hosting, or additional payment is required.
