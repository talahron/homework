import {
  batch,
  blend,
  box,
  clamp,
  cone,
  diamond,
  dice,
  glow,
  group,
  halo,
  lathe,
  leaf,
  lit,
  oval,
  pi,
  relief,
  ring,
  shades,
  slab,
  solid,
  tau,
  tube,
  veil,
} from './shape.js';
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from './three.js';

import { left, width, back, front, walks } from './places.js';
import { rig } from './rig.js';
import { doorway, furnish, topStorey, wallAt, wide } from './rooms.js';
export { left, width, back, front };
export const step = 3.015,
  ground = 0.18;
export const inHome = (x, z) => x >= left && x <= left + width && z >= back && z <= front;
const depth = front - back;
const gold = ['#d9974f', '#ffe39a'];
const pages = ['#f08fae', '#f7c765', '#7fb6ea', '#b79af0', '#7fd0ac'];
// Two complete interior palettes. Every pair runs from shade to light.
const looks = {
  advanced: {
    wall: ['#f3c4b4', '#ffeeda'],
    panel: ['#e9b5a4', '#fff6ea'],
    side: ['#c79a9e', '#edccc0'],
    floor: ['#c98f6d', '#d9a37c', '#c4886a', '#e0ad86'],
    trim: ['#b98a78', '#fbe0c8'],
    motif: '#ffd2c4',
    stone: ['#9b96be', '#dcd6ea'],
    wood: ['#a9705c', '#dda37c'],
    pale: ['#c99478', '#f2cda6'],
    quilt: ['#a07ad0', '#d5b4f2'],
    stripe: ['#f3dcff', '#ffffff'],
    sofa: ['#4fae95', '#9fe0c2'],
    chair: ['#dd7f6c', '#ffb898'],
    rug: ['#f0b45e', '#ffe0a0'],
    rug2: '#fff6e0',
  },
  beginner: {
    wall: ['#9487e4', '#cdc4ff'],
    panel: ['#7d74d6', '#b3abf6'],
    side: ['#6f68c4', '#a29bea'],
    floor: ['#6f66c9', '#7b72d4', '#675ec0', '#857ddd'],
    trim: ['#6d76c9', '#cfdcff'],
    motif: '#c9f4ff',
    stone: ['#8f9ad8', '#eef3ff'],
    wood: ['#6a7fd0', '#a9bdf6'],
    pale: ['#8193dc', '#c6d5ff'],
    quilt: ['#7f86e4', '#b9c4ff'],
    stripe: ['#ffd9f2', '#ffffff'],
    sofa: ['#8b84e2', '#c5c0ff'],
    chair: ['#c97fd2', '#f2b6ee'],
    rug: ['#d58fd9', '#f6c9f2'],
    rug2: '#e8fbff',
  },
};
const heart = (s) => [
  [0, -s],
  [-s * 1.5, s * 0.15, -s * 0.72, s * 0.72],
  [-s * 0.2, s * 0.98, 0, s * 0.42],
  [s * 0.2, s * 0.98, s * 0.72, s * 0.72],
  [s * 1.5, s * 0.15, 0, -s],
];

