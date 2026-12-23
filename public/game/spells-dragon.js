import { arc, curve, ease, figures, mix, place, slant, span, step, track } from './lightwork.js';
import { clamp, pi, tau } from './shape.js';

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
          kit.wave(k * arc(s, 8.36, 9.7), { r: 7 * step(s, 8.36, 9.7), push: 0.6, color: '#ffc4e6', gleam: 0.4, breadth: 1.6 });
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
          kit.wave(k * span(s, 3.4, 3.6, 5.5, 6.4), { r, push: 1.15, color: '#ffd9ef', gleam: 0.4, breadth: 2.6 });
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
    still: 2.6,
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
          if (last) kit.wave(k * 0.8 * arc(s, last, last + 1.1), { x: way(last)[0], z: way(last)[2], r: 7 * step(s, last, last + 1.1), push: 0.5, color: '#fff0c8', gleam: 0.35, breadth: 1.6 });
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
};
