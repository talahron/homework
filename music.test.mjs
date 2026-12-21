import test from 'node:test';
import assert from 'node:assert/strict';
import { score, mixer } from './public/game/music.js';

test('two different original scores, sustained tails, gentle amplitudes and finite envelopes', () => {
  const melodies = ['beginner', 'advanced'].map(score);
  assert.notEqual(melodies[0].seconds, melodies[1].seconds);
  assert.notDeepEqual(melodies[0].notes.slice(0, 12), melodies[1].notes.slice(0, 12));
  for (const { seconds, notes } of melodies) {
    assert(seconds > 38 && notes.length > 100);
    assert(notes.some((n) => n.start + n.length > seconds));
    for (const { start, hz, length, peak, attack, voice } of notes) {
      assert(start >= 0 && start < seconds && start + length < seconds + 8);
      assert(hz > 35 && hz < 1500);
      assert(peak > 0 && peak < 0.03);
      assert(attack > 0 && attack < length * 0.62);
      assert(['star', 'felt', 'harp', 'veil'].includes(voice));
    }
  }
});

function audio() {
  const sources = [];
  const context = {
    currentTime: 0,
    createBufferSource() {
      const source = {
        connect(bus) {
          source.bus = bus;
          return bus;
        },
        start() {
          assert(!source.started);
          source.started = true;
        },
        stop() {
          assert(!source.stopped);
          source.stopped = true;
        },
        disconnect() {},
      };
      sources.push(source);
      return source;
    },
    createGain() {
      const gain = {
        cancelScheduledValues() {},
        setValueAtTime(v) {
          gain.from = v;
        },
        linearRampToValueAtTime(v, end) {
          gain.to = v;
          gain.end = end;
        },
      };
      return { gain, connect() {}, disconnect() {} };
    },
  };
  return { context, sources };
}
test('crossfade uses a single loop per score. Reversing mid-fade reuses the source', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { context, sources } = audio(),
    requested = [];
  const { arrive } = mixer(context, {}, async (id) => {
    requested.push(id);
    return id;
  });
  const a = 'advanced',
    b = 'beginner';
  await arrive(a);
  await arrive(a);
  assert.equal(sources.length, 1);
  context.currentTime = 5;
  await arrive(b);
  assert.equal(sources.length, 2);
  const [old, next] = sources;
  assert.equal(old.bus.gain.to, 0);
  assert.equal(next.bus.gain.to, 1);
  assert.equal(next.bus.gain.end, 7.05);
  assert(sources.every((s) => s.loop));
  context.currentTime = 6.025;
  await arrive(a);
  assert(Math.abs(old.bus.gain.from - 0.5) < 1e-6);
  assert(Math.abs(next.bus.gain.from - 0.5) < 1e-6);
  assert.equal(old.bus.gain.to, 1);
  t.mock.timers.tick(2200);
  assert.equal(sources.length, 2);
  assert.deepEqual(
    sources.filter((s) => !s.stopped),
    [old],
  );
  assert.deepEqual(requested, [a, b]);
});
test('late audio rendering cannot start a track for an island already left', async () => {
  const { context, sources } = audio();
  let release;
  const later = new Promise((r) => (release = r));
  const { arrive } = mixer(context, {}, (id) => (id === 'beginner' ? later : Promise.resolve(id)));
  const load = arrive('beginner');
  await arrive('advanced');
  release('beginner');
  await load;
  assert.equal(sources.length, 1);
  assert.equal(sources[0].buffer, 'advanced');
});
