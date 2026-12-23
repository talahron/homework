// The time of a visit in the real pages, against the real local server: how a
// sleeping world wakes, how the sun goes over it, what happens when it sets in
// the middle of something, and that nothing makes a visit longer except a
// parent. The minutes in between are skipped by moving the visit in the
// synthetic database; both clocks are the real ones.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { origin } from '../../public/game/route.js';
import { all, household, island, vantage } from './household.mjs';
import { minutes } from './playtime.mjs';
import { frames } from './sparing.mjs';

const out = resolve(process.argv[2] || 'review');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || 'chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const enter = 'POST /api/game/enter',
  look = 'GET /api/world?game=1';
const small = { view: { width: 640, height: 420 } };
const writes = (page) => page.asked.filter((r) => r.startsWith('POST'));
// Another page of the family: her homework, or the parent's dashboard.
async function open(home, role, path, options) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, ...options });
  page.wrong = [];
  page.asked = [];
  page.on('pageerror', (e) => page.wrong.push(e.message));
  page.on('request', (r) => {
    const { pathname, search } = new URL(r.url());
    if (pathname.startsWith('/api/')) page.asked.push(r.method() + ' ' + pathname + search);
  });
  await page.goto(home.host + path + '#key=' + home.keys[role]);
  return page;
}
// The sun as she sees it: how far it has come, over which world, how it feels.
const sun = (page) =>
  page.evaluate(() => {
    const root = document.getElementById('sun'),
      [x, y] = document.getElementById('sunBody').getAttribute('transform').match(/[\d.]+/g).map(Number);
    return { way: parseFloat(document.getElementById('sunGone').getAttribute('stroke-dasharray')) / 100, now: +root.getAttribute('aria-valuenow'), x, y, land: root.dataset.land, late: root.dataset.late };
  });
const near = (a, b, slack = 0.012) => assert(Math.abs(a - b) <= slack, a + ' is not near ' + b);
// She is sent to her own homework, where the world sleeps.
async function bedtime(page, home, student) {
  await page.waitForURL((url) => url.pathname === '/', { timeout: 40000 });
  assert.equal(new URL(page.url()).hash, '#key=' + home.keys[student]);
  await page.waitForSelector('.world-art.asleep svg');
  assert.equal(await page.getAttribute('.world-art', 'href'), null);
}
async function goTo(page, child, stages, id) {
  const land = island(child, stages),
    at = vantage(child, land, land.spots.find((q) => q.id === id));
  await page.walk(origin[child] + at.x, undefined, 0.14);
  await page.walk(origin[child] + at.x, at.z, 0.14);
  await page.until('item', id);
}

