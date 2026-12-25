import { hoop } from './blower.js';
import { comets, jets, motion, radiance, spray } from './effects.js';
import { ease, gesture, lasts, span } from './gestures.js';
import { can, cloth, cup, dishes, duck, foam, food, foods, pan, pot, styles, toothbrush, towel } from './props.js';
import { starShape, heart } from './grove.js';
import { batch, clamp, group, oval, pi, relief, slab, tau } from './shape.js';
import { vista } from './vistas.js';

// Every Chapter Two activity is one row of this table:
//   seconds  how long it lasts (Infinity: until the player leaves)
//   stand    where the companion stands, from the object: [x, z]
//   mirror   she stands on its left, so she must face the other way
//   act      f (0–1) and age (seconds) → body-neutral gesture channels
//   seat     where she sits, from the object: [x, y, z] (a tub, boat or swing)
//   lands    she may get off wherever the ride has taken her
//   make     builds the props once and returns the function that moves them
//   song     [second, note], and `hush` for water or wind
//   choices  icons for a small set of variations (the spot remembers `pick`)
//   next     what follows when it ends by itself
// Nothing here is saved, rewarded or sent to the server.
const mix = (a, b, k) => a + (b - a) * k;
const wave = (age, speed) => Math.sin(age * speed);
const arc = (f, a, b) => Math.sin(clamp((f - a) / (b - a), 0, 1) * pi);
const at = (g, v, x = 0, y = 0, z = 0, k = 1) => g.position.set(v.x + x * k, v.y + y * k, v.z + z * k);
const drift = (g, a, b, k, lift = 0) => g.position.set(mix(a[0], b[0], k), mix(a[1], b[1], k) + lift * Math.sin(k * pi), mix(a[2], b[2], k));
const xyz = (v, x = 0, y = 0, z = 0, k = 1) => [v.x + x * k, v.y + y * k, v.z + z * k];
const show = (g, k) => {
  g.visible = k > 0.02;
  g.scale.setScalar(Math.max(0.02, k));
};
const model = (parent, build, ...rest) => {
  const g = group(parent, 0, 0, 0, true);
  build(g, ...rest);
  batch(g, 'actor');
  return g;
};
const lights = { mountains: ['#ffc94f', '#ff94b4', '#ffe58a', '#ff8f62'], space: ['#a5e2ff', '#ffa2e6', '#fff0b0', '#b59aff'] };
const glints = (space) => (space ? lights.space : lights.mountains);
const silence = { mode: '', level: 0 };
const watery = ['#bfeeff', '#8fd8f6', '#e6fbff'];
const tunes = [
  [[0.2, 0], [0.7, 2], [1.2, 4], [1.7, 7], [2.4, 4], [2.9, 5], [3.4, 2], [3.9, 4], [4.6, 0], [4.6, 4], [5.1, 7]],
  [[0.2, 4], [0.6, 4], [1, 5], [1.4, 7], [2.1, 7], [2.5, 5], [2.9, 4], [3.3, 2], [4, 0], [4.4, 2], [4.8, 4], [5.2, 7]],
  [[0.2, 7], [0.8, 5], [1.4, 4], [2, 5], [2.6, 2], [3.2, 4], [3.8, 0], [4.4, 2], [4.8, 4], [5.2, 0]],
];

// A dish that shrinks with every bite and leaves a few crumbs.
function meal(g, { food: kind = 'apple', space }) {
  const dish = model(g, food, kind, space),
    drinks = kind === 'juice' || kind === 'soup',
    crumbs = spray(g, 14, { shape: 'soft', colors: ['#ffe2a8', '#f5b183', '#fff6dc'], size: 0.05, scatter: [0.3, 0.12, 0.2], dir: [0, 0.05, 0.05], fall: 0.6, rate: 1.4 });
  return ({ f, age, mouth, weight, k }) => {
    const bites = drinks ? 1 : [0.24, 0.46, 0.68].filter((b) => f > b).length,
      up = span(f, 0.02, 0.16, 0.84, 0.94);
    at(dish, mouth, -0.02, (drinks ? -0.2 : -0.17) - 0.35 * (1 - up), 0.2 - 0.06 * up, k);
    dish.rotation.set(drinks ? -0.5 * up * arc(f, 0.12, 0.86) : 0, 0, drinks ? 0.35 * arc(f, 0.12, 0.86) : 0.06 * wave(age, 9));
    show(dish, weight * k * (drinks ? 1.25 : 1.35 * (1 - 0.27 * bites)) * (1 - ease((f - 0.84) / 0.08)));
    at(crumbs.mesh, mouth, 0, -0.08, 0.16, k);
    crumbs.set(age, drinks ? 0 : weight * span(f, 0.2, 0.26, 0.74, 0.84));
  };
}
const chew = (f, age) => ({ both: 0.5 * span(f, 0, 0.12, 0.84, 0.95), nod: 0.12 * Math.abs(wave(age, 7)) * span(f, 0.16, 0.22, 0.76, 0.84), joy: span(f, 0.84, 0.87, 0.97, 1), tilt: 0.08 * wave(age, 3.5), wag: arc(f, 0.2, 1) });

