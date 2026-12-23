import { arc, curve, ease, mix, slant, span, step, struck, track } from './lightwork.js';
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
            look: 0.2 * Math.sin(s * 1.7) * ready * (1 - full) + 0.35 * full * Math.sin((s - 5.8) * 1.6),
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
          if (full > 0) kit.wave(k * 0.9 * full, { x: 1.6, z: 0, r: 8 * ((s - 5.85) / 2.6), push: 0.35, color: '#ffc46b', gleam: 0.5, breadth: 1.8 });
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
            nod: -0.3 * span(s, 0.2, 0.7, 1.1, 1.5) - 0.24 * robe + 0.4 * arc(s, 8.5, 9.6),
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
          kit.wave(k * span(s, 7.55, 7.8, 8.8, 9.6), { r: 9 * clamp((s - 7.55) / 2, 0, 1), push: 0.25, color: '#ffd45a', gleam: 0.35, breadth: 2.6 });
        },
        view: (s) => ({ x: mix(0.3, 0, step(s, 5, 7)), y: mix(2.3, 4.0, span(s, 0.7, 1.9, 8.2, 9.6)) - 0.15 * step(s, 8.2, 9.6), wide: mix(8.6, 10.6, span(s, 0.7, 1.7, 9.9, 11)), high: mix(8, 11, span(s, 0.7, 1.7, 9.9, 11)), tilt: 0.24 }),
      };
    },
  },
};
