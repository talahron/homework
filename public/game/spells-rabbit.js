import { arc, curve, ease, line, mix, span, step } from './lightwork.js';
import { clamp, pi, tau } from './shape.js';

// The ten abilities of the moon rabbit (see spells.js for what a row means).
// She is light and curious, and she does everything with her ears.

// Both ears by hand. `shape(d)` answers for the left (-1) and the right (1) one:
// how far it opens into a sail, how it droops and folds, and where it turns.
function ears({ parts }, k, shape) {
  if (k < 0.002) return;
  for (const { joint, d, pose } of parts.ears) {
    const [a, b, c, e, f] = pose.now,
      { open = a, droop = b, flop = c, wave = e, back = f, turn = [0, 0, 0], long = 1 } = shape(d);
    pose(mix(a, open, k), mix(b, droop, k), mix(c, flop, k), mix(e, wave, k), mix(f, back, k));
    joint.rotation.x += turn[0] * k;
    joint.rotation.y += turn[1] * d * k;
    joint.rotation.z -= turn[2] * d * k;
    joint.scale.y *= mix(1, long, k);
  }
}

export const scores = {
  // Her own voice: up go the ears, a tiny call, and a hop of joy.
  22: {
    voice: true,
    before: 1,
    after: 1.85,
    still: 1.6,
    stage(kit) {
      const { voice } = kit,
        end = 1 + voice.seconds,
        lips = kit.lips(),
        arcs = [0, 1, 2].map(() => kit.stroke(curve(18, (f) => { const a = mix(-0.75, 0.75, f); return [-Math.sin(0.4) * Math.cos(a), Math.sin(a), Math.cos(a)]; }), { width: 0.075, colors: ['#00a9e8', '#5a6cff', '#ff5fc0'], tip: 1000 })),
        stars = kit.spray(8, { colors: ['#ffc83a', '#ffffff', '#6fd8ff', '#ff8fd6'], size: 0.24, dir: [-0.9, 1.5, 0.5], scatter: [0.5, 0.3, 0.3], wobble: 0.1, rate: 0.4, once: true, grow: [0.6, 1.1] }),
        puff = kit.ring(['#ffffff', '#a9d8ff'], { width: 0.12 }),
        at = kit.vec(0, 0, 0);
      return {
        lead: (s) => ({ x: 0, y: 0.75 * arc(s, end + 0.42, end + 1.12), z: 0, air: arc(s, end + 0.42, end + 1.12) }),
        act: (s) => {
          const up = span(s, 0.2, 0.55, end, end + 0.4),
            call = kit.loud();
          return {
            nod: 0.16 * arc(s, 0, 0.35) - 0.16 * up - 0.14 * call,
            tilt: 0.22 * span(s, 0.45, 0.85, end, end + 0.4) * Math.cos((s - 0.6) * 2.2),
            look: 0.2 * Math.sin(s * 2) * up,
            wag: 1.1 * span(s, 0.3, 0.5, end + 1.2, end + 1.6),
            both: 0.22 * up + 0.12 * call,
            squash: 0.05 * call + 0.12 * arc(s, end + 0.2, end + 0.5) + 0.12 * arc(s, end + 1.08, end + 1.35),
            shine: up,
            joy: span(s, end + 0.45, end + 0.55, end + 1.5, end + 1.7),
          };
        },
        dress(s, k) {
          lips(kit.loud() * k);
          const down = span(s, 0, 0.12, 0.18, 0.36),
            up = span(s, 0.2, 0.42, end + 0.2, end + 0.7),
            calm = span(s, end + 1.1, end + 1.3, end + 1.5, end + 1.85);
          // They dip, spring up and quiver, each in its own time.
          ears(kit, k, (d) => ({ droop: 0.35 * down + 0.22 * calm, flop: 0.1 * calm + 0.25 * kit.loud() * Number(d > 0), turn: [0.2 * up - 0.24 * down, 0, 0.09 * Math.sin(s * 24 + d) * arc(s, 0.3, 0.95) - 0.07 * up + 0.12 * kit.loud()], long: 1 + 0.13 * up }));
        },
        light(s, k) {
          kit.mouth(at);
          arcs.forEach(({ mesh, set }, i) => {
            const u = ((s - 1) * 1.2 + i / 3 + 1) % 1;
            mesh.position.set(at.x - 0.06, at.y, at.z + 0.12);
            mesh.scale.setScalar(0.28 + 1.1 * u);
            set(k * Math.sin(u * pi) ** 0.6 * Math.min(1, 0.25 + kit.loud()) * span(s, 1, 1.1, end, end + 0.35));
          });
          stars.mesh.position.set(at.x - 0.2, at.y + 0.1, at.z + 0.1);
          stars.set(s - 1.05, k * (s > 1.05 ? 1 : 0));
          const u = clamp((s - end - 1.08) / 0.7, 0, 1);
          puff.set(k * 0.9 * (u > 0 ? 1 - u : 0), 0.4 + 1.3 * u);
        },
        view: () => ({ x: 0.1, y: 2.35, wide: 7, high: 7.2, tilt: 0.3 }),
      };
    },
  },

  // The moon lets go of her: a slow rise, half a turn with folded paws, and the
  // landing of an astronaut.
  24: {
    seconds: 9,
    still: 3,
    room: 1.8,
    hush: [[0.6, 3, 'whirl']],
    tune: [[0.65, 0, 1.6, 0.4], [1.3, 7, 1.8, 0.35], [2.1, 12, 2, 0.35], [2.9, 14, 2, 0.35], [3.7, 19, 2.2, 0.35], [5.65, 7, 0.8, 0.45], [6.75, 9, 0.7, 0.4], [7.7, 12, 1.4, 0.45]],
    stage(kit) {
      const top = 3.0,
        height = line([0.55, 0, 3.1, top, 3.7, top, 5.6, 0]),
        hops = (s) => 0.55 * arc(s, 5.75, 6.65) + 0.38 * arc(s, 6.8, 7.6),
        // Half a turn on the way, and the two hops bring her face back.
        turned = line([1.5, 0, 4.6, 1, 5.75, 1, 6.65, 1.55, 6.8, 1.55, 7.6, 2]),
        puffs = [0.55, 5.6, 6.65, 7.6].map((at, i) => [at, kit.ring(['#ffffff', i % 2 ? '#8fd0ff' : '#ffd9f4'], { width: 0.16, shimmer: 0.2 })]),
        dusts = kit.spray(22, { shape: 'soft', colors: ['#ffffff', '#d7c8ff', '#a9e0ff'], size: 0.3, spread: [1.2, 0.1, 1], dir: [0, 0.55, 0], scatter: [2.0, 0.5, 1.5], fall: 0.15, rate: 0.42, once: true }),
        dusts2 = kit.spray(22, { shape: 'soft', colors: ['#ffffff', '#d7c8ff', '#a9e0ff'], size: 0.3, spread: [1.2, 0.1, 1], dir: [0, 0.5, 0], scatter: [2.4, 0.5, 1.8], fall: 0.15, rate: 0.42, once: true, seed: 5 }),
        // Everything small floats up with her.
        floats = kit.spray(30, { colors: ['#ffffff', '#ffd65c', '#6fd0ff', '#ff9ae0'], size: 0.24, spread: [4.6, 1.6, 2.6], dir: [0, 1.7, 0], scatter: [0.6, 0.8, 0.5], wobble: 0.18, rate: 0.28 }),
        moon = kit.disc(2.6, ['#fffbe0', '#fff0b8', '#c9b8ff'], { face: [0, 0.32, 1], core: 0.1, edge: 0.12, order: 2 }),
        rim = kit.ring(['#ffffff', '#ffe9a0', '#c8b4ff'], { face: [0, 0.32, 1], width: 0.05, n: 80 });
      return {
        lead: (s) => ({ x: 0, y: height(s) + hops(s), z: 0, heading: kit.front + pi * turned(s), free: true, fly: s > 0.6 && s < 5.4, air: 0.6 * (arc(s, 5.75, 6.65) + arc(s, 6.8, 7.6)) }),
        act: (s) => ({
          squash: 0.18 * span(s, 0.05, 0.4, 0.5, 0.7) + 0.13 * arc(s, 5.5, 5.85) + 0.08 * arc(s, 6.6, 6.85) + 0.08 * arc(s, 7.55, 7.85),
          nod: 0.3 * span(s, 0.05, 0.35, 0.5, 0.8) - 0.25 * span(s, 0.9, 1.6, 4.4, 5.2),
          // Weightless: she tips slowly from one side to the other.
          roll: 0.24 * Math.sin((s - 0.8) * 1.15) * span(s, 0.9, 1.6, 4.4, 5.3),
          lean: -0.3 * span(s, 0.8, 1.6, 4.4, 5.3),
          both: 0.45 * span(s, 0.8, 1.5, 4.6, 5.4) + 0.25 * arc(s, 5.8, 7.6),
          look: 0.3 * Math.sin(s * 1.1) * span(s, 1, 1.6, 4.4, 5),
          joy: span(s, 1.7, 1.85, 2.9, 3.1) + span(s, 7.7, 7.85, 8.6, 8.8),
          wag: 0.6 * span(s, 7.6, 7.8, 8.6, 8.9),
          shine: span(s, 1, 2, 4.4, 5.4),
        }),
        dress(s, k) {
          const float = k * span(s, 0.8, 1.6, 4.5, 5.4);
          // Folded legs, and ears that keep the balance: one opens as the other
          // one closes.
          kit.parts.legs.forEach(({ leg }) => (leg.rotation.x += 0.7 * float));
          ears(kit, k * span(s, 0.7, 1.4, 5.2, 5.8), (d) => ({ open: 0.42 + 0.3 * d * Math.sin((s - 0.8) * 1.6), droop: 0.05, flop: 0, wave: 0.2 * Math.sin(s * 2.1 + d), back: 0.25 }));
        },
        light(s, k) {
          for (const [at, ring] of puffs) {
            const u = clamp((s - at) / 0.95, 0, 1);
            ring.set(k * (u > 0 && u < 1 ? (1 - u) ** 0.8 : 0), 0.4 + (at > 5.7 ? 1.3 : 2.3) * u ** 0.7);
          }
          dusts.set(s - 0.55, k * (s > 0.55 ? 0.8 : 0));
          dusts2.set(s - 5.6, k * (s > 5.6 ? 0.8 : 0));
          floats.mesh.position.y = 0.4;
          floats.set(s, k * span(s, 0.7, 1.4, 4.6, 5.6));
          const show = k * span(s, 1.7, 2.9, 4.0, 5.0);
          moon.mesh.position.set(0, height(s) * 0.35 + 3.05, -1.6);
          moon.mesh.scale.setScalar(0.85 + 0.15 * show);
          moon.set(0.8 * show);
          rim.set(show, 2.62 * (0.85 + 0.15 * show), 0, height(s) * 0.35 + 3.05, -1.6);
        },
        view: (s) => ({ x: 0, y: mix(2.2, 3.4, span(s, 0.7, 2.6, 4.2, 5.6)), wide: 8.2, high: mix(7.4, 9.2, span(s, 0.7, 2.6, 4.2, 5.6)), tilt: 0.32 }),
      };
    },
  },

  // She skates over the grass on nothing at all. Each ear steers one curve, and
  // she ends in a pirouette around her own star.
  26: {
    seconds: 9.4,
    still: 7.6,
    room: 3.6,
    from: [0, 0],
    hush: [[0.4, 5.6, 'whirl'], [6.3, 1.8, 'whirl']],
    tune: [[0.4, 0, 0.9, 0.35], [1.1, 4, 0.9, 0.35], [1.8, 7, 0.9, 0.35], [2.5, 11, 0.9, 0.35], [3.2, 12, 0.9, 0.35], [3.9, 11, 0.9, 0.35], [4.6, 7, 0.9, 0.35], [5.3, 4, 0.9, 0.35], [6.4, 12, 0.7, 0.4], [6.9, 14, 0.7, 0.4], [7.4, 16, 0.7, 0.4], [7.9, 19, 1.8, 0.5]],
    stage(kit) {
      const long = 5.9,
        // One big eight, drawn once and a bit slower at both ends.
        share = (s) => clamp((s - 0.35) / long, 0, 1),
        eight = (u) => [3.35 * Math.sin(u * tau), 1.75 * Math.sin(u * tau * 2)],
        path = (s) => { const u = share(s), [x, z] = eight(u + 0.06 * Math.sin(u * tau) * (1 - u) * u); return [x, z]; },
        ice = kit.stroke(curve(120, (f) => { const [x, z] = path(0.35 + f * long); return [x, 0.09, z]; }), { width: 0.2, colors: ['#00b7ff', '#6a6cff', '#ff4fc4', '#00c8e8'], face: [0, 1, 0], core: 0.6, edge: 0.4, shimmer: 0.3, soft: 0.3 }),
        whirl = kit.stroke(curve(90, (f) => { const a = f * tau * 3, r = 0.25 + 1.75 * f; return [Math.cos(a) * r, 0.1, Math.sin(a) * r]; }), { width: 0.15, colors: ['#ffb91f', '#ff4fc4', '#00b7ff'], face: [0, 1, 0], core: 0.5, edge: 0.4, soft: 0.3 }),
        flakes = kit.spray(36, { colors: ['#ffffff', '#8fe4ff', '#d8c8ff'], size: 0.2, spread: [0.6, 0.1, 0.5], dir: [0, 0.8, 0], scatter: [1.0, 0.5, 0.8], fall: 0.9, rate: 1.0 }),
        rings = [0, 1].map((i) => kit.ring(i ? ['#ffc83a', '#ffffff'] : ['#ffffff', '#00b7ff'], { width: 0.1 })),
        burst = kit.motes(Array.from({ length: 44 }, (_, i) => { const a = i * 2.4, r = 1.2 * Math.sqrt(i / 44); return [Math.cos(a) * r, 0.5 + 0.05 * i, Math.sin(a) * r]; }), { colors: ['#ffc83a', '#ffffff', '#6fd8ff', '#ff8fdc'], size: 0.28, heart: [0, 0.6, 0], burst: 1.8 }),
        at = kit.vec(0, 0, 0);
      const spin = (s) => tau * 3 * ease((s - 6.2) / 2.0),
        // How far her star is behind her.
        behind = 0.8;
      // Which way she leans: into the curve.
      const bend = (s) => {
        const [a, b, c] = [path(s - 0.12), path(s), path(s + 0.12)],
          [u, v, x, z] = [b[0] - a[0], b[1] - a[1], c[0] - b[0], c[1] - b[1]];
        return clamp((u * z - v * x) * 7, -1, 1);
      };
      return {
        lead(s) {
          const high = 0.28 * span(s, 0.1, 0.6, 8.2, 8.6);
          if (s < 6.2) {
            const [x, z] = path(s);
            return { x, y: high, z, along: s > 0.4, heading: s > 0.4 ? undefined : kit.front, walk: 0, air: 0.12 };
          }
          // In the pirouette the star stays where it is and she goes round it.
          const h = Math.atan2(...((a, b) => [b[0] - a[0], b[1] - a[1]])(path(6.05), path(6.2))),
            a = h + spin(s) + (kit.front - h) * step(s, 7.4, 8.3),
            on = step(s, 6.2, 6.7) * (1 - step(s, 8.0, 8.6));
          return { x: on * behind * Math.sin(a), y: high, z: on * behind * Math.cos(a) - 0.0, heading: a, free: s < 8.5, walk: 0 };
        },
        act(s) {
          const go = span(s, 0.35, 0.8, 5.9, 6.3),
            lean = go * bend(s),
            turning = span(s, 6.2, 6.6, 7.9, 8.3);
          return {
            roll: 0.42 * lean,
            lean: 0.2 * go - 0.06 * turning,
            nod: -0.2 * go - 0.3 * turning,
            look: 0.25 * lean,
            both: 0.3 * go + 0.75 * turning,
            squash: 0.1 * arc(s, 0.05, 0.4) - 0.07 * turning + 0.12 * arc(s, 8.3, 8.7),
            joy: span(s, 2, 2.15, 3, 3.2) + span(s, 8.35, 8.5, 9.1, 9.3),
            shine: 0.6 + 0.4 * turning,
            wag: 0.5 * span(s, 8.5, 8.7, 9.1, 9.4),
          };
        },
        dress(s, k) {
          const go = span(s, 0.35, 0.8, 5.9, 6.3),
            lean = bend(s),
            turning = span(s, 6.2, 6.6, 7.9, 8.4);
          // Long pushes to the left and to the right; in the turn one leg is up.
          kit.parts.legs.forEach(({ leg, d }) => {
            const push = Math.max(0, Math.sin(s * 4.2 + (d > 0 ? pi : 0)));
            leg.rotation.x += k * (go * (0.15 + 0.75 * push) + turning * (d > 0 ? 1.15 : 0));
            leg.rotation.z += k * d * (go * 0.4 * push + turning * (d > 0 ? 0.2 : 0));
          });
          ears(kit, k * Math.max(go, turning), (d) => ({ open: clamp(go * (0.4 + 0.45 * d * lean) + 0.55 * turning, 0, 1), droop: 0.1, flop: 0, wave: 0.14 * Math.sin(s * 5 + d) + 0.3 * turning, back: 0.4 * go + 0.1 }));
        },
        light(s, k) {
          const u = share(s);
          ice.set(k * (1 - step(s, 6.9, 8.2)), clamp(u - 0.75, 0, 1), u);
          kit.on(kit.parts.tail, 0, 0, 0, at);
          flakes.mesh.position.set(at.x, 0.25, at.z);
          flakes.set(s, k * span(s, 0.4, 0.8, 8, 8.5));
          const w = clamp((s - 6.3) / 1.7, 0, 1);
          whirl.set(k * (1 - step(s, 8.2, 9)), 0, w);
          rings.forEach((ring, i) => {
            const v = clamp((s - 7.95 - i * 0.22) / 1.1, 0, 1);
            ring.set(k * (v > 0 && v < 1 ? 1 - v : 0), 0.4 + 2.8 * v ** 0.7);
          });
          burst.set(s > 7.9 ? k : 0, 1, clamp((s - 7.95) / 1.35, 0, 1));
        },
        view: (s) => ({ x: 0, y: mix(1.6, 1.9, step(s, 6, 6.8)), wide: mix(10.2, 8, span(s, 6, 6.8, 8.8, 9.4)), high: mix(8, 7.4, step(s, 6, 6.8)), tilt: mix(0.56, 0.42, step(s, 6, 6.8)) }),
      };
    },
  },
};
