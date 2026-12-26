// Run every optional browser suite in sequence, in a repeatable order.
//   npm ci --prefix scripts/game --ignore-scripts --no-audit --no-fund
//   CHROMIUM=/path/to/chromium node scripts/game/run-all.mjs [outDir]
// Each suite starts its own loopback server or opens the offline build, with
// fresh synthetic keys and an in-memory database. Screenshots and logs stay in
// outDir (default review/) for inspection or CI upload when a suite fails.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const out = resolve(process.argv[2] || 'review');
mkdirSync(out, { recursive: true });
const preview = resolve(out, 'game-preview.html');
const vendored = readFileSync(new URL('../../public/game/three.js', import.meta.url), 'utf8');
const suites = [
  ['vendor', 'scripts/game/vendor.mjs'],
  ['matrix', 'scripts/game/matrix.mjs'],
  ['preview', 'scripts/game/preview.mjs', preview],
  ['browser', 'scripts/game/browser.mjs', out],
  ['family', 'scripts/game/family.mjs', out],
  ['visits', 'scripts/game/visits.mjs', out],
  ['bubbles', 'scripts/game/bubbles.mjs', out],
  ['abilities', 'scripts/game/abilities.mjs', out],
  ['tour', 'scripts/game/tour.mjs', out],
  ['gallery', 'scripts/game/gallery.mjs', preview, out],
  ['offline', 'scripts/game/offline.mjs', preview, out],
  ['activities', 'scripts/game/activities.mjs', preview, out],
  ['gifts', 'scripts/game/gifts.mjs', out],
  ['gift-demo', 'scripts/game/gift-demo.mjs', preview, out],
  ['lifecycle', 'scripts/game/lifecycle.mjs', out],
  ['parent-retry', 'scripts/game/parent-retry.mjs', out],
  ['curriculum', 'scripts/game/curriculum.mjs', out],
  ['letters', 'scripts/game/letters.mjs', out],
];
const only = process.env.SUITES?.split(',');
let failed = 0;
for (const [name, script, ...args] of suites) {
  if (only && !only.includes(name)) continue;
  const started = Date.now();
  const result = spawnSync(process.execPath, [script, ...args], { cwd: repo, stdio: 'inherit' });
  const ok = result.status === 0;
  console.log('%s %s (%ds)', ok ? 'PASS' : 'FAIL', name, Math.round((Date.now() - started) / 1000));
  if (!ok) failed++;
  if (name === 'vendor' && readFileSync(new URL('../../public/game/three.js', import.meta.url), 'utf8') !== vendored) {
    console.log('FAIL vendor drift: public/game/three.js differs from the locked build');
    failed++;
  }
}
process.exit(failed ? 1 : 0);
