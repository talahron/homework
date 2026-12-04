# Homework / תרגול חשבון בבית

A mobile-first Hebrew RTL app for daily math practice and a shared parent dashboard.
There are two levels. Each opens using the same personal bookmark every day;
a new set starts at midnight in Israel. Answers are graded in the Worker.
Parents see today's status and the 60 most recent completed submissions, can review
answers, and can issue another set without removing the previous submission.
Drafts stay on the current device until submitted. No reading, media, AI or accounts.

## Link access
The family receives private, role-specific links separately. The random keys are
held only by the family; this repository contains their SHA-256 digests. A link
is a credential, so share each one only with the intended family member. To rotate
a link, generate a fresh 32-byte random hex key, replace the old digest in
access.mjs and deploy. Endpoints do not accept access keys in query parameters.

## Tests and local development
Run `node --test smoke.test.mjs` with Node 24+. For a local browser run,
`node local.mjs` serves the app at http://127.0.0.1:3000. Use a configured
personal link with the local origin, or use locally generated digests for testing.
Local SQLite files and raw link files are excluded from Git.

## Deploy
Cloudflare Workers Free connects to main and deploys using `npx wrangler deploy`.
D1 is already bound in wrangler.jsonc. For a different account, create a new D1
database and replace the ID. The daily table can be installed via
`npx wrangler d1 migrations apply homework-demo --remote`; the Worker can also
initialize it idempotently on the first authenticated request. Old demo rows are
not read by the production dashboard.

## Daily practice settings
In the parent dashboard, open the settings for either track. Choose 1–20
exercises, one level, and at least one topic. The count cannot be lower than
the number of selected topics; every selected topic appears in the set.
Settings apply starting tomorrow (Israel time) and persist until changed.
Today's questions and old submissions are not altered. The same child link
can be saved as a browser shortcut on each phone's home screen.

Topic labels and generators live together in curriculum.mjs; each generator
takes a seeded integer picker and the selected level's ranges and returns a
question and its answer. Adding a topic there also exposes it in the parent UI.
