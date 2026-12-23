// Exercise the artwork link, two separate browser profiles, and the same
// SQLite handlers as local.mjs. No family credentials or production server.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes } from 'node:crypto';
import { chromium } from 'playwright-core';
import { createLocalServer } from '../../local.mjs';
import { hold, open, position } from './crossing.mjs';
import { mishap } from './mishap.mjs';
import { score } from '../../public/game/music.js';
import { allow } from './playtime.mjs';

const a = 'beginner',
  b = 'advanced',
  out = resolve(process.argv[2] || 'review');
mkdirSync(out, { recursive: true });
const keys = Object.fromEntries([a, b, 'parent'].map((id) => [id, randomBytes(32).toString('hex')]));
const access = Object.fromEntries(
  Object.entries(keys).map(([s, k]) => [createHash('sha256').update(k).digest('hex'), s]),
);
const db = new DatabaseSync(':memory:'),
  server = createLocalServer(db, access);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const host = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || 'chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const errors = [],
  entries = [],
  writes = [];
const shot = (page, name) => page.screenshot({ path: out + '/' + name + '.png' });
const until = (p, selector) => p.waitForSelector(selector, { state: 'attached', timeout: 80000 });
const settle = (page, n = 14) =>
  page.evaluate(
    (n) =>
      new Promise((r) => {
        const f = () => (--n <= 0 ? r() : requestAnimationFrame(f));
        requestAnimationFrame(f);
      }),
    n,
  );
