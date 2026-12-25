import { balance, calm, closed, coat, fan, foils, form3, gold, lids, ovum, plume, sides, skin, socketOf, trailing } from './anatomy.js';
import { rig } from './rig.js';
import { batch, blend, clamp, diamond, group, halo, leaf, lit, oval, pi, sculpt, shadow, spark, sweep, tau, vec } from './shape.js';

// Shaked's phoenix. A peach-and-gold chick grows into a tall sunset bird with
// the neck of a swan. Teal eyes, a sun drop on the brow and one teal row in the
// wing stay with her from the first day, so she is never mistaken for a
// recoloured dragon.
const warm = {
  chick: { shade: '#f39a62', body: '#ffcf96', light: '#fff2cc', belly: '#fffaf1', blush: '#ff9a90' },
  young: { shade: '#ee7a55', body: '#ffb878', light: '#ffe8b8', belly: '#fffaf0', blush: '#ff9189' },
  grown: { shade: '#e65f52', body: '#ffa468', light: '#ffe0a4', belly: '#fff9ec', blush: '#ff8886' },
};
const beakGold = { c: ['#f09436', '#ffe08a'], shine: 0.6 };
const mix = (a, b, f) => a + (b - a) * f;

// One set of proportions per stage: every step changes the build, not only the
// size. `tips` lights the feather ends, `eyes` puts a jewel on every plume.
const forms = {
  12: { size: 1.5, body: 0.86, head: 1.28, leg: 0.1, tuft: 3, quills: 5 },
  13: { size: 1.56, body: 0.93, head: 1.22, leg: 0.13, tuft: 5, quills: 6, down: 1 },
  14: { size: 1.6, body: 0.98, head: 1.17, leg: 0.2, crest: 3, quills: 7, down: 1, tail: 3 },
  15: { size: 1.42, leg: 0.36, neck: 0.3, slim: 0.92, head: 1.95, wing: 0.7, crest: 3, tall: 0.42, plumes: 3, train: 0.98 },
  16: { size: 1.46, leg: 0.38, neck: 0.37, slim: 0.95, head: 1.91, wing: 0.78, crest: 5, tall: 0.48, plumes: 5, train: 1.25, tips: 1 },
  17: { size: 1.48, leg: 0.4, neck: 0.46, slim: 0.98, head: 1.87, wing: 0.94, crest: 5, tall: 0.55, plumes: 5, train: 1.7, tips: 1, bib: 2 },
  18: { size: 1.5, leg: 0.42, neck: 0.54, slim: 1, head: 1.83, wing: 1, crest: 7, tall: 0.59, plumes: 7, train: 2.1, tips: 1, bib: 2, mane: 1 },
  19: { size: 1.52, leg: 0.42, neck: 0.58, slim: 1.01, head: 1.81, wing: 1.05, crest: 7, tall: 0.64, plumes: 7, train: 2.4, tips: 1, bib: 2, mane: 1, eyes: 1 },
  20: { size: 1.56, leg: 0.43, neck: 0.62, slim: 1.02, head: 1.79, wing: 1.14, crest: 9, tall: 0.7, plumes: 9, train: 2.75, tips: 1, bib: 2, mane: 1, eyes: 1, crown: 1 },
};

