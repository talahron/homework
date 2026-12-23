import { batch, blend, box, clamp, cone, diamond, group, halo, lathe, leaf, lit, oval, pi, prism, relief, ring, spark, tube } from './shape.js';
import { crescent, heart, starShape } from './grove.js';
import { rig } from './rig.js';
import { west, east, span, deck, side } from './route.js';

const gold = { c: ['#d9944a', '#ffeaa0'], shine: 0.5 };
// The half of a girl whose reading has reached the entrance (reading 16) gets
// openwork under its garland: golden scrolls with hearts and leaves on the
// mountain side, little orbits with stars and crescents on the space side.
function openwork(slab, space, i, d, stride) {
  const z = 1.864 * d,
    bright = space ? ['#8ff2ff', '#ffe9a6', '#ffb3e6'] : ['#ff8fb0', '#ffd27a', '#ff9f86'],
    c = bright[i % 3];
  if (i % 2) {
    // Between the large motifs: a sprig, or a planet on its stem.
    if (space) {
      tube(slab, { c: ['#8c9ae6', '#f0f5ff'], shine: 0.5 }, 0.014, [[0, 0.06, z], [0.03, 0.2, z], [0, 0.32, z]], 3, 4);
      oval(slab, { c: [c, '#ffffff'], glow: 0.45 }, 0, 0.34, z, 0.075, 0.075, 0.05, 8);
      ring(slab, gold, 0, 0.34, z, 0.12, 0.011, 0.42, false, 3, 14).rotation.z = 0.4;
    } else {
      tube(slab, gold, 0.014, [[0, 0.05, z], [0.03, 0.2, z], [0, 0.36, z]], 3, 4);
      for (const k of [-1, 1]) for (const y of [0.13, 0.24]) leaf(slab, { c: ['#4d9f7a', '#c6ee9c'] }, [0, y, z], [k * 0.17, y + 0.11, z + 0.02 * d], 0.04, { steps: 2, single: true, face: [0, 0, d] });
      oval(slab, { c: [c, '#fff4e0'], glow: 0.3 }, 0, 0.4, z, 0.06, 0.06, 0.05, 7);
    }
    return;
  }
  if (space) {
    ring(slab, { c: ['#8c9ae6', '#f3f7ff'], shine: 0.5 }, 0, 0.26, z, 0.2, 0.017, 1, false, 4, 18);
    if (i % 4) relief(slab, { c: ['#e0b85a', '#fff6cf'], glow: 0.45 }, 0, 0.3, z - 0.02, crescent(0.12, 0.5), 0.04, 0.006, 1);
    else relief(slab, lit(c, 0.7), 0, 0.26, z - 0.02, starShape(0.14), 0.04, 0.008, 1);
  } else {
    for (const k of [-1, 1]) tube(slab, gold, 0.018, [[k * 0.04, 0.05, z], [k * 0.3, 0.14, z], [k * 0.29, 0.37, z], [k * 0.13, 0.4, z], [k * 0.1, 0.29, z]], 9, 4);
    relief(slab, { c: [c, '#fff0dc'], glow: 0.35 }, 0, 0.2, z - 0.02, heart(0.095), 0.04, 0.008, 3);
  }
  // A slim handrail joins the motifs.
  box(slab, space ? { c: ['#8c9ae6', '#f3f7ff'], shine: 0.4 } : gold, 0, 0.475, z, stride * 2 + 0.02, 0.028, 0.034, 0.01);
}
function lantern(post, h, space) {
  lathe(post, gold, [[0.05, h - 0.02], [0.17, h + 0.03], [0.14, h + 0.08]], 8);
  oval(post, { c: space ? ['#5f6fc8', '#a9c4f6'] : ['#a8748a', '#f0c4b0'], glow: 0.15 }, 0, h + 0.23, 0, 0.11, 0.16, 0.11, 8);
  for (let i = 0; i < 4; i++) cone(post, gold, Math.cos((i + 0.5) * pi / 2) * 0.135, h + 0.23, Math.sin((i + 0.5) * pi / 2) * 0.135, 0.012, 0.012, 0.34, 4);
  lathe(post, gold, [[0.19, h + 0.38], [0.16, h + 0.44], [0.05, h + 0.55], [0.018, h + 0.66]], 8);
  if (space) relief(post, { c: ['#e0b85a', '#fff6cf'], glow: 0.4 }, 0, h + 0.79, -0.02, crescent(0.12, 0.5), 0.045, 0.008, 1);
  else relief(post, { c: ['#ef7f9c', '#ffd0b8'], glow: 0.3 }, 0, h + 0.76, -0.02, heart(0.1), 0.045, 0.008, 3);
}

