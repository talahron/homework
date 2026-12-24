import { flower } from './garden.js';
import { arc, bars, curve, ease, evening, figures, line, mix, place, slant, span, step, track } from './lightwork.js';
import { walks } from './places.js';
import { deck } from './route.js';
import { clamp, group, oval, pi, prism, tau } from './shape.js';

// The ten abilities of the dragon (see spells.js for what a row means). She is
// gentle and curious: her magic comes from her breath, her tail and her wings.
// Her tail curls up at rest. As a brush it rolls over and touches the grass
// with its plume: where that is on the tail, and how far behind her.
const plume = [0.58, 0.87, 0.07],
  reachOut = 2.16,
  dab = (i) => 4.84 + i * 0.483;
// Among the flowers of the garden, wherever they grow already.
const garden = ({ ids }) => (ids.has('rose') && ids.has('violet') ? { x: 9.3, z: 1.2 } : null);
// Her four legs step along her body, the opposite ones together. The gait of
// the game goes from side to side and is made for walking towards the viewer.
function pace({ parts }, swing, k = 1) {
  for (const { leg, phase, d } of parts.legs) {
    leg.rotation.x *= 1 - k;
    leg.rotation.z += k * 0.42 * phase * d * Math.sin(swing) * (d < 0 ? 1 : 0.9);
  }
}

const rainbow = ['#ff4f7b', '#ff9a2b', '#ffd93b', '#37c978', '#2fb5ff', '#9a6bff'];
// In the air she lifts her nose when she climbs and leans into every curve.
const glide = (way, s) => {
  const [climb, bank] = slant(way, s);
  return { lean: -0.6 * climb, roll: 0.5 * bank };
};
// Her wings, laid back along her body.
function tuck({ parts }, k) {
  for (const { joint, d } of parts.wings) {
    joint.rotation.x *= 1 - k;
    joint.rotation.y = mix(joint.rotation.y, -0.95 * d, k);
  }
}
// A deep bow: her chest goes down between her front legs, which reach forward,
// and her tail goes up.
function curtsy({ parts, turn }, k) {
  if (k < 0.002) return;
  turn('z', 0.32 * k, 0.45, 0.4, 0);
  for (const { leg, d } of parts.legs) leg.rotation.z -= (d < 0 ? 1.25 : 0.32) * k;
  parts.tail.rotation.z += 0.35 * k;
}