export const routines = {
  // ---- English 11–20: the shared home ----
  sink: {
    seconds: 5,
    stand: [0.86, 0.66],
    turn: -0.12,
    choices: ['cup', 'soap'],
    hush: [[0.15, 1.9]],
    act: (f, age, { pick }) =>
      pick
        ? { both: 0.62 * span(f, 0.04, 0.14, 0.82, 0.92), roll: 0.09 * wave(age, 11) * span(f, 0.1, 0.18, 0.74, 0.82), nod: 0.34 * span(f, 0.02, 0.14, 0.8, 0.9), lean: 0.1, flutter: span(f, 0.86, 0.89, 0.96, 1), joy: span(f, 0.86, 0.89, 0.97, 1) }
        : { both: 0.55 * span(f, 0.02, 0.12, 0.88, 0.96), nod: 0.22 * span(f, 0.04, 0.12, 0.38, 0.46) - 0.3 * span(f, 0.48, 0.58, 0.82, 0.9), joy: span(f, 0.88, 0.91, 0.97, 1) },
    make(g, { space, pick }) {
      const c = !pick && model(g, cup, space),
        bubbles = spray(g, 26, { shape: 'bubble', colors: ['#ffffff', '#bfeeff', '#ffd2ec'], size: 0.075, spread: [0.12, 0.04, 0.08], dir: [0.02, 0.62, 0.1], scatter: [0.3, 0.1, 0.2], wobble: 0.05, rate: 0.62, grow: [0.5, 1.1] }),
        drops = spray(g, 20, { shape: 'drop', colors: watery, size: 0.045, dir: [0, 0.35, 0.05], scatter: [0.55, 0.2, 0.3], fall: 0.75, rate: 1.7 });
      return ({ f, age, mouth, point, weight, k }) => {
        if (c) {
          const up = span(f, 0.42, 0.54, 0.86, 0.96);
          drift(c, xyz(point, 0.03, 1.0, 0.06), xyz(mouth, -0.02, -0.12, 0.14, k), up, 0.12);
          c.rotation.x = -0.62 * span(f, 0.52, 0.62, 0.8, 0.88);
          show(c, weight * k * 1.5);
        }
        at(bubbles.mesh, point, 0.03, 0.96, 0.12);
        bubbles.set(age, pick ? weight * span(f, 0.12, 0.2, 0.78, 0.9) : 0);
        at(drops.mesh, pick && f > 0.84 ? mouth : point, 0.02, pick && f > 0.84 ? -0.3 : 0.92, 0.12);
        drops.set(age, weight * (pick ? 0.9 * span(f, 0.06, 0.1, 0.96, 1) : 0.5 * span(f, 0.06, 0.1, 0.36, 0.42)));
      };
    },
  },
  cook: {
    seconds: 7.6,
    stand: [0.94, 1.02],
    turn: -0.1,
    choices: dishes,
    song: [[0.4, 2], [1.4, 4], [2.9, 7], [4.1, 5], [5.6, 4], [6.2, 7]],
    hush: [[0.6, 5.2, 'steam']],
    act: (f, age, { pick }) => ({
      both: 0.5 * span(f, 0.02, 0.1, 0.92, 1),
      raise: pick ? 0.5 * span(f, 0.05, 0.12, 0.7, 0.78) : 0.45 * arc(f, 0.4, 0.62),
      roll: 0.07 * wave(age, 6) * span(f, 0.04, 0.1, pick ? 0.66 : 0.34, pick ? 0.74 : 0.42),
      nod: 0.2 * span(f, 0.02, 0.1, 0.36, 0.42) - (pick ? 0 : 0.42 * arc(f, 0.4, 0.62)) + 0.14 * span(f, 0.62, 0.68, 0.76, 0.84),
      tilt: 0.12 * wave(age, 3),
      lift: pick ? 0 : 0.12 * arc(f, 0.4, 0.5),
      joy: span(f, 0.8, 0.83, 0.97, 1),
      wag: arc(f, 0.5, 1),
    }),
    make(g, { space, pick }) {
      const soup = pick === 1,
        vessel = model(g, soup ? pot : pan),
        cake = !soup && model(g, (m) => {
          slab(m, { c: ['#c97a3f', '#f8cf86'], glow: 0.1 }, 0, -0.02, 0, 0.17, 0.045, 0.165, 16);
          slab(m, { c: '#ffe0a0', glow: 0.2 }, 0, 0.026, 0, 0.13, 0.004, 0.125, 16);
        }),
        spoon = model(g, (m) => {
          oval(m, { c: ['#b9805f', '#f3cf9e'] }, 0, 0, 0, 0.05, 0.02, 0.04, 8);
          slab(m, { c: ['#b9805f', '#f3cf9e'] }, 0, 0, 0, 0.016, 0.36, 0.016, 5);
        }),
        bits = soup && [['#ffb35f', 0.1], ['#8fdc92', 0.18], ['#ff8f8f', 0.26]].map(([c, when]) => ({ when, m: model(g, (m) => oval(m, { c, glow: 0.2 }, 0, 0, 0, 0.055, 0.055, 0.055, 8)) })),
        served = model(g, food, soup ? 'soup' : 'pancake', space),
        steam = spray(g, 18, { shape: 'soft', colors: ['#ffffff', '#fff3e4'], size: 0.17, spread: [0.12, 0.02, 0.08], dir: [0.02, 0.72, 0.02], scatter: [0.16, 0.05, 0.08], wobble: 0.05, rate: 0.5, grow: [0.5, 1.5] }),
        shine = spray(g, 14, { colors: glints(space), size: 0.12, dir: [0, 0.2, 0], scatter: [0.42, 0.34, 0.1], rate: 0.9 });
      return ({ f, age, mouth, point, weight, k }) => {
        const hob = xyz(point, -0.16, 0.9, 0.06),
          busy = weight * (1 - ease((f - 0.76) / 0.05));
        vessel.position.set(...hob);
        show(vessel, busy * 1.05);
        const stir = span(f, 0.02, 0.08, soup ? 0.7 : 0.32, soup ? 0.76 : 0.38);
        spoon.position.set(hob[0] + 0.09 * Math.cos(age * 6), hob[1] + (soup ? 0.24 : 0.07), hob[2] + 0.07 * Math.sin(age * 6));
        spoon.rotation.set(0.25, 0, -0.35 + 0.08 * Math.cos(age * 6));
        show(spoon, stir * weight);
        if (cake) {
          const flip = clamp((f - 0.4) / 0.2, 0, 1);
          cake.position.set(hob[0] - 0.12 * Math.sin(flip * pi), hob[1] + 0.05 + 0.95 * Math.sin(flip * pi), hob[2] + 1.35 * Math.sin(flip * pi));
          cake.rotation.x = flip * tau * 1.5;
          show(cake, busy * ease((f - 0.06) / 0.2));
        }
        for (const { m, when } of bits || []) {
          const u = clamp((f - when) / 0.07, 0, 1);
          drift(m, xyz(mouth, -0.1, 0.02, 0.2, k), [hob[0], hob[1] + 0.2, hob[2]], u, 0.3);
          show(m, busy * Number(u > 0 && u < 1));
        }
        steam.mesh.position.set(hob[0], hob[1] + (soup ? 0.22 : 0.08), hob[2]);
        steam.set(age, busy * 0.62 * span(f, 0.06, 0.2, 0.72, 0.8));
        const ready = ease((f - 0.77) / 0.06);
        at(served, mouth, -0.02, -0.33, 0.24, k);
        show(served, weight * k * 1.35 * ready);
        at(shine.mesh, mouth, 0, -0.2, 0.3, k);
        shine.set(age, weight * span(f, 0.78, 0.82, 0.94, 1));
      };
    },
    next: ({ pick }) => ({ carry: dishes[pick === 1 ? 1 : 0] }),
  },
  snack: {
    seconds: 3,
    stand: [0.9, 1.05],
    turn: -0.15,
    choices: foods,
    song: [[0.1, 2], [1.4, 5]],
    act: (f, age) => ({ raise: 0.8 * span(f, 0.02, 0.16, 0.2, 0.34), look: -0.3 * span(f, 0.1, 0.2, 0.5, 0.6), lean: 0.1 * arc(f, 0.1, 0.6), both: 0.6 * span(f, 0.46, 0.6, 1.1, 1.2), joy: span(f, 0.7, 0.74, 0.97, 1), wag: arc(f, 0.4, 1), lift: 0.12 * arc(f, 0.7, 0.9), tilt: 0.1 * wave(age, 4) }),
    make(g, { space, pick }) {
      const dish = model(g, food, foods[pick], space),
        shine = spray(g, 10, { colors: glints(space), size: 0.1, dir: [0, 0.25, 0], scatter: [0.4, 0.3, 0.1], rate: 1 });
      return ({ f, age, mouth, point, spot, weight, k }) => {
        spot.busy = f > 0.04 && f < 0.82;
        const out = ease((f - 0.34) / 0.3);
        drift(dish, xyz(point, 0, 0.92, 0.12), xyz(mouth, -0.02, -0.3, 0.22, k), out, 0.35);
        dish.rotation.z = 0.3 * arc(f, 0.34, 0.64);
        show(dish, weight * k * 1.35 * ease((f - 0.22) / 0.08));
        at(shine.mesh, mouth, 0, -0.2, 0.26, k);
        shine.set(age, weight * span(f, 0.6, 0.66, 0.9, 1));
      };
    },
    next: ({ pick }) => ({ carry: foods[pick] }),
  },
  eat: { seconds: 4.2, stand: [0.76, 0.35], song: [[0.9, 0], [1.8, 2], [2.8, 4], [3.6, 7]], act: chew, make: meal },
  brush: {
    seconds: 6.4,
    stand: [0.84, 0.72],
    turn: -0.1,
    hush: [[0.1, 0.9], [4.4, 1.4]],
    song: [[5.9, 7]],
    act: (f, age) => ({ raise: 0.62 * span(f, 0.1, 0.17, 0.62, 0.68), tilt: 0.16 * wave(age, 2.6) * span(f, 0.14, 0.2, 0.6, 0.66), nod: -0.12 * span(f, 0.14, 0.2, 0.6, 0.66) + 0.72 * span(f, 0.67, 0.73, 0.84, 0.91), roll: 0.03 * wave(age, 14) * span(f, 0.16, 0.2, 0.6, 0.64), joy: span(f, 0.92, 0.94, 0.99, 1) }),
    make(g, { space }) {
      const brush = model(g, toothbrush, space),
        froth = model(g, foam, 9, 0.12, 1),
        bubbles = spray(g, 12, { shape: 'bubble', colors: ['#ffffff', '#d9f6ff'], size: 0.05, dir: [0, 0.32, 0.08], scatter: [0.22, 0.08, 0.1], wobble: 0.04, rate: 0.7 }),
        drops = spray(g, 16, { shape: 'drop', colors: watery, size: 0.04, dir: [0, -0.1, 0.05], scatter: [0.16, 0.05, 0.1], fall: 0.45, rate: 1.6 }),
        gleam = spray(g, 5, { colors: ['#ffffff'], size: 0.16, dir: [0.05, 0.05, 0], scatter: [0.16, 0.12, 0.02], rate: 1.6 });
      return ({ f, age, mouth, weight, k }) => {
        const scrub = span(f, 0.12, 0.18, 0.62, 0.68);
        at(brush, mouth, 0.03 + 0.055 * wave(age, 15), 0.01 + 0.016 * wave(age, 7), 0.07, k);
        show(brush, weight * k * 1.5 * scrub);
        at(froth, mouth, 0, -0.03, 0.045, k);
        show(froth, weight * k * 1.5 * ease((f - 0.18) / 0.4) * (1 - ease((f - 0.74) / 0.08)));
        at(bubbles.mesh, mouth, 0, 0, 0.1, k);
        bubbles.set(age, weight * span(f, 0.26, 0.34, 0.6, 0.72));
        at(drops.mesh, mouth, 0, -0.05, 0.08, k);
        drops.set(age, weight * span(f, 0.74, 0.77, 0.86, 0.9));
        at(gleam.mesh, mouth, 0, 0.02, 0.14, k);
        gleam.set(age, weight * span(f, 0.92, 0.94, 0.99, 1));
      };
    },
  },
  soap: {
    seconds: 5.4,
    stand: [0.86, 0.72],
    turn: -0.1,
    hush: [[0.2, 1.1], [3.3, 1.4]],
    song: [[4.9, 7]],
    act: (f, age) => ({ both: 0.6 * span(f, 0.03, 0.12, 0.86, 0.93), roll: 0.08 * wave(age, 12) * span(f, 0.24, 0.3, 0.56, 0.62), nod: 0.28 * span(f, 0.03, 0.12, 0.84, 0.9), flutter: span(f, 0.88, 0.9, 0.97, 1), lift: 0.1 * arc(f, 0.88, 1), joy: span(f, 0.88, 0.9, 0.98, 1) }),
    make(g) {
      const hands = model(g, foam, 10, 0.13, 2),
        bubbles = spray(g, 34, { shape: 'bubble', colors: ['#ffffff', '#ffd2ec', '#bfeeff', '#fff3c4'], size: 0.085, spread: [0.16, 0.03, 0.08], dir: [0, 0.95, 0.1], scatter: [0.5, 0.16, 0.2], wobble: 0.08, rate: 0.42, grow: [0.4, 1.2] }),
        drops = spray(g, 18, { shape: 'drop', colors: watery, size: 0.045, dir: [0, 0.3, 0.05], scatter: [0.6, 0.24, 0.3], fall: 0.8, rate: 1.6 });
      return ({ f, age, mouth, weight, k }) => {
        at(hands, mouth, 0.02 + 0.04 * wave(age, 12), -0.34 + 0.015 * wave(age, 6), 0.17, k);
        show(hands, weight * k * 1.5 * span(f, 0.24, 0.36, 0.62, 0.74));
        at(bubbles.mesh, mouth, 0.02, -0.32, 0.2, k);
        bubbles.set(age, weight * span(f, 0.28, 0.36, 0.7, 0.9));
        at(drops.mesh, mouth, 0.02, -0.32, 0.18, k);
        drops.set(age, weight * Math.max(span(f, 0.05, 0.08, 0.2, 0.24), span(f, 0.64, 0.68, 0.96, 1)));
      };
    },
  },
  bath: {
    seconds: 9.2,
    stand: [0.3, 0.62],
    rest: 'sit',
    // Under the shower, whether she is upright or on four legs.
    seat: (age, spot, pet) => [-0.26 + 1.05 * pet.long, 0.36, -0.14],
    hush: [[0.6, 4.6], [7.2, 0.5]],
    song: [[1, 0], [1.7, 4], [2.4, 2], [3.1, 5], [3.8, 4], [4.5, 7], [8.6, 7]],
    act: (f, age) => ({ both: 0.8 * span(f, 0.2, 0.26, 0.5, 0.58), roll: 0.08 * wave(age, 5) * span(f, 0.1, 0.16, 0.6, 0.66) + 0.24 * wave(age, 34) * span(f, 0.72, 0.735, 0.785, 0.8), nod: -0.16 * span(f, 0.08, 0.14, 0.5, 0.6), tilt: 0.16 * wave(age, 4) * span(f, 0.16, 0.22, 0.6, 0.66) + 0.13 * wave(age, 13) * span(f, 0.84, 0.86, 0.95, 0.98), flutter: span(f, 0.72, 0.735, 0.785, 0.8), joy: Math.max(span(f, 0.24, 0.27, 0.58, 0.62), span(f, 0.82, 0.84, 0.99, 1)) }),
    make(g, { space }) {
      const hat = model(g, foam, 11, 0.5, 3),
        hood = model(g, towel, space),
        toy = model(g, duck),
        rain = spray(g, 46, { shape: 'drop', colors: watery, size: 0.05, spread: [0.16, 0.02, 0.1], dir: [0, -1.05, 0], scatter: [0.34, 0.06, 0.12], fall: 0.25, rate: 1.5 }),
        bubbles = spray(g, 30, { shape: 'bubble', colors: ['#ffffff', '#ffd2ec', '#bfeeff'], size: 0.1, spread: [0.6, 0.02, 0.2], dir: [0, 1.15, 0.1], scatter: [0.3, 0.2, 0.2], wobble: 0.08, rate: 0.32, grow: [0.4, 1.2] }),
        splash = spray(g, 34, { shape: 'drop', colors: watery, size: 0.06, dir: [0, 0.6, 0.1], scatter: [1.15, 0.5, 0.4], fall: 1, rate: 1.9 });
      return ({ f, age, point, crown, weight }) => {
        at(hat, crown, 0, crown.s * 0.1, 0);
        show(hat, weight * crown.s * 1.25 * ease((f - 0.16) / 0.12) * (1 - ease((f - 0.5) / 0.1)));
        at(hood, crown, 0, -crown.s * 0.12, 0);
        hood.rotation.z = 0.12 * wave(age, 13);
        show(hood, weight * crown.s * span(f, 0.8, 0.85, 1.1, 1.2));
        at(toy, point, 0.62 + 0.05 * wave(age, 1.7), 0.62 + 0.02 * wave(age, 3.1), 0.16);
        toy.rotation.z = 0.12 * wave(age, 2.3);
        show(toy, weight * span(f, 0.04, 0.1, 0.94, 1));
        at(rain.mesh, point, -0.48, 1.72, 0.02);
        rain.set(age, weight * Math.max(span(f, 0.06, 0.09, 0.3, 0.34), span(f, 0.44, 0.48, 0.62, 0.68)));
        at(bubbles.mesh, point, 0, 0.72, 0.2);
        bubbles.set(age, weight * span(f, 0.18, 0.26, 0.62, 0.8));
        at(splash.mesh, crown, 0, -crown.s, 0.1);
        splash.set(age, weight * span(f, 0.72, 0.735, 0.8, 0.83));
      };
    },
  },
  flush: {
    seconds: 4.6,
    stand: [-0.96, 0.7],
    mirror: true,
    hush: [[0.9, 2.2, 'whirl']],
    song: [[0.3, 2], [3.7, 7]],
    act: (f, age) => ({ raise: 0.85 * span(f, 0.04, 0.12, 0.2, 0.28), nod: 0.24 * span(f, 0.26, 0.34, 0.66, 0.74), tilt: 0.2 * wave(age, 4.4) * span(f, 0.28, 0.34, 0.64, 0.7), lift: 0.3 * arc(f, 0.22, 0.34) + 0.14 * arc(f, 0.84, 0.98), spread: 0.6 * arc(f, 0.2, 0.36), joy: span(f, 0.76, 0.79, 0.97, 1), wag: arc(f, 0.3, 1) }),
    make(g) {
      const bubbles = spray(g, 18, { shape: 'bubble', colors: ['#ffffff', '#bfeeff'], size: 0.065, spread: [0.1, 0.02, 0.08], dir: [0, 0.75, 0.05], scatter: [0.26, 0.12, 0.14], wobble: 0.05, rate: 0.6 }),
        shine = spray(g, 8, { colors: ['#ffffff', '#fff3c4'], size: 0.14, dir: [0, 0.1, 0], scatter: [0.4, 0.3, 0.1], rate: 1.1 });
      return ({ f, age, point, weight }) => {
        at(bubbles.mesh, point, 0, 0.5, 0.12);
        bubbles.set(age, weight * span(f, 0.28, 0.36, 0.7, 0.8));
        at(shine.mesh, point, 0, 0.66, 0.4);
        shine.set(age, weight * span(f, 0.8, 0.84, 0.95, 1));
      };
    },
  },
  spin: {
    seconds: 6.2,
    stand: [-0.98, 0.86],
    mirror: true,
    hush: [[0.6, 4.6, 'hum']],
    song: [[0.2, 2], [5.6, 4], [5.8, 7]],
    act: (f, age) => ({ raise: span(f, 0.02, 0.07, 0.11, 0.17), tilt: 0.3 * wave(age, 5.2) * span(f, 0.16, 0.24, 0.82, 0.88), look: 0.4 * Math.cos(age * 5.2) * span(f, 0.16, 0.24, 0.82, 0.88), roll: 0.02 * wave(age, 30) * span(f, 0.2, 0.3, 0.8, 0.88), lift: 0.2 * arc(f, 0.88, 1), joy: span(f, 0.88, 0.9, 0.98, 1), wag: arc(f, 0.8, 1) }),
    make(g, { space }) {
      const shirt = model(g, (m) => oval(m, { c: space ? ['#8f7fe8', '#e0d4ff'] : ['#ef8fae', '#ffe0ea'], glow: 0.1 }, 0, 0, 0, 0.13, 0.1, 0.09, 9)),
        done = model(g, cloth, space),
        bubbles = spray(g, 26, { shape: 'bubble', colors: ['#ffffff', '#bfeeff', '#ffd2ec'], size: 0.09, spread: [0.26, 0.02, 0.1], dir: [0, 0.85, 0.12], scatter: [0.4, 0.14, 0.16], wobble: 0.07, rate: 0.4, grow: [0.4, 1.2] }),
        shine = spray(g, 12, { colors: glints(space), size: 0.13, dir: [0, 0.12, 0], scatter: [0.42, 0.26, 0.1], rate: 1 });
      return ({ f, age, mouth, point, weight, k }) => {
        const go = clamp((f - 0.05) / 0.09, 0, 1);
        drift(shirt, xyz(mouth, 0.1, -0.2, 0.2, k), xyz(point, 0, 0.42, 0.36), go, 0.35);
        shirt.rotation.z = go * 5;
        show(shirt, weight * Number(go < 1));
        at(bubbles.mesh, point, 0, 0.95, 0.2);
        bubbles.set(age, weight * span(f, 0.2, 0.3, 0.8, 0.9));
        at(done, point, 0, 1.22 + 0.05 * arc(f, 0.88, 0.96), 0.24);
        show(done, weight * ease((f - 0.88) / 0.05));
        at(shine.mesh, point, 0, 1.3, 0.36);
        shine.set(age, weight * span(f, 0.88, 0.91, 0.97, 1));
      };
    },
  },
  groom: {
    seconds: 6,
    stand: [-0.86, 0.96],
    mirror: true,
    choices: [...styles, 'bare'],
    song: [[0.6, 2], [1.6, 4], [2.6, 5], [3.7, 7], [4.2, 4], [4.7, 7]],
    act: (f, age) => ({ tilt: 0.22 * wave(age, 2.4) * span(f, 0.02, 0.08, 0.5, 0.56) + 0.14 * arc(f, 0.68, 0.82), raise: 0.75 * span(f, 0.02, 0.08, 0.5, 0.58), nod: -0.1 * span(f, 0.04, 0.1, 0.5, 0.56), look: 0.4 * Math.sin(clamp((f - 0.66) / 0.24, 0, 1) * tau), spread: 0.45 * span(f, 0.64, 0.7, 0.86, 0.94), turn: 0.35 * Math.sin(clamp((f - 0.66) / 0.26, 0, 1) * tau), joy: span(f, 0.6, 0.63, 0.97, 1), shine: arc(f, 0.55, 0.9) }),
    make(g, { space }) {
      const comb = model(g, (m) => {
          slab(m, { c: space ? ['#7f6fe0', '#dccfff'] : ['#ef7f94', '#ffd0d8'], glow: 0.12 }, 0.06, -0.02, 0, 0.2, 0.045, 0.045, 12);
          for (let i = 0; i < 6; i++) slab(m, { c: '#ffffff', glow: 0.3 }, -0.1 + i * 0.05, -0.1, 0, 0.012, 0.08, 0.02, 4);
        }),
        puff = spray(g, 18, { colors: glints(space), size: 0.14, dir: [0, 0.15, 0], scatter: [0.6, 0.45, 0.15], rate: 0.95 });
      return ({ f, age, crown, mirror, weight, k }) => {
        const d = mirror ? -1 : 1;
        // Slow strokes down beside her face, quick ones back up.
        const stroke = (age * 0.85) % 1,
          down = stroke < 0.72 ? ease(stroke / 0.72) : 1 - ease((stroke - 0.72) / 0.28);
        at(comb, crown, d * crown.s * (0.98 + 0.12 * Math.sin(down * pi)), crown.s * (1.15 - 1.5 * down), crown.s * 0.62);
        comb.rotation.z = d * (-1.25 - 0.5 * down);
        show(comb, weight * k * 1.5 * span(f, 0.03, 0.08, 0.5, 0.56));
        at(puff.mesh, crown, 0, crown.s * 0.3, crown.s * 0.6);
        puff.set(age, weight * Math.max(0.5 * span(f, 0.12, 0.2, 0.4, 0.5), span(f, 0.54, 0.57, 0.8, 0.95)));
      };
    },
    // The accessory appears after the brushing and stays on for this visit.
    during: ({ f, pick, wear }) => f > 0.55 && wear(styles[pick] ?? null),
  },
  musicbox: {
    seconds: 5,
    stand: [0.9, 0.86],
    turn: -0.12,
    song: [[0.2, 7], [0.6, 4], [1, 5], [1.4, 2], [2, 4], [2.4, 7], [2.9, 5], [3.3, 4], [3.8, 2], [4.3, 0]],
    act: (f, age) => ({ raise: 0.7 * span(f, 0, 0.06, 0.1, 0.18), roll: 0.09 * wave(age, 2.6) * span(f, 0.12, 0.24, 0.86, 1), tilt: 0.14 * wave(age, 2.6), joy: span(f, 0.22, 0.26, 0.9, 0.94), wag: 0.5 * arc(f, 0, 1) }),
    make(g, { space }) {
      const notes = spray(g, 11, { shape: 'note', colors: space ? ['#fff3c4', '#bfe9ff', '#ffb8ec'] : ['#fff0c4', '#ff9fb4', '#ffd98a'], size: 0.14, spread: [0.05, 0.02, 0.02], dir: [0.1, 1.15, 0.2], scatter: [0.42, 0.1, 0.1], wobble: 0.1, rate: 0.36, grow: [0.6, 1.1] });
      return ({ f, age, point, weight }) => {
        at(notes.mesh, point, 0, 0.86, 0.12);
        notes.set(age, weight * span(f, 0.04, 0.14, 0.84, 0.98));
      };
    },
  },
  charm: {
    seconds: 3.6,
    stand: [0.92, 0.36],
    song: [[0.3, 4], [0.7, 7], [1.2, 5], [1.8, 7], [2.6, 4]],
    act: (f, age) => ({ raise: span(f, 0.02, 0.14, 0.28, 0.4), nod: -0.34 * span(f, 0.04, 0.16, 0.8, 0.94), lift: 0.24 * arc(f, 0.06, 0.24), tilt: 0.12 * wave(age, 3.4), joy: span(f, 0.44, 0.48, 0.86, 0.92), spread: 0.4 * arc(f, 0.04, 0.4) }),
    make(g, { space }) {
      const shine = spray(g, 22, { colors: glints(space), size: 0.13, spread: [0.35, 0.1, 0.2], dir: [0, -0.75, 0.1], scatter: [0.3, 0.1, 0.2], wobble: 0.06, rate: 0.55 });
      return ({ f, age, point, weight }) => {
        at(shine.mesh, point, 0.2, 2.35, -0.1);
        shine.set(age, weight * span(f, 0.1, 0.24, 0.7, 0.96));
      };
    },
  },
  picture: {
    seconds: 1.9,
    stand: [1.12, 1.3],
    turn: -0.2,
    choices: ['heart', 'sun', 'mountain', 'flower'],
    song: [[0.1, 5], [0.5, 7]],
    act: (f, age) => ({ nod: -0.26 * span(f, 0.04, 0.2, 0.75, 0.95), tilt: 0.24 * arc(f, 0.2, 0.9), raise: 0.7 * arc(f, 0, 0.4), joy: span(f, 0.62, 0.66, 0.9, 0.96), wag: arc(f, 0.3, 1) * 0.5 + 0 * age }),
    make(g, { space }) {
      const shine = spray(g, 16, { colors: glints(space), size: 0.12, spread: [0.5, 0.36, 0], dir: [0, 0.1, 0.1], scatter: [0.18, 0.12, 0.05], rate: 0.95 });
      return ({ f, age, point, weight }) => {
        at(shine.mesh, point, -0.14, 1.95, 0.2);
        shine.set(age, weight * span(f, 0.02, 0.1, 0.6, 0.95));
      };
    },
  },
  play: {
    seconds: 6,
    stand: [0.86, -0.06],
    turn: -0.1,
    song: (spot) => tunes[(spot.turn = ((spot.turn ?? -1) + 1) % tunes.length)],
    act: (f, age) => ({ raise: (0.5 + 0.4 * wave(age, 7)) * span(f, 0.03, 0.1, 0.9, 0.98), both: (0.35 + 0.3 * wave(age, 7 + pi)) * span(f, 0.03, 0.1, 0.9, 0.98), roll: 0.08 * wave(age, 3.5), tilt: 0.13 * wave(age, 3.5), joy: span(f, 0.3, 0.33, 0.6, 0.64) + span(f, 0.9, 0.92, 0.99, 1), nod: 0.14 + 0.06 * wave(age, 7) }),
    make(g, { space }) {
      const notes = spray(g, 16, { shape: 'note', colors: space ? ['#fff3c4', '#bfe9ff', '#ffb8ec', '#c9b2ff'] : ['#fff0c4', '#ff9fb4', '#ffd98a', '#a5e3c4'], size: 0.17, spread: [0.3, 0.12, 0.05], dir: [-0.12, 1.3, 0.2], scatter: [0.5, 0.14, 0.1], wobble: 0.12, rate: 0.42, grow: [0.55, 1.15] }),
        shine = spray(g, 14, { colors: glints(space), size: 0.12, spread: [0.32, 0.36, 0.02], dir: [0, 0.16, 0.05], scatter: [0.2, 0.1, 0.05], rate: 0.8 });
      return ({ f, age, point, weight }) => {
        at(notes.mesh, point, 0, 1.0, 0.12);
        notes.set(age, weight * span(f, 0.03, 0.1, 0.88, 0.99));
        at(shine.mesh, point, 0, 0.65, 0.16);
        shine.set(age, weight * 0.8 * span(f, 0.03, 0.1, 0.9, 0.99));
      };
    },
  },

  // Plants indoors and the raised bed outdoors drink from the same can.
  tend: {
    seconds: 3.9,
    stand: [1.02, 0.3],
    turn: -0.1,
    hush: [[0.7, 2.5]],
    song: [[0.2, 2], [1.4, 4], [2.4, 5], [3.2, 7]],
    act: (f, age) => ({ raise: 0.42 * span(f, 0.04, 0.18, 0.78, 0.92), nod: 0.16 * span(f, 0.1, 0.24, 0.74, 0.9), tilt: 0.1 * wave(age, 2.6), roll: 0.03 * wave(age, 2.6), joy: span(f, 0.72, 0.76, 0.96, 1), wag: arc(f, 0.2, 1), look: -0.12 }),
    make(g, { space }) {
      const jug = model(g, can, space),
        drops = spray(g, 30, { shape: 'drop', colors: watery, size: 0.045, spread: [0.05, 0.02, 0.05], dir: [-0.32, 0.02, 0.02], scatter: [0.14, 0.02, 0.1], fall: 1.15, rate: 1.25 }),
        shine = spray(g, 16, { colors: glints(space), size: 0.12, spread: [0.3, 0.08, 0.16], dir: [0, 0.3, 0.05], scatter: [0.2, 0.1, 0.1], rate: 0.8 });
      return ({ f, age, point, spot, weight, k }) => {
        // Large beds get a large can: the same props at the scale outdoors.
        const y = spot.height * 1.12 + 0.36 * k,
          tilt = span(f, 0.12, 0.26, 0.78, 0.9);
        at(jug, point, 0.5, 0, 0.42, k);
        jug.position.y = point.y + y + 0.02 * wave(age, 4) * k;
        jug.rotation.z = 0.85 * tilt;
        show(jug, weight * k);
        at(drops.mesh, point, 0.08, 0, 0.42, k);
        drops.mesh.position.y = point.y + y - 0.08 * k;
        drops.mesh.scale.setScalar(k);
        drops.set(age, weight * span(f, 0.2, 0.28, 0.76, 0.84));
        at(shine.mesh, point, 0, 0, 0.1, k);
        shine.mesh.position.y = point.y + spot.height * 0.9;
        shine.mesh.scale.setScalar(k);
        shine.set(age, weight * span(f, 0.5, 0.6, 0.9, 1));
      };
    },
  },

  // ---- Hebrew reading 13–20: the garden ----
  gather: {
    seconds: 5.2,
    stand: [-2.2, 1],
    mirror: true,
    view: 'close',
    song: [[0.2, 0], [0.5, 0], [0.8, 0], [1.5, 7], [2.6, 4], [3.3, 5], [4.1, 7]],
    act: (f, age, { space }) => ({ both: 0.75 * span(f, 0, 0.06, 0.22, 0.28) + 0.65 * span(f, 0.26, 0.32, space ? 0.62 : 0.84, space ? 0.72 : 0.92), roll: 0.07 * wave(age, 27) * span(f, 0.02, 0.06, 0.2, 0.24), nod: -0.3 * span(f, 0.2, 0.24, 0.3, 0.4) + (space ? -0.3 * span(f, 0.5, 0.6, 0.9, 1) : 0.14 * Math.abs(wave(age, 7)) * span(f, 0.44, 0.5, 0.78, 0.84)), lift: 0.2 * arc(f, 0.26, 0.36), joy: span(f, 0.34, 0.37, 0.44, 0.48) + span(f, 0.84, 0.87, 0.98, 1), spread: 0.5 * span(f, 0.6, 0.7, 0.9, 1), shine: arc(f, 0.4, 0.9), wag: arc(f, 0.3, 1) }),
    make(g, { space }) {
      const ripe = model(g, (m) => {
          if (space) relief(m, { c: ['#ffd77a', '#fffbe0'], glow: 0.7 }, 0, 0, -0.06, starShape(0.24), 0.12, 0.03, 1);
          else relief(m, { c: ['#ef6a5f', '#ffc98a'], glow: 0.35, shine: 0.6 }, 0, 0, -0.07, heart(0.2), 0.14, 0.05, 5);
        }),
        leaves = spray(g, 20, { shape: 'soft', colors: space ? ['#d3f1fb', '#fbdff5'] : ['#cdeb8f', '#ffe08a'], size: 0.12, spread: [1.1, 0.2, 0.3], dir: [0, -1.9, 0.1], scatter: [0.4, 0.2, 0.2], wobble: 0.16, rate: 0.5 }),
        crumbs = spray(g, 12, { shape: 'heart', colors: ['#ff9f8a', '#ffd98a'], size: 0.12, dir: [0, 0.5, 0.1], scatter: [0.7, 0.24, 0.2], rate: 0.8 }),
        rise = space && comets(g, glints(true), { count: 3, turns: 1.4, radius: 1.5, height: 4 });
      return ({ f, age, point, mouth, spot, actor, weight, k }) => {
        const [x, y, z] = spot.from ?? [0, 2, 0],
          fall = clamp((f - 0.16) / 0.14, 0, 1);
        drift(ripe, xyz(point, x, y, z), xyz(mouth, 0, -0.27, 0.23, k), fall ** 1.7, 0.2);
        ripe.rotation.z = 0.5 * (1 - fall) * wave(age, 14);
        const bites = space ? 0 : [0.5, 0.62, 0.74].filter((b) => f > b).length;
        show(ripe, weight * Number(f > 0.155) * (space ? 1 - ease((f - 0.48) / 0.1) : 1 - 0.3 * bites) * (f > 0.86 ? 0 : 1));
        at(leaves.mesh, point, 0, 3.2, 0.5);
        leaves.set(age, weight * span(f, 0.03, 0.1, 0.26, 0.42));
        at(crumbs.mesh, mouth, 0, -0.05, 0.16, k);
        crumbs.set(age, space ? 0 : weight * span(f, 0.5, 0.56, 0.86, 0.98));
        if (rise) {
          rise.mesh.position.copy(actor);
          rise.set(clamp((f - 0.48) / 0.5, 0, 1));
        }
      };
    },
  },
  raft: {
    seconds: Infinity,
    stand: [0.2, -0.75],
    view: 'close',
    rest: 'sit',
    shrink: 0.44,
    hush: [[0.3, 1.6]],
    song: [[0.3, 0], [0.9, 4], [1.6, 7]],
    // Out to the middle of the lagoon, then slow loops around the lilies.
    lands: true,
    sail(age, sail) {
      if (motion.reduced) age = Math.min(age, 2);
      const out = ease(age / 3.2),
        loop = ease((age - 2) / 3),
        a = (age - 2) * 0.42;
      return [sail.x * out + 0.95 * loop * Math.sin(a), sail.z * out + 0.42 * loop * Math.sin(a * 2)];
    },
    seat(age, spot) {
      const [x, z] = this.sail(age, spot.sail);
      return [x, 0.34, z];
    },
    act: (f, age) => ({ roll: 0.05 * wave(age, 1.35), tilt: 0.12 * wave(age, 0.9), look: 0.3 * wave(age, 0.7), joy: Number(age % 7 > 4.4 && age % 7 < 6), raise: 0.6 * Number(age % 7 > 4.4 && age % 7 < 6) * Math.abs(wave(age, 6)), wag: 0.4 }),
    make(g) {
      const foamy = spray(g, 16, { shape: 'soft', colors: ['#f4ffff'], size: 0.16, spread: [0.9, 0, 0.3], dir: [0.1, 0.02, 0.1], scatter: [0.3, 0.01, 0.2], rate: 0.6, grow: [0.5, 1.4] });
      return ({ age, spot, point, weight }) => {
        spot.afloat = weight > 0.5;
        if (spot.ride && weight > 0) {
          const [x, z] = routines.raft.sail(age, spot.sail);
          // The boat belongs to the island, so its own numbers are local.
          spot.ride.position.x = spot.x + x;
          spot.ride.position.z = spot.z + z;
          foamy.mesh.position.set(point.x + x, 0.13, point.z + z + 0.4);
        }
        foamy.set(age, 0.6 * weight * ease(age / 0.6));
      };
    },
  },
  symbol: {
    seconds: 5.4,
    stand: [-1.75, 1.3],
    mirror: true,
    view: 'close',
    song: [[0.5, 0], [1, 4], [1.5, 7], [2.3, 5], [2.9, 7], [3.7, 4], [4.3, 7]],
    hush: [[0.6, 3.6, 'wind']],
    act: (f, age) => ({ raise: span(f, 0.02, 0.12, 0.3, 0.42), lean: 0.12 * arc(f, 0.02, 0.4), nod: -0.16 * span(f, 0.3, 0.42, 0.9, 1), spread: 0.8 * span(f, 0.34, 0.5, 0.84, 0.96), tilt: 0.1 * wave(age, 2), joy: span(f, 0.56, 0.6, 0.9, 0.94), shine: arc(f, 0.2, 1), lift: 0.16 * arc(f, 0.3, 0.5) }),
    make(g, { space }) {
      const wisps = comets(g, glints(space), { count: 5, turns: 0.8, radius: 2.6, height: 3.6, size: 0.3 }),
        dust = spray(g, 26, { colors: glints(space), size: 0.19, spread: [0.7, 0.7, 0.05], dir: [-0.9, 0.9, 1.5], scatter: [2.1, 1.3, 0.5], wobble: 0.1, rate: 0.34 });
      return ({ f, age, point, weight }) => {
        at(wisps.mesh, point, -0.3, 0.5, 0.8);
        wisps.set(clamp((f - 0.16) / 0.8, 0, 1));
        at(dust.mesh, point, 0, 1, 0.3);
        dust.set(age, 0.8 * weight * span(f, 0.14, 0.24, 0.72, 0.96));
      };
    },
  },
  lantern: {
    seconds: 1.8,
    stand: [0, 0.5],
    song: [[0.3, 4], [0.9, 7]],
    act: (f) => ({ raise: span(f, 0.02, 0.2, 0.5, 0.7), nod: -0.2 * arc(f, 0, 0.9), lift: 0.2 * arc(f, 0.1, 0.5), joy: span(f, 0.55, 0.6, 0.9, 0.96), wag: arc(f, 0.3, 1) }),
    make(g, { space }) {
      const sparks = [-1, 1].map(() => spray(g, 7, { colors: glints(space), size: 0.26, scatter: [0.16, 0.16, 0.1], dir: [0, 0, 0], rate: 1.6 }));
      return ({ f, age, point, mouth, spot, weight }) => {
        const go = ease((f - 0.1) / 0.36);
        sparks.forEach((s, i) => {
          const d = i ? 1 : -1;
          s.mesh.position.set(mix(mouth.x, point.x + (spot.lanterns ?? 0), go), mix(mouth.y, 1.8, go) + 0.7 * Math.sin(go * pi), mix(mouth.z + 0.3, d * 1.7, go));
          s.set(age, spot.open ? weight * span(f, 0.08, 0.14, 0.5, 0.75) : 0);
        });
      };
    },
  },
  swing: {
    seconds: Infinity,
    stand: [0.2, 1.25],
    view: 'close',
    rest: 'sit',
    shrink: 0.3,
    song: [[0.3, 0], [1.1, 4], [1.9, 7]],
    hush: [[0.5, 2.4, 'wind']],
    // She sits where the seat is, on the same arc and at the same angle.
    seat(age, spot) {
      const a = spot.sway ?? 0;
      return [Math.sin(a) * 2.98, 3.62 - Math.cos(a) * 2.98 + 0.02, 0.3];
    },
    tip: (spot) => spot.sway ?? 0,
    act: (f, age, { spot }) => ({ spread: 0.35 * Math.abs(spot.sway ?? 0) * 2.6, joy: Number(Math.abs(spot.sway ?? 0) > 0.2), nod: -0.1, tilt: -0.5 * (spot.sway ?? 0), wag: 0.3 + 0 * age, both: 0.4 }),
    make: () => ({ spot, weight }) => {
      spot.riding = weight > 0.5;
    },
  },
  scope: {
    seconds: Infinity,
    stand: [-0.75, 0.5],
    mirror: true,
    song: [[0.5, 4], [1.1, 7]],
    act: (f, age) => ({ lean: 0.1 * ease(age / 0.6), raise: 0.6 * span(age, 0.1, 0.5, 0.8, 1.2), nod: -0.06 * ease(age / 0.6), tilt: 0.12 * ease(age / 0.6) }),
    lens: (age) => ease((age - 0.75) / 0.5),
    views: 3,
    make: (g, { space }) => vista(g, space),
  },
  release: {
    seconds: 6,
    stand: [0, -1.5],
    view: 'close',
    song: [[0.5, 0], [1, 2], [1.5, 4], [2, 5], [2.5, 7], [3.4, 4], [4.2, 7]],
    act: (f, age) => ({ both: span(f, 0.06, 0.2, 0.62, 0.78), spread: 0.9 * span(f, 0.1, 0.26, 0.66, 0.84), nod: 0.2 * arc(f, 0, 0.12) - 0.34 * span(f, 0.14, 0.3, 0.84, 0.98), turn: tau * ease((f - 0.42) / 0.3), lift: 0.3 * arc(f, 0.36, 0.76), tilt: 0.1 * wave(age, 2), joy: span(f, 0.3, 0.34, 0.86, 0.9), shine: arc(f, 0.1, 0.9) }),
  },
  fountain: {
    seconds: 8.6,
    stand: [2.75, 1.9],
    hush: [[0.2, 7.6]],
    song: [[0.2, 0], [0.6, 2], [1, 4], [1.4, 7], [2.2, 5], [2.6, 7], [3.4, 4], [3.8, 5], [4.2, 7], [5, 0], [5.4, 4], [5.8, 7], [6.4, 4], [6.9, 5], [7.4, 7]],
    act: (f) => (f < 0.54 ? gesture('dance', clamp(f / 0.52, 0, 1)) : gesture('hello', clamp((f - 0.56) / 0.4, 0, 1))),
    make(g, { space }) {
      const ribbons = comets(g, glints(space), { count: 6, train: 18, turns: 1.3, radius: 2.5, height: 6.4, size: 0.42 }),
        crown = jets(g, [{ n: 12, per: 6, r: 0.2, out: 1.9, up: 2.3, y: 0, c: '#ffffff' }], { size: 0.11 }),
        petals = spray(g, 44, { shape: space ? 'star' : 'heart', colors: glints(space), size: 0.24, spread: [2.4, 0.4, 0.8], dir: [0, -3.4, 0.4], scatter: [0.8, 0.5, 0.4], wobble: 0.3, rate: 0.26 });
      return ({ f, age, point, weight }) => {
        at(ribbons.mesh, point, 0, 1.2, -0.7);
        ribbons.set((f * 2) % 1);
        crown.mesh.visible = f < 1;
        at(crown.mesh, point, 0, 1.6, -0.7);
        crown.uniforms.power.value = weight * (0.35 + 0.75 * Math.abs(Math.sin(f * pi * 4)));
        at(petals.mesh, point, 0, 5.6, 0.2);
        petals.set(age, weight * span(f, 0.3, 0.42, 0.86, 0.98));
      };
    },
  },

  // ---- The bubble blower ----
  // She speaks into the ring, or listens to what a bubble has brought. `voice`
  // is what sounds there at this moment, and how loud (bubbles.js).
  bubble: {
    seconds: Infinity,
    act: (f, age, { voice: { mode, level } = silence }) =>
      mode === 'hear'
        ? { tilt: 0.2 * wave(age, 1.7), nod: -0.12 + 0.12 * level, lean: 0.06, roll: 0.05 * wave(age, 1.7), joy: ease((age - 0.5) / 0.3), wag: 0.35 + 0.65 * level, flutter: 0.12 * level }
        : { nod: -0.06 + 0.16 * level, lean: 0.1 + 0.05 * level, squash: 0.045 * level, both: 0.42 * ease(age / 0.5), tilt: 0.06 * wave(age, 2.2), wag: 0.25 + 0.5 * level, spread: 0.18 * level },
    make(g, { space }) {
      const breath = spray(g, 20, { shape: 'soft', colors: space ? ['#bdeeff', '#ffc9f2', '#ffffff'] : ['#ffe2b8', '#ffd0dc', '#ffffff'], size: 0.15, spread: [0.05, 0.04, 0.05], scatter: [0.14, 0.12, 0.1], wobble: 0.03, rate: 1.25, grow: [0.45, 1.25] }),
        { dir } = breath.mesh.material.uniforms;
      return ({ age, mouth, point, weight, voice = silence }) => {
        at(breath.mesh, mouth);
        dir.value.set(point.x - mouth.x, point.y + hoop.y - mouth.y, point.z - mouth.z);
        breath.set(age, voice.mode === 'speak' ? 0.9 * weight * voice.level : 0);
      };
    },
  },

  // ---- Math 11–20: the second friend ----
  touch: {
    seconds: 2.8,
    stand: [1.95, 0.7],
    turn: -0.1,
    song: [[0.2, 4], [0.8, 7], [1.5, 5], [2, 7]],
    act: (f, age) => ({ raise: span(f, 0.04, 0.16, 0.5, 0.66), nod: 0.2 * span(f, 0.04, 0.2, 0.7, 0.86), tilt: 0.24 * wave(age, 3), joy: span(f, 0.55, 0.6, 0.92, 0.97), wag: arc(f, 0.2, 1) }),
    make(g, { space }) {
      const shine = spray(g, 26, { colors: glints(space), size: 0.2, spread: [0.4, 0.5, 0.1], dir: [0, 1.1, 0.2], scatter: [0.9, 0.3, 0.2], wobble: 0.1, rate: 0.55 });
      return ({ f, age, point, weight }) => {
        at(shine.mesh, point, 0, 1, 0.4);
        shine.set(age, weight * span(f, 0.12, 0.22, 0.7, 0.96));
      };
    },
  },
};

