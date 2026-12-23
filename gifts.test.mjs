import { sqliteD1 } from './sqlite-d1.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { handleApi } from './app.mjs';
import { gameWorld } from './game-world.mjs';
import { updateGift } from './game-gifts.mjs';
import { sources, validPoint, change, validateGifts } from './public/game/gift-rules.js';
import { giftsLayer } from './public/game/gifts.js';
import { dispose, group } from './public/game/shape.js';
import { gardenSites } from './public/game/places.js';
const a = 'beginner',
  b = 'advanced',
  parent = 'parent';
const make = (source = 'bloom') => ({ op: 'make', source });
const take = ({ id, version }) => ({ op: 'take', id, version });
const put = ({ id, version }, island = b, x = 6, z = 1) => ({ op: 'put', id, version, island, x, z });

function family(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const tokens = Object.fromEntries([a, b, parent].map((s) => [s, randomBytes(32).toString('hex')]));
  const keys = Object.fromEntries(
    Object.entries(tokens).map(([s, k]) => [createHash('sha256').update(k).digest('hex'), s]),
  );
  const d1 = sqliteD1(db),
    now = new Date('2026-12-21T07:10:00Z');
  async function send(who, body, path = 'game/gift') {
    const request = new Request('https://local.invalid/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + (tokens[who] ?? '') },
      body: body && JSON.stringify(body),
    });
    const r = await handleApi(request, d1, now, keys);
    const result = await r.json();
    if (result.gifts) validateGifts(result.gifts);
    return { ...result, status: r.status };
  }
  const world = (s) => send(s, null, 'world?game=1');
  async function award(s, n) {
    for (let i = 0; i < n; i++)
      assert.equal((await send(parent, { student: s, subject: 'reading' }, 'parent/manual-progress')).status, 200);
  }
  // Presents are made and moved while a visit runs, so both girls get five
  // minutes from the parent and go into the world.
  async function open() {
    for (const student of [a, b]) {
      assert.equal((await send(parent, { student, commandId: 'five-minutes-' + student }, 'parent/game-time')).status, 200);
      assert.equal((await send(student, {}, 'game/enter')).time.running, true);
    }
  }
  const study = () =>
    Object.fromEntries(
      db
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name!='game_gifts' ORDER BY name")
        .all()
        .map(({ name }) => [name, db.prepare('SELECT * FROM ' + name).all()]),
    );
  return { send, world, award, open, study, d1, db, now };
}