function room(g, space, look, upper) {
  const w = width,
    h = step,
    d = depth;
  // Lit walls keep the rooms readable from the wide view.
  box(g, { c: look.wall, glow: 0.45 }, w / 2, h / 2, 0, w, h, 0.16, 0.03);
  box(g, { c: look.side, glow: 0.3 }, 0, h / 2, d / 2, 0.16, h, d, 0.03);
  box(g, look.stone, w / 2, -0.1, d / 2, w + 0.3, 0.2, d + 0.16, 0.05);
  // The seams between boards show a darker underlay, or a thread of light.
  box(g, space ? lit('#8fdcf5', 0.7) : { c: '#8a5548' }, w / 2, 0.0, d / 2, w - 0.08, 0.012, d - 0.04, 0);
  const boards = 9;
  for (let i = 0; i < boards; i++) {
    const c = look.floor[(i * 3) % 4];
    if (space) box(g, { c, glow: 0.2 }, ((i + 0.5) * w) / boards, 0.004, d / 2, w / boards - 0.022, 0.02, d - 0.06, 0);
    else box(g, { c, glow: 0.2 }, w / 2, 0.004, 0.09 + ((i + 0.5) * (d - 0.1)) / boards, w - 0.1, 0.02, (d - 0.1) / boards - 0.02, 0);
  }
  // Panelling, chair rail and a small repeating wall motif.
  const panels = 8;
  for (let i = 0; i < panels; i++) {
    const x = 0.14 + ((i + 0.5) * (w - 0.24)) / panels;
    box(g, { c: look.panel, glow: 0.35 }, x, 0.5, 0.1, (w - 0.24) / panels - 0.09, 0.66, 0.05, space ? 0.02 : 0.025);
    for (const y of [1.32, 1.86, 2.4]) {
      const u = x + (y === 1.86 ? 0.42 : 0);
      if (u < w - 0.2) diamond(g, { c: look.motif, glow: 0.75 }, u, y, 0.085, 0.05, space ? 0.05 : 0.08, 0.012);
    }
  }
  for (const [y, t] of [
    [0.93, 0.07],
    [0.06, 0.12],
    [h - 0.09, 0.14],
  ]) {
    box(g, { c: look.trim, glow: 0.2 }, w / 2, y, 0.11, w, t, 0.09, 0.02);
    box(g, { c: look.trim, glow: 0.2 }, 0.1, y, d / 2, 0.08, t, d, 0.02);
  }
  // A shaped front edge frames the open room without covering it.
  if (space) {
    box(g, look.stone, w / 2, 0.0, d + 0.1, w + 0.34, 0.13, 0.12, 0.05);
    box(g, lit('#9ff6ff', 0.9), w / 2, 0.0, d + 0.165, w - 0.5, 0.035, 0.02, 0);
  } else {
    box(g, look.stone, w / 2, 0.0, d + 0.1, w + 0.2, 0.15, 0.12, 0.04);
    for (let i = 0; i < 11; i++) oval(g, look.stone, 0.5 + (i * (w - 1)) / 10, -0.085, d + 0.1, 0.24, 0.1, 0.05, 8);
  }
  // Soft corners where the walls meet the floor.
  shades(g, w / 2, 0.12, w * 0.56, 0.72, 0.022, 0.32);
  if (upper) shades(g, w / 2, d * 0.7, w * 0.5, 0.5, 0.022, 0.1);
}
function feet(g, w, d, h = 0.215, c = gold) {
  for (const x of [-w, w]) for (const z of [-d, d]) cone(g, c, x, h / 2, z, 0.07, 0.045, h, 7);
}
function seat(g, space, look, big) {
  const c = big ? look.sofa : look.chair,
    w = big ? 2.295 : 1.12,
    deep = [blend(c[0], '#3b2f7a', 0.18), c[0]];
  feet(g, w * 0.4, 0.38, 0.22);
  box(g, deep, 0, 0.31, 0, w - 0.1, 0.27, 1.05, 0.1);
  // A scalloped shell back, tufted with small buttons.
  const lobes = big ? 3 : 1,
    span = (w - 0.22) / lobes;
  for (let i = 0; i < lobes; i++) {
    const x = (i - (lobes - 1) / 2) * span;
    oval(g, c, x, 0.86, -0.38, span * 0.56, 0.52, 0.2, 14).rotation.x = -0.12;
    for (const [dx, dy] of big ? [[0, 0.95]] : [[-0.17, 1.03], [0.17, 1.03], [0, 0.86]]) oval(g, gold, x + dx, dy, -0.19, 0.035, 0.035, 0.03, 6);
  }
  box(g, c, 0, 0.62, -0.4, w - 0.2, 0.46, 0.26, 0.1);
  for (const d of [-1, 1]) {
    // Rolled arms.
    box(g, c, d * (w / 2 - 0.12), 0.48, 0.02, 0.24, 0.44, 1.02, 0.09);
    const roll = cone(g, c, d * (w / 2 - 0.12), 0.73, 0.03, 0.155, 0.155, 1.06, 12);
    roll.rotation.x = pi / 2;
    oval(g, gold, d * (w / 2 - 0.12), 0.73, 0.56, 0.05, 0.05, 0.02, 7);
    if (big) {
      box(g, [c[0], blend(c[1], '#ffffff', 0.25)], d * 0.448, 0.54, 0.15, 0.86, 0.26, 0.82, 0.11);
      const pillow = group(g, d * 0.6, 0.9, -0.04);
      pillow.rotation.set(-0.3, 0, d * -0.2);
      box(pillow, d === -1 ? ['#f58f9f', '#ffc6bd'] : ['#f6bd55', '#ffe9a6'], 0, 0, 0, 0.5, 0.46, 0.2, 0.09);
      if (space) diamond(pillow, lit('#fff8e0', 0.6), 0, 0, 0.1, 0.1, 0.13, 0.03);
      else relief(pillow, lit('#fff3ea', 0.6), 0, 0, 0.1, heart(0.1), 0.03, 0.008, 4);
    }
  }
  if (!big) {
    box(g, [c[0], blend(c[1], '#ffffff', 0.25)], 0, 0.53, 0.14, 0.78, 0.28, 0.82, 0.12);
    // Wings of the armchair.
    for (const d of [-1, 1]) oval(g, c, d * 0.46, 0.98, -0.2, 0.12, 0.32, 0.24, 10);
  }
}
function bed(g, space, look) {
  if (space) {
    // A sleeping pod with a light line.
    box(g, look.wood, 0, 0.3, 0, 2.4, 0.4, 1.22, 0.18);
    box(g, lit('#9ff6ff', 0.9), 0.05, 0.3, 0.612, 1.95, 0.045, 0.02, 0);
    const shell = oval(g, look.pale, -1.06, 0.72, 0, 0.3, 0.62, 0.66, 16);
    shell.rotation.z = 0.12;
    ring(g, look.stone, -0.92, 0.75, 0, 0.5, 0.045, 1.12, false, 6, 20).rotation.y = pi / 2;
    diamond(g, lit('#fff0b8', 0.8), -0.76, 1.12, 0, 0.03, 0.12, 0.1);
  } else {
    box(g, look.wood, 0, 0.32, 0, 2.34, 0.34, 1.2, 0.08);
    // Carved headboard and turned posts.
    const board = relief(
      g,
      look.wood,
      -1.12,
      0.42,
      0,
      [[-0.56, 0], [-0.56, 0.42], [-0.5, 0.66, -0.28, 0.66], [0, 1.02, 0.28, 0.66], [0.5, 0.66, 0.56, 0.42], [0.56, 0]],
      0.12,
      0.03,
    );
    board.rotation.y = pi / 2;
    const charm = relief(g, lit('#ffd9e6', 0.4), -1.03, 0.98, 0, heart(0.11), 0.04, 0.01, 4);
    charm.rotation.y = pi / 2;
    for (const [x, h] of [[-1.12, 0.95], [1.13, 0.6]])
      for (const z of [-0.57, 0.57]) {
        cone(g, look.wood, x, h / 2, z, 0.055, 0.075, h, 8);
        oval(g, gold, x, h + 0.05, z, 0.085, 0.085, 0.085, 8);
      }
  }
  box(g, ['#eadcf0', '#fffaf4'], 0.04, 0.58, 0, 2.08, 0.26, 1.1, 0.11);
  // A plump pillow, a folded sheet and a striped quilt.
  oval(g, ['#f0dcee', '#ffffff'], -0.66, 0.79, 0, 0.3, 0.13, 0.42, 14);
  box(g, look.quilt, 0.5, 0.635, 0, 1.22, 0.27, 1.23, 0.12);
  box(g, look.stripe, -0.07, 0.655, 0, 0.2, 0.27, 1.25, 0.1);
  for (const x of [0.27, 0.61, 0.95]) box(g, look.stripe, x, 0.64, 0, 0.055, 0.275, 1.245, 0.02);
  for (const [x, z] of [[0.44, 0.2], [0.78, -0.18], [0.44, -0.34], [0.78, 0.36]])
    diamond(g, lit('#fff4c8', 0.5), x, 0.772, z, 0.06, 0.012, 0.06);
}
function table(g, space, look) {
  if (space) {
    lathe(g, look.stone, [[0.36, 0], [0.34, 0.04], [0.1, 0.09], [0.08, 0.4], [0.2, 0.5]], 16);
    oval(g, lit('#9ff6ff', 0.8), 0, 0.3, 0, 0.1, 0.025, 0.1, 10);
  } else feet(g, 0.42, 0.24, 0.49, look.wood);
  cone(g, look.pale, 0, 0.53, 0, 0.74, 0.7, 0.1, 28).scale.z = 0.7;
  oval(g, { c: blend(look.pale[1], '#ffffff', 0.35), glow: 0.2 }, 0, 0.583, 0, 0.6, 0.012, 0.41, 20);
  // The two story books.
  box(g, ['#e8c9a0', '#fff2d8'], 0, 0.637, 0, 0.5, 0.09, 0.3, 0.02);
  box(g, ['#e0709c', '#ffa9c4'], 0.04, 0.722, 0, 0.36, 0.08, 0.26, 0.02).rotation.y = 0.34;
  diamond(g, lit('#fff4c8', 0.6), 0.04, 0.767, 0, 0.06, 0.012, 0.06);
}
function scene(g, space, window) {
  // The same little landscape in windows and pictures.
  const sky = space ? ['#8d6be0', '#3b3590'] : ['#ffd9b8', '#8fb3ec'];
  if (window && space) {
    cone(g, { c: sky, glow: 0.9 }, 0, 0, 0.06, 0.46, 0.46, 0.05, 28).rotation.x = pi / 2;
    ring(g, looks.beginner.stone, 0, 0, 0.09, 0.49, 0.085, 1, false, 8, 28);
    for (let i = 0; i < 8; i++) oval(g, gold, 0.49 * Math.cos((i * tau) / 8), 0.49 * Math.sin((i * tau) / 8), 0.17, 0.028, 0.028, 0.02, 6);
  } else if (window) {
    const arch = (s, y = 0) => [[-0.42 * s, -0.52 * s + y], [-0.42 * s, 0.18 * s + y], [-0.42 * s, 0.62 * s + y, 0, 0.62 * s + y], [0.42 * s, 0.62 * s + y, 0.42 * s, 0.18 * s + y], [0.42 * s, -0.52 * s + y]];
    relief(g, looks.advanced.wood, 0, 0, 0.03, arch(1.18, -0.01), 0.1, 0.02);
    relief(g, { c: sky, glow: 0.9 }, 0, 0, 0.09, arch(1), 0.03, 0);
  } else {
    box(g, gold, 0, 0, 0.02, 0.96, 0.73, 0.09, 0.03);
    box(g, { c: sky, glow: 0.7 }, 0, 0, 0.065, 0.82, 0.59, 0.05, 0.01);
  }
  const moon = space ? '#ffb9da' : '#fff0b4';
  oval(g, lit(moon, 0.95), window ? 0.12 : 0.18, window ? 0.24 : 0.13, 0.115, 0.11, 0.11, 0.015, 14);
  const hills = space ? ['#6f5bd0', '#c3a3ff'] : ['#6fb99a', '#d9f0a8'];
  const w = window ? (space ? 0.3 : 0.38) : 0.38,
    y = window ? (space ? -0.33 : -0.5) : -0.28;
  relief(
    g,
    { c: hills, glow: 0.75 },
    0,
    y,
    0.12,
    [
      [-w, 0],
      [-w, 0.1],
      [-w * 0.35, window ? 0.42 : 0.3],
      [w * 0.25, 0.1],
      [w * 0.6, window ? 0.24 : 0.18],
      [w, 0.07],
      [w, 0],
    ],
    0.02,
    0,
  );
  if (!window) return;
  const bar = space ? looks.beginner.stone : ['#f2d3bd', '#fff7ea'];
  box(g, bar, 0, space ? 0 : 0.03, 0.15, 0.04, space ? 0.94 : 1.1, 0.04, 0.01);
  box(g, bar, 0, 0.02, 0.15, space ? 0.94 : 0.84, 0.04, 0.04, 0.01);
  box(g, bar, 0, space ? -0.62 : -0.6, 0.11, 1.08, 0.08, 0.27, 0.03);
  if (!space)
    for (const d of [-1, 1]) {
      // Tied curtains.
      relief(g, ['#d9709a', '#ffc3d3'], d * 0.52, -0.52, 0.16, [[0, 0], [d * 0.12, 0.3, d * 0.03, 0.55], [d * -0.34, 0.95, d * -0.4, 1.2], [d * 0.1, 1.22], [d * 0.16, 0.5, d * 0.13, 0]], 0.05, 0.015, 4);
      oval(g, gold, d * 0.56, 0.02, 0.21, 0.06, 0.04, 0.03, 7);
    }
}
// Overlapping tiles in rings, each course flared over the one below.
function spire(g, look, x, y, z, r, h, courses = 7, n = 16) {
  const profile = [[r * 0.9, -0.05], [r * 1.06, 0]];
  for (let i = 0; i < courses; i++) {
    const at = (f) => r * (1 - f) ** 1.18 + 0.015;
    const a = i / courses,
      b = (i + 1) / courses;
    if (i) profile.push([at(a) * 1.1 + 0.02, a * h]);
    profile.push([at(b) * 0.98, b * h - 0.012]);
  }
  profile.push([0, h + 0.03]);
  lathe(g, { c: look, shine: 0.12 }, profile, n, x, y, z);
  oval(g, gold, x, y + h + 0.07, z, 0.075, 0.075, 0.075, 8);
  cone(g, gold, x, y + h + 0.2, z, 0.004, 0.03, 0.24, 6);
}
const tiles = ['#5560c0', '#a79bf2'];
// `top` is the share of the height that belongs to the wider third storey.
// It rests on the two old towers and gets hanging corner turrets of its own.
function castle(g, has, h, top) {
  const stone = looks.advanced.stone;
  towers(g, h - top, !top);
  if (!top) return castleRoof(g, has, h, width);
  const over = group(g, (width - wide) / 2, 0, 0);
  for (let i = 0; i < 15; i++) {
    // Stone brackets carry the overhang.
    const x = 0.5 + (i * (wide - 1)) / 14;
    box(over, stone, x, h - top - 0.27, depth + 0.1, 0.2, 0.16, 0.13, 0.05);
    oval(over, stone, x, h - top - 0.35, depth + 0.1, 0.075, 0.075, 0.06, 7);
  }
  for (const x of [-0.06, wide + 0.06]) {
    const z = depth + 0.06;
    lathe(over, stone, [[0.02, h - top - 0.7], [0.12, h - top - 0.6], [0.2, h - top - 0.42], [0.4, h - top - 0.12], [0.35, h - top + 0.02], [0.32, h - 0.3], [0.4, h - 0.12], [0.42, h + 0.42], [0.36, h + 0.46]], 14, x, 0, z);
    for (const y of [0.9, 1.9]) {
      box(over, lit('#ffdf94', 0.95), x, h - top + y, z + 0.32, 0.12, 0.34, 0.03, 0.01);
      ring(over, ['#8b86b2', '#c9c2dd'], x, h - top + y - 0.42, z, 0.325, 0.022, 1, true, 4, 14);
    }
    turret(over, x, h, z);
  }
  castleRoof(over, has, h, wide);
}
function turret(g, x, h, z) {
  box(g, lit('#ffdf94', 0.95), x, h + 0.16, z + 0.405, 0.12, 0.26, 0.03, 0.01);
  halo(g, '#ffcf7a', x, h + 0.16, z + 0.5, 0.9, 0.4);
  spire(g, tiles, x, h + 0.44, z, 0.66, 1.42, 6, 14);
}
// Two stone towers run from the ground to the eaves.
function towers(g, h, crowned) {
  const w = width,
    d = depth,
    stone = looks.advanced.stone;
  for (const x of [-0.06, w + 0.06]) {
    const z = d + 0.06;
    lathe(g, stone, [[0.46, -0.18], [0.46, 0.05], [0.36, 0.16], [0.33, 0.3], [0.32, h - 0.3], [0.4, h - 0.12], ...(crowned ? [[0.42, h + 0.42], [0.36, h + 0.46]] : [[0.46, h - 0.04]])], 14, x, 0, z);
    for (let y = 0.62; y < h - 0.3; y += 0.6) ring(g, ['#8b86b2', '#c9c2dd'], x, y, z, 0.325, 0.022, 1, true, 4, 14);
    for (let k = 0; k < 7; k++) {
      // Dressed stones and a slit of warm light.
      const a = 0.35 + (k * 0.83) % 2.3,
        y = 0.45 + ((k * 1.37) % (h - 0.8));
      const b = box(g, k % 2 ? ['#b9b2d2', '#efe9f6'] : ['#a8a1c8', '#dcd5ea'], x + Math.cos(a) * 0.315, y, z + Math.sin(a) * 0.315, 0.22, 0.12, 0.05, 0.02);
      b.rotation.y = pi / 2 - a;
    }
    if (crowned) turret(g, x, h, z);
  }
  // Ivy climbs the left tower.
  for (let i = 0; i < 16; i++) {
    const y = 0.15 + i * 0.155,
      a = 0.9 + Math.sin(i * 1.4) * 0.55,
      p = [-0.06 + Math.cos(a) * 0.36, y, d + 0.06 + Math.sin(a) * 0.36];
    leaf(g, i % 3 ? ['#4b9f86', '#b8e9a0'] : ['#3f9184', '#8bd6a0'], p, [p[0] + (i % 2 ? 0.17 : -0.17), y + 0.1, p[2] + 0.08], 0.1, { steps: 2, single: true });
  }
  // Front step.
  box(g, stone, w / 2, -0.12, d + 0.42, 2.3, 0.12, 0.5, 0.05);
}
function castleRoof(g, has, h, w) {
  const d = depth,
    stone = looks.advanced.stone;
  // A hipped main roof with curved courses.
  const rows = 6,
    pos = [],
    tones = [],
    top = 1.18;
  const edge = (f, lift) => {
    const k = (1 - f) ** 1.15,
      a = w / 2 + 0.42 - (w / 2 - 2.1) * (1 - k),
      b = (d / 2 + 0.42) * k + 0.1;
    return [a + lift, b + lift, f * top];
  };
  for (let i = 0; i < rows; i++) {
    const [a1, b1, y1] = edge(i / rows, 0.055),
      [a2, b2, y2] = edge((i + 1) / rows, 0);
    const c = blend(tiles[0], tiles[1], 0.12 + (0.75 * i) / rows);
    for (const [p, q, n] of [
      [[-1, 1], [1, 1], 16],
      [[1, 1], [1, -1], 8],
      [[1, -1], [-1, -1], 16],
      [[-1, -1], [-1, 1], 8],
    ]) {
      const v = (f, a, b, y) => [w / 2 + (p[0] + (q[0] - p[0]) * f) * a, h + 0.05 + y, d / 2 + (p[1] + (q[1] - p[1]) * f) * b];
      for (let t = 0; t < n; t++) {
        const f1 = t / n,
          f2 = (t + 1) / n,
          tile = [v(f1, a1, b1, y1), v(f2, a1, b1, y1), v(f2, a2, b2, y2), v(f1, a2, b2, y2)];
        const shift = (((t * 5 + i * 3) % 7) / 7 - 0.5) * 0.1;
        for (const k of [0, 1, 2, 0, 2, 3]) {
          pos.push(...tile[k]);
          tones.push(...blend(c, k < 2 ? '#c9c2ff' : '#4a4fae', k < 2 ? 0.3 : 0.22).map((x) => x + shift));
        }
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  geo.userData.tones = tones;
  solid(g, geo, { c: '#ffffff', plain: true });
  box(g, gold, w / 2, h + 0.02, d + 0.44, w + 0.86, 0.07, 0.06, 0.02);
  box(g, stone, w / 2, h - 0.02, d / 2, w + 0.7, 0.1, d + 0.7, 0.03);
  // Three peaks: the middle tower is the tallest.
  for (const x of [1.35, w / 2, w - 1.35]) {
    const mid = x === w / 2,
      r = mid ? 0.86 : 0.55,
      y = h + (mid ? 1.02 : 0.62),
      z = d / 2 + (mid ? 0.05 : 0.42),
      drum = mid ? 0.95 : 0.6;
    lathe(g, stone, [[r * 0.92, -0.6], [r * 0.92, drum - 0.12], [r * 1.06, drum - 0.05], [r * 1.06, drum]], 16, x, y, z);
    relief(g, looks.advanced.wood, x, y + drum * 0.18, z + r * 0.9, [[-0.2, 0], [-0.2, 0.32], [0, 0.6, 0.2, 0.32], [0.2, 0]], 0.08, 0.02, 4);
    relief(g, lit('#ffe29a', 0.95), x, y + drum * 0.18 + 0.03, z + r * 0.95, [[-0.14, 0], [-0.14, 0.27], [0, 0.48, 0.14, 0.27], [0.14, 0]], 0.05, 0, 4);
    halo(g, '#ffcf7a', x, y + drum * 0.18 + 0.2, z + r + 0.2, 1.3, 0.42);
    const tall = mid ? 1.95 : 1.12;
    spire(g, tiles, x, y + drum, z, r * 1.32, tall, mid ? 8 : 6, 18);
    if (has('flags') && x > 1.4) {
      const tip = y + drum + tall;
      cone(g, gold, x, tip + 0.4, z, 0.022, 0.03, 0.8, 6);
      const flag = relief(
        g,
        { c: ['#a45fd0', '#eab0ff'], sway: 0.05 },
        x + 0.02,
        tip + 0.76,
        z,
        [
          [0, 0],
          [0.4, 0.06, 0.82, -0.2],
          [0.4, -0.2, 0, -0.42],
        ],
        0.03,
        0.01,
      );
      flag.userData.tint.sway = 0.035;
      oval(g, gold, x, tip + 0.84, z, 0.055, 0.055, 0.055, 7);
    }
  }
}
const hull = ['#6a78cf', '#d5e2ff'];
function saucer(g, has, h, top) {
  const d = depth,
    w = top ? wide : width,
    glass = ['#4fc4ee', '#c4f6ff'];
  const at = (y) => [width / 2, y, d / 2 + 0.06];
  // Rounded pylons with light bands.
  const pylon = (x, from, h) => {
    const z = d + 0.05;
    lathe(g, looks.beginner.stone, [[0.26, from - 0.18], [0.24, from], [0.17, from + 0.2], [0.15, from + (h - from) * 0.5], [0.17, h - 0.2], [0.3, h + 0.02]], 12, x, 0, z);
    for (let y = from + 0.7; y < h - 0.3; y += 0.8) ring(g, lit('#9ff6ff', 0.9), x, y, z, 0.165, 0.022, 1, true, 4, 14);
  };
  for (const x of [-0.02, width + 0.02]) pylon(x, 0, h - top);
  if (top) {
    // The wider deck floats on a ring of light above the first two.
    const over = (wide - width) / 2;
    for (const x of [-over - 0.02, width + over + 0.02]) pylon(x, h - top, h);
    box(g, hull, width / 2, h - top - 0.2, d / 2 + 0.06, w + 0.5, 0.2, d + 0.36, 0.09);
    for (let i = 0; i < 9; i++) {
      const x = width / 2 + (i - 4) * 0.94;
      oval(g, lit(['#9ff6ff', '#ffd9f4', '#fff0b4'][i % 3], 0.95), x, h - top - 0.2, d + 0.25, 0.09, 0.07, 0.05, 8);
      halo(g, ['#8ff2ff', '#ff9fdc', '#ffd98a'][i % 3], x, h - top - 0.2, d + 0.32, 0.55, 0.45);
    }
  }
  // The saucer: a broad brim with lamps, a pearl dome and a glass cupola.
  const [cx, , cz] = at(0),
    sx = w * 0.655,
    sz = d * 0.86;
  const disc = (c, profile, y, n = 40) => {
    const m = lathe(g, c, profile, n, cx, y, cz);
    m.scale.set(sx, 1, sz);
    return m;
  };
  disc({ c: ['#5a5fb8', '#8d97e6'], shine: 0.2 }, [[0.7, -0.02], [0.97, 0.16]], h);
  disc({ c: ['#8f9df0', '#dfe8ff'], shine: 0.4 }, [[0.97, 0.16], [1.0, 0.24], [0.985, 0.31], [0.84, 0.44], [0.74, 0.48]], h);
  disc({ c: ['#7f8de8', '#e6e9ff'], shine: 0.7 }, [[0.74, 0.48], [0.72, 0.68], [0.64, 1.08], [0.49, 1.42], [0.29, 1.6]], h);
  disc(['#d9974f', '#ffe9a8'], [[0.755, 0.46], [0.765, 0.52], [0.72, 0.56]], h);
  const lamps = 18;
  for (let i = 0; i < lamps; i++) {
    const a = (i / lamps) * tau,
      x = cx + Math.cos(a) * sx * 0.985,
      z = cz + Math.sin(a) * sz * 0.985;
    oval(g, lit(['#9ff6ff', '#ffd9f4', '#fff0b4'][i % 3], 0.95), x, h + 0.235, z, 0.1, 0.085, 0.1, 8);
    if (Math.sin(a) > -0.2) halo(g, ['#8ff2ff', '#ff9fdc', '#ffd98a'][i % 3], x, h + 0.235, z + 0.05, 0.62, 0.5);
  }
  // Silver ribs over the dome.
  for (const k of [-0.42, 0, 0.42]) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * pi,
        r = Math.cos(a) * 0.73,
        tall = 0.5 + 1.1 * Math.sin(a) ** 0.72;
      pts.push([cx + r * sx * Math.cos(k), h + tall + 0.02, cz + r * sz * Math.sin(k) + 0.02 + Math.sin(a) * 0.26 * sz * (k === 0 ? 1.7 : 0)]);
    }
    tube(g, { c: ['#c3d0ff', '#ffffff'], shine: 0.4 }, 0.045, pts, 24, 6);
  }
  disc({ c: glass, glow: 0.3, shine: 0.8 }, [[0.285, 1.56], [0.28, 1.8], [0.23, 2.05], [0.13, 2.22], [0, 2.27]], h, 24);
  disc(gold, [[0.3, 1.56], [0.31, 1.61], [0.283, 1.66]], h, 28);
  halo(g, '#8fe9ff', cx, h + 1.9, cz + 0.8, 3, 0.22);
  // Hull under the floor, with light strips and landing feet.
  box(g, hull, cx, -0.16, d / 2 + 0.04, width + 0.62, 0.22, d + 0.46, 0.1);
  for (const x of has('beacon') ? [2.588, 5.749] : [2.588]) {
    box(g, lit('#8ff7ef', 1), x, -0.12, d + 0.275, x < 4 ? 1.5 : 1.2, 0.09, 0.03, 0.01);
    halo(g, '#7df5ec', x, -0.1, d + 0.4, 1.9, 0.38);
  }
  for (const x of [0.35, width - 0.35]) lathe(g, hull, [[0.3, -0.18], [0.24, -0.1], [0.1, 0.02]], 10, x, 0, d + 0.34);
  if (has('beacon')) {
    const y = h + 2.24;
    cone(g, ['#8f9ad8', '#eef3ff'], cx, y + 0.28, cz, 0.035, 0.06, 0.62, 8);
    ring(g, lit('#9ff6ff', 0.9), cx, y + 0.42, cz, 0.17, 0.02, 1, true, 4, 16);
    oval(g, lit('#ffe08a', 1), cx, y + 0.7, cz, 0.16, 0.16, 0.16, 12);
    halo(g, '#ffd070', cx, y + 0.7, cz + 0.2, 1.7, 0.85);
  }
}

export function buildHome({ world, space, has, spots, animations }) {
  if (!has('room')) return null;
  const upper = has('upper'),
    third = has('bathroom'),
    own = has('ownRoom'),
    name = space ? 'beginner' : 'advanced',
    look = looks[name];
  // Where each storey stands and how far its rooms reach. The third one has a
  // wall inside it, with a doorway from `z` forward once the room is ready.
  const plan = [{ left, width }];
  if (upper) plan.push({ left, width });
  if (third) {
    const x = left + (width - wide) / 2;
    plan.push({ left: x, width: wide, wall: { x: x + wallAt, z: back + doorway, open: own } });
  }
  const floors = plan.map((p, i) => group(world, p.left, ground + i * step, back, true));
  shades(floors[0], width / 2, 2.2, 6.6, 3.7, 0.012 - ground, 0.6);
  floors.forEach((f, i) => (i < 2 ? room(f, space, look, i) : topStorey(f, space, look, step, depth, own)));
  const cap = group(world, left, ground, back, true);
  (space ? saucer : castle)(cap, has, step * floors.length, third ? step : 0);
  const bedroom = upper ? 1 : 0;
  function put(id, x, z, floor = 0, label = '', kind = id, height = 0, radius = 0.69) {
    const g = group(floors[floor], x, 0, z);
    const spot = { id, kind, label, x: x + plan[floor].left, z: z + back, floor, y: ground + floor * step, height, radius };
    if (label) spots.push(spot);
    // Whatever hangs on a wall or from the ceiling touches no floor.
    if (height && height < 1.25) shades(g, 0.06, 0.1, radius * 1.75, 0.95, 0.02, 0.5);
    return { g, spot };
  }
  const item = (id, slot, ...rest) => put(id, (width * slot) / 210, ...rest);
  const rug = item('rug', 108, 2.333, 0, 'לנוח', 'sit', 0.039, 0.87).g;
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    oval(rug, look.rug2, 1.27 * Math.cos(a), 0.024, 0.79 * Math.sin(a), 0.07, 0.014, 0.05, 6);
  }
  for (const [r, c, y] of [[1.27, look.rug, 0.026], [1.02, look.rug2, 0.034], [0.94, look.rug, 0.04], [0.52, look.rug2, 0.046], [0.46, blend(look.rug[0], look.rug[1], 0.3), 0.05]])
    slab(rug, { c, glow: 0.25 }, 0, y - 0.004, 0, r, 0.022, r * 0.62, 32);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    diamond(rug, look.rug2, 0.74 * Math.cos(a), 0.06, 0.46 * Math.sin(a), 0.075, 0.01, 0.05);
  }
  diamond(rug, look.rug2, 0, 0.066, 0, 0.27, 0.012, 0.17);
  const first = has('bed') && item('bed', upper ? 55 : 43, 1.091, bedroom, 'לישון', 'sleep', 0.802, 0.987);
  if (first) bed(first.g, space, look);
  if (has('sofa')) seat(item('sofa', upper ? 52 : 153, 1.049, 0, 'לשבת', 'sit', 0.683, 0.978).g, space, look, true);
  if (has('chair'))
    seat(item('chair', upper ? 173 : 63, upper ? 1.087 : 2.349, 0, 'לשבת', 'sit', 0.687, 0.655).g, space, look, false);
  if (has('table')) table(item('table', upper ? 117 : 116, 2.325, 0, 'לשתות', 'drink', 0.6, 0.61).g, space, look);
  for (const [id, x, z, floor] of [
    ['lamp', upper ? 115 : 92, 1.176, bedroom],
    ['lampLow', 15, 2.452, 0],
  ]) {
    if (!has(id)) continue;
    const { g, spot } = item(id, x, z, floor, 'לכבות', 'lamp', 0.75, 0.368);
    lathe(g, space ? look.stone : look.wood, [[0.21, 0], [0.2, 0.05], [0.07, 0.11], [0.035, 0.2], [0.075, 0.3], [0.03, 0.42], [0.028, 0.72]], 12);
    lathe(g, { c: ['#ffc46b', '#fff3c4'], glow: 0.7 }, [[0.335, 0.7], [0.33, 0.74], [0.21, 1.06], [0.17, 1.08]], 16);
    ring(g, gold, 0, 0.7, 0, 0.33, 0.018, 1, true, 4, 18);
    for (let i = 0; i < 9; i++) oval(g, gold, 0.33 * Math.cos((i * tau) / 9), 0.655, 0.33 * Math.sin((i * tau) / 9), 0.022, 0.035, 0.022, 5);
    const light = glow(g, '#ffd27a', 0, 0.86, 0.2, 2.5, 0.46);
    animations.push(() => {
      light.visible = !spot.open;
      spot.label = spot.open ? 'להדליק' : 'לכבות';
    });
  }
  if (has('dresser')) {
    const { g, spot } = item('dresser', 151, 0.981, 1, 'לפתוח', 'drawer', 0.81, 0.552);
    feet(g, 0.42, 0.23, 0.159);
    box(g, look.pale, 0, 0.611, 0, 1.087, 0.96, 0.67, 0.06);
    box(g, look.wood, 0, 1.105, 0, 1.2, 0.1, 0.77, 0.04);
    for (let i = 0; i < 3; i++) {
      const drawer = group(g, 0, 0.304 + i * 0.29, 0.313, i === 2);
      box(drawer, [look.pale[0], blend(look.pale[1], '#ffffff', 0.45)], 0, 0, 0, 0.92, 0.244, 0.149, 0.04);
      for (const d of [-0.22, 0.22]) oval(drawer, gold, d, 0, 0.085, 0.045, 0.045, 0.045, 7);
      if (i === 2)
        animations.push(() => {
          drawer.position.z += ((spot.open ? 0.647 : 0.313) - drawer.position.z) * 0.17;
          spot.label = spot.open ? 'לסגור' : 'לפתוח';
        });
    }
  }
  if (has('shelf')) {
    const { g } = item('shelf', 188, 0.863, 1, 'לקרוא', 'read', 0.875, 0.47);
    box(g, look.wood, 0, 0.74, -0.06, 0.92, 1.48, 0.38, 0.05);
    if (space) oval(g, look.wood, 0, 1.47, -0.06, 0.44, 0.16, 0.19, 12);
    else relief(g, look.wood, 0, 1.45, -0.06, [[-0.46, 0], [0, 0.42, 0.46, 0]], 0.34, 0.03, 6);
    for (let j = 0; j < 3; j++) {
      box(g, { c: blend(look.wood[0], '#3b2f7a', 0.25) }, 0, 0.286 + 0.45 * j, 0.135, 0.76, 0.366, 0.03, 0);
      box(g, look.pale, 0, 0.09 + 0.45 * j, 0.23, 0.86, 0.045, 0.26, 0.015);
      for (let i = 0; i < 5; i++) {
        const h = 0.3 - 0.028 * ((i + j) % 3);
        const book = box(g, { c: [pages[i], blend(pages[i], '#ffffff', 0.28)], glow: 0.15 }, (i - 2) * 0.137, 0.112 + j * 0.45 + h / 2, 0.24, 0.115, h, 0.19, 0.012);
        if (i === 4 && j !== 1) book.rotation.z = 0.12;
        box(g, lit('#fff6d8', 0.5), (i - 2) * 0.137, 0.112 + j * 0.45 + h * 0.72, 0.337, 0.09, 0.022, 0.01, 0);
      }
    }
  }
  for (const [id, x, floor, isWindow] of [
    ['windowLow', 155, 0, true],
    ['windowHigh', 153, 1, true],
    ['pictureLow', 46, 0, false],
    ['pictureHigh', 65, 1, false],
  ]) {
    if (!has(id)) continue;
    const { g } = item(id, x, 0.136, floor, isWindow ? 'להביט' : 'להציץ', 'look', 0, 0.499);
    g.position.y = isWindow ? 1.587 : 1.697;
    g.scale.setScalar(floor ? 0.96 : 1);
    scene(g, space, isWindow);
    if (isWindow) halo(g, space ? '#a9c8ff' : '#ffd9a0', 0, -0.1, 0.5, 2.6, 0.14);
  }
  if (has('path')) trails(world, space);
  furnish({ has, space, floors, put, animations, house: { look, width, depth, bed: first } });
  // The house has its own material, so it alone can fade.
  for (const part of [...floors, cap]) batch(part, name, { own: true });
  const skin = rig(world, [...floors, cap]);
  // The expanded rear lawn can put the whole house between the player
  // and the camera. Fade its batched meshes only when they obstruct her.
  let faded = false;
  function fade(behind) {
    if (behind === faded) return;
    faded = behind;
    for (const part of [...floors, cap, skin]) veil(part, behind ? 0.16 : 1);
  }
  return { floors, plan, cap, fade };
}