// Gestures that need no object: a companion's own signature, and the three
// things two friends do together. Light grows with the size of the moment.
const sparkle = { hello: [0, 10], curious: [0, 0], farewell: [0, 0], flourish: [2, 26], dance: [3, 22], celebrate: [6, 56], highfive: [0, 22], nuzzle: [0, 16], duet: [4, 26] };
const tune = {
  hello: [[0.1, 4], [0.5, 7]],
  curious: [[0.3, 2], [1, 4]],
  farewell: [],
  flourish: [[0.2, 0], [0.5, 4], [0.9, 7], [1.5, 5], [1.9, 7]],
  dance: [[0.2, 0], [0.9, 4], [1.5, 5], [2.1, 4], [2.6, 7], [3, 5], [3.4, 7], [4, 0]],
  celebrate: [[0.3, 0], [0.6, 2], [0.9, 4], [1.2, 7], [1.9, 5], [2.4, 7], [3, 4], [3.5, 5], [4, 7], [4.7, 0]],
  highfive: [[1, 4], [1.2, 7]],
  nuzzle: [[0.8, 4], [1.5, 5], [2.3, 7]],
  duet: [[0.2, 0], [0.7, 4], [1.2, 0], [1.7, 4], [2.2, 5], [2.7, 7], [3.3, 5], [3.8, 7], [4.5, 0]],
};
for (const name of Object.keys(tune))
  routines[name] = {
    seconds: lasts(name),
    free: true,
    song: tune[name],
    act: (f, age, { side = 1, long }) => gesture(name, f, side, long),
    make(g, { space, friends }) {
      const [n, dust] = sparkle[name],
        warm = glints(space),
        ribbons = n && comets(g, warm, { count: n, train: n > 5 ? 20 : 14, turns: name === 'celebrate' ? 2.2 : 1.4, radius: friends ? 2.6 : 1.9, height: name === 'celebrate' ? 5.6 : 4, size: 0.4 }),
        glory = (name === 'celebrate' || name === 'flourish') && radiance(g, space ? '#f4f6ff' : '#fff6cf', space ? '#a9b8ff' : '#ffc24a', name === 'celebrate' ? 5.4 : 3.6, space),
        shine = dust && spray(g, dust, { shape: friends && name !== 'highfive' ? 'heart' : 'star', colors: warm, size: friends ? 0.24 : 0.2, spread: friends ? [0.2, 0.2, 0.05] : [0.6, 0.4, 0.2], dir: [0, 1, 0.3], scatter: [friends ? 1.1 : 1.6, 0.6, 0.5], fall: 0.4, rate: 0.62 });
      return ({ f, age, actor, height, meet, weight, body }) => {
        const p = meet ?? actor,
          y = meet ? 0 : height * body * 0.45;
        if (ribbons) {
          ribbons.mesh.position.copy(p);
          ribbons.mesh.scale.setScalar(body);
          ribbons.set(name === 'celebrate' ? clamp(f < 0.5 ? f * 2.1 : (f - 0.44) * 1.9, 0, 1) : f);
        }
        if (glory) {
          at(glory.mesh, p, 0, y * 1.1, -0.9 * body);
          glory.mesh.scale.setScalar(body);
          glory.set(age, weight * (name === 'celebrate' ? 0.9 * span(f, 0.36, 0.5, 0.76, 0.96) : 0.6 * arc(f, 0.2, 1)));
        }
        if (shine) {
          at(shine.mesh, p, 0, y, 0.5 * body);
          shine.mesh.scale.setScalar(body);
          shine.set(age, weight * (name === 'highfive' ? span(f, 0.42, 0.45, 0.62, 0.85) : span(f, 0.25, 0.4, 0.75, 0.96)));
        }
      };
    },
  };

// Where somebody stands to use a thing, measured from it. A long body needs
// more room on the side it stretches to; indoors everybody is smaller.
export function footing(spot, long = 0, room = false) {
  const [dx, dz] = spot.stand ?? routines[spot.kind].stand ?? [0, 0.6];
  return [dx + Math.sign(dx) * long * (room ? 1 : 1 / 0.536), dz];
}
// How near somebody is to a thing. The action button offers the nearest one
// below `offered`.
export const offered = 1.088;
export const nearness = (spot, here) => Math.hypot(spot.x - here.x, spot.z - here.z) - (spot.reach ?? spot.radius * 0.512);
