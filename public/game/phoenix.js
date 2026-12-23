import { almond, awake, balance, calm, coat, fan, gold, lids, ovum, plume, sides, skin, smiles, trailing } from './anatomy.js';
import { rig } from './rig.js';
import { batch, blend, clamp, diamond, group, halo, leaf, lit, oval, pi, sculpt, shadow, spark, sweep, tau, vec } from './shape.js';

// Shaked's phoenix. A peach-and-gold chick grows into a tall sunset bird. Teal
// eyes, a sun drop on the brow and one teal row in the wing stay with her from
// the first day, so she is never mistaken for a recoloured dragon.
const warm = {
  chick: { shade: '#f08f57', body: '#ffc283', light: '#fff0c2', belly: '#fffaf0', blush: '#ff9686', line: '#c76a3e' },
  young: { shade: '#e8703f', body: '#ffa863', light: '#ffe09c', belly: '#fff8e6', blush: '#ff8a76', line: '#b9512f' },
  grown: { shade: '#d9573a', body: '#ff9556', light: '#ffd486', belly: '#fff5de', blush: '#ff806a', line: '#a9432a' },
};
const teal = { tilt: 0.12, pupil: [0.5, 0.62], white: ['#fffdf6', '#f2cdb2'], ring: '#0e5763', honey: ['#a6ffe4', '#1c9ea4'], dark: '#0b2c40', lash: '#7a2e27', under: '#dc8f60', brow: '#d5733f', rise: [1.62, 1.82, 1.68, 1.24], line: 0.92 };
const beakGold = { c: ['#ee8a2b', '#ffd873'], shine: 0.7 };

