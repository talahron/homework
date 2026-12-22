// Write or check migrations/NNNN_*.sql from schema.mjs (the single source).
//   node scripts/schema.mjs           exit 1 if any generated file differs
//   node scripts/schema.mjs --write   rewrite the generated files
// The legacy files 0001–0003 predate schema.mjs and are never rewritten;
// migrations.test.mjs checks that they still match their schema.mjs steps.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { migrations, migrationFile } from '../schema.mjs';

const dir = new URL('../migrations/', import.meta.url);
export const generated = migrations
  .filter((m) => !m.legacy)
  .map((m) => ({ path: new URL(m.name + '.sql', dir), text: migrationFile(m) }));

if (import.meta.main) {
  const write = process.argv.includes('--write');
  let stale = 0;
  for (const { path, text } of generated) {
    const current = existsSync(path) ? readFileSync(path, 'utf8') : null;
    if (current === text) continue;
    if (write) writeFileSync(path, text);
    else {
      stale++;
      console.error('Out of date: ' + path.pathname);
    }
  }
  if (stale) process.exit(1);
}
