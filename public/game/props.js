import { crescent, heart, starShape } from './grove.js';
import { batch, blend, box, cone, diamond, group, lathe, leaf, lit, oval, pi, prism, relief, ring, slab, sweep, tau, tube } from './shape.js';

// Small things that companions hold, eat or wear. Everything is modelled at
// the size of an indoor companion and baked into one mesh per group.
const gold = { c: ['#d9944a', '#ffeaa0'], shine: 0.6 };
const cream = ['#ead9e6', '#ffffff'];
export const foods = ['apple', 'melon', 'cake', 'juice'];
export const dishes = ['pancake', 'soup'];
export const styles = ['bow', 'hat', 'wreath'];

export function food(g, kind, space) {
  if (kind === 'apple') {
    for (const d of [-1, 1]) oval(g, { c: ['#c93f5a', '#ff8f7d'], glow: 0.12, shine: 0.7 }, d * 0.045, 0, 0, 0.15, 0.17, 0.155, 12);
    tube(g, '#8a5a44', 0.012, [[0, 0.14, 0], [0.02, 0.24, 0]], 1, 4);
    leaf(g, ['#4fa56a', '#b9ec95'], [0.02, 0.2, 0], [0.16, 0.27, 0.03], 0.05, { steps: 3 });
  } else if (kind === 'melon') {
    const half = (r) => Array.from({ length: 11 }, (_, i) => [-r * Math.cos((i / 10) * pi), -r * Math.sin((i / 10) * pi)]);
    const slice = (r, c, w) => relief(g, { c, glow: 0.12 }, 0, 0.1, -w / 2, half(r), w, 0.012, 1);
    slice(0.27, ['#3f9a6c', '#8fdc92'], 0.11);
    slice(0.24, ['#e8f7c4', '#ffffff'], 0.125);
    slice(0.215, ['#ef5f74', '#ff9d94'], 0.14);
    for (const [x, y] of [[-0.1, 0.03], [0, -0.03], [0.1, 0.03], [-0.05, -0.07], [0.06, -0.08]]) oval(g, '#4a2f4a', x, y, 0.08, 0.012, 0.022, 0.008, 5);
  } else if (kind === 'cake') {
    lathe(g, { c: space ? ['#7f8ee6', '#c6d3ff'] : ['#ef8fae', '#ffd0dc'] }, [[0.1, -0.17], [0.15, 0.0], [0.13, 0.01]], 14);
    for (const [y, r] of [[0.03, 0.155], [0.1, 0.12], [0.16, 0.075]]) oval(g, { c: ['#ffd9ea', '#ffffff'], glow: 0.15 }, 0, y, 0, r, 0.06, r, 12);
    oval(g, { c: ['#d93f62', '#ff8f8f'], shine: 0.9 }, 0, 0.23, 0, 0.045, 0.045, 0.045, 8);
    for (let i = 0; i < 9; i++) box(g, { c: ['#ffd86f', '#8fe8c7', '#b9a2ff'][i % 3], glow: 0.3 }, 0.12 * Math.cos(i * 2.2), 0.06 + (i % 3) * 0.04, 0.115 * Math.sin(i * 2.2), 0.03, 0.012, 0.012, 0).rotation.z = i;
  } else if (kind === 'juice') {
    lathe(g, { c: space ? ['#8f63d8', '#e3b2ff'] : ['#ef7f5f', '#ffcf7a'], glow: 0.25 }, [[0, -0.19], [0.085, -0.19], [0.12, 0.1], [0, 0.1]], 16);
    lathe(g, { c: ['#dff2ff', '#ffffff'], glow: 0.2 }, [[0.1, -0.2], [0.105, -0.17]], 16);
    ring(g, { c: '#ffffff', glow: 0.5 }, 0, 0.13, 0, 0.125, 0.012, 1, true, 4, 18);
    tube(g, { c: ['#ff8fb4', '#ffffff'] }, 0.014, [[0.02, 0.02, 0], [0.05, 0.28, 0], [0.13, 0.33, 0]], 4, 5);
    oval(g, { c: ['#f6b84f', '#fff0a8'], glow: 0.2 }, -0.1, 0.14, 0.02, 0.07, 0.07, 0.014, 10);
  } else if (kind === 'pancake') {
    lathe(g, cream, [[0.12, -0.1], [0.3, -0.055], [0.31, -0.045], [0.14, -0.08], [0, -0.08]], 22);
    for (const [y, x] of [[-0.05, 0], [0.0, 0.015], [0.05, -0.01]]) slab(g, { c: ['#c97a3f', '#f8cf86'], glow: 0.1 }, x, y - 0.02, 0, 0.21, 0.045, 0.2, 18);
    // Syrup in the shape of each world's own sign.
    const mark = relief(g, { c: space ? '#fff0a8' : '#ff7f94', glow: 0.45, shine: 0.5 }, 0, 0.08, 0.01, space ? starShape(0.12) : heart(0.1), 0.02, 0.005, 3);
    mark.rotation.x = -pi / 2;
  } else if (kind === 'soup') {
    lathe(g, { c: space ? ['#6f7fe0', '#c4d2ff'] : ['#e9836c', '#ffd2b4'] }, [[0.1, -0.12], [0.12, -0.1], [0.24, 0.02], [0.27, 0.08], [0.25, 0.085], [0.2, 0.03]], 20);
    cone(g, { c: space ? ['#e8a0c8', '#ffd2ec'] : ['#ef9a3f', '#ffd27a'], glow: 0.2 }, 0, 0.055, 0, 0.225, 0.22, 0.02, 18);
    for (const [x, z, c] of [[-0.08, 0.03, '#ffe07a'], [0.07, -0.04, '#8fdc92'], [0.03, 0.09, '#ff8f7d']]) {
      const m = relief(g, { c, glow: 0.35 }, x, 0.07, z, starShape(0.05), 0.012, 0.002, 1);
      m.rotation.x = -pi / 2;
    }
    tube(g, gold, 0.013, [[0.12, 0.06, 0], [0.24, 0.2, 0.02], [0.32, 0.28, 0.03]], 3, 5);
  }
}
export function cup(g, space) {
  lathe(g, { c: space ? ['#5f8fe0', '#c4e6ff'] : ['#ef8f8a', '#ffd9c4'], shine: 0.4 }, [[0.075, -0.1], [0.09, -0.08], [0.105, 0.1], [0.095, 0.1], [0.08, -0.06], [0, -0.06]], 14);
  ring(g, { c: '#ffffff', glow: 0.3 }, 0, 0.1, 0, 0.1, 0.012, 1, true, 4, 16);
  ring(g, { c: space ? ['#5f8fe0', '#c4e6ff'] : ['#ef8f8a', '#ffd9c4'] }, 0.12, 0, 0, 0.055, 0.016, 1.2, false, 5, 12);
}
export function pan(g) {
  lathe(g, { c: ['#4a3f73', '#8f82bf'], shine: 0.5 }, [[0, 0], [0.21, 0], [0.25, 0.06], [0.235, 0.06], [0.2, 0.015], [0, 0.015]], 20);
  sweep(g, { c: ['#a9604f', '#efb08a'] }, [[-0.23, 0.05, 0.04], [-0.42, 0.09, 0.1], [-0.56, 0.1, 0.15]], [0.025, 0.03, 0.02], 6, 2);
}
export function pot(g) {
  lathe(g, { c: ['#ef8f7f', '#ffd0b8'], shine: 0.4 }, [[0, 0], [0.17, 0], [0.21, 0.04], [0.21, 0.24], [0.235, 0.27], [0.195, 0.27], [0.19, 0.2], [0, 0.2]], 18);
  for (const d of [-1, 1]) ring(g, gold, d * 0.235, 0.18, 0, 0.05, 0.016, 1, false, 5, 10);
}
export function toothbrush(g, space) {
  box(g, { c: space ? ['#7f6fe0', '#cfc4ff'] : ['#ef7f94', '#ffc4cf'], glow: 0.1 }, 0.2, -0.02, 0, 0.42, 0.035, 0.035, 0.015).rotation.z = -0.12;
  box(g, { c: ['#dff4ff', '#ffffff'], glow: 0.2 }, 0, 0.035, 0, 0.12, 0.05, 0.035, 0.008);
  for (const d of [-0.035, 0, 0.035]) oval(g, { c: d ? '#8fe8f0' : '#ffffff', glow: 0.4 }, d, 0.07, 0, 0.022, 0.02, 0.02, 5);
}
export function foam(g, n, r, seed = 0) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * tau + seed,
      k = 0.6 + 0.4 * Math.sin(i * 2.7 + seed);
    oval(g, { c: ['#d9eeff', '#ffffff'], glow: 0.4, shine: 0.3 }, Math.cos(a) * r * k, Math.sin(a * 1.7 + seed) * r * 0.28 + r * 0.1 * k, Math.sin(a) * r * k * 0.8, r * (0.36 + 0.14 * k), r * (0.32 + 0.12 * k), r * 0.36, 7);
  }
}
export function towel(g, space) {
  // Thrown over the head, with two soft ends beside the face.
  const c = space ? ['#a88cf0', '#f0e6ff'] : ['#f08fa8', '#ffe0e6'],
    arc = [[-1.2, -1.25, 0], [-1.2, -0.5, 0], [-1.12, 0.2, 0], [-0.78, 0.82, 0], [0, 1.1, 0], [0.78, 0.82, 0], [1.12, 0.2, 0], [1.2, -0.5, 0], [1.2, -1.25, 0]],
    band = group(g, 0, 0, -0.1);
  sweep(band, { c, glow: 0.12 }, arc, arc.map(() => 0.12), 8, 3);
  band.scale.z = 5.4;
  for (const d of [-1, 1])
    for (const y of [-0.98, -0.74]) box(g, { c: '#ffffff', glow: 0.35 }, d * 1.2, y, -0.1, 0.27, 0.09, 1.34, 0.03);
}
// Accessories are drawn for a head of radius 1 and scaled to whoever wears
// them. They stay on for this visit only; nothing about them is saved.
export function wearable(parent, kind, space) {
  const g = group(parent, 0, 0, 0, true);
  if (kind === 'bow') {
    const c = space ? ['#7f5fe0', '#dcc4ff'] : ['#e84f86', '#ffb8cf'];
    for (const d of [-1, 1]) {
      leaf(g, { c, glow: 0.12 }, [d * 0.04, 0, 0.05], [d * 0.72, 0.16, 0.02], 0.34, { steps: 5, shape: 1.5, cup: 0.5 });
      leaf(g, { c: [c[0], blend(c[1], c[0], 0.3)], glow: 0.1 }, [d * 0.04, -0.03, 0], [d * 0.36, -0.52, 0.03], 0.15, { steps: 3, blunt: 0.6 });
    }
    oval(g, gold, 0, 0, 0.12, 0.15, 0.15, 0.12, 10);
  } else if (kind === 'hat') {
    // A little witch-of-stars cone, or a flowered sun hat.
    if (space) {
      lathe(g, { c: ['#4a4fc0', '#a9b4ff'], glow: 0.08 }, [[0.98, 0], [1.02, 0.05], [0.62, 0.1], [0.5, 0.42], [0.28, 0.98], [0.1, 1.38], [0, 1.44]], 18);
      ring(g, gold, 0, 0.13, 0, 0.6, 0.05, 1, true, 5, 22);
      for (const [x, y, z, s] of [[0.1, 0.5, 0.42, 0.15], [-0.2, 0.75, 0.3, 0.1]]) relief(g, lit('#fff3b8', 0.8), x, y, z, starShape(s), 0.04, 0.01, 1);
      relief(g, lit('#fff3b8', 0.95), 0, 1.5, -0.03, starShape(0.2), 0.07, 0.015, 1);
    } else {
      lathe(g, { c: ['#dca25f', '#fff0c4'], glow: 0.08 }, [[1.16, 0], [1.2, 0.04], [0.68, 0.12], [0.62, 0.46], [0.48, 0.62], [0, 0.68]], 24);
      ring(g, { c: ['#e84f86', '#ffb8cf'] }, 0, 0.17, 0, 0.67, 0.07, 1, true, 5, 24);
      for (const [a, c] of [[0.9, '#ff9cc4'], [1.35, '#fff0b0'], [1.8, '#ff8f7a']])
        for (let i = 0; i < 6; i++) {
          const b = (i / 6) * tau,
            x = Math.cos(a) * 0.72,
            z = Math.sin(a) * 0.72;
          oval(g, { c, glow: 0.2 }, x + Math.cos(b) * 0.1, 0.24 + Math.sin(b) * 0.1, z + 0.05, 0.075, 0.075, 0.04, 6);
          if (!i) oval(g, gold, x, 0.24, z + 0.1, 0.055, 0.055, 0.04, 6);
        }
    }
  } else {
    // A wreath of blossoms, or a tiara of small stars.
    ring(g, space ? gold : { c: ['#3f9a7c', '#a5e39a'] }, 0, 0, 0, 0.9, 0.055, 1, true, 5, 28);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * tau,
        x = Math.cos(a) * 0.9,
        z = Math.sin(a) * 0.9;
      if (space) {
        const front = Math.max(0, Math.sin(a));
        relief(g, lit(['#fff0b0', '#bfeaff', '#ffc9f0'][i % 3], 0.85), x, 0.12 + front * 0.14, z - 0.02, starShape(0.13 + 0.13 * front), 0.05, 0.012, 1);
      } else {
        const c = ['#ff9cc4', '#fff0b0', '#ff8f7a', '#c9a6ff'][i % 4];
        for (let k = 0; k < 5; k++) {
          const b = (k / 5) * tau;
          oval(g, { c, glow: 0.2 }, x * 1.02 + Math.cos(b) * 0.1, 0.06 + Math.sin(b) * 0.1, z * 1.02 + 0.03, 0.085, 0.085, 0.06, 6);
        }
        oval(g, gold, x * 1.05, 0.06, z * 1.05 + 0.08, 0.055, 0.055, 0.045, 6);
        leaf(g, ['#3f9a7c', '#b9ec95'], [x, 0.02, z], [x * 1.18, -0.12, z * 1.18], 0.07, { steps: 2, single: true });
      }
    }
  }
  batch(g, 'actor');
  return g;
}
export function duck(g) {
  oval(g, { c: ['#f0a93f', '#fff0a0'], shine: 0.5 }, 0, 0.05, 0, 0.13, 0.085, 0.09, 12);
  oval(g, { c: ['#f0a93f', '#fff0a0'], shine: 0.5 }, -0.08, 0.16, 0, 0.07, 0.07, 0.065, 10);
  cone(g, '#f0774f', -0.155, 0.155, 0, 0.004, 0.025, 0.05, 6).rotation.z = pi / 2;
  for (const d of [-1, 1]) oval(g, '#3a2a68', -0.105, 0.18, d * 0.05, 0.011, 0.014, 0.008, 5);
  leaf(g, ['#e0953f', '#ffe08a'], [0.02, 0.07, 0.085], [0.13, 0.12, 0.09], 0.05, { steps: 2 });
}
export function cloth(g, space) {
  for (const [y, c] of [[0, ['#f08fa8', '#ffd9e2']], [0.055, ['#6fcfe0', '#d3f7ff']], [0.11, ['#f2b84f', '#fff0b4']]]) box(g, { c: space && !y ? ['#8f7fe8', '#d9ccff'] : c, glow: 0.12 }, 0, y, 0, 0.3, 0.05, 0.22, 0.02);
}
export function can(g, space) {
  const c = space ? ['#5f8fe0', '#c4e6ff'] : ['#e8846f', '#ffd0b0'];
  lathe(g, { c, shine: 0.4 }, [[0.15, -0.16], [0.18, -0.13], [0.15, 0.12], [0.13, 0.15], [0.1, 0.13], [0, 0.12]], 16);
  sweep(g, { c, shine: 0.4 }, [[-0.13, -0.08, 0], [-0.28, 0.02, 0], [-0.4, 0.18, 0]], [0.055, 0.04, 0.028], 7, 3);
  cone(g, gold, -0.42, 0.205, 0, 0.075, 0.03, 0.06, 10).rotation.z = 0.7;
  tube(g, gold, 0.022, [[0.13, 0.08, 0], [0.3, 0.1, 0], [0.28, -0.08, 0], [0.16, -0.1, 0]], 8, 5);
  tube(g, gold, 0.018, [[-0.1, 0.13, 0], [0, 0.3, 0], [0.11, 0.13, 0]], 8, 5);
  relief(g, lit(space ? '#fff0b0' : '#fff3e0', 0.7), 0, 0, 0.165, space ? starShape(0.075) : heart(0.06), 0.02, 0.005, 3);
}
// What each species wears comfortably: between ears, in front of horns, beside
// a crest. Numbers are in radii of her skull: x, y, z, size, lean, tip.
const fits = {
  cat: { bow: [0.66, 0.98, 0.42, 0.92, -0.42, 0.1], hat: [0.05, 0.98, 0.16, 0.86, -0.14, -0.04], wreath: [0, 0.66, 0, 1.02, 0, -0.1] },
  dragon: { bow: [0.72, 0.86, 0.42, 0.92, -0.42, 0.1], hat: [0.04, 0.92, 0.12, 0.84, -0.12, -0.04], wreath: [0, 0.7, 0.04, 1.02, 0, -0.1] },
  phoenix: { bow: [0.74, 0.72, 0.5, 0.98, -0.5, 0.1], hat: [0.42, 0.98, 0.42, 0.84, -0.42, 0.2], wreath: [0, 0.6, 0.02, 1.08, 0, -0.08] },
  rabbit: { bow: [0.6, 1.0, 0.46, 0.92, -0.34, 0.1], hat: [0, 1.02, 0.5, 0.78, -0.08, 0.26], wreath: [0, 0.66, 0.04, 1.06, 0, -0.08] },
};
export function dress(pet, kind, space) {
  const [x, y, z, r] = pet.crown,
    [a, b, c, size, lean, tip] = (fits[pet.kind] ?? fits.cat)[kind],
    g = wearable(pet.head, kind, space);
  g.position.set(x + a * r, y + b * r, z + c * r);
  g.rotation.set(tip, 0, lean);
  g.scale.setScalar(size * r);
  return g;
}
// The dish on its way to the table.
export function tray(scene, space) {
  const dishes = new Map();
  let shown = null;
  return (kind, pet, k, sway) => {
    if (kind && !dishes.has(kind)) {
      const g = group(scene, 0, 0, 0, true);
      food(g, kind, space);
      batch(g, 'actor');
      dishes.set(kind, g);
    }
    const g = dishes.get(kind);
    if (shown && shown !== g) shown.visible = false;
    shown = g;
    if (!g) return;
    g.visible = true;
    pet.mouth(g.position);
    g.position.x -= 0.02 * k;
    g.position.y -= 0.32 * k;
    g.position.z += 0.23 * k;
    g.rotation.z = 0.05 * sway;
    g.scale.setScalar(1.35 * k);
  };
}