// Nothing opens without time, and three approvals wake the world.
async function door() {
  const home = await household({ advanced: all(12), beginner: all(3) }, { parts: 0 });
  // What they had learned before the rollout is not game time.
  for (const student of ['advanced', 'beginner']) home.settle(student);
  const asleep = home.visit('advanced'),
    page = await open(home, 'advanced', '/');
  await page.waitForSelector('.world-art.asleep svg');
  assert.equal(await page.textContent('.world-time'), 'העולם ישן עכשיו');
  assert.equal(await page.getAttribute('.world-art', 'role'), 'img');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: out + '/visits-asleep.png' });
  await page.click('.world-art');
  await page.waitForTimeout(300);
  assert.equal(new URL(page.url()).pathname, '/');
  // The exercises are all there meanwhile.
  assert(await page.isVisible('form input'));
  // The saved address of the game leads back to her homework, every time.
  for (let i = 0; i < 2; i++) {
    const direct = await open(home, 'advanced', '/game/');
    await bedtime(direct, home, 'advanced');
    assert.deepEqual([...new Set(direct.asked)].slice(0, 2), [look, 'GET /api/today']);
    assert.deepEqual(writes(direct), []);
    assert.deepEqual(direct.wrong, []);
    await direct.close();
  }
  assert.deepEqual(home.visit('advanced'), asleep);
  // A parent confirms practice at home, one subject after the other.
  const parent = await open(home, 'parent', '/?view=results'),
    light = (student) =>
      parent.$eval('.game-light[data-student=' + student + ']', (row) => ({
        lit: row.classList.contains('lit'),
        shown: row.querySelector('b').textContent,
        playing: row.querySelector('small').checkVisibility(),
        breath: getComputedStyle(row.querySelector('i'), '::after').animationName,
      }));
  await parent.waitForSelector('.game-light');
  const off = { lit: false, shown: '0', playing: false, breath: 'none' };
  assert.deepEqual([await light('advanced'), await light('beginner')], [off, off]);
  for (const subject of ['reading', 'math', 'english']) {
    assert.deepEqual(await light('advanced'), off, 'not before the third');
    const done = parent.waitForResponse((r) => r.url().endsWith('/api/parent'));
    await parent.click('.manual-progress[data-student=advanced][data-subject=' + subject + ']');
    await done;
    await parent.waitForFunction(() => !document.querySelector('.manual-progress:disabled'));
  }
  assert.deepEqual(await light('advanced'), { lit: true, shown: '5', playing: false, breath: 'game-light' });
  assert.deepEqual(await light('beginner'), off);
  // The homework page hears of it at its next check, and the world wakes.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForSelector('.world-art:not(.asleep)[href]');
  assert.equal(await page.textContent('.world-time'), 'מחכות לך 5 דקות משחק');
  await page.click('.world-art');
  await page.waitForSelector('canvas[data-area=advanced][data-hour=day]');
  assert.deepEqual(writes(page), [enter]);
  await parent.click('button:has-text("רענון")');
  await parent.waitForSelector('.game-light[data-student=advanced] small:visible');
  const { lit, shown, playing } = await light('advanced');
  assert(lit && playing && /^[0-5]:[0-5]\d$/.test(shown), shown);
  const [whole, rest] = shown.split(':').map(Number);
  near(whole * 60 + rest, (home.visit('advanced').ends - Date.now()) / 1000, 3);
  // It counts down by itself.
  await parent.waitForFunction((was) => document.querySelector('.game-light[data-student=advanced] b').textContent !== was, shown);
  await parent.screenshot({ path: out + '/visits-parent.png' });
  // Without motion the light stays steady, and it is still a light.
  const calm = await open(home, 'parent', '/?view=results', { reducedMotion: 'reduce' });
  await calm.waitForSelector('.game-light.lit');
  assert.equal(await calm.$eval('.game-light.lit i', (i) => getComputedStyle(i, '::after').animationName), 'none');
  assert.deepEqual([page.wrong, parent.wrong, calm.wrong], [[], [], []]);
  for (const p of [page, parent, calm]) await p.close();
  home.close();
  console.log('Asleep: picture, direct address and light; three approvals wake the world, passed');
}

// Fifteen minutes are one way of the sun, whatever she does in between.
async function way() {
  const home = await household({ advanced: all(3), beginner: { math: 5, english: 0, reading: 2 } }, { parts: 0 });
  home.allow('beginner');
  const page = await home.play(browser, 'advanced', small);
  const { since, ends } = home.visit('advanced');
  assert.equal(ends - since, minutes(15), 'three series are one visit of fifteen minutes');
  // Where the sun has to stand at this moment. A page needs as long to load as
  // this computer takes, and meanwhile the time goes on.
  const due = () => {
      const { since, ends, path } = home.visit('advanced');
      return path + ((1 - path) * (Date.now() - since)) / (ends - since);
    },
    onTime = async (page) => {
      const now = await sun(page);
      near(now.way, due());
      return now;
    };
  await onTime(page);
  home.leave('advanced', minutes(10));
  near(due(), 1 / 3, 0.001);
  await page.refresh();
  const morning = await onTime(page);
  home.leave('advanced', minutes(7.5));
  near(due(), 1 / 2, 0.001);
  await page.refresh();
  const noon = await onTime(page);
  assert.deepEqual([noon.now, noon.land, noon.late], [Math.round(noon.way * 20) * 5, 'advanced', 'false']);
  for (const { x, way } of [morning, noon]) near(x, 13 + 106 * way, 0.5);
  assert(noon.y < 20 && noon.y < morning.y, 'the highest point is in the middle');
  const visit = home.visit('advanced');
  // The same page again, and another device at the same time.
  await page.reload();
  await page.waitForSelector('canvas[data-hour=day]');
  await onTime(page);
  const other = await home.play(browser, 'advanced', small);
  await onTime(other);
  await other.close();
  // Over the bridge it is the other world's sun, on the same way.
  await page.keyboard.press('KeyT');
  await page.until('bridge', 'open');
  await page.walk(undefined, 0, 0.3);
  await page.keyboard.down('ArrowRight');
  await page.waitForSelector('canvas[data-area=beginner]', { timeout: 60000 });
  await page.keyboard.up('ArrowRight');
  await page.waitForFunction(() => document.getElementById('sun').dataset.land === 'beginner');
  assert.deepEqual(home.visit('advanced'), visit, 'neither a reload nor the bridge moves the end');
  assert.deepEqual(writes(page), []);
  // More time is earned: the sun goes on from where it is, only more slowly.
  home.leave('advanced', minutes(5));
  near(due(), 2 / 3, 0.001);
  await page.refresh();
  const before = await onTime(page),
    end = home.visit('advanced').ends;
  await home.award('advanced', all(1));
  await home.allow('advanced');
  assert.equal(home.visit('advanced').ends - end, minutes(10));
  near(due(), before.way);
  await page.refresh();
  const after = await onTime(page);
  assert(after.way >= before.way, 'never back');
  assert(await page.$eval('#sun', (s) => s.classList.contains('more')), 'and it is glad');
  home.leave('advanced', minutes(7.5));
  // Half of the fifteen minutes that were left then, so half of the rest of the way.
  near(due(), (1 + home.visit('advanced').path) / 2, 0.001);
  await page.refresh();
  await onTime(page);
  assert.deepEqual(page.wrong, []);
  await page.close();
  home.close();
  console.log('Fifteen minutes are one way of the sun; reload, second device, bridge and more time passed');
}