// Keep the English-4 reward. The original cream path now winds past the
// front door, branches towards the arch and reaches the two shores.
function trails(world, space) {
  const random = dice(space ? 6 : 2);
  const bed = space ? ['#8f74d6', '#d3bdf2'] : ['#7fae86', '#e7cfb2'];
  const stones = space
    ? ['#f3e9ff', '#dccdf9', '#c8b8f0', '#d3f1fb', '#fbdff5']
    : ['#fff4e0', '#f8dfca', '#ecd0c0', '#f4e7d2', '#e4c8bf'];
  const road = (coords, r) => {
    const path = new CatmullRomCurve3(coords.map(([x, z]) => new Vector3(x, 0, z))),
      length = path.getLength();
    // A soft earthen bed whose rim melts into the grass.
    const n = Math.ceil(length / 0.6),
      pos = [],
      tones = [],
      index = [];
    for (let i = 0; i <= n; i++) {
      const p = path.getPointAt(i / n),
        t = path.getTangentAt(i / n),
        w = r * (1.12 + 0.1 * Math.sin(i * 1.7));
      const end = clamp(Math.min(i, n - i) / 1.5, 0.35, 1);
      for (const [f, c, y] of [
        [-1.12, bed[0], 0.007],
        [-0.86, bed[1], 0.017],
        [0.86, bed[1], 0.017],
        [1.12, bed[0], 0.007],
      ]) {
        pos.push(p.x - t.z * f * w * end, y, p.z + t.x * f * w * end);
        tones.push(...blend(c, c, 0));
      }
      if (i < n)
        for (let k = 0; k < 3; k++) {
          const b = i * 4 + k;
          index.push(b, b + 1, b + 4, b + 1, b + 5, b + 4);
        }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    geo.setIndex(index);
    geo.userData.tones = tones;
    solid(world, geo, { c: '#ffffff', plain: true, glow: 0.35 });
    // Worn flagstones, fitted in loose rows.
    for (let s = 0.35; s < length - 0.3; s += 0.62) {
      const p = path.getPointAt(s / length),
        t = path.getTangentAt(s / length),
        across = r > 0.5 ? 3 : 2;
      for (let k = 0; k < across; k++) {
        if (random() < 0.12) continue;
        const f = ((k + 0.5) / across - 0.5) * 1.66 + (random() - 0.5) * 0.16,
          along = (random() - 0.5) * 0.26 + (k % 2) * 0.3;
        const x = p.x - t.z * f * r + t.x * along,
          z = p.z + t.x * f * r + t.z * along;
        const c = stones[Math.floor(random() * 5)],
          w = (r * 1.72) / across / 2.25;
        // Local x runs across the road, local z along it.
        const stone = slab(
          world,
          { c: [blend(c, space ? '#6f58c0' : '#a98478', 0.4), c], glow: 0.3 },
          x,
          0.013,
          z,
          w * (0.78 + random() * 0.34),
          0.035 + random() * 0.012,
          0.2 + random() * 0.1,
          5 + Math.floor(random() * 4),
        );
        stone.rotation.y = Math.atan2(-t.z, t.x) + pi / 2 + (random() - 0.5) * 0.9;
      }
    }
  };
  road(walks.main, 0.624);
  road(walks.garden, 0.402);
  road(walks.back, 0.407);
}