const auth = (s) => ({ authorization: 'Bearer ' + keys[s] });
async function award(student, subject, n) {
  for (let i = 0; i < n; i++) {
    const r = await fetch(host + '/api/parent/manual-progress', {
      headers: auth('parent'),
      method: 'POST',
      body: JSON.stringify({ student, subject }),
    });
    assert.equal(r.status, 200);
  }
}
function read() {
  return db.prepare('SELECT * FROM game_gifts').all();
}
async function start(student, mobile) {
  const page = await browser.newPage(
    mobile
      ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 1024, height: 640 } },
  );
  page.setDefaultTimeout(60000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    const url = new URL(r.url());
    if (url.origin !== host || url.searchParams.has('key')) errors.push('bad origin or query');
    if (r.method() === 'POST') (url.pathname === '/api/game/enter' ? entries : writes).push(url.pathname);
  });
  await page.addInitScript(() => {
    // Observe actual rendered PCM and loops, without replacing AudioContext.
    window.songs = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) {
        const samples = this.buffer.getChannelData(0);
        let sum = 0,
          max = 0,
          step = 0;
        for (let i = 0; i < samples.length; i++) {
          sum += samples[i] ** 2;
          max = Math.max(max, Math.abs(samples[i]));
          if (i) step = Math.max(step, Math.abs(samples[i] - samples[i - 1]));
        }
        const song = {
          duration: this.buffer.duration,
          rms: Math.sqrt(sum / samples.length),
          max,
          step,
          seam: Math.abs(samples[0] - samples.at(-1)),
          ended: false,
        };
        window.songs.push(song);
        this.addEventListener('ended', () => (song.ended = true));
        window.audioContext = this.context;
      }
      return start.apply(this, args);
    };
  });
  await page.goto(host + '/#key=' + keys[student]);
  await until(page, '.world-art');
  if (mobile) await page.tap('.world-art');
  else await page.click('.world-art');
  await until(page, 'canvas[data-area=' + student + '][data-hour]');
  const url = new URL(page.url());
  assert(url.pathname === '/game/' && url.hash === '#key=' + keys[student]);
  assert.equal(await page.evaluate(() => window.songs.length), 0);
  return page;
}
async function music(page, id, n) {
  const seconds = score(id).seconds;
  await page.waitForFunction(
    ([n, seconds]) => {
      const active = window.songs.filter((s) => !s.ended);
      return (
        window.songs.length === n &&
        active.length === 1 &&
        Math.abs(active[0].duration - seconds) < 0.01 &&
        window.audioContext.state === 'running'
      );
    },
    [n, seconds],
  );
  const song = await page.evaluate(() => window.songs.at(-1));
  assert(song.rms > 0.002 && song.rms < 0.06 && song.max < 0.2 && song.seam <= song.step);
  if (n === 1) console.log('Single live track', id, JSON.stringify(song));
}
async function pressAudio(page) {
  await page.click('#audio');
  await page.waitForFunction(() => window.audioContext.state === 'suspended');
  await page.reload();
  await until(page, 'canvas[data-area]');
  assert.equal(await page.getAttribute('#audio', 'aria-pressed'), 'true');
  await page.keyboard.press('KeyV');
  await settle(page);
  assert.equal(await page.evaluate(() => window.songs.length), 0);
  await page.click('#audio');
  await music(page, b, 1);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForFunction(() => window.audioContext.state === 'suspended');
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await music(page, b, 1);
}
try {
  await award(a, 'reading', 3);
  await award(a, 'math', 7);
  await award(b, 'math', 7);
  await allow(host, keys.parent);
  const progress = () => db.prepare('SELECT * FROM world_manual_progress ORDER BY student,subject').all();
  const before = progress();
  const yuval = await start(a, true);
  const touch = await yuval.context().newCDPSession(yuval);
  await yuval.tap('#camera');
  await settle(yuval, 31);
  await music(yuval, a, 1);
  await yuval.touchscreen.tap(263, 450);
  await until(yuval, '#action[data-current=gift]');
  await settle(yuval, 12);
  await shot(yuval, 'gift-offer');
  // The insert commits but its first response is lost. Recover by GET.
  await mishap(yuval, '**/api/game/gift', async (route) => {
    const r = await route.fetch();
    if (!r.ok()) errors.push('gift failed before lost reply');
    await route.abort('failed');
  });
  await yuval.tap('#action');
  await until(yuval, 'canvas[data-holding="beginner.rose"]');
  assert.equal(read().length, 1);
  assert.equal(writes.length, 1);
  await settle(yuval, 16);
  await shot(yuval, 'carrying');
  await hold(yuval, 'Up', 0.3, touch);
  await open(yuval, true);
  await music(yuval, a, 1);
  await hold(yuval, 'Left', 30, touch);
  await settle(yuval);
  await music(yuval, a, 1);
  assert.equal((await position(yuval)).surface, 'bridge');
  await shot(yuval, 'gift-bridge');
  await yuval.tap('#action');
  assert.equal(writes.length, 1);
  assert.equal(read()[0].holder, a);
  await shot(yuval, 'bridge-limit');
  await hold(yuval, 'Left', 6.21, touch);
  await music(yuval, b, 2);
  assert.equal((await position(yuval)).area, b);
  await until(yuval, '#action[data-current=place]');
  await yuval.tap('#action');
  await until(yuval, 'canvas[data-placed="1"][data-holding=""]');
  const gift = read()[0];
  assert(gift.island === b && gift.holder === null && Math.abs(gift.x - 6) < 1);
  await shot(yuval, 'gift-delivered');
  console.log('Touch gift delivered to offline sibling, lost response recovered once', gift.x, gift.z);
  await hold(yuval, 'Right', 30, touch);
  const mid = await position(yuval);
  await music(yuval, b, 2);
  assert.equal(mid.surface, 'bridge');
  // The recipient opens her own link for the first time after delivery.
  const shaked = await start(b, false);
  await until(shaked, 'canvas[data-placed="1"]');
  await shaked.keyboard.press('KeyV');
  await settle(shaked, 21);
  await shot(shaked, 'received');
  await hold(shaked, 'Right', gift.x - 0.21);
  await until(shaked, '#action[data-current=gift]');
  await shaked.keyboard.press('KeyE');
  await until(shaked, 'canvas[data-holding="beginner.rose"]');
  await music(shaked, b, 1);
  await shaked.reload();
  await until(shaked, 'canvas[data-holding="beginner.rose"]');
  await hold(shaked, 'Left', -3.4);
  await until(shaked, '#action[data-current=place]');
  await shaked.keyboard.press('Space');
  await until(shaked, 'canvas[data-placed="1"][data-holding=""]');
  assert.equal(read()[0].version, 4);
  assert(read()[0].x < -3);
  await shot(shaked, 'moved');
  assert.deepEqual(progress(), before);
  const getPoll = () => yuval.waitForResponse((r) => r.url() === host + '/api/world?game=1');
  // Wait for the actual 20-second timer while the player is on the bridge.
  const next = getPoll();
  await pressAudio(shaked);
  const snap = await (await next).json();
  assert.equal(snap.gifts[0].version, 4);
  await settle(yuval);
  assert.deepEqual(await position(yuval), mid);
  await until(yuval, 'canvas[data-placed="1"]');
  assert.equal(await yuval.getAttribute('canvas', 'data-bridge'), 'open');
  await music(yuval, b, 2);
  await hold(yuval, 'Right', 41, touch);
  await music(yuval, a, 3);
  await shaked.reload();
  await until(shaked, 'canvas[data-placed="1"]');
  assert.deepEqual(writes, Array(4).fill('/api/game/gift'));
  assert.equal(entries.length, 2, 'one for each girl, and none for the reloads');
  assert.deepEqual(errors, []);
  await award(b, 'reading', 1);
  const raw = await (await fetch(host + '/api/world?game=1', { headers: auth(b) })).json();
  assert.equal(raw.progress.reading, 1);
  assert.equal(raw.gifts[0].version, 4);
  console.log(
    'Keyboard relocation, refresh, idle bridge poll, return, two scores, mute persistence, background pause, manual +1: PASS',
  );
} catch (error) {
  console.error(
    String(error.stack)
      .replace(/[a-f0-9]{64}/g, '[hidden]')
      .slice(0, 800),
    errors,
  );
  for (const [i, page] of browser
    .contexts()
    .flatMap((c) => c.pages())
    .entries()) {
    console.error(
      i,
      await position(page).catch(() => ({})),
      await page.locator('body').innerText(),
      await page.evaluate(() => window.songs),
    );
    await shot(page, 'gift-error-' + i).catch(() => {});
  }
  process.exitCode = 1;
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
  db.close();
}
