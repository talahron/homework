// The second friend in the real page, against the real local server: she
// arrives while the game is open, the player switches between the two, and
// neither presents nor unlocks nor a visit get in the way. Also the layout of
// all buttons on small screens and the quiet version for reduced motion.
// Synthetic keys and an in-memory database for every scenario.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { signature } from '../../public/game/gestures.js';
import { freePoint } from '../../public/game/gift-rules.js';
import { origin } from '../../public/game/route.js';
import { silence } from '../voice-sample.mjs';
import { all, household, island, vantage } from './household.mjs';
import { frames } from './sparing.mjs';

const out = resolve(process.argv[2] || 'review');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || 'chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const reads = (page) => page.asked.filter((r) => r !== 'GET /api/world?game=1');
const visible = (page, id) => page.isVisible('#' + id);
// The drawings on the two buttons, once both have arrived.
async function pictures(page) {
  await page.waitForFunction(() => [...document.querySelectorAll('#pets img')].every((i) => i.complete && i.naturalWidth));
  return page.$$eval('#pets img', (all) => all.map((i) => i.src.split('/game/faces/')[1]));
}
// What is really on the screen in the middle of a button. A fine picture can
// still be hidden by a style rule.
async function tones(page, selector) {
  const shot = await page.locator(selector).screenshot();
  return page.evaluate(async (shot) => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(atob(shot), (c) => c.charCodeAt(0))])),
      { width: w, height: h } = image,
      paper = new OffscreenCanvas(w, h).getContext('2d'),
      seen = new Set();
    paper.drawImage(image, 0, 0);
    const px = paper.getImageData(w * 0.2, h * 0.2, w * 0.6, h * 0.5).data;
    let sum = 0;
    for (let i = 0; i < px.length; i += 4) {
      sum += px[i];
      seen.add((px[i] >> 4) * 256 + (px[i + 1] >> 4) * 16 + (px[i + 2] >> 4));
    }
    return { sum, tones: seen.size };
  }, shot.toString('base64'));
}
const spot = (child, stages, id) => island(child, stages).spots.find((s) => s.id === id);
async function goTo(page, child, stages, id) {
  const land = island(child, stages),
    s = land.spots.find((q) => q.id === id),
    at = vantage(child, land, s);
  if (at.inside) await page.walk(undefined, s.floor ? -2.62 : -2.4, 0.2);
  await page.walk(origin[child] + at.x, undefined, 0.14);
  await page.walk(origin[child] + at.x, at.z, 0.14);
  await page.until('item', id);
}