test('gift identity is token-bound. Empty, locked or forged requests write nothing', async (t) => {
  const { send, world, award, open, db } = family(t);
  assert.equal((await send(null, make())).status, 401);
  assert.equal((await send(parent, make())).status, 403);
  assert.equal((await send(a, undefined)).status, 405);
  assert.equal((await send(a, make())).status, 403);
  assert.equal((await world(a)).gifts, undefined);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM sqlite_master').get().n, 0);
  await award(b, 10);
  await award(a, 1);
  await open();
  assert.deepEqual((await world(a)).gifts, []);
  for (const cmd of [
    make('sofa'),
    make('constructor'),
    make('toString'),
    make('sprout'),
    { ...make(), student: b },
    { ...make(), holder: b },
  ])
    assert.equal((await send(a, cmd)).status, 400);
  for (const source of Object.keys(sources)) assert.equal((await send(a, make(source))).status, 403);
  assert.equal((await send(a, make(), 'game/gift?student=advanced')).status, 403);
  await award(a, 1);
  assert.equal((await send(a, make('rose'))).status, 403);
  const r = await send(a, make());
  assert.equal(r.status, 200);
  assert.equal(r.gifts[0].creator, a);
  assert.equal(r.gifts[0].holder, a);
  assert.equal((await world(b)).gifts[0].holder, a);
});
test('offline delivery, retry after lost response, custody, return, manual +1 and learning isolation', async (t) => {
  const { send, world, award, open, study } = family(t);
  await award(a, 6);
  await open();
  const before = study();
  const inHand = (await send(a, make())).gifts[0];
  assert.equal((await send(a, make('crystals'))).status, 409);
  assert.equal((await send(b, put(inHand))).status, 403);
  const dropped = await send(a, put(inHand));
  assert.equal(dropped.status, 200);
  assert.equal((await send(a, put(inHand))).status, 409);
  assert.equal((await send(a, make())).status, 409);
  const received = (await world(b)).gifts[0];
  assert.deepEqual({ ...received }, { ...inHand, island: b, holder: null, x: 6, z: 1, version: 2 });
  assert.equal((await send(a, take(received))).status, 403);
  const held = (await send(b, take(received))).gifts[0];
  assert.equal(held.holder, b);
  assert.deepEqual((await world(b)).gifts, [held]);
  assert.equal((await send(b, take(received))).status, 409);
  const back = (await send(b, put(held, a, -4, 1))).gifts[0];
  assert.equal(back.version, 4);
  assert.deepEqual((await world(a)).gifts, [back]);
  assert.equal((await send(a, take(back))).status, 200);
  assert.deepEqual(study(), before);
  assert.equal((await world(b)).progress.reading, 0);
  await award(b, 1);
  assert.equal((await world(a)).visit.reading, 1);
  assert.equal((await world(a)).gifts[0].version, 5);
  assert.equal('gifts' in (await send(b, null, 'world')), false);
});
test('same-snapshot races cannot duplicate, double-hold or overwrite a newer placement', async (t) => {
  const { award, world, open, d1, now: at } = family(t);
  await award(a, 10);
  await award(b, 10);
  await open();
  const race = async (...attempts) => {
    const responses = await Promise.all(attempts.map((args) => updateGift(d1, ...args)));
    assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
  };
  const first = await gameWorld(d1, a, at);
  await race([a, first, make()], [a, first, make('crystals')]);
  const hand = (await world(a)).gifts[0];
  const w = await world(a);
  await race([a, w, put(hand)], [a, w, put(hand, b, 7, 1)]);
  const landed = await world(b);
  assert.equal(landed.gifts.length, 1);
  const cmd = take(landed.gifts[0]);
  await race([b, landed, cmd], [b, landed, cmd]);
  const now = await world(a);
  const next = Object.keys(sources).find((source) => source !== hand.source);
  await race([a, now, make(next)], [a, now, make(next)]);
  const two = await world(a);
  assert.equal(two.gifts.length, 2);
  const rev = await world(b);
  await race(
    [
      a,
      two,
      put(
        two.gifts.find((g) => g.holder === a),
        a,
        5,
        1,
      ),
    ],
    [
      b,
      rev,
      put(
        two.gifts.find((g) => g.holder === b),
        a,
        5.2,
        1,
      ),
    ],
  );
  const result = await world(a);
  assert.equal(result.gifts.filter((g) => g.island === a).length, 1);
  assert.equal(result.gifts.filter((g) => g.holder).length, 1);
});
test('only clear ground works, including future unlocks. Invalid drops leave the item in hand', async (t) => {
  const { send, award, open, world } = family(t);
  await award(a, 6);
  await open();
  const held = (await send(a, make('crystals'))).gifts[0];
  for (const [x, z] of [
    ...Object.values(gardenSites),
    [-10, -3],
    [21, 0],
    [0, -12],
    [30, 0],
    ['3', 2],
    [null, 1],
    [1e80, 3],
  ]) {
    assert.equal(validPoint(x, z), false);
    assert.equal((await send(a, put(held, b, x, z))).status, 400);
  }
  assert.equal((await send(a, put(held, 'parent'))).status, 400);
  assert.deepEqual((await world(a)).gifts, [held]);
});
test('bounded inventory shares exact unlocks. Both children can transfer eleven flowers, a mushroom and two crystals', () => {
  for (const who of [a, b]) {
    const rows = [];
    for (const [source, n] of Object.entries({ bloom: 2, rose: 3, violet: 3, tall: 10, mushrooms: 4, crystals: 6, geodes: 10,
      ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => ['border' + i, 10])),
    })) {
      assert.equal(change(rows, who, { reading: n - 1 }, make(source)).status, 403);
      const { gift } = change(rows, who, { reading: n }, make(source));
      assert.equal(gift.source, source);
      rows.push(change([...rows, gift], who, {}, put(gift, b, rows.length * 2 - 12, 1.5)).gift);
      assert.equal(change(rows, who, { reading: 10 }, make(source)).status, 409);
    }
    assert.equal(validateGifts(rows).length, 14);
  }
});


test('the visual item moves on the same scene. Out-of-order poll cannot restore an old version', () => {
  const layer = giftsLayer(
      () => {},
      () => {},
      () => {},
      false,
    ),
    scene = group();
  const raised = change([], a, { reading: 3 }, make('rose')).gift;
  const landed = change([raised], a, {}, put(raised)).gift;
  layer.mount(scene, { player: b, gifts: [landed] });
  const draw = () =>
    layer.draw({
      t: 1,
      area: b,
      islands: { [b]: { x: 0, world: scene } },
      here: { x: 6, z: 1 },
      pet: { root: group() },
      altitude: 0,
    });
  assert.equal(draw().label, 'להרים');
  const model = scene.children.find((o) => o.isGroup);
  assert.equal(model.position.x, landed.x);
  const hand = change([landed], b, {}, take(landed)).gift;
  layer.merge([hand]);
  layer.merge([landed]);
  assert.equal(layer.held.id, hand.id);
  assert.equal(draw().label, 'להניח');
  const moved = change([hand], b, {}, put(hand, b, 9, 1)).gift;
  layer.merge([moved]);
  layer.merge([raised]);
  layer.merge([]);
  assert.equal(draw(), null);
  assert.equal(model.position.x, 9);
  assert.equal(
    scene.children.find((o) => o.isGroup),
    model,
  );
  assert.equal(layer.rows.length, 1);
  dispose(scene);
});

test('mushroom gift is unlocked at reading four, preserves progress and transfers custody', async t => {
  const {send, world, award, open, study} = family(t);
  await award(a, 3);
  await open();
  assert.equal((await send(a, make('mushrooms'))).status, 403);
  await award(a, 1);
  const before = study();
  const held = (await send(a, make('mushrooms'))).gifts[0];
  assert.equal(held.id, a + '.mushrooms');
  const dropped = (await send(a, put(held))).gifts[0];
  assert.equal(dropped.island, b);
  assert.equal((await send(a, make('mushrooms'))).status, 409);
  assert.deepEqual((await world(b)).gifts, [dropped]);
  assert.equal((await send(b, take(dropped))).gifts[0].holder, b);
  assert.deepEqual(study(), before);
});
