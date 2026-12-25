// The forty abilities of Chapter Three in the real page, against the real local
// server: the wand and its fan, every show from the tap to its end, and
// everything that may come in between. After each scene the graphics card holds
// what it held before, and the server was asked for nothing but the world.
//   SCENES=rules,fan … only some of them
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { abilities, abilityName } from '../../public/abilities.js';
import { abilityStages } from '../../public/progression.js';
import { origin, walkX } from '../../public/game/route.js';
import { scores as cat } from '../../public/game/spells-cat.js';
import { scores as dragon } from '../../public/game/spells-dragon.js';
import { scores as phoenix } from '../../public/game/spells-phoenix.js';
import { scores as rabbit } from '../../public/game/spells-rabbit.js';
import { silence } from '../voice-sample.mjs';
import { all, household } from './household.mjs';
import { mishap } from './mishap.mjs';
import { frames } from './sparing.mjs';

const out = resolve(process.argv[2] || 'review');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || 'chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'],
});
const books = { dragon, phoenix, cat, rabbit },
  phone = { width: 390, height: 844 };

// Counts what the graphics card holds, and every sound that begins.
const counting = () => {
  const held = (window.held = { buffers: 0, textures: 0 });
  window.sounds = { tones: 0, files: 0, ended: 0 };
  const wrap = (proto, name, fn) => {
    const original = proto[name];
    proto[name] = function (...args) {
      fn();
      return original.apply(this, args);
    };
  };
  for (const { prototype } of [WebGLRenderingContext, WebGL2RenderingContext]) {
    wrap(prototype, 'createBuffer', () => held.buffers++);
    wrap(prototype, 'deleteBuffer', () => held.buffers--);
    wrap(prototype, 'createTexture', () => held.textures++);
    wrap(prototype, 'deleteTexture', () => held.textures--);
  }
  wrap(OscillatorNode.prototype, 'start', () => window.sounds.tones++);
  const { start, stop } = AudioBufferSourceNode.prototype;
  // The clock of the game (play.js): a picture that comes late counts for no
  // more than this, so on a busy computer everything takes longer.
  window.played = 0;
  let last = 0;
  requestAnimationFrame(function tick(now) {
    requestAnimationFrame(tick);
    const delta = (now - last) / 1000;
    if (document.hidden) last = 0;
    else if (!last || delta >= 1 / 46) {
      if (last) window.played += Math.min(0.085, delta);
      last = now;
    }
  });
  // Every line that she is told, from the moment it appears. It is gone after a
  // few seconds, and a busy computer may look too late.
  window.lines = [];
  addEventListener('DOMContentLoaded', () => {
    const toast = document.getElementById('toast');
    if (toast) new MutationObserver(() => toast.textContent && window.lines.push(toast.textContent)).observe(toast, { childList: true });
  });
  // The wind and the water of the game are loops of noise; a voice is not.
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (!this.loop) window.sounds.files++;
    return start.apply(this, args);
  };
  AudioBufferSourceNode.prototype.stop = function (...args) {
    if (!this.loop) window.sounds.ended++;
    return stop.apply(this, args);
  };
};
const chapter = ['abilities', 'fan', 'lightwork', 'spells', 'spells-cat', 'spells-dragon', 'spells-phoenix', 'spells-rabbit', 'voices'];