// Math 10 → 20 while the page stays open. English and reading are behind.
async function arrival() {
  const stages = { math: 10, english: 4, reading: 3 },
    home = await household({ advanced: stages, beginner: all(1) }),
    page = await home.play(browser, 'advanced', { view: { width: 640, height: 420 } });
  const grow = async (n) => {
    await home.award('advanced', { math: n });
    await page.refresh();
  };
  assert(!(await visible(page, 'pets')), 'one friend needs no buttons');
  const start = await page.state();
  await grow(1);
  // An egg is not somebody to play with yet, but it answers a hand.
  assert(!(await visible(page, 'pets')));
  await page.keyboard.press('KeyX');
  assert.equal((await page.state()).pet, 'dragon');
  assert.deepEqual([(await page.state()).x, (await page.state()).z], [start.x, start.z], 'nobody is moved by an unlock');
  await page.walk(1, -0.2);
  await page.until('item', 'secondEgg');
  assert.equal((await page.state()).label, 'ללטף');
  await page.keyboard.press('KeyE');
  await page.until('activity', 'touch');
  await page.photo(out + '/family-egg.png');
  await page.until('activity', '');
  await grow(1);
  await page.waitForSelector('#pets:visible');
  assert.match((await page.state()).toast, /נולדה/);
  assert.deepEqual(await pictures(page), ['dragon.svg', 'phoenix-12.svg']);
  const faces = [await tones(page, '#pet0'), await tones(page, '#pet1')];
  assert(faces.every((f) => f.tones > 25) && faces[0].sum !== faces[1].sum, 'two different faces ' + JSON.stringify(faces));
  await page.photo(out + '/family-hatched.png');
  const before = await page.state();
  await page.click('#pet1');
  await page.until('pet', 'phoenix');
  assert.equal((await page.state()).area, before.area);
  assert.equal(await page.getAttribute('#pet1', 'aria-pressed'), 'true');
  assert.equal(await page.getAttribute('#pet0', 'aria-pressed'), 'false');
  assert(!(await visible(page, 'flight')), 'a chick cannot fly yet');
  let now = 12;
  for (const n of [12, 14, 16, 17, 18, 19, 20]) {
    if (n > now) await grow(n - now);
    now = n;
    assert.equal((await page.state()).pet, 'phoenix', 'she stays in the lead while she grows');
    assert.deepEqual(await pictures(page), ['dragon.svg', 'phoenix-' + n + '.svg']);
    assert.equal(await visible(page, 'flight'), n >= 17, 'flight at ' + n);
    await page.keyboard.press('KeyM');
    await page.waitForFunction((names) => names.includes(document.querySelector('canvas').dataset.activity), signature(n).moves);
    if (n === 20) {
      await page.waitForTimeout(1500);
      await page.photo(out + '/family-celebration.png');
    }
    await page.step();
    await page.until('activity', '');
  }
  // Her friend has made room for the show.
  const star = await page.state();
  await page.keyboard.press('KeyX');
  await page.until('pet', 'dragon');
  const guest = await page.state();
  await page.keyboard.press('KeyX');
  await page.until('pet', 'phoenix');
  assert(Math.abs(guest.x - star.x) > 2.6, 'the dragon stands beside her, not before her: ' + [guest.x, guest.z, star.x, star.z]);
  // Something for two, whoever leads.
  for (const lead of ['phoenix', 'dragon']) {
    if ((await page.state()).pet !== lead) {
      await page.click('#pet0');
      await page.until('pet', lead);
    }
    const other = await page.state();
    assert.equal(other.pet, lead);
    // The one who waits is where the player left her; walk up to her.
    await page.keyboard.press('KeyX');
    await page.waitForFunction((k) => document.querySelector('canvas').dataset.pet !== k, lead);
    const friend = await page.state();
    await page.keyboard.press('KeyX');
    await page.until('pet', lead);
    await page.walk(+friend.x + (lead === 'dragon' ? 3.4 : -2.6), +friend.z + 0.2, 0.3);
    await page.until('item', 'friend');
    const { picks } = await page.state();
    assert.equal(picks.length, 3, 'high five, hug or dance');
    await page.click('#pick' + (lead === 'dragon' ? 2 : 0));
    await page.until('activity', lead === 'dragon' ? 'duet' : 'highfive');
    await page.photo(out + '/family-together-' + lead + '.png');
    await page.until('activity', '');
  }
  assert(await visible(page, 'flight'), 'the first friend still flies');
  assert.deepEqual(reads(page), [], 'nothing but reading the world');
  assert.deepEqual(page.wrong, []);
  assert.deepEqual(home.gifts(), []);
  await page.close();
  home.close();
  console.log('Egg, hatching, two pictures that grow with her, a signature at every stage and play for two passed');
}

// A present changes hands and lands while the player keeps switching.
async function present() {
  const stages = { math: 15, english: 0, reading: 12 },
    home = await household({ beginner: stages, advanced: all(2) }),
    page = await home.play(browser, 'beginner', { view: { width: 640, height: 420 } }),
    c = origin.beginner,
    study = JSON.stringify(home.study()),
    writes = () => page.asked.filter((r) => r.startsWith('POST'));
  const s = spot('beginner', stages, 'rose');
  await page.walk(c + s.x, s.z - 0.85, 0.2);
  await page.waitForSelector('#action[data-current=gift]');
  await page.keyboard.press('KeyE');
  await page.until('holding', 'beginner.rose');
  await page.keyboard.press('KeyX');
  await page.until('pet', 'rabbit');
  assert.equal((await page.state()).holding, 'beginner.rose', 'the girl holds it, whoever she leads');
  // Slow network: put it down, and switch twice before the answer arrives.
  await page.route('**/api/game/gift', async (r) => {
    await new Promise((ok) => setTimeout(ok, 1500));
    await r.continue();
  });
  const place = [6, 1];
  assert(freePoint([], 'beginner', ...place));
  await page.walk(c + place[0], place[1] - 1, 0.25);
  assert.equal((await page.state()).label, 'להניח');
  await page.keyboard.press('KeyE');
  await page.keyboard.press('KeyX');
  await page.until('pet', 'cat');
  await page.keyboard.press('KeyX');
  await page.until('pet', 'rabbit');
  await page.until('holding', '');
  await page.until('placed', '1');
  assert.equal(writes().length, 2, 'one write to make it and one to put it down');
  let [row] = home.gifts();
  assert.equal(home.gifts().length, 1);
  assert(row.creator === 'beginner' && row.source === 'rose' && row.island === 'beginner' && row.version === 2 && row.holder === null, JSON.stringify(row));
  // New ground, a new friend's stage, a new home: the present stays put.
  const where = [row.x, row.z];
  await home.award('beginner', { math: 5, english: 20, reading: 8 });
  await page.refresh();
  await page.waitForTimeout(500);
  assert.deepEqual([(await page.state()).placed, (await page.state()).pet], ['1', 'rabbit']);
  [row] = home.gifts();
  assert.deepEqual([row.x, row.z, row.version], [...where, 2]);
  await page.photo(out + '/family-present.png');
  // And either friend can pick it up again.
  await page.walk(c + row.x, row.z - 1.05, 0.2);
  await page.keyboard.press('KeyE');
  await page.until('holding', 'beginner.rose');
  assert.equal(writes().length, 3);
  // Nothing else in the database has moved, except the awards themselves.
  const tables = (text) => JSON.parse(text).filter(([name]) => !['world_manual_progress', 'parent_commands'].includes(name));
  assert.deepEqual(tables(JSON.stringify(home.study())), tables(study));
  assert.deepEqual(page.wrong, []);
  await page.close();
  home.close();
  console.log('A present survives switching in the middle of a slow write, and every unlock');
}