// The sun sets in the middle of something. She is let go at once, everything
// that is hers stays, and the next visit finds it.
async function sunset() {
  const stages = all(20),
    home = await household({ advanced: stages, beginner: all(12) });
  const scenes = {
    async present(page) {
      await goTo(page, 'advanced', stages, 'rose');
      await page.keyboard.press('KeyE');
      await page.until('holding', 'advanced.rose');
    },
    async swing(page) {
      // The present from the evening before finds its place first.
      if ((await page.state()).holding) {
        await page.walk(origin.advanced + 6, 0, 0.25);
        assert.equal((await page.state()).label, 'להניח');
        await page.keyboard.press('KeyE');
        await page.until('placed', '1');
      }
      await goTo(page, 'advanced', stages, 'swing');
      await page.keyboard.press('KeyE');
      await page.until('activity', 'swing');
    },
    async bridge(page) {
      await page.keyboard.press('KeyT');
      await page.until('bridge', 'open');
      await page.walk(30, 0, 0.6);
    },
    async air(page) {
      await page.keyboard.press('KeyF');
      await page.waitForTimeout(900);
    },
    async stars(page) {
      await goTo(page, 'advanced', stages, 'lookout');
      await page.keyboard.press('KeyE');
      await page.until('activity', 'scope');
    },
  };
  const chosen = process.env.DUSK?.split(',') ?? Object.keys(scenes);
  let kept = [];
  for (const name of chosen) {
    if (home.visit('advanced').ends < Date.now()) await home.allow('advanced');
    const page = await home.play(browser, 'advanced', small);
    // What she held when the sun set is in her hands again.
    if (kept.length) assert.equal((await page.state()).holding, kept[0].holder ? kept[0].id : '');
    await scenes[name](page);
    const mine = home.gifts();
    page.asked.length = 0;
    home.leave('advanced', 6500);
    await page.refresh();
    await page.until('hour', 'night');
    // From this moment nothing that she does has an effect.
    const at = await page.state();
    assert(await page.$eval('#ui', (ui) => ui.inert));
    // All at once, because the night is short.
    await Promise.all([
      ...['KeyE', 'KeyG', 'KeyT', 'KeyX', 'KeyF', 'KeyM', 'Space'].map((key) => page.keyboard.press(key)),
      page.keyboard.down('ArrowLeft'),
      page.mouse.click(200, 260),
    ]);
    await Promise.all([page.waitForTimeout(500), frames(page, 3)]);
    const then = await page.state();
    await page.keyboard.up('ArrowLeft');
    for (const k of ['x', 'z', 'pet', 'bridge', 'holding', 'placed']) assert.equal(then[k], at[k], name + ' ' + k);
    if (process.env.PHOTOS) await page.photo(out + '/visits-night-' + name + '.png');
    await bedtime(page, home, 'advanced');
    assert.deepEqual(writes(page), [enter], 'one question whether there is more, and nothing else');
    assert.deepEqual(home.gifts(), mine);
    assert.deepEqual(page.wrong, []);
    kept = mine;
    await page.close();
  }
  home.close();
  console.log('Sunset with a present, on the swing, the bridge, in the air and among the stars passed');
}

