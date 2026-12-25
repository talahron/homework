// Voice bubbles in the real pages of both girls, against the real local server
// and with a microphone that only knows a test tone: speaking, the way over the
// bridge, hearing, and everything that can go wrong in between. After each
// scene no microphone is open, nothing was sent twice, and nothing but the
// bubble itself has changed on the server.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { soundLength } from '../../voice-sound.mjs';
import { children, other } from '../../public/game/catalog.js';
import { freePoint } from '../../public/game/gift-rules.js';
import { bubbleSite } from '../../public/game/places.js';
import { origin } from '../../public/game/route.js';
import { heaviest, kind } from '../../public/game/voice-rules.js';
import { opusHead, silence } from '../voice-sample.mjs';
import { all, household, island, vantage } from './household.mjs';
import { mishap } from './mishap.mjs';
import { shelf } from './shelf.mjs';
import { frames, sparing } from './sparing.mjs';

const out = resolve(process.argv[2] || 'review');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || 'chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--use-fake-device-for-media-stream'],
});
const voice = '**/api/game/voice?*';
// Every wish for the microphone, what became of it and how long it was open.
// Where this page went to, the last answer can still be read.
const ears = () => {
  window.ears = [];
  const { getUserMedia } = MediaDevices.prototype,
    { stop } = MediaStreamTrack.prototype;
  MediaDevices.prototype.getUserMedia = async function (wish) {
    const ear = { wish: Object.keys(wish).join() };
    window.ears.push(ear);
    ear.stream = await getUserMedia.call(this, wish);
    ear.since = performance.now();
    return ear.stream;
  };
  MediaStreamTrack.prototype.stop = function () {
    const ear = window.ears.find(({ stream }) => stream?.getTracks().includes(this));
    if (ear) ear.lasted ??= performance.now() - ear.since;
    return stop.call(this);
  };
  window.hearing = () => window.ears.map(({ wish, stream }) => wish + ' ' + (stream?.getTracks().map((t) => t.kind + ' ' + t.readyState) ?? 'refused'));
  addEventListener('pagehide', () => sessionStorage.setItem('hearing', JSON.stringify(window.hearing())));
};
const microphones = (page) => page.evaluate(() => window.hearing());
const closed = 'audio audio ended';
const hide = () => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  },
  show = () => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  };

// A device whose decoder and hash answer when the test wants it. `refuses` is a
// name for what it cannot play: 'bubbles', or 'all' with the silence that the
// page brings along. `slow` is the answer that is held back, 'silence' or
// 'print', and it goes on with `go`.
const device = () => {
  const { decodeAudioData } = BaseAudioContext.prototype,
    { digest } = SubtleCrypto.prototype;
  Object.assign(window, { refuses: '', slow: '', held: '' });
  async function hold(what, answer) {
    const got = await answer;
    if (window.slow !== what) return got;
    window.held = what;
    await new Promise((go) => Object.assign(window, { go }));
    window.held = '';
    return got;
  }
  BaseAudioContext.prototype.decodeAudioData = function (file) {
    const what = file.byteLength < 400 ? 'silence' : 'bubble';
    if (window.refuses === 'all' || (window.refuses && what === 'bubble')) return Promise.reject(new DOMException('', 'EncodingError'));
    return hold(what, decodeAudioData.call(this, file));
  };
  SubtleCrypto.prototype.digest = function (...file) {
    return hold('print', digest.apply(this, file));
  };
};
const unheard = 'לא הצלחנו להשמיע את הבועה. היא תחכה לך, ואפשר גם לפוצץ אותה';
// A family and its bubbles. `end` closes it and looks whether all is in order.
async function family(stages, options) {
  const home = await household(stages, options),
    pages = [];
  let study = home.study();
  const rows = (table = 'voice_bubbles') => home.rows(table);
  // One girl in her own page, on a phone. She allows the microphone.
  async function girl(name, { init, ...context } = {}) {
    const page = await home.play(
      {
        async newPage(settings) {
          const page = await browser.newPage(settings);
          await page.addInitScript(ears);
          if (init) await page.addInitScript(init);
          return page;
        },
      },
      name,
      { view: { width: 390, height: 844 }, permissions: ['microphone'], ...context },
    );
    pages.push(page);
    // On a slow computer everything takes its time, and she waits for it.
    page.setDefaultTimeout(90000);
    const { until } = page,
      patient = (key, value, timeout = 90000) => until(key, value, timeout),
      sister = children[other(name)];
    // Up to the bubble blower, as she would walk there.
    async function near() {
      const land = island(name, stages[name], true),
        at = vantage(name, land, land.spots.find((s) => s.id === 'blower'));
      await page.walk(origin[name] + at.x, at.z);
      await patient('item', 'blower');
    }
    // All five seconds, up to the moment when the server has them.
    async function speak() {
      await page.keyboard.press('KeyE');
      await patient('bubble', 'speak');
      await patient('bubble', 'fly');
    }
    // What the page tells her.
    const told = (text) => page.waitForFunction((text) => document.getElementById('toast').textContent === text, text);
    // Her sister's bubble greets her in the middle of the picture. Then it waits
    // at the rim, on the side where her station is, and nothing is said.
    async function greeted(side) {
      const silent = async () => assert.doesNotMatch((await page.state()).toast, /בועה/);
      await page.waitForFunction(() => Math.abs(parseInt(document.querySelector('canvas').dataset.sign) - innerWidth / 2) < 4);
      await silent();
      await page.waitForFunction((side) => side * (parseInt(document.querySelector('canvas').dataset.sign) - innerWidth / 2) > innerWidth / 2 - 60, side);
      await patient('letter', 'wait');
      await silent();
    }
    // A finger on it there: only a way to go. Nothing is asked for and nothing
    // is heard before she wants it.
    async function follow(touch = tap) {
      const before = page.voices();
      await touch();
      await patient('item', 'blower');
      await page.waitForTimeout(1200);
      const then = await page.state();
      assert.deepEqual([then.letter, then.activity, then.area, then.floor, then.sign], ['wait', '', name, '0', ''], 'it is in its own place');
      assert.deepEqual(page.voices(), before);
      return then;
    }
    async function tap() {
      const [x, y] = (await page.state()).sign.split(',').map(Number);
      await page.touchscreen.tap(x, y);
    }
    // The camera moves, and her finger lands where the bubble was a few
    // pictures ago. It is so far from there by now that this would not be a
    // touch on it.
    const late = () =>
      page.evaluate(
        () =>
          new Promise((done) => {
            const canvas = document.querySelector('canvas');
            let shown = [],
              t = 0,
              last = performance.now();
            (function look() {
              const now = performance.now();
              t += Math.min(0.05, (now - last) / 1000);
              last = now;
              const [x, y, r] = canvas.dataset.sign.split(',').map(Number);
              shown = [...shown.filter((q) => t - q.t < 0.35), { x, y, t }];
              const [then] = shown;
              if (!(Math.hypot(then.x - x, then.y - y) > r * 1.2 + 4)) return requestAnimationFrame(look);
              for (const type of ['pointerdown', 'pointerup']) canvas.dispatchEvent(new PointerEvent(type, { pointerId: 1, isPrimary: true, bubbles: true, clientX: then.x, clientY: then.y }));
              done();
            })();
          }),
      );
    return Object.assign(page, { near, speak, told, greeted, follow, late, sister, until: patient, voices: () => page.asked.filter((r) => r.includes('/voice')).map((r) => r.replace(/\?.*/, '').replace('/api/game/', '')) });
  }
  // What only a parent does on purpose, and what belongs to it.
  async function grown(act) {
    assert.deepEqual(home.study(), study);
    await act();
    study = home.study();
  }
  async function end() {
    assert.deepEqual(home.study(), study, 'homework and progress are untouched');
    for (const page of pages) {
      assert.deepEqual(page.wrong, []);
      if (page.isClosed()) continue;
      for (const ear of await microphones(page)) assert(ear === closed || ear.endsWith('refused'), ear);
      await page.close();
    }
    home.close();
  }
  return { home, rows, girl, grown, end };
}

