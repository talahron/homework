import { arc, curve, ease, figures, line, mix, place, slant, span, step, track } from './lightwork.js';
import { clamp, pi, tau } from './shape.js';

// The ten abilities of the moon rabbit (see spells.js for what a row means).
// She is light and curious, and she does everything with her ears.

// Both ears by hand. `shape(d)` answers for the left (-1) and the right (1) one:
// how far it opens into a sail, how it droops, folds and curls, where it turns,
// and how long and wide it is.
function ears({ parts }, k, shape) {
  if (k < 0.002) return;
  for (const { joint, d, pose } of parts.ears) {
    const [a, b, c, e, f] = pose.now,
      { open = a, droop = b, flop = c, wave = e, back = f, curl = 0, turn = [0, 0, 0], long = 1, wide = 1 } = shape(d);
    pose(mix(a, open, k), mix(b, droop, k), mix(c, flop, k), mix(e, wave, k), mix(f, back, k), curl * k);
    joint.rotation.x += turn[0] * k;
    joint.rotation.y += turn[1] * d * k;
    joint.rotation.z -= turn[2] * d * k;
    joint.scale.x *= mix(1, wide, k);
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
        // To both sides of her, because she looks at us.
        arcs = [0, 1, 2].map(() => kit.stroke([-1, 1].map((d) => ({ points: curve(18, (f) => { const a = mix(-0.7, 0.7, f); return [d * Math.cos(a), Math.sin(a), -0.1]; }) })), { width: 0.06, colors: ['#00a9e8', '#5a6cff', '#ff5fc0'], tip: 1000 })),
        stars = kit.spray(8, { colors: ['#ffc83a', '#ffffff', '#6fd8ff', '#ff8fd6'], size: 0.24, dir: [-0.7, 1.5, 0.3], scatter: [0.4, 0.3, 0.3], wobble: 0.1, rate: 0.4, once: true, grow: [0.6, 1.1] }),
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
            mesh.position.set(at.x + 0.02, at.y + 0.1, at.z - 0.3);
            mesh.scale.setScalar(0.85 + 0.95 * u);
            set(k * Math.sin(u * pi) ** 0.6 * Math.min(1, 0.25 + kit.loud()) * span(s, 1, 1.1, end, end + 0.35));
          });
          stars.mesh.position.set(at.x - 0.95, at.y + 0.2, at.z);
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

  // Her ears fold into half a heart each, and stretch into a crescent. Then her
  // face is gone behind them, until it is not.
  28: {
    seconds: 9,
    still: 2.3,
    room: 1.5,
    tune: [[0.55, 4, 0.8, 0.4], [1.15, 7, 0.8, 0.4], [1.75, 12, 1.5, 0.5], [1.8, 16, 1.5, 0.4], [2.95, 11, 0.8, 0.4], [3.4, 14, 1.6, 0.45], [3.45, 19, 1.6, 0.4], [4.7, 2, 0.4, 0.35], [4.95, 1, 0.5, 0.35], [5.55, 0, 0.3, 0.25], [5.8, 0, 0.3, 0.25], [6.4, 12, 0.6, 0.55], [6.48, 16, 0.7, 0.5], [6.56, 19, 0.8, 0.5], [6.64, 24, 1.6, 0.5], [7.9, 12, 1.4, 0.35]],
    stage(kit) {
      const lips = kit.lips(),
        half = (s, d) => span(s, d < 0 ? 0.35 : 0.95, d < 0 ? 1.05 : 1.65, 2.55, 3.05),
        moon = (s) => span(s, 2.75, 3.4, 4.2, 4.65),
        hide = (s) => span(s, 4.45, 5.05, 6.2, 6.38),
        boo = (s) => span(s, 6.26, 6.44, 7.6, 8.4),
        look = { core: 0.4, edge: 0.4, taper: 0, soft: 0, tip: 18 },
        love = kit.stroke([{ points: place(figures.heart, 1.42, [0, 0, 0], { n: 90 }), width: 0.075, colors: ['#ff4f9d', '#ff9fd0', '#ff4f9d'] }], look),
        glow = kit.disc(1.9, ['#ffd0ea', '#ff7fc0'], { face: [0, 0.2, 1], core: 0, edge: 1 }),
        sickle = kit.stroke([{ points: place(figures.crescent, 1.5, [0, 0, 0], { n: 90 }), width: 0.07, colors: ['#ffc83a', '#fff3b8', '#ffc83a'] }], look),
        pale = kit.disc(1.9, ['#fff3c8', '#8f9bff'], { face: [0, 0.2, 1], core: 0, edge: 1 }),
        little = kit.motes(Array.from({ length: 24 }, (_, i) => { const a = i * 2.4, r = 1.1 + 0.9 * ((i * 0.618) % 1); return [Math.cos(a) * r, 3.9 + Math.sin(a) * r, -0.2]; }), { colors: ['#ffffff', '#ffc83a', '#6fd8ff'], size: 0.26, burst: 0.7, heart: [0, 3.9, 0] }),
        pop = kit.motes(Array.from({ length: 70 }, (_, i) => { const a = i * 2.4, r = 0.35 + 0.35 * Math.sqrt(i / 70); return [Math.cos(a) * r, 2.5 + Math.sin(a) * r, 0.5]; }), { colors: ['#ff6fc4', '#ffc83a', '#ffffff', '#3fc4ff', '#a58bff'], size: 0.4, burst: 5.5, heart: [0, 2.5, 0.5] }),
        rings = [0, 1].map((i) => kit.ring(i ? ['#ffc83a', '#ff6fc4'] : ['#6fd8ff', '#ffffff'], { face: [0, 0, 1], width: 0.07, core: 0.5 })),
        peep = kit.spray(5, { shape: 'heart', colors: ['#ff6fc4', '#ff9ad6'], size: 0.2, dir: [0, 1.4, 0.2], scatter: [0.9, 0.3, 0.2], wobble: 0.1, rate: 0.5, once: true, grow: [0.6, 1.1] });
      return {
        lead: (s) => ({ x: 0, y: 0.42 * arc(s, 6.3, 6.75) + 0.2 * arc(s, 7.0, 7.3), z: 0, air: 0.6 * arc(s, 6.3, 6.75) }),
        act: (s) => ({
          nod: 0.12 * arc(s, 0.1, 0.5) - 0.1 * half(s, 1) + 0.32 * hide(s) - 0.22 * boo(s),
          tilt: -0.12 * half(s, -1) * (1 - half(s, 1)) + 0.12 * Math.sin((s - 1.7) * 4) * half(s, 1) - 0.24 * moon(s) + 0.05 * Math.sin(s * 22) * hide(s) + 0.26 * Math.sin((s - 6.4) * 4.6) * boo(s),
          look: -0.3 * half(s, -1) * (1 - half(s, 1)) + 0.25 * moon(s),
          both: 0.55 * hide(s) + 0.95 * boo(s),
          squash: 0.1 * hide(s) + 0.05 * Math.sin(s * 22) * hide(s) - 0.05 * arc(s, 6.3, 6.6) + 0.12 * arc(s, 6.75, 7.0),
          wag: 0.6 * half(s, 1) + 1.1 * boo(s),
          shine: boo(s),
          joy: span(s, 1.75, 1.85, 2.5, 2.6) + span(s, 3.5, 3.6, 4.1, 4.2) + span(s, 7.15, 7.25, 8.4, 8.6),
        }),
        dress(s, k) {
          lips(k * span(s, 6.32, 6.4, 7.0, 7.2));
          ears(kit, k * Math.max(half(s, -1), half(s, 1), moon(s), hide(s), boo(s)), (d) => {
            const h = half(s, d),
              m = moon(s),
              c = hide(s),
              b = boo(s),
              rest = 1 - Math.min(1, h + m + c + b);
            return {
              open: 0.95 * b,
              // Half a heart, a slim sickle, or a blind before her eyes.
              droop: 0.1 * rest,
              flop: 0.1 * rest,
              curl: -3.6 * h + (d < 0 ? -1.9 : 1.5) * m,
              wave: 0.16 * b * Math.sin(s * 11),
              back: 0.12 * (1 - c),
              turn: [2.5 * c - 0.05 * h, 0, 0.5 * h + (d < 0 ? 0.72 : -0.5) * m + (0.04 * Math.sin(s * 22) - 0.32) * c],
              long: 1 + 0.28 * h + (d < 0 ? 0.24 : 0) * m - 0.4 * c,
              wide: 1 + 1.25 * c - 0.1 * h,
            };
          });
        },
        light(s, k) {
          const h = half(s, -1) * half(s, 1),
            m = moon(s);
          love.mesh.position.set(-0.13, 4.0, -0.35);
          love.mesh.scale.setScalar(1 + 0.05 * Math.sin(s * 6));
          love.set(k * h, 0, clamp((s - 1.35) / 0.6, 0, 1));
          glow.mesh.position.set(-0.13, 4.0, -0.5);
          glow.set(k * 0.65 * h);
          sickle.mesh.position.set(-0.1, 3.8, -0.35);
          sickle.mesh.rotation.z = 0.35;
          sickle.set(k * m, 0, clamp((s - 3.0) / 0.6, 0, 1));
          pale.mesh.position.set(-0.1, 3.8, -0.5);
          pale.set(k * 0.6 * m);
          little.set(k * (s > 3.1 ? 0.6 + 0.4 * Math.sin(s * 8) : 0), clamp((s - 3.1) / 0.5, 0, 1), clamp((s - 4.1) / 0.6, 0, 1));
          pop.set(k * (s > 6.3 ? 1 : 0), 1, clamp((s - 6.3) / 1.5, 0, 1));
          rings.forEach((ring, i) => {
            const u = clamp((s - 6.32 - i * 0.14) / 0.9, 0, 1);
            ring.set(k * (u > 0 ? 1 - u : 0), 0.4 + 2.6 * u ** 0.7, -0.15, 2.5, -0.3);
          });
          peep.mesh.position.set(-0.1, 4.0, 0);
          peep.set(s - 7.2, s > 7.2 ? k : 0);
        },
        view: (s) => ({ x: 0.2, y: mix(2.75, 2.5, hide(s)), wide: mix(7.4, 6.6, hide(s)), high: 7.6, tilt: 0.28 }),
      };
    },
  },

  // Her star is lit, her ears are sails, and low over the ground she draws three
  // great curves with the light of a comet.
  30: {
    seconds: 10,
    still: 4.3,
    room: 3.4,
    hush: [[1.6, 2.4, 'whirl'], [3.9, 2.6, 'wind']],
    tune: [[0.5, 12, 0.7, 0.35], [0.75, 14, 0.7, 0.35], [1.0, 16, 0.9, 0.4], [1.75, 7, 1.2, 0.45], [2.6, 11, 1.2, 0.4], [3.5, 14, 1.2, 0.4], [4.4, 16, 1.2, 0.4], [5.3, 19, 1.2, 0.4], [6.2, 23, 1.2, 0.4], [7.45, 24, 2, 0.45], [7.5, 16, 2, 0.4], [7.55, 12, 2, 0.4]],
    stage(kit) {
      const { parts } = kit,
        off = 1.7,
        way = track([[off, 0, 0, 0], [2.2, 1.5, 0.75, 1.0], [2.8, 3.25, 0.85, 0.9], [3.3, 3.75, 0.95, -0.6], [3.8, 2.4, 1.05, -1.9], [4.4, 0.1, 1.0, -2.3], [5.0, -2.3, 1.0, -1.6], [5.5, -3.5, 0.95, -0.1], [6.0, -2.6, 0.9, 1.5], [6.55, -0.4, 0.9, 1.9], [7.05, 1.2, 0.8, 0.9], [7.5, 1.0, 0.5, -0.2], [7.95, 0, 0, 0]]),
        // Several strands behind her star. The light goes out slowly.
        strands = [
          [0, 0.75, 0.34, ['#0fa9ea', '#5a6cff', '#b05cff'], 0.12],
          [0.16, 0.95, 0.16, ['#ffffff', '#8fe8ff'], 0.6],
          [-0.22, 0.6, 0.12, ['#ff5fc4', '#ffb0e6'], 0.4],
          [0.05, 0.5, 0.1, ['#ffc21f', '#fff0a8'], 0.5],
        ].map(([side, high, width, colors, core], i) =>
          kit.trail((u) => { const [x, y, z] = way(u + off), a = u * (3 + i) + i; return [x + side + 0.12 * Math.sin(a), y + high + 0.12 * Math.cos(a), z + 0.12 * Math.cos(a)]; }, 6.25, { width, colors, core, edge: i ? 0.6 : 0.9, soft: 0.28, tip: 14 }),
        ),
        glow = kit.disc(0.95, ['#ffffff', '#5fd0ff'], { face: [0, 0.3, 1], core: 0.3 }),
        sparks = kit.spray(26, { colors: ['#ffffff', '#ffc83a', '#6fd8ff', '#ff8fdc'], size: 0.26, spread: [0.2, 0.2, 0.2], dir: [0, 0.5, 0], scatter: [0.9, 0.6, 0.7], fall: 0.5, rate: 1.1, grow: [1, 0.4] }),
        // What the comet leaves in the grass: a line of small stars.
        path = Array.from({ length: 90 }, (_, i) => { const u = i / 89, [x, , z] = way(mix(off, 7.8, u)), a = i * 2.4; return [x + 0.45 * Math.cos(a) * ((i * 0.618) % 1), 0.25 + 0.5 * ((i * 0.38) % 1), z + 0.35 * Math.sin(a)]; }),
        stars = [0, 1, 2].map((q) => kit.motes(path.slice(q * 30, q * 30 + 30), { colors: ['#ffffff', '#ffc83a', '#ff8fdc', '#8fe8ff'], size: 0.26, burst: 0.4, from: (f, p) => p.slice(0, 3) })),
        puff = kit.ring(['#ffffff', '#6fd8ff'], { width: 0.1 }),
        at = kit.vec(0, 0, 0);
      return {
        lead(s) {
          const [x, y, z] = way(s);
          return { x, y, z, along: s > off + 0.05 && s < 7.7, fly: s > off && s < 7.75, walk: 0 };
        },
        act(s) {
          const lit = span(s, 0.3, 0.7, 1.1, 1.5),
            [climb, bank] = slant(way, clamp(s, off + 0.05, 7.9)),
            air = span(s, off, 2.1, 7.4, 7.9);
          return {
            look: 0.9 * lit,
            nod: 0.2 * lit - 0.2 * air - 0.2 * span(s, 8.1, 8.4, 9.0, 9.5),
            tilt: 0.2 * lit + 0.2 * Math.sin((s - 8) * 4) * span(s, 8.1, 8.3, 9.2, 9.6),
            wag: 1.2 * lit + 1.1 * span(s, 8.0, 8.2, 9.1, 9.6),
            roll: -0.62 * bank * air,
            lean: 0.32 * air - 0.4 * climb * air,
            squash: 0.16 * arc(s, 1.35, 1.8) + 0.14 * arc(s, 7.85, 8.25),
            shine: Math.max(lit, air),
            both: 0.8 * span(s, 8.15, 8.4, 9.0, 9.4),
            joy: span(s, 0.85, 0.95, 1.3, 1.4) + span(s, 8.2, 8.3, 9.4, 9.6),
          };
        },
        dress(s, k) {
          const [, bank] = slant(way, clamp(s, off + 0.05, 7.9)),
            air = k * span(s, off + 0.2, 2.4, 7.2, 7.7);
          // She steers with her sails: the inner one is lower and shorter.
          ears(kit, air, (d) => ({ open: 1, wave: 0.16 * Math.sin(s * 3.4 + d) - 0.3 * bank * d, long: 1 + 0.12 * bank * d }));
          parts.trail.scale.multiplyScalar(1 + 0.35 * k * span(s, 0.4, 0.9, 7.6, 8.4));
        },
        light(s, k) {
          kit.on(parts.tail, 0.2, 0.05, 0, at);
          const lit = k * span(s, 0.35, 0.7, 7.7, 8.4);
          glow.mesh.position.copy(at);
          glow.mesh.scale.setScalar(1 + 0.18 * Math.sin(s * 9));
          glow.set(0.8 * lit);
          sparks.mesh.position.copy(at);
          sparks.set(s, lit);
          strands.forEach((q, i) => q.set(k * (i ? 0.95 : 0.8) * (1 - step(s, 8.1, 9.4)), Math.min(s, 7.95) - off, 3.6 - 0.35 * i - 1.8 * step(s, 7.95, 9.4)));
          stars.forEach((q, i) => { const t = mix(off, 7.8, (i + 0.5) / 3); q.set(s > t - 0.8 ? k * (0.65 + 0.35 * Math.sin(s * 8 + i * 2)) : 0, clamp((s - t + 0.8) / 1.5, 0, 1), clamp((s - t - 1.9) / 1.6, 0, 1)); });
          const u = clamp((s - 7.95) / 0.8, 0, 1);
          puff.set(k * (u > 0 ? 1 - u : 0), 0.4 + 1.6 * u);
        },
        view: (s) => ({ x: 0, y: mix(1.7, 2.2, step(s, 8, 9)), wide: mix(10.6, 8, step(s, 8, 9.2)), high: 9.4, tilt: mix(0.52, 0.34, step(s, 8, 9.2)) }),
      };
    },
  },

  // An orchestra of two: each ear has a side, a light and a sound of her own,
  // and four jumps give the beat.
  32: {
    seconds: 9.2,
    still: 2.7,
    room: 2,
    tune: [
      [0.75, 0, 1.2, 0.4], [1.3, 7, 1.2, 0.35], [1.85, 4, 1.2, 0.4], [2.4, 12, 1.2, 0.35], [3.0, 7, 0.4, 0.3], [3.2, 9, 0.4, 0.3], [3.4, 11, 0.4, 0.3],
      [3.6, 12, 0.6, 0.45], [3.62, 0, 1, 0.3], [3.9, 16, 0.4, 0.32], [4.2, 14, 0.6, 0.45], [4.22, 7, 1, 0.3], [4.5, 11, 0.4, 0.32], [4.8, 12, 0.6, 0.45], [4.82, 4, 1, 0.3], [5.1, 19, 0.4, 0.32], [5.4, 16, 0.6, 0.45], [5.42, 5, 1, 0.3], [5.7, 14, 0.4, 0.32],
      [6.05, 12, 2, 0.5], [6.08, 7, 2, 0.4], [6.11, 4, 2, 0.4], [6.65, 24, 2, 0.4], [6.72, 19, 2, 0.35],
    ],
    stage(kit) {
      const { parts } = kit,
        beats = [3.6, 4.2, 4.8, 5.4],
        last = 6.05,
        // Which ear plays when.
        calls = { '-1': [0.75, 1.85], 1: [1.3, 2.4] },
        play = (s, d) => calls[d].reduce((sum, t) => sum + arc(s, t - 0.22, t + 0.5), 0),
        tints = { '-1': ['#ff3f8f', '#ff8a3c', '#ffc23a'], 1: ['#1f9bff', '#28c8d8', '#7a6bff'] },
        // Three strings from the tip of each ear. They swing when it calls.
        course = (d, f, i) => [d * 4.4 * f, 0.62 * Math.sin(f * 2.9) + (i - 1) * 0.62 * Math.sin(f * pi * 0.72) - 0.75 * f, -0.4 * f],
        strings = [-1, 1].flatMap((d) => [0, 1, 2].map((i) => {
          const line = kit.stroke(curve(44, (f) => course(d, f, i)), { width: (f) => 0.05 + 0.1 * Math.sin(pi * Math.min(1, f * 1.05)), colors: [tints[d][i], tints[d][(i + 1) % 3], tints[d][i]], core: 0.6, edge: 0.4, taper: 0, soft: 0.04, tip: 22 });
          return { d, i, line };
        })),
        // Light that runs along the middle one.
        runs = [-1, 1].flatMap((d) => calls[d].map((t) => ({ d, t, disc: kit.disc(0.42, ['#ffffff', tints[d][0]], { face: [0, 0.2, 1], core: 0.8, order: 4 }) }))),
        tips = [kit.vec(0, 0, 0), kit.vec(0, 0, 0)],
        notes = [-1, 1].map((d) => kit.spray(9, { shape: 'note', colors: tints[d], size: 0.46, spread: [1.9, 0.3, 0.2], dir: [d * 0.5, 1.5, 0.2], scatter: [0.5, 0.5, 0.2], wobble: 0.16, rate: 0.55, grow: [0.6, 1.1], seed: d + 3 })),
        steps = beats.concat(last).map((t, i) => [t, kit.ring([['#ff3f8f', '#ffd0ea'], ['#1f9bff', '#c8f0ff'], ['#ffb02e', '#fff0b0'], ['#28c8a8', '#d0fff0'], ['#ff6fc4', '#ffc83a', '#3fb4ff']][i], { width: 0.13 })]),
        finale = kit.motes(Array.from({ length: 54 }, (_, i) => { const a = (i / 54) * tau, r = 2.5 + 0.35 * Math.sin(a * 6); return [Math.sin(a) * r, 3.0 + Math.cos(a) * r, -0.4]; }), { colors: ['#ff3f8f', '#ffc23a', '#28c8d8', '#7a6bff', '#ffffff'], size: 0.42, from: [0, 2.9, 0.2], burst: 1.5, heart: [0, 3, -0.4] }),
        rain = kit.spray(16, { shape: 'note', colors: ['#ff3f8f', '#ffb02e', '#1f9bff', '#28c8a8', '#9a6bff'], size: 0.36, spread: [1.0, 0.3, 0.3], dir: [0, 2.6, 0.2], scatter: [3.0, 0.8, 0.4], fall: 2.2, rate: 0.5, once: true, grow: [0.6, 1.1], seed: 8 }),
        hoop = kit.ring(['#ff3f8f', '#ffb02e', '#28c8a8', '#3fa4ff', '#9a6bff'], { face: [0, 0, 1], width: 0.13, n: 80 });
      // From side to side, and the last time to the middle.
      const spots = [0, -0.85, 0.85, -0.6, 0],
        hop = (s) => { const i = clamp(Math.floor((s - 3.6) / 0.6), 0, 3), u = clamp((s - beats[i] - 0.06) / 0.5, 0, 1); return s < 3.6 ? [0, 0] : s > last ? [0, 0] : [mix(spots[i], spots[i + 1], ease(u)), (i === 3 ? 0.95 : 0.6) * Math.sin(u * pi)]; },
        swing = (s) => (s < 3.55 || s > last ? 0 : Math.sin(((s - 3.6) / 0.6) * pi) * span(s, 3.55, 3.7, 5.9, last));
      return {
        lead(s) {
          const [x, y] = hop(s);
          return { x, y: y + 0.5 * arc(s, 6.55, 7.1), z: 0, air: clamp(y * 1.6, 0, 1), free: false, walk: 0 };
        },
        act(s) {
          const [, y] = hop(s),
            show = span(s, last, last + 0.15, 7.6, 8.1);
          return {
            nod: -0.1 * span(s, 0.2, 0.5, 3.2, 3.6) + 0.12 * Math.max(0, 0.4 - y) * span(s, 3.6, 3.7, 6, 6.1) - 0.2 * show + 0.5 * span(s, 8.0, 8.3, 8.5, 8.9),
            look: 0.5 * (play(s, 1) - play(s, -1)) + 0.35 * swing(s),
            tilt: 0.16 * (play(s, 1) - play(s, -1)) + 0.16 * swing(s),
            lean: 0.18 * span(s, 8.0, 8.3, 8.5, 8.9),
            both: 0.4 * (play(s, -1) + play(s, 1)) + 0.55 * clamp(y * 1.6, 0, 1) + 0.95 * show,
            hand: 1,
            squash: 0.11 * [...beats, last].reduce((sum, t) => sum + arc(s, t - 0.12, t + 0.12), 0) + 0.1 * arc(s, 7.05, 7.3),
            wag: 0.8 * span(s, 0.5, 0.7, 7.8, 8.4),
            shine: span(s, 0.6, 1, 7.6, 8.4),
            joy: span(s, 3.6, 3.7, 4.7, 4.8) + span(s, 6.1, 6.2, 7.7, 7.9),
          };
        },
        dress(s, k) {
          const show = span(s, last, last + 0.2, 7.6, 8.2);
          ears(kit, k * span(s, 0.15, 0.45, 7.9, 8.5), (d) => {
            const mine = play(s, d);
            return {
              open: 0.12 * mine + 0.9 * show,
              droop: 0.1,
              flop: 0.45 * play(s, -d) * (1 - show),
              curl: 0.5 * Math.sin(s * 9) * mine,
              wave: 0.14 * Math.sin(s * 10) * show,
              turn: [0.1, 0, 0.95 * mine - 0.14 * play(s, -d) + 0.75 * d * swing(s)],
              long: 1 + 0.16 * mine,
            };
          });
        },
        light(s, k) {
          parts.ears.forEach(({ joint, d, pose }) => kit.on(joint, ...pose.tip, tips[d < 0 ? 0 : 1]));
          for (const { d, i, line } of strings) {
            const first = calls[d][0],
              struck = play(s, d) + [...beats, last].reduce((sum, t) => sum + (s > t ? Math.exp((t - s) * 5) : 0), 0);
            line.mesh.position.copy(tips[d < 0 ? 0 : 1]);
            line.mesh.scale.y = 1 + 0.4 * struck * Math.sin(s * 26 + i * 1.3);
            line.set(k * (0.65 + 0.35 * Math.min(1, struck)) * span(s, first - 0.05, first + 0.1, 7.2, 8.0), 0, clamp((s - first) / 0.8, 0, 1));
          }
          for (const { d, t, disc } of runs) {
            const u = clamp((s - t) / 0.95, 0, 1),
              [x, y, z] = course(d, u ** 0.85, 1);
            disc.mesh.position.set(x, y, z + 0.06).add(tips[d < 0 ? 0 : 1]);
            disc.set(k * Math.sin(u * pi) ** 0.5);
          }
          notes.forEach((q, j) => {
            const d = j ? 1 : -1;
            q.mesh.position.set(d * 3.1, 4.5, -0.3);
            q.set(s, k * span(s, calls[d][0] + 0.3, calls[d][0] + 0.6, 6.2, 6.8));
          });
          steps.forEach(([t, ring], i) => {
            const u = clamp((s - t) / 0.75, 0, 1);
            ring.set(k * (u > 0 ? (1 - u) ** 0.8 : 0), 0.4 + (i > 3 ? 2.6 : 1.3) * u ** 0.7, spots[i], 0.1, 0);
          });
          finale.set(s > last ? k : 0, clamp((s - last) / 0.6, 0, 1), clamp((s - 6.9) / 1.1, 0, 1));
          const u = clamp((s - last) / 1.1, 0, 1);
          hoop.set(k * (u > 0 ? (1 - u) ** 0.7 : 0), 0.5 + 2.9 * u ** 0.6, 0, 3.0, -0.45);
          rain.mesh.position.set(0, 3.2, 0.3);
          rain.set(s - last, s > last ? k : 0);
        },
        view: () => ({ x: 0, y: 3.0, wide: 8.8, high: 8.2, tilt: 0.26 }),
      };
    },
  },
};
