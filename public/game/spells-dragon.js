import { arc, curve, ease, mix, span, step, track } from './lightwork.js';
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
        hearts = kit.spray(7, { shape: 'heart', colors: ['#ff8fc4', '#ffc2df', '#ffb36b'], size: 0.15, dir: [-1.1, 1.3, 0.4], scatter: [0.35, 0.25, 0.2], wobble: 0.08, rate: 0.42, once: true, grow: [0.6, 1.15] }),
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
          hearts.mesh.position.copy(at);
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
};