// How large her own bubble is, from picture to picture, until it waits over
// there.
const watch = (page) =>
  page.evaluate(() => {
    const { dataset } = document.querySelector('canvas');
    window.sizes = [];
    (function look() {
      if (dataset.bubble) window.sizes.push([dataset.bubble, +dataset.swell, performance.now()]);
      if (dataset.bubble !== 'there') requestAnimationFrame(look);
    })();
  });

// From one sister to the other and back again. The one who gets it was not
// there, and the one who sent it is gone when it is heard.
async function there() {
  const { home, rows, girl, end } = await family({ advanced: all(20), beginner: all(12) }),
    shaked = await girl('advanced'),
    parts = (page) => page.evaluate(() => performance.getEntriesByType('resource').map((r) => r.name.split('/').pop()).filter((n) => /^(beckon|bubbles|soap|voice|voice-rules)\.js$/.test(n)).sort());
  // Nothing about voices is loaded before somebody comes near.
  assert.deepEqual(await parts(shaked), []);
  await shaked.near();
  assert.deepEqual([(await shaked.state()).label, (await shaked.state()).icon], ['להפריח', 'bubble']);
  await shaked.waitForFunction(() => performance.getEntriesByType('resource').some((r) => r.name.endsWith('/bubbles.js')));
  assert.deepEqual(await microphones(shaked), [], 'and nobody listens yet');
  const hers = home.visit('advanced');
  await watch(shaked);
  await shaked.keyboard.press('KeyE');
  await shaked.until('bubble', 'speak');
  // Whoever taps twice does not end it, and there is only this one button.
  for (const key of ['KeyE', 'KeyT', 'KeyX', 'KeyF', 'KeyG', 'KeyB']) await shaked.keyboard.press(key);
  await shaked.mouse.click(195, 300);
  await shaked.waitForTimeout(1300);
  const busy = await shaked.state();
  assert.deepEqual([busy.bubble, busy.activity, busy.label, busy.bridge, busy.pet], ['speak', 'bubble', 'לבטל', 'closed', 'dragon']);
  assert.deepEqual(await microphones(shaked), ['audio audio live']);
  assert.deepEqual([rows(), shaked.voices()], [[], []], 'nothing leaves the page while she speaks');
  await shaked.photo(out + '/bubbles-speak.png');
  await shaked.until('bubble', 'fly');
  assert.deepEqual(await microphones(shaked), [closed]);
  const lasted = await shaked.evaluate(() => window.ears[0].lasted);
  assert(lasted > 4900 && lasted < 7500, 'the microphone is closed with the last second: ' + lasted);
  const [row, ...more] = rows();
  assert.deepEqual([row.recipient, more], ['beginner', []]);
  const long = soundLength(new Uint8Array(row.audio));
  assert(long > 4700 && long < 5600, 'five seconds: ' + long);
  assert(row.audio.length > 3000 && row.audio.length < heaviest / 2, 'weight ' + row.audio.length);
  // The bridge opens for it, and she may watch.
  assert.equal((await shaked.state()).label, 'לחזור');
  await shaked.until('bridge', 'open');
  await shaked.waitForTimeout(2500);
  await shaked.photo(out + '/bubbles-fly.png');
  await shaked.until('bubble', 'there');
  await shaked.told('הבועה מחכה ליובל');
  // She sees it grow as long as she speaks. With the last second it has the size
  // that it keeps on its way.
  const sizes = await shaked.evaluate(() => window.sizes),
    grew = sizes.filter(([is]) => is === 'speak'),
    size = (s) => grew.find(([, , t]) => t >= grew[0][2] + s * 1000)?.[1],
    seconds = [0.5, 1.5, 2.5, 3.5, 4.5].map(size);
  assert(seconds[0] < 0.66, 'small at first: ' + seconds);
  for (let i = 1; i < 5; i++) assert(seconds[i] > seconds[i - 1] + 0.06, 'larger with every second: ' + seconds);
  assert(grew.at(-1)[1] > 1.12, 'and as large as it gets with the last one: ' + grew.at(-1)[1]);
  const kept = sizes.filter(([is], i) => ['close', 'send'].includes(is) || (is === 'fly' && sizes.slice(0, i).filter(([was]) => was === 'fly').length < 20)).map(([, r]) => r);
  assert(kept.length > 5 && Math.min(...kept) > 1.12 && Math.max(...kept) < 1.24, 'then it keeps its size: ' + [Math.min(...kept), Math.max(...kept)]);
  await shaked.waitForFunction(() => document.getElementById('action').dataset.current === 'wait');
  const at = await shaked.state();
  assert.deepEqual([at.label, at.item, at.area], ['מחכה ליובל', 'blower', 'advanced']);
  // One at a time: another one cannot even be begun.
  await shaked.keyboard.press('KeyE');
  await shaked.told('הבועה שלך עוד מחכה ליובל');
  assert.equal((await microphones(shaked)).length, 1);
  assert.deepEqual(shaked.voices(), ['POST voice']);
  assert.deepEqual(home.visit('advanced'), hers, 'nobody gets or loses a minute by it');
  await shaked.close();

  const yuval = await girl('beginner', { hasTouch: true }),
    time = home.visit('beginner');
  assert.deepEqual(yuval.voices(), []);
  await yuval.greeted(-1);
  await yuval.photo(out + '/bubbles-sign.png');
  // An ordinary look at the world tells that it waits, and nothing more.
  const look = await yuval.evaluate(async () => {
    const r = await fetch('/api/world?game=1', { headers: { Authorization: 'Bearer ' + new URLSearchParams(location.hash.slice(1)).get('key') } });
    return r.text();
  });
  assert.deepEqual(JSON.parse(look).voice, { waiting: row.id, sent: null });
  assert(look.length < 2500 && !/audio|webm|Opus/i.test(look), look.length + ' characters');
  const there = await yuval.follow();
  assert.deepEqual([there.label, there.icon], ['להקשיב', 'listen']);
  // Over the whole island it stands above her station, and is the same.
  await yuval.walk(origin.beginner + 4, 0);
  await yuval.click('#camera');
  await yuval.waitForTimeout(1500);
  await yuval.photo(out + '/bubbles-far.png');
  await yuval.touchscreen.tap(...(await yuval.state()).sign.split(',').slice(0, 2).map(Number));
  await yuval.until('item', 'blower');
  await yuval.waitForTimeout(1200);
  assert.deepEqual([(await yuval.state()).label, (await yuval.state()).activity, yuval.voices()], ['להקשיב', '', []]);
  await yuval.click('#camera');
  await yuval.near();
  await yuval.waitForTimeout(1500);
  await yuval.photo(out + '/bubbles-wait.png');
  // The same finger, now that she stands there.
  await yuval.touchscreen.tap(194, 352);
  await yuval.until('letter', 'sing');
  await yuval.waitForTimeout(1500);
  assert.deepEqual(yuval.voices(), ['GET voice']);
  assert.deepEqual(rows(), [row], 'it is hers until she has heard all of it');
  assert.equal((await yuval.state()).label, 'לעצור');
  await yuval.photo(out + '/bubbles-hear.png');
  await yuval.until('letter', '');
  assert.deepEqual(yuval.voices(), ['GET voice', 'DELETE voice']);
  assert.deepEqual(rows(), []);
  assert.deepEqual(await microphones(yuval), [], 'to hear something nobody needs a microphone');
  // She answers at the same place, the other way over the bridge.
  await yuval.until('item', 'blower');
  await yuval.waitForFunction(() => document.getElementById('action').dataset.current === 'bubble');
  await yuval.speak();
  assert.deepEqual(rows().map((r) => r.recipient), ['advanced']);
  await yuval.until('bubble', 'there');
  assert.deepEqual(home.visit('beginner'), time);
  await end();
  console.log('There and back again, with only one of them in the game, passed');
}

