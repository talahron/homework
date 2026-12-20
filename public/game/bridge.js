import { batch, box, cone, diamond, glow, group, spark, tube, clamp, pi } from './shape.js';
import { west, east, span, deck } from './route.js';

// Every board follows the same arc as the walkable surface. Build successive
// spans in place so there is no cut, hidden teleport or second camera.
export function buildBridge(scene, from, reduced, meshes) {
  const root = group(scene),
    sections = [],
    stars = [];
  const n = 24,
    stride = span / n;
  const rose = ['#f0baa8', '#e0acc4', '#bcabe0', '#96b6db', '#88d8d6'];
  const colorAt = (f) => rose[Math.min(4, Math.floor(f * 5))];
  const gold = '#ffd78a',
    edge = '#776293',
    mint = '#cdf9ec';
  for (let i = 0; i < n; i++) {
    const x = west + (i + 0.5) * stride,
      y = deck(x);
    const joint = group(root, x, y, 0, true),
      slab = group(joint);
    const start = x - stride / 2,
      end = x + stride / 2;
    slab.rotation.z = Math.atan2(deck(end) - deck(start), stride);
    const c = colorAt(i / n);
    box(slab, edge, 0, -0.18, 0, stride + 0.02, 0.3, 3.97, 0.065);
    box(slab, c, 0, -0.064, 0, stride - 0.034, 0.135, 3.84, 0.06);
    for (const d of [-1, 1]) {
      box(slab, '#524970', 0, -0.324, 1.8 * d, stride + 0.025, 0.394, 0.29, 0.04);
      box(slab, gold, 0, -0.265, 1.974 * d, stride + 0.016, 0.086, 0.063, 0.021);
      box(slab, mint, 0, 0.024, 1.49 * d, stride + 0.01, 0.033, 0.076, 0.014);
      box(slab, gold, 0, 0.032, 1.82 * d, stride + 0.018, 0.085, 0.159, 0.02);
      if (i % 4 === 0) {
        const rail = [];
        for (let k = 0; k <= 10; k++) {
          const u = k / 10,
            a = start + u * stride * 4;
          rail.push([a - x, deck(a) - y + 0.773 - 0.263 * Math.sin(pi * u), 1.864 * d]);
        }
        tube(joint, gold, 0.037, rail, 14);
      }
    }
    diamond(slab, '#fff0cb', 0, 0.02, 0, 0.214, 0.029, i % 4 === 1 ? 0.649 : 0.298);
    if (i % 4 === 1) diamond(slab, gold, 0, 0.032, 0, 0.343, 0.037, 0.163);
    if (i % 4 === 0 || i === n - 1) {
      const sx = i === n - 1 ? east : start;
      for (const d of [-1, 1]) {
        const post = group(joint, sx - x, deck(sx) - y, d * 1.864);
        const tall = sx === west || sx === east;
        const h = tall ? 1.3 : 0.755;
        cone(post, '#685487', 0, h * 0.5, 0, 0.077, 0.132, h, 8);
        for (const yy of [0.12, h - 0.08]) cone(post, gold, 0, yy, 0, 0.15, 0.153, 0.133, 8);
        diamond(post, tall ? '#fff5bc' : '#e8ffff', 0, h + 0.18, 0, 0.153, 0.274, 0.153);
        glow(post, tall ? '#ffdb7a' : '#93fff7', 0, h + 0.171, 0, tall ? 1.22 : 0.572, tall ? 0.72 : 0.39);
        if (tall) {
          const s = spark(post, 0, h + 0.58, 0, 0.132);
          stars.push({ s, h, x: sx });
        }
      }
    }
    batch(joint);
    joint.traverse((m) => {
      if (m.isMesh) meshes.push(m);
    });
    sections.push({ joint, y });
  }
  // A soft pool of light marks each landing, without adding garden unlocks.
  for (const x of [west, east]) glow(root, '#ffdaae', x, 0.143, 0, 3.45, 0.34);
  return (t, progress) => {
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
      s.position.y = h + 0.583 + 0.087 * f;
      s.scale.setScalar(1 + 0.23 * f);
    }
  };
}
