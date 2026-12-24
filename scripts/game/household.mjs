// A synthetic family for the browser suites of the second chapter: random
// keys, an in-memory database and the real local server, one per scenario, and
// a player who walks with the arrow keys and presses the real buttons.
import assert from 'node:assert/strict';
import '../../canvas-stub.mjs';
import { createHash, randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { createLocalServer } from '../../local.mjs';
import * as T from '../../public/game/three.js';
import { buildIsland } from '../../public/game/island.js';
import { back, front, inHome } from '../../public/game/home.js';
import { nearness, offered } from '../../public/game/routines.js';
import { onIsland, origin, roomStep } from '../../public/game/route.js';
import { kind, opens } from '../../public/game/voice-rules.js';
import { allow, leave, settle, visit } from './playtime.mjs';
import { frames, painting, photograph, sparing } from './sparing.mjs';

export const all = (n) => ({ math: n, english: n, reading: n });
// So many shaders are asked for while the page opens (public/game/primer.js).
// One more would make her wait in the middle of a game. A few things have their
// own, and ask for each of them once and ahead of time: the soap bubble as soon
// as she comes near (bubbles.js), the light of the shows with the menu of the
// wand, and that of a twin when the show begins that she appears in
// (lightwork.js). Each is known by a word that no other shader has.
export const programs = 15;
const later = { bubble: 'gone', ink: 'reveal', motes: 'burst', twin: 'melt', 'moving twin': 'melt PARTS' };
const linked = ([most, later]) => {
  const known = [];
  let n = 0;
  const { linkProgram } = WebGL2RenderingContext.prototype;
  WebGL2RenderingContext.prototype.linkProgram = function (program) {
    const text = this.getAttachedShaders(program).map((shader) => this.getShaderSource(shader)).join('\n'),
      about = text.match(/(?<=#define )(?:OPAQUE|PARTS)|(?<=uniform [^;]*)\b\w+(?=[,;[])/g),
      name = Object.keys(later).findLast((name) => later[name].split(' ').every((word) => about.includes(word)));
    if (name ? known.includes(name) : ++n > most)
      setTimeout(() => {
        throw Error('a shader was made while playing: ' + (name ? name + ' again' : [...new Set(about)].join(' ')));
      });
    known.push(name);
    return linkProgram.call(this, program);
  };
};

// `parts` of five minutes are given to both girls on top of what they earn.
export async function household(stages, { parts = 12 } = {}) {
  const roles = ['beginner', 'advanced', 'parent'],
    keys = Object.fromEntries(roles.map((r) => [r, randomBytes(32).toString('hex')])),
    db = new DatabaseSync(':memory:'),
    server = createLocalServer(db, Object.fromEntries(roles.map((r) => [createHash('sha256').update(keys[r]).digest('hex'), r])));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const host = 'http://127.0.0.1:' + server.address().port;
  // Raw totals grow only through the parent's own button.
  async function award(student, progress) {
    for (const [subject, n] of Object.entries(progress))
      for (let i = 0; i < n; i++) {
        const r = await fetch(host + '/api/parent/manual-progress', {
          method: 'POST',
          headers: { authorization: 'Bearer ' + keys.parent },
          body: JSON.stringify({ student, subject }),
        });
        assert.equal(r.status, 200);
      }
  }
  for (const [student, progress] of Object.entries(stages)) await award(student, progress);
  await allow(host, keys.parent, undefined, parts);
  // Every table except those that keep presents, voice bubbles and the time of
  // the visit.
  const study = () =>
    db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT IN ('game_gifts','game_time','voice_bubbles','voice_receipts') ORDER BY name")
      .all()
      .map(({ name }) => [name, db.prepare('SELECT * FROM "' + name + '"').all()]);
  const gifts = () => (db.prepare("SELECT 1 FROM sqlite_master WHERE name='game_gifts'").get() ? db.prepare('SELECT * FROM game_gifts').all() : []);

  // One player in the real page. `asked` collects every request to the API from
  // the moment she is in. With `quick` only the frames for a photo are really
  // drawn.
  async function play(browser, student, { view = { width: 720, height: 460 }, quick = true, ...context } = {}) {
    const page = await browser.newPage({ viewport: view, ...context }),
      wrong = [],
      asked = [];
    if (quick) await page.addInitScript(sparing);
    await page.addInitScript(linked, [programs, later]);
    page.setDefaultTimeout(30000);
    page.on('pageerror', (e) => wrong.push(e.message));
    page.on('request', (r) => {
      const url = new URL(r.url());
      if (url.origin !== host || url.searchParams.has('key')) wrong.push('unexpected destination');
      if (url.pathname.startsWith('/api/')) asked.push(r.method() + ' ' + url.pathname + url.search);
    });
    const running = visit(db, student).ends > Date.now();
    await page.goto(host + '/game/#key=' + keys[student]);
    await page.waitForSelector('canvas[data-area=' + student + '][data-hour]');
    // Going in is a look and one write, and a visit that runs needs no other.
    // While a slow computer still loads, the page may look once more.
    const [first, ...then] = asked.splice(0);
    assert.equal(first, 'GET /api/world?game=1');
    assert.deepEqual(then.filter((r) => r !== first), running ? [] : ['POST /api/game/enter']);
    // The first pictures.
    await frames(page, 6);
    await painting(page, !quick);
    const photo = (path) => photograph(page, { path }, !quick);
    // Leave whatever she is doing by walking on: long enough for a few frames,
    // however slow this computer is.
    const step = async (key = 'ArrowRight') => {
      await page.keyboard.down(key);
      await Promise.all([page.waitForTimeout(180), frames(page, 3)]);
      await page.keyboard.up(key);
    };
    const state = () =>
      page.evaluate(() => {
        const text = (id) => document.getElementById(id).textContent;
        return {
          ...document.querySelector('canvas').dataset,
          label: document.getElementById('action').textContent.trim(),
          icon: document.getElementById('action').dataset.current,
          item: document.getElementById('action').dataset.item,
          toast: text('toast'),
          picks: [...document.querySelectorAll('#choices:not([hidden]) button:not([hidden])')].map((b) => b.getAttribute('aria-label')),
        };
      });
    // A value of the canvas, or of the main button with `item`.
    const until = (key, value, timeout = 15000) =>
      page
        .waitForFunction(
          ([k, v]) => ((k === 'item' ? document.getElementById('action') : document.querySelector('canvas')).dataset[k] ?? '') === v,
          [key, value],
          { timeout },
        )
        .catch(async () => {
          throw Error('waiting for ' + key + ' ' + value + ', but ' + JSON.stringify(await state()));
        });
    // On a busy machine a key is let go late, and she walks a little farther.
    const stopped = () =>
      page.evaluate(async () => {
        const { dataset } = document.querySelector('canvas'),
          frame = () => new Promise(requestAnimationFrame);
        for (let was = '', i = 0; i < 90 && was !== dataset.x + ' ' + dataset.z; i++) {
          was = dataset.x + ' ' + dataset.z;
          await frame();
          await frame();
        }
        return [+dataset.x, +dataset.z];
      });
    async function axis(name, goal, slack, gently) {
      const at = +(await page.getAttribute('canvas', 'data-' + name)),
        d = goal > at ? 1 : -1;
      if (Math.abs(goal - at) <= slack) return;
      const key = 'Arrow' + (name === 'x' ? (d > 0 ? 'Right' : 'Left') : d > 0 ? 'Down' : 'Up');
      if (gently) {
        const r = await page.locator('#joystick').boundingBox(),
          push = [name === 'x' ? d : 0, name === 'x' ? 0 : d].map((v) => v * r.width * 0.12);
        await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
        await page.mouse.down();
        await page.mouse.move(r.x + r.width / 2 + push[0], r.y + r.height / 2 + push[1]);
      } else await page.keyboard.down(key);
      try {
        await page.waitForFunction(([n, g, d]) => +document.querySelector('canvas').dataset[n] * d >= g * d, [name, goal - d * slack * 0.5, d], { timeout: 60000 });
      } catch {
        throw Error('cannot walk to ' + name + ' ' + goal + ' from ' + JSON.stringify(await state()));
      } finally {
        await (gently ? page.mouse.up() : page.keyboard.up(key));
      }
    }
    // First depth, then across: that way she passes a doorway at the front.
    // Whoever has come to rest too far away walks back. Where a picture takes
    // longer than the longest step of the game, all her steps with a key are
    // equally wide, and they can miss a place for ever. So after two tries she
    // goes there slowly, with the stick.
    async function walk(x, z, slack = 0.16) {
      for (let i = 0, far = 1; i < 16 && far > slack; i++) {
        if (z !== undefined) await axis('z', z, slack, i > 1);
        if (x !== undefined) await axis('x', x, slack, i > 1);
        const at = await stopped();
        far = Math.max(...[x, z].map((goal, k) => Math.abs((goal ?? at[k]) - at[k])));
      }
    }
    // Ask the server again at once instead of within twenty seconds. A look
    // that is already on its way may be older than what was changed just now,
    // so this one goes behind it (`reconcile`, see progress.js).
    async function ask() {
      const question = page.waitForRequest((r) => r.url().endsWith('/api/world?game=1'));
      await page.evaluate(() => window.dispatchEvent(Object.assign(new Event('online'), { reconcile: true })));
      await (await question).response();
    }
    // The same, and long enough for a new model.
    async function refresh() {
      await painting(page, true);
      await ask();
      await page.waitForTimeout(250);
      await frames(page, 6);
      await painting(page, !quick);
    }
    return Object.assign(page, { state, until, walk, step, photo, ask, refresh, wrong, asked, host });
  }
  // Voice bubbles without a page: what another device of hers would do.
  const enter = (student) => fetch(host + '/api/game/enter', { method: 'POST', headers: { authorization: 'Bearer ' + keys[student] } }),
    voice = (student, method, id, body) => fetch(host + '/api/game/voice?id=' + id, { method, headers: { authorization: 'Bearer ' + keys[student], 'content-type': kind }, body }),
    rows = (table) => db.prepare('SELECT * FROM ' + table).all().map((row) => ({ ...row })),
    // Puts something into the only place that waits for her, past the Worker.
    spoil = (audio) => db.prepare('UPDATE voice_bubbles SET audio=?').run(audio);
  function close() {
    server.closeAllConnections();
    server.close();
    db.close();
  }
  return { award, study, gifts, play, enter, voice, rows, spoil, close, keys, host, allow: (student, n = 1) => allow(host, keys.parent, student, n), leave: (student, ms) => leave(db, student, ms), settle: (student) => settle(db, student), visit: (student) => visit(db, student) };
}

// Where to stand so that the action button offers this thing and nothing else:
// the walkable point where it wins by the largest margin.
const islands = new Map();
export function island(child, progress, voice = Object.values(progress).some((n) => n >= opens)) {
  const key = child + Object.values(progress) + voice;
  if (!islands.has(key)) islands.set(key, buildIsland(new T.Scene(), child, progress, { voice }));
  return islands.get(key);
}
export function vantage(child, land, spot, step = 0.12) {
  let best = null;
  const rivals = land.spots.filter((s) => s !== spot && s.floor === spot.floor),
    plan = land.house?.plan[spot.floor];
  for (let x = spot.x - 2.4; x <= spot.x + 2.4; x += step)
    for (let z = spot.z - 2.4; z <= spot.z + 2.4; z += step) {
      if (spot.floor) {
        // Not where a wall is, nor right beside one.
        const free = [-0.14, 0, 0.14].every((d) => {
          const at = roomStep(plan, { x: x + d, z }, { x: x + d, z }, back, front);
          return Math.hypot(at.x - x - d, at.z - z) < 0.001;
        });
        if (!free) continue;
        // On the same side of the wall as the thing itself.
        if (plan.wall && x < plan.wall.x !== spot.x < plan.wall.x) continue;
      } else if (!onIsland(origin[child] + x, z, child, land.shape)) continue;
      const here = { x, z },
        own = nearness(spot, here);
      if (own > offered - 0.25) continue;
      const lead = Math.min(...rivals.map((s) => nearness(s, here) - own), offered - own, 0.6);
      // Among equals, the point nearest to the front of the thing.
      const value = lead - 0.02 * Math.hypot(x - spot.x, z - spot.z - 0.5);
      if (!best || value > best.value) best = { x, z, value, lead, inside: spot.floor > 0 || inHome(x, z) };
    }
  return best;
}