// Five minutes more arrive when it is almost dark: the night draws back.
async function dawn() {
  const home = await household({ advanced: all(12), beginner: all(1) }),
    page = await home.play(browser, 'advanced', small);
  home.leave('advanced', 30000);
  await page.refresh();
  await page.until('hour', 'evening');
  assert.equal((await sun(page)).late, 'true');
  await page.photo(out + '/visits-evening.png');
  home.leave('advanced', 1500);
  const told = page.waitForResponse((r) => r.url().endsWith('/api/game/enter'));
  await page.ask();
  // The sun has set, and there was nothing more for her when it did.
  await told;
  await home.allow('advanced');
  await page.ask();
  // It was a new visit already, and it begins only when somebody goes in.
  await page.until('activity', 'sleep');
  await page.until('hour', 'night');
  await page.waitForURL((url) => url.pathname === '/', { timeout: 40000 });
  await page.waitForSelector('.world-art:not(.asleep)[href]');
  assert.equal(await page.textContent('.world-time'), 'מחכות לך 5 דקות משחק');
  await page.close();
  // Earned while the last seconds run, they belong to this visit.
  const again = await home.play(browser, 'advanced', small);
  assert.equal(home.visit('advanced').ends - home.visit('advanced').since, minutes(5));
  // Every twenty seconds the page asks by itself. While it is deaf it does not
  // hear the answer, so it learns of new minutes when this scene wants it to.
  let deaf = false;
  await again.route('**/api/world?game=1', (route) => (deaf ? route.abort('failed') : route.continue()));
  home.leave('advanced', 9000);
  await again.ask();
  deaf = true;
  await home.allow('advanced');
  await again.until('hour', 'evening');
  deaf = false;
  await again.refresh();
  await again.until('hour', 'day');
  const { x } = await again.state();
  await again.step();
  await again.step();
  assert.notEqual((await again.state()).x, x);
  // The page has not heard of the last five minutes when the sun sets for it.
  // It asks once, and the world wakes again before it is dark.
  const night = async () => {
    home.leave('advanced', 5000);
    await again.ask();
    deaf = true;
    await home.allow('advanced');
  };
  await Promise.all([again.until('hour', 'night', 30000), night()]);
  await again.until('hour', 'day');
  deaf = false;
  assert.equal(await again.$eval('#ui', (ui) => ui.inert || ui.classList.contains('asleep')), false);
  await again.waitForFunction(() => document.getElementById('night').hidden);
  await again.waitForFunction(() => !document.querySelector('canvas').dataset.activity);
  const back = await again.state();
  await again.step('ArrowLeft');
  await again.step('ArrowLeft');
  assert.notEqual((await again.state()).x, back.x);
  assert.deepEqual([page.wrong, again.wrong], [[], []]);
  await again.close();
  home.close();
  console.log('Evening, time earned in the last seconds, and a night that draws back passed');
}