// Unlocks that arrive in the middle of something.
async function unlocks() {
  const home = await household({ advanced: { math: 16, english: 14, reading: 13 }, beginner: all(3) }),
    page = await home.play(browser, 'advanced', { view: { width: 640, height: 420 } }),
    c = 0;
  let stages = { math: 16, english: 14, reading: 13 };
  await page.keyboard.press('KeyX');
  await page.until('pet', 'phoenix');
  await page.walk(c - 10.4, -3, 0.3);
  await page.keyboard.press('KeyQ');
  await page.until('floor', '1');
  await goTo(page, 'advanced', stages, 'smallBed');
  await page.keyboard.press('KeyE');
  await page.until('activity', 'sleep');
  // A bathroom on the floor above does not wake her.
  const asleep = await page.state();
  await home.award('advanced', { english: 1 });
  await page.refresh();
  assert.deepEqual([(await page.state()).activity, (await page.state()).x], ['sleep', asleep.x]);
  // Her own room does, because the bed has moved there.
  await home.award('advanced', { english: 1 });
  await page.refresh();
  await page.until('activity', '');
  assert.equal((await page.state()).floor, '1', 'she is still on the same floor');
  stages = { ...stages, english: 16 };
  await page.keyboard.press('KeyQ');
  await page.until('floor', '2');
  assert(await visible(page, 'floor'));
  // From the bathroom through the doorway into the private bedroom.
  const { wall } = island('advanced', stages).house.plan[2];
  await page.walk(c - 13, -2.62, 0.2);
  assert(+(await page.state()).x < wall.x);
  await goTo(page, 'advanced', stages, 'smallBed');
  assert(+(await page.state()).x > wall.x, 'she is in her own room');
  await page.keyboard.press('KeyE');
  await page.until('activity', 'sleep');
  await page.photo(out + '/family-own-room.png');
  // Switching while she sleeps: she sleeps on, and is found so later.
  await page.keyboard.press('KeyX');
  await page.until('pet', 'dragon');
  assert.equal((await page.state()).activity, '');
  await page.waitForTimeout(600);
  await page.keyboard.press('KeyX');
  await page.until('pet', 'phoenix');
  await page.until('activity', 'sleep');
  assert.equal((await page.state()).floor, '2');
  await page.keyboard.press('KeyE');
  await page.until('activity', '');
  await page.keyboard.press('KeyQ');
  await page.until('floor', '1');
  await page.keyboard.press('KeyR');
  await page.until('floor', '0');
  // Swimming goes on when the pond opens into a lagoon.
  const pond = spot('advanced', stages, 'pond');
  await page.walk(undefined, 1.5, 0.4);
  await page.walk(pond.x, undefined, 0.4);
  await page.walk(pond.x, pond.z, 0.4);
  await page.until('item', 'pond');
  await page.keyboard.press('KeyE');
  await page.until('activity', 'swim');
  await home.award('advanced', { reading: 1 });
  await page.refresh();
  assert.equal((await page.state()).activity, 'swim');
  assert.deepEqual(page.wrong, []);
  assert.deepEqual(reads(page), []);
  await page.close();
  home.close();
  console.log('Unlocks during sleep and swimming, the private bedroom and switching while asleep passed');
}

