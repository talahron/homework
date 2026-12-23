// Exercise the same /game/#key=… entry as a saved family link. All keys are
// random, process-local and point at a fresh in-memory database.
import assert from 'node:assert/strict';
import { hold, trip, position } from './crossing.mjs';
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { chromium } from 'playwright-core';
import { createLocalServer } from '../../local.mjs';
import { subjects } from '../../public/game/catalog.js';
import { programs } from './household.mjs';
import { mishap } from './mishap.mjs';
import { allow } from './playtime.mjs';
const out = resolve(process.argv[2] || 'review');
mkdirSync(out, { recursive: true });
const roles = ['beginner', 'advanced', 'parent'];
const tokens = Object.fromEntries(roles.map((id) => [id, randomBytes(32).toString('hex')]));
const keys = Object.fromEntries(roles.map((id) => [createHash('sha256').update(tokens[id]).digest('hex'), id]));
const db = new DatabaseSync(':memory:');
const server = createLocalServer(db, keys);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || 'chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const errors = [],
  requests = [];
const go = (page, role, path = '/game/') => page.goto(origin + path + '#key=' + tokens[role]);
function monitor(page) {
  page.setDefaultTimeout(50000);
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.origin !== origin || url.searchParams.has('key')) errors.push('Unexpected destination');
    if (url.pathname.startsWith('/api/')) requests.push([req.method(), url.pathname + url.search]);
  });
}
const capture = (page, id) => page.screenshot({ path: out + '/' + id + '.png' });
const waitForText = (page, id, value) =>
  page.waitForFunction(([id, v]) => document.getElementById(id).textContent === v, [id, value]);
