// Render the actual standalone demo in Chromium. This is an offline test.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { renderWorld } from '../../public/worlds-two.js';
import { children, subjects } from '../../public/game/catalog.js';
import { frames, painting, photograph, sparing } from './sparing.mjs';
const preview = resolve(process.argv[2] || 'game-preview.html');
const out = resolve(process.argv[3] || 'review');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || 'chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const errors = [];
try {
  // Every stage of all subjects together, then subjects that run ahead alone.
  const cases = Array.from({ length: 21 }, (_, i) => [i, i, i]);
  cases.push([2, 7, 0], [0, 0, 10], [0, 10, 0], [10, 0, 0], [5, 6, 3], [1, 9, 7]);
  cases.push([20, 4, 10], [3, 20, 0], [0, 16, 20], [11, 15, 14], [12, 9, 12], [17, 20, 13]);
  // Two pages for each girl, side by side, that draw only what is photographed.
  async function capture(child, cases) {
    const page = await browser.newPage({ viewport: { width: 800, height: 500 }, reducedMotion: 'reduce' }),
      proof = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (req) => {
      if (req.url() !== pathToFileURL(preview).href && !req.url().startsWith('data:')) errors.push('external dependency');
    });
    await page.addInitScript(sparing);
    await page.goto(pathToFileURL(preview).href);
    await page.waitForSelector('#ui:visible', { timeout: 20000 });
    await painting(page, false);
    await page.click('#review');
    await page.click('#compare');
    assert.equal(await page.locator('#source svg').count(), 1);
    await page.click('#close');
    for (const values of cases) {
      const state = Object.fromEntries(subjects.map((s, i) => [s, values[i]]));
      const id = child + '-' + values.join('-');
      const source = renderWorld(child, state);
      await page.evaluate(
        ([child, state]) => {
          const el = (id) => document.getElementById(id);
          if (el(child).getAttribute('aria-pressed') !== 'true') el(child).click();
          // All three sliders move first, so that the world is built once.
          for (const [key, n] of Object.entries(state)) el(key).value = n;
          el('math').dispatchEvent(new Event('change'));
          el('ui').style.visibility = 'hidden';
        },
        [child, state]
      );
      await page.waitForFunction((child) => document.querySelector('canvas').dataset.area === child, child);
      assert.equal(await page.locator('#flight').evaluate((e) => !e.hidden), state.math >= 7, id);
      assert.equal(await page.locator('#pets').evaluate((e) => !e.hidden), state.math >= 12, id);
      assert.equal(
        await page.locator('#source svg linearGradient').first().getAttribute('id'),
        'sky' + (child === 'advanced' ? 's' : 'u') + '-' + values.join('-')
      );
      await frames(page, 2);
      const jpg = await photograph(page, { type: 'jpeg', quality: 90, path: out + '/' + id + '.jpg' });
      assert.ok(jpg.length > 6000, 'empty frame ' + id);
      proof.push(
        '<section><h2>' +
          children[child] +
          ' · ' +
          ['חשבון', 'אנגלית', 'שפה'].map((s, i) => s + ' ' + values[i]).join(' / ') +
          '</h2><div><figure>' +
          source +
          '<figcaption>שיעורי הבית</figcaption></figure><figure><img alt="משחק" src="data:image/jpeg;base64,' +
          jpg.toString('base64') +
          '"><figcaption>המשחק בתלת־ממד</figcaption></figure></div></section>'
      );
    }
    await page.close();
    console.log('Captured', child, cases.length);
    return proof;
  }
  const half = Math.ceil(cases.length / 2),
    parts = Object.keys(children).flatMap((child) => [cases.slice(0, half), cases.slice(half)].map((list) => capture(child, list)));
  const proof = (await Promise.all(parts)).flat();
  assert.deepEqual(errors, []);
  const report = `<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>שני איים · בדיקת התאמה</title>
    <style>body{margin:auto;max-width:1440px;background:#171831;color:#fff3e6;font:16px Arial;padding:3%}figure{margin:0;text-align:center}div{display:grid;grid-template-columns:1fr 1fr;gap:1.2%}img,svg{width:100%;border-radius:14px;display:block}figcaption{margin:9px}h2{font-size:1.15rem}section{margin:3.1em 0;break-inside:avoid}p{line-height:1.5;color:#ede5ff}@media(max-width:660px){div{grid-template-columns:1fr}}</style>
    <h1>שני איים · השוואה לאיור המקורי</h1>
    <p>כל התמונות מבוססות על שלבי דמה. לכל ילדה מוצגים שלבים 0 עד 20 ושנים־עשר שילובים נוספים. במחשב האיור המקורי נמצא מימין. בטלפון הוא מופיע מעל צילום המשחק.</p>
    ${proof.join('')}</html>`;
  writeFileSync(out + '/world-review.html', report);
  console.log('Standalone WebGL comparisons', proof.length, 'bytes', readFileSync(out + '/world-review.html').length);
  const sheet = await browser.newPage({ viewport: { width: 1300, height: 865 } });
  await sheet.goto(pathToFileURL(out + '/world-review.html').href);
  await sheet.addStyleTag({
    content:
      'body{padding:8px}h1,p,figcaption{display:none}section{margin:0 0 9px}h2{font-size:13px;margin:5px 0}div{gap:3px}img,svg{border-radius:4px}',
  });
  for (const i of [0, 1]) {
    for (let j = 0; j < cases.length; j += 6) {
      await sheet.evaluate(
        ([from, to]) => {
          document.body.style.display = 'grid';
          document.body.style.gridTemplateColumns = '1fr 1fr';
          document.body.style.columnGap = '8px';
          document.querySelectorAll('section').forEach((e, k) => (e.hidden = k < from || k >= to));
        },
        [i * cases.length + j, i * cases.length + Math.min(j + 6, cases.length)]
      );
      await sheet.screenshot({ path: out + '/sheet-' + i + '-' + j + '.png', fullPage: true });
    }
  }
} finally {
  await browser.close();
}