// Over the bridge with the second friend, to a sister who is further on.
async function visit() {
  const home = await household({ beginner: all(16), advanced: all(20) }),
    page = await home.play(browser, 'beginner', { view: { width: 640, height: 420 } });
  await page.keyboard.press('KeyX');
  await page.until('pet', 'rabbit');
  await page.keyboard.press('KeyT');
  await page.until('bridge', 'open');
  await page.photo(out + '/family-four.png');
  await page.walk(undefined, 0, 0.3);
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => document.querySelector('canvas').dataset.area === 'advanced', null, { timeout: 40000 });
  await page.waitForFunction(() => +document.querySelector('canvas').dataset.x < 7.5, null, { timeout: 20000 });
  await page.keyboard.up('ArrowLeft');
  assert.equal((await page.state()).pet, 'rabbit');
  // Both of the sister's friends are there to be greeted.
  for (const [id, x] of [['visitor', 4.4], ['visitor2', -1.9]]) {
    await page.walk(x, -0.2, 0.2);
    await page.until('item', id);
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => document.getElementById('toast').textContent.includes('שלום'));
    await page.waitForTimeout(700);
    await page.photo(out + '/family-' + id + '.png');
  }
  // Her things can be used, her presents and progress are not touched.
  await goTo(page, 'advanced', all(20), 'raisedBed');
  await page.keyboard.press('KeyE');
  await page.until('activity', 'tend');
  await page.step('ArrowUp');
  // The other friend stayed at home, and the player can be with her at once.
  await page.keyboard.press('KeyX');
  await page.until('pet', 'cat');
  await page.until('area', 'beginner');
  assert.deepEqual(reads(page), []);
  assert.deepEqual(page.wrong, []);
  await page.close();
  home.close();
  console.log('A visit with the second friend, both sisters’ friends greeted, passed');
}