// One set of proportions per stage: every step changes the build, not only the
// size. `tips` lights the feather ends, `eyes` puts a jewel on every plume.
const forms = {
  12: { size: 1.5, body: 0.86, head: 1.06, leg: 0.1, tuft: 3, quills: 5 },
  13: { size: 1.56, body: 0.93, head: 1.04, leg: 0.13, tuft: 5, quills: 6, down: 1 },
  14: { size: 1.6, body: 0.98, head: 1, leg: 0.2, crest: 3, quills: 7, down: 1, tail: 3 },
  15: { size: 1.42, leg: 0.36, neck: 0.2, slim: 0.92, head: 1.42, wing: 0.66, crest: 3, tall: 0.4, plumes: 3, train: 0.98 },
  16: { size: 1.46, leg: 0.38, neck: 0.27, slim: 0.96, head: 1.36, wing: 0.74, crest: 5, tall: 0.48, plumes: 5, train: 1.25, tips: 1 },
  17: { wisps: 2, size: 1.48, leg: 0.4, neck: 0.38, slim: 1, head: 1.28, wing: 0.92, crest: 5, tall: 0.54, plumes: 5, train: 1.7, tips: 1, bib: 2 },
  18: { wisps: 2, size: 1.5, leg: 0.42, neck: 0.46, slim: 1.02, head: 1.25, wing: 1, crest: 5, tall: 0.6, plumes: 7, train: 2.1, tips: 1, bib: 3, mane: 1 },
  19: { wisps: 3, size: 1.52, leg: 0.42, neck: 0.5, slim: 1.03, head: 1.24, wing: 1.04, crest: 7, tall: 0.62, plumes: 7, train: 2.4, tips: 1, bib: 3, mane: 1, eyes: 1 },
  20: { wisps: 4, size: 1.56, leg: 0.43, neck: 0.54, slim: 1.05, head: 1.24, wing: 1.14, crest: 7, tall: 0.7, plumes: 9, train: 2.75, tips: 1, bib: 3, mane: 1, eyes: 1, crown: 1 },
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
  for (const a of [-0.62, 0, 0.62, pi]) {
    const l = (a === pi ? 0.1 : 0.17) * k,
      x = Math.sin(a) * l,
      z = Math.cos(a) * l;
    sweep(leg, c, [[0, y + 0.05 * k, 0], [x * 0.55, y + 0.042 * k, z * 0.55], [x, y + 0.02 * k, z], [x * 1.3, y + 0.006, z * 1.3]], [0.034 * k, 0.03 * k, 0.024 * k, 0.002], 6, 2);
  }
}
// The face at every age: a pale heart round the eyes and beak, a warm cap, and
// the sun drop between the brows.
function face(head, { tones, chick, stage, blink }) {
  const masses = chick
    ? [
        [0, 0.05, -0.02, 0.4, 0.365, 0.375, tones.body],
        [-0.2, -0.085, 0.1, 0.19, 0.17, 0.2, tones.body],
        [0.2, -0.085, 0.1, 0.19, 0.17, 0.2, tones.body],
        [0, -0.06, 0.26, 0.13, 0.1, 0.12, tones.body],
      ]
    : [
        [0, 0.05, -0.03, 0.262, 0.245, 0.275, tones.body],
        [-0.12, -0.05, 0.06, 0.13, 0.125, 0.15, tones.body],
        [0.12, -0.05, 0.06, 0.13, 0.125, 0.15, tones.body],
        [0, 0.08, 0.08, 0.1, 0, -0.005, 0.24, 0.07, tones.body],
        [0, -0.12, 0.09, 0.1, 0.075, 0.1, tones.body],
      ];
  const k = chick ? 1 : 0.66,
    eye = chick
      ? { x: 0.18, y: 0.082, w: 0.13, h: 0.15, turn: 0.5, iris: 0.88 }
      : { x: 0.134, y: 0.088, w: 0.098 - (stage - 15) * 0.0008, h: 0.1 - (stage - 15) * 0.003, turn: 0.54, iris: 0.78 };
  const wash = coat(tones);
  const paint = (p, n, c) => {
    let out = wash(p, n, c);
    const x = Math.abs(p[0]) / k,
      y = p[1] / k,
      z = p[2] / k,
      near = (px, py, pz, r) => Math.exp(-((x - px) ** 2 + (y - py) ** 2 + (z - pz) ** 2) / (r * r));
    // The heart: two rounded lobes over the eyes that meet under the beak.
    const lobe = 1 - ((x - 0.15) / 0.2) ** 2 - ((y - 0.075) / (y > 0.07 ? 0.2 : 0.32)) ** 2;
    out = blend(out, tones.belly, clamp(lobe * 2.6, 0, 1) * clamp((z - 0.02) * 7, 0, 1));
    out = blend(out, '#f08a55', 0.42 * near(eye.x / k + 0.06, eye.y / k + 0.13, 0.27, 0.09));
    return blend(out, tones.blush, 0.62 * near(0.262, -0.06, 0.25, 0.085));
  };
  const skull = sculpt(head, masses, { cell: chick ? 0.05 : 0.038, soft: chick ? 0.075 : 0.055, paint }),
    find = skin(skull);
  for (const d of sides) almond(head, find, blink, d, { ...teal, ...eye, tilt: chick ? 0.06 : 0.17, line: chick ? 0.66 : 0.74 });
  const happy = smiles(head, find, { ...eye, lash: teal.lash });
  // A small curved beak and the corners of a smile.
  const at = find([0, chick ? 0.012 : 0.004, 1.4], [0, 0, -1]).point,
    b = chick ? 1 : 0.92,
    beak = group(head, 0, at[1], at[2] - 0.035 * b);
  beak.scale.set(1.06, chick ? 0.92 : 1, chick ? 0.9 : 1);
  sweep(beak, { c: ['#d9701f', '#f2a33c'], shine: 0.4 }, [[0, -0.045 * b, -0.01], [0, -0.056 * b, 0.055 * b], [0, -0.05 * b, (chick ? 0.1 : 0.12) * b]], [0.05 * b, 0.034 * b, 0.003], 9, 3);
  sweep(beak, beakGold, chick ? [[0, 0.012, -0.02], [0, 0.004, 0.06], [0, -0.03, 0.115], [0, -0.066, 0.135]] : [[0, 0.02, -0.02], [0, 0.015, 0.06], [0, -0.008, 0.12], [0, -0.05, 0.152]], chick ? [0.062, 0.054, 0.034, 0.003] : [0.064, 0.054, 0.034, 0.003], 10, 4);
  for (const d of sides) {
    oval(beak, lit('#b4591c', 0.5), d * 0.03, 0.03 * b, (chick ? 0.045 : 0.075) * b, 0.009, 0.007, 0.012, 6);
    const line = [[0.05, -0.05], [0.085, -0.056], [0.118, -0.042], [0.137, -0.018]].map(([x, y]) => {
      const hit = find([d * x * k, y * k, 1.4], [0, 0, -1]);
      return hit ? [hit.point[0], hit.point[1], hit.point[2] + 0.002] : [d * x * k, y * k, 0.3 * k];
    });
    sweep(head, lit('#b9583a', 0.45), line, [0.004, 0.0075, 0.0065, 0.001].map((r) => r * (chick ? 1 : 0.8)), 5, 3);
  }
  // The sun drop.
  const brow = find([0, chick ? 0.262 : 0.2, 1.4], [0, 0, -1]),
    drop = group(head, ...brow.point),
    s = (chick ? 0.05 : 0.05) * (stage > 15 ? 1.12 : 0.9);
  drop.rotation.x = -Math.asin(clamp(brow.normal.y, -1, 1));
  for (const [x, l, w] of stage > 13 ? [[-0.62, 1.25, 0.34], [0.62, 1.25, 0.34], [0, 2, 0.5]] : [[0, 1.5, 0.5]])
    leaf(drop, { c: ['#ffb13d', '#fff4bd'], glow: 0.55, shine: 1 }, [x * s * 0.35, -s * 0.5, 0.008], [x * s * 1.35, s * l * 0.8, 0.004], s * w, { steps: 4, shape: 0.62, single: true, cup: 0.3 });
  diamond(drop, { c: ['#ff9a3c', '#fff6cc'], glow: 0.6, shine: 1 }, 0, -s * 0.62, 0.012, s * 0.34, s * 0.42, 0.018);
  return { find, happy };
}
// Down that hides every seam: small soft locks laid round a neck or a cheek.
function down(g, c, { r, y, z = 0, from = -2.5, to = 2.5, n = 13, l = 0.16, w = 0.075, out = 0.06, flat: deep = 1 }) {
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / (n - 1),
      x = Math.sin(a),
      q = Math.cos(a) * deep,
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
      [0, base + 0.31 * k, 0, 0.335 * k, 0.33 * k, 0.33 * k, c],
      [0, base + 0.235 * k, -0.02, 0.36 * k, 0.25 * k, 0.35 * k, c],
      [0, base + 0.3 * k, -0.26 * k, 0.15, 0, base + 0.46 * k, -0.46 * k, 0.05, c],
      [0, base + 0.5 * k, 0.02, 0.24 * k, 0, base + 0.72 * k, 0.03, 0.2 * k, c],
    ],
    { cell: 0.06, soft: 0.11, paint: coat(tones, (p, n) => n.z * 1.9 - 0.62 - Math.abs(p[0]) * 2.6) },
  );
  head.position.set(0, base + (stage === 14 ? 1.0 : 0.88) * k, 0.06);
  head.scale.setScalar(h);
  o.face = face(head, { tones, chick: true, stage, blink });
  // A soft collar hides the join between the head and the body.
  down(body, [tones.belly, '#ffe7ba'], { r: 0.215 * k, y: base + (stage === 14 ? 0.8 : 0.7) * k, z: 0.035, n: soft ? 15 : 11, l: soft ? 0.21 : 0.15, w: soft ? 0.085 : 0.07, out: 0.075 });
  if (soft) down(body, ['#fff3d6', tones.belly], { r: 0.2 * k, y: base + (stage === 14 ? 0.72 : 0.63) * k, z: 0.06, from: -1.15, to: 1.15, n: 7, l: 0.26, w: 0.085, out: 0.1 });
  for (const d of sides) {
    // Cheek down, and fluffy sides that break the round outline.
    for (const [y, dx, dy] of soft ? [[-0.03, 0.13, 0.04], [-0.1, 0.15, -0.03], [-0.165, 0.11, -0.09]] : [[-0.09, 0.11, -0.02], [-0.155, 0.09, -0.07]])
      leaf(head, { c: [c, tones.light], glow: 0.15 }, [d * 0.33, y, 0.02], [d * (0.35 + dx), y + dy, -0.05], 0.052, { steps: 4, shape: 0.8, face: [d * 0.4, 0, 0.9], cup: 0.3 });
    for (let i = 0; i < 3; i++) {
      const y = base + (0.2 - i * 0.07) * k;
      leaf(body, { c: [c, tones.light], glow: 0.12 }, [d * (0.33 - i * 0.03) * k, y, 0.05 - i * 0.02], [d * (0.42 - i * 0.05) * k, y - 0.1, 0.0], 0.05, { steps: 4, shape: 0.8, face: [d * 0.7, 0, 0.7], cup: 0.3 });
    }
    // Small wings that already carry the teal row.
    const joint = group(body, d * 0.27 * k, base + 0.55 * k, 0.02, true);
    joint.rotation.order = 'YXZ';
    const rows = [];
    for (let i = quills - 1; i >= 0; i--) {
      const f = i / (quills - 1);
      rows.push({ l: 0.36 - f * 0.12 + (stage - 12) * 0.035, w: 0.066, z: -0.022 + i * 0.006, c: { c: (x, y, z, q) => (q < 0.6 ? blend('#ff9f5f', '#ffc87f', q / 0.6) : blend('#ffc87f', stage > 13 ? '#fff2b4' : '#ffe8b4', (q - 0.6) / 0.4)), glow: 0.2 }, open: [0.1 + 0.1 * (1 - f), 0.02 - f * 0.04, 0.42 - f * 1.5], fold: [0.06, -0.03 + f * 0.03, -0.6 - f * 0.62], late: f * 0.3 });
    }
    if (soft)
      for (let i = 3; i >= 0; i--) {
        const f = i / 3;
        rows.push({ l: 0.2, w: 0.05, z: 0.024 + i * 0.004, c: { c: ['#3bb7a6', '#c4f8e2'], glow: 0.25 }, open: [0.08 + 0.09 * (1 - f), 0.02 - f * 0.03, 0.3 - f * 1.3], fold: [0.05, 0 + f * 0.03, -0.56 - f * 0.6], late: f * 0.3 });
      }
    for (let i = 3; i >= 0; i--) {
      const f = i / 3;
      rows.push({ l: 0.16, w: 0.056, z: 0.044 + i * 0.004, c: { c: [c, tones.light], glow: 0.15 }, open: [0.02 + 0.1 * (1 - f), 0.03 - f * 0.02, 0.2 - f * 1.2], fold: [0.02, 0.02 + f * 0.02, -0.5 - f * 0.6], late: f * 0.3 });
    }
    o.wings.push({ joint, d, ready: fan(joint, rows, d) });
    const leg = group(body, d * 0.145 * k, base + 0.09, 0.03, true);
    o.legs.push({ leg, d });
    sweep(leg, beakGold, [[0, 0.04, 0], [0, -0.03, 0.012], [0, -base - 0.05, 0]], [0.05, 0.036, 0.03], 7, 3);
    foot(leg, -base - 0.09, 1.05, beakGold);
    if (stage === 14) oval(leg, { c: [c, tones.light] }, 0, 0.02, 0, 0.1, 0.12, 0.11, 12);
  }
  // What grows on top: curls of down first, then three real feathers with a
  // drop of light on each.
  if (tuft)
    for (let i = 0; i < tuft; i++) {
      const f = i / (tuft - 1) - 0.5,
        l = 0.2 + 0.09 * (1 - Math.abs(f) * 2) + (soft ? 0.05 : 0);
      leaf(o.crest, { c: ['#ffab66', soft ? '#fff3c4' : '#ffe3a8'], glow: 0.22 }, [f * 0.1, -0.02, 0], [f * 0.36, l, -0.05 - 0.05 * Math.abs(f)], 0.045, { steps: 5, shape: 0.85, bow: [f * 0.1, 0.03, 0.05], cup: 0.35 });
    }
  o.crest.position.set(0, 0.4, 0.02);
  if (crests) crest(o.crest, { n: 3, tall: 0.4, tones, tips: 0.8 });
  if (plumes) o.tail.add(...train({ n: 3, long: 0.52, tones, tips: 1, sway: 0.4, wide: 0.08, low: 0.5 }).children);
  else
    for (let i = 0; i < 3; i++) leaf(o.tail, { c: ['#ffa562', '#ffeab4'], glow: 0.15 }, [0, 0, 0], [(i - 1) * 0.15, 0.17, -0.13], 0.055, { steps: 4, shape: 1, face: [0, 0.4, 0.9], bow: [0, 0.03, -0.03] });
  o.tail.position.set(0, base + 0.42 * k, -0.4 * k);
  if (stage === 12) shell(o.still);
  o.height = base + 1.25 * k;
}
// A crest like a small flame: overlapping feathers that fan from the brow and
// lean back, with lit tips. Fine wisps with a bead of light join them later.
function crest(g, { n, tall, tones, tips, wisps = 0, crown }) {
  for (let order = 0; order < n; order++) {
    const i = order % 2 ? n - 1 - (order >> 1) : order >> 1,
      f = n > 1 ? (i / (n - 1)) * 2 - 1 : 0,
      l = tall * (1 - 0.42 * f * f),
      x = f * (0.1 + tall * 0.55),
      phase = 0.11 * i,
      from = [f * 0.075, -0.05, 0.045 - Math.abs(f) * 0.06 + order * 0.004],
      to = [x, l, -0.05 - tall * 0.42],
      bow = [-f * 0.03, 0.03, 0.05 + tall * 0.08];
    leaf(g, { c: (a, b, c, q) => (q < 0.5 ? blend(tones.shade, '#ff9650', q / 0.5) : blend('#ff9650', '#ffe08e', (q - 0.5) / 0.5)), glow: (q) => 0.12 + 0.5 * tips * q * q, flow: 0.1, phase }, from, to, 0.05 + tall * 0.07, { steps: 7, shape: 1.05, cup: 0.3, bow });
    leaf(g, { c: ['#ffc870', '#fff8d2'], glow: 0.5, flow: 0.1, phase }, from.map((v, j) => v + (j === 2 ? 0.02 : 0)), to.map((v, j) => v + (from[j] - v) * 0.12 + (j === 2 ? 0.022 : 0)), 0.012 + tall * 0.018, { steps: 6, shape: 1.2, cup: 0.4, bow });
  }
  for (let i = 0; i < wisps; i++) {
    const f = wisps > 1 ? (i / (wisps - 1)) * 2 - 1 : 0,
      x = f * tall * 0.95,
      l = tall * (1.12 + 0.2 * (1 - Math.abs(f))),
      phase = 0.2 * i,
      path = [[f * 0.05, 0, 0], [x * 0.4, l * 0.62, 0.05], [x * 0.85, l * 0.98, -0.12], [x * 1.18, l * 0.96, -0.3 - tall * 0.2]],
      flow = (q) => 0.2 * q * q,
      still = () => 0.2;
    sweep(g, { c: ['#ffb25a', '#fff0b6'], glow: 0.45 }, path, [0.011, 0.009, 0.0075, 0.006], 5, 4).userData.tint.flow = flow;
    const bead = group(g, ...path.at(-1));
    oval(bead, { c: ['#ffa33f', '#fff7cf'], glow: 0.6, shine: 1, flow: still, phase: 0 }, 0, 0, 0, crown ? 0.046 : 0.036, crown ? 0.056 : 0.042, 0.034, 10);
    if (crown) oval(bead, { c: '#4fdcc4', glow: 0.55, shine: 1, flow: still, phase: 0 }, 0, 0.006, 0.024, 0.022, 0.028, 0.02, 8);
    halo(bead, '#ffd887', 0, 0, 0.03, 0.22, 0.3);
  }
}
// The train leaves the back as one stem and opens like a bouquet of long
// plumes, some low over the grass and some lifted. It runs along +x of its own
// joint, like the tails of the older friends. A wave travels down the plumes.
function train({ n, long, tones, tips = 0, eyes, sway = 1, wide = 0.1, low = 0.7 }) {
  const g = group(null);
  for (let order = 0; order < n; order++) {
    // Outer plumes first, so the middle ones lie on top.
    const i = order % 2 ? n - 1 - (order >> 1) : order >> 1,
      f = n > 1 ? (i / (n - 1)) * 2 - 1 : 0,
      l = long * (1 - 0.16 * f * f - 0.07 * (i % 2)),
      phase = 0.08 * i;
    const turn = (u) => {
      const fall = Math.min(1, u * 1.7),
        y = 0.2 * Math.sin(pi * Math.min(1, u * 2.1)) - (low - 0.12) * fall * fall * (3 - 2 * fall) * (1 - 0.3 * Math.max(0, f)) + (f + 1) * 0.17 * l * u ** 2 + 0.34 * l * Math.max(0, u - 0.6) ** 1.7 * (1.4 - 0.5 * f),
        floor = -low;
      // Low plumes glide along the ground instead of into it.
      return [l * (u - 0.08 * u * u), y < floor + 0.16 ? floor + 0.16 * Math.exp((y - floor - 0.16) / 0.16) : y, -f * 0.3 * l * u + order * 0.006 + 0.16 * l * Math.sin(u * pi)];
    };
    const path = [0, 0.12, 0.26, 0.42, 0.58, 0.72, 0.86, 1].map(turn),
      deep = i % 2 ? '#e4524c' : '#f2684a',
      dye = (x, y, z, q) => (q < 0.28 ? blend('#ffb862', '#ff9450', q / 0.28) : q < 0.6 ? blend('#ff9450', deep, (q - 0.28) / 0.32) : blend(deep, eyes ? '#8e4fb4' : '#ffcf86', (q - 0.6) / 0.4)),
      flow = (q) => 0.6 * sway * q * q,
      w = wide * (0.82 + 0.16 * long),
      face = [0, 0.55, 0.84];
    // Barbs give the edge of each plume a real feather's rhythm.
    plume(g, { c: dye, glow: (q) => 0.2 + 0.3 * tips * q, flow, phase }, path, (q) => w * (0.2 + 0.8 * Math.sin(pi * Math.min(1, q * 0.97) ** 1.6)) * (0.8 + 0.2 * Math.abs(Math.sin(q * 24))) * (q > 0.97 ? 0.3 : 1), { face, steps: long > 1 ? 24 : 15, cup: 0.22 });
    for (const side of sides) plume(g, { c: ['#ffdf94', '#fffbe0'], glow: 0.55, flow, phase }, path.map(([x, y, z]) => [x, y + side * 0.012, z + side * 0.02]), (q) => 0.013 * (1.15 - q), { face, steps: long > 1 ? 12 : 8, cup: 0.5 });
    if (!tips) continue;
    // A jewel of dusk, teal and gold lies in the end of every plume.
    const end = path.at(-1),
      from = turn(0.8),
      still = () => 0.5 * sway,
      grow = 0.7 + 0.22 * long,
      // On both faces, because the train swings across when she turns round.
      leafy = (c, a, b, width, lift, glow) =>
        sides.forEach((d) => {
          const at = (k) => end.map((v, j) => v + (from[j] - v) * k + d * lift * face[j]);
          leaf(g, { c, glow, shine: 0.6, flow: still, phase }, at(a), at(b), width, { face: face.map((v) => v * d), steps: 5, shape: 1.15, cup: 0.12, single: true });
        });
    leafy(['#ffc65c', '#fff3b8'], 1.05, -0.55, (eyes ? 0.13 : 0.085) * grow, 0.022, 0.5);
    if (eyes) leafy(['#6a3fa8', '#a56ad0'], 0.85, -0.32, 0.094 * grow, 0.04, 0.3);
    leafy(['#1f9d98', '#9ffbe0'], 0.62, -0.12, (eyes ? 0.062 : 0.045) * grow, 0.056, 0.5);
    if (i % 2 === 0) halo(g, eyes ? '#ffcf80' : '#ffdf9a', ...end.map((v, j) => v + (from[j] - v) * 0.3 + (j === 2 ? 0.1 : 0)), eyes ? 0.55 : 0.36, 0.24);
  }
  return g;
}
function bird(o) {
  const { body, head, wear, stage, tones, blink } = o,
    { leg: b, neck: n, slim: w, head: h, wing: span, crest: crests, tall, wisps, plumes, train: long, tips = 0, bib = 1, mane, eyes, crown } = wear,
    c = tones.body;
  // A full, lifted breast and a rump that runs into the train.
  sculpt(
    body,
    [
      [0, b + 0.42, 0.09, 0.25 * w, 0.3, 0.25, c],
      [0, b + 0.27, -0.08, 0.24 * w, 0.22, 0.31, c],
      [0, b + 0.24, -0.2, 0.18, 0, b + 0.38, -0.5, 0.08, c],
      [-0.13 * w, b + 0.12, -0.02, 0.11, 0.14, 0.14, c],
      [0.13 * w, b + 0.12, -0.02, 0.11, 0.14, 0.14, c],
    ],
    { cell: 0.06, soft: 0.11, paint: coat(tones, (p, q) => q.z * 1.3 - 0.35 - Math.abs(p[0]) * 1.7 + (b + 0.42 - p[1]) * 1.5) },
  );
  const neck = group(body, 0, b + 0.5, 0.08, true);
  o.neck = neck;
  // A swan's curve: forward from the breast, back at the nape.
  const curve = [[0, 0.0, 0.02], [0, 0.17 + n * 0.22, 0.1 + n * 0.08], [0, 0.2 + n * 0.62, 0.07 - n * 0.04], [0, 0.22 + n, 0.09 + n * 0.04]],
    r = [0.21 * w, 0.155, 0.118, 0.112];
  sculpt(neck, curve.slice(1).map((p, i) => [...curve[i], r[i], ...p, r[i + 1], c]), { cell: 0.055, soft: 0.08, paint: coat(tones, (p, q) => q.z * 1.6 - 0.62 - Math.abs(p[0]) * 2.6) });
  neck.add(head);
  head.position.set(0, 0.22 + n + 0.17, 0.13 + n * 0.04);
  head.scale.setScalar(h);
  o.face = face(head, { tones, chick: false, stage, blink });
  for (const d of sides) {
    // Swept locks end the cheek; longer with age.
    const l = 0.13 + (stage - 15) * 0.022;
    for (const [y, k, drop] of [[0.0, 1, -0.01], [-0.055, 0.92, 0.045], [-0.1, 0.74, 0.085]]) leaf(head, { c: [c, tips ? '#ffeaa8' : tones.light], glow: tips ? 0.3 : 0.12 }, [d * 0.19, y, 0.0], [d * (0.215 + l * k * 0.72), y - drop * (0.6 + l * 2) + 0.04, -0.09 - l * 0.55], 0.046, { steps: 5, shape: 0.75, face: [d * 0.6, 0, 0.8], bow: [d * 0.015, 0.02, 0] });
  }
  // Breast feathers lie in rows, cream to gold, and point to the heart.
  for (let row = bib; row >= 0; row--) {
    const count = 7 - (row % 2);
    for (let i = 0; i < count; i++) {
      const f = (i / (count - 1)) * 2 - 1,
        a = f * (1.6 - row * 0.2),
        y = 0.14 - row * 0.105 + 0.03 * f * f,
        rr = 0.19 * w + row * 0.018,
        x = Math.sin(a),
        z = Math.cos(a),
        s = 0.22 * (1 - 0.3 * f * f);
      leaf(neck, { c: row === bib ? ['#ffd48c', tips ? '#fff0ae' : '#ffe6b4'] : ['#fff0cf', '#fffaf0'], glow: row === bib ? 0.32 : 0.24 }, [x * rr, y, 0.045 + z * rr], [x * (rr + 0.05), y - s, 0.05 + z * (rr + 0.07)], 0.07, { steps: 4, shape: 0.95, face: [x, 0.15, z], bow: [x * 0.025, 0, z * 0.025], cup: 0.25 });
    }
  }
  for (let row = 0; row < 2 + Math.round(n * 5); row++)
    for (let i = 0; i < 5; i++) {
      const f = i / 2 - 1,
        a = f * 1.25 + (row % 2 ? 0.16 : 0),
        y = 0.2 + row * 0.085,
        u = clamp((y - 0.17) / (n + 0.05), 0, 1),
        rr = 0.165 - 0.055 * u,
        zz = 0.1 + n * 0.08 - u * (0.03 + n * 0.06),
        x = Math.sin(a),
        z = Math.cos(a);
      if (y > 0.2 + n) continue;
      leaf(neck, { c: [blend('#fff2d6', c, 0.2 + 0.5 * Math.abs(f)), blend('#fffaf0', tones.light, 0.3 + 0.6 * Math.abs(f))], glow: 0.2 }, [x * rr, y, zz + z * rr], [x * (rr + 0.022), y - 0.125, zz + 0.01 + z * (rr + 0.034)], 0.05, { steps: 3, shape: 0.95, single: true, face: [x, 0.15, z], cup: 0.2 });
    }
  if (mane)
    // Long nape feathers follow the curve of the neck and lift at the ends.
    for (let i = 0; i < 6; i++)
      for (const d of sides) {
        const f = i / 5,
          y = 0.24 + n - f * (0.12 + n * 0.8),
          l = 0.24 + 0.05 * Math.sin(f * pi);
        leaf(neck, { c: [c, i % 2 ? '#ffd98c' : '#ffefb4'], glow: (q) => 0.12 + 0.35 * q }, [d * 0.085, y, 0.0 + n * 0.04], [d * (0.2 + 0.05 * f), y - l * 0.62, -0.16 - 0.05 * f], 0.05, { steps: 5, shape: 0.9, face: [d * 0.85, 0.2, 0.3], bow: [d * 0.05, 0.03, -0.02], cup: 0.3 });
      }
  if (eyes) {
    // A gold torc with a teal drop, from nineteen on.
    const at = 0.17 + n * 0.32,
      zz = 0.095 + n * 0.05,
      wide = 0.166;
    sweep(neck, { c: gold, shine: 1 }, Array.from({ length: 9 }, (_, i) => { const a = -2.1 + (i / 8) * 4.2; return [Math.sin(a) * wide, at - 0.03 * Math.cos(a), zz + Math.cos(a) * wide]; }), [0.008, 0.016, 0.019, 0.021, 0.025, 0.021, 0.019, 0.016, 0.008], 7, 3);
    const gem = group(neck, 0, at - 0.1, zz + 0.19);
    gem.rotation.x = -0.3;
    diamond(gem, { c: gold, shine: 1 }, 0, 0, 0, 0.056, 0.084, 0.026);
    diamond(gem, { c: ['#1fa59b', '#c5fff0'], glow: 0.5, shine: 1 }, 0, 0, 0.016, 0.037, 0.057, 0.024);
  }
  o.crest.position.set(0, 0.255, 0.05);
  crest(o.crest, { n: crests, tall, tones, tips: tips || 0.35, wisps, crown });
  // Short down at the root of the crest.
  for (const [x, l] of [[-0.1, 0.1], [-0.035, 0.14], [0.035, 0.14], [0.1, 0.1]]) leaf(o.crest, { c: [c, tones.light], glow: 0.15 }, [x * 0.7, -0.05, 0.08 - Math.abs(x) * 0.3], [x * 1.15, l, 0.0], 0.035, { steps: 4, shape: 0.8, bow: [0, 0.01, 0.03], cup: 0.35 });
  if (crown)
    for (let i = 0; i < 5; i++) {
      // Regal: a low diadem of flame-shaped gold in front of the crest.
      const f = i / 2 - 1,
        q = group(o.crest, f * 0.15, -0.035 - 0.05 * f * f, 0.105 - 0.11 * f * f);
      q.rotation.set(-0.3, f * 0.7, -f * 0.32);
      leaf(q, { c: gold, glow: 0.3, shine: 1 }, [0, -0.02, 0], [0, 0.15 - 0.04 * Math.abs(f), -0.01], 0.036, { steps: 4, shape: 0.7 });
      oval(q, { c: i % 2 ? '#58dcc6' : '#ffb347', glow: 0.55, shine: 1 }, 0, 0.035, 0.016, 0.016, 0.022, 0.012, 8);
    }
  // Wings: primaries on the hand, secondaries on the arm, the teal row, and
  // shorter rows over their roots. Folded, they all lie on each other, so every
  // feather keeps a layer of its own from the back of the wing to the front.
  const line = [[0, 0], [0.26, 0.22], [0.54, 0.4], [0.86, 0.5], [1.12, 0.42]],
    arm = (s) => { const i = Math.min(3, Math.floor(s * 4)), f = s * 4 - i; return [0, 1].map((k) => line[i][k] + (line[i + 1][k] - line[i][k]) * f); },
    lamp = (q) => 0.18 + tips * 0.55 * clamp((q - 0.66) / 0.26, 0, 1),
    dye = (a, m, e) => (x, y, z, q) => (q < 0.55 ? blend(a, m, q / 0.55) : blend(m, tips && q > 0.7 ? '#fff0a6' : e, (q - 0.55) / 0.45)),
    quills = [],
    row = (count, s0, s1, l0, l1, width, a0, a1, z, c, glow, fold, { step = 0.005, ...extra } = {}) => {
      for (let i = count - 1; i >= 0; i--) {
        const f = i / (count - 1),
          [x, y] = arm(s0 + (s1 - s0) * f);
        quills.push({ l: l0 + (l1 - l0) * f, w: width, z: z + (count - i) * step, c: { c, glow }, open: [x, y, a0 + (a1 - a0) * f], fold: fold(f), late: 0.7 - f * 0.7, ...extra });
      }
    };
  row(8, 1, 0.72, 1.12, 0.96, 0.112, 0.62, -0.62, -0.13, dye('#d9503a', '#ff8a4c', '#ffd878'), lamp, (f) => [0.16 + 0.05 * f, -0.22 + 0.07 * f, -0.3 + f * 0.1], { lift: 0.1, bow: 0.06, steps: 6 });
  row(7, 0.7, 0.04, 0.9, 0.56, 0.118, -0.72, -1.62, -0.09, dye('#e2603f', '#ff9a56', '#ffdf8e'), lamp, (f) => [0.14 + 0.16 * f, -0.14 + 0.2 * f, -0.3 + f * 0.14], { late: 0.2, step: 0.0095 });
  row(7, 0.98, 0.72, 0.6, 0.54, 0.09, 0.46, -0.64, -0.018, dye('#f07a48', '#ffb066', '#ffe7a4'), lamp, (f) => [0.1 + 0.05 * f, -0.16 + 0.06 * f, -0.28 + f * 0.1]);
  row(6, 0.68, 0.06, 0.48, 0.36, 0.094, -0.72, -1.58, 0.02, dye('#1c9a94', '#4fd0b8', '#d8fff0'), (q) => 0.25 + 0.2 * q, (f) => [0.12 + 0.15 * f, -0.1 + 0.18 * f, -0.28 + f * 0.14], { late: 0.2 });
  row(7, 0.96, 0.06, 0.38, 0.28, 0.084, 0.1, -1.5, 0.053, dye('#ff9a58', '#ffbf78', '#fff0c4'), 0.18, (f) => [0.06 + 0.17 * f, -0.1 + 0.19 * f, -0.28 + f * 0.14]);
  row(6, 0.94, 0.02, 0.24, 0.22, 0.076, 0.25, -1.35, 0.091, dye('#ffb070', '#ffd49a', '#fffbe8'), 0.2, (f) => [0.02 + 0.14 * f, -0.07 + 0.17 * f, -0.28 + f * 0.14]);
  for (const d of sides) {
    const joint = group(body, d * 0.19 * w, b + 0.58, 0.02, true);
    joint.rotation.order = 'YXZ';
    joint.scale.setScalar(span);
    o.wings.push({ joint, d, ready: fan(joint, quills.map((q) => ({ ...q })), d) });
    const leg = group(body, d * 0.125 * w, b + 0.05, 0.0, true);
    o.legs.push({ leg, d });
    // Feathered thigh, slim shank, neat foot.
    sculpt(leg, [[0, 0.03, 0, 0.11, 0, -0.13, 0.015, 0.05, c]], { cell: 0.05, soft: 0.05, paint: coat(tones) });
    for (const a of [-1.2, -0.4, 0.4, 1.2]) leaf(leg, { c: [c, tones.light] }, [Math.sin(a) * 0.07, -0.05, Math.cos(a) * 0.07], [Math.sin(a) * 0.07, -0.2, Math.cos(a) * 0.075], 0.045, { steps: 3, face: [Math.sin(a), 0, Math.cos(a)], shape: 0.8 });
    sweep(leg, beakGold, [[0, -0.1, 0.012], [0, -0.2, -0.008], [0, -b - 0.01, 0.0]], [0.036, 0.028, 0.032], 7, 3);
    foot(leg, -b - 0.05, 1.05, beakGold);
  }
  o.tail.position.set(0, b + 0.38, -0.44);
  o.tail.add(...train({ n: plumes, long, tones, tips: tips || 0.3, eyes, wide: 0.088, low: b + 0.34 }).children);
  if (stage >= 18) {
    // Golden light settles round her.
    halo(body, '#ffc873', 0, b + 1.05, -0.5, stage === 20 ? 3.1 : 2.6, stage === 20 ? 0.24 : 0.14);
    for (let i = 0; i < (stage === 20 ? 9 : 5); i++) halo(body, i % 2 ? '#fff0b8' : '#ffb27a', Math.cos(i * 1.7) * (0.8 + (i % 3) * 0.3), b + 0.2 + ((i * 0.37) % 1) * 1.2, Math.sin(i * 1.7) * 0.6, 0.14, 0.7, 0.2);
  }
  o.height = b + 0.72 + n + 0.45;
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
  body.rotation.order = 'YXZ';
  const o = { body, wear, stage, blink: [], wings: [], legs: [], tones: warm[isChick ? 'chick' : stage < 17 ? 'young' : 'grown'], still: group(root, 0, 0, 0, true), height: 1.5 };
  if (isEgg) egg(body, light);
  else {
    o.head = group(body, 0, 0, 0, true);
    o.crest = group(o.head, 0, 0, 0, true);
    o.tail = group(body, 0, 0, 0, true);
    o.tail.rotation.order = 'YXZ';
    if (isChick) chick(o);
    else bird(o);
    if (stage >= 16) for (const [x, y, z, s] of [[-0.62, 0.75, 0.1, 0.13], [0.6, 0.42, 0.2, 0.1]]) spark(o.head, x, y, z, s, '#fff0b0');
  }
  batch(root, 'actor');
  rig(root, [root], 4);
  const wings = o.wings.map(({ joint, d, ready }) => ({ joint, d, pose: ready() }));
  const { head, neck, crest: tuft, tail, legs, blink } = o,
    happy = o.face?.happy,
    size = wear.size,
    b = wear.leg ?? 0,
    lean = shade.quaternion.clone(),
    upright = vec(0, 1, 0),
    across = vec(0, 0, 1);
  // Values that glide towards their goal, so she never snaps between poses.
  const now = { open: 0, flap: 0, yaw: isChick ? -0.12 : -0.62, air: 0, side: 0, across: 0 };
  let last = -1;
  function update(t, { walk = 0, fly = false, rest = '', altitude = 0, inside = false, hop = 0, air = 0, weight = 1, swim = 0, sip = 0, slope = 0, near = 0, touch = 0, shrink = 0, act = calm } = {}) {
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
      const quick = isChick ? 11 : 7.6,
        step = Math.sin(t * quick) * walk,
        bounce = isChick && stage > 12 ? Math.abs(Math.sin(t * quick * 0.5)) ** 0.8 * walk : Math.abs(step) * 0.35,
        lift = Math.max(air, 0);
      const open = clamp(Math.max(fly ? 1 : 0, act.spread, isChick || inside ? 0 : ((stage < 17 ? 0.3 : 0.62) - 0.3 * walk) * (1 - sit), lift * (isChick ? 0.95 : 0.7), isChick ? 0.12 + bounce * 0.5 : 0) * (1 - sleep), 0, 1);
      now.open = ease(now.open, open, fly ? 5 : 8);
      now.yaw = ease(now.yaw, (isChick ? -0.12 * (1 - walk) : fly ? -0.34 : -0.62 * (1 - walk) * (1 - sit * 0.4)) * balance(root, now, ease), 6);
      now.air = ease(now.air, fly ? 1 : 0, 4.5);
      const beat = fly ? (isChick ? 17 : 5.6) : isChick ? 24 : 12,
        power = fly ? 1 : Math.max(lift, act.flutter, isChick ? bounce * 0.7 : 0),
        wave = Math.sin(t * beat),
        crouch = (b + 0.02) * (0.82 * sit);
      const squash = act.squash + (lift ? -0.07 * lift : 0) + (isChick ? bounce * -0.05 + (walk - bounce) * 0.04 * walk : 0);
      body.scale.set(scale * (1 + squash * 0.5), scale * (1 - squash + breath * 0.008), scale * (1 + squash * 0.5));
      body.position.y = altitude + hop + scale * (act.lift - crouch) + 0.02 + bounce * (isChick ? 0.24 : 0.12) + (now.air ? -0.1 * wave * now.air : 0);
      body.rotation.set(0.16 * now.air + act.lean + 0.1 * lift + 0.05 * sleep + (isChick ? 0 : 0.03 * walk), now.yaw + act.turn, act.roll + (isChick ? 0.09 * step : 0.035 * step) + swim * 0.05 * breath);
      if (neck) {
        neck.rotation.x = 0.03 * breath + 0.05 * Math.sin(t * quick * 2) * walk - 0.1 * now.air + sleep * 0.34 + act.nod * 0.5 + sip * 0.3;
        // Asleep, she tucks her head back towards one wing.
        neck.rotation.z = sleep * -0.42;
        neck.rotation.y = act.look * 0.35 + sleep * 0.5;
      }
      const facing = isChick ? 0.1 : -(now.yaw * 0.72);
      head.rotation.set((isChick ? -0.2 : -0.24) + 0.04 * Math.sin(t * 1.3) + sleep * (neck ? 0.62 : 0.3) + act.nod * (neck ? 0.7 : 1) + sip * 0.3 - (neck ? 0.12 * now.air : 0), facing * (1 - sleep) + 0.1 * Math.sin(t * 0.63) * (1 - walk) + act.look * 0.65, 0.06 * Math.sin(t * 0.9) + act.tilt - (isChick ? 0.05 * step : 0) + sleep * (neck ? -0.2 : 0.12));
      tuft.rotation.set(0.05 * breath - 0.12 * act.shine - 0.25 * now.air - 0.2 * lift - 0.75 * sleep, 0, 0.04 * Math.sin(t * 1.9) + 0.05 * step);
      tuft.scale.setScalar(1 + 0.12 * act.shine);
      // The fan leans back a little, and on her other side it rolls over, so that it is open to the viewer again.
      tail.rotation.set(0.7 * now.across, (isChick && !wear.tail ? 0 : trailing(1.08, root.rotation.y * root.scale.x + now.yaw, now.across)) + 0.1 * Math.sin(t * 1.25) + act.wag * 0.35 * Math.sin(t * 7) - 0.1 * step, 0.04 * Math.sin(t * 1.6) + 0.12 * (wear.train ?? 0.5) * now.across - 0.3 * now.air + crouch * 0.3);
      if (!isChick) tail.scale.set(1, 1, inside ? 0.74 : 1);
      for (const { leg, d } of legs) {
        leg.rotation.x = (d * step * (isChick ? 0.75 : 0.55) + 0.95 * now.air + 0.35 * lift) * (1 - sit) - 1.25 * sit;
        leg.position.y = (isChick ? b + 0.11 : b + 0.05) + crouch * 0.72;
        leg.scale.y = 1 - 0.45 * sit;
      }
      for (const { joint, d, pose } of wings) {
        const q = now.open,
          one = act.raise * Number(d === act.hand),
          up = Math.max(one, act.both);
        const level = Math.max(q, up);
        pose(level, (isChick ? -0.2 : -0.1) * level + power * level * -0.13 * Math.cos(t * beat - 0.5), level * (0.1 + 0.16 * power * Math.max(0, wave)));
        const base = d > 0 ? 0 : pi;
        // An open wing faces the viewer, whichever way she stands.
        joint.rotation.y = base + d * (pi / 2) * (1 - level) * (isChick ? 0.5 : 0.94) + d * level * 0.14 - now.yaw * level * 0.8;
        joint.rotation.x = d * (level * (isChick ? 0.3 : 0.1) - (1 - level) * 0.1);
        joint.rotation.z = level * (0.16 + 0.42 * power * wave + 0.62 * up) - (1 - level) * (isChick ? 0.0 : 0.18) + 0.015 * breath;
      }
      lids(blink, happy, t, sleep, act.joy);
      light.scale.setScalar(1 + 0.2 * act.shine);
    }
    shadowMesh.material.opacity = (0.46 * (1 - sit * 0.6) * (1 - swim)) / (1 + altitude + hop);
    shade.scale.setScalar(scale);
    lean.setFromAxisAngle(across, slope);
    shade.quaternion.setFromAxisAngle(upright, -root.rotation.y).multiply(lean);
    shade.position.y = slope ? 0.04 : 0;
    o.still.visible = !walk && !altitude && !inside && !rest && !swim;
    o.still.scale.setScalar(scale);
  }
  update(0);
  const mouth = (out) => (isEgg ? body.localToWorld(out.set(0, 0.8, 0.5)) : head.localToWorld(out.set(0, isChick ? -0.13 : -0.09, isChick ? 0.46 : 0.42)));
  return {
    root,
    update,
    wake: () => awake(blink, happy),
    mouth,
    head: head ?? body,
    train: tail,
    kind: 'phoenix',
    stage,
    egg: isEgg,
    canFly: stage >= 17,
    height: o.height * size,
    long: 0,
    reach: isEgg ? 0.7 : clamp((o.height * size) / 4.4, 0.6, 1),
    crown: isEgg ? [0, 1.02, 0, 0.42] : isChick ? [0, 0.06, -0.02, 0.39] : [0, 0.055, -0.03, 0.262],
    // How she jumps: a short fluttering hop, with her wings doing the work.
    leap: isEgg ? { seconds: 0.731, height: 0.5 } : isChick ? { seconds: 0.86, height: stage > 12 ? 1.15 : 0.7, flutter: true } : { seconds: 1.05, height: 1.5, flutter: true },
  };
}