// A family and its pages. `end` looks whether all is in order.
async function family(stages, options) {
  const home = await household(stages, options),
    pages = [],
    gifts = JSON.stringify(home.gifts());
  let study = home.study();
  async function girl(name, { init, ...context } = {}) {
    const page = await home.play(
      {
        async newPage(settings) {
          const page = await browser.newPage(settings);
          await page.addInitScript(counting);
          if (init) await init(page);
          return page;
        },
      },
      name,
      { view: phone, ...context },
    );
    pages.push(page);
    page.setDefaultTimeout(90000);
    const { until } = page,
      patient = (key, value, timeout = 90000) => until(key, value, timeout),
      // She is told this, or has been since the last line that was waited for.
      told = (text) =>
        page.waitForFunction((text) => {
          const at = window.lines.indexOf(text);
          return at >= 0 && window.lines.splice(0, at + 1);
        }, text),
      // The files of this chapter that have arrived.
      parts = () =>
        page.evaluate((chapter) => [...new Set(performance.getEntriesByType('resource').map((r) => r.name.split('/').pop().replace(/\.(js|css)$/, '')))].filter((name) => chapter.includes(name)).sort(), chapter),
      held = () => page.evaluate(() => ({ ...window.held })),
      sounds = () => page.evaluate(() => ({ ...window.sounds })),
      wand = () => page.isVisible('#wand'),
      // How long she has played, in seconds of the game, and so much longer.
      played = () => page.evaluate(() => window.played),
      live = async (seconds) => page.waitForFunction((end) => window.played >= end, (await played()) + seconds);
    // The fan, and what is on both of its pages.
    async function open() {
      await page.click('#wand');
      await page.waitForSelector('#fan:not([hidden]) .blade');
    }
    const blades = () => page.$$eval('#fan .blade', (list) => list.map((g) => [+g.dataset.stage, g.getAttribute('aria-label')]));
    async function choose(stage) {
      if (!(await page.$('#fan:not([hidden]) .blade'))) await open();
      const blade = '#fan [data-stage="' + stage + '"]';
      if (!(await page.$(blade))) await page.click('#fan [data-act=more]');
      await page.click(blade);
    }
    async function cast(stage) {
      await choose(stage);
      await patient('activity', 'spell');
    }
    // Until the last light has faded, a moment after she is free again.
    const over = async () => {
      await patient('activity', '');
      await live(0.45);
    };
    const lead = async (kind, second = Number(['phoenix', 'rabbit'].includes(kind))) => {
      await page.click('#pet' + second);
      await patient('pet', kind);
    };
    return Object.assign(page, { until: patient, told, parts, held, sounds, wand, played, live, open, blades, choose, cast, over, lead });
  }
  // What only a parent does on purpose.
  async function grown(act) {
    assert.deepEqual(home.study(), study);
    await act();
    study = home.study();
  }
  async function end() {
    assert.deepEqual(home.study(), study, 'homework and progress are untouched');
    assert.equal(JSON.stringify(home.gifts()), gifts, 'and so are the presents');
    for (const page of pages) {
      assert.deepEqual(page.wrong, []);
      // The world, again and again, and nothing else.
      assert.deepEqual(page.asked.filter((r) => r !== 'GET /api/world?game=1'), []);
      if (!page.isClosed()) await page.close();
    }
    home.close();
  }
  return { home, girl, grown, end };
}
// The names of what she can do at a shared stage.
const learned = (girl, second, shared) => abilityStages(shared, second).map((n) => [n, abilityName(girl, n)]);

// All ten of one companion, each from the tap to its own end, in the order of
// their stages. Then the longest one is cut short a few times.
const ten = (girl, kind) => async () => {
  const second = Number(kind === 'phoenix' || kind === 'rabbit'),
    { girl: enter, end } = await family({ [girl]: all(40) }),
    page = await enter(girl);
  if (second) await page.lead(kind);
  assert.deepEqual(await page.parts(), [], 'nothing of the chapter is there before the first touch');
  await page.open();
  assert.deepEqual(await page.parts(), chapter.filter((name) => !name.startsWith('spells-') || name === 'spells-' + kind), 'and then only her own book');
  // Two pages of five, and each ability once.
  const first = await page.blades();
  await page.click('#fan [data-act=more]');
  const both = [...first, ...(await page.blades())];
  assert.deepEqual([first.length, both], [5, learned(girl, second, 40)]);
  await page.keyboard.press('Escape');
  // What is sent to the card once and stays: the whole island, her voice, and
  // the light behind her in flight.
  await page.click('#camera');
  await page.live(1.5);
  await page.click('#camera');
  await page.cast(second + 21);
  await page.over();
  await page.click('#flight');
  await page.step('ArrowRight');
  await page.live(0.7);
  await page.click('#flight');
  await page.live(1.5);
  const before = await page.held();
  for (const stage of abilityStages(40, second)) {
    const row = books[kind][stage],
      sounds = await page.sounds(),
      asked = page.asked.length;
    await page.cast(stage);
    const started = await page.played(),
      now = await page.state();
    assert.deepEqual([now.pet, now.label, await page.wand()], [kind, 'לסיים', false], kind + ' ' + stage);
    // Her most beautiful moment, about.
    await page.live(row.still + 0.3);
    if ((await page.state()).activity === 'spell') await page.photo(out + '/ability-' + girl + '-' + stage + '.png');
    await page.over();
    const took = (await page.played()) - started;
    assert(took < (row.seconds ?? 5) + 3.5, kind + ' ' + stage + ' ends by itself: ' + took);
    assert.deepEqual(await page.held(), before, kind + ' ' + stage + ' gives everything back');
    // Its music was heard, and nobody but the world was asked.
    if (row.voice) assert.equal((await page.sounds()).files, sounds.files + 1, kind + ' ' + stage + ' plays its bundled voice once');
    else assert((await page.sounds()).tones > sounds.tones, kind + ' ' + stage + ' has music');
    assert(page.asked.slice(asked).every((r) => r === 'GET /api/world?game=1'));
    await page.waitForFunction(() => !document.getElementById('wand').hidden);
  }
  // Again and again, from the first picture on or only for a moment.
  const last = Math.max(...abilityStages(40, second));
  for (const wait of [0, 200, 1500, 3500]) {
    await page.cast(last);
    await page.waitForTimeout(wait);
    await page.keyboard.press('KeyE');
    await page.over();
    assert.deepEqual(await page.held(), before, 'cut short after ' + wait);
  }
  await end();
  console.log('All ten of the ' + kind + ', to their end and cut short, passed');
};