// Every board follows the same arc as the walkable surface. Build successive
// spans in place so there is no cut, hidden teleport or second camera. `gates`
// says whose half has the new rails; boards, width and arc are always the same.
export function buildBridge(scene, from, reduced, meshes, gates = {}) {
  const root = group(scene),
    sections = [],
    stars = [],
    flames = {};
  const n = 24,
    stride = span / n;
  // From alpine gold through rose to nebula blue, joining the two worlds.
  const bow = ['#ffcf8a', '#ffab9b', '#ff9cc6', '#d99cf0', '#a9a2fb', '#86bdf8', '#7fe3e6'];
  const colorAt = (f) => {
    const x = f * (bow.length - 1),
      i = Math.min(bow.length - 2, Math.floor(x));
    return blend(bow[i], bow[i + 1], x - i);
  };
  const beam = ['#4d3b86', '#8a73c8'],
    pearl = ['#c9b9f0', '#ffffff'];
  for (let i = 0; i < n; i++) {
    const x = west + (i + 0.5) * stride,
      y = deck(x);
    const joint = group(root, x, y, 0, true),
      slab = group(joint);
    const start = x - stride / 2,
      end = x + stride / 2;
    slab.rotation.z = Math.atan2(deck(end) - deck(start), stride);
    const half = side(x),
      fine = gates[half],
      space = half === 'beginner';
    const c = colorAt(i / (n - 1));
    box(slab, beam, 0, -0.18, 0, stride + 0.02, 0.3, 3.97, 0.065);
    box(slab, { c: [blend(c, '#6a3f9a', 0.3), blend(c, '#ffffff', 0.22)], glow: 0.3, shine: 0.25 }, 0, -0.064, 0, stride - 0.04, 0.135, 3.84, 0.045);
    for (const d of [-1, 1]) {
      box(slab, beam, 0, -0.324, 1.8 * d, stride + 0.025, 0.394, 0.29, 0.04);
      box(slab, gold, 0, -0.265, 1.974 * d, stride + 0.016, 0.086, 0.063, 0.021);
      // Scallops under the edge, a light line along the walkway.
      oval(slab, pearl, 0, -0.5, 1.9 * d, stride * 0.42, 0.16, 0.05, 8);
      box(slab, lit('#e6fffb', 0.85), 0, 0.02, 1.49 * d, stride + 0.01, 0.03, 0.06, 0);
      box(slab, gold, 0, 0.032, 1.82 * d, stride + 0.018, 0.085, 0.159, 0.02);
      if (fine) openwork(slab, space, i, d, stride);
      if (i % 4 === 0) {
        const rail = [];
        for (let k = 0; k <= 10; k++) {
          const u = k / 10,
            a = start + u * stride * 4;
          rail.push([a - x, deck(a) - y + 0.773 - 0.263 * Math.sin(pi * u), 1.864 * d]);
        }
        tube(joint, gold, 0.035, rail, 12, 5);
        // Little lanterns hang from the garland.
        for (const k of [2, 4, 6, 8]) {
          const [rx, ry, rz] = rail[k],
            tone = colorAt((i + k * 0.4) / n);
          diamond(joint, { c: [tone, blend(tone, '#ffffff', 0.6)], glow: 0.8 }, rx, ry - 0.13, rz, 0.06, 0.11, 0.06);
        }
      }
    }
    // An inlaid star on every fourth board, a small gem on the others.
    if (i % 4 === 1)
      for (const a of [0, pi / 2, pi / 4, -pi / 4]) {
        const ray = diamond(slab, lit('#fff6d0', 0.8), 0, 0.012, 0, a % (pi / 2) ? 0.07 : 0.1, 0.018, a % (pi / 2) ? 0.36 : 0.62);
        ray.rotation.y = a;
      }
    else diamond(slab, lit('#fff6d0', 0.7), 0, 0.012, 0, 0.16, 0.016, 0.24);
    if (i % 4 === 0 || i === n - 1) {
      const sx = i === n - 1 ? east : start;
      for (const d of [-1, 1]) {
        const post = group(joint, sx - x, deck(sx) - y, d * 1.864);
        const tall = sx === west || sx === east;
        const h = tall ? 1.3 : 0.755,
          tone = tall ? '#ffd47a' : colorAt((sx - west) / span);
        cone(post, beam, 0, h * 0.5, 0, 0.077, 0.132, h, 8);
        for (const yy of [0.12, h - 0.08]) cone(post, gold, 0, yy, 0, 0.15, 0.153, 0.1, 8);
        if (gates[side(sx)] && !tall) {
          // A lantern takes the place of the crystal. Its flame is lit together
          // with the ones at the entrance.
          const outer = side(sx),
            f = (flames[outer] ??= group(root, 0, 0, 0, true));
          lantern(post, h, outer === 'beginner');
          oval(f, lit(outer === 'beginner' ? '#bff6ff' : '#fff0b0'), sx, deck(sx) + h + 0.23, d * 1.864, 0.125, 0.175, 0.125, 8);
          halo(f, outer === 'beginner' ? '#9fefff' : '#ffd98a', sx, deck(sx) + h + 0.23, d * 1.864 + 0.1, 2.1, 0.66);
          halo(f, outer === 'beginner' ? '#9fefff' : '#ffd98a', sx, deck(sx) + 0.15, d * 1.1, 2.4, 0.22);
          continue;
        }
        const s = tall ? 1.35 : 1;
        prism(post, { c: [tone, blend(tone, '#ffffff', 0.7)], glow: 0.7, shine: 0.5 }, [0, h, 0], [0, h + 0.44 * s, 0], 0.13 * s);
        prism(post, { c: [tone, blend(tone, '#ffffff', 0.5)], glow: 0.6 }, [0.06, h - 0.02, 0.04], [0.17 * s, h + 0.24 * s, 0.08], 0.07 * s, 5);
        halo(post, tone, 0, h + 0.2, 0.1, tall ? 2 : 1.2, tall ? 0.6 : 0.45);
        if (tall) {
          const star = spark(post, 0, h + 0.86, 0, 0.17);
          star.userData.live = true;
          stars.push({ s: star, h, x: sx });
        }
      }
    }
    batch(joint, 'bridge');
    joint.traverse((m) => {
      if (m.userData.baked) meshes.push(m);
    });
    sections.push({ joint, y });
  }
  // A soft pool of light marks each landing, without adding garden unlocks.
  for (const x of [west, east]) halo(root, '#ffd9a0', x, 0.143, 0, 4.4, 0.34);
  batch(root, 'bridge');
  rig(root, [root], 2);
  // `glow` holds how brightly the entrance of each side burns, from 0 to 1.
  function draw(t, progress, glow = {}) {
    for (const [id, f] of Object.entries(flames)) {
      const k = progress < 1 ? 0 : clamp(((glow[id] ?? 0) - 0.4) / 0.6, 0, 1);
      f.visible = k > 0.02;
      f.position.y = reduced ? 0 : 0.012 * Math.sin(t * 7) - 0.1 * (1 - k);
    }
    for (let i = 0; i < n; i++) {
      const { joint, y } = sections[i];
      const f = from === 'advanced' ? i : n - 1 - i;
      const u = clamp(((reduced ? 1 : progress) - (0.69 * f) / (n - 1)) / 0.31, 0, 1);
      joint.visible = u > 0;
      joint.position.y = y - (1 - u) ** 2 * 1.63;
      joint.scale.z = 0.06 + 0.94 * u * (2 - u);
    }
    for (const { s, h, x } of stars) {
      const f = reduced ? 0 : Math.sin(t * 2.4 + x);
      s.position.y = h + 0.86 + 0.087 * f;
      s.scale.setScalar(1 + 0.23 * f);
    }
  }
  return Object.assign(draw, { root });
}
