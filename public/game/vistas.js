import { crescent, heart, starShape } from './grove.js';
import { batch, box, clamp, cone, dice, group, halo, lit, oval, prism, relief, ring, solid, tau } from './shape.js';
import { BufferGeometry, CircleGeometry, Float32BufferAttribute } from './three.js';

// What the observation deck shows: a round picture that fills the screen like
// a real eyepiece. It hangs in front of the camera, so nothing else changes.
// Each world has three views, and every visit turns to the next.
export const captions = {
  mountains: ['פסגות השלג', 'עמק הקשת', 'הארמון הרחוק'],
  space: ['כוכבי הארנבת', 'כוכבי החתולה', 'כוכבי הלב'],
};
// Points and the lines between them. The last entry closes the figure.
const figures = [
  // A sitting hare with two long ears.
  { stars: [[-0.34, 0.62], [-0.22, 0.22], [-0.04, 0.66], [-0.06, 0.2], [-0.42, 0.02], [-0.2, -0.12], [0.2, 0.06], [0.44, -0.2], [0.6, -0.12], [0.36, -0.5], [-0.1, -0.52], [-0.22, -0.34]], lines: [[4, 1], [1, 0], [0, 3], [3, 2], [2, 6], [6, 7], [7, 8], [7, 9], [9, 10], [10, 11], [11, 5], [5, 4]] },
  // A cat's face between two open wings.
  { stars: [[0, -0.3], [-0.24, -0.1], [-0.26, 0.34], [-0.1, 0.18], [0.1, 0.18], [0.26, 0.34], [0.24, -0.1], [-0.62, 0.36], [-0.7, 0.0], [-0.46, -0.26], [0.62, 0.36], [0.7, 0.0], [0.46, -0.26]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [1, 7], [7, 8], [8, 9], [9, 1], [6, 10], [10, 11], [11, 12], [12, 6]] },
  // Two small islands joined by a heart.
  { stars: [[0, -0.42], [-0.36, -0.06], [-0.44, 0.24], [-0.24, 0.44], [0, 0.24], [0.24, 0.44], [0.44, 0.24], [0.36, -0.06], [-0.74, -0.3], [0.74, -0.3]], lines: [[8, 0], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0], [0, 9]] },
];
function rim(g) {
  // Everything outside the eyepiece rests in a soft dark.
  const pos = [],
    index = [],
    n = 56;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * tau;
    for (const r of [0.995, 5]) pos.push(Math.cos(a) * r, Math.sin(a) * r, 0);
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  solid(g, geo, { c: '#17143c', glow: 1 }, 0, 0, 0.3);
  ring(g, { c: ['#c98a45', '#ffe9a8'], shine: 0.6, glow: 0.3 }, 0, 0, 0.32, 1.01, 0.045, 1, false, 8, 56);
  ring(g, { c: ['#8a5a3a', '#e0b070'], glow: 0.3 }, 0, 0, 0.31, 1.085, 0.025, 1, false, 6, 56);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * tau;
    oval(g, { c: ['#d9974f', '#fff0b8'], glow: 0.4 }, Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0.36, 0.022, 0.022, 0.015, 6);
  }
}
const sky = (g, low, high) => solid(g, new CircleGeometry(1.02, 48), { c: [low, high], glow: 1 }, 0, 0, -0.3);
const ridge = (g, c, z, points) => relief(g, { c, glow: 0.9 }, 0, -1, z, [[-1.1, 0], ...points, [1.1, 0]], 0.02, 0, 3);
function peak(g, x, y, w, h, z, stone, snow) {
  relief(g, { c: stone, glow: 0.85 }, x, y, z, [[-w, 0], [-w * 0.5, h * 0.56], [-w * 0.3, h * 0.66], [0, h], [w * 0.22, h * 0.72], [w * 0.55, h * 0.4], [w, 0]], 0.03, 0, 1);
  relief(g, { c: snow, glow: 0.9 }, x, y, z + 0.035, [[-w * 0.42, h * 0.6], [-w * 0.3, h * 0.66], [0, h * 1.005], [w * 0.22, h * 0.72], [w * 0.32, h * 0.62], [w * 0.16, h * 0.56], [w * 0.02, h * 0.68], [-w * 0.14, h * 0.52], [-w * 0.24, h * 0.62]], 0.01, 0, 1);
}
function cloud(g, x, y, z, s, c = ['#f3dcea', '#ffffff']) {
  for (const [dx, dy, r] of [[-0.16, 0, 0.09], [0, 0.04, 0.13], [0.16, 0.01, 0.1], [0.28, -0.02, 0.06]]) oval(g, { c, glow: 0.85 }, x + dx * s, y + dy * s, z, r * s, r * s * 0.72, 0.02, 10);
}
function mountains(g, n) {
  const moving = [];
  const part = (build) => {
    const m = group(g, 0, 0, 0, true);
    build(m);
    moving.push(m);
    return m;
  };
  if (n === 0) {
    sky(g, '#ffd7a6', '#6f97e6');
    oval(g, lit('#fff4c4'), 0.36, 0.3, -0.26, 0.13, 0.13, 0.01, 22);
    halo(g, '#ffe0a0', 0.36, 0.3, -0.2, 1.2, 0.5);
    peak(g, -0.55, -1, 0.75, 1.15, -0.2, ['#8f86c4', '#cdbfe6'], ['#e9e2f6', '#ffffff']);
    peak(g, 0.55, -1, 0.8, 1.02, -0.18, ['#857cc0', '#c3b6e2'], ['#e9e2f6', '#ffffff']);
    peak(g, 0.02, -1, 0.85, 1.5, -0.12, ['#7067ae', '#b3a5da'], ['#f1ecfb', '#ffffff']);
    ridge(g, ['#4f8f86', '#9ed6a4'], -0.04, [[-1.1, 0.42], [-0.6, 0.62, -0.2, 0.36], [0.3, 0.16, 0.7, 0.4], [0.9, 0.5, 1.1, 0.44]]);
    for (let i = 0; i < 13; i++) cone(g, { c: ['#2f7a72', '#86c99a'], glow: 0.6 }, -0.95 + i * 0.16, -0.62 + 0.07 * Math.sin(i * 2.1), 0.02, 0, 0.065, 0.24, 6);
    const birds = [0, 1, 2].map((i) =>
      part((m) => {
        for (const d of [-1, 1]) relief(m, { c: i ? '#6f5aa0' : '#ef7f6a', glow: 0.8 }, 0, 0, 0, [[0, 0], [d * 0.06, 0.05, d * 0.13, 0.03], [d * 0.07, 0.015, 0, -0.02]], 0.01, 0, 3);
      }),
    );
    const c1 = part((m) => cloud(m, 0, 0, 0, 1.2)),
      c2 = part((m) => cloud(m, 0, 0, 0, 0.8));
    return (age) => {
      birds.forEach((b, i) => {
        b.position.set(-0.7 + ((age * 0.09 + i * 0.13) % 1.6), 0.42 - i * 0.1 + 0.05 * Math.sin(age * 1.4 + i), 0.05);
        b.scale.y = Math.sin(age * 7 + i * 2);
      });
      c1.position.set(-0.3 + 0.05 * age, 0.16, 0);
      c2.position.set(0.5 - 0.03 * age, 0.52, -0.22);
    };
  }
  if (n === 1) {
    sky(g, '#e6f7f0', '#7fb8f0');
    // A rainbow over a waterfall valley.
    for (const [i, c] of ['#ff9f9f', '#ffc98a', '#fff0a0', '#a9e6b0', '#9fd0ff', '#c9b0ff'].entries()) ring(g, { c, glow: 1 }, 0, -0.42, -0.24 + i * 0.002, 0.82 - i * 0.045, 0.026, 1, false, 4, 40);
    peak(g, -0.72, -1, 0.7, 1.3, -0.16, ['#6f8fb8', '#b9d0e6'], ['#eaf4fb', '#ffffff']);
    peak(g, 0.74, -1, 0.7, 1.2, -0.16, ['#6f8fb8', '#b9d0e6'], ['#eaf4fb', '#ffffff']);
    relief(g, { c: ['#8fdcf2', '#f4ffff'], glow: 0.95 }, 0.42, -0.72, -0.08, [[-0.05, 0], [-0.03, 0.62], [0.05, 0.62], [0.09, 0]], 0.01, 0, 1);
    ridge(g, ['#4fa27f', '#b5e39c'], -0.05, [[-1.1, 0.5], [-0.7, 0.66, -0.3, 0.34], [0.1, 0.14, 0.38, 0.3], [0.7, 0.6, 1.1, 0.5]]);
    relief(g, { c: ['#6fcfe8', '#d9fbff'], glow: 0.95 }, 0, -1, 0, [[-0.5, 0], [-0.2, 0.16, 0.1, 0.18], [0.36, 0.2, 0.42, 0.3], [0.5, 0.3], [0.56, 0.14, 0.2, 0.08], [0, 0.02, -0.1, 0]], 0.01, 0, 5);
    for (const [x, y, c] of [[-0.6, -0.52, '#ff9cc4'], [-0.42, -0.62, '#ffe07a'], [-0.76, -0.64, '#ffffff'], [0.72, -0.56, '#ffb35f'], [0.84, -0.66, '#ff9cc4']]) relief(g, lit(c, 0.9), x, y, 0.04, starShape(0.045, 5, 0.6), 0.01, 0, 1);
    const balloon = part((m) => {
      oval(m, { c: ['#ef6f7f', '#ffd0a4'], glow: 0.5 }, 0, 0.1, 0, 0.13, 0.15, 0.05, 18);
      for (const x of [-0.06, 0, 0.06]) relief(m, lit('#fff3c8', 0.7), x, 0.1, 0.05, [[-0.014, -0.12], [-0.02, 0, -0.012, 0.13], [0.012, 0.13], [0.02, 0, 0.014, -0.12]], 0.005, 0, 3);
      for (const d of [-1, 1]) prism(m, '#a9705c', [d * 0.05, -0.04, 0], [d * 0.03, -0.12, 0], 0.004, 3);
      box(m, { c: ['#a9705c', '#e0ad86'], glow: 0.4 }, 0, -0.14, 0, 0.075, 0.055, 0.04, 0.01);
    });
    return (age) => balloon.position.set(-0.34 + 0.035 * age + 0.02 * Math.sin(age), -0.1 + Math.min(0.62, 0.075 * age), 0.05);
  }
  sky(g, '#ffb9a8', '#3b3a92');
  for (let i = 0; i < 22; i++) oval(g, lit('#fff8e0'), -0.9 + ((i * 0.377) % 1.8), 0.2 + ((i * 0.217) % 0.75), -0.27, 0.008 + (i % 3) * 0.004, 0.008 + (i % 3) * 0.004, 0.004, 5);
  relief(g, lit('#fff0c0'), 0.5, 0.52, -0.25, crescent(0.14, 0.45), 0.01, 0, 1).rotation.z = -0.8;
  peak(g, -0.6, -1, 0.7, 1.0, -0.2, ['#5a4f9c', '#8f7fc8'], ['#c9bdf0', '#efe6ff']);
  peak(g, 0.62, -1, 0.72, 0.92, -0.2, ['#5a4f9c', '#8f7fc8'], ['#c9bdf0', '#efe6ff']);
  relief(g, { c: ['#453a86', '#7a6cb8'], glow: 0.85 }, 0, -1, -0.12, [[-0.7, 0], [-0.4, 0.5], [-0.24, 0.86], [0.26, 0.88], [0.4, 0.5], [0.72, 0]], 0.03, 0, 1);
  // A far castle whose windows light one by one.
  for (const [x, w, h] of [[0, 0.24, 0.3], [-0.17, 0.1, 0.42], [0.17, 0.1, 0.38], [0.02, 0.12, 0.6]]) {
    box(g, { c: ['#8a7fc0', '#d9cdf2'], glow: 0.7 }, x, -0.14 + h / 2, -0.06, w, h, 0.03, 0);
    cone(g, { c: ['#e0709c', '#ffb8c8'], glow: 0.7 }, x, -0.14 + h + 0.09, -0.06, 0, w * 0.68, 0.18, 10).scale.z = 0.3;
  }
  ridge(g, ['#2f3f7a', '#5f6fb8'], -0.02, [[-1.1, 0.4], [-0.6, 0.5, -0.1, 0.3], [0.4, 0.12, 1.1, 0.42]]);
  const windows = [[-0.17, 0.12], [0.17, 0.1], [0.02, 0.34], [-0.05, 0.0], [0.06, 0.0], [0.02, 0.18]].map(([x, y]) =>
    part((m) => {
      box(m, lit('#ffe08a'), 0, 0, 0, 0.032, 0.052, 0.01, 0);
      halo(m, '#ffd070', 0, 0, 0.02, 0.24, 0.7);
      m.position.set(x, y, 0);
    }),
  );
  const comet = part((m) => {
    relief(m, lit('#ffffff'), 0, 0, 0, starShape(0.035), 0.01, 0, 1);
    prism(m, lit('#ffe9c0', 1), [0, 0, 0], [0.24, 0.11, 0], 0.01, 4);
  });
  return (age) => {
    windows.forEach((w, i) => (w.visible = age > 1 + i * 0.45));
    const u = (age * 0.35) % 1.7;
    comet.visible = u < 0.9;
    comet.position.set(0.8 - u * 1.4, 0.86 - u * 0.62, -0.22);
  };
}
function constellation(g, n) {
  const random = dice(n * 7 + 3);
  sky(g, ['#5a3a9c', '#3f3a9a', '#7a3f94'][n], '#120f3e');
  for (const [x, y, s, c] of [[-0.5, -0.3, 1.5, '#a45fd0'], [0.45, 0.35, 1.3, '#4f7fe0'], [0.3, -0.55, 1.1, '#e07fc0']]) halo(g, c, x, y, -0.25, s, 0.28);
  for (let i = 0; i < 60; i++) {
    const a = random() * tau,
      r = Math.sqrt(random()) * 0.96,
      s = 0.004 + random() * 0.009;
    oval(g, lit(['#ffffff', '#cfe6ff', '#ffe3f4'][i % 3]), Math.cos(a) * r, Math.sin(a) * r, -0.24, s, s, 0.004, 5);
  }
  const { stars, lines } = figures[n],
    parts = [];
  for (const [i, [a, b]] of lines.entries()) {
    const [x1, y1] = stars[a],
      [x2, y2] = stars[b],
      m = group(g, x1, y1, -0.02, true);
    m.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    prism(m, lit('#a9e2ff'), [0.03, 0, 0], [Math.hypot(x2 - x1, y2 - y1) - 0.03, 0, 0], 0.007, 4);
    m.userData.when = 0.9 + i * 0.26;
    parts.push(m);
  }
  const points = stars.map(([x, y], i) => {
    const m = group(g, x, y, 0, true);
    relief(m, lit('#fff8dc'), 0, 0, 0, starShape(i % 3 ? 0.042 : 0.058, 4, 0.36), 0.01, 0, 1);
    halo(m, ['#8fd8ff', '#ffb8ec', '#fff0b0'][i % 3], 0, 0, 0.01, 0.3, 0.9);
    return m;
  });
  const heartOf = group(g, 0, 0, -0.1, true);
  if (n === 2) relief(heartOf, lit('#e07fc0', 1), 0, 0.02, 0, heart(0.36), 0.01, 0, 6);
  else halo(heartOf, n ? '#8f9cff' : '#bfe0ff', 0, 0, 0, 1.9, 0.5);
  return (age) => {
    for (const m of parts) {
      const k = clamp((age - m.userData.when) / 0.3, 0, 1);
      m.visible = k > 0.01;
      m.scale.x = Math.max(0.01, k);
    }
    points.forEach((m, i) => m.scale.setScalar(1 + 0.16 * Math.sin(age * 2.6 + i * 1.7)));
    const done = clamp((age - 1.1 - lines.length * 0.26) / 0.9, 0, 1);
    heartOf.visible = done > 0.02;
    heartOf.scale.setScalar(0.3 + 0.7 * done + 0.02 * Math.sin(age * 2));
  };
}
export function vista(g, space) {
  const views = new Map();
  return ({ age, weight, view = 0, camera }) => {
    if (!views.has(view)) {
      const root = group(g, 0, 0, 0, true);
      rim(root);
      const move = (space ? constellation : mountains)(root, view);
      batch(root, 'both');
      views.set(view, { root, move });
    }
    for (const [n, { root }] of views) root.visible = n === view;
    const w = camera.right - camera.left,
      h = camera.top - camera.bottom,
      open = clamp((age - 0.7) / 0.45, 0, 1) * weight,
      size = 0.43 * Math.min(w, h * 0.98);
    g.visible = open > 0.01;
    g.position.set(0, h * 0.02, -3);
    // The view opens like an iris and settles.
    const k = 1 - (1 - open) ** 3;
    g.scale.set(size * Math.max(0.01, k), size * Math.max(0.01, k), 1);
    views.get(view).move(Math.max(0, age - 0.7));
  };
}