// Who has the wand, and when: all three subjects together, one companion after
// the other, and never from one subject alone.
async function rules() {
  const stages = { advanced: { math: 24, reading: 22, english: 20 }, beginner: all(20) },
    { home, girl, grown, end } = await family(stages),
    [page, sister] = await Promise.all([girl('advanced'), girl('beginner')]);
  // The wand follows with the next picture, however long that takes.
  const shines = () => frames(page, 2).then(() => page.evaluate(() => document.getElementById('wand').classList.contains('new')));
  assert.deepEqual([await page.wand(), await sister.wand()], [false, false]);
  await page.keyboard.press('KeyC');
  await frames(page, 6);
  assert.deepEqual([await page.parts(), await page.$('#fan')], [[], null], 'neither the button nor the key');
  // A subject that is far ahead changes nothing.
  await grown(() => home.award('advanced', { math: 6 }));
  await page.refresh();
  assert.equal(await page.wand(), false);
  // The third subject arrives: the dragon learns the first one, while she plays.
  await grown(() => home.award('advanced', { english: 1 }));
  await page.refresh();
  await page.told('קסם חדש מחכה במטה');
  assert.equal(await page.wand(), true);
  assert.match(await page.getAttribute('#wand', 'class'), /new/);
  assert.equal(await page.getAttribute('#wand', 'aria-expanded'), 'false');
  await page.open();
  assert.equal(await page.getAttribute('#wand', 'aria-expanded'), 'true');
  assert.deepEqual(await page.blades(), [[21, 'קול הדרקונית']]);
  assert.equal(await page.$('#fan [data-act=more]'), null, 'one page is enough');
  assert.equal(await shines(), false);
  // A blade that says something else teaches her nothing.
  await page.$eval('#fan .blade', (g) => (g.dataset.stage = '39'));
  await page.click('#fan .blade');
  await page.waitForTimeout(700);
  assert.equal((await page.state()).activity, '', 'what she has not learned she cannot do');
  assert.equal(await page.getAttribute('#wand', 'aria-expanded'), 'false');
  // Her friend has not learned anything yet.
  await page.lead('phoenix');
  assert.equal(await page.wand(), false);
  await grown(() => home.award('advanced', { english: 1 }));
  await page.refresh();
  await page.told('קסם חדש מחכה במטה');
  await page.open();
  assert.deepEqual(await page.blades(), [[22, 'קול הפניקס']]);
  await page.keyboard.press('Escape');
  // The next one is for the dragon again. She is told whose it is, and the wand
  // shines in the right hands.
  await grown(() => home.award('advanced', { english: 1, reading: 1 }));
  await page.refresh();
  await page.told('קסם חדש לדרקונית! נגעי בתמונה שלה');
  assert.deepEqual([await page.wand(), await shines()], [true, false]);
  await page.lead('dragon');
  await page.waitForFunction(() => document.getElementById('wand').classList.contains('new'));
  await page.open();
  assert.deepEqual([await page.blades(), await shines()], [[[21, 'קול הדרקונית'], [23, 'מכחול הזנב']], false]);
  // Whoever comes back later has everything that was earned, and no news.
  const back = async () => {
    await page.reload();
    await page.waitForSelector('canvas[data-area=advanced][data-hour]');
    await page.waitForFunction(() => !document.getElementById('wand').hidden);
  };
  await back();
  assert.equal(await shines(), false);
  // Most of it is earned while the game is closed. The wand tells her when she
  // comes, and again until she has looked.
  await grown(() => home.award('advanced', { english: 1, reading: 1 }));
  for (let i = 0; i < 2; i++) {
    await back();
    await page.told('קסם חדש לפניקסית! נגעי בתמונה שלה');
    assert.equal(await shines(), false, 'the dragon has nothing new');
  }
  await page.lead('phoenix');
  await page.waitForFunction(() => document.getElementById('wand').classList.contains('new'));
  await page.open();
  assert.deepEqual(await page.blades(), learned('advanced', 1, 24));
  await page.keyboard.press('Escape');
  await back();
  await page.lead('phoenix');
  assert.equal(await shines(), false, 'she has seen it');
  await page.lead('dragon');
  // Much at once is there at once, up to 40 and not beyond.
  await grown(() => home.award('advanced', { math: 20, english: 24, reading: 25 }));
  await page.refresh();
  await page.told('קסמים חדשים מחכים במטה');
  await page.open();
  const first = await page.blades();
  await page.click('#fan [data-act=more]');
  assert.deepEqual([...first, ...(await page.blades())], learned('advanced', 0, 40));
  // All that time her sister had none, and nothing of it was loaded for her.
  await sister.refresh();
  await sister.lead('rabbit');
  assert.deepEqual([await sister.wand(), await sister.parts()], [false, []]);
  await end();
  console.log('The rule of the three subjects, uneven progress and what is locked, passed');
}