// Without a connection she plays on until the last known end. Then she waits
// under the stars, and the first answer takes her home.
async function away() {
  const home = await household({ advanced: all(12), beginner: all(0) }),
    context = await browser.newContext({ viewport: small.view }),
    within = { newPage: async () => context.newPage() };
  // Going in is slow once, and then it fails: she sees the world, but nobody
  // plays before the server has said yes.
  const page = await context.newPage(),
    place = () => page.evaluate(() => ({ ...document.querySelector('canvas').dataset })),
    began = Date.now();
  let tries = 0,
    granted = false,
    answer;
  const slow = new Promise((resolve) => (answer = resolve));
  await page.route('**/api/game/enter', async (route) => {
    if (++tries === 1) await slow;
    await (granted ? route.continue() : route.abort('failed'));
  });
  // When the words before the world go, and when they come back, by the clock of
  // the page: this computer may look later than that.
  await page.addInitScript(() => {
    window.words = [];
    addEventListener('DOMContentLoaded', () => {
      const state = document.getElementById('state');
      new MutationObserver(() => words.push([state.hidden, performance.now()])).observe(state, { attributeFilter: ['hidden'] });
    });
  });
  await page.goto(home.host + '/game/#key=' + home.keys.beginner);
  await page.waitForFunction(() => words.length && document.querySelector('canvas').dataset.x);
  const { x: start } = await place();
  await page.keyboard.down('ArrowRight');
  await Promise.all([page.waitForTimeout(500), frames(page, 3)]);
  await page.keyboard.up('ArrowRight');
  assert.deepEqual([(await place()).x, await page.isVisible('#ui')], [start, false]);
  await page.waitForSelector('#state:visible');
  const [gone, back] = await page.evaluate(() => words);
  assert(gone[0] && !back[0] && back[1] - gone[1] > 2900, 'first only the world, and words when it takes long: ' + [gone, back]);
  assert.equal(await page.textContent('#state p'), 'העולם מתעורר…');
  assert(!(await page.isVisible('#retry')));
  answer();
  await page.waitForSelector('#retry:visible');
  assert(!(await page.isVisible('#ui')));
  assert.equal(home.visit('beginner').since, null);
  const failed = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/api/game/enter'));
  await page.click('#retry');
  await failed;
  await page.waitForSelector('#retry:visible');
  assert(!(await page.isVisible('#ui')));
  assert.equal(home.visit('beginner').since, null);
  // It tries by itself too, every twenty seconds. Then the button goes just when
  // somebody reaches for it.
  granted = true;
  await Promise.race([page.click('#retry').catch(() => {}), page.waitForSelector('canvas[data-hour=day]')]);
  await page.waitForSelector('canvas[data-hour=day]');
  assert(!(await page.isVisible('#state')));
  assert(tries >= 3 && tries <= 3 + (Date.now() - began) / 20000, 'no more often than that: ' + tries);
  await page.close();

  const game = await home.play(within, 'advanced');
  await context.setOffline(true);
  const { x } = await game.state();
  await game.step();
  await game.step();
  assert.notEqual((await game.state()).x, x, 'she plays on');
  // The connection comes back for one answer, and her last seconds run out
  // without it.
  home.leave('advanced', 9000);
  const visit = home.visit('advanced'),
    heard = game.waitForResponse((r) => r.url().endsWith('/api/world?game=1'));
  await context.setOffline(false);
  await (await heard).finished();
  await context.setOffline(true);
  await game.until('hour', 'night');
  await game.waitForSelector('#again:visible', { timeout: 40000 });
  assert.equal(new URL(game.url()).pathname, '/game/');
  assert.match(await game.textContent('#night p'), /נחזור לשיעורי הבית/);
  await game.screenshot({ path: out + '/visits-offline.png' });
  await game.click('#again');
  await game.waitForTimeout(400);
  assert(await game.isVisible('#again'));
  await context.setOffline(false);
  await bedtime(game, home, 'advanced');
  assert.deepEqual(home.visit('advanced'), visit, 'a connection that comes and goes makes no time');
  assert.deepEqual(game.wrong, []);
  await context.close();
  home.close();
  console.log('A failed entry, and an end without a connection, passed');
}

