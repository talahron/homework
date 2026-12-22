// Run against the single distributed HTML file. Simulated levels and
// local storage are isolated in an ephemeral, offline browser profile.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { hold, open, position } from './crossing.mjs';
const url = pathToFileURL(resolve(process.argv[2] || 'game-preview.html')).href + '?stage=10';
const out = resolve(process.argv[3] || 'review');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || 'chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1200, height: 750 }, offline: true });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('request', (req) => {
  if (!req.url().startsWith('data:') && req.url() !== url) errors.push('unexpected network');
});
page.setDefaultTimeout(65000);
const wait = (selector) => page.waitForSelector(selector, { state: 'attached' });
const shot = (name) => page.screenshot({ path: out + '/' + name + '.png' });
const settle = (n = 17) =>
  page.evaluate(
    (n) =>
      new Promise((r) => {
        const f = () => (--n <= 0 ? r() : requestAnimationFrame(f));
        requestAnimationFrame(f);
      }),
    n,
  );
async function person(id) {
  await page.click('#review');
  await page.click('#' + id);
  await page.click('#close');
  await wait('canvas[data-area=' + id + ']');
}
try {
  await page.goto(url);
  await wait('canvas[data-area=advanced]');
  await person('beginner');
  await settle();
  await page.mouse.click(810, 460);
  await wait('#action[data-current=gift]');
  await page.keyboard.press('KeyE');
  await wait('canvas[data-holding="beginner.rose"]');
  await hold(page, 'Up', 0.5);
  await open(page);
  await hold(page, 'Left', 30);
  await settle();
  assert.equal((await position(page)).surface, 'bridge');
  await shot('demo-on-bridge');
  await hold(page, 'Left', 6.25);
  await wait('#action[data-current=place]');
  await page.click('#action');
  await wait('canvas[data-placed="1"][data-holding=""]');
  await settle();
  await shot('demo-gift');
  await page.reload();
  await wait('canvas[data-area=advanced][data-placed="1"]');
  await hold(page, 'Right', 5.98);
  await wait('#action[data-current=gift]');
  await page.keyboard.press('KeyE');
  await wait('canvas[data-holding="beginner.rose"]');
  await hold(page, 'Left', -3.66);
  await wait('#action[data-current=place]');
  await page.keyboard.press('Space');
  await wait('canvas[data-placed="1"][data-holding=""]');
  await settle();
  await shot('demo-relocation');
  await person('advanced');
  await settle();
  await page.mouse.click(1039, 427);
  await wait('#action[data-current=gift]');
  await page.click('#action');
  await wait('canvas[data-holding="advanced.crystals"]');
  await hold(page, 'Left', 12.66);
  await settle();
  await shot('demo-crystal');
  await page.click('#action');
  await wait('canvas[data-placed="2"][data-holding=""]');
  await page.reload();
  await wait('canvas[data-placed="2"]');
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 }, offline: true, isMobile: true, hasTouch: true,
  });
  mobile.on('pageerror', (e) => errors.push(e.message));
  await mobile.goto(url);
  await mobile.waitForSelector('canvas[data-area=advanced]');
  const touch = await mobile.context().newCDPSession(mobile);
  await hold(mobile, 'Left', -15.35, touch);
  await hold(mobile, 'Down', 4.73, touch);
  await mobile.waitForSelector('#action[data-item=border0][data-current=gift]');
  assert.equal(await mobile.innerText('#action'), 'לקחת');
  await mobile.screenshot({ path: out + '/music-flower.png' });
  await mobile.tap('#gardenAction');
  await mobile.waitForSelector('canvas[data-activity=pick][data-holding=""]');
  await mobile.waitForSelector('#action[data-current=gift]');
  await mobile.tap('#action');
  await mobile.waitForSelector('canvas[data-holding="advanced.border0"]');
  await hold(mobile, 'Up', 0.4, touch);
  await mobile.tap('#action');
  await mobile.waitForSelector('canvas[data-placed="1"][data-holding=""]');
  await hold(mobile, 'Down', 4.73, touch);
  await mobile.waitForSelector('#action[data-item=border0][data-current=gift]');
  assert.equal(await mobile.innerText('#action'), 'כבר יש');
  await mobile.tap('#action');
  await mobile.waitForSelector('#toast:has-text("אפשר להרים")');
  assert.equal(await mobile.getAttribute('canvas', 'data-placed'), '1');
  console.log('Touch musical flower, play, carry, put and duplicate hint passed');
  assert.deepEqual(errors, []);
  console.log(
    'Standalone gift: offline flower across bridge, recipient after reload, move, crystal, reload, zero external requests passed',
  );
} catch (e) {
  console.error(await position(page).catch(() => ({})), await page.locator('body').innerText(), errors);
  await shot('gift-demo-failure');
  throw e;
} finally {
  await browser.close();
}