// The fan on small and large screens, with a finger and with the keys.
async function fan() {
  const { home, girl, end } = await family({ beginner: all(40), advanced: all(20) });
  // Her sister's bubble waits, and shows her the way to it.
  await home.enter('advanced');
  assert.equal((await home.voice('advanced', 'POST', 'a1b2c3d4-0000-4000-8000-000000000001', silence(5))).status, 200);
  const page = await girl('beginner'),
    led = (yes) => page.waitForFunction((yes) => !!document.querySelector('canvas').dataset.sign === yes, yes),
    // The fan has unfolded.
    still = async () => {
      await frames(page, 2);
      await page.evaluate(() => Promise.all(document.querySelector('#fan svg').getAnimations().map((a) => a.finished)));
    };
  await led(true);
  await page.open();
  // The bubble makes room for the fan, and is back when that is closed.
  await led(false);
  for (const [width, height] of [[320, 568], [360, 640], [390, 844], [568, 320], [640, 360], [1024, 768]]) {
    await page.setViewportSize({ width, height });
    for (const side of [1, 2]) {
      await still();
      const found = await page.evaluate(() => {
        const svg = document.querySelector('#fan svg');
        return [...svg.querySelectorAll('[role=menuitem]')].map((g) => {
          const { left, right, top, bottom } = g.getBoundingClientRect(),
            pane = g.querySelector('.pane'),
            label = g.querySelector('text'),
            at = (x, y) => pane.isPointInFill(new DOMPoint(x, y));
          let inside = true;
          for (const line of label?.children ?? [])
            for (let i = 0; i < line.getNumberOfChars(); i++) {
              const box = line.getExtentOfChar(i);
              // The letters themselves, without the air above and below them.
              for (const x of [box.x + 0.5, box.x + box.width - 0.5]) for (const y of [box.y + box.height * 0.28, box.y + box.height * 0.72]) inside &&= at(x, y);
            }
          return { name: g.getAttribute('aria-label'), left, right, top, bottom, inside, size: label ? (parseFloat(label.getAttribute('font-size')) * svg.getBoundingClientRect().width) / 364 : 99 };
        });
      });
      assert.equal(found.length, 7);
      for (const q of found) {
        const about = q.name + ' at ' + width + '×' + height;
        assert(q.left >= 0 && q.right <= width && q.top >= 0 && q.bottom <= height, about + ' is on the screen');
        assert(Math.min(q.right - q.left, q.bottom - q.top) >= 40, about + ' has room for a finger');
        assert(q.inside, about + ' stays inside its blade');
        assert(q.size >= (Math.min(width, height * 1.9) < 340 ? 7.5 : 8.8), about + ' can be read: ' + q.size.toFixed(1));
      }
      if (width === 360) await page.photo(out + '/ability-fan-' + side + '.png');
      await page.click('#fan [data-act=more]');
    }
  }
  await page.setViewportSize(phone);
  // What lies below steps aside, and nothing of it can be pressed by mistake.
  assert.deepEqual(await page.$$eval('#action, #wand, #joystick', (list) => list.map((e) => getComputedStyle(e).visibility)), ['hidden', 'hidden', 'hidden']);
  // Closed with the cross, with a tap beside it, with Escape and with the key
  // that opens it. The focus goes back to where it was.
  await page.click('#fan [data-act=close]');
  const closed = async () => assert.deepEqual([await page.isVisible('#fan'), (await page.state()).activity], [false, '']);
  await closed();
  await led(true);
  await page.open();
  await page.mouse.click(195, 200);
  await closed();
  await page.focus('#wand');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#fan:not([hidden]) .blade');
  await page.keyboard.press('Escape');
  await closed();
  assert.equal(await page.evaluate(() => document.activeElement.id), 'wand');
  await page.keyboard.press('KeyC');
  await page.waitForSelector('#fan:not([hidden]) .blade');
  await page.keyboard.press('KeyC');
  await closed();
  // The arrows go round, from right to left as it is read, and she stays put.
  const { x, z } = await page.state();
  await page.keyboard.press('KeyC');
  await page.waitForSelector('#fan:not([hidden]) .blade');
  const focus = () => page.evaluate(() => document.activeElement.getAttribute('aria-label'));
  assert.equal(await focus(), 'קול החתולה');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await focus(), 'חוט הכוכבים');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  assert.equal(await focus(), 'לסגור');
  await page.keyboard.press('ArrowRight');
  assert.equal(await focus(), 'עוד קסמים');
  await page.keyboard.press('Enter');
  assert.equal(await focus(), 'חתולת העננים');
  assert.deepEqual([(await page.state()).x, (await page.state()).z], [x, z]);
  // She walks away: the fan does not stand in her way.
  await page.keyboard.press('Enter');
  await page.until('activity', 'spell');
  // It does not disturb a show either.
  await led(false);
  await page.step('ArrowLeft');
  assert.equal((await page.state()).activity, '');
  await end();
  console.log('The fan at six sizes, with a finger and with the keys, passed');
}

