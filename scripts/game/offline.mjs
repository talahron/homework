// Play the delivered file with the actual controls. No requests or injected game state.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { open, position, until } from './crossing.mjs';
const source = pathToFileURL(resolve(process.argv[2] || 'game-preview.html')).href + '?stage=10';
const out = resolve(process.argv[3] || 'review');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || 'chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const errors = [];
const shot = (page, name) => page.screenshot({ path: out + '/' + name + '.png' });
async function load(options) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(45000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (r.url() !== source && !r.url().startsWith('data:')) errors.push('Unexpected request');
  });
  await page.goto(source);
  await page.waitForSelector('canvas[data-area=advanced]');
  return page;
}
async function settle(page, n = 18) {
  await page.evaluate(
    (n) =>
      new Promise((resolve) => {
        const wait = () => (--n <= 0 ? resolve() : requestAnimationFrame(wait));
        requestAnimationFrame(wait);
      }),
    n,
  );
}
try {
  const page = await load({ viewport: { width: 1200, height: 750 } });
  await page.click('#review');
  await page.click('#close');
  await page.waitForFunction(() => !document.querySelector('#hint').textContent);
  await shot(page, 'shaked-wide');
  const before = await position(page);
  await page.click('#travel');
  await page.waitForSelector('canvas[data-bridge=opening]');
  await settle(page, 9);
  assert.deepEqual(await position(page), before);
  await shot(page, 'bridge-rising');
  await page.waitForSelector('canvas[data-bridge=open]');
  await settle(page, 12);
  assert.deepEqual(await position(page), before);
  await shot(page, 'bridge-open');
  // Click a real board, pause on it, then select the far bank.
  await page.mouse.click(797, 375);
  await until(page, 'x', 1, 29.64);
  await settle(page);
  const onDeck = await position(page);
  assert.equal(onDeck.surface, 'bridge');
  assert.equal(onDeck.area, 'advanced');
  assert(Math.abs(onDeck.x - 30) < 0.4);
  await shot(page, 'star-bridge');
  await page.mouse.click(1094, 490);
  await until(page, 'x', 1, 40);
  await settle(page);
  assert.equal((await position(page)).area, 'beginner');
  await shot(page, 'other-bank');
  console.log('Desktop file: stayed still while opening, tapped a plank, stopped, tapped the far shore.');
  await page.close();
  const phone = await load({
    viewport: { width: 320, height: 700 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const fits = () =>
    phone.evaluate(
      () =>
        !document.querySelector('.location') &&
        document.querySelector('nav').getBoundingClientRect().left >= 0 &&
        document.querySelector('nav').getBoundingClientRect().right <= innerWidth,
    );
  assert(await fits());
  await phone.tap('#review');
  await phone.tap('#beginner');
  await phone.tap('#mixed');
  await phone.tap('#compare');
  assert.equal(await phone.locator('#source svg linearGradient').first().getAttribute('id'), 'skyu-2-7-0');
  assert(!(await phone.isVisible('#flight')));
  await shot(phone, 'mobile-review');
  await phone.tap('#zero');
  await phone.tap('#close');
  await open(phone, true);
  assert(await fits());
  assert.equal((await position(phone)).x, 60);
  await phone.tap('#review');
  await phone.tap('#ten');
  await phone.tap('#close');
  await phone.setViewportSize({ width: 390, height: 844 });
  await phone.tap('#camera');
  await settle(phone, 20);
  await shot(phone, 'yuval-wide');
  await open(phone, true);
  await settle(phone, 15);
  await shot(phone, 'mobile-banks');
  await phone.touchscreen.tap(115, 422);
  await until(phone, 'x', -1, 30.48);
  await settle(phone);
  const half = await position(phone);
  assert.equal(half.area, 'beginner');
  assert.equal(half.surface, 'bridge');
  assert(Math.abs(half.x - 30) < 0.5);
  await shot(phone, 'mobile-crossing');
  // Continue using taps on boards visible to the left in the moving camera.
  // Aim just past the back rail to exercise the enlarged touch target.
  await phone.touchscreen.tap(40, 439);
  await until(phone, 'x', -1, 25.57);
  await settle(phone);
  await phone.touchscreen.tap(22, 491);
  await until(phone, 'x', -1, 20);
  await settle(phone);
  assert.equal((await position(phone)).area, 'advanced');
  await shot(phone, 'mobile-finish');
  assert.deepEqual(errors, []);
  console.log('Mobile file: 320px review and egg, wide view, bridge and manual taps from Yuval to Shaked passed.');
} catch (error) {
  for (const page of browser.contexts().flatMap((c) => c.pages())) {
    console.error(await position(page).catch(() => ({})));
    await shot(page, 'offline-error').catch(() => {});
  }
  throw error;
} finally {
  await browser.close();
}
