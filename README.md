# Homework Demo / תרגול חשבון בבית

A mobile-first, Hebrew RTL web demo. Two anonymous math tracks → immediate feedback →
submission saved to shared SQL storage → separate results view for parents. This is a
demo with no sign-in. Anyone with access can view and submit demo results. Do not use
names, contact details, real student records, photos, recordings, or other private data.

## Run locally (Node.js 24+, no npm install)
```sh
node local.mjs
```
Open http://127.0.0.1:3000/ (selection), /?child=beginner, /?child=advanced, or
/?view=results. The SQLite file is local and ignored by Git.
Run the HTTP and persistence smoke test: `node --test smoke.test.mjs`.

## Cloudflare Free deployment
For the existing homework demo on Cloudflare Workers Free, the D1 binding is already
configured in wrangler.jsonc. To deploy into a different Cloudflare account, first run
`npx wrangler d1 create homework-demo` and replace the database ID with the newly created ID.
With Wrangler authenticated to the target account, run:
```sh
npx wrangler d1 migrations apply homework-demo --remote
npx wrangler deploy
```
Use the returned HTTPS URL, with the same query strings as above. Verify real deployment
on two separate browsers before sharing. No Sites, OpenAI account or AI API is required.
Git stores code and migrations only; D1 holds the anonymous submission data. The frontend
and SQL can be moved to an ordinary Node/SQLite host without rewriting the exercise logic.

Deferred: daily sets, exercise refresh, reading and parental approval, push notifications,
and manual Family Link workflow. Add access control before enabling personal data or media.