// The sunrise egg: dusk coral at the foot, dawn gold at the crown, feathers of
// gold lace round its base and a small sun over them, in a nest of gold straw.
function egg(g, light) {
  const dawn = (x, y, z, f) => (f < 0.36 ? blend('#cf4f45', '#ff8757', f / 0.36) : f < 0.72 ? blend('#ff8757', '#ffc684', (f - 0.36) / 0.36) : blend('#ffc684', '#fff6d2', (f - 0.72) / 0.28));
  const on = ovum(g, { c: dawn, glow: 0.22, shine: 0.55 });
  for (let row = 2; row >= 0; row--)
    for (let i = 0; i < 12; i++) {
      const a = ((i + (row % 2) / 2) / 12) * tau,
        y = 0.68 - row * 0.17,
        face = [Math.sin(a), 0.1, Math.cos(a)];
      leaf(g, { c: ['#fff0b0', '#e6a04a'], glow: 0.35, shine: 1 }, on(a, y, 0.006 - row * 0.002), on(a, y - 0.27, 0.036), 0.145 - row * 0.012, { face, steps: 3, shape: 1.15, single: true, cup: 0.1 });
      leaf(g, { c: [['#ffb56b', '#ff9a63', '#f27a58'][row], ['#e8623f', '#dd5444', '#c64750'][row]], glow: 0.15 }, on(a, y - 0.012, 0.014 - row * 0.002), on(a, y - 0.225, 0.045), 0.112 - row * 0.012, { face, steps: 3, shape: 1.15, single: true, cup: 0.12 });
    }
  // The sun and its rays.
  const sun = group(g, ...on(0, 0.93, 0.012));
  sun.rotation.x = -0.18;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * tau,
      l = i % 2 ? 0.17 : 0.235;
    leaf(sun, { c: gold, glow: 0.35, shine: 1 }, [Math.sin(a) * 0.085, Math.cos(a) * 0.085, 0.008], [Math.sin(a) * l, Math.cos(a) * l, 0.01 - l * l * 0.42], 0.028, { steps: 2, single: true });
  }
  oval(sun, { c: gold, shine: 1 }, 0, 0, 0.006, 0.105, 0.105, 0.036, 18);
  oval(sun, { c: ['#ff9a3c', '#fff2b4'], glow: 0.55, shine: 1 }, 0, 0, 0.022, 0.075, 0.075, 0.038, 16);
  // Two curling vines climb to the crown.
  for (const d of sides) {
    const vine = Array.from({ length: 7 }, (_, i) => on(d * (0.52 - 0.3 * Math.sin(i * 0.95) + i * 0.03), 0.86 + i * 0.088, 0.008));
    sweep(g, { c: gold, glow: 0.3, shine: 1 }, vine, [0.004, 0.012, 0.013, 0.012, 0.01, 0.008, 0.002], 5, 3);
    for (const [i, s] of [[2, 1], [3, -1], [4, 1], [5, -1]]) {
      const [x, y, z] = vine[i];
      leaf(g, { c: gold, glow: 0.3, shine: 1 }, vine[i], [x + d * s * 0.075, y + 0.045, z - 0.03], 0.02, { steps: 2, single: true });
    }
    for (const [a, y, r] of [[0.86, 1.0, 0.03], [1.24, 0.86, 0.024], [0.62, 1.24, 0.022], [1.75, 1.05, 0.026], [2.4, 0.95, 0.026]]) oval(g, { c: ['#ffd98c', '#ffffff'], glow: 0.4, shine: 1 }, ...on(a * d, y), r, r, r * 0.7, 8);
  }
  oval(g, lit('#ffffff', 0.85), ...on(-0.56, 1.2), 0.075, 0.17, 0.02).rotation.set(-0.5, -0.53, -0.33);
  // The nest.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * tau + (i % 3) * 0.05,
      r = 0.6 + (i % 4) * 0.05,
      y = 0.06 + (i % 5) * 0.046,
      ring = (k, h) => [Math.sin(a + k) * r, y + h, Math.cos(a + k) * r];
    sweep(g, { c: [['#c4803e', '#ffe09a'], ['#d99a4c', '#fff0bd'], ['#b8703a', '#f7c776']][i % 3], shine: 0.5 }, [ring(-0.3, -0.03), ring(0, 0.03 + (i % 2) * 0.03), ring(0.32, 0.0)], [0.006, 0.046, 0.004], 6, 4);
  }
  for (const [a, l, c] of [[0.75, 0.42, ['#e2603f', '#ffd98a']], [-0.95, 0.46, ['#2fae9f', '#c9fbe6']], [-0.6, 0.36, ['#ff9a5a', '#fff0c0']], [1.25, 0.34, ['#ffb35c', '#fff6d6']]])
    leaf(g, { c, glow: 0.15 }, [Math.sin(a) * 0.62, 0.1, Math.cos(a) * 0.62], [Math.sin(a * 1.15) * (0.68 + l * 0.6), 0.12 + l * 0.72, Math.cos(a * 1.15) * (0.68 + l * 0.35)], 0.075, { steps: 5, shape: 1.4, bow: [0, -0.03, 0.05] });
  halo(light, '#ffb469', 0, 0.8, -0.2, 2.7, 0.22);
  halo(light, '#ffe2a0', 0, 0.94, 0.7, 0.75, 0.2);
  for (let i = 0; i < 6; i++) halo(light, i % 2 ? '#ffd27a' : '#ffa27a', Math.cos(i * 1.05) * 0.95, 0.45 + (i % 3) * 0.42, Math.sin(i * 1.05) * 0.7 + 0.2, 0.17, 0.95, 0.14);
}
// Two bright halves of her shell stay beside the newborn.
function shell(g) {
  for (const d of sides) {
    const half = group(g, d * 0.58, 0.01, 0.2);
    half.rotation.set(0.1, -d * 0.4, d * 0.13);
    for (let i = 0; i < 8; i++) {
      const a = -1.5 + (i / 7) * 3,
        h = 0.2 + (i % 2) * 0.075 + (i % 3) * 0.02;
      leaf(half, { c: ['#f0705a', i % 2 ? '#ffd79a' : '#ffbd84'], shine: 0.6 }, [Math.sin(a) * 0.17, 0, Math.cos(a) * 0.12], [Math.sin(a) * 0.225, h, Math.cos(a) * 0.16], 0.075, { steps: 3, shape: 0.82, blunt: 0.3, face: [Math.sin(a), 0, Math.cos(a)], cup: -0.2 });
    }
    oval(half, { c: ['#e6a04a', '#fff0b0'], shine: 1 }, 0, 0.035, 0.02, 0.19, 0.03, 0.12, 12);
  }
}
// Three toes forward and one back, on a slim leg.
function foot(leg, y, k, c) {
  for (const a of [-0.55, 0, 0.55, pi]) {
    const l = (a === pi ? 0.085 : 0.15) * k,
      x = Math.sin(a) * l,
      z = Math.cos(a) * l;
    sweep(leg, c, [[0, y + 0.05 * k, 0], [x * 0.55, y + 0.042 * k, z * 0.55], [x, y + 0.02 * k, z], [x * 1.28, y + 0.006, z * 1.28]], [0.028 * k, 0.025 * k, 0.02 * k, 0.002], 6, 2);
  }
}
// Her head at two ages: an egg of down that runs out into a small beak, and
// later a slender one, in one line from the crown over the brow into the beak,
// as a swan's is. `unit` says how much larger than the grown one it is built.
const heads = {
  chick: {
    unit: 2.35,
    masses: [
      [0, 0.08, -0.05, 0.226, 0.215, 0.25],
      [0, 0.06, 0.03, 0.192, 0, -0.004, 0.25, 0.068],
      [0, -0.04, -0.01, 0.15, 0.145, 0.19],
      [-0.095, 0.02, 0.04, 0.125, 0.12, 0.16],
      [0.095, 0.02, 0.04, 0.125, 0.12, 0.16],
    ],
    cell: 0.045,
    soft: 0.09,
    eye: { x: 0.14, y: 0.086, w: 0.092, h: 0.068, turn: 0.58, iris: 0.76, tilt: 0.09, wing: 0.7 },
    drop: 0.212,
    mouth: 0.004,
    beak: 1.2,
    lash: 1.35,
    cap: 0.07,
    blush: 0.62,
  },
  grown: {
    unit: 1,
    masses: [
      [0, 0.077, -0.062, 0.126, 0.11, 0.148],
      [0, 0.07, 0.0, 0.104, 0, 0.026, 0.172, 0.031],
      [0, 0.0, -0.03, 0.08, 0.08, 0.128],
      [0, 0.036, -0.08, 0.082, 0, -0.03, -0.045, 0.05],
      [0, 0.148, 0.01, 0.034, 0, 0.18, -0.07, 0.036],
      [-0.062, 0.032, 0.026, 0.06, 0.056, 0.092],
      [0.062, 0.032, 0.026, 0.06, 0.056, 0.092],
    ],
    cell: 0.024,
    soft: 0.045,
    eye: { x: 0.09, y: 0.066, w: 0.065, h: 0.037, turn: 0.66, iris: 0.6, tilt: 0.16, wing: 1 },
    drop: 0.138,
    mouth: 0.026,
    beak: 0.95,
    lash: 1,
    cap: 0.095,
    blush: 0.36,
  },
};
// Her eyes are long and calm, with a lifted outer corner. The upper lid rests
// on the iris, and a hair-fine line of gold runs over it.
function gaze(head, find, blink, d, eye, k) {
  const { w, h } = eye,
    { seat, place } = socketOf(find, d, eye),
    socket = group(head, ...seat, true),
    along = (u) => clamp((u / w + 1) / 2, 0, 1),
    top = (u) => h * Math.sin(pi * along(u) ** 0.92) ** 0.72,
    low = (u) => -0.62 * h * Math.sin(pi * along(u) ** 1.12) ** 0.85,
    fold = (u) => top(u) + 0.037 * k * (0.08 + 0.26 * Math.sin(pi * along(u) ** 0.8)),
    r = w * eye.iris,
    x = -w * 0.04,
    y = h * 0.12,
    line = (g, c, points, radii, sides = 6, glow = 0.9) => sweep(g, { c, glow }, points, radii.map((v) => v * k), sides, 3),
    fixed = (u, v, lift) => place(u, v, lift * k).map((q, i) => q + seat[i]);
  // Her lid stays on the face, the rest closes with a blink.
  foils(group(head, ...seat), place, { w, low: top, top: fold }, d)((px, py) => blend('#ef8f7c', '#ffd3a8', clamp((py - top(px)) / (0.016 * k), 0, 1)), 0, h, w * 1.3, h * 1.3, 0.003 * k, 0.25, 26);
  line(head, ['#f0a04a', '#ffe9a8'], [-0.98, -0.55, 0, 0.55, 1.02].map((q) => fixed(q * w, fold(q * w), 0.005)).concat([fixed(w * (1 + 0.6 * eye.wing), top(0) * 0.92, 0.006)]), [0.0006, 0.0018, 0.0024, 0.0026, 0.0024, 0.0004], 5, 0.4);
  blink.push(socket);
  const sheet = foils(socket, place, { w, low, top }, d);
  sheet((px, py) => blend('#fffdf9', '#ecc9b8', clamp((py / h - 0.2) * 1.1, 0, 1)), 0, 0, w * 1.3, h * 1.6, 0.004 * k, 0.8, 26);
  sheet('#0a3b49', x, y, r * 1.06, r * 1.06, 0.007 * k, 0.85, 26);
  sheet((px, py) => blend('#a4ffe8', '#0f7c90', clamp(0.5 + (py - y) / (r * 1.4), 0, 1)), x, y, r * 0.95, r * 0.95, 0.0095 * k, 0.85, 26);
  sheet((px, py) => blend('#fff0ae', '#2f9f9c', clamp(0.6 + (py - y) / (r * 0.8), 0, 1)), x, y, r * 0.64, r * 0.64, 0.0115 * k, 0.8, 20);
  sheet('#06202c', x, y + h * 0.04, r * 0.47, r * 0.5, 0.0135 * k, 1, 18);
  sheet('#ffffff', x - r * 0.36 * d, y + r * 0.34, r * 0.24, r * 0.24, 0.0175 * k, 1, 12);
  sheet('#e4fff8', x + r * 0.34 * d, y - r * 0.4, r * 0.13, r * 0.13, 0.0175 * k, 1, 8);
  // The line of her lashes grows towards the outer corner and runs out in a wing.
  const at = (u, v, lift) => place(u, v, lift * k);
  line(socket, '#5e2036', [...[-1, -0.72, -0.25, 0.25, 0.7, 1].map((q) => at(q * w, top(q * w) + 0.001, 0.009)), at(w * (1 + 0.26 * eye.wing), 0.0126 * k, 0.009), at(w * (1 + 0.62 * eye.wing), 0.0274 * k, 0.007)], [0.0012, 0.0034, 0.0048, 0.006, 0.007, 0.0066, 0.004, 0.0004]);
  line(socket, '#a8566a', [-0.8, -0.2, 0.5, 1].map((q) => at(q * w, low(q * w) - 0.001, 0.005)), [0.0008, 0.0022, 0.0034, 0.0045], 5);
  line(socket, '#5e2036', [at(0.62 * w, top(0.62 * w), 0.01), at(0.82 * w, top(0.62 * w) + 0.0133 * k, 0.019), at(1.06 * w, top(0.62 * w) + 0.0185 * k, 0.02)], [0.0032, 0.002, 0.0003], 5);
}
// A slender beak: a fine ridge on top, soft sides, and a tip that bends down a
// little. `spine` lists [y, z, half its width, height over the edge].
function bill(g, c, spine, under = 0) {
  const half = under ? [[0, -1], [0.55, -0.72], [0.92, -0.22], [1, 0.05], [0, 0.12]] : [[0, 1], [0.24, 0.86], [0.62, 0.5], [0.94, 0.1], [1, -0.12], [0, -0.16]],
    ring = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])],
    n = ring.length,
    pos = [],
    index = [];
  for (const [y, z, w, h] of spine) for (const [a, b] of ring) pos.push(a * w, y + b * h, z);
  for (let i = 0; i < spine.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const [a, b] = [i * n + j, i * n + ((j + 1) % n)];
      index.push(a, a + n, b, b, a + n, b + n);
    }
  return form3(g, pos, index, c);
}
function face(head, { tones, age, stage, blink }) {
  const { unit, masses, cell, soft, eye, drop: high, mouth, beak: long, lash, cap: line, blush } = heads[age],
    skull = sculpt(head, masses.map((m) => [...m, tones.body]), {
      cell,
      soft,
      paint: (p, n) => {
        const [x, y, z] = [Math.abs(p[0]) / unit, p[1] / unit, p[2] / unit],
          near = (right, up, r) => clamp(z * 24, 0, 1) * Math.exp(-((x - (eye.x + right * eye.w) / unit) ** 2 + (y - eye.y / unit - up) ** 2) / (r * r)),
          // A coral cap over gold cheeks, and pearl from the beak over the eyes
          // down to the throat.
          cap = clamp((y - line - 0.2 * Math.max(0, z)) * 11, 0, 1),
          pearl = clamp((0.085 - y + 0.55 * z - 0.5 * Math.max(0, -z - 0.02)) * 9, 0, 1) * clamp((z + 0.085) * 8, 0, 1);
        let out = blend(tones.body, tones.light, clamp(0.25 + n.y * 0.3, 0, 0.5));
        out = blend(out, tones.shade, 0.8 * cap);
        out = blend(out, tones.belly, pearl);
        out = blend(out, '#f58d78', 0.6 * near(0.45, 0.034, 0.036));
        return blend(out, tones.blush, blush * near(0.35, -0.072, 0.042));
      },
    }),
    find = skin(skull);
  for (const d of sides) gaze(head, find, blink, d, eye, lash);
  const [happy, dream] = [1, -1].map((bend) => closed(head, find, { ...eye, line: 0.5 * lash, lash: '#5e2036' }, bend));
  // The beak, small and slender. A grown one opens its lower half when she sings.
  const beak = group(head, 0, ...find([0, mouth, 1.4], [0, 0, -1]).point.slice(1));
  beak.position.z -= 0.03 * long;
  beak.scale.set(long, long, age === 'chick' ? long * 0.84 : long);
  const jaw = group(beak, 0, -0.008, -0.03, age !== 'chick');
  bill(jaw, { c: ['#c8602c', '#f2a650'], shine: 0.5 }, [[0, 0, 0.022, 0.022], [0, 0.045, 0.0205, 0.017], [-0.003, 0.082, 0.014, 0.011], [-0.008, 0.115, 0.003, 0.003]], 1);
  bill(beak, { c: (x, y, z) => (z < 0.03 ? blend(tones.belly, '#ffcf74', clamp((z + 0.012) * 26, 0, 1)) : blend('#ffcf74', '#e08434', clamp((z - 0.055) * 13, 0, 1))), shine: 0.8 }, [[0.003, -0.06, 0.016, 0.036], [0.002, -0.025, 0.0235, 0.036], [0.001, 0.005, 0.0255, 0.033], [0, 0.034, 0.0235, 0.028], [-0.003, 0.064, 0.0185, 0.022], [-0.009, 0.092, 0.012, 0.0155], [-0.018, 0.112, 0.0058, 0.009], [-0.03, 0.12, 0.001, 0.0015]]);
  // A soft smile runs from the corners of the beak into her cheeks.
  for (const d of sides) {
    const line = [[0.026, -0.012], [0.036, -0.02], [0.048, -0.021], [0.057, -0.013]].map(([x, y]) => {
      const { point } = find([d * x * long, mouth + y * long, 1.4], [0, 0, -1]);
      return [point[0], point[1], point[2] + 0.002];
    });
    sweep(head, lit('#cf7350', 0.4), line, [0.0013, 0.0025, 0.0021, 0.0004].map((r) => r * lash), 5, 3);
  }
  // The sun drop.
  const brow = find([0, high, 1.4], [0, 0, -1]),
    drop = group(head, ...brow.point),
    s = 0.034 * (stage > 15 ? 1.05 : 0.9) * long;
  drop.rotation.x = -Math.asin(clamp(brow.normal.y, -1, 1));
  for (const [x, l, w] of stage > 13 ? [[-0.62, 1.25, 0.34], [0.62, 1.25, 0.34], [0, 2, 0.5]] : [[0, 1.5, 0.5]])
    leaf(drop, { c: ['#ffb13d', '#fff4bd'], glow: 0.55, shine: 1 }, [x * s * 0.35, -s * 0.5, s * 0.24], [x * s * 1.35, s * l * 0.8, s * 0.12], s * w, { steps: 4, shape: 0.62, single: true, cup: 0.3 });
  oval(drop, { c: ['#ff8f3a', '#fff2b8'], glow: 0.5, shine: 1 }, 0, -s * 0.62, s * 0.2, s * 0.24, s * 0.36, s * 0.2, 12);
  return {
    find,
    happy,
    dream,
    jaw,
    // Where the beak ends, and the ball of her head: middle and radius.
    tip: [0, beak.position.y - 0.03 * beak.scale.y, beak.position.z + 0.12 * beak.scale.z],
    ball: masses[0].slice(0, 4),
  };
}
// Down that hides every seam: small soft locks laid round a neck or a cheek.
function down(g, c, { r, y, z = 0, from = -2.5, to = 2.5, n = 13, l = 0.16, w = 0.075, out = 0.06 }) {
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / (n - 1),
      x = Math.sin(a),
      q = Math.cos(a),
      k = 0.85 + 0.15 * Math.cos(i * 2.4);
    leaf(g, { c, glow: 0.22 }, [x * r, y, z + q * r], [x * (r + out), y - l * k, z + q * (r + out)], w, { steps: 4, shape: 0.8, face: [x, 0.25, q], bow: [x * 0.035, 0, q * 0.035], cup: 0.3 });
  }
}
function chick(o) {
  const { body, head, wear, stage, tones, blink } = o,
    { body: k, leg: l, head: h, tuft, crest: crests, quills, down: soft, tail: plumes } = wear,
    c = tones.body,
    base = l + 0.02;
  sculpt(
    body,
    [
      [0, base + 0.32 * k, 0, 0.27 * k, 0.32 * k, 0.29 * k, c],
      [0, base + 0.235 * k, -0.02, 0.29 * k, 0.24 * k, 0.32 * k, c],
      [0, base + 0.3 * k, -0.24 * k, 0.14, 0, base + 0.46 * k, -0.44 * k, 0.045, c],
      [0, base + 0.5 * k, 0.02, 0.19 * k, 0, base + 0.8 * k, 0.035, 0.125 * k, c],
    ],
    { cell: 0.06, soft: 0.11, paint: coat(tones, (p, n) => n.z * 1.9 - 0.62 - Math.abs(p[0]) * 2.6) },
  );
  head.position.set(0, base + (stage === 14 ? 1.06 : 0.95) * k, 0.055);
  // Every stage her face gets a little finer.
  head.scale.set(h * (1.04 - 0.05 * (stage - 12)), h, h);
  o.face = face(head, { tones, age: 'chick', stage, blink });
  // A soft collar hides the join between the head and the body.
  down(body, [tones.belly, '#ffeac4'], { r: 0.15 * k, y: base + (stage === 14 ? 0.8 : 0.72) * k, z: 0.035, n: soft ? 15 : 11, l: soft ? 0.19 : 0.15, w: soft ? 0.062 : 0.056, out: 0.075 });
  if (soft) down(body, ['#fff5dc', tones.belly], { r: 0.16 * k, y: base + (stage === 14 ? 0.72 : 0.64) * k, z: 0.06, from: -1.15, to: 1.15, n: 7, l: 0.25, w: 0.066, out: 0.09 });
  for (const d of sides) {
    // Small round wings that already carry the teal row.
    const joint = group(body, d * 0.225 * k, base + 0.55 * k, 0.02, true);
    joint.rotation.order = 'YXZ';
    const rows = [],
      row = (n, long, w, z, c, open, fold, deep) => {
        for (let i = 0; i < n; i++) {
          const f = i / (n - 1);
          rows.push({ l: long * (1 - 0.22 * f), w, z: z - i * 0.002, c, open: open(f), fold: [...fold(f), deep - i * 0.0055], late: f * 0.3, bow: 0.05 });
        }
      };
    row(quills, 0.38 + (stage - 12) * 0.045, 0.078, 0, { dye: (f) => blend('#ff9a63', '#ffc588', f), rim: '#fff4cf', glow: 0.2, edge: 0.6 }, (f) => [0.1 + 0.1 * (1 - f), 0.03 - f * 0.05, 0.5 - f * 1.65], (f) => [0.05, -0.05 + f * 0.05, -0.72 - f * 0.4], 0);
    if (soft) row(quills - 1, 0.25 + (stage - 13) * 0.02, 0.062, 0.035, { dye: (f) => blend('#36b3a6', '#8ff0d8', f), rim: '#effff2', glow: 0.25, edge: 0.7 }, (f) => [0.07 + 0.08 * (1 - f), 0.03 - f * 0.05, 0.42 - f * 1.5], (f) => [0.03, -0.04 + f * 0.06, -0.7 - f * 0.4], 0.055);
    row(4, 0.19, 0.064, 0.07, { dye: (f) => blend(c, tones.light, f), rim: '#fffaf0', glow: 0.15, edge: 0.6 }, (f) => [0.02 + 0.08 * (1 - f), 0.03 - f * 0.03, 0.3 - f * 1.4], (f) => [0.0, -0.02 + f * 0.05, -0.62 - f * 0.45], 0.1);
    o.wings.push({ joint, d, ready: fan(joint, rows, d) });
    const leg = group(body, d * 0.125 * k, base + 0.09, 0.03, true);
    o.legs.push({ leg, d });
    sweep(leg, beakGold, [[0, 0.04, 0], [0, -0.03, 0.012], [0, -base - 0.05, 0]], [0.05, 0.034, 0.028], 7, 3);
    foot(leg, -base - 0.09, 0.95, beakGold);
    if (stage === 14) oval(leg, { c: [c, tones.light] }, 0, 0.02, 0, 0.1, 0.12, 0.11, 12);
  }
  // What grows on top: curls of down first, then three real feathers with a
  // drop of light on each.
  if (tuft)
    for (let i = 0; i < tuft; i++) {
      const f = i / (tuft - 1) - 0.5,
        l = 0.2 + 0.09 * (1 - Math.abs(f) * 2) + (soft ? 0.05 : 0),
        curl = f || 0.12;
      plume(o.crest, { c: (x, y, z, q) => (q < 0.3 ? blend(tones.light, '#ffb97c', q / 0.3) : blend('#ffb97c', '#fff3c4', (q - 0.3) / 0.7)), glow: 0.2, flow: 0.06, phase: 0.1 * i }, [[f * 0.07, -0.08, 0.02 - Math.abs(f) * 0.05], [f * 0.15, l * 0.42, 0.04], [f * 0.3 + curl * 0.06, l * 0.88, 0.0], [f * 0.4 + curl * 0.34, l * 0.96, -0.08]], (q) => 0.031 * Math.sin(pi * Math.min(1, 0.05 + q * 0.95) ** 1.3) + 0.002, { steps: 13, cup: 0.35 });
    }
  o.crest.position.set(0, 0.315, 0.0);
  // A cap of short down lies round the root of what grows on top.
  for (const [r, l, n, y] of [[0.05, 0.13, 7, -0.028], [0.02, 0.1, 5, -0.008]])
    for (let i = 0; i < n; i++) {
      const a = (i / n) * tau + r * 9,
        [q, z] = [Math.sin(a), Math.cos(a)];
      leaf(head, { c: [blend(tones.shade, c, 0.45), tones.light], glow: 0.16 }, [q * r, 0.315 + y, z * r], [q * (r + l), 0.285 + y - r * 0.5, z * (r + l)], 0.036, { steps: 4, shape: 0.9, face: [q * 0.4, 1, z * 0.4], bow: [0, 0.022, 0], cup: 0.3 });
    }
  if (crests) crest(o.crest, { n: 3, tall: 0.46, tones, tips: 0.8 });
  if (plumes) o.tail.add(...train({ n: 3, long: 0.52, tones, tips: 1, sway: 0.4, wide: 0.08, low: 0.5 }).children);
  else
    for (let i = 0; i < 3; i++) leaf(o.tail, { c: ['#ffa562', '#ffeab4'], glow: 0.15 }, [0, 0, 0], [(i - 1) * 0.15, 0.17, -0.13], 0.055, { steps: 4, shape: 1, face: [0, 0.4, 0.9], bow: [0, 0.03, -0.03] });
  o.tail.position.set(0, base + 0.42 * k, -0.4 * k);
  if (stage === 12) shell(o.still);
  o.height = base + 1.25 * k;
}
// A crest like a flame in a light wind: slender plumes that spread like the
// rays of a rising sun, sweep back in one curve and curl at the ends. Long and
// short ones take turns. In a crown the long ones carry an eye of teal.
function crest(g, { n, tall, tones, tips, crown }) {
  const mid = (n - 1) / 2;
  for (let i = 0; i < n; i++) {
    const f = (i - mid) / mid,
      short = n > 3 ? Math.abs(i - mid) % 2 : 0,
      l = tall * (1 - 0.24 * f * f) * (short ? 0.7 : 1),
      a = f * (0.5 + 0.03 * n),
      phase = 0.1 * i,
      flow = (q) => 0.16 * q * q,
      wide = (q) => (0.02 + tall * 0.03) * (0.16 + 0.84 * Math.sin(pi * q ** 1.9)) * Math.min(1, (1 - q) * 3.4 + 0.02),
      end = crown && !short ? 0.605 : 0.92,
      quill = (q) => 0.0068 * Math.min(1, (q - 0.1) * 5, (end - q) * 9 + 0.03) * (1.3 - q),
      eye = (q) => 0.68 * wide(q) * Math.sqrt(Math.max(0, Math.sin((pi * (q - 0.58)) / 0.37))),
      // How high the roof of the feather is under the edges of what lies on it.
      on = (w, over) => (q) => over + 0.3 * (wide(q) - w(q)),
      reach = [0, 0.1, 0.27, 0.5, 0.8, 1.1],
      path = [0, 0.32, 0.6, 0.81, 0.92, 0.92].map((up, k) => [
        f * 0.018 + l * Math.sin(a) * reach[k],
        -0.05 + l * (Math.cos(a * 0.9) * up - f * f * [0, 0, 0.01, 0.05, 0.15, 0.34][k]),
        0.02 - 0.03 * Math.abs(f) + (short ? -0.026 : 0) - l * [0, 0.05, 0.18, 0.42, 0.76, 1.14][k],
      ]),
      face = [Math.sin(a) * 0.3, 0.3, 0.9];
    plume(g, { c: (x, y, z, q) => (q < 0.45 ? blend(tones.shade, '#ff8d58', q / 0.45) : q < 0.8 ? blend('#ff8d58', '#ffc873', (q - 0.45) / 0.35) : blend('#ffc873', '#fff3bf', (q - 0.8) / 0.2)), glow: (q) => 0.14 + 0.5 * tips * q * q, flow, phase }, path, wide, { face, steps: 18, cup: 0.3 });
    plume(g, { c: (x, y, z, q) => (q < 0.34 ? blend(tones.shade, '#ffbe92', (q - 0.12) * 4.5) : blend('#ffbe92', '#fff6cc', (q - 0.34) * 1.9)), glow: 0.4, flow, phase }, path, quill, { face, steps: 10, cup: 0.5, part: [0.12, end], lift: on(quill, 0.005) });
    if (crown && !short) plume(g, { c: (x, y, z, q) => blend('#17a3a0', '#a9ffe6', (q - 0.6) * 2.8), glow: 0.5, shine: 0.6, flow, phase }, path, eye, { face, steps: 9, cup: 0.3, part: [0.58, 0.95], lift: on(eye, 0.003) });
  }
}
// The train leaves the back as one stem and opens like a bouquet of long
// plumes, some low over the grass and some lifted. They are set round a curve
// like the ribs of an open fan, so there is always one that faces the viewer.
// It runs along +x of its own joint, like the tails of the older friends, and a
// wave travels down the plumes.
function train({ n, long, tones, tips = 0, eyes, sway = 1, wide = 0.1, low = 0.7 }) {
  const g = group(null);
  g.userData.spines = [];
  for (let order = 0; order < n; order++) {
    // Outer plumes first, so the middle ones lie on top.
    const i = order % 2 ? n - 1 - (order >> 1) : order >> 1,
      f = n > 1 ? (i / (n - 1)) * 2 - 1 : 0,
      l = long * (1 - 0.16 * f * f - 0.07 * (i % 2)),
      phase = 0.08 * i,
      tilt = 0.5 * f,
      face = [0, 0.55 * Math.cos(tilt) + 0.49 * Math.sin(tilt), 0.84 * Math.cos(tilt) - 0.87 * Math.sin(tilt)];
    const turn = (u) => {
      const fall = Math.min(1, u * 1.7),
        round = 0.15 * l * u * (1 - f * f),
        y = 0.2 * Math.sin(pi * Math.min(1, u * 2.1)) - (low - 0.12) * fall * fall * (3 - 2 * fall) * (1 - 0.3 * Math.max(0, f)) + (f + 1) * 0.17 * l * u ** 2 + 0.34 * l * Math.max(0, u - 0.6) ** 1.7 * (1.4 - 0.5 * f) + 0.5 * round,
        floor = -low;
      // Low plumes glide along the ground instead of into it.
      return [l * (u - 0.08 * u * u), y < floor + 0.16 ? floor + 0.16 * Math.exp((y - floor - 0.16) / 0.16) : y, -f * 0.32 * l * u + order * 0.006 + 0.16 * l * Math.sin(u * pi) + 0.5 * round];
    };
    const path = [0, 0.12, 0.26, 0.42, 0.58, 0.72, 0.86, 1].map(turn),
      deep = i % 2 ? '#e24a58' : '#f0644e',
      dye = (x, y, z, q) => (q < 0.28 ? blend('#ffb862', '#ff9450', q / 0.28) : q < 0.6 ? blend('#ff9450', deep, (q - 0.28) / 0.32) : blend(deep, eyes ? '#9a4fae' : '#ffcf86', (q - 0.6) / 0.4)),
      flow = (q) => 0.6 * sway * q * q,
      w = wide * (0.82 + 0.16 * long);
    plume(g, { c: dye, glow: (q) => 0.2 + 0.3 * tips * q, flow, phase }, path, (q) => w * (0.2 + 0.8 * Math.sin(pi * Math.min(1, q * 0.97) ** 1.6)) * (q > 0.97 ? 0.3 : 1), { face, steps: long > 1 ? 20 : 13, cup: 0.22 });
    for (const side of sides) plume(g, { c: ['#ffdf94', '#fffbe0'], glow: 0.55, flow, phase }, path.map(([x, y, z]) => [x, y + side * face[1] * 0.022, z + side * face[2] * 0.024]), (q) => 0.012 * (1.15 - q), { face, steps: long > 1 ? 10 : 7, cup: 0.5 });
    if (!f) g.userData.end = path.at(-1);
    g.userData.spines[i] = path;
    if (!tips) continue;
    // Every plume ends in a drop of light: gold, dusk and teal, one within the
    // other, on both faces.
    const end = path.at(-1),
      from = turn(0.8),
      grow = 0.7 + 0.22 * long,
      ring = (c, a, b, width, lift, glow) => {
        for (const d of sides) {
          const at = (k) => end.map((v, j) => v + (from[j] - v) * k + d * lift * face[j]);
          plume(g, { c, glow, shine: 0.5, flow: (q) => 0.6 * sway * (1 - 0.2 * (a + (b - a) * q)) ** 2, phase }, [at(a), at((a + b) / 2), at(b)], (q) => width * Math.sqrt(Math.max(0, 1 - (2 * q ** 0.8 - 1) ** 2)), { face: face.map((v) => v * d), steps: 8, cup: 0.12, single: true });
        }
      };
    ring(['#ffbf55', '#fff3b8'], 1.1, -0.55, (eyes ? 0.125 : 0.085) * grow, 0.02, 0.5);
    if (eyes) ring(['#6f45b4', '#b474d6'], 0.86, -0.34, 0.094 * grow, 0.034, 0.32);
    ring(['#1f9d98', '#a4ffe4'], 0.62, -0.14, (eyes ? 0.062 : 0.045) * grow, 0.048, 0.5);
    if (i % 2 === 0) halo(g, eyes ? '#ffcf80' : '#ffdf9a', ...end.map((v, j) => v + (from[j] - v) * 0.3 + (j === 2 ? 0.1 : 0)), eyes ? 0.55 : 0.36, 0.24);
  }
  return g;
}
function bird(o) {
  const { body, head, wear, stage, tones, blink } = o,
    { leg: b, neck: n, slim: w, head: h, wing: span, crest: crests, tall, plumes, train: long, tips = 0, bib = 1, mane, eyes, crown } = wear,
    c = tones.body;
  // A lifted breast, a slim waist and a rump that runs into the train.
  sculpt(
    body,
    [
      [0, b + 0.45, 0.13, 0.235 * w, 0.265, 0.235, c],
      [0, b + 0.35, -0.1, 0.215 * w, 0.2, 0.31, c],
      [0, b + 0.37, -0.26, 0.15, 0, b + 0.46, -0.6, 0.06, c],
      [-0.115 * w, b + 0.17, -0.03, 0.095, 0.15, 0.13, c],
      [0.115 * w, b + 0.17, -0.03, 0.095, 0.15, 0.13, c],
    ],
    { cell: 0.055, soft: 0.11, paint: coat(tones, (p, q) => q.z * 1.5 - 0.5 - Math.abs(p[0]) * 1.5 + (b + 0.42 - p[1]) * 1.3) },
  );
  const neck = group(body, 0, b + 0.52, 0.12, true);
  o.neck = neck;
  // The neck of a swan: forward out of the breast, back, and forward again
  // under the chin.
  const curve = [[0, -0.02, 0.02], [0, 0.13 + n * 0.16, 0.105 + n * 0.05], [0, 0.17 + n * 0.45, 0.065 - n * 0.02], [0, 0.19 + n * 0.74, 0.01 - n * 0.02], [0, 0.22 + n, 0.03 + n * 0.02], [0, 0.31 + n, 0.012 + n * 0.02]],
    r = [0.19 * w, 0.136, 0.098, 0.082, 0.08, 0.075],
    middle = (y) => {
      const i = Math.max(0, Math.min(4, curve.findIndex((p) => p[1] > y) - 1));
      return curve[i][2] + ((curve[i + 1][2] - curve[i][2]) * (y - curve[i][1])) / (curve[i + 1][1] - curve[i][1]);
    };
  const throat = sculpt(neck, curve.slice(1).map((p, i) => [...curve[i], r[i], ...p, r[i + 1], c]), {
    cell: 0.045,
    soft: 0.07,
    paint: (p, q, tone) => blend(coat(tones, () => q.z * 1.7 - 0.35 - Math.abs(p[0]) * 3)(p, q, tone), tones.shade, 0.4 * clamp(-q.z * 1.2, 0, 1)),
  });
  neck.add(head);
  head.position.set(0, 0.22 + n + 0.14, 0.09 + n * 0.02);
  head.scale.setScalar(h);
  o.face = face(head, { tones, age: 'grown', stage, blink });
  // Soft breast feathers melt from the cream of the neck into the body.
  for (let row = bib; row >= 0; row--) {
    const count = 8 - (row % 2),
      low = row / Math.max(1, bib);
    for (let i = 0; i < count; i++) {
      const f = (i / (count - 1)) * 2 - 1,
        a = f * (1.85 - row * 0.1),
        y = 0.14 - row * 0.095 + 0.05 * f * f,
        rr = 0.158 * w + row * 0.028,
        x = Math.sin(a),
        z = Math.cos(a),
        s = 0.23 * (1 - 0.22 * f * f),
        warmth = clamp(0.1 + 0.5 * Math.abs(f) + 0.45 * low, 0, 1);
      leaf(neck, { c: [blend('#fff6e4', c, warmth * 0.7), blend('#fffdf6', tones.light, warmth)], glow: 0.24 }, [x * rr, y, 0.045 + z * rr], [x * (rr + 0.04 - low * 0.02), y - s, 0.045 + z * (rr + 0.05 - low * 0.03)], 0.078, { steps: 5, shape: 1.25, face: [x, 0.15, z], bow: [x * 0.022, 0, z * 0.022], cup: 0.2 });
    }
  }
  if (mane)
    // A mane of long silk streams from her nape as if there were always a wind.
    for (let i = 0; i < 5; i++)
      for (const d of sides) {
        const f = i / 4,
          y = 0.2 + n - f * n * 0.6,
          z = middle(y) - 0.05,
          l = 0.44 + 0.1 * Math.sin(pi * f) + 0.03 * d,
          out = 0.022 + 0.008 * i;
        plume(neck, { c: (p, q, r, u) => (u < 0.5 ? blend('#ff8a5c', '#ffb46e', u * 2) : blend('#ffb46e', '#fff2c0', u * 2 - 1)), glow: (q) => 0.25 + 0.4 * q, flow: (q) => 0.2 * q * q, phase: 0.12 * i + (d > 0 ? 0.05 : 0) }, [[d * out * 0.5, y + 0.01, z + 0.03], [d * out, y - 0.035, z - l * 0.2], [d * (out + 0.04), y - l * 0.3, z - l * 0.56], [d * (out + 0.085), y - l * 0.52, z - l * 0.86], [d * (out + 0.14), y - l * 0.46, z - l * 1.18]], (q) => 0.044 * Math.sin(pi * Math.min(1, 0.3 + q * 0.7) ** 1.15) + 0.001, { face: [d * 0.9, 0.35, 0.2], steps: 10, cup: 0.3 });
      }
  if (eyes) {
    // A fine gold torc with a teal drop, from nineteen on.
    const at = 0.2 + n * 0.3,
      touch = skin(throat),
      ring = Array.from({ length: 11 }, (_, i) => {
        const a = -2.2 + (i / 10) * 4.4,
          y = at - 0.05 * Math.cos(a),
          { point } = touch([Math.sin(a), y, middle(y) + Math.cos(a)], [-Math.sin(a), 0, -Math.cos(a)]);
        return [point[0] + Math.sin(a) * 0.006, y, point[2] + Math.cos(a) * 0.006];
      });
    sweep(neck, { c: gold, shine: 1 }, ring, [0.006, 0.01, 0.012, 0.014, 0.016, 0.019, 0.016, 0.014, 0.012, 0.01, 0.006], 7, 2);
    const gem = group(neck, 0, ring[5][1] - 0.06, ring[5][2] + 0.03);
    gem.rotation.x = -0.25;
    diamond(gem, { c: gold, shine: 1 }, 0, 0, 0, 0.046, 0.07, 0.022);
    diamond(gem, { c: ['#1fa59b', '#c5fff0'], glow: 0.5, shine: 1 }, 0, 0, 0.014, 0.031, 0.049, 0.02);
  }
  o.crest.position.set(0, 0.2, -0.03);
  crest(o.crest, { n: crests, tall, tones, tips: tips || 0.35, crown });
  if (crown) {
    // Regal: a low diadem, a fine band with five small flames of gold.
    const band = (a) => 0.15 + 0.022 * Math.cos(a * 2);
    const lie = (a, y) => {
      const { point } = o.face.find([Math.sin(a), y, Math.cos(a) - 0.06], [-Math.sin(a), 0, -Math.cos(a)]);
      return [point[0] + Math.sin(a) * 0.003, y, point[2] + Math.cos(a) * 0.003];
    };
    sweep(head, { c: gold, glow: 0.3, shine: 1 }, Array.from({ length: 9 }, (_, i) => lie(i * 0.3 - 1.2, band(i * 0.3 - 1.2))), [0.001, 0.0036, 0.0048, 0.0054, 0.0062, 0.0054, 0.0048, 0.0036, 0.001], 6, 2);
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.36,
        q = group(head, ...lie(a, band(a)));
      q.rotation.set(-0.5, a, -i * 0.12, 'YXZ');
      leaf(q, { c: gold, glow: 0.3, shine: 1 }, [0, -0.004, 0], [0, 0.082 - 0.014 * Math.abs(i), -0.004], 0.017, { steps: 4, shape: 0.6 });
      oval(q, { c: i % 2 ? '#58dcc6' : '#ffb347', glow: 0.55, shine: 1 }, 0, 0.016, 0.006, 0.0085, 0.012, 0.007, 8);
    }
  }
  // Wings: long flight feathers along the hand and the arm, and shorter rows
  // over their roots on both faces, because in flight she shows her back. Folded,
  // they all lie on each other, so every feather then gets a layer of its own.
  const line = [[0, 0], [0.3, 0.17], [0.62, 0.35], [0.92, 0.43], [1.1, 0.4]],
    arm = (s) => {
      const i = Math.min(3, Math.floor(s * 4)),
        f = s * 4 - i;
      return [0, 1].map((k) => line[i][k] + (line[i + 1][k] - line[i][k]) * f);
    },
    // A sunset runs down every long feather: dusk, rose, coral and light.
    dusk = (...c) => (f) => {
      const k = Math.min(c.length - 1.001, f * (c.length - 1)),
        i = Math.floor(k);
      return blend(c[i], c[i + 1], k - i);
    },
    lamp = (q) => 0.16 + tips * 0.45 * clamp((q - 0.6) / 0.35, 0, 1),
    end = tips ? '#ffc25e' : '#ffb566',
    quills = [],
    // Folded, the tips of a row lie on a curve round the shoulder, so the closed
    // wing is a smooth drop with a scalloped pattern.
    rest = (far, turn, lie, l) => {
      const reach = far * (1 - 0.32 * (turn + 0.16) ** 2),
        a = turn * lie - 0.03;
      return [reach * Math.cos(turn) - 0.04 - l * Math.cos(a), reach * Math.sin(turn) * 0.78 - 0.04 - l * Math.sin(a), a];
    },
    row = (n, faces, at, deep, feather) => {
      for (const face of faces.length > 1 ? [0] : faces)
        for (let i = 0; i < n; i++) {
          const f = i / (n - 1),
            q = feather(f),
            [x, y] = arm(q.s);
          quills.push({ ...q, z: at * (face || 1) - i * 0.0012 * (face || 1), faces, open: [x + q.a[1], y + q.a[2], q.a[0]], fold: [...rest(q.rest[0], q.rest[1], q.rest[2] ?? 0.8, q.l), face < 0 ? 0.06 - deep - i * 0.0044 : deep + i * 0.0044], late: 0.55 - f * 0.55 });
        }
    };
  const flight = { dye: dusk('#ee7a62', eyes ? '#c4508c' : '#dd4c66', eyes ? '#ea5a70' : '#f4695e', '#ff9560', end), rim: '#ffedb0', glow: lamp, edge: 0.62 },
    second = { dye: dusk('#ff9f70', '#ee6a66', '#fb8560', '#ffb06c', end), rim: '#fff0bd', glow: lamp, edge: 0.62 },
    cover = { dye: dusk('#f0785f', '#ff8d5c', '#ffb068'), rim: '#ffefbc', glow: 0.22, edge: 0.6 },
    band = { dye: dusk('#ffb68a', '#6fd3c0', '#3bb9ae'), rim: '#f0fff4', glow: 0.3, edge: 0.72 },
    small = { dye: dusk('#ff9f6c', '#ffc48c', '#ffe0aa'), rim: '#fffbe6', glow: 0.22, edge: 0.7 },
    lead = { dye: dusk('#ffcf98', '#ffe2b4', '#fff4da'), rim: '#ffffff', glow: 0.24, edge: 0.7 };
  row(17, [1, -1], 0, 0.0, (f) => {
    const hand = f < 0.5,
      k = hand ? f * 2 : f * 2 - 1;
    return hand
      ? { s: mix(1, 0.67, k), a: [mix(0.42, -0.7, k), 0, -0.02], l: mix(1.24, 1.02, k), w: 0.092, c: flight, bow: 0.055, rest: [mix(1.5, 1.24, k), mix(-0.3, -0.2, k)] }
      : { s: mix(0.63, 0.04, k), a: [mix(-0.78, -1.54, k), 0, -0.02], l: mix(1, 0.68, k), w: 0.106, c: second, bow: 0.04, rest: [mix(1.16, 0.86, k), mix(-0.36, 0.2, k)] };
  });
  for (const face of [1, -1]) {
    row(12, [face], 0.032, 0.08, (f) => ({ s: mix(0.98, 0.05, f), a: [mix(0.36, -1.5, f), 0, -0.015], l: mix(0.62, 0.42, f), w: 0.084, c: cover, bow: 0.05, rest: [0.74, mix(-0.66, 0.32, f)] }));
    row(9, [face], 0.058, 0.14, (f) => ({ s: mix(0.97, 0.05, f), a: [mix(0.26, -1.48, f), 0, -0.01], l: mix(0.42, 0.33, f), w: 0.074, c: band, bow: 0.03, rest: [0.52, mix(-0.88, 0.44, f)] }));
    row(9, [face], 0.082, 0.185, (f) => ({ s: mix(0.98, 0.04, f), a: [mix(0.3, -1.42, f), 0, 0], l: mix(0.29, 0.25, f), w: 0.066, c: small, bow: 0.03, rest: [0.37, mix(-1.1, 0.62, f)] }));
    // The front edge is a smooth line of small feathers that point outwards.
    row(9, [face], 0.106, 0.23, (f) => ({ s: mix(0.99, 0.0, f), a: [mix(-0.12, 0.3, f), -0.05, 0.01], l: mix(0.2, 0.24, f), w: 0.062, c: lead, bow: 0.02, round: true, rest: [0.24, mix(-1.35, 0.95, f), 0.4] }));
  }
  for (const d of sides) {
    const joint = group(body, d * 0.185 * w, b + 0.58, 0.05, true);
    joint.rotation.order = 'YXZ';
    joint.scale.setScalar(span);
    o.wings.push({ joint, d, ready: fan(joint, quills.map((q) => ({ ...q })), d) });
    const leg = group(body, d * 0.115 * w, b + 0.05, 0.0, true);
    o.legs.push({ leg, d });
    // Feathered thigh, slim shank, neat foot.
    sculpt(leg, [[0, 0.04, 0, 0.095, 0, -0.13, 0.012, 0.042, c]], { cell: 0.045, soft: 0.05, paint: coat(tones) });
    for (const a of [-1.3, -0.45, 0.45, 1.3]) leaf(leg, { c: [c, tones.light], glow: 0.12 }, [Math.sin(a) * 0.055, -0.05, Math.cos(a) * 0.055], [Math.sin(a) * 0.05, -0.205, Math.cos(a) * 0.055], 0.04, { steps: 4, face: [Math.sin(a), 0, Math.cos(a)], shape: 0.9 });
    sweep(leg, beakGold, [[0, -0.1, 0.01], [0, -0.2, -0.008], [0, -b - 0.01, 0.0]], [0.03, 0.021, 0.024], 7, 3);
    foot(leg, -b - 0.05, 0.95, beakGold);
  }
  o.tail.position.set(0, b + 0.44, -0.5);
  const plumage = train({ n: plumes, long, tones, tips: tips || 0.3, eyes, wide: 0.088, low: b + 0.4 });
  o.end = plumage.userData.end;
  o.plumes = plumage.userData.spines;
  o.tail.add(...plumage.children);
  if (stage >= 18) {
    // Golden light settles round her.
    halo(body, '#ffc873', 0, b + 1.05, -0.5, stage === 20 ? 3.1 : 2.6, stage === 20 ? 0.24 : 0.14);
    for (let i = 0; i < (stage === 20 ? 9 : 5); i++) halo(body, i % 2 ? '#fff0b8' : '#ffb27a', Math.cos(i * 1.7) * (0.8 + (i % 3) * 0.3), b + 0.2 + ((i * 0.37) % 1) * 1.2, Math.sin(i * 1.7) * 0.6, 0.14, 0.7, 0.2);
  }
  o.height = b + 0.74 + n + 0.45;
}
export function createPhoenix(parent, stage) {
  const root = group(parent, 0, 0, 0, true),
    body = group(root, 0, 0, 0, true),
    shade = group(root, 0, 0, 0, true),
    isEgg = stage < 12,
    isChick = stage < 15,
    wear = forms[stage] ?? { size: 1.5 },
    shadowMesh = shadow(shade, 0, 0, isEgg ? 1.05 : isChick ? 0.85 : 1.15, isEgg ? 0.8 : 0.72),
    light = group(body, 0, 0, 0, true);
  // First she leans forward, then to a side, and then she turns.
  body.rotation.order = 'YZX';
  const o = { body, wear, stage, blink: [], wings: [], legs: [], tones: warm[isChick ? 'chick' : stage < 17 ? 'young' : 'grown'], still: group(root, 0, 0, 0, true), height: 1.5 };
  if (isEgg) egg(body, light);
  else {
    o.head = group(body, 0, 0, 0, true);
    o.crest = group(o.head, 0, 0, 0, true);
    o.tail = group(body, 0, 0, 0, true);
    if (isChick) chick(o);
    else bird(o);
    if (stage >= 16) for (const [x, y, z, s] of [[-0.44, 0.53, 0.07, 0.092], [0.42, 0.3, 0.14, 0.07]]) spark(o.head, x, y, z, s, '#fff0b0');
  }
  batch(root, 'actor');
  rig(root, [root], 4);
  const wings = o.wings.map(({ joint, d, ready }) => ({ joint, d, pose: ready() }));
  const { head, neck, crest: tuft, tail, legs, blink } = o,
    { happy, dream } = o.face ?? {},
    size = wear.size,
    b = wear.leg ?? 0,
    [xx, yy, zz] = [vec(1, 0, 0), vec(0, 1, 0), vec(0, 0, 1)],
    pivot = vec(0, 0, 0),
    lean = shade.quaternion.clone(),
    own = lean.clone(),
    bit = lean.clone(),
    half = lean.clone().setFromAxisAngle(yy, pi),
    spin = (q, axis, angle) => q.multiply(bit.setFromAxisAngle(axis, angle));
  // Values that glide towards their goal, so she never snaps between poses.
  // `level` goes from 0, upright in the air, to 1, stretched out in flight.
  const now = { open: 0, yaw: isChick ? -0.12 : -0.95, air: 0, level: 0, cruise: 0, beat: 0, aloft: 0, side: 0, across: 0, free: 0 };
  let last = -1;
  function update(t, { walk = 0, fly = false, rest = '', altitude = 0, inside = false, hop = 0, air = 0, weight = 1, swim = 0, sip = 0, slope = 0, near = 0, touch = 0, shrink = 0, act = calm, free = false, level: stretch } = {}) {
    const dt = clamp(t - last, 0, 0.1),
      ease = (from, to, speed) => (dt ? from + (to - from) * (1 - Math.exp(-dt * speed)) : to);
    last = t;
    const breath = Math.sin(t * 2.2),
      sleep = rest === 'sleep' ? weight : 0,
      sit = Math.max(rest === 'sit' ? weight : sleep, swim * 0.9),
      scale = size * (inside ? 0.536 : 1) * (1 - 0.12 * sleep) * (1 - 0.6 * swim) * (1 - shrink);
    if (isEgg) {
      // It hums with light, leans towards a friend and rocks when touched.
      const rock = 0.02 * breath + near * 0.075 * Math.sin(t * 4.4) + touch * 0.2 * Math.sin(t * 11);
      body.rotation.set(0, 0.12 * near * Math.sin(t * 1.7) + act.turn, rock);
      body.position.y = altitude + hop + touch * 0.12 * Math.abs(Math.sin(t * 11));
      body.scale.set(scale * (1 + 0.012 * breath), scale * (1 - 0.012 * breath), scale);
      light.scale.setScalar(1 + 0.05 * breath + 0.18 * near + 0.4 * touch);
    } else {
      // In a show she is `free` to look anywhere: then her train follows
      // straight behind her, and nothing turns her towards the viewer.
      now.free = ease(now.free, Number(free), 7);
      const loose = 1 - now.free,
        way = root.rotation.y * root.scale.x * loose,
        front = balance(root, now, ease) * loose,
        quick = isChick ? 11 : 7.6,
        step = Math.sin(t * quick) * walk,
        bounce = isChick && stage > 12 ? Math.abs(Math.sin(t * quick * 0.5)) ** 0.8 * walk : Math.abs(step) * 0.35,
        lift = Math.max(air, 0),
        aloft = fly || altitude > 0.4;
      // Flying to a side she stretches out; on the spot and on a turn she rises
      // upright, with open wings.
      if (stretch !== undefined) now.cruise = stretch;
      else if (!fly || walk < 0.2 || (!free && Math.abs(way) < 0.3)) now.cruise = 0;
      else if (free || Math.abs(way) > 0.5) now.cruise = 1;
      // The beat dies down while she settles, it does not stop at once.
      now.aloft = (aloft || now.air > 0.01) && dt ? now.aloft + dt : 0;
      now.air = ease(now.air, aloft ? 1 : 0, 5);
      now.level = ease(now.level, now.cruise, 3.4);
      now.open = ease(now.open, Math.max(aloft ? 1 : 0, act.spread, lift * (isChick ? 0.95 : 0.7), isChick ? 0.12 + bounce * 0.5 : 0) * (1 - sleep), aloft ? 6 : 7);
      now.yaw = ease(now.yaw, isChick ? -0.12 * (1 - walk) * front : aloft ? -0.62 * way * (1 - now.cruise) : (1.9 * now.across - 0.95 - way) * (1 - walk) * (1 - sit * 0.4) * loose, 6);
      const level = now.level * now.air,
        total = way + now.yaw,
        crouch = (b + 0.02) * (0.82 * sit + (isChick ? 0 : 0.24 * sleep)),
        squash = act.squash + (lift ? -0.07 * lift : 0) + (isChick ? bounce * -0.05 + (walk - bounce) * 0.04 * walk : 0),
        // Strong beats first; on a long way she glides for a while in between.
        effort = !dt ? 0 : now.aloft < 1 ? 1.22 - 0.22 * now.aloft : 1 - now.level * 0.9 * (0.5 - 0.5 * Math.cos(clamp(now.aloft - 1.5, 0, 99) * 1.75));
      // The wings come down faster than they rise.
      now.beat = now.aloft ? (now.beat + dt * (0.5 + 0.42 * effort)) % 1 : 0;
      const turn = now.beat < 0.44 ? now.beat / 0.44 : 1 + (now.beat - 0.44) / 0.56,
        high = effort * Math.cos(turn * pi),
        push = effort * Math.sin(turn * pi),
        pitch = now.air * mix(-0.46, 0.1, level);
      body.scale.set(scale * (1 + squash * 0.5), scale * (1 - squash + breath * 0.008), scale * (1 + squash * 0.5));
      body.rotation.set(pitch + act.lean + 0.1 * lift + 0.05 * sleep + (isChick ? 0 : 0.03 * walk * (1 - now.air)), now.yaw + act.turn, act.roll + (isChick ? 0.09 : 0.035 * (1 - now.air)) * step + swim * 0.05 * breath + 0.42 * level * Math.sin(way));
      // In the air she turns about her heart, not about her feet.
      const heart = scale * (b + 0.42);
      pivot.set(0, heart, 0).applyEuler(body.rotation);
      body.position.set(-pivot.x * now.air, altitude + hop + scale * (act.lift - crouch) + 0.02 + bounce * (isChick ? 0.24 : 0.12) * (1 - now.air) + now.air * (heart - pivot.y - 0.075 * scale * high), -pivot.z * now.air);
      if (neck) {
        neck.rotation.x = 0.03 * breath + 0.05 * Math.sin(t * quick * 2) * walk * (1 - now.air) + now.air * (mix(0.3, 0.58, level) + 0.05 * high) + sleep * 0.34 + act.nod * 0.5 + sip * 0.3;
        // Asleep, she tucks her head back towards one wing.
        neck.rotation.z = sleep * -0.42;
        neck.rotation.y = act.look * 0.35 + sleep * 0.5 - (1 - sleep) * total * mix(0.25, 0.08, walk);
      }
      const facing = isChick ? 0.1 : -total * mix(0.45, 0.2, walk),
        nod = (isChick ? -0.2 : mix(-0.24, mix(0.06, -0.7, level), now.air)) + 0.04 * Math.sin(t * 1.3) + sleep * (neck ? 0.16 : 0.3) + act.nod * (neck ? 0.7 : 1) + sip * 0.3,
        // The viewer looks down at her. Thrown back too far, her face would be
        // behind her chin, so the rest of the way up is her neck's alone.
        over = Math.max(0, -0.28 - nod - pitch - act.lean - (neck?.rotation.x ?? 0));
      head.rotation.set(nod + over - 0.22 * Math.tanh(over / 0.22), facing * (1 - sleep) + 0.1 * Math.sin(t * 0.63) * (1 - walk) + act.look * 0.65, 0.06 * Math.sin(t * 0.9) + act.tilt - (isChick ? 0.05 * step : 0) + sleep * (neck ? -0.2 : 0.12));
      tuft.rotation.set(0.05 * breath - 0.12 * act.shine - now.air * mix(0.1, 0.42, level) - 0.2 * lift - 0.75 * sleep, 0, 0.04 * Math.sin(t * 1.9) + 0.05 * step);
      tuft.scale.set((1 + 0.12 * act.shine) * mix(1, 0.6, level), 1 + 0.12 * act.shine, 1);
      // The fan leans back a little, and on her other side it rolls over, so that
      // it is open to the viewer again. In the air it streams behind her.
      const back = (isChick && !wear.tail ? 0 : mix(1.5, trailing(mix(1.08, 1.38, level), total, now.across), loose)) + 0.1 * Math.sin(t * 1.25) + act.wag * 0.35 * Math.sin(t * 7) - 0.1 * step * (1 - now.air);
      own.identity();
      spin(own, xx, -pitch);
      spin(own, yy, back);
      spin(own, xx, now.across * mix(0.7, 1.4, level));
      // It hangs as low as there is air under her, so it never dips into the
      // grass when she lands, and stays level when she sways in a dance.
      spin(own, zz, 0.04 * Math.sin(t * 1.6) + 0.12 * (wear.train ?? 0.5) * now.across + crouch * 0.3 + Math.min(now.air, altitude / 2) * (mix(-0.5, 0.1, level) + 0.07 * push) - act.roll * Math.cos(back));
      tail.quaternion.copy(own);
      if (!isChick) tail.scale.set(1, mix(1, 0.62, level), inside ? 0.74 : 1);
      for (const { leg, d } of legs) {
        leg.rotation.x = (d * step * (isChick ? 0.75 : 0.55) * (1 - now.air) + now.air * (mix(0.78, 1.42, level) + d * 0.08 + 0.05 * push) + 0.35 * lift) * (1 - sit) - 1.25 * sit;
        leg.position.y = (isChick ? b + 0.11 : b + 0.05) + crouch * 0.72;
        leg.scale.y = 1 - (isChick ? 0.7 : 0.45) * sit;
      }
      const wave = Math.sin(t * (isChick ? (lift ? 24 : 17) : 12)),
        power = Math.max(lift, act.flutter, isChick ? bounce * 0.7 : 0);
      for (const { joint, d, pose } of wings) {
        const up = Math.max(act.raise * Number(d === act.hand), act.both),
          q = Math.max(now.open, up);
        if (isChick) {
          pose(q, -0.2 * q - power * q * 0.13 * Math.cos(t * 24 - 0.5), q * (0.1 + 0.16 * power * Math.max(0, wave)));
          // An open wing faces the viewer, whichever way she stands.
          joint.rotation.set(d * (q * 0.3 - (1 - q) * 0.1), (d > 0 ? 0 : pi) + d * (pi / 4) * (1 - q) + d * q * 0.14 - now.yaw * q * 0.8, q * (0.16 + 0.42 * power * wave + 0.62 * up) + 0.015 * breath);
          continue;
        }
        // On the way up the hand folds a little, and the tips always follow late.
        pose(q * (1 - 0.24 * now.air * Math.max(0, -push)), now.level * (-0.03 - 0.075 * push) - 0.02 * q, 0.12 * now.air * Math.max(0, -push), (1 - level) * (now.air * 0.055 * push + q * 0.03 * power * Math.cos(t * 12)));
        // One wing in words: beat, sweep back, droop, and lie down flat for a
        // level flight. The other one is its mirror image.
        own.identity();
        spin(own, zz, now.air * (mix(0.34, 0.24, level) + mix(0.5, 0.58, level) * high) + (1 - now.air) * q * (0.2 + 0.36 * power * wave + 0.62 * up) + (1 - q) * 0.05 + 0.012 * breath);
        spin(own, yy, mix(1.46, 0.16 + 0.14 * level, q));
        spin(own, zz, -0.16 * (1 - q));
        spin(own, xx, level * (1.42 + 0.2 * push));
        if (d < 0) {
          own.set(own.x, -own.y, -own.z, own.w);
          own.multiply(half);
        }
        lean.identity();
        spin(lean, xx, -pitch);
        spin(lean, yy, -0.8 * q * total * (1 - level));
        joint.quaternion.multiplyQuaternions(lean, own);
        joint.position.x = d * (0.185 + 0.045 * (1 - q)) * (wear.slim ?? 1);
      }
      lids(blink, happy, t, sleep, act.joy, 1.31, dream);
      light.scale.setScalar(1 + 0.2 * act.shine);
    }
    shadowMesh.material.opacity = (0.46 * (1 - sit * 0.6) * (1 - swim)) / (1 + altitude + hop);
    shade.scale.setScalar(scale);
    lean.setFromAxisAngle(zz, slope);
    shade.quaternion.setFromAxisAngle(yy, -root.rotation.y).multiply(lean);
    shade.position.y = slope ? 0.04 : 0;
    o.still.visible = !walk && !altitude && !inside && !rest && !swim;
    o.still.scale.setScalar(scale);
  }
  update(0);
  // Her light trails begin at the tips of both wings and at the end of the train.
  const spots = [vec(0, 0, 0), vec(0, 0, 0), vec(0, 0, 0)],
    lights = () => {
      wings.forEach(({ joint }, i) => joint.localToWorld(spots[i].set(2.2, 0.88, 0)));
      tail.localToWorld(spots[2].set(...o.end));
      return spots;
    };
  const mouth = (out) => (isEgg ? body.localToWorld(out.set(0, 0.8, 0.5)) : head.localToWorld(out.set(...o.face.tip)));
  return {
    root,
    update,
    mouth,
    head: head ?? body,
    train: tail,
    lights: o.end && lights,
    // What a show of Chapter Three may move by itself (spells.js).
    parts: { body, neck, crest: tuft, tail, legs, wings, jaw: o.face?.jaw, plumes: o.plumes, size },
    kind: 'phoenix',
    stage,
    egg: isEgg,
    canFly: stage >= 17,
    height: o.height * size,
    long: 0,
    reach: isEgg ? 0.7 : clamp((o.height * size) / 4.4, 0.6, 1),
    crown: o.face?.ball ?? [0, 1.02, 0, 0.42],
    // How she jumps: a short fluttering hop, with her wings doing the work.
    leap: isEgg ? { seconds: 0.731, height: 0.5 } : isChick ? { seconds: 0.86, height: stage > 12 ? 1.15 : 0.7, flutter: true } : { seconds: 1.05, height: 1.5, flutter: true },
  };
}
