import { arc, curve, ease, mix, span, step, track } from './lightwork.js';
import { clamp, pi } from './shape.js';

// The ten abilities of the phoenix (see spells.js for what a row means). She is
// graceful and proud: her magic is in her feathers, her song and her light.
const gold = ['#ff8a1e', '#ffc23a', '#fff0a0'];

// She bends down from her hips, and crouches by `low`. Her feet stay where they
// are, and the long train rises only a little.
function bow({ parts, turn }, angle, low = 0) {
  if (!angle && !low) return;
  turn('x', angle, 0, 0.5, 0);
  parts.body.position.y -= low;
  for (const { leg } of parts.legs) {
    leg.rotation.x -= angle;
    leg.scale.y *= 1 - low / Math.max(0.1, leg.position.y * parts.body.scale.y);
  }
  parts.tail.rotation.z -= 0.35 * angle;
}

export const scores = {
  // Her own voice: she stands tall, her crest rises, and her song ends in a bow.
  22: {
    voice: true,
    before: 0.95,
    after: 1.75,
    still: 1.6,
    stage(kit) {
      const { voice, parts } = kit,
        end = 0.95 + voice.seconds,
        lips = kit.lips(),
        arcs = [0, 1, 2].map(() => kit.stroke(curve(18, (f) => { const a = mix(-0.75, 0.75, f); return [-Math.sin(0.5) * Math.cos(a), Math.sin(a), Math.cos(a)]; }), { width: 0.075, colors: ['#ff7a3c', '#ffb02e', '#ff5f9f'], tip: 1000 })),
        notes = kit.spray(8, { shape: 'note', colors: ['#ff6a3c', '#ffb01f', '#e0559f'], size: 0.24, dir: [-1.0, 1.5, 0.5], scatter: [0.5, 0.3, 0.3], wobble: 0.14, rate: 0.36, once: true, grow: [0.6, 1.1] }),
        at = kit.vec(0, 0, 0);
      return {
        act: (s) => {
          const up = span(s, 0.1, 0.75, end + 0.1, end + 0.5),
            call = kit.loud(),
            bend = arc(s, end + 0.3, end + 1.45);
          return {
            nod: 0.1 * arc(s, 0, 0.35) - 0.34 * up - 0.22 * call + 0.95 * bend,
            lean: -0.09 * up + 0.24 * bend,
            tilt: 0.16 * Math.sin((s - 0.95) * 4.2) * up + 0.12 * bend,
            look: 0.12 * Math.sin((s - 0.95) * 2.4) * up,
            spread: 0.3 * up + 0.1 * call + 0.34 * bend,
            shine: up,
            lift: 0.05 * up,
            wag: 0.3 * up,
            joy: span(s, end + 0.4, end + 0.55, end + 1.35, end + 1.55),
          };
        },
        dress(s, k) {
          lips(kit.loud() * k);
          const up = k * span(s, 0.1, 0.6, end + 0.1, end + 0.6);
          // The crest opens like a fan and trembles with every tone.
          parts.crest.rotation.x -= 0.24 * up + 0.1 * k * kit.loud();
          parts.crest.scale.multiplyScalar(1 + 0.16 * up);
        },
        light(s, k) {
          kit.mouth(at);
          arcs.forEach(({ mesh, set }, i) => {
            const u = ((s - 0.95) * 1.15 + i / 3 + 1) % 1;
            mesh.position.set(at.x - 0.08, at.y, at.z + 0.1);
            mesh.scale.setScalar(0.3 + 1.2 * u);
            set(k * Math.sin(u * pi) ** 0.6 * Math.min(1, 0.25 + kit.loud()) * span(s, 0.95, 1.05, end, end + 0.35));
          });
          notes.mesh.position.set(at.x - 0.2, at.y + 0.1, at.z + 0.1);
          notes.set(s - 1.05, k * (s > 1.05 ? 1 : 0));
        },
        view: () => ({ x: 0.1, y: 2.25, wide: 7, high: 6.9, tilt: 0.3 }),
      };
    },
  },

  // One golden feather leaves her train. It dances, teases her, and is caught in
  // a leap.
  24: {
    seconds: 9.8,
    still: 3.4,
    room: 2.4,
    hush: [[1, 3.2, 'wind']],
    tune: [[0.95, 12, 1, 0.4], [1.9, 14, 0.8, 0.35], [2.4, 16, 0.8, 0.35], [2.9, 19, 0.9, 0.35], [4.45, 7, 0.4, 0.4], [5.4, 9, 0.4, 0.4], [6.85, 16, 1.2, 0.55], [6.95, 19, 1.4, 0.5], [8.75, 12, 1.6, 0.45], [8.85, 24, 1.8, 0.4]],
    stage(kit) {
      const caught = 6.85,
        given = 8.0,
        home = [3.5, 1.05, 0.25],
        // It rises, swirls round her once and a half, and dodges twice.
        way = track([
          [0.9, ...home], [1.5, 3.1, 2.4, 0.9], [2.0, 1.6, 3.5, 1.5], [2.45, -0.6, 3.1, 1.9], [2.85, -2.0, 2.7, 0.3], [3.2, -0.6, 3.6, -1.5], [3.55, 1.5, 4.1, -0.6], [3.9, 0.9, 3.9, 1.4], [4.3, -1.05, 3.35, 1.35],
          [4.55, -2.3, 4.3, 0.9], [4.95, -1.3, 5.0, 0.6], [5.3, 0.75, 3.85, 1.2], [5.55, 1.7, 4.9, 0.7], [6.1, 0.4, 5.6, 0.6], [6.6, -0.35, 5.35, 0.9], [caught, -0.45, 5.2, 0.95],
        ]),
        feather = kit.feather(1.5, 0.3, gold, { order: 5 }),
        halo = kit.disc(0.85, ['#fff3b0', '#ff9a2e'], { face: [0, 0.3, 1], core: 0.1 }),
        streak = kit.trail((s) => way(s + 0.9), caught - 0.9, { width: 0.13, colors: ['#ff7a1e', '#ffc21f', '#ff5f8f', '#ffa51f'], core: 0.4, edge: 0.4, soft: 0.12 }),
        dustOf = kit.motes(Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, r = 0.35 * Math.sqrt(i / 26); return [Math.cos(a) * r, Math.sin(a) * r, 0]; }), { colors: ['#ffc23a', '#ffffff', '#ff8a3c'], size: 0.28, burst: 1.3 }),
        // When it is back, light runs through her whole train.
        back = kit.motes(Array.from({ length: 40 }, (_, i) => [mix(1.1, 4.4, i / 39), 0.95 + 0.7 * Math.sin((i / 39) * 2.2) + 0.35 * Math.sin(i * 2.4), 0.2 + 0.4 * Math.cos(i * 1.9)]), { colors: ['#ffc23a', '#ffffff', '#ff7a4a'], size: 0.3, from: home, burst: 0.8 }),
        at = kit.vec(0, 0, 0),
        beak = kit.vec(0, 0, 0);
      const jump = (s) => arc(s, 5.15, 5.55) * 0.35 + (s < caught ? 2.15 * ease((s - 6.2) / (caught - 6.2)) : 2.15 * (1 - ease((s - caught) / 1.05)));
      return {
        lead: (s) => ({ x: 0, y: jump(s), z: 0, air: arc(s, 6.2, 7.9), level: 0 }),
        act(s) {
          const [x, y, z] = way(clamp(s, 0.9, caught)),
            // She follows it with her eyes.
            follow = span(s, 0.8, 1.2, 6.4, 6.9),
            snap = arc(s, 4.25, 4.75) + arc(s, 5.15, 5.65);
          return {
            look: follow * clamp(Math.atan2(x + 0.4, Math.max(0.6, z + 1.4)) * 0.9, -1.1, 1.1) + 0.9 * span(s, 0.15, 0.5, 0.8, 1.2) + 1.0 * span(s, 7.7, 8.1, 8.7, 9.2),
            nod: -follow * clamp((y - 3) * 0.22, -0.15, 0.55) + 0.3 * snap + 0.35 * span(s, 7.7, 8.1, 8.5, 9),
            lean: 0.24 * snap,
            tilt: 0.14 * Math.sin(s * 3) * follow,
            squash: 0.16 * arc(s, 5.85, 6.3) + 0.1 * arc(s, 7.8, 8.1) + 0.06 * arc(s, 5.0, 5.2),
            spread: 0.35 * span(s, 1, 1.5, 5.8, 6.1) + 0.6 * span(s, 8.7, 9, 9.4, 9.8),
            flutter: 0.5 * snap,
            wag: 0.7 * span(s, 0.2, 0.4, 0.9, 1.3) + 0.8 * span(s, 8.7, 8.9, 9.4, 9.8),
            shine: span(s, 8.6, 8.8, 9.5, 9.8),
            joy: span(s, 8.75, 8.85, 9.6, 9.75),
          };
        },
        light(s, k) {
          kit.mouth(beak);
          const free = way(s),
            held = step(s, caught - 0.22, caught),
            u = ease((s - given) / 0.7);
          at.set(...free).lerp(beak, held);
          if (s > given) at.set(mix(beak.x, home[0], u), mix(beak.y, home[1], u) + 0.9 * Math.sin(u * pi), mix(beak.z, home[2], u) + 1.1 * Math.sin(u * pi));
          const here = k * span(s, 0.85, 1.05, 8.68, 8.8),
            calm = held * (1 - u);
          feather.mesh.position.copy(at);
          feather.mesh.rotation.set(0.5 * Math.sin(s * 3.1) * (1 - calm), 0.9 * Math.sin(s * 2.3) * (1 - calm), mix(0.5 + 0.9 * Math.sin(s * 2.9), -0.25, calm) + (s > given ? u * -2.6 : 0));
          feather.set(here);
          halo.mesh.position.set(at.x, at.y, at.z - 0.06);
          halo.set(here * 0.6);
          streak.set(k * (s < caught ? 0.9 : 0.9 * (1 - step(s, caught, caught + 0.6))), Math.min(s, caught) - 0.9, 0.75 * (1 - step(s, caught, caught + 0.6)));
          if (s < caught + 0.1) dustOf.mesh.position.copy(at);
          dustOf.set(s > caught - 0.05 ? k : 0, 1, clamp((s - caught) / 0.9, 0, 1));
          back.set(s > 8.6 ? k : 0, clamp((s - 8.6) / 0.6, 0, 1), clamp((s - 9.05) / 0.75, 0, 1));
        },
        view: (s) => ({ x: 0.35, y: mix(2.5, 3.6, span(s, 1.2, 2.4, 7.2, 8.2)), wide: 8.6, high: mix(7.6, 9.4, span(s, 1.2, 2.4, 7.2, 8.2)), tilt: 0.3 }),
      };
    },
  },

  // At the edge of the lagoon she meets herself, made of light. Where her beak
  // touches the water, ripples run out like feathers.
  26: {
    seconds: 9.8,
    still: 3.4,
    room: 2,
    site: ({ ids }) => (ids.has('lagoon') ? { x: 11.3, z: 9.15 } : null),
    hush: [[5.35, 1.6, 'water']],
    tune: [[1.1, 7, 1.6, 0.3], [1.7, 11, 1.6, 0.3], [2.4, 14, 1.8, 0.35], [5.4, 19, 1.4, 0.45], [5.75, 16, 1.4, 0.35], [6.1, 12, 1.8, 0.35], [7.6, 7, 1.8, 0.35]],
    stage(kit) {
      const water = 0.07,
        // Without a lagoon she finds herself in a pool of light.
        lagoon = kit.land.ids.has('lagoon'),
        [cx, cz] = lagoon ? [13.3 - 11.3, 11 - 9.15] : [1.9, 1.75],
        // The leaf boat floats over to the other side, so that she can see
        // herself, and comes home alone.
        boat = kit.land.spots.find((q) => q.ride && q.id === 'raft'),
        pool = { x: kit.g.position.x - kit.land.x + cx, z: kit.g.position.z + cz, rx: 2.8, rz: 1.62, y: water },
        self = kit.double('#ff9a2e', '#ffe9a0', pool),
        light = lagoon ? null : kit.disc(1, ['#bff4ff', '#4fc3ff'], { core: 0.1, edge: 0.3 }),
        waves = [0, 1, 2].map((i) => kit.ring([['#ffffff', '#ffd23f'], ['#ff9a5a', '#fff0b0'], ['#ffffff', '#ff8fb8']][i], { width: 0.07, shimmer: 0.2, order: 6 })),
        feathers = [0, 1].map((i) => kit.flower(9, { r0: 0.35, long: 1.0, wide: 0.19, turn: i * 0.35, order: 6, colors: [['#ff9a2e', '#ffe48a'], ['#ff5f9f', '#ffd0e2'], ['#17b8ac', '#d2fff4']] })),
        drops = kit.spray(14, { shape: 'drop', colors: ['#ffffff', '#ffe9a0', '#8fe9ff'], size: 0.14, dir: [0, 1.5, 0], scatter: [0.8, 0.5, 0.6], fall: 1.4, rate: 1.2, once: true }),
        beak = kit.vec(0, 0, 0),
        // Where the tip of her beak meets the water.
        touch = [1.9, 1.7];
      const dipped = (s) => span(s, 4.35, 5.25, 5.7, 6.6);
      if (boat) kit.after(() => (boat.afloat = false));
      light?.mesh.scale.set(pool.rx, 1, pool.rz);
      light?.mesh.position.set(cx, 0.05, cz);
      return {
        lead: (s) => ({ x: 0, y: 0, z: 0, free: s > 0.1 && s < 8.8, heading: mix(0.08, 0.9, span(s, 0.1, 0.9, 8.5, 9.3)) }),
        act: (s) => {
          const see = span(s, 0.5, 1.2, 7.8, 8.6);
          return {
            nod: 0.4 * see * (1 - 0.9 * dipped(s)) - 0.3 * arc(s, 6.4, 7.6),
            tilt: 0.24 * Math.sin((s - 1) * 1.7) * span(s, 1, 1.5, 4, 4.5) + 0.18 * span(s, 6.6, 7, 7.9, 8.4),
            look: 0.16 * Math.sin((s - 1) * 1.2) * see,
            raise: 0.95 * span(s, 2.0, 2.8, 3.6, 4.3),
            spread: 0.12 * see + 0.3 * dipped(s) + 0.6 * span(s, 6.5, 7.1, 8, 8.8),
            shine: 0.8 * see,
            joy: span(s, 3.0, 3.12, 3.7, 3.85) + span(s, 7, 7.15, 8.4, 8.6),
          };
        },
        dress(s, k) {
          bow(kit, k * (0.2 * span(s, 0.6, 1.3, 7.6, 8.6) + 1.02 * dipped(s)), 0.34 * k * dipped(s));
        },
        light(s, k) {
          const dip = dipped(s);
          if (boat?.ride && k > 0) {
            const away = span(s, 0, 1.6, 8.3, 9.7);
            boat.afloat = true;
            boat.ride.position.x = boat.x + 2.15 * away;
            boat.ride.position.z = boat.z + 0.42 * away;
          }
          if (s > 4.9 && s < 5.75 && dip > 0.8) {
            kit.mouth(beak);
            touch.splice(0, 2, beak.x, beak.z);
          }
          self.mirror(0.3, mix(0.76, 0.95, dip), mix(0.3, 1, dip), 0.05 * arc(s, 5.3, 8.2) * Math.sin(s * 9));
          self.set(k * 0.95 * span(s, 0.9, 1.9, 8.2, 9.2) * (1 - 0.25 * arc(s, 5.3, 7.5)));
          light?.set(k * 0.8 * span(s, 0.3, 1.2, 8.6, 9.6));
          waves.forEach((ring, i) => {
            const u = clamp((s - 5.3 - i * 0.4) / 2.3, 0, 1);
            ring.set(k * 0.95 * (1 - u) * Math.min(1, u * 9), 0.15 + 1.9 * u ** 0.8, touch[0], water + 0.05, touch[1]);
          });
          feathers.forEach((f, i) => {
            const u = clamp((s - 5.35 - i * 0.55) / 2.1, 0, 1);
            f.mesh.position.set(touch[0], water + 0.06 + i * 0.01, touch[1]);
            f.mesh.scale.setScalar(0.2 + 1.3 * u ** 0.7);
            f.mesh.rotation.y = 0.5 * u;
            f.set(k * 0.95 * Math.sin(pi * u) ** 0.7, 0.001);
          });
          drops.mesh.position.set(touch[0], water, touch[1]);
          drops.set(s - 5.3, k * (s > 5.3 ? 1 : 0));
        },
        view: () => ({ x: 0.75, y: 0.75, z: 1.5, wide: 7.6, high: 8.2, tilt: 0.74 }),
      };
    },
  },
};
