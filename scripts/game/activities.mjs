import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { origin } from '../../public/game/route.js';
import { hold, position } from './crossing.mjs';
const file = pathToFileURL(resolve(process.argv[2] || 'game-preview.html')).href + '?stage=10';
const out = resolve(process.argv[3] || 'review');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || 'chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const errors = [];
async function start(mobile) {
  const page = await browser.newPage(
    mobile
      ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 960, height: 600 } },
  );
  page.setDefaultTimeout(80000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (r.url() !== file && !r.url().startsWith('data:')) errors.push('unexpected network');
  });
  await page.goto(file);
  await page.waitForSelector('canvas[data-area=advanced]');
  await page.evaluate(() => {
    const c = document.querySelector('canvas');
    let prev;
    window.longest = 0;
    new MutationObserver(() => {
      const next = [+c.dataset.x, +c.dataset.z, c.dataset.area];
      if (prev && prev[2] === next[2])
        window.longest = Math.max(window.longest, Math.hypot(next[0] - prev[0], next[1] - prev[1]));
      prev = next;
    }).observe(c, { attributes: true, attributeFilter: ['data-x', 'data-z'] });
  });
  return page;
}
async function frames(page, n = 14, min = 580) {
  await page.evaluate(
    ([n, min]) =>
      new Promise((resolve) => {
        const start = performance.now();
        const f = () => (--n <= 0 && performance.now() - start >= min ? resolve() : requestAnimationFrame(f));
        requestAnimationFrame(f);
      }),
    [n, min],
  );
}
async function state(page, id) {
  await page.waitForFunction((id) => document.querySelector('canvas').dataset.activity === id, id);
}
const shot = (page, name) => page.screenshot({ path: out + '/' + name + '.png' });
async function visit(page, id, x, y, z, mobile = false) {
  if ((await page.getAttribute('#camera', 'aria-pressed')) !== 'true') {
    if (mobile) await page.tap('#camera');
    else await page.click('#camera');
  }
  await frames(page, 18, 1350);
  const { width, height } = page.viewportSize();
  const a = width / 48.5;
  const u = Math.round(width / 2 + a * x),
    v = Math.round(height / 2 + a * ((1.78 - y) * Math.cos(0.504) + z * Math.sin(0.504)));
  if (mobile) await page.touchscreen.tap(u, v);
  else await page.mouse.click(u, v);
  if (id === 'pick') {
    await page.waitForSelector('#action[data-item=rose][data-current=gift]');
    await page.tap('#gardenAction');
  }
  await state(page, id);
  await frames(page, 15, 990);
  console.log('Reached', id, await position(page), await page.getAttribute('#action', 'data-item'));
}
try {
  {
    const desk = await start(false);
    await visit(desk, 'drink', -9.979, 0.78, -3.095);
    await shot(desk, 'juice');
    await desk.keyboard.press('KeyE');
    await state(desk, '');
    assert.equal(await desk.getAttribute('#action', 'data-current'), 'read');
    await desk.keyboard.press('Space');
    await state(desk, 'read');
    await frames(desk);
    await shot(desk, 'story');
    await hold(desk, 'Right', -8.85);
    await state(desk, '');
    await visit(desk, 'sit', -8.13, 0.867, -4.333);
    await shot(desk, 'chair');
    await hold(desk, 'Down', -3.59);
    await state(desk, '');
    await visit(desk, 'sleep', -12.025, 3.997, -4.329);
    await shot(desk, 'nap');
    const before = await position(desk);
    await desk.keyboard.press('KeyT');
    await desk.waitForSelector('canvas[data-bridge=open]');
    assert.deepEqual(await position(desk), before);
    await state(desk, 'sleep');
    await hold(desk, 'Right', -11.31);
    await state(desk, '');
    assert(await desk.evaluate(() => window.longest < 0.37));
    console.log('Keyboard actions, movement cancellation, no jumps, bridge while sleeping passed');
    await desk.click('#review');
    await desk.locator('#math').press('Home');
    assert.equal(await desk.inputValue('#math'), '0');
    await desk.click('#close');
    await visit(desk, 'drink', -9.979, 0.78, -3.095);
    assert(!(await desk.isVisible('#flight')));
    await shot(desk, 'stir');
    await desk.close();
  }
  const mobile = await start(true);
  await mobile.tap('#review');
  await mobile.tap('#beginner');
  await mobile.tap('#close');
  await visit(mobile, 'pick', 8.48, 0.55, 4.87, true);
  await shot(mobile, 'bouquet');
  // The original bouquet and watering remain available beside the gift.
  await state(mobile, '');
  assert.equal(await mobile.getAttribute('#gardenAction', 'data-current'), 'water');
  await mobile.tap('#gardenAction');
  await state(mobile, 'water');
  await frames(mobile, 17, 1150);
  await shot(mobile, 'watering');
  const touch = await mobile.context().newCDPSession(mobile);
  await hold(mobile, 'Right', origin.beginner + 9.03, touch);
  await state(mobile, '');
  await visit(mobile, 'swim', 14.197, 0.116, 8.149, true);
  await shot(mobile, 'swimming');
  await hold(mobile, 'Left', origin.beginner + 13.7, touch);
  await state(mobile, '');
  assert(await mobile.evaluate(() => window.longest < 0.37));
  await mobile.tap('#review');
  await mobile.tap('#zero');
  await mobile.tap('#close');
  assert(!(await mobile.isVisible('#flight')));
  assert.equal(await mobile.getAttribute('#action', 'data-current'), 'jump');
  await mobile.tap('#review');
  await mobile.locator('#reading').press('Home');
  for (let i = 0; i < 7; i++) await mobile.locator('#reading').press('ArrowRight');
  assert.equal(await mobile.inputValue('#math'), '0');
  assert.equal(await mobile.inputValue('#reading'), '7');
  await mobile.tap('#close');
  await visit(mobile, 'swim', 14.197, 0.116, 8.149, true);
  assert(!(await mobile.isVisible('#flight')));
  await shot(mobile, 'floating');
  await mobile.tap('#action');
  await state(mobile, '');
  assert.equal(await mobile.getAttribute('#action', 'data-current'), 'float');
  console.log('Unhatched egg stirs at the table and floats at reading 7 without flight');
  assert.deepEqual(errors, []);
  console.log('Touch pick, water, swim, joystick cancellation and reset to egg passed');
} catch (e) {
  for (const page of browser.contexts().flatMap((c) => c.pages())) {
    console.error(await position(page), await page.locator('body').innerText(), errors);
    await shot(page, 'action-failure').catch(() => {});
  }
  throw e;
} finally {
  await browser.close();
}