// Everything that ends a show early, and everything that must not.
async function leaving() {
  const { girl, end } = await family({ advanced: all(40), beginner: all(4) }),
    page = await girl('advanced'),
    place = async () => { const { x, z } = await page.state(); return [+x, +z]; },
    apart = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
  await page.open();
  await page.keyboard.press('Escape');
  // A step: she walks on from where the show had taken her.
  await page.cast(29);
  await page.waitForTimeout(2600);
  const home = await place();
  await page.step('ArrowLeft');
  assert.equal((await page.state()).activity, '');
  assert(apart(home, await page.evaluate(() => [+document.querySelector('canvas').dataset.x, +document.querySelector('canvas').dataset.z])) < 6);
  // The big button.
  await page.cast(23);
  assert.equal((await page.state()).label, 'לסיים');
  await page.click('#action');
  await page.until('activity', '');
  // A tap on the ground: she goes there.
  await page.cast(27);
  await page.waitForTimeout(900);
  const from = await place();
  await page.mouse.click(300, 560);
  await page.until('activity', '');
  await page.waitForFunction(([x, z]) => Math.hypot(+document.querySelector('canvas').dataset.x - x, +document.querySelector('canvas').dataset.z - z) > 0.5, from);
  // To fly is something else, too.
  await page.waitForFunction(() => !document.getElementById('wand').hidden);
  await page.cast(31);
  await page.waitForTimeout(1200);
  await page.click('#flight');
  await page.until('activity', '');
  await page.click('#flight');
  // Another companion takes over, with her own abilities.
  await page.waitForFunction(() => !document.getElementById('wand').hidden);
  await page.cast(39);
  await page.waitForTimeout(2500);
  await page.lead('phoenix');
  assert.equal((await page.state()).activity, '');
  await page.open();
  assert.deepEqual(await page.blades(), learned('advanced', 1, 40).slice(0, 5));
  // The other one in the middle of choosing: the fan belongs to nobody now.
  await page.keyboard.press('Escape');
  await page.open();
  await page.evaluate(() => document.getElementById('pet0').click());
  await page.until('pet', 'dragon');
  assert.equal(await page.isVisible('#fan'), false);
  // Two taps are one show.
  await page.open();
  await page.evaluate(() => {
    const blade = document.querySelector('#fan .blade');
    for (let i = 0; i < 3; i++) blade.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await page.until('activity', 'spell');
  await page.until('activity', '');
  await page.waitForTimeout(400);
  assert.equal((await page.state()).activity, '');
  // Somebody looks at another page for a while, and comes back in the middle.
  await page.cast(33);
  const hide = (on) =>
    page.evaluate((on) => {
      if (on) Object.defineProperty(document, 'hidden', { configurable: true, value: true });
      else delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    }, on);
  await page.waitForTimeout(700);
  await hide(true);
  await page.waitForTimeout(700);
  await hide(false);
  await page.until('activity', '');
  // A bridge that opens in the background, and a new stage of her sister's.
  await page.cast(35);
  await page.click('#travel');
  await page.until('bridge', 'open');
  await page.ask();
  await page.until('activity', '');
  await end();
  console.log('Steps, buttons, taps, another companion and a hidden page, passed');
}

// On the bridge, in her sister's world and in the house: she goes where there
// is room for it, and does without what is not there.
async function visiting() {
  const { girl, end } = await family({ advanced: all(40), beginner: { math: 21, reading: 2, english: 4 } }),
    page = await girl('advanced');
  // From the first floor of the house she comes out by herself.
  await page.walk(origin.advanced - 10.4, -2.6, 0.4);
  await page.waitForFunction(() => !document.getElementById('floor').hidden);
  await page.click('#floor');
  await page.until('floor', '1');
  await page.cast(21);
  const { floor, z } = await page.state();
  assert.deepEqual([floor, +z > -2.15], ['0', true], 'she performs in front of the house');
  await page.until('activity', '');
  // In the middle of the bridge.
  const across = async () => {
    await page.walk(undefined, 0, 0.3);
    await page.walk(origin.beginner - 15, 0, 0.6);
    await page.until('area', 'beginner');
  };
  await page.click('#travel');
  await page.until('bridge', 'open');
  await page.walk(undefined, 0, 0.3);
  await page.walk(origin.advanced + walkX + 6, 0, 0.6);
  await page.until('surface', 'bridge');
  await page.cast(23);
  assert.equal((await page.state()).surface, 'island');
  await page.until('activity', '');
  await across();
  // A younger world: no lake, no crystals, no falls. She dances all the same.
  for (const stage of [25, 35, 37, 39]) {
    await page.cast(stage);
    await page.waitForTimeout(2200);
    if (stage === 39) await page.photo(out + '/ability-visiting.png');
    await page.until('activity', '');
    assert.equal((await page.state()).area, 'beginner');
  }
  // Her friend is still at home, where she stayed. She comes over as well.
  await page.lead('phoenix');
  await page.until('area', 'advanced');
  await across();
  for (const stage of [26, 34, 40]) {
    await page.cast(stage);
    await page.until('activity', '');
    assert.equal((await page.state()).area, 'beginner');
  }
  await end();
  console.log('Out of the house, off the bridge and in a younger world, passed');
}

// Sound that is on, sound that is off, a voice that has arrived and one that is
// missing. A short tone stands for the file that the owner will bring.
function tone(seconds, rate = 8000) {
  const n = Math.round(seconds * rate),
    file = Buffer.alloc(44 + 2 * n);
  file.write('RIFF', 0);
  file.writeUInt32LE(36 + 2 * n, 4);
  file.write('WAVEfmt ', 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(rate, 24);
  file.writeUInt32LE(2 * rate, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write('data', 36);
  file.writeUInt32LE(2 * n, 40);
  for (let i = 0; i < n; i++) file.writeInt16LE(Math.round(9000 * Math.sin(i * 0.5) * Math.sin((Math.PI * i) / n)), 44 + 2 * i);
  return file;
}
async function sounds() {
  const { girl, end } = await family({ advanced: all(24), beginner: all(24) }),
    text = readFileSync(new URL('../../public/game/voices.js', import.meta.url), 'utf8'),
    list = /(?<=^export const files = ).*(?=;$)/m,
    // The voices that this page has, whatever is installed in the repository.
    shelf = (page, names) => page.route('**/game/voices.js', (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: text.replace(list, JSON.stringify(names)) })),
    fetched = [];
  assert.match(text, list);
  const page = await girl('advanced', {
    init: async (page) => {
      await shelf(page, { dragon: 'voice-dragon.wav', phoenix: 'voice-phoenix.wav' });
      await page.route('**/game/voice-*.wav', (route) => {
        const name = route.request().url().split('/').pop();
        fetched.push(name);
        return name === 'voice-dragon.wav' ? route.fulfill({ contentType: 'audio/wav', body: tone(1.4) }) : route.fulfill({ status: 404, body: '' });
      });
    },
  });
  assert.deepEqual(fetched, [], 'no voice before somebody wants to hear it');
  // Somebody has touched the page: from now on it may sound.
  await page.step('ArrowRight');
  await page.cast(21);
  await page.until('activity', '');
  assert.deepEqual([(await page.sounds()).files, fetched], [1, ['voice-dragon.wav']]);
  // Cut short, the voice stops as well. The file is there already.
  await page.cast(21);
  await page.waitForFunction(() => window.sounds.files === 2);
  await page.step('ArrowLeft');
  assert.equal((await page.sounds()).ended, 1);
  assert.deepEqual(fetched, ['voice-dragon.wav']);
  // A file that is not there: she performs without a sound, and nothing breaks.
  await page.lead('phoenix');
  await page.cast(22);
  await page.until('activity', '');
  assert.equal((await page.sounds()).files, 2);
  assert(fetched.filter((name) => name === 'voice-phoenix.wav').length >= 1);
  // Sound off: the same shows in silence.
  await page.click('#audio');
  await page.waitForTimeout(300);
  const quiet = await page.sounds();
  await page.cast(24);
  await page.until('activity', '');
  await page.lead('dragon');
  await page.cast(21);
  await page.until('activity', '');
  await page.cast(23);
  await page.waitForTimeout(3000);
  // On again in the middle of it.
  const { tones, files } = await page.sounds();
  assert.deepEqual([tones, files], [quiet.tones, quiet.files], 'not one tone while the sound is off');
  await page.click('#audio');
  await page.waitForFunction((n) => window.sounds.tones > n + 1, tones);
  await page.until('activity', '');
  // Where none has been brought there is nothing to ask for. One that takes too
  // long is not waited for, and does not burst into the middle of a show.
  let arrive;
  const late = new Promise((done) => (arrive = done)),
    sister = await girl('beginner', {
      init: async (page) => {
        await shelf(page, { rabbit: 'voice-rabbit.wav' });
        await page.route('**/game/voice-*.wav', async (route) => {
          await late;
          await route.fulfill({ contentType: 'audio/wav', body: tone(0.9) });
        });
      },
    });
  await sister.step('ArrowRight');
  await sister.cast(21);
  await sister.until('activity', '');
  await sister.lead('rabbit');
  await sister.cast(22);
  arrive();
  await sister.until('activity', '');
  assert.equal((await sister.sounds()).files, 0);
  await sister.cast(22);
  await sister.until('activity', '');
  assert.equal((await sister.sounds()).files, 1);
  await end();
  console.log('A voice that arrived, one that is missing, one that is late, sound on and off, passed');
}

// The menu or a book that cannot be fetched, and a connection that is gone
// afterwards.
async function offline() {
  const { girl, end } = await family({ beginner: all(30) }),
    page = await girl('beginner'),
    sorry = 'אין חיבור כרגע. אפשר לנסות שוב';
  for (const file of ['spells.js', 'lightwork.js']) {
    await mishap(page, '**/game/' + file, (route) => route.abort());
    await page.click('#wand');
    await page.told(sorry);
    assert.deepEqual([await page.$('#fan'), await page.wand()], [null, true]);
  }
  // The next tap asks for it again, without loading the page, also in a browser
  // that never repeats an import that has failed.
  await page.open();
  await page.choose(23);
  await page.until('activity', 'spell');
  await page.keyboard.press('KeyE');
  // Her friend's book does not come: she is told, and everything else goes on.
  await page.lead('rabbit');
  await page.route('**/game/spells-rabbit.js', (route) => route.abort());
  await page.choose(22);
  await page.told(sorry);
  await page.waitForTimeout(500);
  assert.equal((await page.state()).activity, '');
  await page.unroute('**/game/spells-rabbit.js');
  await page.cast(22);
  await page.keyboard.press('KeyE');
  await page.lead('cat');
  // Without any connection all that is there works as before.
  await page.context().setOffline(true);
  for (const stage of [25, 29]) {
    await page.cast(stage);
    await page.until('activity', '');
  }
  await page.context().setOffline(false);
  await end();
  console.log('A menu that does not come, a book that is missing and no connection, passed');
}

// A phone that draws four pictures a second. She opens the menu before the game
// has had a quiet moment to get everything ready, and the first show is over
// before that moment comes: nothing is made twice.
async function early() {
  const { girl, end } = await family({ beginner: all(23) }),
    page = await girl('beginner', {
      init: (page) =>
        page.addInitScript(() => {
          const soon = window.requestAnimationFrame;
          window.slow = true;
          window.requestAnimationFrame = (next) => (window.slow ? setTimeout(soon, 230, next) : soon(next));
        }),
    });
  await page.cast(23);
  // Her stars have begun to shine.
  await page.live(0.9);
  await page.keyboard.press('KeyE');
  await page.over();
  await page.evaluate(() => (window.slow = false));
  await frames(page, 60);
  await end();
  console.log('A show before the game has got everything ready, passed');
}

// A book that takes its time, while she has already gone on.
async function late() {
  const { girl, end } = await family({ advanced: all(26) }),
    page = await girl('advanced');
  let go;
  const waiting = new Promise((done) => (go = done));
  await page.route('**/game/spells-dragon.js', async (route) => {
    await waiting;
    await route.fallback();
  });
  await page.choose(25);
  await page.step('ArrowRight');
  await page.waitForTimeout(300);
  go();
  await page.waitForFunction(() => performance.getEntriesByType('resource').some((r) => r.name.endsWith('/spells-dragon.js') && r.responseEnd));
  await page.waitForTimeout(900);
  assert.equal((await page.state()).activity, '', 'nothing begins behind her back');
  await page.cast(25);
  await page.until('activity', '');
  await end();
  console.log('A book that arrives too late, passed');
}

// Whoever prefers less motion sees one still picture of each, and she stays on
// the ground.
const calm = (name) => async () => {
  const { girl, end } = await family({ [name]: all(40) }),
    page = await girl(name, { reducedMotion: 'reduce' });
  await page.open();
  await page.keyboard.press('Escape');
  for (const second of [0, 1]) {
    if (second) await page.lead(name === 'advanced' ? 'phoenix' : 'rabbit');
    for (const stage of abilityStages(40, second)) {
      await page.cast(stage);
      const started = await page.played();
      if (stage > 38) {
        await page.live(1.5);
        await page.photo(out + '/ability-' + name + '-' + stage + '-calm.png');
      }
      await page.until('activity', '');
      const took = (await page.played()) - started;
      assert(took < 6, stage + ' is one short picture: ' + took);
    }
  }
  await end();
  console.log('All twenty of ' + name + ' without motion passed');
};

// The sun sets in the middle of the finale: she is home before it is over, and
// time does not come from dancing.
async function evening() {
  const { home, girl, end } = await family({ advanced: all(40), beginner: all(40) }),
    [page, sister] = await Promise.all([girl('advanced'), girl('beginner')]);
  await page.cast(39);
  home.leave('advanced', 3500);
  await page.ask();
  // The other one stands before the open fan.
  await sister.open();
  home.leave('beginner', 2500);
  await sister.ask();
  await Promise.all([page, sister].map((q) => q.waitForURL((url) => url.pathname === '/')));
  for (const q of [page, sister]) {
    await q.waitForSelector('.world-magic:not(:empty)');
    assert.match(await q.textContent('.world-time'), /ישן/);
    // The worksheet asks for its own things.
    q.asked.length = 0;
  }
  await end();
  console.log('Sunset in the middle of a finale and before the open fan, passed');
}

// What the worksheet and the parent page say about it.
async function pages() {
  const { home, grown, end } = await family({ advanced: { math: 23, english: 25, reading: 24 }, beginner: { math: 22, english: 7, reading: 20 } }),
    open = async (role) => {
      const page = await browser.newPage({ viewport: phone }),
        wrong = [];
      page.setDefaultTimeout(60000);
      page.on('pageerror', (e) => wrong.push(e.message));
      await page.goto(home.host + (role === 'parent' ? '/?view=results#key=' : '/#key=') + home.keys[role]);
      return Object.assign(page, { wrong });
    };
  const [shaked, yuval, parent] = await Promise.all(['advanced', 'beginner', 'parent'].map(open));
  await shaked.waitForFunction(() => document.querySelector('.world-magic')?.textContent.includes('האחרון'));
  assert.equal(await shaked.textContent('.world-magic'), '✨ 3 קסמים · האחרון: מכחול הזנב');
  // A girl who has none is not told about it.
  await yuval.waitForSelector('.world-art svg');
  assert.equal(await yuval.textContent('.world-magic'), '');
  await parent.waitForFunction(() => document.body.innerText.includes('מכחול הזנב') || document.body.innerText.includes('נוצת המשאלה'));
  const told = await parent.evaluate(() => document.body.innerText);
  assert.match(told, /קסמים: 3\/20 · הבא: נוצת המשאלה/);
  assert.match(told, /קסמים: 0\/20 · הבא: קול החתולה/);
  // All of them: there is no next one.
  await grown(() => home.award('advanced', { math: 20, english: 20, reading: 20 }));
  await Promise.all([shaked, parent].map((page) => page.reload()));
  await shaked.waitForFunction(() => document.querySelector('.world-magic')?.textContent.includes('האחרון'));
  assert.equal(await shaked.textContent('.world-magic'), '✨ 20 קסמים · האחרון: לידת השחר');
  await parent.waitForFunction(() => /קסמים: 20\/20/.test(document.body.innerText));
  for (const page of [shaked, yuval, parent]) {
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing sticks out at the side');
    assert.deepEqual(page.wrong, []);
    await page.close();
  }
  await end();
  console.log('The worksheet and the parent page passed');
}

assert.equal(abilities.advanced.length + abilities.beginner.length, 40);
const scenarios = {
    dragon: ten('advanced', 'dragon'),
    phoenix: ten('advanced', 'phoenix'),
    cat: ten('beginner', 'cat'),
    rabbit: ten('beginner', 'rabbit'),
    visiting,
    calmAdvanced: calm('advanced'),
    calmBeginner: calm('beginner'),
    leaving,
    sounds,
    rules,
    fan,
    offline,
    evening,
    early,
    late,
    pages,
  },
  chosen = (process.env.SCENES?.split(',') ?? Object.keys(scenarios)).map((name) => [name, scenarios[name]]);
let failed = 0;
// Four at a time: a show takes its time, however busy a computer is.
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let next; (next = chosen.shift()); )
      await next[1]().catch((error) => {
        failed++;
        console.error('FAILED', next[0], String(error.stack).replace(/[a-f0-9]{64}/g, '[redacted]').slice(0, 1100));
      });
  }),
);
await browser.close();
process.exit(failed ? 1 : 0);
