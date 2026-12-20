import assert from 'node:assert/strict';
import { east, west, lane } from '../../public/game/route.js';

export const position = (page) =>
  page.locator('canvas').evaluate((el) => ({
    x: +el.dataset.x,
    z: +el.dataset.z,
    area: el.dataset.area,
    surface: el.dataset.surface,
  }));

export async function until(page, axis, sign, goal) {
  await page.waitForFunction(
    ([axis, sign, goal]) => +document.querySelector('canvas').dataset[axis] * sign >= goal * sign,
    [axis, sign, goal],
    { timeout: 135000 },
  );
}

export async function hold(page, dir, goal, session = null) {
  const sign = ['Right', 'Down'].includes(dir) ? 1 : -1;
  const axis = ['Right', 'Left'].includes(dir) ? 'x' : 'z';
  if (!session) {
    await page.keyboard.down('Arrow' + dir);
    try {
      await until(page, axis, sign, goal);
    } finally {
      await page.keyboard.up('Arrow' + dir);
    }
  } else {
    const r = await page.locator('#joystick').boundingBox();
    const x = r.x + r.width / 2,
      y = r.y + r.height / 2;
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x + (axis === 'x' ? sign * 36 : 0), y: y + (axis === 'z' ? sign * 36 : 0) }],
    });
    try {
      await until(page, axis, sign, goal);
    } finally {
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
  }
}

export async function open(page, touch = false) {
  const before = await position(page);
  if (touch) await page.tap('#travel');
  else await page.click('#travel');
  assert.deepEqual(await position(page), before);
  await page.waitForSelector('canvas[data-bridge=open]', { timeout: 35000 });
  await page.waitForTimeout(600);
  assert.deepEqual(await position(page), before);
  assert(await page.isVisible('#map'));
}
export async function trip(page, capture, session = null) {
  const { area } = await position(page);
  const direction = area === 'advanced' ? 1 : -1;
  const visitor = direction === 1 ? 'beginner' : 'advanced';
  const out = direction === 1 ? 'Right' : 'Left',
    back = direction === 1 ? 'Left' : 'Right';
  await open(page, !!session);
  const prefix = session ? 'mobile-' : 'desktop-';
  await capture(page, prefix + 'open');
  await page.evaluate(() => {
    const c = document.querySelector('canvas');
    window.samples = [];
    window.track = new MutationObserver(() => window.samples.push([+c.dataset.x, +c.dataset.z, c.dataset.area]));
    window.track.observe(c, { attributes: true, attributeFilter: ['data-x', 'data-z'] });
  });
  await hold(page, out, 30, session);
  await page.waitForTimeout(380);
  const stop = await position(page);
  assert.equal(stop.area, area);
  assert.equal(stop.surface, 'bridge');
  assert(Math.abs(stop.z) <= lane + 0.001);
  await page.waitForTimeout(370);
  assert.deepEqual(await position(page), stop);
  await capture(page, prefix + 'bridge');
  // Try to walk off the deck. The rail must keep the character on the bridge.
  await hold(page, 'Down', lane - 0.01, session);
  assert.equal((await position(page)).z, lane);
  await hold(page, 'Up', 0.39, session);
  await hold(page, out, direction === 1 ? east + 2 : west - 2, session);
  assert.equal((await position(page)).area, visitor);
  await capture(page, prefix + 'arrival');
  // No second click on the opener is necessary for the return trip.
  await hold(page, back, direction === 1 ? west - 2 : east + 2, session);
  assert.equal((await position(page)).area, area);
  const samples = await page.evaluate(() => {
    window.track.disconnect();
    return window.samples;
  });
  const edges = [];
  let maximum = 0;
  for (let i = 1; i < samples.length; i++) {
    const [x, z, id] = samples[i],
      [px, pz, old] = samples[i - 1];
    if (id !== old) edges.push(id);
    maximum = Math.max(maximum, Math.hypot(x - px, z - pz));
  }
  assert.deepEqual(edges, [visitor, area]);
  assert(maximum < 0.39, 'unexpected player jump ' + maximum);
  console.log(
    prefix + 'roundtrip passed, ' + samples.length + ' frames, maximum position step ' + maximum.toFixed(3),
  );
}