// She can play from the moment her visit has begun.
const inside = (page, id) => page.waitForSelector('canvas[data-area=' + id + '][data-hour]');
async function refresh(page) {
  const event = page.waitForResponse((r) => r.url().endsWith('/api/world?game=1'));
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await event;
}
async function homework(role, path, body) {
  const res = await fetch(origin + '/api/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + tokens[role] },
    body: body && JSON.stringify(body),
  });
  assert(res.ok);
  return res.json();
}
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 750 }, reducedMotion: 'reduce' });
  monitor(page);
  await page.goto(origin + '/game/');
  await page.waitForFunction(() => document.querySelector('#state p').textContent.includes('הקישור'));
  assert.equal(requests.length, 0);
  await allow(origin, tokens.parent);
  await go(page, 'parent');
  await page.waitForFunction(() => document.querySelector('#state p').textContent.includes('הקישור'));
  await go(page, 'beginner');
  await inside(page, 'beginner');
  assert(!(await page.isVisible('#flight')));
  assert(!(await page.isVisible('#floor')));
  // Build all 21 visual stages of each subject with the actual browser modules.
  // The Node tests check the cross-subject combinations.
  const models = await page.evaluate(async () => {
    const { Scene } = await import('/game/three.js');
    const { buildIsland } = await import('/game/island.js');
    const { createCreature } = await import('/game/creature.js');
    const { createSecond } = await import('/game/companions.js');
    const { inventory, subjects, children } = await import('/game/catalog.js');
    const { release } = await import('/game/shape.js');
    const kinds = {
      bed: 'sleep', rug: 'sit', sofa: 'sit', chair: 'sit', lamp: 'lamp', lampLow: 'lamp',
      windowLow: 'look', windowHigh: 'look', pictureLow: 'look', pictureHigh: 'look',
      table: 'drink', shelf: 'read', dresser: 'drawer',
      sprout: 'water', firEast: 'water', firWest: 'shake', firBack: 'shake',
      butterfly: 'butterfly', pond: 'swim', falls: 'splash', mushrooms: 'bounce',
      crystals: 'chime', geodes: 'chime', arch: 'pass',
      // Chapter Two
      smallBed: 'sleep', kitchen: 'sink', stove: 'cook', fridge: 'snack',
      basin: 'brush', soap: 'soap', bath: 'bath', toilet: 'flush', washer: 'spin',
      ownRug: 'sit', ownLamp: 'lamp', ownTable: 'musicbox', ownDecor: 'charm', vanity: 'groom',
      gallery: 'picture', instrument: 'play', plants: 'tend', homeGlow: 'lamp',
      raisedBed: 'tend', wonderTree: 'gather', lagoon: 'swim', raft: 'raft', grotto: 'symbol',
      gate: 'lantern', swing: 'swing', lookout: 'scope', fireflies: 'release', fountain: 'fountain',
    };
    // Rows of the catalog that are a whole room or the land itself.
    const scenery = ['sky', 'island', 'orbit', 'peaks', 'glints', 'room', 'path', 'upper', 'castle', 'saucer', 'flags', 'beacon', 'bathroom', 'ownRoom', 'trail', 'seasons', 'pavilion'];
    const signatures = {};
    for (const child of Object.keys(children))
      for (const subject of subjects) {
        const counts = [];
        for (let n = 0; n <= 20; n++) {
          const progress = { math: 0, english: 0, reading: 0, [subject]: n },
            ids = inventory(child, progress),
            { world, house, spots } = buildIsland(new Scene(), child, progress),
            fail = (text) => {
              throw Error(text + ' at ' + child + ' ' + subject + ' ' + n);
            };
          if (subject === 'math') {
            const pet = createCreature(world, child, progress),
              second = createSecond(world, child, n);
            if (pet.egg !== n < 2 || pet.canFly !== n >= 7) fail('Incorrect creature ability');
            if (!second !== n < 11 || (second && (second.egg !== (n === 11) || second.canFly !== n >= 17))) fail('Incorrect second friend');
          } else for (const id of ids) if (!scenery.includes(id) && id !== 'egg' && !spots.some((s) => s.id === id)) fail('Missing action ' + id);
          if ((house?.plan.length ?? 0) !== (subject !== 'english' || !n ? 0 : n >= 15 ? 3 : n >= 7 ? 2 : 1)) fail('Incorrect floor count');
          for (const s of spots) {
            const expected = s.color ? 'pick' : kinds[s.id];
            if (!ids.has(s.id) || !s.label || !expected || s.kind !== expected) fail('Incorrect activity ' + s.id);
          }
          // Each friend sleeps on the right floor, the second one in her own room.
          const floors = { bed: Number(n >= 7), lamp: Number(n >= 7), smallBed: n >= 16 ? 2 : 1 };
          for (const [id, floor] of Object.entries(floors)) if (spots.some((s) => s.id === id && s.floor !== floor)) fail('Wrong bedroom for ' + id);
          let vertices = 0,
            extent = 0;
          world.updateMatrixWorld(true);
          world.traverse((m) => {
            if (!m.isMesh) return;
            const a = m.geometry.attributes.position;
            vertices += a.count;
            m.geometry.computeBoundingBox();
            const { min, max } = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
            extent += max.distanceTo(min);
            if (!a.array.every(Number.isFinite)) fail('Invalid model geometry');
          });
          counts.push(vertices + '/' + extent.toFixed(4));
          release(world);
        }
        signatures[child + ' ' + subject] = counts;
      }
    return signatures;
  });
  for (const [part, counts] of Object.entries(models)) {
    assert.equal(new Set(counts).size, 21, part + ' has duplicate 3D stages ' + counts);
    // Without progress there is only the empty land.
    if (!part.endsWith('math')) assert.equal(counts[0], models[part.split(' ')[0] + ' english'][0]);
  }
  console.log('126 3D builds, finite vertices, floor assignments and action gates passed');
  // The game never asks a shader whether it worked, because that would mean to
  // wait for it. Here each one is asked. And whatever a grown world draws, the
  // primer has asked for its program beforehand.
  const shaders = await page.evaluate(async () => {
    const T = await import('/game/three.js');
    const { primer } = await import('/game/primer.js');
    const { buildIsland, buildSky } = await import('/game/island.js');
    const { buildBridge } = await import('/game/bridge.js');
    const { createCreature } = await import('/game/creature.js');
    const { createSecond } = await import('/game/companions.js');
    const { veil } = await import('/game/shape.js');
    const wrong = [],
      renderer = new T.WebGLRenderer({ canvas: document.createElement('canvas') }),
      camera = new T.OrthographicCamera(-60, 60, 36, -36, 0.1, 400);
    renderer.debug.onShaderError = (gl, ...rest) => wrong.push(rest.map((x) => gl.getProgramInfoLog(rest[0]) + (x === rest[0] ? '' : gl.getShaderInfoLog(x))).join(' '));
    const ask = primer(renderer, camera);
    for (const name of ['world', 'family', 'play']) ask(name);
    const ready = renderer.info.programs.length,
      scene = new T.Scene(),
      all = { math: 20, english: 20, reading: 20 };
    camera.position.set(30, 45, 80);
    camera.lookAt(30, 0, 0);
    scene.add(camera);
    buildSky(scene, camera).resize(120, 72, 0, 0.5);
    for (const child of ['advanced', 'beginner']) {
      const { house } = buildIsland(scene, child, all);
      house.fade(true);
      createCreature(scene, child, all);
      veil(createSecond(scene, child, 20).root, 0.5);
    }
    buildBridge(scene, 'advanced', false, [], { advanced: true, beginner: true })(10, 1, { advanced: true, beginner: true });
    renderer.render(scene, camera);
    for (const program of renderer.info.programs) program.getUniforms();
    return { wrong, ready, all: renderer.info.programs.length, uniforms: renderer.capabilities.maxVertexUniforms };
  });
  assert.deepEqual(shaders.wrong, []);
  assert.equal(shaders.ready, programs, 'keep the number in household.mjs');
  assert.equal(shaders.all, shaders.ready, 'a shader is missing in primer.js');
  console.log(shaders.ready + ' shaders compile and link; the primer asks for all of them');
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(850);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('Space');
  await capture(page, 'egg');
  const { day, version, questions } = await homework('advanced', 'today');
  const saved = await homework('advanced', 'submit', {
    day,
    version,
    answers: questions.map(() => 0),
    readingAnswer: 'תשובה זמנית',
  });
  assert.equal((await homework('advanced', 'world')).progress.math, 0);
  const approval = { student: 'advanced', day, version, submitted: saved.submitted, subject: 'math' };
  await homework('parent', 'parent/approve', approval);
  await homework('parent', 'parent/approve', approval);
  assert.equal((await homework('advanced', 'world')).progress.math, 1);
  assert.equal((await homework('beginner', 'world')).progress.math, 0);
  console.log('Local role isolation and approval flow passed');
  const insert = db.prepare('INSERT INTO world_approvals(student,day,subject) VALUES (?,?,?)');
  for (const subject of subjects)
    for (let i = 1; i <= 10; i++) insert.run('advanced', '2026-10-' + String(i).padStart(2, '0'), subject);
  await refresh(page);
  assert(!(await page.isVisible('#flight')));
  await go(page, 'advanced');
  await page.waitForSelector('canvas[data-area=advanced]');
  await page.waitForSelector('#flight:visible');
  await page.reload();
  await page.waitForSelector('canvas[data-area=advanced]');
  await page.waitForSelector('#flight:visible');
  await page.click('#audio');
  await page.click('#flight');
  await waitForText(page, 'flight', 'לנחות');
  await page.keyboard.press('KeyF');
  await waitForText(page, 'flight', 'לעוף');
  await page.waitForTimeout(1100);
  await capture(page, 'desktop');
  await mishap(page, '**/api/world?game=1', (r) => r.fulfill({ status: 503, json: {} }));
  await refresh(page);
  await page.waitForSelector('#state.soft:visible');
  assert(await page.isVisible('#flight'));
  await page.click('#retry');
  await page.waitForSelector('#state', { state: 'hidden' });
  console.log('Reload, flight and failed refresh recovery passed');
  // Select the visible upstairs bed in the overview, using screen coordinates.
  await page.mouse.click(302, 275);
  await waitForText(page, 'action', 'לקום');
  assert(await page.isVisible('#floor'));
  await capture(page, 'bed');
  await page.click('#action');
  await page.click('#floor');
  await waitForText(page, 'floor', 'לעלות');
  await page.waitForTimeout(2400);
  await capture(page, 'room');
  await page.mouse.click(380, 370);
  await waitForText(page, 'action', 'לקום');
  await capture(page, 'sofa');
  await page.click('#action');
  await hold(page, 'Down', -0.27);
  await trip(page, capture);
  assert(await page.isVisible('#flight'));
  assert.equal((await homework('advanced', 'world')).progress.math, 11);
  console.log('Bed, floor, visit, return and raw progress above ten passed');
  for (const subject of subjects)
    for (let i = 1; i <= 10; i++) insert.run('beginner', '2026-11-' + String(i).padStart(2, '0'), subject);
  await page.goto('about:blank');
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1.5,
  });
  monitor(mobile);
  await go(mobile, 'beginner');
  await inside(mobile, 'beginner');
  await mobile.waitForSelector('#flight:visible');
  await mobile.tap('#flight');
  await waitForText(mobile, 'flight', 'לנחות');
  await mobile.tap('#flight');
  await waitForText(mobile, 'flight', 'לעוף');
  await mobile.tap('#camera');
  await mobile.waitForTimeout(1800);
  await capture(mobile, 'mobile-wide');
  await mobile.tap('#camera');
  const session = await mobile.context().newCDPSession(mobile);
  for (const [type, x] of [
    ['touchStart', 63],
    ['touchMove', 31],
    ['touchEnd', 0],
  ]) {
    await session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 781 }] : [] });
    await mobile.waitForTimeout(370);
  }
  await mobile.waitForTimeout(600);
  await capture(mobile, 'mobile');
  await trip(mobile, capture, session);
  await hold(mobile, 'Right', 80.95, session);
  const edge = await position(mobile);
  assert(edge.x <= 81.101 && edge.area === 'beginner');
  await hold(mobile, 'Left', 78, session);
  assert((await position(mobile)).x < 79);
  console.log('Expanded edge reached and left on mobile');
  // Each girl went in once. Reloads and a second device joined the same visit.
  const looks = requests.filter(([method, path]) => method === 'GET' && path === '/api/world?game=1'),
    others = requests.filter((r) => !looks.includes(r));
  assert(looks.length > 6);
  assert.deepEqual(others, Array(2).fill(['POST', '/api/game/enter']));
  assert.deepEqual(errors, []);
  console.log('Touch, joystick, camera and the request log passed: one entry for each girl, otherwise only reads');
  await mobile.close();
  // Regression check through both original pages, with the same test server.
  await go(page, 'beginner', '/');
  await page.waitForSelector('.world-scene');
  assert(!(await page.isVisible('.reading-question')));
  await page.locator('.english-picture-button').first().click();
  await page.click('.question-button');
  await page.waitForSelector('.reading-question');
  assert.equal(await page.locator('#review').count(), 0);
  await page.locator('.world-art').click();
  await page.waitForSelector('canvas[data-area=beginner]');
  assert.equal(new URL(page.url()).hash, '#key=' + tokens.beginner);
  await page.goBack();
  await page.waitForSelector('.world-scene');
  const childPhone = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  monitor(childPhone);
  await go(childPhone, 'advanced', '/');
  await childPhone.locator('.world-art').tap();
  await childPhone.waitForSelector('canvas[data-area=advanced]');
  assert.equal(new URL(childPhone.url()).hash, '#key=' + tokens.advanced);
  await childPhone.close();
  await go(page, 'parent', '/?view=results');
  await page.waitForSelector('table');
  assert.deepEqual(errors, []);
  console.log('Original student and parent pages passed');
} catch (error) {
  console.error(
    String(error.stack)
      .replace(/[a-f0-9]{64}/g, '[redacted]')
      .slice(0, 900),
  );
  for (const page of browser.contexts().flatMap((c) => c.pages())) await capture(page, 'failure').catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
  db.close();
}