export const scores = {
  // Her own voice: she lifts her head, listens with a tilt, and calls.
  21: {
    voice: true,
    before: 0.95,
    after: 1.55,
    still: 1.7,
    stage(kit) {
      const { voice, parts } = kit,
        end = 0.95 + voice.seconds,
        lips = kit.lips(),
        arcs = [0, 1, 2].map(() => kit.stroke(curve(18, (f) => { const a = mix(-0.8, 0.8, f); return [-Math.cos(a), Math.sin(a), 0.5 * Math.cos(a)]; }), { width: 0.075, colors: (f) => (f < 0.5 ? '#ff8fc8' : '#ffc56e'), tip: 1000 })),
        hearts = kit.spray(7, { shape: 'heart', colors: ['#ff8fc4', '#ffc2df', '#ffb36b'], size: 0.15, dir: [-1.2, 1.2, 0.2], scatter: [0.35, 0.25, 0.2], wobble: 0.08, rate: 0.42, once: true, grow: [0.6, 1.15] }),
        at = kit.vec(0, 0, 0);
      return {
        act: (s) => {
          const up = span(s, 0.15, 0.8, end - 0.05, end + 0.55),
            call = kit.loud();
          return {
            nod: 0.12 * arc(s, 0, 0.45) - 0.5 * up - 0.18 * call,
            tilt: 0.3 * span(s, 0.3, 0.85, end + 0.2, end + 1) + 0.05 * Math.sin(s * 9) * call,
            look: 0.28 * up,
            spread: 0.35 * up + 0.5 * call,
            flutter: 0.1 * call + 0.12 * arc(s, end, end + 0.5),
            wag: 0.55 * up + 0.7 * span(s, end, end + 0.3, end + 0.9, end + 1.4),
            lean: 0.05 * up,
            joy: span(s, end + 0.25, end + 0.4, end + 1.15, end + 1.35),
          };
        },
        dress(s, k) {
          lips(kit.loud() * k);
          parts.tail.rotation.z += 0.12 * k * kit.loud();
        },
        light(s, k) {
          kit.mouth(at);
          arcs.forEach(({ mesh, set }, i) => {
            const u = ((s - 0.95) * 1.15 + i / 3) % 1,
              on = s > 0.95 + (u - 0) * 0.01 && s < end + 0.6;
            mesh.position.set(at.x - 0.12, at.y, at.z);
            mesh.scale.setScalar(0.28 + 1.15 * u);
            set(on ? k * Math.sin(u * pi) ** 0.7 * Math.min(1, 0.25 + kit.loud()) * span(s, 0.95, 1.1, end, end + 0.4) : 0);
          });
          hearts.mesh.position.copy(at).x -= 0.75;
          hearts.set(s - 1.1, k * (s > 1.1 ? 0.95 : 0));
        },
        view: () => ({ x: -0.5, y: 2.05, wide: 7, high: 6.6, tilt: 0.3 }),
      };
    },
  },

  // Her tail is the brush: a stem, a spiral, and six petals dabbed around it.
  // She hops into the middle, and what she has painted becomes a flower.
  23: {
    seconds: 10.6,
    still: 8.9,
    room: 3.4,
    from: [2.3, 2.5],
    tune: [[0.75, 0, 0.8, 0.35], [1.35, 2, 0.8, 0.35], ...[0, 1, 2, 3, 4, 5].map((i) => [dab(i), [4, 7, 9, 12, 14, 16][i], 0.9, 0.5]), [8.45, 12, 1.6, 0.5], [8.5, 16, 1.6, 0.45], [8.6, 19, 1.8, 0.5]],
    stage(kit) {
      const { parts } = kit,
        // Where the end of the brush is: along the stem, and then round the
        // middle, once and a half for the spiral and once more for the petals.
        stem = track([[0.7, 4.6, 3.2], [1.25, 3.4, 2.55], [1.85, 2.45, 1.3], [2.3, 1.95, 0]]),
        round = (s) => tau * 1.5 * clamp((s - 2.3) / 2.3, 0, 1) + tau * clamp((s - 4.6) / 2.9, 0, 1),
        spiral = (f) => [mix(1.95, 0.55, f) * Math.cos(tau * 1.5 * f), 0.1, -mix(1.95, 0.55, f) * Math.sin(tau * 1.5 * f)],
        look = { face: [0, 1, 0], core: 0.35, edge: 0.3, order: 2 },
        line1 = kit.stroke(curve(30, (f) => { const [x, z] = stem(mix(0.7, 2.3, f)); return [x, 0.09, z]; }), { width: 0.19, colors: ['#12a866', '#35c95f', '#c8dc3a'], soft: 0.14, ...look }),
        line2 = kit.stroke(curve(80, spiral), { width: 0.2, colors: ['#ffc21f', '#ff8a2b', '#ff4f8f', '#c84dff'], ...look }),
        outer = kit.flower(6, { r0: 1.35, long: 2.15, wide: 1.02, curl: 0.5, turn: pi + tau / 12, colors: [['#ff2f8b', '#ff7fc0', '#ffd3ea'], ['#ff6a1a', '#ffa636', '#ffeaa0']] }),
        inner = kit.flower(6, { r0: 1.0, long: 1.35, wide: 0.62, turn: pi, colors: [['#ff9a1f', '#ffd84a', '#fff7cf']], order: 4 }),
        glow = kit.disc(3.6, ['#fff0a8', '#ff8fc9'], { core: 0.1 }),
        rise = kit.motes(
          Array.from({ length: 60 }, (_, i) => { const a = i * 2.4, r = 0.7 + 2.7 * Math.sqrt(((i * 37) % 60) / 60); return [Math.cos(a) * r, 0.3, Math.sin(a) * r]; }),
          { colors: ['#ffb51f', '#ff4f9d', '#ffffff', '#38c96a'], size: 0.26, heart: [0, -2.4, 0], burst: -1.9, from: (f, p) => p.slice(0, 3) },
        ),
        goal = kit.vec(0, 0, 0);
      // The direction from her to her brush, and where the brush is then.
      const aim = (s) => (s < 2.3 ? mix(0.5, 0, ease((s - 0.7) / 1.6)) : round(s));
      const pen = (s) => {
        if (s < 2.3) return stem(s);
        const a = round(s),
          far = s < 4.6 ? mix(1.95, 0.55, (s - 2.3) / 2.3) : mix(0.55, 2.35, ease((s - 4.6) / 0.25));
        return [far * Math.cos(a), -far * Math.sin(a)];
      };
      return {
        lead(s) {
          const u = Math.min(s, 7.5),
            a = aim(u),
            [x, z] = pen(u),
            back = ease((s - 7.5) / 0.8);
          return {
            x: (x - reachOut * Math.cos(a)) * (1 - back),
            y: 0.95 * arc(s, 7.72, 8.4),
            z: (z + reachOut * Math.sin(a)) * (1 - back),
            heading: a + (tau * 3 + kit.front - tau * 2.5) * back,
            walk: 0,
            free: true,
          };
        },
        act: (s) => ({
          nod: 0.25 * span(s, 0.1, 0.5, 0.8, 1.4) - 0.3 * span(s, 8.4, 8.8, 9.8, 10.4),
          look: -0.4 * span(s, 0.05, 0.4, 0.8, 1.2),
          tilt: 0.16 * Math.sin(s * 2.6) * span(s, 1.8, 2.4, 7, 7.6),
          squash: 0.14 * arc(s, 7.5, 7.8) + 0.16 * arc(s, 8.36, 8.7),
          spread: 0.3 * span(s, 0.7, 1.2, 7, 7.4) + 0.95 * span(s, 7.7, 8.1, 9.6, 10.3),
          flutter: 0.35 * arc(s, 7.7, 8.5),
          joy: span(s, 8.45, 8.55, 10, 10.2),
        }),
        dress(s, k) {
          pace(kit, s * 9.5, k * span(s, 0.6, 0.9, 7.2, 7.6));
          // The tail rolls over into a brush, dips for every petal, and is hers
          // again before the hop.
          const brush = k * span(s, 0.1, 0.7, 7.45, 7.95);
          if (brush < 0.01) return;
          parts.tail.rotation.y *= 1 - brush;
          parts.tail.rotation.x += pi * brush;
          const [x, z] = pen(clamp(s, 0.7, 7.5)),
            near = Math.min(...[0, 1, 2, 3, 4, 5].map((i) => Math.abs(s - dab(i)))),
            lifted = s > 4.65 ? 0.42 * Math.min(1, near / 0.2) : 0;
          goal.set(x, 0.12 + lifted + 1.2 * (1 - span(s, 0.1, 0.7, 7.45, 7.95)), z);
          kit.reach(parts.tail, plume, goal, brush);
        },
        light(s, k) {
          const bloom = step(s, 8.34, 9.0),
            gone = 1 - step(s, 9.75, 10.6),
            power = k * gone;
          line1.set(power * (s > 0.7 ? 1 : 0), 0, clamp((s - 0.7) / 1.6, 0, 1));
          line2.set(power * (1 - bloom) * (s > 2.3 ? 1 : 0), 0, clamp((s - 2.3) / 2.3, 0, 1));
          const drawn = [0, 1, 2, 3, 4, 5].reduce((sum, i) => sum + ease((s - dab(i) + 0.04) / 0.34), 0) / 6;
          outer.mesh.position.y = 0.11;
          inner.mesh.position.y = 0.13;
          outer.set(power * (drawn > 0 ? 0.96 : 0), 0.001 + 0.24 * bloom + 0.03 * Math.sin(s * 3) * bloom, drawn);
          inner.set(power * 0.96 * step(s, 8.3, 8.45), 0.05 + 0.75 * bloom, 1);
          glow.mesh.position.y = 0.05;
          glow.set(k * 0.75 * arc(s, 8.3, 10.6));
          rise.set(k * (s > 8.3 ? 1 : 0), 1, clamp((s - 8.36) / 2.2, 0, 1));
          kit.wave(k * arc(s, 8.36, 9.7), { r: 7 * step(s, 8.36, 9.7), push: 3, lift: 3, color: '#ffc4e6', gleam: 0.45, breadth: 1.6 });
        },
        view: (s) => ({ x: 0.35, y: 0.75 + 0.7 * step(s, 7.6, 8.6), z: 0.2, wide: mix(9.6, 8.8, step(s, 7.8, 9)), high: 9, tilt: mix(0.84, 0.62, step(s, 7.7, 8.9)) }),
      };
    },
  },

  // Four feet on the ground, a deep breath, one wing and then the other: a soft
  // wave runs out over the garden and every leaf answers in its turn.
  25: {
    seconds: 7.6,
    still: 4.3,
    room: 2.2,
    site: garden,
    hush: [[1.55, 0.9, 'wind'], [2.35, 0.9, 'wind'], [3.3, 2.4, 'wind']],
    tune: [[3.45, 0, 1.4, 0.4], [3.75, 4, 1.4, 0.4], [4.05, 7, 1.5, 0.42], [4.45, 12, 2, 0.45]],
    stage(kit) {
      const { parts } = kit,
        rings = [0, 1, 2].map((i) => kit.ring([['#ffffff', '#ffd9ef'], ['#ff8fc9', '#ffd27a'], ['#8fe9d8', '#ffffff']][i], { width: [0.12, 0.09, 0.06][i], n: 90, core: 0.35, shimmer: 0.4 })),
        gusts = Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * tau + 0.3;
          return kit.stroke(curve(26, (f) => { const r = 1.2 + 6.5 * f, q = a + 0.5 * Math.sin(f * 3.2), curl = f > 0.8 ? (f - 0.8) * 4 : 0; return [Math.cos(q) * r, 0.5 + 0.7 * Math.sin(f * pi) + 0.35 * Math.sin(curl * 4) * curl, Math.sin(q) * r * 0.85]; }), { width: 0.07, colors: ['#ffffff', '#e8fff8', '#ffffff'], core: 0.2, soft: 0.4, tip: 1000 });
        }),
        leaves = kit.spray(54, { shape: 'leaf', colors: ['#ff4f9d', '#ffa51f', '#2fae5c', '#ffd6ea', '#7ccf4a'], size: 0.27, spread: [1.8, 0.5, 1.4], dir: [0, 1.4, 0], scatter: [7.5, 1.1, 5.4], fall: 1.1, wobble: 0.45, rate: 0.36, once: true }),
        beat = (s, a) => 1.0 * span(s, a - 0.55, a - 0.05, a, a + 0.14) - 1.05 * span(s, a, a + 0.16, a + 0.3, a + 0.8);
      return {
        act: (s) => ({
          squash: 0.05 * span(s, 0.1, 0.5, 5.5, 6.2) - 0.06 * span(s, 0.5, 1.2, 1.5, 1.9) + 0.07 * arc(s, 3.35, 3.9),
          nod: -0.42 * span(s, 0.4, 1.2, 1.5, 2.1) + 0.3 * arc(s, 3.3, 4) - 0.22 * span(s, 4, 4.6, 6, 6.8),
          lean: 0.08 * span(s, 0.4, 1.2, 1.5, 2) - 0.12 * arc(s, 3.3, 4.1),
          look: 0.4 * Math.sin((s - 4) * 1.5) * span(s, 4, 4.5, 6, 6.6),
          spread: 0.55 * span(s, 0.4, 1.1, 5.8, 6.8),
          tilt: 0.14 * arc(s, 5, 6.6),
          wag: 0.5 * span(s, 4.2, 4.7, 6.2, 6.9),
          joy: span(s, 5.2, 5.35, 6.7, 6.9),
          roll: -0.1 * arc(s, 1.5, 2.1) + 0.1 * arc(s, 2.3, 2.9),
        }),
        dress(s, k) {
          for (const { joint, d } of parts.wings) {
            const own = beat(s, d > 0 ? 1.6 : 2.4) * 0.8 + beat(s, 3.4) * 1.1;
            joint.rotation.x -= d * k * own;
          }
          // Her chest fills.
          parts.body.scale.multiplyScalar(1 + 0.05 * k * span(s, 0.45, 1.3, 3.2, 3.6));
        },
        light(s, k) {
          const r = 16 * clamp((s - 3.45) / 2.6, 0, 1) ** 0.85;
          kit.wave(k * span(s, 3.4, 3.6, 5.5, 6.4), { r, push: 6, color: '#ffd9ef', gleam: 0.42, breadth: 2.6 });
          rings.forEach((ring, i) => ring.set(k * 0.8 * span(s, 3.45, 3.6, 4.7, 5.7), Math.max(0, r - i * 0.9), 0, 0.12, 0));
          gusts.forEach((q, i) => {
            // Each wing sends a few, and both together all of them.
            const u = i % 5 < 2 ? clamp((s - (i < 5 ? 1.62 : 2.42) - (i % 5) * 0.1) / 1.0, 0, 1) : 0,
              v = clamp((s - 3.45 - (i % 3) * 0.08) / 1.4, 0, 1),
              w = s < 3.3 ? u : v;
            q.set(k * (w > 0 && w < 1 ? 0.8 * Math.sin(pi * w) ** 0.5 : 0), clamp(w * 1.5 - 0.5, 0, 1), clamp(w * 1.5, 0, 1));
          });
          leaves.mesh.position.y = 0.6;
          leaves.set(s - 3.5, k * (s > 3.5 ? 1 : 0));
        },
        view: (s) => ({ y: 2.1, wide: mix(8, 12, span(s, 3.1, 4, 6.1, 7.2)), high: mix(7.4, 10.5, step(s, 3.1, 4)), tilt: mix(0.34, 0.5, span(s, 3.1, 4, 6.1, 7.2)) }),
      };
    },
  },

  // She calls to the mountains, not loudly, and the mountains call back.
  27: {
    seconds: 9,
    speaks: true,
    still: 3.4,
    room: 1.8,
    stage(kit) {
      const { parts, speech } = kit,
        call = 2.05,
        answer = 5.2,
        lips = kit.lips(),
        loud = (s) => speech.level(s - call),
        // Arches of light run out over the mountains, and softer ones come home.
        out = [0, 1, 2, 3].map((i) => kit.ring([['#ff4f9d', '#ffb347'], ['#ffb02e', '#fff0a8'], ['#ff7ac4', '#ff4f9d'], ['#fff0a8', '#ff8a4c']][i], { face: [0, 0, 1], width: 0.075, n: 80, core: 0.4, edge: 0.6 })),
        home = [0, 1, 2].map((i) => kit.ring([['#8f7bff', '#5fd0ff'], ['#ffb0e0', '#a58bff'], ['#5fd0ff', '#d9c8ff']][i], { face: [0, 0, 1], width: 0.075, n: 80, core: 0.45, edge: 0.6 })),
        peaks = kit.motes(Array.from({ length: 30 }, (_, i) => [mix(-6.5, 6.5, ((i * 11) % 30) / 29), 1.4 + 3.2 * ((i * 0.618) % 1), -20]), { colors: ['#ffffff', '#ffd9a0', '#ffb6e0'], size: 0.42, burst: 0.5, from: (f, p) => p.slice(0, 3) }),
        hearts = kit.spray(9, { shape: 'heart', colors: ['#ff6fb4', '#a58bff', '#ffb347'], size: 0.2, spread: [0.5, 0.2, 0.2], dir: [-0.3, 1.5, 0.3], scatter: [0.9, 0.3, 0.3], wobble: 0.1, rate: 0.4, once: true, grow: [0.6, 1.1] });
      let [called, answered] = [false, false];
      const arch = (ring, u, k, x) => ring.set(u > 0 && u < 1 ? k * Math.min(1, u * 7) * (1 - u) ** 0.6 : 0, 0.35 + 7.6 * Math.max(u, 0) ** 0.85, mix(-1.6, x, u), 2.7 + 0.5 * u, 0.8 - 21 * u);
      return {
        tune: speech.buffer
          ? [[6.7, 12, 1.2, 0.4], [6.95, 16, 1.4, 0.4], [7.2, 19, 1.8, 0.4]]
          : [[call, 0, 0.8, 0.5], [call + 0.3, 4, 0.8, 0.5], [call + 0.68, 7, 1.5, 0.55], [answer, 0, 0.8, 0.2], [answer + 0.3, 4, 0.8, 0.2], [answer + 0.68, 7, 1.7, 0.24], [6.9, 12, 1.2, 0.4], [7.15, 16, 1.4, 0.4], [7.4, 19, 1.8, 0.4]],
        during(s) {
          if (!called && s >= call) called = kit.speak(1) || true;
          if (!answered && s >= answer) answered = kit.speak(0.35) || true;
        },
        lead: (s) => ({ x: 0, y: 0.6 * arc(s, 5.35, 5.9) + 0.25 * arc(s, 6.75, 7.1) + 0.25 * arc(s, 7.2, 7.55), z: 0 }),
        act(s) {
          const stretch = span(s, 0.15, 0.75, 1.0, 1.5),
            up = span(s, 1.35, 1.95, 3.5, 4.1),
            hear = span(s, 3.85, 4.3, 5.1, 5.3),
            wow = span(s, 5.25, 5.4, 6.1, 6.6),
            glad = span(s, 6.3, 6.7, 8.2, 8.8);
          return {
            lean: 0.2 * stretch - 0.12 * up - 0.06 * loud(s) - 0.08 * wow,
            nod: 0.2 * stretch - 0.42 * up - 0.18 * loud(s) - 0.12 * hear - 0.3 * wow,
            spread: 0.5 * stretch + 0.55 * up + 0.9 * wow + 0.35 * glad,
            flutter: 0.1 * loud(s) + 0.5 * arc(s, 5.3, 5.95) + 0.2 * glad,
            tilt: 0.34 * hear - 0.12 * wow + 0.16 * Math.sin((s - 6.3) * 5) * glad,
            look: 0.12 * up - 0.5 * hear + 0.6 * Math.sin((s - 5.4) * 6) * span(s, 5.45, 5.6, 6.2, 6.5),
            raise: 0.5 * hear,
            wag: 0.4 * up + 1.1 * glad,
            squash: 0.06 * stretch + 0.1 * arc(s, 5.15, 5.4) + 0.07 * arc(s, 5.85, 6.15) + 0.06 * arc(s, 7.08, 7.22),
            joy: stretch + span(s, 6.35, 6.5, 8.3, 8.5),
          };
        },
        dress(s, k) {
          const stretch = k * span(s, 0.15, 0.75, 1.0, 1.5);
          lips(loud(s) * k);
          for (const { leg, d } of parts.legs) if (d < 0) leg.rotation.z -= 0.55 * stretch;
          parts.tail.rotation.z += 0.35 * stretch + 0.12 * k * loud(s);
        },
        light(s, k) {
          out.forEach((ring, i) => arch(ring, (s - call - 0.1 - i * 0.3) / 1.9, k, [-2, 0.5, -1, 1.5][i]));
          home.forEach((ring, i) => arch(ring, 1 - (s - 3.55 - i * 0.3) / 1.9, k * 0.8, [3, -2.5, 1][i]));
          peaks.set(k * span(s, 3.2, 3.5, 3.9, 5.2) * (0.6 + 0.4 * Math.sin(s * 11)), 1, clamp((s - 4.4) / 0.9, 0, 1));
          hearts.mesh.position.set(-1.7, 3.75, 0.2);
          hearts.set(s - 6.4, s > 6.4 ? k : 0);
          // The painted mountains light up when the call arrives.
          kit.sky(k * arc(s, 3, 5.3), { dusk: [1.16, 1.05, 1.12] });
        },
        view(s) {
          const far = span(s, 1.8, 2.8, 5.0, 6.0);
          return { x: -0.2, y: mix(2.25, 4.2, far), wide: mix(8, 10.6, far), high: mix(7.6, 11.6, far), tilt: mix(0.32, 0.2, far) };
        },
      };
    },
  },

  // Three rainbow hoops from her own breath, and a slalom through all of them.
  // Each one falls into sparks the moment she is through.
  29: {
    seconds: 9.8,
    still: 2.3,
    room: 3.4,
    hush: [[2.3, 1.8, 'wind'], [5.1, 1.6, 'wind']],
    tune: [[0.5, 0, 1, 0.4], [1.05, 4, 1, 0.4], [1.6, 7, 1, 0.4], [4.05, 12, 1.2, 0.5], [5.35, 14, 1.2, 0.5], [6.8, 19, 1.4, 0.55], [8.5, 12, 1.4, 0.4], [8.6, 16, 1.6, 0.4], [8.7, 24, 1.8, 0.4]],
    stage(kit) {
      const { parts } = kit,
        through = [4.0, 5.3, 6.75],
        born = [0.45, 1.0, 1.55],
        way = track([[2.3, 0, 0, 0], [2.8, 1.5, 0.8, 1.4], [3.35, 3.7, 1.9, 1.7], [4.0, 4.0, 2.4, -0.4], [4.6, 2.3, 3.1, -2.4], [5.3, 0, 3.5, -0.8], [5.85, -1.1, 3.0, 1.2], [6.3, -3.1, 2.6, 1.2], [6.75, -4.0, 2.4, -0.4], [7.3, -2.8, 1.8, -2.1], [7.9, -0.8, 0.8, -1.5], [8.4, 0, 0, 0]]),
        heart = 1.45,
        hoops = through.map((t) => {
          const [x, y, z] = way(t),
            [a, b] = [way(t - 0.08), way(t + 0.08)],
            angle = Math.atan2(b[0] - a[0], b[2] - a[2]),
            line = kit.stroke(rainbow.map((colors, k) => ({ points: place(figures.circle, 1.8 + k * 0.115, [0, 0, 0], { n: 60 }), width: 0.068, colors })), { face: [0, 0, 1], core: 0.25, edge: 0.4, taper: 0, tip: 25, soft: 0 }),
            sparks = kit.motes(
              Array.from({ length: 48 }, (_, k) => { const q = (k / 48) * tau, r = 1.8 + (k % 6) * 0.115; return [x + Math.cos(q) * r * Math.cos(angle), y + heart + Math.sin(q) * r, z - Math.cos(q) * r * Math.sin(angle), rainbow[k % 6]]; }),
              { heart: [x, y + heart, z], burst: 1.5, size: 0.32, from: [-1.7, 2.75, 1.05] },
            );
          line.mesh.position.set(x, y + heart, z);
          line.mesh.rotation.y = angle;
          return { line, sparks };
        }),
        streak = [-1, 1].map((d) => kit.trail((u) => { const [x, y, z] = way(u + 2.5); return [x, y + 1.35 + 0.35 * d * Math.cos(u * 4), z + 0.35 * d * Math.sin(u * 4)]; }, 5.8, { width: 0.09, colors: d > 0 ? ['#ff8fd0', '#ffd93b', '#5fd0ff'] : ['#ffd93b', '#ff8fd0', '#9a6bff'], soft: 0.15 })),
        roll = (s) => through.reduce((sum, t, i) => sum + tau * (i === 1 ? -1 : 1) * ease((s - t + 0.42) / 0.84), 0);
      return {
        lead(s) {
          const [x, y, z] = way(s);
          return { x, y, z, along: s > 2.35 && s < 8.2, fly: s > 2.4 && s < 8.3, walk: 0 };
        },
        act(s) {
          const blow = born.reduce((sum, t) => sum + arc(s, t - 0.25, t + 0.4), 0),
            air = span(s, 2.4, 2.8, 8, 8.4),
            { lean, roll: bank } = glide(way, clamp(s, 2.45, 8.25));
          return {
            nod: -0.2 * blow + 0.45 * air - 0.35 * span(s, 8.6, 8.9, 9.3, 9.7),
            look: 0.5 * span(s, 0.2, 0.4, 0.6, 0.9) - 0.5 * span(s, 1.3, 1.5, 1.8, 2.1),
            lean: air * lean,
            roll: air * bank,
            squash: 0.13 * arc(s, 2.0, 2.45) + 0.13 * arc(s, 8.35, 8.7),
            spread: 0.3 * blow + 0.9 * span(s, 8.5, 8.8, 9.3, 9.8),
            flutter: 0.3 * arc(s, 8.6, 9.4),
            wag: 0.6 * span(s, 8.5, 8.8, 9.3, 9.8),
            joy: span(s, 8.5, 8.65, 9.5, 9.7),
          };
        },
        dress(s, k) {
          kit.turn('x', roll(s) % tau);
          tuck(kit, k * 0.8 * through.reduce((most, t) => Math.max(most, span(s, t - 0.5, t - 0.25, t + 0.2, t + 0.5)), 0));
          parts.tail.rotation.z -= 0.35 * k * span(s, 2.5, 3, 7.9, 8.3);
        },
        light(s, k) {
          hoops.forEach(({ line, sparks }, i) => {
            const [a, t] = [born[i], through[i]],
              gone = clamp((s - t) / 1.25, 0, 1);
            line.set(s > a + 0.2 && s < t + 0.12 ? k * (1 - step(s, t, t + 0.12)) : 0, 0, clamp((s - a - 0.2) / 0.75, 0, 1));
            sparks.set(k * (s < t ? span(s, a, a + 0.05, a + 1, a + 1.5) : 1), clamp((s - a) / 0.75, 0, 1), gone);
          });
          streak.forEach((q) => q.set(k * 0.85 * span(s, 2.6, 2.9, 8.2, 8.9), s - 2.5, 0.75));
          const last = through.findLast((t) => s >= t);
          if (last) kit.wave(k * 0.8 * arc(s, last, last + 1.1), { x: way(last)[0], z: way(last)[2], r: 7 * step(s, last, last + 1.1), push: 2.5, color: '#fff0c8', gleam: 0.35, breadth: 1.6 });
        },
        view: (s) => ({ x: 0, y: mix(3.2, 2.4, step(s, 8.3, 9)), wide: mix(12.8, 9, step(s, 8.4, 9.4)), high: 11, tilt: 0.34 }),
      };
    },
  },

  // Three breaths gather into a dragon of light. It looks at her, does whatever
  // she does a moment later, and goes with a kiss on the nose.
  31: {
    seconds: 10.6,
    still: 4.7,
    room: 3,
    from: [2.0, 0],
    hush: [[0.75, 0.6, 'wind'], [1.55, 0.6, 'wind'], [2.35, 0.7, 'wind']],
    tune: [[0.8, 4, 0.8, 0.3], [1.6, 7, 0.8, 0.3], [2.4, 11, 0.8, 0.3], [3.2, 12, 1.6, 0.4], [3.25, 16, 1.6, 0.35], [4.05, 7, 0.5, 0.35], [4.5, 19, 0.5, 0.2], [5.15, 9, 0.5, 0.35], [5.6, 21, 0.5, 0.2], [6.25, 11, 0.5, 0.35], [6.7, 23, 0.5, 0.2], [7.85, 12, 1.8, 0.45], [7.9, 16, 1.8, 0.35], [7.95, 24, 2, 0.35], [8.7, 19, 0.9, 0.3], [8.95, 16, 0.9, 0.3], [9.2, 12, 1.8, 0.35]],
    stage(kit) {
      const { parts } = kit,
        // The two stand face to face, as far from this line as each other.
        plane = -0.5,
        breaths = [0.8, 1.6, 2.4],
        kiss = 7.85,
        lips = kit.lips(),
        at = kit.vec(0, 0, 0),
        there = ([x, y, z, c]) => [2 * plane - 2.0 - x, y, z, c],
        some = (n, colors, f) => Array.from({ length: n }, (_, i) => there([...f((i + 0.5) / n, i * 2.4), colors[i % colors.length]])),
        // Where the light goes: her body and legs, her tail and wings, and her
        // neck, head and horns.
        body = some(44, ['#ff6fb8', '#ffb0dc', '#ffffff'], (f, a) => (f < 0.6 ? [mix(-0.9, 1, f / 0.6), 1.25 + 0.42 * Math.sin(a), 0.36 * Math.cos(a)] : [(Math.sin(a * 7) > 0 ? 0.7 : -0.75) + 0.12 * Math.cos(a), mix(0.1, 0.85, (f - 0.6) / 0.4), Math.cos(a * 3) > 0 ? 0.28 : -0.28])),
        wings = some(52, ['#ffb02e', '#fff0a0', '#ffffff'], (f, a) => (f < 0.35 ? [mix(1, 2.45, f / 0.35), 0.95 + 0.9 * (f / 0.35) ** 3, 0.1 * Math.sin(a)] : [mix(0.15, 1.9, (f - 0.35) / 0.65) * (0.45 + 0.55 * Math.abs(Math.sin(a))), 1.6 + 1.7 * Math.abs(Math.cos(a * 1.7)), Math.sin(a) > 0 ? 0.3 : -0.3])),
        face = some(36, ['#35c3ff', '#b6f0ff', '#ffffff'], (f, a) => (f < 0.4 ? [mix(-0.6, -1.15, f / 0.4), mix(1.4, 2.6, f / 0.4), 0.22 * Math.cos(a)] : f < 0.85 ? [-1.3 + 0.45 * Math.cos(a), 3.0 + 0.4 * Math.sin(a), 0.3 * Math.sin(a * 2)] : [-0.95 + 0.12 * Math.cos(a), mix(3.5, 4.1, (f - 0.85) / 0.15), 0.2 * Math.sin(a)])),
        clouds = [body, wings, face].map((points) => kit.motes(points, { size: 0.36, from: [0.1, 2.75, 1.0], burst: 0.4 })),
        puffs = [['#ffd0ea', '#ffffff', '#ff9fd6'], ['#fff0b8', '#ffffff', '#ffc94a'], ['#d4f6ff', '#ffffff', '#7fdcff']].map((colors, i) => kit.spray(16, { shape: 'soft', colors, size: 0.42, spread: [0.06, 0.06, 0.06], dir: [-2.6, -0.5, -0.5], scatter: [0.9, 0.5, 0.5], rate: 1.05, once: true, grow: [0.45, 1.5], seed: i + 2 })),
        twin = kit.double('#ff8fd0', '#5fdcff', { later: true }),
        dust = kit.motes([...body, ...wings, ...face], { size: 0.34, burst: -1.5, heart: [2 * plane - 2.0, 0.4, 0] }),
        ground = kit.disc(2.3, ['#ffd0f0', '#8fd8ff'], { core: 0, edge: 1 }),
        love = kit.motes(place(figures.heart, 0.5, [plane, 3.55, 0.7], { n: 26 }), { colors: ['#ff4f9d', '#ff9fd0', '#ffffff'], size: 0.3, from: [plane, 2.8, 0.9], burst: 1.1, heart: [plane, 3.5, 0.7] }),
        ring = kit.ring(['#ff6fb8', '#ffd0ea', '#8fe4ff'], { face: [0, 0.1, 1], width: 0.07 });
      twin.uniforms.real.value = 0.3;
      const near = (s) => span(s, 7.1, 7.6, 8.5, 9.2),
        wide = (s) => span(s, 5.0, 5.3, 5.7, 6.0),
        high = (s) => span(s, 6.1, 6.4, 6.75, 7.05);
      return {
        lead: (s) => ({ x: 2.0 - 0.62 * near(s), y: 0, z: 0, free: true, walk: 0 }),
        act(s) {
          const breath = (a) => breaths.reduce((sum, b) => sum + arc(s, b + a, b + a + 0.62), 0);
          return {
            lean: -0.1 * breath(-0.5) + 0.05 * breath(0),
            nod: -0.2 * breath(-0.5) + 0.2 * breath(0) + 0.42 * (arc(s, 3.95, 4.4) + arc(s, 4.4, 4.85)) - 0.2 * high(s) + 0.1 * near(s) - 0.28 * span(s, 9.0, 9.4, 9.9, 10.4),
            look: -0.42 * span(s, 0.2, 0.7, 8.6, 9.2),
            tilt: -0.12 * near(s),
            spread: 0.3 * breath(-0.5) + 1.0 * wide(s) + 0.6 * high(s) + 0.55 * near(s),
            flutter: 0.3 * wide(s),
            wag: 0.7 * high(s) + 0.6 * span(s, 9.2, 9.4, 10, 10.4),
            joy: span(s, 7.65, 7.75, 8.45, 8.6) + span(s, 9.5, 9.6, 10.2, 10.4),
          };
        },
        dress(s, k) {
          lips(k * breaths.reduce((sum, b) => sum + 0.6 * span(s, b - 0.04, b + 0.08, b + 0.4, b + 0.6), 0));
          pace(kit, s * 8.5, 0.8 * k * (arc(s, 7.1, 7.6) + arc(s, 8.5, 9.2)));
          for (const { joint, d } of parts.wings) {
            joint.rotation.z += k * (wide(s) * (0.62 + 0.2 * Math.sin(s * 14)) + 0.3 * high(s));
            joint.rotation.x -= 0.4 * d * k * wide(s);
          }
          kit.turn('z', -0.5 * k * high(s), 0.45, 0, 0);
          for (const { leg, d } of parts.legs) if (d < 0) leg.rotation.z -= k * high(s) * (0.75 + 0.25 * Math.sin(s * 15 + leg.position.z * 8));
        },
        light(s, k) {
          kit.mouth(at);
          twin.opposite(plane);
          const here = step(s, 1.7, 2.3) * 0.34 + step(s, 2.5, 3.1) * 0.3 + step(s, 3.2, 3.7) * 0.36,
            gone = step(s, 8.35, 9.5);
          twin.set(k * 0.95, 1 - here * (1 - gone), s, kit.still ? 0 : 0.45 * (1 - step(s, 6.9, 7.5)));
          clouds.forEach((cloud, i) => {
            cloud.set(k * (s > breaths[i] ? 1 - 0.75 * step(s, 3.0, 3.8) : 0), clamp((s - breaths[i] - 0.05) / 1.15, 0, 1), clamp((s - 3.4) / 1.3, 0, 1));
            if (s < breaths[i] + 0.2) puffs[i].mesh.position.copy(at);
            puffs[i].set(s - breaths[i], s > breaths[i] ? k * 0.85 : 0);
          });
          dust.set(s > 8.4 ? k : 0, 1, clamp((s - 8.45) / 1.9, 0, 1));
          ground.mesh.position.set(2 * plane - 2.0, 0.05, 0);
          ground.set(k * 0.5 * here * (1 - gone));
          love.set(s > kiss ? k : 0, clamp((s - kiss) / 0.55, 0, 1), clamp((s - kiss - 1.0) / 0.8, 0, 1));
          const u = clamp((s - kiss) / 0.8, 0, 1);
          ring.set(k * (u > 0 ? 1 - u : 0), 0.2 + 1.7 * u ** 0.7, plane, 2.75, 0.6);
        },
        view: (s) => ({ x: plane + 0.1, y: mix(2.15, 2.4, step(s, 8.4, 9.4)), wide: 10.2, high: 7.6, tilt: 0.3 }),
      };
    },
  },

  // A gust bends two flowers of the garden. She hurries to them, makes a roof of
  // both wings, and lets them go again as soon as the wind has passed.
  33: {
    seconds: 9.8,
    still: 4.6,
    room: 2.4,
    site: ({ ids }) => (ids.has('violet') && ids.has('bloom') ? { x: 11.15, z: 2.0 } : null),
    from: [-3.3, -0.3],
    hush: [[0.1, 2.3, 'wind'], [2.3, 2.3, 'wind'], [4.5, 1.8, 'wind']],
    tune: [[2.75, 0, 1.6, 0.4], [3.0, 7, 1.6, 0.4], [3.25, 12, 2, 0.45], [6.5, 12, 0.7, 0.35], [6.75, 11, 0.7, 0.35], [7.0, 7, 0.9, 0.35], [7.5, 9, 0.7, 0.35], [7.75, 12, 0.7, 0.38], [8.0, 16, 1.8, 0.42]],
    stage(kit) {
      const { parts } = kit,
        // Where the two flowers stand: the garden's own, or elsewhere two that
        // come with the show.
        beds = [[-1.08, 1.42], [1.08, 1.36]],
        own = kit.there ? [] : beds.map(([x, z], i) => { const pot = kit.thing((o) => flower(o, ['#a77be0', '#ffb64d'][i], ['bell', 'daisy'][i])); pot.position.set(x, 0, z); return pot; }),
        storm = (s) => span(s, 0.1, 0.8, 5.2, 6.4),
        roof = (s) => span(s, 2.35, 3.0, 6.5, 7.7),
        way = track([[1.35, -3.3, 0, -0.3], [1.8, -1.6, 0.75, -0.3], [2.35, 0, 0, 0.75]]),
        heading = line([1.15, kit.front, 1.55, 2.7, 1.9, 2.3, 2.45, pi / 2, 8.6, pi / 2, 9.6, kit.front]),
        air = ['#49b9f2', '#e9fbff', '#7fd4ff', '#ffffff', '#49b9f2'],
        // The wind runs straight over the grass, and later over her and around.
        low = Array.from({ length: 5 }, (_, i) => kit.stroke(curve(34, (f) => { const x = mix(-7.5, 7.5, f); return [x, 0.55 + 0.5 * i + 0.16 * Math.sin(x * 1.1 + i * 2), 2.3 - 0.75 * i]; }), { width: 0.075, colors: air, core: 0.4, edge: 0.7, soft: 0.25, tip: 1000 })),
        over = Array.from({ length: 6 }, (_, i) => kit.stroke(curve(60, (f) => { const x = mix(-7.8, 7.8, f), b = 0.7 + 0.42 * i, bend = Math.exp(-((x / (3.5 + 0.1 * i)) ** 4)); return [x, mix(b, 3.95 + 0.17 * i, bend) + 0.1 * Math.sin(x * 1.2 + i * 2) * (1 - bend), 1.7 - 0.5 * i]; }), { width: 0.08, colors: air, core: 0.4, edge: 0.7, soft: 0.25, tip: 1000 })),
        leaves = kit.spray(30, { shape: 'leaf', colors: ['#2fae5c', '#ffa51f', '#7ccf4a', '#ff6fa8'], size: 0.24, spread: [0.8, 1.3, 1.6], dir: [9.5, 0.5, 0], scatter: [1.4, 0.7, 0.5], wobble: 0.35, rate: 0.62 }),
        // What her care looks like: a roof of light over the roof of her wings.
        dome = [0, 1].map((i) => kit.stroke(curve(56, (f) => { const a = mix(-0.02, pi + 0.02, f), r = 3.55 - 0.24 * i; return [-Math.cos(a) * r, Math.sin(a) * r * 1.06, 0.3 - 0.2 * i]; }), { width: i ? 0.05 : 0.1, colors: ['#ff5fa8', '#ffb02e', '#fff0a8', '#ffb02e', '#ff5fa8'], core: 0.45, edge: 0.6, taper: 0, tip: 14, shimmer: 0.3 })),
        warm = kit.disc(2.9, ['#fff2a8', '#ffb35c'], { core: 0.1 }),
        struckBy = kit.spray(18, { colors: ['#ffd65c', '#ffffff', '#ff8fc4', '#7fd4ff'], size: 0.24, spread: [0.2, 1.0, 0.5], dir: [-0.9, 0.9, 0.2], scatter: [0.6, 0.7, 0.4], wobble: 0.1, rate: 1.1, grow: [1.1, 0.4] }),
        thanks = beds.map(([x, z], i) => kit.motes(Array.from({ length: 16 }, (_, k) => { const a = k * 2.4, r = 0.62 * Math.sqrt(k / 16); return [x + Math.cos(a) * r, 0.75 + 0.75 * ((k * 0.618) % 1), z + Math.sin(a) * r * 0.7]; }), { heart: [x, 0.6, z], burst: 0.8, size: 0.24, seed: i + 2, colors: ['#ffe27a', '#ffffff', ['#c79bff', '#ffc04d'][i]], from: [x, 0.1, z] })),
        hearts = kit.spray(12, { shape: 'heart', colors: ['#ff5fa8', '#ffa63d', '#b06bff'], size: 0.24, spread: [1.5, 0.2, 0.2], dir: [0, 1.7, 0.2], scatter: [0.4, 0.3, 0.2], wobble: 0.12, rate: 0.42, once: true, grow: [0.6, 1.1] });
      const streak = (q, u, k) => q.set(u > 0 && u < 1 ? k * Math.sin(pi * u) ** 0.5 : 0, clamp(u * 1.45 - 0.45, 0, 1), clamp(u * 1.45, 0, 1));
      return {
        lead(s) {
          const [x, y, z] = way(s);
          return { x, y, z, heading: heading(s), fly: s > 1.45 && s < 2.3, walk: span(s, 1.3, 1.4, 1.5, 1.6) + span(s, 2.2, 2.3, 2.45, 2.6) };
        },
        act(s) {
          const push = storm(s) * (1 - roof(s)),
            r = roof(s);
          return {
            nod: 0.28 * arc(s, 0.25, 1.1) + 0.42 * r - 0.1 * arc(s, 6.5, 7.6) + 0.55 * span(s, 7.75, 8.1, 8.5, 8.9),
            // From one flower to the other.
            look: 0.55 * span(s, 0.75, 1.0, 1.2, 1.5) + line([3.0, 0, 3.4, -0.55, 4.2, -0.55, 4.6, 0.55, 5.5, 0.55, 6.1, 0, 7.6, 0, 8.0, -0.6, 8.5, -0.6, 8.9, 0])(s),
            tilt: 0.14 * Math.sin(s * 9) * push + 0.12 * arc(s, 3.3, 4.4) - 0.12 * arc(s, 4.5, 5.7) + 0.12 * arc(s, 7.8, 8.8),
            squash: 0.05 * push + 0.08 * r + 0.14 * arc(s, 1.2, 1.5) + 0.12 * arc(s, 2.25, 2.65),
            lean: 0.05 * r,
            roll: 0.05 * Math.sin(s * 7) * push,
            spread: 0.35 * push,
            wag: 0.7 * span(s, 7.2, 7.6, 9, 9.5),
            joy: span(s, 7.95, 8.05, 9.0, 9.2),
          };
        },
        dress(s, k) {
          const r = k * roof(s),
            hold = storm(s) * Math.sin(s * 26);
          for (const { joint, d } of parts.wings) {
            joint.rotation.x = mix(joint.rotation.x, -d * (1.0 + 0.025 * hold), r);
            joint.rotation.y = mix(joint.rotation.y, d * 1.0, r);
          }
        },
        light(s, k) {
          const wind = storm(s),
            r = roof(s),
            gust = 9.5 * wind * (0.82 + 0.18 * Math.sin(s * 5.3)),
            glad = arc(s, 6.7, 8.4);
          own.forEach((pot, i) => {
            pot.fade(k * span(s, 0, 0.3, 9.3, 9.7));
            pot.scale.setScalar(1.42 * span(s, 0, 0.5, 9.2, 9.75));
            pot.rotation.z = -0.3 * wind * (1 - r) + 0.12 * Math.sin(s * 14 + i) * glad;
          });
          // Around her roof it goes on blowing, and under it nothing moves.
          if (s < 6.5) kit.wave(k * wind, { x: 0, z: 1.2, r: 5.2 * r, gust: [gust, gust * 0.12], breadth: mix(7, 2.5, r) });
          else kit.wave(k * glad, { x: 0, z: 1.3, r: 0, gust: [3.2 * Math.sin(s * 15) * (1 - step(s, 7.2, 8.3)), 0], color: '#fff0a8', gleam: 0.35, breadth: 1.9 });
          low.forEach((q, i) => streak(q, ((s - 0.05 - i * 0.17) / 1.15) % 1.25, k * wind * (1 - step(s, 2.3, 2.9))));
          over.forEach((q, i) => streak(q, s < 2.55 + i * 0.16 ? 0 : ((s - 2.55 - i * 0.16) / 1.1) % 1.2, k * wind));
          leaves.mesh.position.set(-6, mix(1.5, 4.7, r), 0.8);
          leaves.set(s, k * wind);
          dome.forEach((q, i) => { const half = 0.5 * step(s, 2.55 + 0.12 * i, 3.25 + 0.12 * i); q.set(k * span(s, 2.5, 2.7, 6.2, 7.2) * (0.86 + 0.14 * Math.sin(s * 11 + i)), 0.5 - half, 0.5 + half); });
          warm.mesh.position.set(0, 0.06, 1.2);
          warm.set(k * 0.6 * span(s, 2.8, 3.6, 6.4, 7.6));
          struckBy.mesh.position.set(-3.45, 1.7, 0.4);
          struckBy.set(s, k * wind * r);
          thanks.forEach((q, i) => q.set(k * Number(s > 6.6), step(s, 6.6 + 0.15 * i, 7.2 + 0.15 * i), clamp((s - 7.9 - 0.15 * i) / 1.4, 0, 1)));
          hearts.mesh.position.set(0, 1.5, 1.7);
          hearts.set(s - 7.0, k * Number(s > 7));
        },
        view: (s) => ({ x: mix(-1.1, 0, step(s, 1.2, 2.4)), y: mix(1.9, 2.15, step(s, 1.4, 2.6)), z: 0.5, wide: mix(8.2, 8.4, step(s, 1.4, 2.6)), high: 8.6, tilt: 0.3 }),
      };
    },
  },

  // The tip of her tail wakes the crystals. Her breath fills them with light, a
  // ray jumps from one to the next, and above them it draws what crystals dream.
  35: {
    seconds: 10.8,
    still: 8,
    room: 3,
    site: ({ ids }) => (ids.has('crystals') ? { x: 15.4, z: 2.4 } : null),
    from: [0.3, 0],
    hush: [[2.95, 0.8, 'wind'], [3.8, 0.8, 'wind']],
    tune: [[0.95, 24, 1.2, 0.35], [1.5, 19, 1.2, 0.35], [4.5, 0, 0.9, 0.36], [4.75, 4, 0.9, 0.36], [5.0, 7, 0.9, 0.38], [5.25, 11, 0.9, 0.4], [5.5, 14, 1, 0.42], [6.1, 16, 0.6, 0.36], [6.35, 19, 0.6, 0.36], [6.6, 23, 0.6, 0.36], [6.85, 19, 0.6, 0.36], [7.1, 26, 0.8, 0.36], [7.5, 24, 2.2, 0.5], [7.55, 16, 2.2, 0.4], [7.6, 12, 2.2, 0.36], [9.0, 19, 1.6, 0.32]],
    stage(kit) {
      const { parts } = kit,
        ice = ['#2f9fff', '#8f6bff', '#ff5fb8'],
        // Where the crystals of the garden stand; elsewhere they are made of light.
        [cx, cz] = [2.34, -0.295],
        tips = [[-0.78, 0.41, 0.21], [0, 0.6, 0.41], [0.79, 0.57, 0.23], [-0.43, 1.03, 0.1], [0.39, 1.58, 0.06]].map(([x, y, z]) => [cx + x, y, cz + z]),
        own = kit.there ? null : kit.thing((o) => { for (const [x, y, z] of tips) prism(o, { c: ['#6f7be8', '#c8f0ff'], glow: 0.45, shine: 0.5 }, [cx + (x - cx) * 0.55, -0.03, cz + (z - cz) * 0.6], [x, y, z], 0.1 + 0.11 * y); }),
        lit = kit.motes(tips.map(([x, y, z], i) => [x, y, z + 0.1, ['#ff8fd6', '#8fe9ff', '#c0a8ff', '#8fd0ff', '#ffffff'][i]]), { size: 1.05, from: (f, p) => p.slice(0, 3), burst: 0 }),
        glow = kit.disc(1.9, ['#e8fbff', '#8fa8ff'], { face: [0, 0.2, 1], core: 0, edge: 1, order: 1 }),
        breath = kit.spray(46, { shape: 'soft', colors: ['#8fe0ff', '#ffb0e0', '#ffffff', '#c8b0ff'], size: 0.42, spread: [0.12, 0.12, 0.12], dir: [2.0, -1.15, -0.55], scatter: [0.35, 0.4, 0.3], wobble: 0.1, rate: 0.9, grow: [0.35, 1.3] }),
        ray = kit.stroke([...tips, [cx + 0.1, 5.3, cz]].flatMap((p, i, all) => (i ? curve(10, (f) => all[i - 1].map((v, j) => mix(v, p[j], f))).slice(i > 1 ? 1 : 0) : [])), { width: 0.12, colors: ['#ff6fc4', '#8f7bff', '#2fb5ff', '#8fe9ff', '#ffffff'], core: 0.75, edge: 0.6, taper: 0, tip: 16 }),
        centre = [cx + 0.1, 5.3, cz],
        at = (a, r) => [Math.sin(a) * r, Math.cos(a) * r, 0],
        between = (p, q, n = 6) => curve(n, (f) => p.map((v, j) => mix(v, q[j], f))),
        path = (...corners) => corners.slice(1).flatMap((q, i) => between(corners[i], q).slice(i ? 1 : 0)),
        // Six arms, as in snow: from the middle outwards, one after another.
        arms = Array.from({ length: 6 }, (_, i) => (i / 6) * tau),
        lines = [
          { points: path(...[...arms, tau].map((a) => at(a, 0.5))), f: [0, 0.14], colors: [ice[2], ice[1], ice[2]] },
          ...arms.map((a) => ({ points: path(at(a, 0.5), at(a, 1.35)), f: [0.12, 0.34], colors: [ice[1], ice[0]] })),
          ...arms.flatMap((a) => [-1, 1].map((d) => ({ points: path(at(a, 0.85), at(a + d * 0.34, 1.32)), f: [0.28, 0.46], colors: [ice[1], ice[2]] }))),
          ...arms.flatMap((a) => [-1, 1].map((d) => ({ points: path(at(a, 1.35), at(a + d * 0.17, 1.8), at(a, 2.4)), f: [0.4, 0.72], colors: [ice[0], '#4fd8ff', ice[2]] }))),
          { points: path(...[...arms, tau].flatMap((a) => (a < tau ? [at(a, 1.35), at(a + pi / 6, 1.62)] : [at(a, 1.35)]))), f: [0.6, 1], colors: [ice[2], ice[0], ice[1], ice[2]] },
        ],
        drawing = kit.stroke(lines, { width: 0.062, core: 0.5, edge: 0.55, taper: 0, soft: 0, tip: 24, shimmer: 0.2, order: 4 }),
        facet = (n, turn, r0, long, wide, colors) => kit.stroke(Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * tau; return { points: curve(8, (f) => at(a, r0 + long * f)), width: (f) => wide * (f < 0.42 ? f / 0.42 : (1 - f) / 0.58), colors, f: [(i / n) * 0.3, 0.7 + (i / n) * 0.3] }; }), { face: [0, 0, 1], core: 0.15, rim: 0.55, edge: 0.1, taper: 0, soft: 0, tip: 1000, shimmer: 0.1, order: 3 }),
        facets = [facet(6, 0, 1.3, 1.1, 0.34, ['#8fe9ff', '#5fa8ff', '#ff9ae0']), facet(6, pi / 6, 0.42, 1.2, 0.36, ['#ffd0f2', '#b08fff', '#8fd8ff']), facet(6, 0, 0.0, 0.95, 0.24, ['#ffffff', '#ff9ad8', '#c0a0ff'])],
        shards = kit.motes([...arms.flatMap((a) => [at(a, 0.5), at(a, 1.35), at(a, 2.4), at(a + 0.17, 1.8), at(a - 0.17, 1.8), at(a + 0.34, 1.32), at(a - 0.34, 1.32), at(a + pi / 6, 1.62), at(a + pi / 6, 1.0)])], { colors: ['#ffffff', '#8fe9ff', '#ff9ad8', '#c0a8ff', '#ffe9a0'], size: 0.36, burst: 1.7, from: [0, 0, 0] }),
        rain = kit.spray(40, { colors: ['#8fe9ff', '#ffffff', '#ff9ad8', '#b8a0ff'], size: 0.2, spread: [2.0, 0.8, 0.3], dir: [0, -3.2, 0], scatter: [0.4, 0.6, 0.3], wobble: 0.1, rate: 0.55, once: true }),
        way = track([[1.9, 0.3, 0, 0], [2.7, -1.05, 0, 0.15]]),
        heading = line([1.85, kit.front, 2.75, 2.72, 9.5, 2.72, 10.5, kit.front]),
        taps = [0.95, 1.5],
        blows = [2.95, 3.8],
        goal = kit.vec(0, 0, 0),
        lips = kit.lips(),
        mouth = kit.vec(0, 0, 0),
        blow = (s) => blows.reduce((sum, t) => sum + span(s, t, t + 0.15, t + 0.55, t + 0.75), 0);
      return {
        lead(s) {
          const [x, , z] = way(s);
          return { x, y: 0, z, heading: heading(s), walk: 0.9 * span(s, 1.9, 2.1, 2.5, 2.75) + 0.6 * span(s, 9.55, 9.75, 10.2, 10.45) };
        },
        act(s) {
          const peek = span(s, 0.05, 0.4, 1.55, 1.95),
            fills = blows.reduce((sum, t) => sum + arc(s, t - 0.4, t + 0.05), 0),
            up = span(s, 5.5, 6.1, 9.0, 9.5);
          return {
            look: 0.75 * peek + 0.1 * Math.sin(s * 1.8) * up,
            tilt: 0.2 * peek - 0.12 * arc(s, 7.4, 8.8),
            nod: 0.12 * peek + 0.42 * span(s, 2.6, 2.95, 4.3, 4.8) - 0.2 * fills - 0.5 * up,
            lean: -0.1 * fills + 0.08 * blow(s),
            squash: 0.05 * fills,
            spread: 0.9 * span(s, 7.0, 7.6, 8.9, 9.5) + 0.12 * fills,
            wag: 0.5 * span(s, 7.2, 7.6, 9, 9.5),
            joy: span(s, 7.5, 7.65, 8.8, 9.0),
          };
        },
        dress(s, k) {
          lips(0.5 * k * blow(s));
          // The tail comes down to the highest crystal, twice, and very softly.
          const near = span(s, 0.45, 0.9, 1.55, 2.0),
            lift = 0.42 * (1 - taps.reduce((most, t) => Math.max(most, 1 - Math.min(1, Math.abs(s - t) / 0.24)), 0));
          kit.reach(parts.tail, plume, goal.set(tips[4][0], tips[4][1] + 0.12 + lift, tips[4][2]), k * near);
        },
        light(s, k) {
          own?.fade(k * span(s, 0, 0.4, 10, 10.6));
          const hit = taps.reduce((sum, t) => sum + (s > t ? Math.exp((t - s) * 3) : 0), 0),
            full = step(s, 3.1, 4.4) * (1 - step(s, 9.6, 10.5)),
            jump = clamp((s - 4.45) / 1.25, 0, 1);
          lit.set(k * Math.max(full * (0.8 + 0.2 * Math.sin(s * 7)), Math.min(1, hit)), s < 3 ? 1 : Math.max(0.36, step(s, 3.0, 4.3)), 0, s < 3 ? 0.6 + 0.5 * hit : 0.75 + 0.35 * full);
          glow.mesh.position.set(cx, 0.95, cz - 0.3);
          glow.set(k * (0.5 * Math.min(1, hit) + 0.62 * full));
          kit.mouth(mouth);
          breath.mesh.position.copy(mouth);
          breath.set(s, k * blow(s));
          // The ray climbs from tip to tip (the first five sixths of the line).
          const up = clamp((s - 5.7) / 0.4, 0, 1);
          ray.set(k * span(s, 4.45, 4.55, 8.6, 9.0), 0, 0.8 * jump + 0.2 * up);
          const drawn = clamp((s - 6.0) / 1.5, 0, 1),
            gone = step(s, 8.85, 9.25),
            size = 1 + 0.14 * gone + 0.05 * arc(s, 7.4, 7.9);
          for (const { mesh } of [drawing, shards, ...facets]) {
            mesh.position.set(...centre);
            mesh.rotation.set(0, 0.42 * Math.sin((s - 7.4) * 1.5) * step(s, 7.2, 7.8), 0.16 * (s - 6));
            mesh.scale.setScalar(size);
          }
          facets.forEach(({ mesh, set }, i) => {
            mesh.rotation.z = (i === 1 ? -0.2 : 0.16) * (s - 6);
            mesh.position.z = centre[2] - 0.12 * (i + 1);
            set(k * 0.85 * (1 - gone), 0, clamp((s - 6.55 - 0.22 * i) / 0.95, 0, 1));
          });
          drawing.set(k * (1 - gone), 0, drawn);
          shards.set(k * step(s, 6.9, 7.3), 1, clamp((s - 8.85) / 1.4, 0, 1), 0.7 + 0.3 * Math.sin(s * 8));
          rain.mesh.position.set(centre[0], 4.8, centre[2]);
          rain.set(s - 9.0, k * Number(s > 9));
          kit.wave(k * span(s, 7.2, 7.8, 8.8, 9.8), { x: cx, z: cz, r: 7 * step(s, 7.2, 9.4), color: '#d8c8ff', gleam: 0.5, push: 4, breadth: 2.4 });
          kit.sky(k * span(s, 3.6, 5.6, 9.0, 10.5), evening);
        },
        view(s) {
          const up = step(s, 5.2, 6.4) * (1 - step(s, 9.3, 10.5));
          return { x: mix(1.0, 0.95, up), y: mix(2.15, 3.6, up), wide: mix(7.8, 8.4, up), high: mix(8, 9.9, up), tilt: mix(0.36, 0.26, up) };
        },
      };
    },
  },

  // She flies over the garden and breathes spring on it: a wave of all colours
  // goes with her, the flowers stretch, the trees begin to glow and the water
  // to glitter. When she is back on the grass, the garden is what it was.
  37: {
    seconds: 12,
    still: 8.6,
    room: 5,
    site: ({ ids }) => (ids.has('lagoon') && ids.has('arch') ? { x: 11.4, z: 0.6 } : null),
    hush: [[1.2, 1.8, 'wind'], [4.0, 1.8, 'wind'], [6.6, 1.6, 'wind']],
    tune: [
      [0.7, 0, 1.2, 0.36], [1.6, 7, 0.9, 0.38], [2.0, 9, 0.9, 0.38], [2.4, 11, 0.9, 0.38], [2.8, 14, 1.1, 0.4], [3.4, 12, 0.9, 0.38], [3.8, 16, 0.9, 0.4], [4.2, 19, 1.1, 0.42], [4.8, 16, 0.9, 0.38], [5.2, 14, 0.9, 0.38], [5.6, 21, 1.2, 0.42], [6.3, 19, 0.9, 0.4], [6.7, 16, 0.9, 0.38], [7.1, 14, 0.9, 0.38], [7.5, 12, 1.1, 0.4], [8.2, 9, 0.8, 0.36], [8.6, 7, 0.9, 0.36],
      [9.2, 12, 2.2, 0.5], [9.26, 16, 2.2, 0.44], [9.32, 19, 2.2, 0.44], [9.4, 24, 2.4, 0.44], [10.9, 12, 1.4, 0.3],
    ],
    stage(kit) {
      const { parts } = kit,
        way = track([[1.2, 0, 0, 0], [1.75, -1.7, 1.7, 1.0], [2.45, -3.2, 2.75, 3.3], [3.25, -1.9, 2.9, 6.4], [4.05, 1.0, 2.7, 8.2], [4.85, 4.1, 2.9, 6.6], [5.55, 5.4, 3.3, 3.4], [6.25, 4.6, 3.8, -0.4], [7.0, 1.6, 3.9, -3.2], [7.7, -1.7, 3.3, -3.0], [8.35, -2.5, 1.9, -0.7], [9.1, 0, 0, 0]]),
        air = [1.25, 9.0],
        last = 9.1,
        // Her breath flows down to the flowers in ribbons of all colours.
        breath = group(kit.g, 0, 0, 0, true),
        // Drawn from their ends to her mouth, so that they fade far from her.
        ribbons = kit.stroke(Array.from({ length: 6 }, (_, j) => ({ points: curve(18, (q) => { const f = 1 - q; return [0.15 + 2.9 * f, -1.9 * f * f + 0.14 * Math.sin(f * 7 + j * 1.3) * f, (j - 2.5) * 0.36 * f]; }), width: (q) => 0.05 + 0.17 * (1 - q), colors: [rainbow[j], rainbow[j], '#ffffff'] })), { core: 0.2, edge: 0.75, tip: 1000, soft: 0.95, taper: 0, shimmer: 0.06, parent: breath, order: 5 }),
        dustOf = kit.spray(36, { shape: 'soft', colors: ['#ffc0e0', '#ffe9a0', '#c0f0d0', '#c0e4ff', '#e0ccff'], size: 0.42, spread: [0.1, 0.1, 0.1], dir: [3.0, -1.7, 0], scatter: [0.5, 0.4, 0.8], wobble: 0.1, rate: 1.0, grow: [0.3, 1.3] }, breath),
        fallen = [2.2, 3.1, 4.0, 4.9, 5.8, 6.7, 7.6].map((t, i) => {
          const [x, y, z] = way(t),
            petals = kit.spray(16, { shape: 'leaf', colors: ['#ff8fc4', '#ffd0e4', '#ffd76a', '#ffffff', '#c8a8ff'], size: 0.2, spread: [1.3, 0.3, 1.1], dir: [0, -2.2, 0], scatter: [0.9, 0.7, 0.8], wobble: 0.28, rate: 0.36, once: true, seed: i + 2 });
          petals.mesh.position.set(x, y + 1.2, z);
          return { petals, t };
        }),
        // Above every bed a blossom of light opens for a moment.
        beds = [[-2.92, 4.27, 1.15, ['#ff5fa0', '#ffd0e4']], [-1.33, 2.82, 1.05, ['#8f6bff', '#e0d0ff']], [0.83, 2.76, 1.15, ['#ffb52e', '#fff3b8']], [4.77, 3.95, 1.5, ['#ffc21f', '#fff6c8']], [2.8, 7.4, 0.45, ['#ff6fb0', '#ffe0ee']], [3.3, 10.2, 0.3, ['#ff8fc8', '#fff0f6']]].map(([x, z, y, colors], i) => {
          // When she comes closest to it.
          const near = curve(60, (f) => mix(1.6, 8.2, f)).reduce((a, b) => { const [p, , q] = way(a), [u, , v] = way(b); return Math.hypot(u - x, v - z) < Math.hypot(p - x, q - z) ? b : a; }),
            bloom = kit.flower(8, { r0: 0.1, long: 1.0, wide: 0.34, turn: i, colors: [colors, [colors[1], colors[0]]], curl: -0.3, order: 4 }),
            stars = kit.motes(Array.from({ length: 16 }, (_, j) => { const a = j * 2.4, r = 0.35 + 0.75 * ((j * 0.618) % 1); return [Math.cos(a) * r, 0.25 + 0.9 * ((j * 0.38) % 1), Math.sin(a) * r]; }), { colors: ['#ffffff', ...colors], size: 0.3, burst: 0.9, seed: i + 1 });
          bloom.mesh.position.set(x, y, z);
          bloom.mesh.rotation.x = 0.55;
          stars.mesh.position.set(x, y, z);
          return { bloom, stars, t: near };
        }),
        // The three trees of this side.
        trees = [[5.64, 3.1, -4.1, 1.55, '#ff8fc4', '#ffe0ee'], [-0.89, 3.4, -8.2, 1.5, '#6fc8ff', '#e8fbff'], [5.5, 4.7, -9.1, 2.3, '#9fe05a', '#fff3a0']].map(([x, y, z, r, a, b], i) => {
          const halo = kit.disc(r * 1.75, [b, a], { face: [0, 0.35, 1], core: 0.1, edge: 1, order: 1 }),
            lamps = kit.motes(Array.from({ length: 34 }, (_, j) => { const u = 1 - (2 * j + 1) / 34, q = j * 2.4, h = Math.sqrt(1 - u * u); return [h * Math.cos(q) * r, u * r * 0.8, Math.abs(h * Math.sin(q)) * r + 0.2, j % 3 ? b : '#ffffff']; }), { size: 0.36, burst: 0.8, seed: i + 5, from: (f, [p, q, w]) => [p * 0.3, -r, w * 0.3] });
          halo.mesh.position.set(x, y, z + 0.6);
          lamps.mesh.position.set(x, y, z);
          return { halo, lamps, t: 6.1 + 0.55 * i };
        }),
        glitter = kit.spray(40, { colors: ['#ffffff', '#c8f4ff', '#ffe9a0', '#ffd0f0'], size: 0.24, spread: [2.5, 0.05, 1.35], dir: [0, 0.8, 0], scatter: [0.1, 0.3, 0.1], rate: 0.8, grow: [0.2, 1.1] }),
        rings = [[0.8, 9.9], [3.0, 10.6], [2.9, 7.5]].map(([x, z], i) => ({ x, z, t: 3.7 + 0.45 * i, ring: kit.ring([['#ffffff', '#ffb0dc'], ['#ffffff', '#ffe08a'], ['#ffffff', '#a0e0ff']][i], { width: 0.06 }) })),
        lips = kit.lips(),
        blowing = (s) => span(s, 0.55, 0.75, 1.0, 1.2) + span(s, 1.9, 2.2, 7.6, 8.1);
      return {
        lead(s) {
          const [x, y, z] = way(s);
          return { x, y, z, along: s > air[0] + 0.05 && s < air[1] - 0.35, fly: s > air[0] && s < air[1], walk: 0 };
        },
        act(s) {
          const up = span(s, 1.2, 1.7, 8.5, 9.0),
            { lean, roll } = glide(way, clamp(s, 1.35, 8.95)),
            proud = span(s, 9.35, 9.8, 10.9, 11.5);
          return {
            nod: -0.3 * span(s, 0.1, 0.5, 0.7, 1.0) + 0.5 * up - 0.38 * proud,
            look: 0.35 * span(s, 0.1, 0.4, 0.8, 1.1) + 0.12 * Math.sin(s * 2) * up + 0.3 * Math.sin((s - 9.4) * 2.2) * proud,
            lean: up * lean,
            roll: up * roll,
            squash: 0.13 * arc(s, 0.8, 1.3) + 0.13 * arc(s, last - 0.05, last + 0.35),
            spread: 0.3 * span(s, 0.2, 0.5, 0.8, 1.0) + 0.75 * proud,
            wag: 0.5 * proud,
            shine: span(s, 1.6, 2.4, 9.8, 11),
            joy: span(s, 9.4, 9.55, 10.8, 11.1),
          };
        },
        dress(s, k) {
          lips(0.42 * k * blowing(s));
          parts.tail.rotation.z -= 0.3 * k * span(s, 1.4, 1.9, 8.4, 8.9);
        },
        light(s, k) {
          const awake = span(s, 1.9, 2.6, 9.7, 11.5),
            [x, , z] = way(clamp(s, 1.6, last)),
            whole = step(s, 7.8, 9.4);
          // With her as far as she goes, and at last all over the garden.
          kit.wave(k * awake, { x: mix(x, 1.2, whole), z: mix(z, 1.6, whole), r: mix(1.6 + 1.8 * step(s, 2, 3.4), 11, whole), full: true, breadth: 2.8, gleam: 1.62, push: 2.5, lift: 6.5 });
          kit.mouth(breath.position);
          breath.rotation.y = kit.pet.root.rotation.y + pi;
          ribbons.mesh.rotation.x = 0.12 * Math.sin(s * 5);
          ribbons.set(k * blowing(s));
          dustOf.set(s, k * 0.8 * blowing(s));
          for (const { petals, t } of fallen) petals.set(s - t, k * Number(s > t));
          for (const { bloom, stars, t } of beds) {
            const u = step(s, t - 0.1, t + 0.8),
              bye = step(s, 9.9, 11.2);
            bloom.mesh.scale.setScalar(0.25 + 0.85 * u + 0.12 * arc(s, t + 0.5, t + 1.1));
            bloom.mesh.rotation.y = 0.35 * (s - t) * 0.6;
            bloom.set(k * u * (1 - bye), 0.95 - 0.55 * u + 0.05 * Math.sin(s * 2 + t));
            stars.set(k * Number(s > t) * (1 - bye), clamp((s - t) / 0.9, 0, 1), clamp((s - 9.7) / 1.5, 0, 1));
          }
          for (const { halo, lamps, t } of trees) {
            halo.set(k * 0.62 * span(s, t - 0.4, t + 0.6, 9.8, 11.3) * (0.9 + 0.1 * Math.sin(s * 3 + t)));
            lamps.set(k * Number(s > t - 0.4) * (0.8 + 0.2 * Math.sin(s * 5 + t)), clamp((s - t + 0.4) / 1.1, 0, 1), clamp((s - 9.8) / 1.5, 0, 1));
          }
          glitter.mesh.position.set(1.9, 0.15, 10.2);
          glitter.set(s, k * span(s, 3.4, 4.2, 9.6, 10.8));
          for (const { x: a, z: b, t, ring } of rings) { const u = clamp((s - t) / 1.6, 0, 1); ring.set(k * (u > 0 ? (1 - u) ** 0.8 : 0), 0.15 + 1.3 * u ** 0.7, a, 0.16, b); }
        },
        view(s) {
          const far = span(s, 0.9, 2.4, 8.3, 9.8),
            [x, y, z] = way(clamp(s, 1.2, last));
          return { x: mix(0.1, 1.3 + 0.42 * (x - 1.3), far), y: mix(2.1, 1.7 + 0.35 * y, far), z: mix(0.2, 1.6 + 0.35 * (z - 1.6), far), wide: mix(8.6, 11.6, far), high: mix(8.4, 13, far), tilt: mix(0.36, 0.52, far) };
        },
      };
    },
  },

  // The queen of the dragon mountains. Her breath draws a crown into the evening
  // above the island. She flies round the castle, and behind her the castle, the
  // garden, the waterfall and the bridge light up in gold, one after the other.
  // When she has landed the crown comes down to her, and with the last chord it
  // breaks into a shower of sparks while she bows.
  39: {
    seconds: 20.6,
    still: 16.6,
    room: 5,
    site: ({ ids }) => (ids.has('gate') && ids.has('grotto') ? { x: 1.2, z: 2.6 } : null),
    hush: [[1.0, 2.4, 'wind'], [4.1, 2.6, 'wind'], [7.6, 2.4, 'wind'], [11.2, 2.4, 'wind']],
    tune: [
      ...bars(0.4, 0.32, 0.36, [[0, -5, 2], [1, 0, 2], [2, 4, 2], [3, 7, 2], [4, 11, 2]]),
      // Every point of the crown is a note.
      ...[12, 14, 16, 17, 19, 21, 23].map((tone, i) => [2.0 + (1.3 * i) / 7, tone, 0.7, 0.4]),
      [3.3, 24, 1.8, 0.46], [3.36, 19, 1.8, 0.38], [3.42, 16, 1.8, 0.38], [3.3, 0, 1.8, 0.44],
      // Her flight is a waltz.
      ...bars(4.3, 0.42, 0.4, [
        [0, 0, 3], [0, 7, 1], [1, 12, 2], [3, 0, 3], [3, 16, 1], [4, 14, 1], [5, 12, 1], [6, -7, 3], [6, 17, 2], [8, 16, 1], [9, -5, 3], [9, 14, 3], [10, 7, 1, 0.7], [11, 11, 1, 0.7],
        [12, -3, 3], [12, 16, 1], [13, 19, 1], [14, 21, 1], [15, -7, 3], [15, 21, 1, 1.1], [16, 19, 1], [17, 17, 1], [18, -5, 3], [18, 16, 1], [19, 14, 1], [20, 18, 1], [21, 0, 3], [21, 19, 3, 1.1], [22, 12, 1, 0.7], [23, 16, 1, 0.7],
      ]),
      [14.7, 0, 1.2, 0.44], [14.7, 12, 1.2, 0.42], [15.0, 28, 0.5, 0.3], [15.2, 24, 0.5, 0.3], [15.4, 21, 0.5, 0.3], [15.6, 19, 0.5, 0.32], [15.8, 16, 0.7, 0.32], [16.05, -5, 1.3, 0.44], [16.1, 7, 1.3, 0.42], [16.15, 11, 1.3, 0.4], [16.2, 14, 1.3, 0.4], [16.8, 17, 0.6, 0.4], [16.95, 18, 0.6, 0.42],
      [17.2, 0, 3, 0.52], [17.23, 7, 3, 0.46], [17.26, 12, 3, 0.5], [17.29, 16, 3, 0.46], [17.32, 19, 3, 0.46], [17.35, 24, 3, 0.5], [17.8, 28, 0.9, 0.34], [18.1, 31, 0.9, 0.34], [18.4, 28, 0.9, 0.3], [18.7, 24, 1.6, 0.32], [19.6, 12, 1.4, 0.3],
    ],
    stage(kit) {
      const { parts, vec } = kit,
        // From the plan of the island to the middle of this show.
        at = (x, y, z) => [x - 1.2, y, z - 2.6],
        go = (t, ...p) => [t, ...at(...p)],
        way = track([
          go(4.0, 1.2, 0, 2.6), go(4.6, -2.2, 2.5, 3.7), go(5.3, -8.0, 4.5, 3.6), go(6.0, -14.2, 5.9, 1.8), go(6.7, -18.4, 7.6, -3.6), go(7.4, -15.2, 9.9, -9.0), go(8.1, -8.6, 11.6, -9.2), go(8.8, -2.6, 11.6, -5.8),
          go(9.6, 3.6, 9.2, -1.6), go(10.4, 10.4, 6.6, 0.2), go(11.2, 16.4, 5.0, -0.6), go(11.95, 19.6, 4.4, 1.6), go(12.65, 17.6, 4.7, 5.6), go(13.35, 11.8, 4.5, 6.6), go(14.05, 5.4, 2.4, 4.6), go(14.7, 1.2, 0, 2.6),
        ]),
        [off, last] = [3.95, 14.7],
        // The crown, for a head of size 1: a band, seven points, silk between
        // them, and a jewel on each.
        n = 7,
        rim = (a, h) => [Math.sin(a) * (1 + 0.2 * h), h, Math.cos(a) * (1 + 0.2 * h)],
        top = (a) => 0.3 + 0.78 * (1 - Math.abs(Math.sin((a * n) / 2)) ** 0.6),
        crown = group(kit.g, 0, 0, 0, true),
        wire = { core: 0.35, edge: 0.35, taper: 0, soft: 0, parent: crown, order: 4 },
        band = kit.stroke([0, 0.2].map((h) => ({ points: curve(72, (f) => rim(f * tau, h)), width: 0.055, colors: ['#ffa91f', '#ffe27a', '#ffa91f'] })), { ...wire, tip: 30 }),
        peaks = kit.stroke([{ points: curve(210, (f) => rim(f * tau, top(f * tau))), width: 0.06, colors: ['#ffa91f', '#ffe27a', '#ff9a3c', '#ffe27a', '#ffa91f'] }], { ...wire, tip: 40 }),
        silk = kit.stroke(Array.from({ length: n }, (_, i) => ({ points: curve(12, (f) => rim((i / n) * tau, f)), width: (f) => 0.44 * (1 - f) ** 0.75, colors: ['#ff4f9a', '#ff9a4c', '#ffe27a'] })), { core: 0, edge: 0.9, taper: 0, soft: 0, tip: 1000, shimmer: 0, parent: crown, order: 3 }),
        jewels = kit.thing((o) => {
          for (let i = 0; i < n; i++) {
            const [x, y, z] = rim((i / n) * tau, 1.12),
              [u, v, w] = rim(((i + 0.5) / n) * tau, 0.1);
            oval(o, { c: [['#ff2f86', '#ffb8d8'], ['#2fa8ff', '#d0f2ff'], ['#ffc21f', '#fff6c8']][i % 3], glow: 0.55, shine: 0.9 }, x, y, z, 0.09, 0.09, 0.09, 10);
            oval(o, { c: ['#ffd0e4', '#ffffff'], glow: 0.6, shine: 0.9 }, u, v, w, 0.05, 0.05, 0.05, 8);
          }
        }, crown),
        aureole = kit.disc(1, ['#ffd45c', '#ff8fb8'], { face: [0, 0, 1], core: 0, edge: 1, order: 1 }),
        // What her breath draws right now, on the line of the crown.
        pen = (s) => (s < 2 ? rim(tau * clamp((s - 1.15) / 0.85, 0, 1), 0.1) : rim(tau * clamp((s - 2) / 1.3, 0, 1), top(tau * clamp((s - 2) / 1.3, 0, 1)))),
        breath = [0, 1, 2].map((i) => kit.stroke(curve(26, (f) => { const a = f * 9 + (i * tau) / 3, r = 0.34 * Math.sin(pi * f) ** 0.7; return [f, Math.cos(a) * r, Math.sin(a) * r]; }), { width: (f) => 0.05 + 0.11 * Math.sin(pi * f), colors: [['#ffffff', '#ff8fc4', '#ffd76a'], ['#ffffff', '#ffd76a', '#ffb35c'], ['#ffffff', '#c89bff', '#ffd76a']][i], core: 0.35, edge: 0.7, taper: 0, soft: 0.1, tip: 1000, order: 3 })),
        dust = kit.spray(30, { colors: ['#ffd45c', '#ffffff', '#ff8fc4'], size: 0.3, spread: [0.15, 0.15, 0.15], scatter: [1.0, 1.0, 1.0], rate: 1.5, grow: [1.1, 0.3] }),
        // Three ribbons of light stay behind her and wind round the castle.
        ribbons = [0, 1, 2].map((i) => kit.trail((u) => { const [x, y, z] = way(u + off), a = u * 3.4 + (i * tau) / 3; return [x, y + 1.35 + 0.42 * Math.cos(a), z + 0.42 * Math.sin(a)]; }, last - off, { width: 0.2, colors: [['#ffb01f', '#ffd45c'], ['#ff4f9a', '#ff8fc4'], ['#ff8a3c', '#ffc46b']][i], core: 0.45, edge: 0.5, soft: 0.35 })),
        // Over the three towers.
        fires = [[-13.9, 12.6, -3.3, 6.9, '#ff5fa8', '#ffd0e4'], [-10.3, 14.9, -3.9, 7.55, '#ffc22e', '#fff3b8'], [-6.9, 13.1, -3.0, 8.2, '#5fc0ff', '#e0f6ff']].map(([x, y, z, t, a, b], i) => {
          const p = kit.motes(Array.from({ length: 64 }, (_, j) => { const u = 1 - (2 * j + 1) / 64, w = j * 2.4, h = Math.sqrt(1 - u * u), r = j % 3 ? 2.1 : 1.3; return [h * Math.cos(w) * r, u * r, h * Math.sin(w) * r, j % 3 ? a : b]; }), { size: 0.4, burst: 1.1, seed: i + 2, from: () => [0, 0, 0], order: 6 });
          p.mesh.position.set(...at(x, y, z));
          return { p, t };
        }),
        // Golden light runs along the walks from the castle to the bridge.
        lane = (list) => {
          let t = 0;
          const keys = list.map(([x, z], i) => { if (i) t += Math.hypot(x - list[i - 1][0], z - list[i - 1][1]); return [t, ...at(x, 0.11, z)]; }),
            p = track(keys);
          return curve(80, (f) => p(f * t));
        },
        lanes = kit.there ? [walks.main.slice(3), walks.garden].map((list, i) => kit.stroke(lane(list), { width: 0.34, face: [0, 1, 0], colors: i ? ['#ff8fb8', '#ffd45c', '#ffb35c'] : ['#ffb52e', '#ffe88a', '#ffb52e'], core: 0.3, edge: 0.8, taper: 0, soft: 0, tip: 16, shimmer: 0.35, order: 1 })) : [],
        // The bridge in lines of light, whether it is open or not.
        arch = (z, more) => curve(60, (f) => { const x = mix(20.4, 39.6, f); return at(x, deck(x) + more(f), z); }),
        rails = kit.there && [-1.86, 1.86].map((z) => kit.stroke([{ points: arch(z, () => 0.62), width: 0.075 }, { points: arch(z, (f) => 0.55 - 0.3 * Math.abs(Math.sin(f * pi * 12))), width: 0.05 }], { colors: ['#ffc22e', '#ffe88a', '#ff9fc8', '#c8a0ff'], core: 0.45, edge: 0.5, taper: 0, soft: 0, fade: 1, tip: 16, shimmer: 0.2, order: 4 })),
        // The water turns to gold: beside the grotto, and where it leaves the island.
        gild = kit.there && kit.stroke([...[-1, 0, 1].map((i) => ({ points: curve(20, (f) => at(16.85 + 0.22 * i - 0.25 * f, 2.62 * (1 - f ** 1.6) + 0.05, 8.5 + 0.4 * f)), width: 0.17 })), ...[-1, 0, 1].map((i) => ({ points: curve(20, (f) => at(14.97 + (0.26 + 0.1 * f) * i, 0.1 - 5.2 * f ** 1.4, 14.3 + 0.5 * f)), width: 0.26 }))], { colors: ['#ffd23f', '#ffa51f', '#ffd23f'], core: 0.35, edge: 0.7, taper: 0, soft: 0.06, fade: 1, tip: 1000, shimmer: 0.12, order: 5 }),
        glitter = kit.there && kit.spray(26, { colors: ['#ffd45c', '#ffffff', '#ffb35c'], size: 0.28, spread: [0.6, 0.9, 0.5], dir: [-0.2, -0.9, 0.3], scatter: [0.4, 0.5, 0.4], rate: 0.9, grow: [1.1, 0.4] }),
        // The end of the crown.
        sparks = kit.motes(Array.from({ length: 150 }, (_, i) => { const a = i * 2.399963, h = i % 5 ? top(a) : 0.1, [x, y, z] = rim(a, h); return [x * 2.5, y * 2.5, z * 2.5, ['#ffab00', '#ffd23f', '#ff8f1c', '#ff4f9a', '#ffc22e'][i % 5]]; }), { heart: [0, -1.2, 0], burst: 2.7, size: 0.44, seed: 3, from: (f, p) => p.slice(0, 3), order: 6 }),
        shower = kit.spray(60, { colors: ['#ffd45c', '#ffffff', '#ff9ac8', '#ffe9a0'], size: 0.27, spread: [4.4, 1.0, 1.4], dir: [0, -2.6, 0], scatter: [0.4, 0.6, 0.3], wobble: 0.16, rate: 0.33, once: true, grow: [1.1, 0.6] }),
        rings = [0, 1, 2].map((i) => kit.ring([['#ffc22e', '#fff3b8'], ['#ff8fc4', '#ffffff'], ['#ffc22e', '#fff3b8']][i], { width: 0.14 })),
        lips = kit.lips(),
        blowing = (s) => span(s, 0.95, 1.15, 3.2, 3.45),
        [mouth, tip, head] = [vec(0, 0, 0), vec(0, 0, 0), vec(0, 0, 0)],
        [sinks, crowned, grows, breaks] = [14.8, 16.0, 16.75, 17.2],
        look = track([[0.3, 0.2, 2.0, 0.2], [1.6, 0, 5.4, 0], [3.7, 0, 5.8, 0], [4.8, -3.4, 5.0, -0.6], [6.2, -11.0, 7.2, -4.5], [7.4, -11.6, 9.0, -5.5], [8.6, -7.0, 9.2, -5.0], [9.8, 1.6, 7.0, -2.0], [11.0, 13.0, 4.0, 0], [12.0, 17.6, 2.6, 1.2], [13.0, 14.0, 2.6, 3.0], [14.2, 3.4, 3.0, 0.8], [15.0, 0, 3.4, 0], [17.0, 0, 3.7, 0], [18.2, 0, 3.5, 0], [19.8, 0.2, 2.0, 0.2]]),
        dusk = line([0.7, 0, 2.0, 0.62, 14.6, 0.52, 16.0, 0.18, 17.4, 0.3, 19.6, 0]),
        lens = line([0.4, 0.36, 1.8, 0.2, 8.6, 0.2, 10.6, 0.34, 13.4, 0.36, 15, 0.24, 18.2, 0.24, 19.8, 0.36]),
        far = line([6.0, 0, 8.2, 11, 10.2, 23, 12.4, 41, 14, 46]),
        zoom = line([0.2, 8.6, 1.6, 11, 4.4, 11.4, 6.2, 15.5, 8.8, 15.5, 10.6, 14, 12.6, 14, 15, 9.6, 17.0, 10.4, 18.2, 10.4, 20, 8.6]);
      return {
        lead(s) {
          const [x, y, z] = way(s);
          return { x, y, z, along: s > off + 0.1 && s < last - 0.35, fly: s > off && s < last - 0.05, walk: 0 };
        },
        act(s) {
          const up = span(s, off, off + 0.5, last - 0.55, last - 0.05),
            { lean, roll } = glide(way, clamp(s, off + 0.15, last - 0.15)),
            blow = span(s, 0.7, 1.1, 3.2, 3.6),
            queen = span(s, crowned - 0.2, crowned + 0.2, breaks + 0.05, breaks + 0.5),
            bow = arc(s, last + 0.15, crowned + 0.05) + span(s, 17.7, 18.2, 18.8, 19.4);
          return {
            nod: -0.35 * span(s, 0.1, 0.4, 0.7, 1.0) - 0.95 * blow + 0.08 * up - 0.34 * queen + 0.6 * bow,
            look: 0.16 * Math.sin((s - 1.15) * 3.2) * blow + 0.14 * Math.sin(s * 1.7) * up,
            lean: up * lean - 0.16 * blow - 0.1 * queen,
            roll: up * roll,
            squash: 0.1 * arc(s, 0.4, 1.0) + 0.14 * arc(s, off - 0.4, off + 0.05) + 0.14 * arc(s, last - 0.05, last + 0.4),
            spread: 0.55 * blow + queen + 0.75 * bow,
            raise: 0.8 * queen,
            wag: 0.5 * queen + 0.4 * span(s, 18.9, 19.2, 20, 20.4),
            shine: span(s, 1, 1.6, 19, 20.4),
            joy: span(s, 3.5, 3.6, 4.0, 4.15) + span(s, crowned + 0.05, crowned + 0.2, breaks + 0.4, breaks + 0.55) + span(s, 19.0, 19.15, 20.1, 20.3),
          };
        },
        dress(s, k) {
          lips(0.5 * k * blowing(s));
          curtsy(kit, k * (arc(s, last + 0.15, crowned + 0.05) + span(s, 17.7, 18.2, 18.8, 19.4)));
          parts.tail.rotation.z += k * (0.12 * Math.sin(s * 2.2) - 0.25) * span(s, off, off + 0.5, last - 0.6, last);
        },
        light(s, k) {
          // The crown: above the island, on her head, and round her at last.
          const high = [0, 8.9 + 0.12 * Math.sin(s * 1.6), -1.2],
            sunk = step(s, sinks, crowned),
            risen = step(s, grows, breaks),
            size = mix(mix(2.75, 0.62, sunk), 2.5, risen),
            alive = Number(s < breaks);
          kit.on(kit.pet.head, 0, 0.3, 0, head);
          crown.position.set(mix(mix(high[0], head.x, sunk), 0, risen), mix(mix(high[1], head.y, sunk), 5.0, risen), mix(mix(high[2], head.z, sunk), 0, risen));
          crown.rotation.set(0.12 * (1 - sunk), 0.35 * Math.max(0, s - 3.3) - 0.2, 0);
          crown.scale.setScalar(size);
          band.set(k * alive * Number(s > 1.15), 0, clamp((s - 1.15) / 0.85, 0, 1));
          peaks.set(k * alive * Number(s > 2), 0, clamp((s - 2) / 1.3, 0, 1));
          silk.set(k * alive * 0.8 * step(s, 2.9, 3.7));
          jewels.fade(k * alive * step(s, 2.9, 3.4));
          aureole.mesh.position.set(crown.position.x, crown.position.y + size * 0.5, crown.position.z - 1.2);
          aureole.mesh.scale.setScalar(size * 1.9);
          aureole.set(k * alive * 0.42 * step(s, 2.6, 3.6) * (0.9 + 0.1 * Math.sin(s * 3)));
          // Her breath reaches it.
          if (s < 3.6) {
            kit.mouth(mouth);
            tip.set(...pen(s));
            crown.updateWorldMatrix(true, false);
            crown.localToWorld(tip).sub(kit.g.position);
            for (const { mesh } of breath) kit.aim(mesh, mouth, tip);
            dust.mesh.position.copy(tip);
          }
          breath.forEach((q) => q.set(k * blowing(s), 0, clamp((s - 0.95) / 0.3, 0, 1)));
          dust.set(s, k * span(s, 1.1, 1.3, 3.2, 3.5));
          ribbons.forEach((q) => q.set(k * span(s, off + 0.1, off + 0.6, last - 0.2, last + 0.9), s - off - 0.12, 3.3));
          for (const { p, t } of fires) { const u = s - t; p.set(k * Number(u > 0), 1.4 * (1 - (1 - clamp(u / 0.7, 0, 1)) ** 2) * 0.9, clamp((u - 0.45) / 1.6, 0, 1)); }
          // The wave: the castle first, then the garden, the fall and the bridge.
          const lit = span(s, 6.0, 7.0, 17.6, 19.8);
          kit.wave(k * lit, { ...((p) => ({ x: p[0], z: p[2] }))(at(-10.4, 0, -4)), r: far(s), full: true, breadth: 3.4, color: '#ffc63a', gleam: 0.48, push: 0, lift: 3.5 });
          lanes.forEach((q, i) => q.set(k * 0.85 * span(s, 8.2, 8.8, 17.6, 19.4), 0, ease(clamp((s - 8.3 - 0.35 * i) / 3.4, 0, 1))));
          if (rails) {
            rails.forEach((q) => q.set(k * span(s, 11.0, 11.4, 14.2, 15.4), 0, ease(clamp((s - 11.0) / 1.9, 0, 1))));
            gild.set(k * span(s, 11.2, 12.2, 14.4, 15.6));
            glitter.mesh.position.set(...at(16.75, 1.2, 8.7));
            glitter.set(s, k * span(s, 11.2, 12.0, 14.4, 15.4));
          }
          sparks.mesh.position.set(0, 5.0, 0);
          sparks.mesh.rotation.y = crown.rotation.y;
          sparks.set(k * Number(s >= breaks - 0.02), 1, clamp((s - breaks) / 2.4, 0, 1));
          shower.mesh.position.set(0, 7.4, 0);
          shower.set(s - breaks - 0.3, k * Number(s > breaks + 0.3));
          rings.forEach((ring, i) => { const u = clamp((s - [last, crowned + 0.05, breaks][i]) / 1.2, 0, 1); ring.set(k * (u > 0 ? (1 - u) ** 0.8 : 0), 0.5 + [2.4, 2.4, 5.6][i] * u ** 0.65); });
          kit.sky(k * dusk(s), evening);
        },
        view(s) {
          const [x, y, z] = look(s),
            wide = zoom(s);
          return { x, y, z, wide, high: Math.max(8.4, wide * 1.04 + 1.4), tilt: lens(s) };
        },
      };
    },
  },
};