// Every button on every small screen: inside it, big enough, named and apart.
async function screens() {
  // One stage further the wand stands there too.
  const home = await household({ beginner: all(21), advanced: all(20) }),
    // Her sister's bubble waits all the time, and shows her the way to it.
    way = await home.enter('advanced').then(() => home.voice('advanced', 'POST', 'a1b2c3d4-0000-4000-8000-000000000001', silence(5))),
    page = await home.play(browser, 'beginner', { view: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }),
    sizes = [[320, 568], [360, 740], [390, 844], [430, 932], [568, 320], [740, 360], [844, 390], [700, 600], [768, 1024], [1280, 720]];
  assert.equal(way.status, 200);
  await page.waitForFunction(() => parseInt(document.querySelector('canvas').dataset.sign) < 60);
  let led = 0;
  const look = async (name, hint = '') => {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(120);
      // The game has seen the new size, and has told where the bubble is now.
      await frames(page, 3);
      const faults = await page.evaluate((hint) => {
        document.getElementById('hint').textContent = hint;
        const wrong = [],
          // The small map, the sun and the first advice take no touch, but they
          // may not lie on a button either.
          still = ['map', 'sun', 'hint'],
          seen = [...document.querySelectorAll('#ui button, #joystick, #map, #sun, #hint')].filter((b) => b.checkVisibility()).map((b) => [b, b.getBoundingClientRect()]);
        for (const [b, r] of seen) {
          if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) wrong.push(b.id + ' leaves the screen');
          if (!still.includes(b.id)) {
            // They are small to look at. A finger that lands 20 pixels beside
            // the middle still has to press this one and no other.
            for (const [x, y] of [[0, 0], [-20, 0], [20, 0], [0, -20], [0, 20]])
              if (document.elementFromPoint((r.left + r.right) / 2 + x, (r.top + r.bottom) / 2 + y) !== b) wrong.push(b.id + ' (' + Math.round(r.width) + '×' + Math.round(r.height) + ') misses a finger at ' + [x, y]);
            if (r.width < 33 || r.height < 33) wrong.push(b.id + ' is too small to see');
            if (!(b.getAttribute('aria-label') || b.textContent.trim())) wrong.push(b.id + ' has no name');
          }
          for (const [q, s] of seen) {
            if (b.id >= q.id) continue;
            // Round buttons: corners may meet, the circles may not.
            const gap = Math.hypot((r.left + r.right - s.left - s.right) / 2, (r.top + r.bottom - s.top - s.bottom) / 2);
            const over = Math.min(r.right, s.right) - Math.max(r.left, s.left) > 1 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 1;
            const round = Math.abs(r.width - r.height) < 2 && Math.abs(s.width - s.height) < 2;
            if (over && (!round || gap < (r.width + s.width) / 2)) wrong.push(b.id + ' covers ' + q.id);
          }
        }
        // The bubble that shows the way is no button. It lies on none of them.
        const sign = (document.querySelector('canvas').dataset.sign || '').split(',').filter(Boolean).map(Number),
          [x, y, r] = sign;
        if (sign.length && (x - r < 0 || y - r < 0 || x + r > innerWidth || y + r > innerHeight)) wrong.push('the bubble leaves the screen at ' + sign);
        if (sign.length) for (const [b, s] of seen) if (Math.hypot(Math.max(s.left - x, 0, x - s.right), Math.max(s.top - y, 0, y - s.bottom)) < r) wrong.push('the bubble covers ' + b.id + ' at ' + sign);
        return { wrong, led: sign.length, seen: seen.map(([b]) => b.id) };
      }, hint);
      led += !!faults.led;
      assert.deepEqual(faults.wrong, [], name + ' at ' + width + '×' + height + ' ' + faults.seen);
      assert(faults.seen.includes('wand'), 'the wand is there to be looked at');
      if (process.env.PHOTOS) await page.photo(`${out}/screen-${name}-${width}x${height}.png`);
      look.most = Math.max(look.most ?? 0, faults.seen.length);
    }
    await page.setViewportSize({ width: 844, height: 390 });
  };
  const c = origin.beginner;
  await look('outside', 'חצים להליכה · גרירה לסיבוב · רווח לפעולה · נגיעה בתמונה מחליפה דמות');
  await page.walk(c - 10.4, -3, 0.3);
  await goTo(page, 'beginner', all(20), 'fridge');
  assert.equal((await page.state()).picks.length, 4);
  await look('choices');
  await page.keyboard.press('KeyQ');
  await page.until('floor', '1');
  await look('middle floor');
  await page.keyboard.press('KeyQ');
  await page.until('floor', '2');
  await goTo(page, 'beginner', all(20), 'vanity');
  assert.equal((await page.state()).picks.length, 4);
  await look('dressing table');
  await page.keyboard.press('KeyT');
  await page.until('bridge', 'open');
  await look('open bridge');
  assert(look.most >= 12);
  assert(led >= 30, 'the bubble was to be seen only ' + led + ' times');
  assert.deepEqual(page.wrong, []);
  await page.close();
  home.close();
  console.log('Buttons are inside, apart, named and easy to hit on', sizes.length, 'screens in five situations');
}

// The same things without swaying, spinning or flying sparks.
async function quiet() {
  const home = await household({ advanced: all(20), beginner: all(4) }),
    page = await home.play(browser, 'advanced', { view: { width: 640, height: 420 }, reducedMotion: 'reduce' });
  await page.click('#pet1');
  await page.until('pet', 'phoenix');
  await page.keyboard.press('KeyM');
  await page.until('activity', 'celebrate');
  await page.photo(out + '/family-quiet.png');
  await page.until('activity', '');
  for (const id of ['wonderTree', 'swing']) {
    await goTo(page, 'advanced', all(20), id);
    await page.keyboard.press('KeyE');
    await page.until('activity', spot('advanced', all(20), id).kind);
    await page.waitForTimeout(500);
    await page.step();
    await page.until('activity', '');
  }
  // She waits exactly where she was left, and does nothing by herself.
  const at = await page.state();
  await page.keyboard.press('KeyX');
  await page.until('pet', 'dragon');
  await page.waitForTimeout(1500);
  await page.keyboard.press('KeyX');
  await page.until('pet', 'phoenix');
  assert.deepEqual([(await page.state()).x, (await page.state()).z], [at.x, at.z]);
  assert.deepEqual(reads(page), []);
  assert.deepEqual(page.wrong, []);
  await page.close();
  home.close();
  console.log('Reduced motion: celebration, tree, swing and a friend who waits quietly passed');
}

const scenarios = { arrival, present, unlocks, visit, screens, quiet },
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
