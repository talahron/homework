import { arc, bars, curve, ease, mix, slant, span, step, struck, track } from './lightwork.js';
import { clamp, pi, tau } from './shape.js';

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

// Her song of the dawn: when, which note, for how long, and which of her nine
// plumes it wakes. The higher the note, the higher the plume.
const song = [[1.0, 0, 1.1, 0], [1.5, 4, 0.9, 1], [1.85, 9, 0.9, 3], [2.2, 7, 1.2, 2], [2.95, 12, 0.9, 5], [3.3, 11, 0.9, 4], [3.65, 14, 1.2, 6], [4.4, 16, 0.9, 7], [4.8, 19, 1.8, 8]];
const dawn = ['#ff3f74', '#ff5a3a', '#ff862b', '#ffb31f', '#ffd93a', '#ff8fc4', '#d77bff', '#7f9bff', '#38cfe6'];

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
        arcs = [0, 1, 2].map(() => kit.stroke(curve(18, (f) => { const a = mix(-0.4, 1.0, f); return [-Math.cos(a), Math.sin(a), 0.1]; }), { width: 0.06, colors: ['#ff7a3c', '#ffb02e', '#ff5f9f'], tip: 1000 })),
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
            // Half in profile, so that her beak is seen to open.
            look: (0.12 * Math.sin((s - 0.95) * 2.4) - 0.55) * up,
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
            mesh.position.set(at.x, at.y, at.z);
            mesh.scale.setScalar(0.5 + 1.2 * u);
            set(k * Math.sin(u * pi) ** 0.6 * Math.min(1, 0.25 + kit.loud()) * span(s, 0.95, 1.05, end, end + 0.35));
          });
          notes.mesh.position.set(at.x - 0.7, at.y + 0.2, at.z + 0.1);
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
    still: 5.6,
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
        lagoon = kit.there,
        [cx, cz] = lagoon ? [13.3 - 11.3, 11 - 9.15] : [1.9, 1.75],
        // The leaf boat floats over to the other side, so that she can see
        // herself, and comes home alone.
        boat = kit.land.spots.find((q) => q.ride && q.id === 'raft'),
        pool = { x: kit.g.position.x - kit.land.x + cx, z: kit.g.position.z + cz, rx: 2.8, rz: 1.62, y: water },
        self = kit.double('#ff9a2e', '#ffe9a0', { pool }),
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

  // Every note of her song wakes another plume, and at the end all nine of them
  // play together, like the strings of one instrument.
  28: {
    seconds: 9.8,
    still: 6.7,
    room: 2.2,
    tune: [...song.map(([at, tone, long]) => [at, tone, long, 0.5]), ...song.map(([, tone], i) => [5.85 + 0.09 * i, tone, 1.4, 0.32]), ...song.map(([, tone], i) => [6.85 + 0.08 * i, 24 - tone, 1.4, 0.26]), [7.85, 12, 1.9, 0.4], [7.9, 16, 1.9, 0.4], [7.95, 19, 2.1, 0.4]],
    stage(kit) {
      const { parts } = kit,
        lips = kit.lips(),
        times = song.map(([at]) => at),
        sung = (s) => struck(times, s, 3.4),
        // One string of light along every plume. It moves with her train.
        strings = parts.plumes.map((path, i) =>
          kit.stroke(path.map(([x, y, z]) => [x, y + 0.05, z + 0.08]), { parent: parts.tail, width: (f) => 0.07 + 0.11 * Math.sin(pi * Math.min(1, f * 1.02)), colors: ['#fff2b0', dawn[i], dawn[i], '#ffffff'], core: 0.95, edge: 0.85, taper: 0, tip: 9 }),
        ),
        tips = parts.plumes.map((path) => path.at(-1)),
        notes = [0, 1, 2].map((q) => kit.spray(4, { shape: 'note', colors: [dawn[q * 3], '#ffb01f', dawn[q * 3 + 1]], size: 0.3, spread: [0.1, 0.1, 0.1], dir: [0.35, 1.5, 0.2], scatter: [0.55, 0.35, 0.2], wobble: 0.14, rate: 0.62, once: true, grow: [0.6, 1.1] })),
        // The eye of the plume that sings lights up.
        lamps = [0, 1, 2].map(() => kit.disc(0.95, ['#fffbe0', '#ffc23a'], { face: [0, 0.3, 1], core: 0.7 })),
        rings = [0, 1, 2].map((i) => kit.ring([['#ffb02e', '#ff5f8f'], ['#ff8fc4', '#8f9bff'], ['#ffe27a', '#38cfe6']][i], { face: [0, 0, 1], width: 0.05, n: 80, core: 0.4, edge: 0.6 })),
        glitter = kit.motes(Array.from({ length: 70 }, (_, i) => { const p = parts.plumes[i % 9], q = p[2 + (i % 6)]; return [1.35 + q[0] * 1.15, 1.6 + q[1] * 2.1 + 0.2 * Math.sin(i * 5), -0.2 - 0.4 * (i % 9) / 8, dawn[i % 9]]; }), { size: 0.26, burst: 1.1, heart: [2.6, 1.6, 0] }),
        at = kit.vec(0, 0, 0);
      const all = (s) => span(s, 5.7, 6.1, 8.0, 8.9);
      return {
        act(s) {
          const ready = span(s, 0.15, 0.8, 8.2, 9.0),
            call = sung(s),
            full = all(s),
            bend = arc(s, 8.5, 9.7);
          return {
            nod: 0.1 * arc(s, 0, 0.4) - 0.24 * ready - 0.24 * call - 0.12 * full + 0.7 * bend,
            // Half in profile while she sings alone, and to the viewer with the chord.
            look: (0.16 * Math.sin(s * 1.7) - 0.5) * ready * (1 - full) + 0.35 * full * Math.sin((s - 5.8) * 1.6),
            tilt: 0.13 * Math.sin(s * 2.3) * ready,
            roll: 0.045 * Math.sin(s * 2.3) * ready,
            spread: 0.16 * ready + 0.22 * call + 0.75 * full,
            both: 0.35 * full,
            flutter: 0.12 * call,
            shine: ready,
            joy: span(s, 7.7, 7.85, 9.4, 9.6),
          };
        },
        dress(s, k) {
          lips(Math.max(sung(s), 0.55 * all(s) * (0.5 + 0.5 * Math.sin(s * 9)) * (1 - step(s, 7.4, 7.8))) * k);
          // The train opens upwards like a harp.
          const open = k * span(s, 0.25, 1.1, 8.3, 9.4);
          parts.tail.rotateZ(0.2 * open + 0.03 * Math.sin(s * 2.3) * open);
          parts.tail.scale.y *= 1 + 0.42 * open;
        },
        light(s, k) {
          const full = all(s);
          song.forEach(([t, , , plume], j) => {
            const line = strings[plume],
              // A wave through all of them, from the lowest to the highest.
              wave = 0.5 + 0.5 * Math.sin((s - 5.85) * 6.2 - plume * 0.7);
            line.uniforms.look.value[2] = 0.12 + 0.45 * full;
            line.set(s > t ? k * mix(0.62 + 0.38 * Math.exp((t - s) * 2.4), 0.35 + 0.65 * wave, full) * (1 - step(s, 8.3, 9.3)) : 0, 0, clamp((s - t) / 0.28, 0, 1));
            // The note itself flies off from the end of its plume.
            if (s >= t && !(s >= (song[j + 3]?.[0] ?? 99))) {
              kit.on(parts.tail, ...tips[plume], at);
              notes[j % 3].mesh.position.copy(at);
              notes[j % 3].set(s - t, k);
              lamps[j % 3].mesh.position.copy(at).z += 0.12;
              lamps[j % 3].mesh.scale.setScalar(0.7 + 0.6 * step(s, t + 0.1, t + 0.5));
              lamps[j % 3].set(k * span(s, t + 0.12, t + 0.26, t + 0.4, t + 1.3));
            }
          });
          rings.forEach((ring, i) => {
            const u = (s - 5.85 - i * 0.5) / 1.9;
            ring.set(u > 0 && u < 1 ? k * 0.9 * Math.min(1, u * 6) * (1 - u) : 0, 0.5 + 5.2 * clamp(u, 0, 1) ** 0.8, 1.9, 1.9, -1.4);
          });
          glitter.set(k * (s > 6.1 ? 1 : 0), clamp((s - 6.1) / 0.8, 0, 1), clamp((s - 7.9) / 1.3, 0, 1));
          if (full > 0) kit.wave(k * 0.9 * full, { x: 1.6, z: 0, r: 8 * ((s - 5.85) / 2.6), push: 2, lift: 2.5, color: '#ffc46b', gleam: 0.5, breadth: 1.8 });
          kit.sky(k * span(s, 0.9, 5.2, 7.9, 9.5), { dusk: [1.16, 0.99, 0.97], light: [1.08, 0.98, 0.92], rim: [1.3, 1.05, 0.85] });
        },
        view: () => ({ x: 1.4, y: 2.25, wide: 8.3, high: 8, tilt: 0.3 }),
      };
    },
  },

  // Ribbons of light leave her train. She turns, they wind themselves round her,
  // and there she stands in the cloak of the sun, until it opens in the air.
  30: {
    seconds: 9.8,
    still: 4.6,
    room: 2.6,
    hush: [[1.4, 2.6, 'whirl'], [5.3, 1.8, 'wind']],
    tune: [[0.4, 7, 0.9, 0.35], [1.0, 12, 0.8, 0.35], [1.5, 14, 0.8, 0.4], [1.95, 16, 0.8, 0.4], [2.4, 19, 0.8, 0.4], [2.85, 21, 0.8, 0.4], [3.6, 24, 1.8, 0.5], [3.65, 16, 1.8, 0.4], [3.7, 12, 1.8, 0.4], [5.4, 12, 0.8, 0.4], [5.7, 16, 0.8, 0.4], [6.0, 19, 0.8, 0.4], [6.3, 24, 2, 0.5], [8.0, 19, 1, 0.35], [8.4, 12, 1.8, 0.45], [8.45, 16, 1.8, 0.4]],
    stage(kit) {
      const { parts } = kit,
        n = 9,
        hem = 0.46,
        tips = [[4.1, 0.9, 0], [4.55, 1.95, -0.95], [3.6, 2.25, -2.3]],
        // From the end of a plume it comes round her, down to the hem, and winds
        // up to her shoulders.
        ribbon = (i) => {
          const q = i / (n - 1),
            [a, b, c] = tips,
            tip = q < 0.5 ? a.map((v, j) => mix(v, b[j], q * 2)) : b.map((v, j) => mix(v, c[j], q * 2 - 1)),
            start = Math.atan2(tip[0], tip[2]),
            far = Math.hypot(tip[0], tip[2]),
            low = pi / 2 + 0.7 + (i / n) * tau,
            turn = (f) => (f < hem ? mix(start, low, f / hem) : low + 1.75 * ((f - hem) / (1 - hem))),
            wide = (f) => (f < hem ? mix(far, 1.85, ease(f / hem)) : mix(1.85, 0.36, ((f - hem) / (1 - hem)) ** 0.72)),
            high = (f) => (f < hem ? mix(tip[1], 0.14, ease(f / hem)) + 0.7 * Math.sin((f / hem) * pi) : mix(0.14, 2.32, ((f - hem) / (1 - hem)) ** 1.1));
          return {
            points: curve(64, (f) => [Math.sin(turn(f)) * wide(f), high(f), Math.cos(turn(f)) * wide(f)]),
            width: (f) => (f < hem ? mix(0.1, 0.5, (f / hem) ** 1.5) : mix(0.5, 0.16, (f - hem) / (1 - hem))),
            face: (f) => [Math.sin(turn(f)) * 0.85, 0.52, Math.cos(turn(f)) * 0.85],
            colors: [['#ffd24a', '#ff5f8f', '#a83fc8', '#e8407c', '#ff6a3c', '#ffb02e', '#ffeaa0'], ['#ffb02e', '#ff7a3c', '#c8409a', '#ff4f6d', '#ff8a2b', '#ffc83a', '#fff3c0'], ['#ff8fc4', '#ffb02e', '#8a3fd0', '#d840a0', '#ff5a5a', '#ff9f2a', '#ffe27a']][i % 3],
          };
        },
        cloak = Array.from({ length: n }, (_, i) => kit.stroke([ribbon(i)], { core: 0.12, rim: 0.75, edge: 0.16, taper: 0, soft: 0.05, tip: 26, shimmer: 0.05 })),
        strings = parts.plumes.map((path) => kit.stroke(path.map(([x, y, z]) => [x, y + 0.04, z + 0.07]), { parent: parts.tail, width: 0.075, colors: ['#ffb02e', '#ffe27a', '#ffffff'], core: 0.5, edge: 0.6, tip: 8 })),
        petals = kit.spray(34, { shape: 'leaf', colors: ['#ffc23a', '#ff7a4a', '#ff8fc4', '#fff0a8'], size: 0.3, spread: [2.6, 0.7, 2.2], dir: [0, -1.5, 0], scatter: [0.9, 0.5, 0.7], wobble: 0.3, rate: 0.5, once: true, grow: [0.7, 1.1] }),
        stars = kit.motes(Array.from({ length: 48 }, (_, i) => { const a = i * 2.4, q = ((i * 17) % 48) / 48, r = mix(2.0, 0.55, q); return [Math.sin(a) * r, mix(0.3, 2.2, q), Math.cos(a) * r]; }), { colors: ['#ffffff', '#ffe27a', '#ffb0d6'], size: 0.24, from: (f, p) => p.slice(0, 3), burst: 0.6 }),
        ground = kit.disc(3.2, ['#ffe27a', '#ff8a4a'], { core: 0.05, edge: 1 });
      const spin = (s) => 2 * tau * ease((s - 1.45) / 2.35),
        rise = (s) => 2.2 * span(s, 5.35, 6.3, 7.3, 8.5);
      return {
        lead: (s) => ({ x: 0, y: rise(s), z: 0, heading: 0.08 + spin(s) + tau * ease((s - 5.6) / 2.2), free: s > 1.3 && s < 8.2, fly: s > 5.35 && s < 8.3, level: 0 }),
        act(s) {
          const robe = span(s, 3.6, 4.1, 5.0, 5.3);
          return {
            spread: span(s, 0.15, 0.7, 1.2, 1.6) + 0.35 * span(s, 1.6, 2.0, 3.0, 3.6) + 0.7 * span(s, 8.3, 8.6, 9.1, 9.7),
            both: 0.45 * span(s, 0.2, 0.75, 1.1, 1.5),
            nod: -0.3 * span(s, 0.2, 0.7, 1.1, 1.5) - 0.04 * robe + 0.4 * arc(s, 8.5, 9.6),
            look: robe * 0.55 * Math.sin((s - 3.7) * 3.6),
            tilt: 0.1 * robe,
            squash: 0.1 * arc(s, 5.05, 5.4) + 0.08 * arc(s, 8.35, 8.7),
            wag: 0.7 * span(s, 0.6, 0.8, 1.2, 1.6),
            shine: span(s, 0.4, 1.0, 8.6, 9.4),
            joy: span(s, 4.35, 4.5, 5.0, 5.15) + span(s, 8.7, 8.85, 9.4, 9.6),
          };
        },
        dress(s, k) {
          // Her train is gathered while she whirls.
          const slim = k * (span(s, 1.4, 1.9, 3.2, 3.9) + 0.6 * span(s, 5.6, 6.0, 7.6, 8.2));
          parts.tail.scale.x *= 1 - 0.32 * slim;
          parts.tail.scale.y *= 1 - 0.45 * slim;
        },
        light(s, k) {
          strings.forEach((line, i) => line.set(k * span(s, 0.5 + i * 0.04, 0.8 + i * 0.04, 1.5, 2.1), 0, clamp((s - 0.5 - i * 0.05) / 0.5, 0, 1)));
          const open = ease((s - 5.35) / 1.2),
            gone = step(s, 7.0, 8.4);
          cloak.forEach((line, i) => {
            const late = 0.05 * i;
            line.mesh.scale.set(1 + 1.35 * open + 0.7 * gone, 1 - 0.5 * open, 1 + 1.35 * open + 0.7 * gone);
            line.mesh.position.y = rise(s) + 0.75 * open;
            line.mesh.rotation.y = 0.1 * Math.sin(s * 1.6) + 1.9 * ease((s - 5.35) / 3);
            line.set(k * 0.92 * step(s, 1.1 + late, 1.3 + late) * (1 - step(s, 7.5, 8.5)), mix(0.9 * hem * ease((s - 2.7 - late) / 1.1), 1, ease((s - 7.0) / 1.5)), clamp((s - 1.1 - late) / 2.5, 0, 1));
          });
          stars.mesh.position.y = rise(s);
          stars.set(k * (s > 3.5 ? 0.6 + 0.4 * Math.sin(s * 9) : 0), clamp((s - 3.5) / 0.5, 0, 1), clamp((s - 5.3) / 1.0, 0, 1));
          ground.mesh.position.y = 0.05;
          ground.set(k * (0.5 * span(s, 3.3, 3.9, 5.0, 5.6) + 0.35 * span(s, 5.6, 6.2, 7.6, 8.4)));
          petals.mesh.position.set(0, 3.3, 0);
          petals.set(s - 7.1, s > 7.1 ? k : 0);
        },
        view(s) {
          const up = span(s, 5.2, 6.2, 8.0, 9.2);
          return { x: mix(1.0, 0.3, step(s, 1.8, 3.2)), y: mix(2.1, 3.0, up), wide: mix(8, 9.6, up), high: mix(7.8, 10.4, up), tilt: mix(0.34, 0.42, up) };
        },
      };
    },
  },

  // Her train is a brush: she flies once round the page and paints a sunflower
  // in the air, and while she glides about it, it opens.
  32: {
    seconds: 11.2,
    still: 7.6,
    room: 2.4,
    hush: [[0.7, 5, 'wind']],
    tune: [[0.6, 7, 0.8, 0.35], [1.5, 12, 0.7, 0.35], [2.05, 14, 0.7, 0.32], [2.6, 16, 0.7, 0.35], [3.15, 19, 0.7, 0.32], [3.7, 16, 0.7, 0.35], [4.25, 14, 0.7, 0.32], [4.8, 19, 0.7, 0.35], [5.35, 21, 1, 0.38], [6.1, 23, 0.8, 0.35], [6.5, 24, 0.8, 0.35], [6.9, 26, 0.8, 0.35], [7.3, 28, 1, 0.4], [7.65, 24, 2.2, 0.5], [7.7, 16, 2.2, 0.4], [7.75, 12, 2.4, 0.45], [7.8, 7, 2.4, 0.35]],
    stage(kit) {
      const { parts } = kit,
        n = 13,
        [begin, end, open] = [1.45, 5.55, 6.0],
        middle = [0, 4.3, -0.6],
        lap = (s) => { const u = clamp((s - begin) / (end - begin), 0, 1); return mix(u, ease(u), 0.45); },
        // One line without a lift: out and back for each petal.
        petal = (f) => {
          const q = f * n,
            i = Math.min(n - 1, Math.floor(q)),
            u = q - i,
            a = ((i + 0.5 + (u - 0.5) * 0.86) / n) * tau,
            r = 0.68 + 1.2 * Math.sin(u * pi) ** 0.72;
          return [middle[0] + Math.sin(a) * r, middle[1] + Math.cos(a) * r, middle[2]];
        },
        line = kit.stroke([{ points: curve(n * 14, petal), width: (f) => 0.045 + 0.085 * Math.sin(((f * n) % 1) * pi) ** 2, colors: ['#ff7a1e', '#ffb01e', '#ff8a2b', '#ffc83a', '#ff7a1e'] }], { core: 0.55, edge: 0.45, taper: 0, soft: 0, tip: 45, shimmer: 0.1 }),
        glow = kit.disc(3.4, ['#fff3b8', '#ffc23a', '#ff9a4a'], { face: [0, 0, 1], core: 0, edge: 1 }),
        leaves = [
          kit.flower(n, { r0: 0.6, long: 1.65, wide: 0.44, colors: ['#e8620e', '#ff9a1e', '#ffc83a', '#ffe88a'], turn: pi / n, curl: -0.25, order: 3 }),
          kit.flower(n, { r0: 0.55, long: 1.36, wide: 0.4, colors: ['#ff7a14', '#ffb01e', '#ffdc5a', '#fff3b0'], curl: -0.25, order: 4 }),
        ],
        heart = kit.disc(0.74, ['#8a4a1a', '#c8641e', '#ff9a2e'], { face: [0, 0, 1], core: 0, edge: 0.2, order: 5 }),
        // Seeds in the order in which a real sunflower has them.
        seeds = kit.motes(Array.from({ length: 66 }, (_, i) => { const a = i * 2.39996, r = 0.66 * Math.sqrt((i + 0.5) / 66); return [middle[0] + r * Math.cos(a), middle[1] + r * Math.sin(a), middle[2] + 0.08]; }), { colors: ['#ffd24a', '#fff0b0', '#ffb02e'], size: 0.17, from: (f) => [middle[0] + 1.9 * Math.sin(f * 20), middle[1] + 1.9 * Math.cos(f * 20), middle[2] + 0.4], burst: 0.8, heart: middle, order: 6 }),
        ink = kit.spray(18, { colors: ['#ffc23a', '#ffffff', '#ff8a4a'], size: 0.24, spread: [0.1, 0.1, 0.1], dir: [0, -0.9, 0.2], scatter: [0.6, 0.5, 0.3], fall: 0.4, rate: 0.9 }),
        falls = kit.spray(20, { shape: 'leaf', colors: ['#ffc23a', '#ff9a1e', '#ffe27a'], size: 0.3, spread: [2.2, 1.6, 0.4], dir: [0, -2.6, 0.7], scatter: [0.8, 0.5, 0.6], wobble: 0.3, rate: 0.42, once: true, grow: [0.8, 1] }),
        rays = kit.ring(['#ffc23a', '#fff0b0', '#ff8a4a'], { face: [0, 0, 1], width: 0.1 }),
        goal = kit.vec(0, 0, 0);
      // The flower looks at us.
      for (const { mesh } of leaves) {
        mesh.rotation.x = pi / 2;
        mesh.position.set(...middle);
      }
      const ahead = 2.0,
        angle = (s) => lap(s) * tau + ahead,
        circle = (s) => [3.05 * Math.sin(angle(s)), middle[1] - 1.45 + 2.45 * Math.cos(angle(s)), 0.75],
        up = track([[0.55, 0, 0, 0], [0.95, 1.1, 0.9, 0.7], [begin, ...circle(begin)]]),
        round = track([[end, ...circle(end)], [6.15, 2.5, 2.75, -2.0], [6.8, -0.5, 3.1, -3.1], [7.4, -3.3, 2.5, -1.2], [8.0, -2.3, 1.3, 1.3], [8.75, -0.4, 0, 1.5]]),
        way = (s) => (s < begin ? up(s) : s < end ? circle(s) : round(s));
      return {
        lead(s) {
          const [x, y, z] = way(s),
            brush = s >= begin && s < end;
          return { x, y, z, fly: s > 0.55 && s < 8.7, free: s > 0.5 && s < 8.5, level: brush ? 0.25 : span(s, 5.6, 6.1, 7.6, 8.4) * 0.7, ...(brush ? { heading: 0.08 + 1.35 * Math.cos(angle(s)) } : s > end && s < 8.35 ? { along: true } : {}) };
        },
        act: (s) => {
          const [climb, bank] = s > end && s < 8.6 ? slant(round, s) : [0, 0];
          return {
            squash: 0.13 * arc(s, 0.2, 0.62) + 0.1 * arc(s, 8.65, 9.0),
            nod: 0.18 * arc(s, 0.1, 0.55) - 0.12 * span(s, begin, 2, 5, 5.6) - 0.2 * climb + 0.45 * span(s, 9.4, 9.8, 10.2, 10.7),
            look: 0.35 * Math.sin(angle(s)) * span(s, 1.5, 2, 5, 5.5) + 0.35 * span(s, 8.9, 9.1, 9.3, 9.6),
            roll: -0.3 * bank,
            lean: 0.25 * span(s, 9.4, 9.8, 10.2, 10.7),
            spread: 0.85 * span(s, 8.75, 9.05, 10.3, 10.9),
            shine: span(s, 1, 1.6, 8, 9),
            wag: 0.6 * span(s, 9, 9.2, 10.4, 10.8),
            joy: span(s, 8.95, 9.05, 10.5, 10.8),
          };
        },
        dress(s, k) {
          // The longest plume is where the line grows.
          const hold = k * span(s, begin - 0.35, begin + 0.1, end - 0.1, end + 0.35);
          if (hold < 0.01) return;
          const tip = parts.plumes[4].at(-1);
          goal.set(...petal(clamp(lap(s), 0, 0.9999)));
          kit.reach(parts.tail, tip, goal, hold);
          kit.on(parts.tail, 0, 0, 0, kit.scratch);
          const far = kit.scratch.distanceTo(goal),
            long = Math.hypot(...tip) * kit.size;
          parts.tail.scale.multiplyScalar(mix(1, clamp(far / long, 0.6, 1.25), hold));
        },
        light(s, k) {
          const drawn = lap(s),
            bloom = step(s, open, 7.7),
            gone = step(s, 10.2, 11.1),
            puff = 1 + 0.1 * arc(s, 7.5, 8.1);
          line.set(k * step(s, begin - 0.1, begin + 0.1) * (1 - step(s, 6.4, 7.5)), 0, drawn);
          ink.mesh.position.set(...petal(clamp(drawn, 0, 0.9999)));
          ink.set(s, k * span(s, begin, begin + 0.2, end - 0.1, end + 0.3));
          glow.mesh.position.set(middle[0], middle[1], middle[2] - 0.2);
          glow.set(k * (0.3 * step(s, 3, 5.5) + 0.45 * bloom) * (1 - gone));
          leaves.forEach((q, i) => {
            const late = i ? 0 : 0.35,
              b = step(s, open - 0.25 + late, 7.5 + late * 0.6);
            q.mesh.scale.setScalar((0.55 + 0.45 * b) * puff);
            q.mesh.rotation.z = 0.5 * (1 - b) * (i ? 1 : -1) + 0.03 * Math.sin(s * 1.6 + i);
            q.set(k * 0.95 * step(s, open - 0.25 + late, open + 0.35 + late) * (1 - gone), 1.35 * (1 - b) + 0.05 * Math.sin(s * 2) * b + 0.35 * gone, 1);
          });
          heart.mesh.position.set(middle[0], middle[1], middle[2] + 0.04);
          heart.set(k * 0.95 * step(s, 5.6, 6.3) * (1 - gone));
          seeds.set(k * (s > 5.5 ? 1 : 0), clamp((s - 5.5) / 1.3, 0, 1), clamp((s - 10.1) / 1.0, 0, 1));
          const u = clamp((s - 7.6) / 1.1, 0, 1);
          rays.set(k * (u > 0 ? 1 - u : 0), 2.1 + 2.2 * u ** 0.7, ...middle);
          falls.mesh.position.set(middle[0], middle[1] + 0.3, middle[2] + 0.4);
          falls.set(s - 8.6, s > 8.6 ? k : 0);
          kit.wave(k * span(s, 7.55, 7.8, 8.8, 9.6), { r: 9 * clamp((s - 7.55) / 2, 0, 1), push: 1.5, lift: 2.5, color: '#ffd45a', gleam: 0.38, breadth: 2.6 });
        },
        view: (s) => ({ x: mix(0.3, 0, step(s, 5, 7)), y: mix(2.3, 4.0, span(s, 0.7, 1.9, 8.2, 9.6)) - 0.15 * step(s, 8.2, 9.6), wide: mix(8.6, 10.6, span(s, 0.7, 1.7, 9.9, 11)), high: mix(8, 11, span(s, 0.7, 1.7, 9.9, 11)), tilt: 0.24 }),
      };
    },
  },

  // She passes the waterfall so closely that its light stays on her wings. Over
  // the pond she whirls, and all of it flies out and opens as a fan.
  34: {
    seconds: 10,
    still: 6.3,
    room: 2.6,
    site: ({ ids }) => (ids.has('grotto') && ids.has('pond') ? { x: 12.9, z: 5.9 } : null),
    hush: [[1.7, 1.3, 'water'], [4.3, 1.4, 'whirl'], [7.0, 1.2, 'water']],
    tune: [[1.0, 0, 0.8, 0.32], [2.0, 12, 0.5, 0.35], [2.18, 14, 0.5, 0.35], [2.36, 16, 0.5, 0.36], [2.54, 19, 0.5, 0.36], [2.72, 21, 0.9, 0.38], [4.4, 7, 0.6, 0.36], [4.62, 9, 0.6, 0.36], [4.84, 12, 0.6, 0.38], [5.06, 14, 0.6, 0.4], [5.28, 16, 0.6, 0.42], [5.55, 19, 2, 0.5], [5.58, 12, 2, 0.4], [5.61, 7, 2, 0.36], [7.1, 16, 0.5, 0.3], [7.3, 14, 0.5, 0.3], [7.5, 12, 0.5, 0.3], [7.7, 7, 1.4, 0.32], [8.9, 12, 1.6, 0.36]],
    stage(kit) {
      const { parts } = kit,
        rainbow = ['#ff5f8f', '#ff8a3c', '#ffc62e', '#4fd08a', '#2fb5ff', '#7f7bff', '#d06bff'],
        water = ['#2fb0ff', '#c8f4ff', '#ffffff', '#ffd65c'],
        fall = [3.95, 1.5, 2.55],
        over = [1.4, 1.35, 2.7],
        way = track([[0.95, 0, 0, 0], [1.4, 0.9, 0.9, 1.7], [1.9, 2.5, 1.2, 3.5], [2.4, 4.0, 1.15, 4.15], [2.85, 4.9, 1.6, 5.0], [3.3, 4.1, 2.1, 5.9], [3.8, 2.4, 2.1, 5.2], [4.3, ...over], [7.0, over[0], over[1] + 0.1, over[2]], [7.5, 0.9, 1.1, 1.9], [8.1, 0, 0, 0]]),
        [a, b] = [way(4.2), way(4.3)],
        from = Math.atan2(b[0] - a[0], b[2] - a[2]),
        whirl = (s) => mix(from, 2 * tau + kit.front, ease((s - 4.3) / 1.5)),
        middle = [over[0], over[1] + 1.75, over[2] - 0.25],
        n = 15,
        // The fan: one blade for every feather that throws its drops.
        ray = (i) => mix(-0.12, pi + 0.12, i / (n - 1)),
        hue = (i) => rainbow[Math.round((i / (n - 1)) * (rainbow.length - 1))],
        fan = kit.stroke(
          Array.from({ length: n }, (_, i) => {
            const q = ray(i), [c, d] = [-Math.cos(q), Math.sin(q)];
            return { points: curve(16, (f) => { const r = mix(0.9, 3.7, f); return [c * r, d * r, -0.004 * i]; }), width: (f) => 0.03 + 0.37 * f ** 1.2 * Math.sqrt(Math.max(0, 1 - ((f - 0.86) / 0.14) ** 2 * Number(f > 0.86))), colors: ['#ffffff', hue(i), hue(i), '#ffffff'], f: [(i / n) * 0.55, (i / n) * 0.55 + 0.45] };
          }),
          { face: [0, 0, 1], core: 0.15, rim: 0.5, edge: 0.2, taper: 0, tip: 18, shimmer: 0.06, order: 2 },
        ),
        beads = kit.motes(Array.from({ length: n * 5 }, (_, k) => { const i = k % n, j = Math.floor(k / n), q = ray(i), r = 1.9 + 0.5 * j; return [-Math.cos(q) * r, Math.sin(q) * r, 0.1, j === 4 ? '#ffffff' : hue(i)]; }), { heart: [0, 0.6, 0], burst: 1.7, size: 0.34, from: [0, 0, 0] }),
        // Drops that settle on both wings, and more that leap out of the fall.
        dew = parts.wings.map(({ joint, d }, w) => kit.motes(Array.from({ length: 22 }, (_, i) => { const f = (i * 0.618034) % 1; return [0.35 + 1.75 * f, 0.12 + 0.34 * f - (0.75 - 0.2 * f) * ((i * 7) % 22) / 22, 0.24 * d]; }), { parent: joint, colors: water, size: 0.26, seed: w + 2, burst: 1.1, heart: [0.6, 0, 0], from: (_, [x, y, z]) => [x + 0.2, y + 1.5, z] })),
        splash = kit.spray(48, { shape: 'drop', colors: ['#3fbcff', '#d8f8ff', '#ffffff', '#8fdcff'], size: 0.13, spread: [0.3, 0.8, 0.2], dir: [0.1, 1.3, 1.6], scatter: [1.0, 0.7, 0.6], fall: 2.2, rate: 1.1 }),
        curtain = kit.there ? null : kit.stroke([-1, 0, 1].map((i) => ({ points: curve(20, (f) => [fall[0] + 0.24 * i - 0.25 * f, 2.6 * (1 - f ** 1.6) + 0.05, fall[2] + 0.4 * f]), width: 0.17 })), { colors: ['#eafcff', '#5fc8ff', '#c8f2ff'], core: 0.4, edge: 0.6, taper: 0, tip: 1000, shimmer: 0.35 }),
        rain = kit.spray(64, { shape: 'drop', colors: ['#ff8fb0', '#ffc78a', '#ffe27a', '#8fe6b8', '#7fd4ff', '#b8b0ff', '#ffffff'], size: 0.13, spread: [3.2, 1.1, 0.5], dir: [0, -2.6, 0], scatter: [0.3, 0.5, 0.3], fall: 1.6, rate: 0.62, once: true }),
        drops = [[1.3, 2.6], [0.4, 2.0], [2.2, 1.7], [-0.9, 5.0], [0.9, 5.4], [2.0, 2.9]].map(([x, z], i) => ({ x, z, t: 7.55 + 0.13 * i, ring: kit.ring(['#ffffff', rainbow[i], '#ffffff'], { width: 0.1, edge: 0.6 }) })),
        glow = kit.disc(3.4, ['#fffbe0', '#9fe4ff'], { face: [0, 0, 1], core: 0, edge: 1, order: 1 });
      return {
        lead(s) {
          const [x, y, z] = way(s),
            up = s > 1.0 && s < 8.0,
            spin = s > 4.3;
          return { x, y, z, along: up && !spin, ...(spin && { heading: whirl(s) }), fly: up, free: s > 1.1 && s < 5.6, level: 1 - span(s, 3.9, 4.4, 9, 10) };
        },
        act(s) {
          const air = span(s, 1.05, 1.4, 3.9, 4.4),
            [climb, bank] = slant(way, clamp(s, 1.05, 4.2)),
            hold = span(s, 5.5, 5.9, 6.8, 7.2),
            shake = span(s, 8.4, 8.55, 8.95, 9.2);
          return {
            look: 0.55 * span(s, 0.1, 0.4, 0.75, 1.0) + 0.1 * Math.sin(s * 34) * shake,
            nod: -0.18 * span(s, 0.1, 0.4, 0.7, 0.95) + 0.06 * hold + 0.5 * span(s, 9.1, 9.35, 9.5, 9.9),
            tilt: 0.12 * span(s, 0.2, 0.5, 0.7, 1.0) + 0.16 * Math.sin(s * 34 + 1) * shake,
            lean: -0.3 * climb * air + 0.14 * span(s, 9.1, 9.35, 9.5, 9.9),
            roll: 0.55 * bank * air,
            squash: 0.14 * arc(s, 0.65, 1.1) + 0.14 * arc(s, 7.95, 8.35),
            spread: 0.75 * span(s, 4.2, 4.5, 6.9, 7.3) + 0.45 * shake,
            flutter: 0.9 * shake,
            wag: 1.1 * shake + 0.4 * span(s, 9.2, 9.4, 9.6, 9.9),
            shine: span(s, 2.0, 2.7, 6.8, 7.6),
            joy: span(s, 5.75, 5.9, 6.8, 7.0) + span(s, 9.1, 9.25, 9.6, 9.8),
          };
        },
        dress(s, k) {
          // The wing that is nearer to the water reaches out for it.
          const touch = span(s, 1.95, 2.2, 2.55, 2.85);
          for (const { joint, d } of parts.wings) joint.rotation.z += k * (d > 0 ? -0.12 : 0.24) * touch;
          parts.tail.scale.y *= 1 - 0.3 * k * span(s, 4.3, 4.6, 5.5, 6);
        },
        light(s, k) {
          curtain?.set(k * 0.9 * span(s, 0.1, 0.6, 3.2, 4.0));
          splash.mesh.position.set(...fall);
          splash.set(s, k * span(s, 1.85, 2.15, 2.75, 3.2));
          dew.forEach((q, i) => q.set(k * Number(s > 1.95), clamp((s - 2.02 - 0.1 * i) / 0.75, 0, 1), clamp((s - 4.45 - 0.12 * i) / 1.1, 0, 1), 1 + 0.25 * Math.sin(s * 9 + i)));
          const open = step(s, 4.5, 5.75),
            gone = step(s, 6.75, 7.3),
            sway = 1 + 0.03 * Math.sin((s - 5.7) * 4) * open;
          for (const { mesh } of [fan, beads, glow]) {
            mesh.position.set(...middle);
            mesh.scale.setScalar(sway + 0.12 * gone);
          }
          fan.set(k * 0.92 * open * (1 - gone), 0, clamp((s - 4.45) / 1.3, 0, 1));
          beads.set(k * step(s, 4.7, 5.0), clamp((s - 4.6) / 1.1, 0, 1), clamp((s - 6.75) / 1.5, 0, 1));
          glow.set(k * 0.5 * span(s, 5.2, 5.9, 6.6, 7.4));
          rain.mesh.position.set(middle[0], middle[1] + 2.2, middle[2]);
          rain.set(s - 6.85, k * Number(s > 6.85));
          for (const { x, z, t, ring } of drops) { const u = clamp((s - t) / 0.95, 0, 1); ring.set(k * (u > 0 ? (1 - u) ** 0.7 : 0), 0.15 + 0.85 * u ** 0.7, x, 0.16, z); }
          kit.wave(k * 0.9 * span(s, 5.4, 5.9, 6.8, 7.6), { x: middle[0], z: middle[2], r: 0, color: '#d8f4ff', gleam: 0.3, breadth: 4.5, gust: [0, 0] });
        },
        view(s) {
          const fly = span(s, 0.9, 1.9, 3.4, 4.6),
            high = span(s, 4.0, 5.2, 6.9, 8.2);
          return { x: mix(0.9, 2.5, fly) + 0.5 * high, y: mix(1.9, 2.3, fly) + 1.25 * high, z: mix(1.2, 2.6, Math.max(fly, high)), wide: mix(8.6, 9.4, Math.max(fly, high)), high: mix(8.4, 9.6, high), tilt: mix(0.36, 0.3, high) };
        },
      };
    },
  },

  // Feathers of light rise from her train. One after another she lays them down
  // with her beak, turns round in her nest as birds do, and rests in it.
  36: {
    seconds: 11,
    still: 6.9,
    room: 2.4,
    hush: [[8.5, 0.9, 'wind']],
    tune: [[0.5, 12, 0.7, 0.3], [0.68, 14, 0.7, 0.3], [0.86, 16, 0.9, 0.3], [1.95, 0, 1, 0.42], [3.0, 4, 1, 0.42], [4.05, 7, 1, 0.44], [4.7, 9, 0.5, 0.3], [4.95, 7, 0.5, 0.3], [5.2, 4, 0.8, 0.3], [6.1, 12, 1.1, 0.38], [6.6, 11, 0.9, 0.34], [7.0, 7, 1.1, 0.34], [7.5, 4, 0.9, 0.32], [7.9, 7, 1, 0.32], [8.7, 12, 2, 0.5], [8.76, 16, 2, 0.46], [8.82, 19, 2, 0.46], [8.9, 24, 2.2, 0.44], [9.9, 12, 1.4, 0.34]],
    stage(kit) {
      const { parts } = kit,
        laid = [1.95, 3.0, 4.05],
        faces = [-0.85, 0.85, 0],
        up = 8.15,
        burst = 8.65,
        hues = [['#ff8420', '#ffc93f', '#fff2b0'], ['#ff6f4a', '#ffb52e', '#ffe48a'], ['#ffab1f', '#ffe27a', '#ffffff'], ['#ff6a8f', '#ffbe5c', '#fff0b8']],
        // Woven: they lie along the rim, and every other one crosses it.
        weave = (middle, half, n, seed) =>
          Array.from({ length: n }, (_, i) => {
            const a = middle + half * (((i * 0.618034 + seed) % 1) * 2 - 1),
              r = [1.2, 1.42, 1.02][i % 3] + 0.06 * Math.sin(i * 5),
              way = a + pi / 2 + (i % 2 ? 0.34 : -0.3),
              long = [1.7, 1.45, 1.25][i % 3],
              near = Math.abs(a - middle) / half;
            return { points: curve(12, (f) => [Math.sin(a) * r + Math.sin(way) * (f - 0.5) * long, 0.03 + 0.012 * i, Math.cos(a) * r + Math.cos(way) * (f - 0.5) * long]), width: (f) => 0.17 * Math.sin(pi * Math.min(1, 0.08 + 0.92 * f ** 0.8)) ** 0.7, colors: hues[i % 4], f: [near * 0.6, near * 0.6 + 0.4] };
          }).sort((p, q) => p.f[0] - q.f[0]),
        nest = [weave(-1.9, 1.2, 15, 0.1), weave(1.9, 1.2, 15, 0.4), weave(0, 0.95, 13, 0.7)].map((lines, i) => {
          const part = kit.stroke(lines, { face: [0, 1, 0], core: 0.2, rim: 0.45, taper: 0, edge: 0.22, tip: 20, shimmer: 0.05, order: 3 + i });
          part.uniforms.cup.value = [0.85, 0.85, 0.35];
          return part;
        }),
        warm = kit.disc(2.2, ['#fff0a0', '#ff9a2e'], { core: 0.2, order: 1 }),
        feathers = laid.map((t, i) => kit.feather(1.35, 0.27, hues[i], { order: 7 })),
        // Where each of them waits for her.
        waits = [[-1.95, 3.7, 0.7], [1.75, 4.1, 0.9], [0.35, 5.0, 0.6]],
        shed = kit.spray(22, { shape: 'leaf', colors: ['#ffc23a', '#ff8a3c', '#fff0a0'], size: 0.2, spread: [1.1, 0.4, 0.4], dir: [-0.4, 1.5, 0.3], scatter: [0.6, 0.4, 0.4], wobble: 0.2, rate: 0.45, once: true }),
        embers = kit.spray(26, { colors: ['#ffc23a', '#ffffff', '#ff8a4c'], size: 0.2, spread: [1.25, 0.15, 1.1], dir: [0, 1.6, 0], scatter: [0.3, 0.4, 0.3], wobble: 0.12, rate: 0.42 }),
        flying = kit.spray(46, { shape: 'leaf', colors: ['#ffb52e', '#ff7a3c', '#ffe27a', '#ff8fb0'], size: 0.34, spread: [1.6, 0.2, 1.4], dir: [0, 2.9, 0], scatter: [6.2, 0.9, 5.2], fall: 1.9, wobble: 0.3, rate: 0.5, once: true, grow: [1, 0.7] }),
        circle = [0, 1].map((i) => kit.ring([['#ff9a1e', '#ffd84a'], ['#ff7a3c', '#ffc23a']][i], { width: 0.1 - 0.03 * i, core: 0.4, edge: 0.4 })),
        beak = kit.vec(0, 0, 0),
        rests = [kit.vec(-1.2, 0.3, 1.1), kit.vec(1.2, 0.3, 1.1), kit.vec(0, 0.3, 1.5)],
        dip = (s) => laid.reduce((sum, t) => sum + span(s, t - 0.5, t - 0.08, t + 0.12, t + 0.55), 0),
        sit = (s) => span(s, 5.5, 6.05, up, 8.6),
        turned = track([[0.75, kit.front, 0, 0], [1.4, faces[0], 0, 0], [2.3, faces[0], 0, 0], [2.7, faces[1], 0, 0], [3.35, faces[1], 0, 0], [3.7, faces[2], 0, 0], [4.45, faces[2], 0, 0], [5.45, kit.front - tau, 0, 0]]);
      return {
        lead: (s) => ({ x: 0, y: 0.75 * arc(s, up + 0.12, 9.3), z: 0, air: arc(s, up + 0.12, 9.3), heading: turned(s)[0], walk: 0.5 * span(s, 4.45, 4.6, 5.25, 5.45) + 0.3 * (arc(s, 2.25, 2.75) + arc(s, 3.3, 3.75)), free: s > 1 && s < 5.5, level: 0 }),
        act(s) {
          const asleep = span(s, 6.1, 6.6, 7.6, 8.0),
            up2 = span(s, up, up + 0.35, 9.2, 9.7),
            bows = span(s, 9.7, 10.05, 10.3, 10.75);
          return {
            look: -0.5 * arc(s, 0.95, 1.5) + 0.4 * arc(s, 2.25, 2.7) + 0.8 * span(s, 0.1, 0.3, 0.6, 0.9),
            nod: -0.25 * (arc(s, 1.0, 1.5) + arc(s, 2.2, 2.6) + arc(s, 3.2, 3.6)) + 0.85 * asleep + 0.55 * bows,
            tilt: 0.16 * span(s, 4.25, 4.4, 4.5, 4.7) + 0.12 * asleep,
            spread: 0.22 * asleep + 0.9 * up2 + 0.3 * bows,
            flutter: 0.45 * arc(s, 5.35, 6.05),
            squash: 0.1 * arc(s, up - 0.15, up + 0.2) + 0.12 * arc(s, 9.15, 9.55) + 0.035 * Math.sin((s - 6) * 3) * asleep,
            wag: 0.9 * span(s, 0.25, 0.4, 0.8, 1.0) + 0.4 * arc(s, 5.4, 6.1),
            shine: span(s, 5.8, 6.4, 9.3, 10),
            joy: span(s, 6.2, 6.4, 7.75, 7.95) + span(s, 8.8, 8.95, 9.7, 9.9),
          };
        },
        dress(s, k) {
          bow(kit, k * 1.02 * dip(s), 0.3 * k * dip(s) + 0.62 * k * sit(s));
        },
        light(s, k) {
          kit.mouth(beak);
          const lying = dip(s) > 0.85 ? laid.findIndex((t) => Math.abs(s - t) < 0.14) : -1;
          if (lying >= 0) rests[lying].set(beak.x, Math.max(0.12, beak.y - 0.1), beak.z);
          feathers.forEach((f, i) => {
            const t = laid[i],
              born = 0.35 + 0.22 * i,
              rise = ease((s - born) / 0.9),
              come = ease((s - t + 0.95) / 0.42),
              [x, y, z] = waits[i],
              bob = 0.14 * Math.sin(s * 2.6 + i * 2);
            f.mesh.position.set(mix(2.4, x, rise), mix(1.1, y + bob, rise) + 0.6 * Math.sin(rise * pi), mix(-0.2, z, rise)).lerp(s < t ? beak : rests[i], come);
            f.mesh.rotation.set(0.4 * Math.sin(s * 2 + i), (1 - come) * 0.7 * Math.sin(s * 1.7 + i * 2), mix(0.5 + 0.6 * Math.sin(s * 1.9 + i), -0.2, come));
            f.set(k * step(s, born, born + 0.2) * (1 - step(s, t + 0.05, t + 0.5)));
          });
          shed.mesh.position.set(2.3, 1.3, 0);
          shed.set(s - 0.3, k * Number(s > 0.3));
          const gone = step(s, burst, burst + 1.3),
            wide = 1 + 1.9 * ease((s - burst) / 1.2) + 0.02 * Math.sin(s * 3),
            glow = span(s, 5.8, 6.4, 8.4, 9.2);
          nest.forEach((part, i) => {
            part.mesh.position.y = 0.03 * i;
            part.mesh.scale.set(wide, 1, wide);
            part.mesh.rotation.y = 0.5 * gone;
            part.uniforms.cup.value = [0.85, 0.85 * (1 - gone), 0.35];
            part.set(k * (1 - gone ** 2.4), 0, clamp((s - laid[i]) / 0.85, 0, 1));
          });
          warm.set(k * (0.25 * step(s, 2, 4) * (1 - gone) + 0.6 * glow * (0.85 + 0.15 * Math.sin(s * 3))));
          embers.mesh.position.set(0, 0.35, 0);
          embers.set(s, k * glow * (1 - gone));
          flying.mesh.position.set(0, 0.5, 0.1);
          flying.set(s - burst, k * Number(s > burst));
          circle.forEach((ring, i) => { const u = clamp((s - burst - 0.16 * i) / 1.3, 0, 1); ring.set(k * (u > 0 ? (1 - u) ** 0.8 : 0), 1 + 3.4 * u ** 0.7, 0, 0.1); });
          kit.wave(k * span(s, burst, burst + 0.2, 9.6, 10.6), { x: 0, z: 0, r: 0.8 + 5.4 * step(s, burst, 10.2), color: '#ffd968', gleam: 0.7, push: 5, breadth: 1.5 });
        },
        view(s) {
          const near = span(s, 0.6, 1.8, 8.0, 8.8);
          return { x: 0.35, y: mix(2.3, 1.95, near), z: 0.2, wide: mix(8.6, 7.8, near), high: mix(8.6, 7.8, near), tilt: mix(0.42, 0.52, near) };
        },
      };
    },
  },

  // From the grass into the sky and down again: her tail paints a rainbow, gold
  // follows her over the whole world, and home she flies through her own light.
  38: {
    seconds: 13,
    still: 4.35,
    room: 4,
    hush: [[1.3, 1.4, 'wind'], [5.9, 1.4, 'wind']],
    tune: [
      [0.4, 0, 0.8, 0.34], [0.8, 7, 0.9, 0.34], [1.5, 12, 1, 0.4], [2.5, 0, 0.8, 0.4], [2.85, 2, 0.8, 0.4], [3.2, 4, 0.8, 0.4], [3.55, 7, 0.8, 0.42], [3.9, 9, 0.8, 0.42], [4.3, 12, 1.4, 0.5], [4.36, 16, 1.4, 0.4], [4.8, 14, 0.8, 0.42], [5.15, 16, 0.8, 0.42], [5.5, 19, 0.8, 0.42], [5.85, 21, 1.1, 0.44],
      [7.3, 24, 0.7, 0.38], [7.55, 21, 0.7, 0.38], [7.8, 19, 0.7, 0.38], [8.05, 16, 0.7, 0.38], [8.3, 14, 0.7, 0.38], [8.55, 12, 0.7, 0.38], [8.8, 9, 0.7, 0.38], [9.05, 7, 0.8, 0.38], [10.35, 0, 2.2, 0.46], [10.4, 7, 2.2, 0.44], [10.45, 12, 2.2, 0.46], [10.5, 16, 2.4, 0.44], [11.6, 24, 1.6, 0.34],
    ],
    stage(kit) {
      const { parts } = kit,
        bands = ['#ff4f86', '#ff8a3c', '#ffc62e', '#4fd08a', '#2fb5ff', '#6f7bff', '#c06bff'],
        // The bow stands on the grass; she flies along the middle of it.
        [rx, ry] = [3.75, 7.3],
        low = 0.1,
        bow = (a, more = 0) => [-Math.cos(a) * (rx + more), low + Math.sin(a) * (ry + more), -0.9],
        lifted = 1.75,
        on = (t, a) => { const [x, y] = bow(a); return [t, x, Math.max(0.35, y - lifted), -0.45]; },
        way = track([
          [1.3, 0, 0, 0], [1.75, -1.5, 0.6, 0.9], [2.15, -3.2, 0.5, 0.6], on(2.55, 0.32), on(2.95, 0.62), on(3.4, 0.95), on(3.85, 1.26), on(4.35, pi / 2), on(4.85, 1.88), on(5.3, 2.19), on(5.7, 2.5), on(6.05, 2.8),
          // Round, and back the way that she came.
          [6.4, 4.3, 0.55, 0.45], [6.8, 4.75, 1.1, 1.1], [7.15, 4.25, 2.35, 0.9], on(7.55, 2.42), on(7.95, 2.05), on(8.35, 1.62), on(8.75, 1.15), on(9.1, 0.8), on(9.45, 0.46), [9.8, -2.7, 0.9, 0.5], [10.3, 0, 0, 0],
        ]),
        landed = 10.3,
        // How much of the bow her tail has painted, and has gone through again.
        painted = (s) => ease(clamp((s - 2.75) / 3.6, 0, 1)) * 0.3 + 0.7 * clamp((s - 2.75) / 3.6, 0, 1),
        passed = (s) => clamp((s - 7.2) / 2.3, 0, 1),
        rainbow = kit.stroke(bands.map((c, j) => ({ points: curve(64, (f) => bow(f * pi, (3 - j) * 0.2)), width: 0.115, colors: c })), { core: 0.12, edge: 0.4, taper: 0, soft: 0.07, fade: 1, tip: 22, shimmer: 0.08, order: 2 }),
        sheen = kit.stroke([{ points: curve(64, (f) => bow(f * pi)) }], { width: 1.15, colors: ['#ffd76a', '#fff0b0', '#ffd76a'], core: 0, edge: 1, taper: 0, soft: 0, tip: 1000, order: 1 }),
        spills = Array.from({ length: 8 }, (_, i) => {
          const a = pi * (1 - (i + 0.5) / 8);
          return { t: 7.2 + 2.3 * ((i + 0.5) / 8), dust: kit.motes(Array.from({ length: 21 }, (_, j) => { const [x, y, z] = bow(a + (pi / 8) * (((j * 0.618) % 1) - 0.5), ((j % 7) - 3) * -0.2); return [x, y, z, j % 4 ? bands[j % 7] : '#ffffff']; }), { heart: bow(a), burst: 1.7, size: 0.34, seed: i + 1, from: (f, p) => p.slice(0, 3) }) };
        }),
        sun = kit.disc(2.7, ['#fff6c0', '#ffb52e'], { face: [0, 0, 1], core: 0.3, edge: 1, order: 1 }),
        rays = kit.stroke(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * tau, r = i % 2 ? 3.1 : 3.9; return { points: curve(8, (f) => [Math.cos(a) * mix(1.5, r, f), Math.sin(a) * mix(1.5, r, f), 0]), width: (f) => 0.2 * (1 - f), colors: ['#fff0a0', '#ffc23a'] }; }), { face: [0, 0, 1], core: 0.2, edge: 0.6, taper: 0, soft: 0, tip: 1000, order: 1 }),
        streak = [-1, 0, 1].map((d) => kit.trail((u) => { const [x, y, z] = way(u + 1.4); return [x + 0.25 * d * Math.sin(u * 3), y + lifted - 0.3 + 0.3 * d * Math.cos(u * 3), z - 0.15]; }, 8.9, { width: d ? 0.05 : 0.09, colors: ['#ffd23f', '#ff8a5c', '#fff0a0', '#ffb52e'], core: 0.5, edge: 0.6, soft: 0.3 })),
        circle = kit.ring(['#ffb52e', '#fff0a0', '#ff8fa8'], { width: 0.12 }),
        glitter = kit.spray(40, { colors: ['#ffd65c', '#ffffff', '#ff9ac0', '#9fdcff'], size: 0.22, spread: [3.6, 1.0, 0.6], dir: [0, -2.4, 0], scatter: [0.4, 0.5, 0.3], wobble: 0.14, rate: 0.36, once: true }),
        flying = (s) => span(s, 1.35, 1.7, 9.95, 10.3);
      return {
        lead(s) {
          const [x, y, z] = way(s),
            up = s > 1.3 && s < landed;
          return { x, y, z, along: s > 1.35 && s < landed - 0.35, fly: up, free: s > 1.35 && s < landed - 0.3, level: span(s, 1.7, 2.3, 9.5, 10.1), walk: 0 };
        },
        act(s) {
          const up = flying(s),
            [climb, bank] = slant(way, clamp(s, 1.45, landed - 0.15)),
            proud = span(s, 10.55, 10.95, 11.5, 11.9),
            bows = span(s, 11.7, 12.05, 12.3, 12.8);
          return {
            nod: -0.4 * span(s, 0.15, 0.55, 1.0, 1.35) + 0.12 * up - 0.1 * proud + 0.55 * bows,
            look: 0.35 * span(s, 0.15, 0.5, 0.9, 1.2),
            lean: -0.82 * climb * up,
            roll: 0.4 * bank * up,
            squash: 0.15 * arc(s, 0.85, 1.35) + 0.13 * arc(s, landed - 0.05, landed + 0.35),
            spread: 0.6 * span(s, 0.4, 0.8, 1.0, 1.3) + 0.95 * proud + 0.3 * bows,
            wag: 0.7 * span(s, 0.3, 0.5, 1.0, 1.2) + 0.5 * proud,
            shine: span(s, 1.4, 2.4, 11.6, 12.7),
            joy: span(s, 4.05, 4.2, 5.0, 5.2) + span(s, 10.5, 10.65, 11.7, 11.9),
          };
        },
        light(s, k) {
          const [x, y, z] = way(clamp(s, 1.3, landed)),
            all = span(s, 2.5, 4.4, 9.6, 12.2),
            top = arc(s, 3.5, 5.3);
          rainbow.set(k * step(s, 2.7, 3.1), 0, s < 7.2 ? painted(s) : 1 - passed(s));
          sheen.set(k * 0.42 * span(s, 3.0, 4.4, 7.2, 9.2), 0, s < 7.2 ? painted(s) : 1 - passed(s));
          for (const { t, dust } of spills) dust.set(k * Number(s > t - 0.05), 1, clamp((s - t) / 1.5, 0, 1));
          for (const { mesh } of [sun, rays]) {
            mesh.position.set(x, y + lifted, z - 1.3);
            mesh.scale.setScalar(0.75 + 0.45 * top);
          }
          rays.mesh.rotation.z = 0.3 * s;
          sun.set(k * flying(s) * (0.45 + 0.4 * top));
          rays.set(k * 0.7 * top);
          streak.forEach((q) => q.set(k * 0.9 * span(s, 1.5, 1.9, 9.6, 10.6), s - 1.4, 0.85));
          // Gold goes with her from the west to the east.
          const front = s < 6.4 ? x : 4.6;
          kit.wave(k * 0.95 * all, { x: -30, z: 0, r: 30 + mix(front, 30, step(s, 5.9, 8.2)), full: true, breadth: 3.2, color: '#ffd24a', gleam: 0.5, push: 0, lift: 4 });
          kit.sky(k * all, { light: [1.12, 0.98, 0.74], shade: [1.14, 0.88, 0.74], rim: [1.3, 1.0, 0.65], fill: [1.5, 1.0, 0.6], dusk: [1.12, 0.92, 0.72] });
          const u = clamp((s - landed) / 1.2, 0, 1);
          circle.set(k * (u > 0 ? (1 - u) ** 0.8 : 0), 0.5 + 3 * u ** 0.6);
          glitter.mesh.position.set(0, 4.6, 0);
          glitter.set(s - 9.4, k * Number(s > 9.4));
        },
        view(s) {
          const far = span(s, 1.1, 2.7, 9.3, 10.9),
            [x, y] = way(clamp(s, 1.3, landed));
          return { x: mix(0.3, 0.18 * x, far), y: mix(2.2, 3.4 + 0.22 * y, far), wide: mix(8.6, 11.6, far), high: mix(8.6, 11.4, far), tilt: mix(0.36, 0.2, far) };
        },
      };
    },
  },

  // The birth of the dawn. All light of the world gathers in her, and she folds
  // herself into a bud. It opens, and she rises on slow wings before the
  // mountains as the sun does, in a wreath of golden feathers. Her train leaves
  // ribbons of light above the peaks, the sky turns to rose and gold, and a
  // flower of light opens for her to land in.
  40: {
    seconds: 20.4,
    still: 17.3,
    room: 4.4,
    seat: [5.6, 1.4],
    friend: -1,
    site: () => ({ x: 1.2, z: 2.2 }),
    hush: [[1.2, 1.6, 'whirl'], [4.8, 1.6, 'wind'], [9.4, 2.2, 'wind'], [13.4, 2.4, 'wind']],
    tune: [
      // The world goes to sleep, and a heart beats in the bud.
      [0.4, 7, 1.4, 0.32], [0.95, 4, 1.4, 0.32], [1.5, 0, 1.6, 0.34], [2.1, -3, 1.8, 0.36], [2.7, -8, 1.8, 0.4],
      ...[3.3, 3.95, 4.5].flatMap((t) => [[t, -12, 0.7, 0.44], [t + 0.14, -5, 0.6, 0.36]]),
      ...bars(4.72, 0.085, 0.4, [[0, 0, 12], [1, 4, 11], [2, 7, 10], [3, 12, 9], [4, 16, 8], [5, 19, 7], [6, 24, 9]]),
      // The sun rises, and she flies along the mountains.
      ...bars(5.42, 0.42, 0.42, [
        [0, 0, 3], [3, -7, 3], [6, -5, 3], [9, -12, 3], [9, 0, 3], [12, -3, 3], [15, -7, 3], [18, 0, 3], [21, -10, 3], [24, -7, 3], [27, -5, 3],
        [1, 7, 1, 0.5], [4, 5, 1, 0.5], [7, 6, 1, 0.5], [10, 7, 1, 0.6], [11, 12, 1, 0.6], [13, 7, 1, 0.5], [16, 5, 1, 0.5], [19, 7, 1, 0.5], [22, 5, 1, 0.5], [25, 5, 1, 0.5],
        [0, 7, 2], [2, 9], [3, 12, 2], [5, 14], [6, 16, 2], [8, 19], [9, 24, 3.4, 1.15], [9, 16, 3, 0.8], [12, 23], [13, 21], [14, 19], [15, 21, 2], [17, 16], [18, 19, 3], [21, 17], [22, 16], [23, 14], [24, 16, 2], [26, 12], [27, 14, 1], [28, 18, 1],
      ]),
      [16.9, -12, 2.6, 0.5], [16.9, 0, 2.6, 0.46], [16.93, 7, 2.6, 0.42], [16.96, 12, 2.6, 0.44], [16.99, 16, 2.6, 0.42], [17.02, 19, 2.6, 0.42], [17.05, 24, 2.8, 0.46], [17.6, 28, 0.9, 0.3], [17.9, 31, 0.9, 0.3], [18.2, 28, 0.9, 0.28], [18.9, 24, 1, 0.28], [19.25, 19, 1, 0.28], [19.6, 12, 1.8, 0.3], [19.6, 0, 1.8, 0.3],
    ],
    stage(kit) {
      const { parts, vec } = kit,
        [opens, crowned, landed] = [4.7, 9.2, 16.9],
        way = track([
          // Below 0.4 she still keeps her wings folded.
          [3.1, 0, 0, 0], [4.95, 0, 0.37, 0], [5.7, 0, 1.5, 0], [6.9, 0, 4.0, -0.6], [crowned, 0, 7.4, -1.6],
          [10.2, -2.9, 8.5, -3.6], [11.15, -5.0, 9.6, -6.0], [12.1, -2.2, 10.5, -7.6], [13.1, 2.9, 10.2, -7.0], [14.1, 5.0, 8.3, -4.4], [15.05, 3.1, 5.8, -1.7], [16.0, 0.8, 2.5, -0.3], [landed, 0, 0, 0],
        ]),
        // Light, night and dawn over everything.
        night = { light: [0.34, 0.35, 0.62], shade: [0.34, 0.33, 0.6], rim: [0.55, 0.6, 1.0], fill: [0.6, 0.62, 1.05], dusk: [0.24, 0.26, 0.5] },
        morning = { light: [1.12, 0.93, 0.9], shade: [1.08, 0.82, 0.92], rim: [1.4, 1.02, 0.88], fill: [1.25, 0.9, 0.95], dusk: [1.36, 0.86, 0.94] },
        between = (u) => Object.fromEntries(Object.keys(night).map((name) => [name, night[name].map((v, i) => mix(v, morning[name][i], u))])),
        // The light of the whole world on its way into her.
        gather = kit.motes(Array.from({ length: 150 }, (_, i) => { const a = i * 2.399963, y = ((i * 37) % 150) / 150, r = 0.9 * Math.sin(pi * (0.12 + 0.8 * y)); return [Math.cos(a) * r, 0.2 + 2.7 * y, Math.sin(a) * r, ['#ffd45c', '#ffffff', '#ff9ac4', '#ffb35c'][i % 4]]; }), { size: 0.3, burst: 2.2, heart: [0, 1.5, 0], seed: 4, order: 6, from: (f) => { const a = f * 91, r = 5 + 5 * ((f * 7.7) % 1); return [Math.cos(a) * r, 0.3 + 5.5 * ((f * 13.3) % 1), Math.sin(a) * r * 0.7]; } }),
        // The bud: petals that rise and close above her.
        bud = [[9, 0.42, 4.1, 1.2, ['#ff4f86', '#ff8a5c', '#ffd66b'], 0], [7, 0.3, 3.6, 1.15, ['#ff7a4a', '#ffc04a', '#fff0b0'], 0.3]].map(([n, r0, long, wide, colors, turn]) => ({ r0, long, ...kit.flower(n, { r0, long, wide, colors, turn, rim: 0.55, edge: 0.3, tip: 1000, order: 5 }) })),
        cup = ({ uniforms, r0, long }, u, tight = 1) => {
          // u = 0: closed above her, 1: open and hanging down.
          const rise = mix(0.4, 0.05, u),
            top = Math.acos(clamp((-r0 * tight) / long, -1, 1));
          uniforms.cup.value = [r0, rise, mix((top - 0.4) / long, -0.06, u)];
        },
        ember = kit.disc(2.6, ['#fff6c8', '#ff8f3c'], { face: [0, 0.2, 1], core: 0.45, edge: 1, order: 2 }),
        // The sun behind her: a disc, and a wreath of long feathers.
        sun = kit.disc(2.7, ['#fffbe0', '#ffb63c'], { face: [0, 0, 1], core: 0.5, edge: 0.3, order: 1 }),
        corona = kit.disc(6.6, ['#ffd88a', '#ff7fa8'], { face: [0, 0, 1], core: 0, edge: 1, order: 0 }),
        wreath = kit.stroke(
          Array.from({ length: 23 }, (_, i) => {
            const d = i - 11,
              a = pi / 2 + (d / 11) * 2.35,
              [from, to] = [2.3, (d % 2 ? 4.5 : 5.5) * (1 - 0.18 * Math.abs(d / 11))],
              [c, q] = [Math.cos(a), Math.sin(a)];
            return { points: curve(12, (f) => { const r = mix(from, to, f), bend = 0.22 * Math.sign(d) * f * f; return [c * r + q * bend, q * r - c * bend, d % 2 ? -0.02 : 0]; }), width: (f) => (d % 2 ? 0.3 : 0.36) * Math.sin(pi * Math.min(1, 0.05 + 0.95 * f ** 0.75)) ** 0.7, colors: d % 2 ? ['#ff5f7f', '#ff9a4c', '#ffd66b'] : ['#ff9a2e', '#ffcb4a', '#fff3b0'] };
          }),
          { face: [0, 0, 1], core: 0.15, rim: 0.4, edge: 0.25, taper: 0, soft: 0, tip: 20, shimmer: 0.05, order: 2 },
        ),
        // Silk of light that her train draws above the mountains.
        since = crowned + 0.25,
        hues = [['#ff3f7f', '#ff7fb0'], ['#ff6a4c', '#ffa07a'], ['#ff9a2e', '#ffc86b'], ['#ffc93a', '#ffe9a0'], ['#ff8fc4', '#ffc4e0'], ['#c97bff', '#e4b8ff'], ['#8f7bff', '#bfb4ff']],
        silk = hues.map((colors, i) => kit.trail((u) => {
          const [x, y, z] = way(u + since),
            f = u / (landed - since),
            wide = Math.sin(pi * clamp(f * 1.04, 0, 1)) ** 0.7;
          return [x, y + 1.1 + (i - 3) * (0.1 + 0.36 * wide) + 0.34 * wide * Math.sin(u * 1.5 + i * 0.45), z - 0.5 - 0.06 * i];
        }, landed - since, { width: 0.33, colors, core: 0.22, edge: 0.85, soft: 0.25, shimmer: 0.1, tip: 30, order: 1 + (i % 2) })),
        dust = kit.spray(54, { colors: ['#ffd45c', '#ffffff', '#ff9ac8'], size: 0.26, spread: [0.5, 0.5, 0.5], dir: [0, -0.8, 0], scatter: [0.9, 0.7, 0.9], rate: 0.7, grow: [1.1, 0.3] }),
        // The flower that waits for her.
        lotus = [[11, 0.8, 4.0, 1.2, ['#ff2f86', '#ff5f96', '#ffa9c9'], 0, 0.1, 0.03], [9, 0.55, 3.1, 1.04, ['#ff4f7f', '#ff8a7a', '#ffd0b0'], 0.35, 0.36, 0.05], [7, 0.35, 2.1, 0.8, ['#ff9a3c', '#ffc45c', '#fff3c0'], 0, 0.72, 0.06]].map(([n, r0, long, wide, colors, turn, rise, curl], i) => ({ r0, long, rise, curl, ...kit.flower(n, { r0, long, wide, colors, turn, rim: 0.85, edge: 0.2, tip: 1000, shimmer: 0.02, order: 2 + i }) })),
        glowing = kit.disc(2.2, ['#fff6c0', '#ffb02e'], { core: 0.4, edge: 1, order: 1 }),
        pollen = kit.spray(46, { colors: ['#ffd45c', '#ffffff', '#ffb0d0'], size: 0.24, spread: [1.6, 0.1, 1.6], dir: [0, 3.4, 0], scatter: [1.2, 0.8, 1.2], wobble: 0.14, rate: 0.42, grow: [1, 0.5] }),
        petals = kit.spray(44, { shape: 'leaf', colors: ['#ff6f9f', '#ffb35c', '#ff9ac4', '#ffe08a'], size: 0.36, spread: [3.0, 0.3, 2.6], dir: [0.8, 3.6, 0], scatter: [1.6, 0.9, 0.8], wobble: 0.34, rate: 0.4, once: true, grow: [0.8, 1.1] }),
        rings = [0, 1, 2].map((i) => kit.ring([['#ffb52e', '#fff0a0', '#ff8fa8'], ['#ffd45c', '#ffffff'], ['#ff7fa8', '#ffe08a']][i], { width: 0.16 })),
        heart = vec(0, 0, 0),
        beats = [3.3, 3.95, 4.5],
        hidden = (s) => span(s, 1.3, 2.4, opens + 0.1, opens + 1.0),
        // First the petals make room, then her wings open.
        regal = (s) => span(s, opens + 0.3, opens + 1.3, 9.6, 10.1),
        proud = (s) => span(s, landed + 0.05, landed + 0.5, 17.9, 18.3);
      return {
        lead(s) {
          const [x, y, z] = way(s),
            away = s > 9.5 && s < landed - 0.35;
          return { x, y, z, along: away, fly: s > opens + 0.3 && s < landed, air: s > opens + 0.3 && s < landed, free: s > 9.3 && s < landed - 0.3, level: span(s, 9.5, 10.3, 15.4, 16.4), walk: 0 };
        },
        act(s) {
          const up = span(s, 9.5, 10.0, landed - 0.6, landed),
            [climb, bank] = slant(way, clamp(s, 9.6, landed - 0.15)),
            asleep = hidden(s),
            bows = span(s, 18.0, 18.45, 18.9, 19.5);
          return {
            // The viewer is as high as she is. So she looks down on her world, first
            // to one side and then to the other.
            nod: -0.3 * span(s, 0.15, 0.5, 0.9, 1.3) + 0.85 * asleep + 0.1 * regal(s) + 0.1 * up - 0.16 * proud(s) + 0.5 * bows,
            look: 0.3 * Math.sin((s - 0.2) * 3.2) * span(s, 0.15, 0.4, 0.9, 1.2) + 0.62 * (span(s, 5.6, 6.7, 7.7, 9.0) - span(s, 7.7, 9.0, 9.5, 10.1)),
            tilt: 0.07 * Math.sin((s - 5) * 1.6) * regal(s),
            lean: -0.7 * climb * up - 0.08 * regal(s),
            roll: 0.4 * bank * up,
            squash: 0.12 * asleep + 0.12 * arc(s, landed - 0.05, landed + 0.4),
            spread: 0.7 * span(s, 0.3, 0.7, 1.0, 1.5) + regal(s) + proud(s) + 0.35 * bows,
            wag: 0.5 * span(s, 0.3, 0.5, 0.9, 1.1) + 0.4 * proud(s),
            shine: span(s, 1.2, 2.2, 18.6, 19.8),
            joy: asleep * Number(s < opens) + span(s, 7.6, 7.8, 9.0, 9.2) + span(s, landed + 0.4, landed + 0.55, 18.9, 19.1),
          };
        },
        dress(s, k) {
          const asleep = k * hidden(s),
            bows = k * span(s, 18.0, 18.45, 18.9, 19.5);
          bow(kit, 0.26 * asleep + 0.42 * bows, 0.12 * asleep + 0.1 * bows);
          // She makes herself small, and her train goes into the bud with her.
          parts.body.scale.multiplyScalar(1 - 0.38 * asleep);
          parts.body.position.x += 0.35 * asleep;
          parts.tail.scale.multiplyScalar(1 - 0.78 * asleep);
          parts.crest.scale.multiplyScalar(1 + 0.2 * k * regal(s));
          parts.crest.rotation.x -= 0.2 * k * regal(s);
          return 0;
        },
        light(s, k) {
          const [x, y, z] = way(s),
            pulse = struck(beats, s, 4);
          gather.set(k * span(s, 0.7, 1.1, 3.0, 3.6), ease(clamp((s - 0.9) / 1.7, 0, 1)), 0, 1 - 0.4 * step(s, 2.6, 3.4));
          bud.forEach((q, i) => {
            const shut = step(s, 1.5 + 0.2 * i, 2.9 + 0.1 * i),
              open = step(s, opens - 0.15 + 0.1 * i, opens + 0.75 + 0.15 * i);
            q.set(k * 0.86 * step(s, 1.3, 1.9) * (1 - step(s, opens + 0.6, opens + 1.25)), 1, step(s, 1.3 + 0.1 * i, 2.5 + 0.1 * i));
            cup(q, s < opens - 0.1 ? 1 - shut : open, 1);
            q.mesh.position.set(x, y + 0.03 - 0.9 * step(s, opens + 0.3, opens + 1.7), z);
            q.mesh.rotation.y = (i ? -0.3 : 0.3) * (s - 1.3);
            q.mesh.scale.setScalar((1 + 0.06 * pulse) * (1 + 0.3 * step(s, opens, opens + 1.4)));
          });
          ember.mesh.position.set(x, y + 1.6, z - 0.2);
          ember.mesh.scale.setScalar(0.7 + 0.25 * pulse + 0.7 * arc(s, opens - 0.1, opens + 1.1));
          ember.set(k * span(s, 2.2, 3.1, opens + 0.3, opens + 1.4) * (0.35 + 0.5 * pulse));
          // Up it comes behind her, and there it stays while she flies.
          const lit = span(s, opens + 0.1, opens + 1.3, 14.6, 17.0),
            [a, b, c] = way(Math.min(s, crowned));
          sun.mesh.position.set(a, b + 1.9, c - 1.6);
          sun.mesh.scale.setScalar(0.55 + 0.45 * step(s, opens, 8.6));
          sun.set(k * lit * 0.9);
          corona.mesh.position.set(a, b + 1.9, c - 1.8);
          corona.mesh.scale.setScalar(0.7 + 0.5 * step(s, 5, 9.4) + 0.03 * Math.sin(s * 2));
          corona.set(k * lit * 0.6);
          wreath.mesh.position.set(a, b + 1.9, c - 1.5);
          wreath.mesh.rotation.z = 0.05 * Math.sin(s * 0.9);
          // Its feathers come out from behind her on all sides.
          wreath.mesh.scale.setScalar(0.34 + 0.66 * step(s, 5.6, 8.6) + 0.02 * Math.sin(s * 2.4));
          wreath.set(k * 0.92 * span(s, 5.6, 6.8, 9.8, 11.4));
          silk.forEach((q) => q.set(k * 0.9 * span(s, since, since + 0.5, 16.8, 18.3), Math.min(s, landed) - since - 0.3, 20));
          dust.mesh.position.set(x, y + 1.3, z);
          dust.set(s, k * span(s, opens, opens + 0.4, landed - 0.6, landed));
          // The morning comes over the mountains and wakes the land.
          const day = step(s, opens + 0.1, 9.0);
          kit.sky(k * span(s, 0.4, 2.4, 17.6, 20.1), between(day), mix(0.3, 0.92, step(s, opens - 0.3, opens + 0.5)) * (1 - 0.6 * day));
          kit.wave(k * span(s, 5.0, 6.4, 14.0, 17.0), { x: 0, z: -34, r: 14 + 46 * step(s, 5.0, 10.4), breadth: 5, color: '#ffc27a', gleam: 0.6, push: 1.2, lift: 5 });
          lotus.forEach((q, i) => {
            const open = step(s, 14.2 + 0.45 * i, 16.1 + 0.4 * i),
              gone = step(s, 18.7, 20.0),
              breath = 0.02 * Math.sin(s * 2.2 + i) + 0.12 * arc(s, landed - 0.05, landed + 0.7);
            q.set(k * step(s, 14.0 + 0.3 * i, 14.8 + 0.3 * i) * (1 - gone), 1, 1);
            q.uniforms.cup.value = [q.r0, mix(1.35, q.rise + breath, open), mix(0.1, q.curl, open)];
            q.mesh.scale.setScalar(mix(0.25, 1, open) * (1 + 0.25 * gone));
            q.mesh.position.y = 0.05 + 0.02 * i + 0.5 * gone;
            q.mesh.rotation.y = 0.12 * (i % 2 ? -1 : 1) * (s - landed);
          });
          glowing.mesh.position.y = 0.06;
          glowing.set(k * 0.85 * span(s, 14.6, 16.4, 18.4, 19.8));
          pollen.mesh.position.set(0, 0.4, 0);
          pollen.set(s, k * span(s, 15.8, 16.8, 18.0, 19.0));
          petals.mesh.position.set(0, 0.5, 0);
          petals.set(s - 18.5, k * Number(s > 18.5));
          rings.forEach((ring, i) => { const t = [opens, crowned, landed][i], u = clamp((s - t) / 1.4, 0, 1), [p, q, r] = i < 2 ? way(t) : [0, 0.1, 0]; ring.set(k * (u > 0 ? (1 - u) ** 0.8 : 0), 0.5 + [4.2, 6, 5][i] * u ** 0.6, p, q + (i === 1 ? 1.6 : 0.1), r); });
        },
        view(s) {
          const [x, y] = way(clamp(s, 3.1, landed)),
            far = span(s, 4.4, 8.4, 14.4, 17.0),
            low = span(s, 1.0, 3.0, 13.4, 16.2);
          return { x: mix(0.2, 0.2 * x, far), y: mix(2.4, 3.1 + 0.52 * y, far) + 0.5 * span(s, 14.6, 16.6, 18.6, 20.2), wide: mix(8.8, 13.2, far) + 1.0 * span(s, 14.6, 16.4, 18.4, 20), high: mix(8.6, 12.2, far), tilt: mix(0.36, 0.16, low) + 0.16 * span(s, 14.2, 16.6, 18.4, 20) };
        },
      };
    },
  },
};