// A page in the background does not begin, and a phone that slept through the
// end wakes up to a sleeping world.
async function hidden() {
  const home = await household({ advanced: all(2), beginner: all(2) }),
    page = await open(home, 'advanced', '/', small),
    hide = () => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      document.dispatchEvent(new Event('visibilitychange'));
    },
    show = () => {
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    };
  await page.waitForSelector('.world-art[href]');
  await page.addInitScript(() => Object.defineProperty(document, 'hidden', { configurable: true, value: true }));
  await page.click('.world-art');
  await page.waitForSelector('#state');
  await page.waitForTimeout(900);
  assert.deepEqual(page.asked.filter((r) => /game/.test(r)), [], 'she does not even look');
  // She puts the phone away again while the world is still on its way. It is
  // ready when she comes back, and not a second has passed.
  await page.evaluate(() => {
    const { fetch } = window;
    window.fetch = async (...ask) => {
      const answer = await fetch(...ask);
      window.fetch = fetch;
      Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      return answer;
    };
  });
  await page.evaluate(show);
  await page.waitForSelector('canvas[data-area=advanced]');
  await page.waitForTimeout(700);
  assert.deepEqual(writes(page), []);
  assert.equal(home.visit('advanced').since, null);
  await page.evaluate(show);
  await page.waitForSelector('canvas[data-hour=day]');
  assert.deepEqual(writes(page), [enter]);
  // Two minutes after the end, a new series is there. It waits for her: the
  // clock of the phone went on while the page slept.
  await page.evaluate(hide);
  const gone = home.visit('advanced').ends - Date.now() + minutes(2);
  home.leave('advanced', -minutes(2));
  await home.allow('advanced');
  await page.evaluate((ms) => {
    const now = Date.now;
    Date.now = () => now() + ms;
  }, gone);
  await page.evaluate(show);
  await page.waitForURL((url) => url.pathname === '/', { timeout: 40000 });
  await page.waitForSelector('.world-art:not(.asleep)[href]');
  assert.deepEqual(writes(page), [enter]);
  assert.deepEqual(page.wrong, []);
  await page.close();
  home.close();
  console.log('Nothing begins in the background, nor after a long sleep, passed');
}

// The folder for trying all of this without a server (family-preview.mjs): the
// same pages and the same Worker code, and a clock that can go faster.
async function preview() {
  const folder = out + '/family-preview',
    types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' };
  execFileSync(process.execPath, [fileURLToPath(new URL('./family-preview.mjs', import.meta.url)), folder]);
  const server = createServer((request, response) => {
    const path = folder + new URL(request.url, 'http://localhost').pathname.replace(/^\/deep\//, '/').replace(/\/$/, '/index.html');
    if (!existsSync(path)) return response.writeHead(404).end();
    response.writeHead(200, { 'Content-Type': types[extname(path)] }).end(readFileSync(path));
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const page = await browser.newPage({ viewport: { width: 1000, height: 640 } }),
    wrong = [],
    child = page.frameLocator('#childPage'),
    parent = page.frameLocator('#parentPage');
  page.on('pageerror', (e) => wrong.push(e.message));
  page.on('response', (r) => r.status() >= 400 && !r.url().endsWith('/favicon.ico') && wrong.push(r.status() + ' ' + new URL(r.url()).pathname));
  // Not at the root of its address, as wherever it will be put.
  await page.goto('http://127.0.0.1:' + server.address().port + '/deep/');
  await child.locator('.world-art.asleep svg').waitFor();
  for (const subject of ['english', 'reading', 'math']) {
    const button = parent.locator('.manual-progress[data-student=advanced][data-subject=' + subject + ']');
    await button.click();
    await parent.locator('.manual-progress:disabled').first().waitFor({ state: 'detached' });
  }
  await parent.locator('.game-light.lit[data-student=advanced]').waitFor();
  assert.equal(await parent.locator('.game-light.lit').count(), 1);
  await child.locator('.world-art[href]').click();
  await child.locator('canvas[data-hour=day]').waitFor({ timeout: 60000 });
  await parent.locator('.game-light.lit small:visible').waitFor();
  await page.click('#evening');
  await page.click('[data-group=speed][value="10"]');
  await child.locator('canvas[data-hour=evening]').waitFor();
  await page.screenshot({ path: out + '/visits-preview.png' });
  await child.locator('.world-art.asleep svg').waitFor({ timeout: 60000 });
  assert.equal(await parent.locator('.game-light.lit').count(), 0);
  assert.deepEqual(wrong, []);
  await page.close();
  server.closeAllConnections();
  server.close();
  console.log('The family preview, from three approvals to the night and home, passed');
}

const scenarios = { door, way, sunset, dawn, away, hidden, preview },
  chosen = (process.env.SCENES?.split(',') ?? Object.keys(scenarios)).map((name) => [name, scenarios[name]]);
let failed = 0;
await Promise.all(
  chosen.map(([name, run]) =>
    run().catch((error) => {
      failed++;
      console.error('FAILED', name, String(error.stack).replace(/[a-f0-9]{64}/g, '[redacted]').slice(0, 1100));
    }),
  ),
);
await browser.close();
process.exit(failed ? 1 : 0);