// Both play at the same time and speak at the same time.
async function together() {
  const { home, rows, girl, end } = await family({ advanced: all(12), beginner: all(20) }),
    [a, b] = await Promise.all(['advanced', 'beginner'].map((name) => girl(name)));
  await b.click('#pet1');
  await Promise.all([a, b].map((page) => page.near()));
  await Promise.all([a, b].map((page) => page.speak()));
  assert.deepEqual(rows().map((r) => r.recipient).sort(), ['advanced', 'beginner']);
  await Promise.all([a, b].map((page) => page.until('bubble', 'there')));
  // Her sister's bubble arrives with an ordinary look, when she has time.
  await Promise.all(
    [a, b].map(async (page) => {
      await page.ask();
      // Here she stands before her station, and sees it arrive there.
      await page.until('letter', 'come');
      assert.equal((await page.state()).sign, '');
      await page.until('letter', 'wait');
      assert.doesNotMatch((await page.state()).toast, /לך/);
      assert.deepEqual(page.voices(), ['POST voice']);
    }),
  );
  // Only one of them listens. The other one learns of it, and only of that.
  await b.keyboard.press('KeyE');
  await b.until('letter', 'sing');
  await b.until('letter', '');
  assert.deepEqual(rows().map((r) => r.recipient), ['advanced']);
  await a.ask();
  await a.told('יובל שמעה את הבועה שלך ♡');
  await a.until('bubble', '');
  assert.equal((await a.state()).label, 'להקשיב', 'her own one still waits');
  assert.equal((await a.state()).letter, 'wait');
  await end();
  console.log('Both at the same time, arriving while the other one plays, passed');
}

// It comes while she is somewhere else. There is no hurry, no word, and one
// touch is enough to go there.
async function called() {
  const { home, rows, girl, end } = await family({ advanced: all(20), beginner: all(20) }),
    letter = (from, n) => home.voice(from, 'POST', 'a1b2c3d4-0000-4000-8000-00000000000' + n, silence(5)),
    [a, b] = await Promise.all([girl('advanced', { hasTouch: true }), girl('beginner', { hasTouch: true, reducedMotion: 'reduce' })]);
  async function shaked() {
    const goTo = async (id) => {
      const land = island('advanced', all(20)),
        at = vantage('advanced', land, land.spots.find((q) => q.id === id));
      await a.walk(origin.advanced + at.x, undefined, 0.14);
      await a.walk(origin.advanced + at.x, at.z, 0.14);
      await a.until('item', id);
    };
    // On the swing nothing disturbs her. It comes when she gets off.
    await goTo('swing');
    await a.keyboard.press('KeyE');
    await a.until('activity', 'swing');
    assert.equal((await letter('beginner', 1)).status, 200);
    await a.ask();
    await a.waitForTimeout(1500);
    const busy = await a.state();
    assert.deepEqual([busy.activity, busy.letter, busy.sign], ['swing', '', '']);
    await a.keyboard.press('KeyE');
    await a.greeted(1);
    // While she is in the middle of something it does not lead her away.
    await a.keyboard.press('KeyE');
    await a.until('activity', 'swing');
    await a.until('sign', '');
    await a.keyboard.press('KeyE');
    await a.until('activity', '');
    // From upstairs she goes down, and out of the door.
    await a.walk(origin.advanced - 10.4, -3, 0.3);
    await a.keyboard.press('KeyQ');
    await a.until('floor', '1');
    await a.waitForFunction(() => parseInt(document.querySelector('canvas').dataset.sign) > innerWidth - 60);
    await a.photo(out + '/bubbles-upstairs.png');
    await a.keyboard.press('KeyQ');
    await a.follow(a.late);
    // A present stays in her hands.
    await goTo('rose');
    await a.keyboard.press('KeyE');
    await a.until('holding', 'advanced.rose');
    const held = home.gifts();
    await a.walk(origin.advanced - 2, 0);
    await a.follow();
    assert.deepEqual([(await a.state()).holding, home.gifts()], ['advanced.rose', held]);
  }
  async function yuval() {
    // On her sister's island. Without motion it is in the middle, and then it is
    // at the rim, and never anywhere between.
    await b.keyboard.press('KeyT');
    await b.until('bridge', 'open');
    await b.walk(undefined, 0, 0.3);
    await b.keyboard.down('ArrowLeft');
    await b.waitForSelector('canvas[data-area=advanced]');
    await b.waitForFunction(() => +document.querySelector('canvas').dataset.x < 6);
    await b.keyboard.up('ArrowLeft');
    await b.waitForTimeout(1500);
    await b.evaluate(() => {
      const { dataset } = document.querySelector('canvas');
      window.ways = [];
      (function look() {
        if (dataset.sign) window.ways.push(parseInt(dataset.sign));
        if (dataset.area === 'advanced') requestAnimationFrame(look);
      })();
    });
    assert.equal((await letter('advanced', 2)).status, 200);
    await b.ask();
    await b.greeted(1);
    assert.deepEqual((await b.evaluate(() => window.ways)).filter((x) => Math.abs(x - 195) > 3 && x < 330), []);
    await b.photo(out + '/bubbles-visit.png');
    // Home again, over the bridge.
    const then = await b.follow();
    assert.deepEqual([then.label, then.bridge], ['להקשיב', 'open']);
  }
  await Promise.all([shaked(), yuval()]);
  assert.equal(rows().length, 2);
  await end();
  console.log('On the swing, upstairs, with a present and on her sister’s island, passed');
}

