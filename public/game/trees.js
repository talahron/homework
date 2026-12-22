import { blend, cone, diamond, dice, halo, leaf, lit, oval, pi, prism, relief, sweep, tau } from './shape.js';

// Richer trees for reading 13. Each keeps the place, the action and the scale
// of the fir it grew from, but has a silhouette and a season of its own.
const bark = { advanced: ['#7d5560', '#c99a80'], beginner: ['#5f4c9c', '#a58fd8'] };
const seasons = {
  advanced: {
    blossom: { leaf: ['#e58bb4', '#ffe3ee'], under: '#b8648f', dot: ['#ffffff', '#ffd1e2'], eye: '#ffd36b' },
    autumn: { leaf: ['#e07a3f', '#ffd66f'], under: '#a94b3c', dot: ['#fff0b0', '#ff9d6b'], eye: '#c8502f' },
    frost: { leaf: ['#5f9fb8', '#e9fbff'], under: '#4a7d9c', dot: ['#ffffff', '#cdf4ff'], eye: '#ffe08a' },
  },
  beginner: {
    blossom: { leaf: ['#b072e0', '#ffd7f6'], under: '#7a49b8', dot: ['#ffffff', '#ffc2f0'], eye: '#ffe08a' },
    autumn: { leaf: ['#d0609f', '#ffc98f'], under: '#8c3f86', dot: ['#ffe9b0', '#ff9fc0'], eye: '#a03f80' },
    frost: { leaf: ['#5f74d0', '#dcf6ff'], under: '#4653a8', dot: ['#ffffff', '#b9f3ff'], eye: '#bff6ff' },
  },
};
// A five-petalled blossom lying on the crown, facing outwards.
function sprig(g, x, y, z, s, tone, eye) {
  const n = Math.hypot(x, y * 0.4, z) || 1,
    face = [x / n, 0.35, z / n + 0.45];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * tau;
    leaf(g, { c: [tone[1], tone[0]], glow: 0.35, sway: 0.05 }, [x, y, z], [x + Math.cos(a) * s, y + Math.sin(a) * s, z + 0.03], s * 0.42, { steps: 2, single: true, shape: 1.6, blunt: 0.4, face });
  }
  diamond(g, { c: eye, glow: 0.6, sway: 0.05 }, x, y, z + 0.035, s * 0.26, s * 0.26, s * 0.2);
}
export function seasonTree(g, space, kind) {
  const theme = space ? 'beginner' : 'advanced',
    look = seasons[theme][kind],
    random = dice(kind.length * 7 + (space ? 3 : 0));
  const crown = (x, y, z, w, h, d) => oval(g, { c: [blend(look.leaf[0], look.under, 0.35), look.leaf[1]], sway: 0.035, glow: 0.12 }, x, y, z, w, h, d, 11);
  if (kind === 'frost') {
    // A tall slim fir of overlapping boughs with snowy tips and icicles.
    cone(g, bark[theme], 0, 0.35, 0, 0.12, 0.2, 0.8, 8);
    for (let k = 0; k < 6; k++) {
      const r = 1.06 - k * 0.165,
        y = 0.55 + k * 0.52,
        n = 11 - k;
      for (let i = 0; i < n; i++) {
        const a = ((i + (k % 2) * 0.5) / n) * tau,
          x = Math.cos(a),
          z = Math.sin(a);
        leaf(g, { c: [look.under, i % 3 ? look.leaf[1] : '#ffffff'], sway: 0.035, glow: 0.14 }, [x * 0.05, y + 0.52, z * 0.05], [x * r, y - 0.06, z * r], 0.27 - k * 0.022, { bow: [x * 0.1, 0.16, z * 0.1], face: [x * 0.6, 1, z * 0.6], steps: 3, shape: 1.25, cup: 0.5 });
      }
      for (let i = 0; i < 3; i++) {
        const a = ((i + k * 0.37) / 3) * tau + 0.5;
        prism(g, { c: ['#8fd4f0', '#ffffff'], glow: 0.5 }, [Math.cos(a) * r * 0.86, y - 0.02, Math.sin(a) * r * 0.86], [Math.cos(a) * r * 0.86, y - 0.26, Math.sin(a) * r * 0.86], 0.04, 4);
      }
    }
    oval(g, look.leaf[1], 0, 3.62, 0, 0.09, 0.32, 0.09, 8);
    halo(g, '#dff8ff', 0, 2, 0.4, 2.6, 0.16);
    return;
  }
  const wide = kind === 'autumn';
  // A leaning trunk that divides under the crown.
  sweep(g, bark[theme], wide ? [[-0.1, -0.03, 0], [0.05, 0.6, 0.02], [0.25, 1.15, 0], [0.1, 1.7, 0]] : [[0.05, -0.03, 0], [-0.06, 0.6, 0.03], [0.08, 1.2, 0], [0, 1.9, 0]], [0.24, 0.15, 0.12, 0.06], 8, 3);
  for (const d of [-1, 1]) sweep(g, bark[theme], [[wide ? 0.12 : 0, 0.95, 0], [d * 0.36, 1.35, 0.06], [d * (wide ? 0.8 : 0.6), 1.72, 0.05]], [0.09, 0.065, 0.03], 6, 2);
  const clumps = wide
    ? [[-0.86, 1.72, 0.05, 0.72, 0.36, 0.6], [0.88, 1.85, 0, 0.74, 0.38, 0.6], [0.02, 2.02, 0.16, 0.92, 0.42, 0.74], [-0.42, 2.46, -0.05, 0.7, 0.36, 0.58], [0.5, 2.58, 0, 0.62, 0.34, 0.54], [0.06, 2.94, 0, 0.46, 0.3, 0.42]]
    : [[-0.62, 1.78, 0.1, 0.62, 0.52, 0.56], [0.64, 1.74, 0.1, 0.62, 0.52, 0.56], [0, 1.66, 0.36, 0.6, 0.46, 0.5], [0.02, 2.2, 0, 0.82, 0.62, 0.7], [-0.4, 2.62, 0, 0.5, 0.42, 0.46], [0.38, 2.7, -0.05, 0.52, 0.42, 0.46]];
  for (const c of clumps) crown(...c);
  const count = wide ? 20 : 17;
  for (let i = 0; i < count; i++) {
    const [x, y, z, w, h, d] = clumps[i % clumps.length],
      a = random() * pi + pi * 0.02,
      b = (random() - 0.35) * 1.2;
    const px = x + Math.cos(a) * w * Math.cos(b),
      py = y + Math.sin(b) * h,
      pz = z + Math.sin(a) * d * Math.cos(b);
    if (wide)
      leaf(g, { c: [look.under, look.dot[i % 2]], glow: 0.25, sway: 0.05 }, [px, py, pz], [px + (random() - 0.5) * 0.3, py - 0.2, pz + 0.12], 0.1, { steps: 2, single: true, face: [0, 0.4, 1] });
    else sprig(g, px, py, pz, 0.13 + random() * 0.05, look.dot, look.eye);
  }
  // A few fallen petals or leaves at its foot.
  for (let i = 0; i < 7; i++) {
    const a = random() * tau,
      r = 0.5 + random() * 0.65;
    leaf(g, { c: look.leaf, glow: 0.2 }, [Math.cos(a) * r, 0.03, Math.sin(a) * r * 0.8], [Math.cos(a) * r + 0.14, 0.035, Math.sin(a) * r * 0.8 + 0.06], 0.06, { steps: 2, single: true, face: [0, 1, 0] });
  }
}
// One fruit: a heart of gold for the mountains, a cut star for space.
export function fruit(g, space, x, y, z, s) {
  if (space) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * tau + pi / 2;
      prism(g, { c: ['#ffb6ef', '#fffbe0'], glow: 0.75 }, [x, y, z], [x + Math.cos(a) * s, y + Math.sin(a) * s, z], s * 0.42, 4);
    }
    oval(g, lit('#fff6c8'), x, y, z + s * 0.24, s * 0.24, s * 0.24, s * 0.14, 6);
    halo(g, '#ffd6f4', x, y, z + 0.1, s * 5.4, 0.5);
  } else {
    relief(
      g,
      { c: ['#e8556f', '#ffc36b'], glow: 0.45, shine: 0.6 },
      x,
      y,
      z - s * 0.2,
      [[0, -s], [-s * 1.5, s * 0.15, -s * 0.72, s * 0.72], [-s * 0.2, s * 0.98, 0, s * 0.42], [s * 0.2, s * 0.98, s * 0.72, s * 0.72], [s * 1.5, s * 0.15, 0, -s]],
      s * 0.55,
      s * 0.16,
      4,
    );
    leaf(g, { c: ['#3f9a6c', '#b9ea8f'], glow: 0.2 }, [x, y + s * 0.5, z], [x + s * 0.8, y + s * 1.15, z + 0.04], s * 0.36, { steps: 2, single: true });
    halo(g, '#ffd08a', x, y, z + 0.1, s * 5, 0.42);
  }
}
// The tree of reading 13. The trunk stays still; the crown shakes on its own.
export const boughs = [[-0.95, 2.05, 0.42], [-0.35, 1.72, 0.72], [0.42, 1.8, 0.7], [1.02, 2.12, 0.35], [-0.55, 2.68, 0.5], [0.52, 2.78, 0.46]];
export function wonderTrunk(g, space) {
  const tone = space ? ['#6a55b8', '#d4c4ff'] : ['#8a5f4a', '#e0b27c'];
  sweep(g, tone, [[-0.12, -0.04, 0], [0.12, 0.45, 0.04], [-0.1, 0.95, 0.02], [0.05, 1.6, 0]], [0.36, 0.2, 0.17, 0.12], 9, 4);
  for (const [a, r] of [[0.4, 0.75], [1.5, 0.6], [2.7, 0.78], [4.2, 0.6], [5.3, 0.66]]) sweep(g, tone, [[0, 0.16, 0], [Math.cos(a) * r * 0.5, 0.1, Math.sin(a) * r * 0.5], [Math.cos(a) * r, -0.02, Math.sin(a) * r]], [0.17, 0.1, 0.03], 6, 2);
  for (const d of [-1, 1]) sweep(g, tone, [[0, 1.05, 0], [d * 0.42, 1.55, 0.08], [d * 0.86, 1.95, 0.1]], [0.12, 0.09, 0.04], 7, 2);
}
export function wonderCrown(g, space) {
  const random = dice(space ? 12 : 21);
  if (space) {
    // Sprays of clear crystal in place of leaves.
    const hues = ['#7fe6f7', '#b9a2ff', '#ff9ede'];
    for (let i = 0; i < 26; i++) {
      const a = random() * tau,
        b = random() * 1.25 - 0.15,
        base = [[-0.86, 1.95, 0.1], [0.86, 1.95, 0.1], [0, 1.7, 0], [0, 2.1, 0]][i % 4],
        len = 0.55 + random() * 0.5,
        c = hues[i % 3];
      prism(
        g,
        { c: [blend(c, '#5b3fae', 0.4), blend(c, '#ffffff', 0.5)], glow: 0.42, shine: 0.5, sway: 0.012 },
        base,
        [base[0] + Math.cos(a) * Math.cos(b) * len, base[1] + Math.sin(b) * len * 1.1 + 0.12, base[2] + Math.sin(a) * Math.cos(b) * len * 0.8],
        0.12 + random() * 0.06,
        5,
      );
    }
    halo(g, '#c5b4ff', 0, 2.2, 0.3, 3.6, 0.3);
  } else {
    for (const [x, y, z, w, h, d] of [[-0.88, 2, 0.08, 0.66, 0.46, 0.58], [0.9, 2.05, 0.05, 0.66, 0.46, 0.58], [0, 1.95, 0.3, 0.72, 0.44, 0.52], [0, 2.52, 0, 0.98, 0.6, 0.78], [-0.46, 3, 0, 0.5, 0.36, 0.44], [0.44, 3.04, 0, 0.5, 0.36, 0.44]])
      oval(g, { c: ['#4f9d5c', '#f3f29a'], sway: 0.03, glow: 0.16 }, x, y, z, w, h, d, 11);
    // Pointed leaves break the round outline; small gold blossoms sit on it.
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * tau,
        k = 1 + 0.12 * Math.sin(i * 5.3),
        x = Math.cos(a) * 1.22 * k,
        y = 2.42 + Math.sin(a) * 0.86 * k,
        z = 0.18 + 0.3 * random();
      leaf(g, { c: i % 3 ? ['#5fae5f', '#fff3a0'] : ['#e0a63f', '#fff2b0'], sway: 0.05, glow: 0.2 }, [x * 0.82, y - Math.sin(a) * 0.14, z], [x * 1.12 + 0.05, y + Math.sin(a) * 0.16 + 0.05, z + 0.12], 0.15, { steps: 3, single: true, shape: 1.2 });
    }
    for (let i = 0; i < 9; i++) sprig(g, -0.95 + i * 0.24, 2.05 + ((i * 7) % 5) * 0.24, 0.62 - Math.abs(i - 4) * 0.05, 0.13, ['#ffffff', '#ffe3a0'], '#ffae5f');
    halo(g, '#fff0a8', 0, 2.3, 0.3, 3.4, 0.24);
  }
}
