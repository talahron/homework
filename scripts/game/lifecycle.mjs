// Measure and check the live 3D game's lifecycle in headless Chromium:
// initial load, rendering cost with both islands and many gifts, the stall
// and state loss when the sibling's island changes, and GPU resource growth
// over repeated updates. Synthetic keys, in-memory database, loopback only.
// The same steps run at the end of each chapter: stage 10 with one creature on
// each island, and stage 20 with two on each and everything unlocked.
//
//   CHROMIUM=/path/to/chromium node scripts/game/lifecycle.mjs [outDir]
//   STAGES=10 …    only one of the two
//   BASELINE=1 …   report the numbers without asserting state preservation
//
// Headless SwiftShader numbers are relative, not phone measurements.
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { chromium } from 'playwright-core';
import { createLocalServer } from '../../local.mjs';
import { freePoint, sources } from '../../public/game/gift-rules.js';

const baseline = process.env.BASELINE === '1';
const out = resolve(process.argv[2] || 'review');
mkdirSync(out, { recursive: true });
// Count WebGL work and live GPU objects without touching the game code.
const instrument = () => {
  const stats = (window.__stats = { draws: 0, triangles: 0, renders: 0, buffers: 0, uploads: 0, textures: 0, programs: 0, ready: 0 });
  for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
    const wrap = (name, fn) => {
      const original = proto[name];
      proto[name] = function (...args) {
        fn(args);
        return original.apply(this, args);
      };
    };
    wrap('drawElements', ([mode, count]) => {
      stats.draws++;
      if (mode === 4) stats.triangles += count / 3;
    });
    wrap('drawArrays', ([mode, , count]) => {
      stats.draws++;
      if (mode === 4) stats.triangles += count / 3;
    });
    wrap('clear', () => stats.renders++);
    wrap('createBuffer', () => {
      stats.buffers++;
      stats.uploads++;
    });
    wrap('deleteBuffer', () => stats.buffers--);
    wrap('createTexture', () => stats.textures++);
    wrap('deleteTexture', () => stats.textures--);
    wrap('createProgram', () => stats.programs++);
    wrap('deleteProgram', () => stats.programs--);
  }
  // Time spent in the game's own frame callback, without the drawing itself.
  window.__script = [];
  const request = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) =>
    request((t) => {
      const from = performance.now();
      f(t);
      __script.push(performance.now() - from);
    });
  window.__longTasks = [];
  window.__violations = [];
  document.addEventListener('securitypolicyviolation', (e) => __violations.push(e.violatedDirective + ' ' + e.blockedURI));
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) window.__longTasks.push({ start: e.startTime, duration: e.duration });
  }).observe({ type: 'longtask', buffered: true });
  new MutationObserver(() => {
    const canvas = document.querySelector('canvas');
    if (!stats.ready && canvas?.dataset.area) stats.ready = performance.now();
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-area'] });
};
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || 'chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--enable-precise-memory-info'],
});
const sample = async (page, ms = 3000) => {
  const a = await page.evaluate(() => {
    window.__script = [];
    return { ...window.__stats };
  });
  await page.waitForTimeout(ms);
  const b = await page.evaluate(() => ({ ...window.__stats, script: window.__script.sort((a, b) => a - b) }));
  const renders = Math.max(1, b.renders - a.renders);
  return {
    drawsPerFrame: Math.round((b.draws - a.draws) / renders),
    trianglesPerFrame: Math.round((b.triangles - a.triangles) / renders),
    framesPerSecond: Math.round((renders * 1000) / ms),
    scriptMs: Math.round((b.script[b.script.length >> 1] ?? 0) * 100) / 100,
  };
};
const live = (page) =>
  page.evaluate(() => ({
    buffers: __stats.buffers,
    textures: __stats.textures,
    programs: __stats.programs,
    heapMB: Math.round(performance.memory.usedJSHeapSize / 1e5) / 10,
  }));
const state = (page) =>
  page.evaluate(() => {
    const c = document.querySelector('canvas');
    return {
      x: c.dataset.x,
      z: c.dataset.z,
      bridge: c.dataset.bridge,
      activity: c.dataset.activity,
      action: document.getElementById('action').textContent,
    };
  });