// No microphone, no permission, and a question that takes long.
async function denied() {
  const { rows, girl, end } = await family({ advanced: all(11), beginner: all(1) }),
    page = await girl('advanced', { permissions: [] });
  await page.near();
  await page.keyboard.press('KeyE');
  await page.told('צריך לאשר את המיקרופון כדי להפריח בועה');
  assert.deepEqual(await microphones(page), ['audio refused']);
  const then = await page.state();
  assert.deepEqual([then.bubble, then.activity, then.label], ['', '', 'להפריח']);
  // She plays on, and may try again whenever she likes.
  await page.step('ArrowLeft');
  await page.step('ArrowLeft');
  assert.notEqual((await page.state()).x, then.x);
  await page.context().grantPermissions(['microphone']);
  // The browser may take its time to ask. Until she has answered nothing runs,
  // and whoever goes on meanwhile has not given her voice.
  await page.evaluate(() => {
    const { getUserMedia } = navigator.mediaDevices;
    navigator.mediaDevices.getUserMedia = async function (wish) {
      await new Promise((resolve) => (window.answer = resolve));
      return getUserMedia.call(this, wish);
    };
  });
  await page.near();
  await page.keyboard.press('KeyE');
  await page.until('bubble', 'ask');
  await page.waitForTimeout(1200);
  assert.equal((await page.state()).bubble, 'ask');
  await page.step('ArrowLeft');
  await page.step('ArrowLeft');
  await page.until('bubble', '');
  await page.evaluate(() => window.answer());
  await page.waitForFunction((ended) => window.ears[1]?.stream?.getTracks()[0].readyState === ended, 'ended');
  assert.equal((await page.state()).bubble, '');
  // And with an answer it goes its way.
  await page.near();
  await page.keyboard.press('KeyE');
  await page.until('bubble', 'ask');
  await page.evaluate(() => window.answer());
  await page.until('bubble', 'speak');
  // A phone without any microphone, or with one that somebody else holds.
  await page.waitForTimeout(1000);
  await page.keyboard.press('KeyE');
  await page.until('bubble', '');
  for (const [name, text] of [['NotFoundError', 'לא נמצא מיקרופון במכשיר הזה'], ['NotReadableError', 'המיקרופון תפוס כרגע. אפשר לנסות שוב']]) {
    await page.evaluate((name) => (navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', name))), name);
    await page.keyboard.press('KeyE');
    await page.told(text);
    await page.until('activity', '');
  }
  assert.deepEqual([rows(), page.voices()], [[], []]);
  await end();
  console.log('Permission refused, given late and given too late, and no microphone, passed');
}

// Whatever ends a recording before its time ends it for good.
async function interrupted() {
  const { home, rows, girl, end } = await family({ advanced: all(14), beginner: all(3) }),
    page = await girl('advanced');
  const begin = async () => {
    await page.near();
    await page.keyboard.press('KeyE');
    await page.until('bubble', 'speak');
    await page.waitForTimeout(1100);
  };
  const over = async (why) => {
    await page.until('bubble', '');
    await page.until('activity', '');
    assert((await microphones(page)).every((ear) => ear === closed), why);
    assert.deepEqual([rows(), page.voices()], [[], []], why);
  };
  await begin();
  await page.keyboard.press('KeyE');
  await over('her own button');
  assert.equal((await page.state()).toast, '');
  await begin();
  await page.step('ArrowLeft');
  await page.step('ArrowLeft');
  await over('walking away');
  await begin();
  await page.evaluate(hide);
  await page.waitForFunction((closed) => window.ears.at(-1).stream.getTracks()[0].readyState === closed, 'ended');
  await page.evaluate(show);
  await page.told('ההקלטה נעצרה. אפשר לנסות שוב');
  await over('another app');
  await begin();
  await page.evaluate(() => {
    const [track] = window.ears.at(-1).stream.getTracks();
    track.stop();
    track.dispatchEvent(new Event('ended'));
  });
  await over('the microphone was taken away');
  // The page is loaded again in the middle of it.
  await begin();
  await page.reload();
  await page.waitForSelector('canvas[data-area=advanced][data-hour]');
  await frames(page, 6);
  assert.deepEqual([await microphones(page), rows(), page.voices()], [[], [], []]);
  // Looks at the server in between change nothing for her.
  await begin();
  await home.enter('beginner');
  await page.ask();
  assert.equal((await page.state()).bubble, 'speak');
  // The sun sets while she speaks: nothing is sent any more.
  home.leave('advanced', 2000);
  await page.ask();
  await page.waitForURL((url) => url.pathname === '/');
  assert.deepEqual([rows(), page.voices()], [[], []], 'the night');
  assert.deepEqual(JSON.parse(await page.evaluate(() => sessionStorage.getItem('hearing'))), [closed]);
  await end();
  console.log('Cancelled, walked away, another app, no microphone any more and the night, passed');
}

// The way to the server: an answer that gets lost, no connection, and a server
// that is not well. She is never told more than what is true.
async function lost() {
  const { home, rows, girl, end } = await family({ advanced: all(13), beginner: all(13) }),
    page = await girl('advanced');
  const sent = [];
  page.on('request', (r) => r.method() === 'POST' && r.url().includes('/voice') && sent.push(new URL(r.url()).searchParams.get('id')));
  await page.near();
  // An ordinary look at the world would tell her too, so there is none now.
  let then,
    deaf = false;
  await page.route('**/api/world?game=1', (route) => (deaf ? route.abort('failed') : route.fallback()));
  await mishap(page, voice, async (route) => {
    // It arrives, and only the answer does not.
    deaf = true;
    await route.fetch();
    await page.until('bubble', 'send');
    await page.waitForTimeout(1500);
    then = [rows().length, (await page.state()).bubble];
    await route.abort('failed');
  });
  await page.speak();
  // Only now: a look before the second try would have told her, and rightly so.
  deaf = false;
  assert.deepEqual(then, [1, 'send'], 'it does not leave before she knows');
  assert.equal(sent.length, 2);
  assert.equal(sent[0], sent[1], 'the same letter, not another one');
  assert.deepEqual([rows().map((r) => r.id), rows('voice_receipts').length], [[sent[0]], 1]);
  await page.until('bubble', 'there');
  // Her sister has heard it, from another device.
  assert.equal((await home.voice('beginner', 'DELETE', sent[0])).status, 200);
  await page.ask();
  await page.until('bubble', '');

  // No connection at all: the bubble stays with her, and says so.
  await page.near();
  let way = 'offline';
  await page.route(voice, (route) => (way === 'offline' ? route.abort('internetdisconnected') : way === 'ill' ? route.fulfill({ status: 503, contentType: 'text/html', body: '<h1>Service unavailable</h1>' }) : route.fallback()));
  sent.length = 0;
  await page.keyboard.press('KeyE');
  await page.until('bubble', 'send');
  await page.told('אין חיבור כרגע. הבועה שומרת על הקול שלך');
  assert.deepEqual([(await page.state()).bubble, rows()], ['send', []]);
  // She plays on, and the bubble waits over the station.
  await page.step('ArrowLeft');
  await page.step('ArrowLeft');
  way = 'ill';
  await page.ask();
  await page.waitForTimeout(1500);
  assert.deepEqual([(await page.state()).bubble, rows()], ['send', []]);
  way = 'open';
  await page.ask();
  await page.until('bubble', 'fly');
  assert.deepEqual([...new Set(sent)], rows().map((r) => r.id), 'still the same letter');
  await page.until('bubble', 'there');

  // It has arrived, every answer is lost, and the next look at the world tells.
  const [row] = rows();
  assert.equal((await home.voice('beginner', 'DELETE', row.id)).status, 200);
  await page.ask();
  await page.until('bubble', '');
  await page.route(voice, async (route) => {
    if (way !== 'mute') return route.fallback();
    await route.fetch();
    await route.abort('failed');
  });
  way = 'mute';
  await page.near();
  await page.keyboard.press('KeyE');
  await page.until('bubble', 'send');
  await page.waitForTimeout(300);
  if ((await page.state()).bubble === 'send') await page.ask();
  await page.until('bubble', 'fly');
  assert.equal(rows().length, 1);
  way = 'open';
  await end();
  console.log('A lost answer, no connection, a server that is not well and a late confirmation, passed');
}

// Hearing it: broken off, without a connection, and to the end at last.
async function broken() {
  const { home, rows, girl, end } = await family({ advanced: all(12), beginner: all(16) }),
    id = 'a1b2c3d4-0000-4000-8000-000000000001';
  await home.enter('advanced');
  assert.equal((await home.voice('advanced', 'POST', id, silence(5))).status, 200);
  const page = await girl('beginner'),
    // Reads from the page itself which sound is still playing.
    listen = async () => {
      await page.near();
      await page.keyboard.press('KeyE');
    };
  await page.until('letter', 'wait');
  // She goes away in the middle of it.
  await listen();
  await page.until('letter', 'sing');
  await page.waitForTimeout(1200);
  await page.step();
  await page.step();
  await page.until('activity', '');
  await page.until('letter', 'wait');
  assert.deepEqual([page.voices(), rows().length], [['GET voice'], 1]);
  // Another app comes to the front.
  await listen();
  await page.until('letter', 'sing');
  await page.waitForTimeout(700);
  await page.evaluate(hide);
  await page.waitForTimeout(400);
  await page.evaluate(show);
  await page.until('letter', 'wait');
  assert.equal(rows().length, 1);
  // No connection when she wants to hear it, then an answer without a sound.
  await mishap(page, voice, (route) => route.abort('internetdisconnected'));
  await listen();
  await page.told('אין חיבור כרגע. הבועה תחכה לך');
  await page.until('letter', 'wait');
  const damaged = (route) => (route.request().method() === 'GET' ? route.fulfill({ status: 200, contentType: kind, body: Buffer.from('not a voice') }) : route.fallback());
  await page.route(voice, damaged);
  await listen();
  await page.told(unheard);
  await page.until('letter', 'wait');
  assert.deepEqual([rows().length, page.voices().slice(-2), page.voices().includes('DELETE voice')], [1, ['GET voice', 'GET voice'], false]);
  // Even if she lets go of it now: the Worker keeps the one that did not arrive.
  await page.waitForTimeout(700);
  await page.click('#pick1');
  await page.told('הבועה שלמה. אפשר לנסות להקשיב שוב');
  assert.deepEqual([rows().length, page.voices().at(-1), (await page.state()).letter, await page.isVisible('#choices')], [1, 'DELETE voice', 'wait', false]);
  await page.unroute(voice, damaged);
  // Damaged only once: it is fetched again, and she does not notice.
  await mishap(page, voice, damaged);
  await listen();
  await page.until('letter', 'sing');
  await page.waitForTimeout(700);
  await page.step();
  await page.until('activity', '');
  await page.until('letter', 'wait');
  assert.equal(rows().length, 1);
  // To the end. The server does not hear of it, so it is told once more, and
  // she does not get the same bubble twice.
  let deaf = true;
  await page.route(voice, (route) => (deaf && route.request().method() === 'DELETE' ? route.abort('failed') : route.fallback()));
  await listen();
  await page.until('letter', 'sing');
  await page.keyboard.press('KeyT');
  await page.until('letter', '');
  assert.equal(page.voices().at(-1), 'DELETE voice');
  assert.equal(rows().length, 1);
  const heard = page.voices().filter((r) => r === 'GET voice').length;
  await page.ask();
  await page.waitForTimeout(500);
  assert.deepEqual([(await page.state()).letter, (await page.state()).label], ['', 'להפריח']);
  deaf = false;
  const told = page.waitForResponse((r) => r.request().method() === 'DELETE');
  await page.ask();
  await told;
  assert.deepEqual(rows(), []);
  assert.equal(page.voices().filter((r) => r === 'GET voice').length, heard);
  await end();
  console.log('Broken off, without a connection, damaged, and heard to the end, passed');
}

// A bubble in which her device finds no sound. Listening never takes it away,
// not even when she goes on while the page still looks for the reason. Another
// device may play it, and nobody but herself can let it go.
async function spoiled() {
  const { home, rows, girl, end } = await family({ advanced: all(12), beginner: all(12) }),
    [one, two, three] = [2, 3, 4].map((n) => 'a1b2c3d4-0000-4000-8000-00000000000' + n),
    page = await girl('beginner', { init: device }),
    set = (values) => page.evaluate((values) => void Object.assign(window, values), values),
    listen = async () => {
      await page.near();
      await page.keyboard.press('KeyE');
    },
    // It waits as before, and the Worker was not asked to delete anything.
    stays = async () => {
      await page.until('letter', 'wait');
      assert.deepEqual([rows().length, page.voices().includes('DELETE voice')], [1, false]);
    },
    offered = () => page.isVisible('#choices');
  await home.enter('advanced');
  assert.equal((await home.voice('advanced', 'POST', one, silence(5))).status, 200);
  await page.until('letter', 'wait');
  // She stops it, walks away, or looks at something else, in the very moment in
  // which the page asks whether it plays anything, or which file this is.
  const button = () => page.keyboard.press('KeyE'),
    steps = async () => {
      await page.step();
      await page.step();
    },
    away = async () => {
      await page.evaluate(hide);
      await page.waitForTimeout(300);
      await page.evaluate(show);
    };
  await set({ refuses: 'bubbles' });
  for (const [slow, stop] of [['silence', button], ['silence', away], ['print', steps], ['print', button]]) {
    await set({ slow });
    await listen();
    await page.waitForFunction((slow) => window.held === slow, slow);
    await page.waitForTimeout(700);
    await stop();
    await page.until('activity', '');
    await page.evaluate(() => window.go());
    await page.waitForTimeout(600);
    await stays();
    assert.equal(await offered(), false);
  }
  // A device that plays nothing at all right now: that tells nothing about it.
  await set({ slow: '', refuses: 'all' });
  await listen();
  await page.told('המכשיר הזה לא מצליח להשמיע בועות. הבועה תחכה לך');
  await stays();
  assert.equal(await offered(), false);
  // It plays others, but not this one. She is told, and she may choose. A touch
  // in the moment when that appears does not count.
  await set({ refuses: 'bubbles' });
  await page.evaluate(() => {
    const box = document.getElementById('choices');
    new MutationObserver((_, watch) => {
      if (box.hidden) return;
      watch.disconnect();
      document.getElementById('pick1').click();
      window.hasty = true;
    }).observe(box, { attributes: true });
  });
  await listen();
  await page.told(unheard);
  await stays();
  await page.waitForFunction(() => window.hasty);
  await page.waitForTimeout(700);
  await stays();
  assert.deepEqual([await page.getAttribute('#pick1', 'aria-label'), (await page.state()).label], ['לפוצץ', 'להקשיב']);
  await page.photo(out + '/bubbles-spoiled.png');
  // Her button only ever listens, however often she presses it.
  const asked = page.voices().length;
  await listen();
  await page.until('letter', 'call');
  await stays();
  assert.deepEqual([page.voices().length, await offered()], [asked + 2, true]);
  // It is offered at the station only.
  await steps();
  await page.waitForSelector('#choices', { state: 'hidden' });
  // On another device of hers it sounds, and then it is gone here as well.
  const tablet = await girl('beginner');
  await tablet.until('letter', 'wait');
  await tablet.near();
  await tablet.keyboard.press('KeyE');
  await tablet.until('letter', 'sing');
  await tablet.until('letter', '');
  await tablet.waitForTimeout(500);
  assert.deepEqual(rows(), []);
  await tablet.close();
  await page.ask();
  await page.until('letter', '');
  assert.equal(page.voices().includes('DELETE voice'), false);
  // One that no browser understands, as an older Worker might have kept it. It
  // stands in the way of every other one until she lets go of it herself.
  await set({ refuses: '' });
  assert.equal((await home.voice('advanced', 'POST', two, silence(5))).status, 200);
  home.spoil(silence(5, { opus: opusHead({ channels: 0 }) }));
  assert.equal((await home.voice('advanced', 'POST', three, silence(5))).status, 409, 'it stands in the way');
  await page.until('letter', 'wait');
  await listen();
  await page.told(unheard);
  await stays();
  // The connection is gone just when it should go: it stays as well.
  await page.route(voice, (route) => (route.request().method() === 'DELETE' ? route.abort('internetdisconnected') : route.fallback()));
  await page.waitForTimeout(700);
  await page.click('#pick1');
  await page.told('אין חיבור כרגע. הבועה תחכה לך');
  assert.deepEqual([rows().length, (await page.state()).letter, await offered()], [1, 'wait', true]);
  await page.unroute(voice);
  await page.click('#pick1');
  await page.told('הבועה התפוצצה. אפשר לבקש משקד בועה חדשה');
  await page.until('letter', '');
  assert.deepEqual([rows(), (await page.state()).label, await offered()], [[], 'להפריח', false]);
  assert.equal((await home.voice('advanced', 'POST', three, silence(5))).status, 200);
  await page.until('letter', 'wait');
  await listen();
  await page.until('letter', 'sing');
  await page.until('letter', '');
  await page.waitForTimeout(500);
  assert.deepEqual(rows(), []);
  await end();
  console.log('A bubble without a sound: stopped at every step, heard on another device, and let go only by herself, passed');
}

// The files for the bubbles do not come at first. The next touch asks for them
// again, also in a browser that never repeats an import that has failed.
async function parts() {
  const { girl, end } = await family({ advanced: all(12), beginner: all(12) }),
    page = await girl('advanced');
  let gone = true;
  await page.route('**/game/soap.js', (route) => (gone ? route.abort('internetdisconnected') : route.fallback()));
  await page.near();
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press('KeyE');
    await page.told('אין חיבור כרגע. אפשר לנסות שוב');
    await page.waitForFunction(() => !document.getElementById('toast').textContent);
  }
  gone = false;
  await page.speak();
  await end();
  console.log('The part for the bubbles that does not come at first, passed');
}

// The same girl on two devices.
async function tabs() {
  const { home, rows, girl, end } = await family({ advanced: all(11), beginner: { math: 2, english: 11, reading: 0 } }),
    pages = await Promise.all([girl('advanced'), girl('advanced')]);
  await Promise.all(pages.map((page) => page.near()));
  // Both speak at once. One of them is first, and nothing is written over.
  await Promise.all(pages.map((page) => page.keyboard.press('KeyE')));
  await Promise.all(pages.map((page) => page.until('bubble', 'speak')));
  const ends = await Promise.all(pages.map((page) => page.waitForFunction(() => /fly|gone/.exec(document.querySelector('canvas').dataset.bubble)?.[0]).then((h) => h.jsonValue())));
  assert.deepEqual([...ends].sort(), ['fly', 'gone']);
  const late = pages[ends.indexOf('gone')];
  await late.told('הבועה הקודמת עוד מחכה ליובל');
  assert.deepEqual([rows().length, rows('voice_receipts').length], [1, 1]);
  await late.waitForFunction(() => document.getElementById('action').dataset.current === 'wait');
  const [row] = rows();
  await Promise.all(pages.map((page) => page.close()));
  // Her sister listens on two devices as well. What the second one says about it
  // comes late, when the next bubble is there already. That one stays.
  const twins = await Promise.all([girl('beginner'), girl('beginner')]);
  await Promise.all(twins.map((page) => page.near()));
  let go;
  const gate = new Promise((resolve) => (go = resolve));
  await twins[1].route(voice, async (route) => {
    if (route.request().method() === 'DELETE') await gate;
    await route.fallback();
  });
  await Promise.all(twins.map((page) => page.keyboard.press('KeyE')));
  await Promise.all(twins.map((page) => page.until('letter', 'sing')));
  await Promise.all(twins.map((page) => page.until('letter', '')));
  assert.deepEqual(twins.map((page) => page.voices()), [['GET voice', 'DELETE voice'], ['GET voice', 'DELETE voice']]);
  await twins[0].waitForFunction(() => document.getElementById('action').dataset.current === 'bubble');
  assert.deepEqual(rows(), []);
  await home.enter('advanced');
  const next = 'a1b2c3d4-0000-4000-8000-000000000002',
    answer = twins[1].waitForResponse((r) => r.request().method() === 'DELETE');
  assert.equal((await home.voice('advanced', 'POST', next, silence(5))).status, 200);
  go();
  assert.equal((await answer).status(), 200);
  assert.deepEqual(rows().map((r) => r.id), [next]);
  assert.notEqual(row.id, next);
  // The next one is heard on one device, and disappears on the other.
  await Promise.all(twins.map((page) => page.ask()));
  await Promise.all(twins.map((page) => page.until('letter', 'wait')));
  await twins[0].keyboard.press('KeyE');
  await twins[0].until('letter', 'sing');
  await twins[0].until('letter', '');
  await twins[1].keyboard.press('KeyE');
  await twins[1].until('letter', '');
  assert.deepEqual(rows(), []);
  assert.equal((await twins[1].state()).label, 'להפריח');
  await end();
  console.log('Two devices of one girl, speaking and hearing, passed');
}

// Little time: nothing begins in the last seconds, and what is late is late.
async function evening() {
  const { home, rows, girl, grown, end } = await family({ advanced: all(12), beginner: all(12) }),
    page = await girl('advanced');
  await page.near();
  home.leave('advanced', 7900);
  await page.ask();
  await page.keyboard.press('KeyE');
  await page.told('כבר ערב. נפריח בועה בפעם הבאה');
  assert.deepEqual(await microphones(page), []);
  // More time, and the voice arrives a moment after the end.
  await grown(() => home.allow('advanced'));
  await page.ask();
  await page.until('hour', 'day');
  await page.near();
  const visit = home.visit('advanced');
  await mishap(page, voice, async (route) => {
    home.leave('advanced', -10);
    await route.fallback();
  });
  await page.keyboard.press('KeyE');
  await page.until('bubble', 'speak');
  await page.waitForFunction(() => /gone|fly/.test(document.querySelector('canvas').dataset.bubble));
  assert.deepEqual([(await page.state()).bubble === 'fly', rows()], [false, []]);
  assert.equal(home.visit('advanced').ends - home.visit('advanced').since, visit.ends - visit.since, 'and the visit is not longer');
  await page.close();
  // The sun sets while she listens: the bubble is there the next time.
  await home.enter('beginner');
  await grown(() => home.allow('advanced'));
  assert.equal((await home.voice('beginner', 'POST', 'a1b2c3d4-0000-4000-8000-000000000004', silence(5))).status, 200);
  const next = await girl('advanced');
  await next.near();
  await next.keyboard.press('KeyE');
  await next.until('letter', 'sing');
  home.leave('advanced', 2000);
  await next.ask();
  await next.waitForURL((url) => url.pathname === '/');
  assert.deepEqual([rows().length, next.voices()], [1, ['GET voice']]);
  await next.close();
  await end();
  console.log('The last seconds, a voice that comes too late and the night while she listens, passed');
}

// Before stage 11 there is nothing. Then both worlds get it in the same moment,
// even while they play, and it stays quiet for whoever wants less motion.
async function unlock() {
  const stages = { advanced: all(10), beginner: all(2) },
    { home, rows, girl, grown, end } = await family(stages),
    [a, b] = await Promise.all([girl('advanced'), girl('beginner', { reducedMotion: 'reduce' })]);
  const land = island('beginner', stages.beginner, true),
    at = vantage('beginner', land, land.spots.find((s) => s.id === 'blower'));
  await b.walk(origin.beginner + at.x, at.z);
  assert.notEqual((await b.state()).item, 'blower');
  assert.equal((await home.voice('beginner', 'POST', 'a1b2c3d4-0000-4000-8000-000000000003', silence(5))).status, 403);
  await grown(() => home.award('advanced', { reading: 1 }));
  await Promise.all([a.refresh(), b.refresh()]);
  await b.until('item', 'blower');
  await a.near();
  // Without motion it is the same story in still pictures.
  await b.speak();
  await b.waitForTimeout(1200);
  await b.photo(out + '/bubbles-calm.png');
  await b.until('bubble', 'there');
  assert.deepEqual(rows().map((r) => r.recipient), ['advanced']);
  // Something new grows while she listens.
  await a.ask();
  await a.until('letter', 'wait');
  await a.keyboard.press('KeyE');
  await a.until('letter', 'sing');
  await grown(() => home.award('advanced', { english: 1 }));
  await a.ask();
  await a.waitForTimeout(500);
  assert.equal((await a.state()).letter, 'sing');
  await a.until('letter', '');
  assert.deepEqual(rows(), []);
  await end();
  console.log('From stage 10 to 11 in both worlds, without motion and through an unlock, passed');
}

// A present in her hands and beside the station, a companion who is changed,
// and a walk over the bridge with a bubble above.
async function presents() {
  const { home, rows, girl, end } = await family({ advanced: all(20), beginner: all(20) }),
    page = await girl('advanced');
  const goTo = async (id) => {
    const land = island('advanced', all(20)),
      at = vantage('advanced', land, land.spots.find((q) => q.id === id));
    await page.walk(origin.advanced + at.x, undefined, 0.14);
    await page.walk(origin.advanced + at.x, at.z, 0.14);
    await page.until('item', id);
  };
  await goTo('rose');
  await page.keyboard.press('KeyE');
  await page.until('holding', 'advanced.rose');
  await page.near();
  // Her hands are full, here as everywhere: first she puts it down.
  assert.deepEqual([(await page.state()).label, await page.isVisible('#gardenAction')], ['ביד', false]);
  await page.keyboard.press('KeyE');
  await page.told('חפשי דשא פנוי');
  assert.deepEqual([(await page.state()).bubble, await microphones(page)], ['', []]);
  // As near to the station as a present may stand, wherever exactly she stops.
  const [x, z] = bubbleSite.advanced,
    slack = [-0.15, 0, 0.15],
    near = Array.from({ length: 400 }, (_, i) => ({ x: x + 0.15 * ((i % 20) - 10), z: z + 0.15 * (Math.floor(i / 20) - 2) }))
      .filter((q) => slack.every((a) => slack.every((b) => freePoint([], 'advanced', q.x + a, q.z + b))))
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  await page.walk(origin.advanced + near.x, near.z - 1.22, 0.1);
  await page.waitForFunction(() => document.getElementById('action').dataset.current === 'place');
  await page.keyboard.press('KeyE');
  await page.until('placed', '1');
  const mine = home.gifts();
  assert(Math.hypot(mine[0].x - x, mine[0].z - z) < 2.3, 'it stands beside the station');
  // Between the two of them both have their own button.
  const between = async () => {
    await page.walk(origin.advanced + (mine[0].x + x) / 2, (mine[0].z + z) / 2);
    await page.until('item', 'blower');
    assert.equal((await page.state()).label, 'להרים');
  };
  await between();
  assert.equal(await page.textContent('#gardenAction'), 'להפריח');
  await page.photo(out + '/bubbles-present.png');
  // A bubble without a sound can be let go beside the present as well.
  await home.enter('beginner');
  assert.equal((await home.voice('beginner', 'POST', 'a1b2c3d4-0000-4000-8000-000000000005', silence(5))).status, 200);
  home.spoil(silence(5, { opus: opusHead({ channels: 0 }) }));
  await page.until('letter', 'wait');
  await page.click('#gardenAction');
  await page.told(unheard);
  await page.until('letter', 'wait');
  await between();
  await page.photo(out + '/bubbles-choice.png');
  await page.click('#pick1');
  await page.until('letter', '');
  assert.deepEqual([rows(), (await page.state()).label, await page.textContent('#gardenAction')], [[], 'להרים', 'להפריח']);
  await page.click('#gardenAction');
  await page.until('bubble', 'speak');
  await page.until('bubble', 'fly');
  assert.deepEqual(home.gifts(), mine);
  // She walks away from it, and it arrives all the same.
  await page.step('ArrowLeft');
  await page.click('#pet1');
  await page.until('pet', 'phoenix');
  await page.walk(undefined, 0, 0.3);
  await page.keyboard.down('ArrowRight');
  await page.waitForSelector('canvas[data-area=beginner]');
  await page.keyboard.up('ArrowRight');
  await page.until('bubble', 'there');
  assert.equal(rows().length, 1);
  assert.deepEqual(home.gifts(), mine);
  // Over there stands her sister's blower. It is not for her.
  await page.walk(40.9, -4.72);
  assert.notEqual((await page.state()).item, 'blower');
  await end();
  console.log('With a present in her hands, another companion and over the bridge, passed');
}

// The folder for trying it without a server (family-preview.mjs): both worlds
// side by side, the same pages and the same Worker code.
async function preview() {
  const folder = out + '/sisters-preview';
  execFileSync(process.execPath, [fileURLToPath(new URL('./family-preview.mjs', import.meta.url)), folder, 'sisters']);
  const { url, close } = await shelf(folder),
    page = await browser.newPage({ viewport: { width: 1180, height: 700 } }),
    wrong = [];
  page.setDefaultTimeout(90000);
  await page.addInitScript(sparing);
  page.on('pageerror', (e) => wrong.push(e.message));
  page.on('response', (r) => r.status() >= 400 && !r.url().endsWith('/favicon.ico') && wrong.push(r.status() + ' ' + new URL(r.url()).pathname));
  await page.goto(url);
  // Her world, once it is awake, and not the one from before it was loaded again.
  const world = async (girl) => {
      const frame = await (await page.$('#' + girl + 'Page')).contentFrame();
      await frame.waitForFunction(() => !window.known && document.querySelector('canvas[data-hour=day]'));
      await frame.evaluate(() => Object.assign(window, { known: true, paint: false }));
      return frame;
    },
    until = (frame, key, value) => frame.waitForFunction(([k, v]) => document.querySelector('canvas').dataset[k] === v, [key, value]),
    told = (frame, text) => frame.waitForFunction((text) => document.getElementById('toast').textContent === text, text);
  // To the blower with the arrow keys, and on it with the button.
  async function use(girl, frame) {
    const [x, z] = bubbleSite[girl],
      d = Math.sign(x);
    await page.focus('#' + girl + 'Page');
    for (const [key, name, goal, way] of [['ArrowUp', 'z', z + 0.7, -1], [d > 0 ? 'ArrowRight' : 'ArrowLeft', 'x', origin[girl] + x - 0.5 * d, d]]) {
      await page.keyboard.down(key);
      await frame.waitForFunction(([n, g, w]) => +document.querySelector('canvas').dataset[n] * w >= g * w, [name, goal, way]);
      await page.keyboard.up(key);
    }
    await frame.waitForSelector('#action[data-item=blower]');
    await page.keyboard.press('KeyE');
  }
  const [a, b] = [await world('advanced'), await world('beginner')];
  assert.match(await page.textContent('#hint'), /להפריח/);
  await use('advanced', a);
  await until(a, 'bubble', 'fly');
  await page.waitForFunction(() => document.getElementById('hint').textContent.startsWith('בועה מחכה ליובל'));
  await until(b, 'letter', 'wait');
  await use('beginner', b);
  await until(b, 'letter', 'sing');
  await until(b, 'letter', '');
  await told(a, 'יובל שמעה את הבועה שלך ♡');
  // Without a connection nothing arrives, and with one it does.
  await page.click('[data-group=net][value=off]');
  await page.focus('#beginnerPage');
  await page.keyboard.press('KeyE');
  await told(b, 'אין חיבור כרגע. הבועה שומרת על הקול שלך');
  await page.click('[data-group=net][value=on]');
  await until(b, 'bubble', 'fly');
  await page.click('[data-group=stage][value="20"]');
  const grown = await world('advanced');
  await until(grown, 'letter', 'wait');
  // She comes in again, and the bubble greets her.
  await page.evaluate(() => (document.getElementById('advancedPage').contentDocument.body.dataset.left = 'yes'));
  await page.click('[data-enter=advanced]');
  await page.waitForFunction(() => {
    const { contentDocument: inner } = document.getElementById('advancedPage');
    return !inner.body?.dataset.left && inner.querySelector('canvas')?.dataset.sign;
  });
  // On a phone one of them plays, and then the other one.
  await page.setViewportSize({ width: 390, height: 780 });
  assert.equal(await page.isVisible('#beginner'), false);
  await page.waitForFunction(() => !document.getElementById('beginnerPage').contentDocument.querySelector('canvas'));
  await page.click('[data-group=seen][value=beginner]');
  await world('beginner');
  assert.equal(await page.isVisible('#advanced'), false);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(wrong, []);
  await page.close();
  close();
  console.log('The preview with both worlds, on a wide and on a small screen, passed');
}

const scenarios = { there, together, called, denied, interrupted, lost, broken, spoiled, parts, tabs, evening, unlock, presents, preview },
  chosen = (process.env.SCENES?.split(',') ?? Object.keys(scenarios)).map((name) => [name, scenarios[name]]);
let failed = 0;
// Three at a time: a voice takes its five seconds however busy a computer is,
// and she has to be quick enough to press a button in between.
await Promise.all(
  Array.from({ length: 3 }, async () => {
    for (let next; (next = chosen.shift()); )
      await next[1]().catch((error) => {
        failed++;
        console.error('FAILED', next[0], String(error.stack).replace(/[a-f0-9]{64}/g, '[redacted]').slice(0, 1100));
      });
  }),
);
await browser.close();
process.exit(failed ? 1 : 0);
