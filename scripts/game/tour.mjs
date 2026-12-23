// Use every thing of the second chapter in the real page: walk up to it, press
// the one button, see it start, and leave. Both girls, home and garden, each
// with both of her friends. Eight small pages at once, so that it stays short.
// PHOTOS=1 also keeps a picture of every activity.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { catalog } from '../../public/game/catalog.js';
import { origin } from '../../public/game/route.js';
import { routines } from '../../public/game/routines.js';
import { all, household, island, vantage } from './household.mjs';

const out = resolve(process.argv[2] || 'review');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || 'chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const chapterTwo = new Set(catalog.filter((i) => i.chapter === 2).map((i) => i.id));
const failures = [];

async function tour(home, child, part, second) {
  const began = Date.now(),
    land = island(child, all(20)),
    c = origin[child],
    page = await home.play(browser, child, { view: { width: 560, height: 380 } }),
    done = [];
  const photo = (id) => page.photo(`${out}/tour-${child}-${part}-${id}.png`);
  await page.keyboard.press('KeyV');
  if (second) {
    await page.keyboard.press('KeyX');
    await page.waitForFunction(() => ['phoenix', 'rabbit'].includes(document.querySelector('canvas').dataset.pet));
  }
  let floor = 0;
  const where = (s) => (catalog.find((i) => i.id === s.id).subject === 'reading' ? (s.x < 6 ? 'garden' : 'riverside') : s.floor < 2 ? 'downstairs' : 'upstairs'),
    things = land.spots.filter((s) => chapterTwo.has(s.id) && s.id !== 'secondEgg' && where(s) === part);
  // Rooms from left to right, so that every wall is passed once.
  things.sort((a, b) => a.floor - b.floor || a.x - b.x);
  // The stairs are inside.
  if (part === 'upstairs') await page.walk(c - 10.4, -3, 0.3);
  let missed = 0;
  for (const s of things) {
    if (missed > 2) break;
    const at = vantage(child, land, s);
    try {
      assert(at, 'no place to stand for ' + s.id);
      if (s.floor !== floor) {
        for (; floor < s.floor; floor++) {
          await page.keyboard.press('KeyQ');
          await page.until('floor', String(floor + 1));
        }
      }
      // Rooms are crossed along the front, where the doorway is.
      if (at.inside) await page.walk(undefined, floor ? -2.62 : -2.4);
      await page.walk(c + at.x, undefined, at.inside ? 0.12 : 0.25);
      await page.walk(c + at.x, at.z, at.inside ? 0.12 : 0.25);
      await page.until('item', s.id, 6000);
      const before = await page.state(),
        row = routines[s.kind];
      await page.keyboard.press('KeyE');
      if (!row && s.kind === 'lamp') {
        await page.waitForFunction((l) => document.getElementById('action').textContent.trim() !== l, before.label, { timeout: 8000 });
        done.push(s.id);
        continue;
      }
      await page.until('activity', s.kind, 9000);
      await page.waitForTimeout(row ? Math.min(1300, (Number.isFinite(row.seconds) ? row.seconds : 4) * 400) : 700);
      if (process.env.PHOTOS) await photo(s.id);
      // Leave half-way with the same button, or by walking on.
      if ((await page.state()).activity) await (done.length % 2 ? page.keyboard.press('KeyE') : page.step());
      if (s.kind === 'raft') await page.waitForFunction(() => document.querySelector('canvas').dataset.activity !== 'raft');
      if (s.kind === 'raft' && (await page.state()).activity === 'swim') await page.keyboard.press('KeyE');
      await page.until('activity', '', 9000);
      done.push(s.id);
    } catch (error) {
      missed++;
      failures.push(child + ' ' + part + ' ' + s.id + ': ' + error.message.split('\n')[0]);
      await photo('failure-' + s.id).catch(() => {});
    }
  }
  assert.deepEqual(page.wrong, []);
  assert(page.asked.every((r) => r === 'GET /api/world?game=1'), 'only reads: ' + page.asked);
  console.log(child, part, 'with the', second ? 'second' : 'first', 'friend:', done.length + '/' + things.length, 'in', Math.round((Date.now() - began) / 1000) + ' s:', done.join(' '));
  await page.close();
}
try {
  const home = await household({ advanced: all(20), beginner: all(20) }),
    before = JSON.stringify(home.study());
  // Building the models here blocks this process, so do it before the pages run.
  for (const child of ['advanced', 'beginner']) island(child, all(20));
  await Promise.all([
    tour(home, 'advanced', 'downstairs', false),
    tour(home, 'advanced', 'upstairs', true),
    tour(home, 'advanced', 'garden', false),
    tour(home, 'advanced', 'riverside', true),
    tour(home, 'beginner', 'downstairs', true),
    tour(home, 'beginner', 'upstairs', false),
    tour(home, 'beginner', 'garden', true),
    tour(home, 'beginner', 'riverside', false),
  ]);
  assert.equal(JSON.stringify(home.study()), before, 'playing writes nothing');
  assert.deepEqual(home.gifts(), []);
  home.close();
  assert.deepEqual(failures, []);
  console.log('Every thing of the second chapter was used and left, without a single write');
} catch (error) {
  for (const f of failures) console.error('FAILED', f);
  console.error(String(error.stack).replace(/[a-f0-9]{64}/g, '[redacted]').slice(0, 1200));
  process.exitCode = 1;
} finally {
  await browser.close();
}
process.exit();