async function refresh(page) {
  const event = page.waitForResponse((r) => r.url().endsWith('/api/world?game=1'));
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await event;
}
// The longest main-thread task while the next poll applies a change.
async function stall(page, change) {
  const mark = await page.evaluate(() => performance.now());
  await change();
  await refresh(page);
  // Let the page apply the snapshot, then wait for two frames so a long task
  // has finished and been reported before reading the observer.
  await page.waitForTimeout(800);
  await page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 400)))),
  );
  return page.evaluate(
    (mark) => Math.round(Math.max(0, ...window.__longTasks.filter((t) => t.start >= mark).map((t) => t.duration))),
    mark,
  );
}
// Worksheet and parent pages on a slow connection (~1.6 Mbit/s, 150 ms RTT):
// time until the page is usable and bytes fetched.
async function worksheets(origin, tokens) {
  const result = {};
  for (const [name, role, path, ready] of [
    ['child', 'beginner', '/', '.finish-button'],
    ['parent', 'parent', '/?view=results', '.progress-table'],
  ]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.addInitScript(instrument);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: 200000,
      uploadThroughput: 100000,
    });
    let bytes = 0;
    cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength));
    const started = Date.now();
    await page.goto(origin + path + '#key=' + tokens[role]);
    await page.waitForSelector(ready);
    const usableMs = Date.now() - started;
    await page.waitForTimeout(4000);
    result[name] = {
      usableMs,
      kilobytesAfter4s: Math.round(bytes / 1024),
      violations: await page.evaluate(() => __violations),
    };
    await page.close();
  }
  return result;
}
// One family at the given stage, from the first load to repeated unlocks.
async function measure(top, report) {
  const roles = ['beginner', 'advanced', 'parent'];
  const tokens = Object.fromEntries(roles.map((r) => [r, randomBytes(32).toString('hex')]));
  const keys = Object.fromEntries(roles.map((r) => [createHash('sha256').update(tokens[r]).digest('hex'), r]));
  const db = new DatabaseSync(':memory:');
  const server = createLocalServer(db, keys);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const api = async (role, path, body) => {
    const res = await fetch(origin + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + tokens[role], 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    const data = await res.json();
    assert(res.ok, JSON.stringify(data));
    return data;
  };
  // Raw progress through the real parent endpoint (no direct table writes).
  async function award(student, subject, n) {
    for (let i = 0; i < n; i++) await api('parent', 'parent/manual-progress', { student, subject });
  }
  await api('parent', 'parent');
  for (const subject of ['math', 'english', 'reading']) {
    await award('advanced', subject, top);
    await award('beginner', subject, top - 1);
  }
  // Every full series earned them five minutes, so the visits of both girls last
  // longer than this suite.
  for (const student of ['advanced', 'beginner']) assert((await api(student, 'game/enter', {})).time.left > 40 * 60000);
  // Every unlocked gift source for both children, placed on free ground.
  const placed = [];
  for (const [creator, island] of [
    ['advanced', 'beginner'],
    ['beginner', 'advanced'],
  ]) {
    const { progress } = await api(creator, 'world?game=1');
    assert(progress.reading >= Math.min(top - 1, 9));
    for (const source of Object.keys(sources)) {
      const made = await fetch(origin + '/api/game/gift', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + tokens[creator] },
        body: JSON.stringify({ op: 'make', source }),
      });
      if (!made.ok) continue;
      const gift = (await made.json()).gifts.find((g) => g.holder === creator);
      let spot;
      for (let x = -18; x <= 18 && !spot; x += 1.5)
        for (let z = -9; z <= 9 && !spot; z += 1.5) if (freePoint(placed, island, x, z)) spot = { x, z };
      const put = { op: 'put', id: gift.id, version: gift.version, island, ...spot };
      const res = await (await fetch(origin + '/api/game/gift', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + tokens[creator] },
        body: JSON.stringify(put),
      })).json();
      placed.splice(0, placed.length, ...res.gifts);
    }
  }
  const errors = [];
  report.gifts = placed.length;
  const page = await browser.newPage({ viewport: { width: 1200, height: 750 }, reducedMotion: 'reduce' });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(instrument);
  const started = Date.now();
  await page.goto(origin + '/game/#key=' + tokens.advanced);
  await page.waitForSelector('canvas[data-area=advanced]');
  await page.waitForTimeout(500);
  report.load = {
    readyMs: Math.round(await page.evaluate(() => __stats.ready)),
    wallMs: Date.now() - started,
    longestTaskMs: Math.round(await page.evaluate(() => Math.max(0, ...__longTasks.map((t) => t.duration)))),
  };
  report.ownIsland = await sample(page);
  // Nap in the bed (the browser suite uses the same overview coordinates),
  // then open the bridge while asleep so both islands are in the scene.
  await page.mouse.click(...(top > 10 ? [303, 297] : [302, 275]));
  await page.waitForFunction(() => document.getElementById('action').textContent === 'לקום');
  await page.keyboard.press('KeyT');
  await page.waitForTimeout(2500);
  report.bothIslands = await sample(page);
  report.gpuAfterOpen = await live(page);
  const before = await state(page);
  assert.equal(before.bridge, 'open');
  assert.equal(before.activity, 'sleep');
  // 1. The sister's island gains its last stage while this child naps.
  report.siblingStallMs = await stall(page, () =>
    Promise.all(['math', 'english', 'reading'].map((s) => award('beginner', s, 1))),
  );
  const afterSibling = await state(page);
  report.siblingPreserved = JSON.stringify(afterSibling) === JSON.stringify(before);
  report.stateBefore = before;
  report.stateAfterSibling = afterSibling;
  report.bothIslandsAfterSibling = await sample(page);
  await page.screenshot({ path: out + '/lifecycle-' + top + '.png' });
  // 2. A gift-only change.
  const gift = placed.find((g) => g.island === 'advanced' && g.creator === 'beginner');
  report.giftStallMs = await stall(page, () =>
    api('beginner', 'game/gift', { op: 'make', source: 'tall' }).catch(() => {}),
  );
  report.giftPreserved = JSON.stringify(await state(page)) === JSON.stringify(before);
  // 3. This child's own raw total grows by one. From stage 10 a new bed arrives
  // while she naps; past stage 20 nothing changes to be seen.
  const uploads = () => page.evaluate(() => __stats.uploads),
    uploaded = await uploads();
  report.nextOwnStallMs = await stall(page, () => award('advanced', 'english', 1));
  report.nextOwnNewBuffers = (await uploads()) - uploaded;
  report.nextOwnPreserved = JSON.stringify(await state(page)) === JSON.stringify(before);
  // 4. Repeated sibling visual changes (the last stage of English, written
  // directly to the synthetic database): live GPU objects must not grow.
  const gpu = [],
    stalls = [];
  for (let i = 0; i < 6; i++) {
    stalls.push(
      await stall(page, async () =>
        db
          .prepare("UPDATE world_manual_progress SET count=count+? WHERE student='beginner' AND subject='english'")
          .run(i % 2 ? 1 : -1),
      ),
    );
    gpu.push(await live(page));
  }
  report.repeatedSiblingStallsMs = stalls;
  // 5. This child's own island and characters change while she naps (one step
  // back and forth in English and math): the bed still exists, so she sleeps on.
  const own = [];
  for (const delta of [-2, 2]) {
    own.push(
      await stall(page, async () =>
        db
          .prepare("UPDATE world_manual_progress SET count=count+? WHERE student='advanced' AND subject IN ('english','math')")
          .run(delta),
      ),
    );
  }
  report.ownIslandStallsMs = own;
  report.ownPreserved = JSON.stringify(await state(page)) === JSON.stringify(before);
  report.preservedAfterRepeats = JSON.stringify(await state(page)) === JSON.stringify(before);
  report.gpuAfterRepeatedUpdates = gpu;
  report.errors = errors;
  report.cspViolations = await page.evaluate(() => __violations);
  report.worksheet = await worksheets(origin, tokens);
  report.longTasks = await page.evaluate(() => __longTasks.map((t) => [Math.round(t.start), Math.round(t.duration)]));
  await page.close();
  server.closeAllConnections();
  server.close();
  db.close();
  assert.deepEqual(errors, []);
  assert.deepEqual(report.cspViolations, []);
  assert(gift, 'fixture has a delivered gift');
  if (!baseline) {
    assert(report.siblingPreserved, 'sibling unlock keeps the nap, position and bridge');
    assert(report.giftPreserved && report.nextOwnPreserved && report.preservedAfterRepeats);
    assert(report.ownPreserved, 'own unlock keeps the nap on the rebuilt bed');
    if (top >= 20) assert.equal(report.nextOwnNewBuffers, 0, 'raw progress past the last stage builds nothing');
    // The same two stages came round three times; compare each with itself.
    for (const i of [0, 1])
      for (const kind of ['buffers', 'textures', 'programs'])
        assert(gpu[i + 4][kind] <= gpu[i][kind], 'no growth of GPU ' + kind + ' across repeated updates: ' + gpu.map((g) => g[kind]));
  }
}
const report = { baseline };
try {
  for (const top of (process.env.STAGES ?? '10,20').split(',')) await measure(Number(top), (report['stage' + top] = {}));
  console.log('Lifecycle measurements ' + (baseline ? 'recorded (baseline)' : 'passed'));
} catch (error) {
  for (const page of browser.contexts().flatMap((c) => c.pages()))
    await page.screenshot({ path: out + '/lifecycle-failure.png' }).catch(() => {});
  throw error;
} finally {
  writeFileSync(out + '/lifecycle.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
  await browser.close();
}
process.exit();
