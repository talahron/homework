import { crescent, heart, starShape } from './grove.js';
import { glide, running } from './effects.js';
import { flower, head } from './garden.js';
import { blend, box, clamp, cone, diamond, dice, flat, glow, group, halo, lathe, leaf, lit, oval, pi, prism, relief, ring, shades, slab, solid, sweep, tau, tube } from './shape.js';
import { BufferGeometry, Float32BufferAttribute } from './three.js';

// The home of stages 11–20. It only grows upwards, inside the plot that was
// reserved for a house from the start: a kitchenette between the sofa and the
// armchair, and a third storey with a bathroom and a private bedroom.
export const wide = 8.5;
// The partition of the top storey, and the depth where its doorway begins.
export const wallAt = 4,
  doorway = 1.92;
const looks = {
  advanced: {
    tile: ['#ffe3dc', '#fffaf6'], accent: '#f3a6ad', china: ['#ead9e6', '#ffffff'], cabinet: ['#dd9f86', '#ffe0c4'], top: ['#f4e2d6', '#ffffff'], steel: ['#e9b6a4', '#fff1e4'],
    wall: ['#f3a272', '#ffe3ae'], panel: ['#dd8a62', '#ffc890'], floor: ['#b3694c', '#cf8a62'], trim: ['#c9824f', '#ffe0a0'], motif: '#fff0b4',
    bed: ['#9c6a50', '#f0c793'], quilt: ['#ee7d6c', '#ffd391'], stripe: '#fff3cf', soft: ['#ffd9c2', '#fffaf0'], glow: '#ffcf7a', cloth: ['#f48fa8', '#ffd86f', '#7fc9b0'],
  },
  beginner: {
    tile: ['#bcd8fb', '#f7fcff'], accent: '#8fdcf4', china: ['#cfd6f6', '#ffffff'], cabinet: ['#8a86e0', '#cfd0ff'], top: ['#d9e4ff', '#ffffff'], steel: ['#9fb0ea', '#f0f6ff'],
    wall: ['#4a43ab', '#8a80e2'], panel: ['#3f3898', '#6f66cf'], floor: ['#4b4598', '#645cb8'], trim: ['#6d76c9', '#cfdcff'], motif: '#fff0b8',
    bed: ['#7f8ade', '#eaf0ff'], quilt: ['#5566d4', '#b6c8ff'], stripe: '#fff4c8', soft: ['#dfe6ff', '#ffffff'], glow: '#b9e2ff', cloth: ['#ff9fdc', '#8fe8f7', '#ffe08a'],
  },
};
const gold = { c: ['#d9974f', '#ffe39a'], shine: 0.5 };
const water = { advanced: '#9fe9f2', beginner: '#a9dcff' };
// A checked or boarded floor as one coloured sheet.
function sheet(g, x0, x1, z0, z1, nx, nz, tone, y) {
  const pos = [],
    tones = [];
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz; k++) {
      const gap = 0.012,
        a = x0 + ((x1 - x0) * i) / nx + gap,
        b = x0 + ((x1 - x0) * (i + 1)) / nx - gap,
        c = z0 + ((z1 - z0) * k) / nz + gap,
        d = z0 + ((z1 - z0) * (k + 1)) / nz - gap,
        t = blend(tone(i, k), '#ffffff', 0);
      for (const [x, z] of [[a, c], [a, d], [b, d], [a, c], [b, d], [b, c]]) {
        pos.push(x, y, z);
        tones.push(...t);
      }
    }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.userData.tones = tones;
  return solid(g, geo, { c: '#ffffff', plain: true, glow: 0.25 });
}

export function topStorey(g, space, house, h, d, own) {
  const look = looks[space ? 'beginner' : 'advanced'],
    w = wide,
    p = wallAt;
  box(g, house.stone, w / 2, -0.1, d / 2, w + 0.3, 0.2, d + 0.16, 0.05);
  box(g, { c: house.side, glow: 0.3 }, 0, h / 2, d / 2, 0.16, h, d, 0.03);
  // Bathroom: tiles below, a soft wall above, one band of colour between.
  box(g, { c: look.tile, glow: 0.4 }, p / 2, h / 2, 0, p, h, 0.16, 0.03);
  for (let i = 1; i < 10; i++) box(g, { c: blend(look.accent, look.tile[1], 0.45), glow: 0.3 }, (i * p) / 10, 0.68, 0.083, 0.014, 1.24, 0.012, 0);
  for (const y of [0.36, 0.68, 1]) box(g, { c: blend(look.accent, look.tile[1], 0.45), glow: 0.3 }, p / 2, y, 0.083, p - 0.1, 0.014, 0.012, 0);
  box(g, { c: [look.accent, blend(look.accent, '#ffffff', 0.4)], glow: 0.3 }, p / 2, 1.35, 0.09, p - 0.06, 0.1, 0.05, 0.015);
  for (let i = 0; i < 8; i++) diamond(g, { c: '#ffffff', glow: 0.7 }, 0.32 + i * 0.48, 1.35, 0.12, 0.05, 0.035, 0.012);
  sheet(g, 0.08, p, 0.06, d, 8, 6, (i, k) => ((i + k) % 2 ? look.tile[1] : blend(look.accent, look.tile[1], 0.5)), 0.012);
  // A round window with frosted light.
  cone(g, { c: space ? ['#8d6be0', '#4a42a8'] : ['#ffe0c0', '#a9c6f2'], glow: 0.9 }, 2.78, 2.08, 0.06, 0.3, 0.3, 0.06, 20).rotation.x = pi / 2;
  ring(g, house.stone, 2.78, 2.08, 0.1, 0.33, 0.055, 1, false, 6, 22);
  for (const a of [0, pi / 2]) box(g, house.stone, 2.78, 2.08, 0.12, 0.6, 0.03, 0.03, 0).rotation.z = a;
  // The private room, or the room that is being prepared for it.
  const wall = own ? look.wall : house.wall;
  box(g, { c: wall, glow: own && space ? 0.35 : 0.45 }, (p + w) / 2, h / 2, 0, w - p, h, 0.16, 0.03);
  sheet(g, p, w - 0.06, 0.06, d, own ? (space ? 9 : 1) : 1, own && space ? 1 : 8, (i, k) => blend(own ? look.floor[0] : house.floor[0], own ? look.floor[1] : house.floor[1], ((i * 3 + k * 5) % 4) / 3), 0.012);
  if (own) {
    for (let i = 0; i < 6; i++) {
      const x = p + 0.42 + i * 0.735;
      box(g, { c: look.panel, glow: 0.3 }, x, 0.5, 0.1, 0.66, 0.66, 0.05, 0.025);
      for (const y of [1.3, 1.85, 2.4]) {
        const u = x + (y === 1.85 ? 0.36 : 0);
        if (u > w - 0.3) continue;
        if (space) relief(g, lit(look.motif, 0.85), u, y, 0.08, starShape(i % 2 ? 0.045 : 0.065), 0.014, 0, 1);
        else leaf(g, { c: look.motif, glow: 0.65 }, [u - 0.03, y - 0.09, 0.09], [u + 0.03, y + 0.1, 0.09], 0.035, { steps: 2, single: true });
      }
    }
    for (const [y, t] of [[0.93, 0.07], [0.06, 0.12]]) box(g, { c: look.trim, glow: 0.25 }, (p + w) / 2, y, 0.11, w - p, t, 0.09, 0.02);
  } else {
    // Rolled paper, a ladder and paint pots promise what comes next.
    for (const x of [6.6, 7.05]) tube(g, house.wood, 0.03, [[x, 0, 0.75], [x, 1, 0.5], [x, 1.9, 0.26]], 2, 5);
    for (let i = 0; i < 5; i++) box(g, house.wood, 6.825, 0.32 + i * 0.36, 0.67 - i * 0.09, 0.46, 0.05, 0.07, 0.015);
    for (const [i, c] of (space ? ['#8a80e2', '#b9e2ff', '#fff0b8'] : ['#ffc890', '#f48fa8', '#ffe3ae']).entries()) {
      lathe(g, ['#b9b0cc', '#ffffff'], [[0.13, 0], [0.13, 0.2], [0.14, 0.22]], 10, 5.1 + i * 0.36, 0, 1.6 + (i % 2) * 0.3);
      cone(g, c, 5.1 + i * 0.36, 0.2, 1.6 + (i % 2) * 0.3, 0.12, 0.12, 0.03, 10);
    }
    for (const [i, x] of [4.6, 4.85].entries()) {
      const roll = cone(g, { c: [look.wall[0], look.wall[1]], glow: 0.2 }, x, 0.6, 0.35, 0.085, 0.085, 1.1, 10);
      roll.rotation.z = i ? -0.08 : 0.06;
    }
    box(g, ['#c99a72', '#f0cda4'], 7.7, 0.3, 1.5, 0.75, 0.6, 0.6, 0.03);
    box(g, ['#f3a6ad', '#ffd9dc'], 7.7, 0.61, 1.5, 0.12, 0.02, 0.62, 0);
  }
  // The partition has a real doorway at its front.
  const t = 0.14;
  box(g, { c: house.panel, glow: 0.3 }, p, h / 2, doorway / 2, t, h, doorway, 0.02);
  const arch = (y) => y;
  box(g, { c: house.panel, glow: 0.3 }, p, arch(2.72), (doorway + d) / 2, t, 0.56, d - doorway, 0.02);
  for (const z of [doorway, d - 0.03]) box(g, own ? { c: look.trim, glow: 0.25 } : { c: house.trim, glow: 0.2 }, p, 1.22, z, t + 0.08, 2.44, 0.1, 0.03);
  box(g, own ? { c: look.trim, glow: 0.25 } : { c: house.trim, glow: 0.2 }, p, 2.46, (doorway + d) / 2, t + 0.08, 0.1, d - doorway + 0.06, 0.03);
  if (own) {
    const sign = group(g, p, 2.74, d + 0.03);
    if (space) relief(sign, lit('#fff0b0', 0.8), 0, 0.02, 0, crescent(0.15, 0.48), 0.05, 0.01, 1).rotation.z = -0.6;
    else relief(sign, lit('#ffcf6a', 0.8), 0, 0, 0, starShape(0.16, 8, 0.6), 0.05, 0.01, 1);
  } else {
    // Until the room is ready its doorway is closed by a ribboned door.
    box(g, { c: house.wood, glow: 0.1 }, p, 1.2, (doorway + d) / 2, 0.09, 2.36, d - doorway - 0.08, 0.02);
    ring(g, gold, p - 0.07, 1.2, d - 0.35, 0.07, 0.02, 1, false, 5, 12).rotation.y = pi / 2;
  }
  for (const [y, k] of [[0.93, 0.05], [h - 0.09, 0.14]]) box(g, { c: house.trim, glow: 0.2 }, y > 2 ? w / 2 : 0.1, y, y > 2 ? 0.11 : d / 2, y > 2 ? w : 0.08, k, y > 2 ? 0.09 : d, 0.02);
  if (space) {
    box(g, house.stone, w / 2, 0, d + 0.1, w + 0.34, 0.13, 0.12, 0.05);
    box(g, lit('#9ff6ff', 0.9), w / 2, 0, d + 0.165, w - 0.5, 0.035, 0.02, 0);
  } else {
    box(g, house.stone, w / 2, 0, d + 0.1, w + 0.2, 0.15, 0.12, 0.04);
    for (let i = 0; i < 13; i++) oval(g, house.stone, 0.5 + (i * (w - 1)) / 12, -0.085, d + 0.1, 0.25, 0.1, 0.05, 8);
  }
  shades(g, p / 2, 0.12, p * 0.56, 0.7, 0.026, 0.2);
  shades(g, (p + w) / 2, 0.12, (w - p) * 0.56, 0.72, 0.026, 0.32);
}

// Everything that stands in the rooms. `put` places a labelled item on a floor
// and returns its group and its interactive spot.
export function furnish({ has, space, floors, put, animations, house }) {
  const theme = space ? 'beginner' : 'advanced',
    look = looks[theme],
    random = dice(space ? 14 : 23);
  const stream = (g, x, y, z, h) => {
    const s = group(g, x, y, z, true);
    cone(s, lit(water[theme], 0.8), 0, -h / 2, 0, 0.028, 0.036, h, 6);
    oval(s, lit('#ffffff', 0.7), 0, -h, 0, 0.085, 0.02, 0.07, 7);
    s.visible = false;
    return s;
  };
  // A blanket that slides over whoever sleeps in the bed below it.
  const blanket = (g, spot, { x, y, z, w, h, d, tone, stripe, foot }) => {
    const b = group(g, x, y, z, true);
    oval(b, { c: tone, glow: 0.12 }, 0, 0, 0, w, h, d, 14);
    for (const k of [-0.5, 0, 0.5]) {
      const f = Math.sqrt(1 - k * k);
      ring(b, { c: stripe, glow: 0.2 }, k * w, 0, 0, 1, 0.03, 1, false, 4, 22).scale.set(d * f * 1.005, h * f * 1.02, 1);
      b.children.at(-1).rotation.y = pi / 2;
    }
    const k = glide(4.2);
    animations.push((t) => {
      const f = k(spot.sleeper ? 1 : 0, t);
      b.visible = f > 0.02;
      b.position.set(x + foot * (1 - f), y - h * 0.75 * (1 - f), z);
      b.scale.set(0.35 + 0.65 * f, (0.25 + 0.75 * f) * (1 + 0.02 * Math.sin(t * 1.9)), 0.8 + 0.2 * f);
    });
  };

  if (has('smallBed')) {
    // A bed of her own: a crescent basket, or a woven nest. It moves with her.
    const mine = has('ownRoom'),
      { g, spot } = put('smallBed', mine ? 5.34 : 5.1, mine ? 0.98 : 2.42, mine ? 2 : 1, 'לישון', 'sleep', 0.43, 0.86);
    const rim = lathe(g, look.bed, [[0.74, 0], [0.86, 0.12], [0.94, 0.3], [0.97, 0.42], [0.9, 0.44], [0.8, 0.34]], 26);
    rim.scale.z = 0.58;
    if (space) {
      const back = relief(g, { c: ['#c9b06a', '#fff4c4'], glow: 0.3 }, -0.98, 0.92, -0.1, crescent(0.5, 0.42), 0.16, 0.04, 1);
      back.rotation.z = -1.35;
      relief(g, lit('#fff2b8', 0.9), -0.72, 1.28, -0.06, starShape(0.12), 0.06, 0.015, 1);
      for (let i = 0; i < 9; i++) diamond(g, lit('#cfe9ff', 0.7), Math.cos((i / 9) * pi) * 0.94, 0.26, Math.sin((i / 9) * pi) * 0.55, 0.035, 0.05, 0.035);
    } else {
      // Woven twigs around the rim and three tall feathers at its head.
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * tau,
          b = a + 0.5;
        tube(g, { c: i % 3 ? look.bed : ['#c98a55', '#ffe0a0'] }, 0.035, [[Math.cos(a) * 0.86, 0.12 + (i % 2) * 0.1, Math.sin(a) * 0.5], [Math.cos((a + b) / 2) * 0.99, 0.28, Math.sin((a + b) / 2) * 0.575], [Math.cos(b) * 0.93, 0.42 - (i % 2) * 0.08, Math.sin(b) * 0.54]], 3, 4);
      }
      for (const [dy, dz, c] of [[0, -0.22, ['#ef7f6a', '#ffd98a']], [0.16, 0, ['#f0a04f', '#fff0b4']], [0, 0.22, ['#ef7f9a', '#ffd6c0']]]) leaf(g, { c, glow: 0.2 }, [-0.86, 0.34, dz], [-1.08, 1.08 + dy, dz * 1.7], 0.19, { face: [1, 0.2, 0.6], bow: [-0.1, 0, 0], steps: 4, shape: 0.8 });
    }
    const pad = lathe(g, look.soft, [[0.84, 0.3], [0.8, 0.4], [0.5, 0.45], [0, 0.46]], 22);
    pad.scale.z = 0.56;
    for (const [x, y, z, s] of space ? [[-0.56, 0.54, 0, 0.2], [-0.5, 0.52, 0.2, 0.15], [-0.52, 0.52, -0.2, 0.15], [-0.4, 0.5, 0.05, 0.14]] : [[-0.52, 0.53, 0, 0.22]]) oval(g, look.soft, x, y, z, s, s * 0.62, s * (space ? 1 : 1.55), 10);
    // The folded quilt waits at the foot of the bed.
    oval(g, { c: look.quilt, glow: 0.1 }, 0.56, 0.46, 0, 0.25, 0.1, 0.44, 12);
    blanket(g, spot, { x: 0.16, y: 0.5, z: 0.06, w: 0.62, h: 0.32, d: 0.5, tone: look.quilt, stripe: look.stripe, foot: 0.4 });
    const old = house.bed;
    if (old) blanket(old.g, old.spot, { x: 0.34, y: 0.76, z: 0.04, w: 0.8, h: 0.4, d: 0.62, tone: house.look.quilt, stripe: house.look.stripe[0], foot: 0.5 });
  }

  if (has('kitchen')) {
    const { g, spot } = put('kitchen', 3.94, 0.46, 0, 'לשטוף', 'sink', 0.9, 0.5);
    box(g, { c: look.cabinet, glow: 0.1 }, 0, 0.42, 0, 0.74, 0.8, 0.56, 0.04);
    box(g, look.top, 0, 0.85, 0.01, 0.8, 0.07, 0.62, 0.025);
    for (const d of [-1, 1]) {
      box(g, [look.cabinet[0], blend(look.cabinet[1], '#ffffff', 0.4)], d * 0.18, 0.42, 0.285, 0.31, 0.6, 0.03, 0.02);
      oval(g, gold, d * 0.05, 0.5, 0.31, 0.025, 0.025, 0.02, 5);
    }
    lathe(g, look.steel, [[0.23, 0.03], [0.21, 0.005], [0.14, 0], [0, 0.002]], 16, 0.02, 0.862, 0.06).scale.z = 0.72;
    ring(g, look.china, 0.02, 0.892, 0.06, 0.225, 0.022, 0.72, true, 5, 18);
    tube(g, gold, 0.026, [[0.02, 0.88, -0.17], [0.02, 1.2, -0.17], [0.02, 1.27, -0.08], [0.02, 1.2, 0.03]], 8, 6);
    for (const d of [-1, 1]) oval(g, gold, 0.02 + d * 0.11, 0.93, -0.17, 0.045, 0.03, 0.03, 6);
    const flow = stream(g, 0.02, 1.19, 0.05, 0.3);
    // A shelf with dishes for two.
    box(g, look.cabinet, -0.02, 1.62, -0.2, 0.92, 0.05, 0.24, 0.015);
    for (const [i, c] of look.cloth.entries()) {
      const plate = cone(g, { c: [c, blend(c, '#ffffff', 0.5)], glow: 0.15 }, -0.34 + i * 0.22, 1.78, -0.26, 0.12, 0.12, 0.03, 14);
      plate.rotation.x = pi / 2 - 0.16;
    }
    for (const [i, x] of [0.26, 0.38].entries()) lathe(g, { c: [look.cloth[i], blend(look.cloth[i], '#ffffff', 0.5)] }, [[0.04, 0], [0.055, 0.03], [0.06, 0.12]], 9, x, 1.645, -0.18);
    animations.push((t) => {
      const f = running(spot, t, 5);
      flow.visible = f > 0.05 && f < (spot.now === 0 ? 0.4 : 0.86);
      flow.scale.y = 1 + 0.04 * Math.sin(t * 23);
    });
  }
  if (has('stove')) {
    const { g, spot } = put('stove', 4.7, 0.46, 0, 'לבשל', 'cook', 0.9, 0.46);
    box(g, look.china, 0, 0.43, 0, 0.68, 0.82, 0.56, 0.05);
    box(g, ['#6d5f9c', '#a396cc'], 0, 0.86, 0, 0.7, 0.05, 0.58, 0.02);
    for (const [i, x] of [-0.17, 0.17].entries()) ring(g, i ? ['#5a4d86', '#8d80b8'] : lit('#ffab7a', 0.7), x, 0.89, 0.02, 0.115, 0.02, 1, true, 4, 16);
    // The oven glows behind its glass.
    box(g, look.steel, 0, 0.36, 0.285, 0.54, 0.46, 0.035, 0.03);
    box(g, { c: ['#e8743f', '#ffd08a'], glow: 0.75 }, 0, 0.36, 0.305, 0.38, 0.27, 0.02, 0.02);
    box(g, gold, 0, 0.625, 0.33, 0.44, 0.035, 0.035, 0.012);
    for (let i = 0; i < 4; i++) oval(g, { c: [look.accent, '#ffffff'] }, -0.21 + i * 0.14, 0.73, 0.29, 0.035, 0.035, 0.025, 7);
    // A small pot stays on the back ring.
    lathe(g, { c: ['#ef8f7f', '#ffd0b8'], shine: 0.4 }, [[0.1, 0], [0.13, 0.03], [0.13, 0.15], [0.145, 0.17], [0.02, 0.21], [0.02, 0.25], [0, 0.26]], 12, 0.19, 0.89, -0.13);
    spot.space = space;
  }
  if (has('fridge')) {
    const { g, spot } = put('fridge', 3.2, 0.44, 0, 'לפתוח', 'snack', 1.4, 0.44);
    const shell = space ? ['#8fb4f0', '#e2f0ff'] : ['#f0a0a0', '#ffdcd2'];
    box(g, shell, 0, 0.86, -0.22, 0.66, 1.7, 0.12, 0.05);
    for (const d of [-1, 1]) box(g, shell, d * 0.3, 0.86, 0, 0.07, 1.7, 0.54, 0.03);
    for (const y of [0.05, 1.69]) box(g, shell, 0, y, 0, 0.66, 0.08, 0.54, 0.03);
    box(g, lit('#fffbea', 0.85), 0, 0.86, -0.15, 0.54, 1.56, 0.02, 0);
    for (const y of [0.42, 0.84, 1.24]) box(g, { c: ['#dff2ff', '#ffffff'], glow: 0.5 }, 0, y, 0, 0.54, 0.025, 0.4, 0);
    // Colourful food on every shelf.
    for (const [x, y, c, r] of [[-0.17, 1.33, '#ff8f8f', 0.075], [0, 1.33, '#ffd86f', 0.075], [0.17, 1.33, '#a5e08a', 0.075], [-0.15, 0.94, '#ffb35f', 0.08], [0.14, 0.93, '#c79bf0', 0.07]]) {
      oval(g, { c: [blend(c, '#a03f6a', 0.2), c], glow: 0.25, shine: 0.4 }, x, y, 0.05, r, r, r, 8);
      diamond(g, '#6fbf73', x + 0.02, y + r, 0.05, 0.03, 0.04, 0.02);
    }
    lathe(g, ['#e6f4ff', '#ffffff'], [[0.05, 0], [0.055, 0.17], [0.03, 0.22], [0.032, 0.27]], 8, 0.02, 0.86, 0.05);
    slab(g, { c: ['#f0b45e', '#fff0b0'], glow: 0.2 }, -0.13, 0.44, 0.05, 0.12, 0.13, 0.12, 3);
    cone(g, { c: ['#f48fb1', '#fff0f5'], glow: 0.2 }, 0.13, 0.51, 0.05, 0.11, 0.11, 0.13, 12);
    oval(g, '#ff6f8f', 0.13, 0.61, 0.05, 0.035, 0.035, 0.035, 6);
    lathe(g, { c: ['#9fd88a', '#e4f8b4'], glow: 0.1 }, [[0.1, 0], [0.15, 0.09], [0.13, 0.1]], 10, 0, 0.1, 0.05);
    const door = group(g, -0.33, 0, 0.27, true),
      face = [shell[0], blend(shell[1], '#ffffff', 0.35)];
    box(door, face, 0.33, 0.55, 0.035, 0.66, 1.02, 0.075, 0.05);
    box(door, face, 0.33, 1.4, 0.035, 0.66, 0.62, 0.075, 0.05);
    for (const [y, h] of [[0.86, 0.26], [1.26, 0.2]]) box(door, gold, 0.58, y, 0.1, 0.035, h, 0.035, 0.012);
    if (space) relief(door, lit('#fff0b0', 0.7), 0.27, 1.42, 0.08, starShape(0.1), 0.02, 0.005, 1);
    else relief(door, lit('#ffd0dc', 0.6), 0.27, 1.42, 0.08, heart(0.085), 0.02, 0.005, 4);
    const light = glow(g, '#fff6d0', 0, 0.95, 0.35, 1.5, 0.4),
      k = glide(6);
    animations.push((t) => {
      const f = k(spot.busy ? 1 : 0, t);
      door.rotation.y = -1.95 * f;
      light.visible = f > 0.1;
      light.material.opacity = 0.45 * f;
    });
  }

  if (has('basin')) {
    // One washstand, two bowls: teeth on the left, paws on the right.
    const { g, spot } = put('basin', 0.84, 0.46, 2, 'לצחצח', 'brush', 0.9, 0.42);
    box(g, { c: look.cabinet, glow: 0.1 }, 0.42, 0.4, 0, 1.6, 0.76, 0.52, 0.05);
    box(g, look.top, 0.42, 0.81, 0.01, 1.68, 0.07, 0.6, 0.025);
    for (const x of [-0.1, 0.42, 0.94]) {
      box(g, [look.cabinet[0], blend(look.cabinet[1], '#ffffff', 0.4)], x, 0.4, 0.265, 0.46, 0.56, 0.03, 0.02);
      oval(g, gold, x + 0.15, 0.48, 0.29, 0.024, 0.024, 0.02, 5);
    }
    const flows = [0, 0.84].map((x) => {
      lathe(g, look.china, [[0.24, 0.045], [0.22, 0.01], [0.12, -0.01], [0, -0.012]], 18, x, 0.85, 0.06).scale.z = 0.74;
      ring(g, look.china, x, 0.885, 0.06, 0.235, 0.028, 0.74, true, 5, 20);
      tube(g, gold, 0.024, [[x, 0.84, -0.17], [x, 1.06, -0.17], [x, 1.1, -0.08], [x, 1.03, 0.01]], 7, 6);
      return stream(g, x, 1.02, 0.03, 0.17);
    });
    // A wide mirror with a scalloped frame.
    const glass = oval(g, { c: space ? ['#9fb8f6', '#eef8ff'] : ['#bcd8f0', '#fffaf4'], glow: 0.6, shine: 0.5 }, 0.42, 1.68, -0.33, 0.72, 0.42, 0.03, 26);
    glass.rotation.x = 0;
    ring(g, gold, 0.42, 1.68, -0.33, 1, 0.055, 1, false, 5, 30).scale.set(0.74, 0.44, 0.8);
    for (const [x, y, s] of [[0.12, 1.8, 0.16], [0.02, 1.7, 0.09]]) box(g, lit('#ffffff', 0.8), x, y, -0.295, 0.03, s, 0.004, 0).rotation.z = -0.5;
    for (let i = 0; i < 5; i++) oval(g, lit(look.glow, 0.9), 0.42 + (i - 2) * 0.32, 2.14 - Math.abs(i - 2) * 0.06, -0.3, 0.05, 0.05, 0.05, 7);
    // Toothbrush cup, toothpaste, soap and a hanging towel.
    lathe(g, { c: [look.cloth[1], blend(look.cloth[1], '#ffffff', 0.5)] }, [[0.05, 0], [0.06, 0.14]], 9, -0.3, 0.85, -0.05);
    tube(g, { c: look.cloth[0] }, 0.012, [[-0.3, 0.9, -0.05], [-0.33, 1.12, -0.05]], 1, 4);
    tube(g, { c: look.cloth[2] }, 0.012, [[-0.29, 0.9, -0.05], [-0.26, 1.1, -0.04]], 1, 4);
    box(g, { c: ['#8fd8e8', '#ffffff'] }, -0.18, 0.885, 0.2, 0.16, 0.05, 0.07, 0.02).rotation.y = 0.3;
    if (has('soap')) {
      box(g, look.china, 1.17, 0.865, 0.12, 0.2, 0.025, 0.14, 0.01);
      oval(g, { c: ['#f59fc4', '#ffe3f0'], shine: 0.5 }, 1.17, 0.905, 0.12, 0.075, 0.04, 0.05, 9);
      ring(g, gold, 1.42, 1.12, -0.32, 0.11, 0.016, 1, false, 4, 16);
      box(g, { c: [look.cloth[0], blend(look.cloth[0], '#ffffff', 0.55)], glow: 0.1 }, 1.42, 0.86, -0.29, 0.22, 0.5, 0.05, 0.02);
    }
    const second = has('soap') ? put('soap', 1.68, 0.46, 2, 'לשטוף כפות', 'soap', 0.9, 0.4).spot : null;
    animations.push((t) => {
      const a = running(spot, t, 6.4),
        b = second ? running(second, t, 5.4) : -1;
      flows[0].visible = (a > 0.02 && a < 0.16) || (a > 0.7 && a < 0.92);
      flows[1].visible = (b > 0.04 && b < 0.24) || (b > 0.6 && b < 0.88);
      for (const f of flows) f.scale.y = 1 + 0.04 * Math.sin(t * 23);
    });
  }
  if (has('bath')) {
    const { g, spot } = put('bath', 1.34, 2.32, 2, 'להתקלח', 'bath', 0.2, 0.86);
    const tub = lathe(g, look.china, [[0.55, 0.14], [0.78, 0.2], [0.92, 0.42], [0.96, 0.62], [1.01, 0.66], [0.95, 0.68], [0.88, 0.6], [0.8, 0.34], [0, 0.3]], 26);
    tub.scale.z = 0.48;
    ring(g, gold, 0, 0.655, 0, 1, 0.022, 1, true, 4, 30).scale.set(1.01, 0.485, 1);
    for (const [x, z] of [[-0.6, 0.24], [0.6, 0.24], [-0.6, -0.24], [0.6, -0.24]]) sweep(g, gold, [[x * 0.9, 0.24, z], [x * 1.06, 0.12, z * 1.1], [x, 0.02, z * 1.1]], [0.05, 0.04, 0.045], 6, 2);
    // A gooseneck shower, and a rail with a soft towel at the other end.
    tube(g, gold, 0.026, [[-1.05, 0.05, -0.2], [-1.05, 1.5, -0.2], [-0.95, 1.86, -0.16], [-0.62, 1.92, -0.05], [-0.5, 1.8, 0]], 12, 6);
    lathe(g, gold, [[0.16, -0.03], [0.14, 0.02], [0.03, 0.08]], 12, -0.48, 1.74, 0);
    tube(g, gold, 0.02, [[1.1, 0, -0.05], [1.14, 0.55, -0.05], [1.14, 1.0, -0.05]], 3, 5);
    tube(g, gold, 0.02, [[1.14, 1, -0.25], [1.14, 1, 0.2]], 1, 5);
    const towel = group(g, 1.15, 0.99, -0.02, true);
    box(towel, { c: [look.cloth[0], blend(look.cloth[0], '#ffffff', 0.6)], glow: 0.12 }, 0.01, -0.24, 0, 0.055, 0.5, 0.36, 0.02);
    box(towel, { c: look.stripe, glow: 0.2 }, 0.012, -0.4, 0, 0.06, 0.05, 0.362, 0);
    const foam = group(g, 0, 0.66, 0, true);
    for (let i = 0; i < 17; i++) {
      const a = random() * tau,
        r = Math.sqrt(random());
      oval(foam, { c: ['#dff2ff', '#ffffff'], glow: 0.35, shine: 0.4 }, Math.cos(a) * r * 0.76, 0.01 + random() * 0.07, Math.sin(a) * r * 0.34, 0.08 + random() * 0.07, 0.07 + random() * 0.05, 0.08 + random() * 0.05, 7);
    }
    const k = glide(3.4);
    animations.push((t) => {
      const f = running(spot, t, 9.2),
        v = k(f > 0.1 && f < 0.72 ? 1 : 0, t);
      foam.visible = v > 0.03;
      foam.scale.setScalar(Math.max(0.05, v));
      foam.position.y = 0.52 + 0.14 * v + 0.012 * Math.sin(t * 3);
      // The towel leaves its rail while someone is being dried.
      towel.visible = !(f > 0.8);
    });
  }
  if (has('toilet')) {
    const { g, spot } = put('toilet', 2.62, 0.62, 2, 'להוריד מים', 'flush', 0.7, 0.38);
    lathe(g, look.china, [[0.19, 0], [0.2, 0.05], [0.13, 0.16], [0.15, 0.27], [0.25, 0.4], [0.28, 0.46], [0.22, 0.47], [0.15, 0.38], [0, 0.34]], 18, 0, 0, 0.08);
    box(g, look.china, 0, 0.66, -0.29, 0.5, 0.46, 0.22, 0.05);
    box(g, look.top, 0, 0.91, -0.29, 0.56, 0.06, 0.27, 0.025);
    oval(g, gold, 0.16, 0.76, -0.17, 0.05, 0.025, 0.03, 6);
    const swirl = group(g, 0, 0.4, 0.08, true);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * tau;
      sweep(swirl, lit(i ? '#d9f8ff' : water[theme], 0.7), [[Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17], [Math.cos(a + 0.9) * 0.12, 0, Math.sin(a + 0.9) * 0.12], [Math.cos(a + 1.9) * 0.05, -0.01, Math.sin(a + 1.9) * 0.05]], [0.012, 0.022, 0.006], 5, 2);
    }
    const lid = group(g, 0, 0.48, -0.17, true);
    oval(lid, [blend(look.accent, '#ffffff', 0.35), '#ffffff'], 0, 0.02, 0.25, 0.27, 0.035, 0.29, 16);
    if (space) relief(lid, lit('#fff0b0', 0.6), 0, 0.055, 0.25, starShape(0.09), 0.012, 0, 1).rotation.x = -pi / 2;
    else relief(lid, lit('#ffb9c8', 0.6), 0, 0.055, 0.25, heart(0.075), 0.012, 0, 4).rotation.x = -pi / 2;
    const k = glide(6);
    animations.push((t) => {
      const f = running(spot, t, 4.6),
        v = k(f > 0.04 && f < 0.78 ? 1 : 0, t);
      lid.rotation.x = -1.62 * v;
      swirl.visible = f > 0.26 && f < 0.8;
      swirl.rotation.y = -t * 9;
      swirl.scale.setScalar(clamp(1.2 - f, 0.3, 1));
    });
  }
  if (has('washer')) {
    const { g, spot } = put('washer', 3.4, 0.48, 2, 'לכבס', 'spin', 0.95, 0.42);
    const body = group(g, 0, 0, 0, true);
    box(body, look.china, 0, 0.45, 0, 0.74, 0.86, 0.6, 0.06);
    box(body, { c: [look.accent, blend(look.accent, '#ffffff', 0.5)] }, 0, 0.78, 0.3, 0.64, 0.12, 0.03, 0.02);
    for (const [x, c] of [[-0.22, '#ffd86f'], [-0.1, '#7fe0b8'], [0.2, '#ffffff']]) oval(body, { c, glow: 0.4 }, x, 0.78, 0.325, 0.03, 0.03, 0.02, 6);
    ring(body, look.steel, 0, 0.42, 0.31, 0.23, 0.045, 1, false, 6, 24);
    cone(body, { c: ['#6f7fc8', '#c4e2fb'], glow: 0.35 }, 0, 0.42, 0.295, 0.21, 0.21, 0.03, 20).rotation.x = pi / 2;
    // Clothes tumble behind the round glass.
    const drum = group(g, 0, 0.42, 0.325, true);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * tau;
      oval(drum, { c: [look.cloth[i], blend(look.cloth[i], '#ffffff', 0.4)], glow: 0.25 }, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0, 0.085, 0.06, 0.02, 8).rotation.z = a;
    }
    for (const [x, y] of [[0.12, -0.13], [-0.14, 0.02], [0.03, 0.15]]) oval(drum, lit('#ffffff', 0.8), x, y, 0.012, 0.025, 0.025, 0.01, 6);
    // A basket of laundry on the top.
    lathe(g, house.look.wood, [[0.2, 0], [0.26, 0.16], [0.28, 0.17]], 14, 0.02, 0.89, 0.02).scale.z = 0.8;
    for (const [i, x] of [-0.12, 0.04, 0.17].entries()) oval(g, { c: [look.cloth[i], blend(look.cloth[i], '#ffffff', 0.45)] }, x, 1.07, 0.02, 0.11, 0.07, 0.13, 8);
    const k = glide(2.2);
    let turn = 0,
      last = 0;
    animations.push((t) => {
      const f = running(spot, t, 6.2),
        v = k(f > 0.08 && f < 0.88 ? 1 : 0, t);
      turn += clamp(t - last, 0, 0.1) * v * 13;
      last = t;
      drum.rotation.z = turn;
      body.position.x = v * 0.012 * Math.sin(t * 41);
      body.rotation.z = v * 0.008 * Math.sin(t * 37);
    });
  }

  if (has('ownRoom')) {
    // Her window: a crescent of moonlight, or a rising sun.
    const g = group(floors[2], 6.0, 1.95, 0.1);
    if (space) {
      cone(g, { c: ['#5a3fb0', '#1f1c66'], glow: 0.9 }, 0, 0, 0, 0.42, 0.42, 0.05, 26).rotation.x = pi / 2;
      ring(g, look.trim, 0, 0, 0.03, 0.44, 0.065, 1, false, 6, 28);
      relief(g, lit('#fff6cf'), -0.02, 0.04, 0.03, crescent(0.25, 0.45), 0.02, 0, 1).rotation.z = -0.8;
      for (const [x, y, s] of [[0.2, 0.18, 0.04], [0.16, -0.18, 0.03], [-0.26, 0.2, 0.025]]) relief(g, lit('#ffffff'), x, y, 0.03, starShape(s), 0.015, 0, 1);
      halo(g, '#c9d8ff', 0, -0.1, 0.4, 2, 0.22);
    } else {
      relief(g, look.trim, 0, -0.42, 0, [[-0.5, 0], [-0.5, 0.42, -0.36, 0.7], [-0.2, 0.98, 0, 0.98], [0.2, 0.98, 0.36, 0.7], [0.5, 0.42, 0.5, 0]], 0.08, 0.02, 5);
      relief(g, { c: ['#ffb27a', '#ffe9b4'], glow: 0.95 }, 0, -0.36, 0.05, [[-0.42, 0], [-0.42, 0.38, -0.3, 0.62], [-0.16, 0.86, 0, 0.86], [0.16, 0.86, 0.3, 0.62], [0.42, 0.38, 0.42, 0]], 0.02, 0, 5);
      relief(g, lit('#fff6c8'), 0, -0.1, 0.08, starShape(0.27, 12, 0.66), 0.02, 0, 1);
      relief(g, { c: ['#e58a5f', '#f7b98a'], glow: 0.7 }, 0, -0.36, 0.1, [[-0.42, 0], [-0.3, 0.16, -0.1, 0.12], [0.1, 0.24, 0.42, 0.08], [0.42, 0]], 0.02, 0, 4);
      halo(g, '#ffd59a', 0, -0.1, 0.4, 2, 0.16);
    }
    // A garland along the top of the wall.
    for (let i = 0; i < 9; i++) {
      const x = wallAt + 0.35 + i * 0.49,
        y = 2.72 - 0.12 * Math.sin((i % 3) * 1.05);
      if (space) relief(floors[2], lit(['#fff0b0', '#bfeaff', '#ffc9f0'][i % 3], 0.8), x, y, 0.12, starShape(0.07), 0.02, 0, 1);
      else leaf(floors[2], { c: [['#ef7f6a', '#ffd98a'], ['#f0a04f', '#fff0b4'], ['#ef7f9a', '#ffd6c0']][i % 3], glow: 0.35 }, [x, y + 0.08, 0.12], [x + 0.03, y - 0.2, 0.13], 0.07, { steps: 3, single: true });
    }
  }
  if (has('ownRug')) {
    const { g } = put('ownRug', 6.35, 2.18, 2, 'לנוח', 'sit', 0.05, 0.72);
    slab(g, { c: look.quilt, glow: 0.2 }, 0, 0.016, 0, 1.05, 0.018, 0.66, 30);
    slab(g, { c: look.stripe, glow: 0.25 }, 0, 0.026, 0, 0.88, 0.014, 0.55, 30);
    slab(g, { c: space ? ['#6f7fe0', '#a9b9ff'] : ['#f39a72', '#ffc98a'], glow: 0.2 }, 0, 0.032, 0, 0.8, 0.014, 0.5, 30);
    if (space) {
      const moon = relief(g, lit('#fff3c0', 0.55), -0.02, 0.05, 0.06, crescent(0.34, 0.45), 0.008, 0, 1);
      moon.rotation.set(-pi / 2, 0, -0.7);
      moon.scale.y = 0.75;
      for (const [x, z, s] of [[0.42, -0.16, 0.09], [0.3, 0.22, 0.06], [-0.5, -0.12, 0.06]]) relief(g, lit('#ffffff', 0.55), x, 0.05, z, starShape(s), 0.008, 0, 1).rotation.x = -pi / 2;
    } else
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * tau;
        leaf(g, { c: i % 2 ? ['#ffd98a', '#fff6cf'] : ['#f7b06a', '#ffe3a0'], glow: 0.35 }, [Math.cos(a) * 0.14, 0.052, Math.sin(a) * 0.1], [Math.cos(a) * 0.62, 0.056, Math.sin(a) * 0.38], 0.075, { steps: 2, single: true, face: [0, 1, 0] });
      }
  }
  if (has('ownLamp')) {
    const { g, spot } = put('ownLamp', 8.08, 2.36, 2, 'לכבות', 'lamp', 0.9, 0.36);
    lathe(g, look.trim, [[0.2, 0], [0.18, 0.05], [0.05, 0.12], [0.035, 0.5], [0.06, 0.72], [0.1, 0.78]], 11);
    if (space) {
      oval(g, { c: ['#cfd6ff', '#fffdf0'], glow: 0.85 }, 0, 1, 0, 0.24, 0.24, 0.24, 16);
      for (const [x, y, r] of [[-0.08, 1.06, 0.05], [0.09, 0.96, 0.035], [0.02, 1.14, 0.03]]) oval(g, { c: '#c4cbf4', glow: 0.7 }, x, y, 0.215, r, r, 0.02, 8);
      relief(g, gold, 0, 0.98, -0.05, crescent(0.29, 0.22), 0.1, 0.02, 1);
    } else {
      oval(g, { c: ['#ffb45f', '#fff3b8'], glow: 0.9 }, 0, 1, 0, 0.2, 0.22, 0.2, 14);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * tau;
        prism(g, gold, [Math.cos(a) * 0.19, 1 + Math.sin(a) * 0.2, 0.02], [Math.cos(a) * 0.36, 1 + Math.sin(a) * 0.37, 0.02], 0.045, 4);
      }
    }
    const light = glow(g, look.glow, 0, 1, 0.25, 2, 0.36);
    animations.push(() => {
      light.visible = !spot.open;
      spot.label = spot.open ? 'להדליק' : 'לכבות';
    });
  }
  if (has('ownTable')) {
    const { g, spot } = put('ownTable', 6.6, 0.56, 2, 'לנגן', 'musicbox', 0.7, 0.34);
    lathe(g, look.bed, [[0.17, 0], [0.15, 0.04], [0.045, 0.1], [0.05, 0.42], [0.2, 0.5], [0.27, 0.53], [0.26, 0.57], [0, 0.575]], 16);
    box(g, { c: space ? ['#6f66cf', '#b9b0ff'] : ['#d9705f', '#ffb08a'], glow: 0.15 }, 0, 0.64, 0, 0.26, 0.13, 0.2, 0.025);
    box(g, gold, 0, 0.71, 0, 0.28, 0.02, 0.22, 0.008);
    const figure = group(g, 0, 0.73, 0, true);
    if (space) relief(figure, lit('#fff3c0', 0.9), 0, 0.12, -0.02, starShape(0.11), 0.04, 0.01, 1);
    else {
      sweep(figure, { c: ['#f0a04f', '#fff0b4'], glow: 0.5 }, [[0, 0, 0], [0, 0.09, 0.01], [0, 0.17, 0.02]], [0.02, 0.045, 0.025], 7, 2);
      for (const d of [-1, 1]) leaf(figure, { c: ['#ef7f6a', '#ffd98a'], glow: 0.5 }, [d * 0.02, 0.1, 0], [d * 0.13, 0.2, -0.01], 0.05, { steps: 3 });
    }
    const k = glide(5);
    let turn = 0,
      last = 0;
    animations.push((t) => {
      const f = running(spot, t, 5),
        v = k(f >= 0 ? 1 : 0, t);
      turn += clamp(t - last, 0, 0.1) * v * 4.2;
      last = t;
      figure.rotation.y = turn;
      figure.position.y = 0.66 + 0.09 * v;
    });
  }
  if (has('ownDecor')) {
    // It hangs over the foot of the bed and turns when it is touched.
    const { g, spot } = put('ownDecor', 4.62, 2.3, 2, 'לסובב', 'charm', 2, 0.42);
    const m = group(g, 0.2, 2.62, -0.35, true);
    tube(m, house.look.stone, 0.01, [[0, 0.36, 0], [0, 0, 0]], 1, 3);
    ring(m, gold, 0, 0, 0, 0.4, 0.016, 1, true, 4, 24);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * tau,
        x = Math.cos(a) * 0.4,
        z = Math.sin(a) * 0.4,
        drop = 0.3 + (i % 3) * 0.12;
      tube(m, house.look.stone, 0.006, [[x, 0, z], [x, -drop, z]], 1, 3);
      if (space) {
        if (i % 2) relief(m, lit('#fff0b0', 0.8), x, -drop - 0.07, z - 0.015, starShape(0.09), 0.03, 0.008, 1);
        else {
          const c = ['#ff9fdc', '#8fe8f7', '#ffc98f'][i / 2];
          oval(m, { c: [blend(c, '#5b3fae', 0.3), c], glow: 0.35, shine: 0.4 }, x, -drop - 0.08, z, 0.085, 0.085, 0.085, 10);
          if (!i) ring(m, gold, x, -drop - 0.08, z, 0.13, 0.012, 1, true, 4, 16);
        }
      } else if (i % 2) relief(m, lit('#ffd06a', 0.8), x, -drop - 0.08, z - 0.015, starShape(0.1, 8, 0.6), 0.03, 0.008, 1);
      else leaf(m, { c: [['#ef7f6a', '#ffd98a'], ['#f0a04f', '#fff0b4'], ['#ef7f9a', '#ffd6c0']][i / 2], glow: 0.35 }, [x, -drop, z], [x + 0.04, -drop - 0.3, z], 0.085, { steps: 3 });
    }
    halo(m, look.glow, 0, -0.3, 0.2, 1.4, 0.22);
    const k = glide(1.4);
    let turn = 0,
      last = 0;
    animations.push((t) => {
      const v = k(running(spot, t, 3.6) >= 0 ? 1 : 0, t);
      turn += clamp(t - last, 0, 0.1) * (0.22 + v * 4.4);
      last = t;
      m.rotation.y = turn;
      m.rotation.z = 0.05 * v * Math.sin(t * 6);
    });
  }
  if (has('vanity')) {
    const { g, spot } = put('vanity', 7.46, 0.5, 2, 'להתייפות', 'groom', 0.8, 0.46);
    for (const x of [-0.45, 0.45]) sweep(g, look.bed, [[x, 0.62, 0.12], [x * 1.08, 0.3, 0.16], [x * 0.98, 0.02, 0.14]], [0.05, 0.04, 0.03], 7, 2);
    box(g, look.bed, 0, 0.68, 0, 1.12, 0.16, 0.5, 0.05);
    for (const x of [-0.27, 0.27]) {
      box(g, [look.bed[0], blend(look.bed[1], '#ffffff', 0.4)], x, 0.68, 0.255, 0.48, 0.11, 0.02, 0.015);
      oval(g, gold, x, 0.68, 0.275, 0.028, 0.028, 0.02, 5);
    }
    // The mirror, with a frame of petals or of moons.
    oval(g, { c: space ? ['#8fa6f4', '#e4f2ff'] : ['#a9c3e6', '#fdeee2'], glow: 0.4, shine: 0.4 }, 0, 1.36, -0.24, 0.36, 0.48, 0.03, 24);
    ring(g, gold, 0, 1.36, -0.24, 1, 0.07, 1, false, 5, 28).scale.set(0.38, 0.5, 0.7);
    for (const [x, y, s] of [[-0.14, 1.52, 0.22], [-0.2, 1.42, 0.12]]) box(g, lit('#ffffff', 0.85), x, y, -0.2, 0.028, s, 0.004, 0).rotation.z = -0.5;
    if (space) relief(g, lit('#fff0b0', 0.85), 0, 1.95, -0.24, crescent(0.15, 0.45), 0.05, 0.012, 1);
    else for (let i = -2; i <= 2; i++) leaf(g, { c: ['#ef8a6a', '#ffe0a0'], glow: 0.3 }, [i * 0.07, 1.84, -0.24], [i * 0.17, 2.1 - Math.abs(i) * 0.06, -0.22], 0.075, { steps: 3, single: true });
    // Comb, brush, and the three things to try on.
    box(g, { c: look.cloth[2] }, -0.42, 0.775, 0.08, 0.16, 0.02, 0.05, 0.008).rotation.y = 0.5;
    oval(g, { c: [look.cloth[0], '#ffffff'] }, -0.28, 0.785, 0.14, 0.07, 0.025, 0.045, 8);
    for (const d of [-1, 1]) leaf(g, { c: ['#ef6f94', '#ffc0d0'] }, [0.26, 0.82, 0.08], [0.26 + d * 0.12, 0.86, 0.08], 0.055, { steps: 2 });
    lathe(g, { c: ['#7a63cf', '#c9b2ff'] }, [[0.11, 0], [0.11, 0.02], [0.06, 0.03], [0.055, 0.13], [0, 0.135]], 10, 0.44, 0.76, -0.06);
    for (const d of [-1, 1]) oval(g, lit('#fff3cf'), d * 0.47, 1.36, -0.2, 0.05, 0.05, 0.05, 8);
  }

  if (has('gallery')) {
    // One large frame shows a chosen picture; two small ones keep it company.
    const { g, spot } = put('gallery', 3.5, 0.13, 1, 'תמונה אחרת', 'picture', 1.9, 0.46);
    g.position.y = 1.95;
    box(g, gold, -0.14, 0, 0.03, 1.06, 0.84, 0.08, 0.03);
    box(g, ['#fff6ea', '#ffffff'], -0.14, 0, 0.06, 0.94, 0.72, 0.05, 0.01);
    for (const [y, c] of [[0.21, look.cloth[0]], [-0.21, look.cloth[2]]]) {
      box(g, gold, 0.66, y, 0.03, 0.4, 0.36, 0.06, 0.02);
      box(g, { c: [blend(c, '#ffffff', 0.55), '#ffffff'], glow: 0.3 }, 0.66, y, 0.055, 0.32, 0.28, 0.04, 0);
      const f = group(g, 0.66, y, 0.1);
      f.scale.setScalar(0.24);
      head(f, c, y > 0 ? 'daisy' : 'star');
    }
    const pictures = [0, 1, 2, 3].map((n) => {
      const p = group(g, -0.14, 0, 0.1, true);
      const skies = space ? [['#ffd0ec', '#8f7ff0'], ['#1f1c66', '#7a4ab8'], ['#8fe8f7', '#5566d4'], ['#ffe08a', '#ff9fc0']] : [['#ffe3c0', '#a9c6f2'], ['#ffd98a', '#f48fa8'], ['#c9ecd0', '#8fc9ee'], ['#3f4a9c', '#b06fc0']];
      box(p, { c: skies[n], glow: 0.7 }, 0, 0, 0, 0.84, 0.62, 0.02, 0);
      if (n === 0) {
        // Two friends side by side.
        const face = (x, c, belly) => {
          oval(p, { c: [blend(c, '#5a3f8a', 0.2), c], glow: 0.3 }, x, -0.15, 0.03, 0.13, 0.14, 0.03, 12);
          oval(p, { c: belly, glow: 0.4 }, x, -0.17, 0.05, 0.075, 0.09, 0.02, 10);
          oval(p, { c, glow: 0.4 }, x, 0.05, 0.04, 0.12, 0.105, 0.03, 12);
          for (const d of [-1, 1]) oval(p, '#3a2a68', x + d * 0.05, 0.055, 0.07, 0.016, 0.022, 0.01, 6);
        };
        const tuft = (x, dx, dy, w, c, y = 0.11) => leaf(p, { c, glow: 0.4 }, [x, y, 0.045], [x + dx, y + dy, 0.045], w, { steps: 3 });
        if (space) {
          face(-0.18, '#a9a4f2', '#e8e4ff');
          for (const d of [-1, 1]) tuft(-0.18 + d * 0.07, d * 0.035, 0.11, 0.04, '#8f88e8');
          face(0.18, '#dfe8ff', '#ffffff');
          for (const d of [-1, 1]) tuft(0.18 + d * 0.045, d * 0.05, 0.22, 0.035, ['#c3cffb', '#8fa2f0']);
        } else {
          face(-0.18, '#f78fc4', '#ffd9e6');
          for (const d of [-1, 1]) tuft(-0.18 + d * 0.06, d * 0.04, 0.11, 0.022, ['#ffd98a', '#fff3c0']);
          face(0.18, '#ffc27a', '#fff0c8');
          for (const [dx, dy] of [[-0.07, 0.11], [0, 0.17], [0.07, 0.11]]) tuft(0.18, dx, dy, 0.03, ['#ef7f6a', '#ffd98a']);
          cone(p, '#f0a04f', 0.18, 0.02, 0.08, 0.002, 0.018, 0.035, 6).rotation.x = pi / 2;
        }
        relief(p, lit('#ff8fae', 0.6), 0, 0.21, 0.03, heart(0.05), 0.02, 0, 3);
      } else if (n === 1) {
        relief(p, lit(space ? '#fff3c0' : '#fff6cf'), 0, 0.03, 0.03, space ? crescent(0.2, 0.45) : starShape(0.2, 12, 0.68), 0.02, 0, 1);
        for (let i = 0; i < 5; i++) relief(p, lit('#ffffff', 0.8), -0.32 + i * 0.16, 0.2 - (i % 2) * 0.36, 0.03, starShape(0.035), 0.015, 0, 1);
      } else if (n === 2) {
        relief(p, { c: space ? ['#6f5bd0', '#c3a3ff'] : ['#5fa88a', '#d9f0a8'], glow: 0.6 }, 0, -0.31, 0.02, [[-0.42, 0], [-0.42, 0.14], [-0.2, 0.44], [0.04, 0.16], [0.2, 0.34], [0.42, 0.1], [0.42, 0]], 0.02, 0, 0);
        oval(p, lit('#fff6d0', 0.9), 0.2, 0.17, 0.02, 0.07, 0.07, 0.015, 12);
      } else
        for (const [x, y, k, c] of [[-0.2, -0.02, 0.36, '#ff9cc4'], [0.16, 0.06, 0.44, '#ffd873'], [0.02, -0.17, 0.28, '#b79bf5']]) {
          const f = group(p, x, y, 0.04);
          f.scale.setScalar(k);
          head(f, c, 'daisy');
        }
      return p;
    });
    spot.now ??= 0;
    spot.pick ??= 1;
    const flip = glide(9);
    let shown = 0;
    animations.push((t) => {
      const want = spot.now % 4,
        k = flip(shown === want ? 1 : 0, t);
      if (shown !== want && k < 0.12) shown = want;
      pictures.forEach((p, i) => {
        p.visible = i === shown;
        p.scale.x = Math.max(0.05, k);
      });
    });
  }
  if (has('instrument')) {
    const { g, spot } = put('instrument', 4.42, 2.36, 1, 'לנגן', 'play', 0.9, 0.5);
    slab(g, { c: look.quilt, glow: 0.2 }, 0, 0.016, 0.16, 0.86, 0.016, 0.5, 26);
    slab(g, { c: look.stripe, glow: 0.25 }, 0, 0.024, 0.16, 0.76, 0.014, 0.43, 26);
    slab(g, { c: look.quilt, glow: 0.2 }, 0, 0.03, 0.16, 0.7, 0.014, 0.39, 26);
    if (space) {
      // Star chimes on a crescent stand.
      relief(g, { c: ['#c9b06a', '#fff4c4'], glow: 0.3 }, 0, 0.5, -0.05, crescent(0.5, 0.26), 0.1, 0.03, 1).rotation.z = pi;
      for (const d of [-1, 1]) lathe(g, look.trim, [[0.13, 0], [0.11, 0.05], [0.04, 0.1], [0.035, 0.52]], 9, d * 0.47, 0, 0);
      for (let i = 0; i < 6; i++) {
        const x = -0.33 + i * 0.132,
          len = 0.5 - i * 0.05,
          y = 0.5 + Math.sqrt(Math.max(0, 0.2 - x * x)) * 0.9;
        cone(g, { c: [['#8fe8f7', '#ff9fdc', '#ffe08a'][i % 3], '#ffffff'], glow: 0.35, shine: 0.6 }, x, y - len / 2, 0.02, 0.026, 0.026, len, 7);
        relief(g, lit('#fff0b0', 0.8), x, y - len - 0.06, 0, starShape(0.045), 0.03, 0.006, 1);
      }
    } else {
      // A golden harp with a carved wing.
      sweep(g, gold, [[-0.34, 0.06, 0], [-0.4, 0.62, 0], [-0.36, 1.12, 0], [-0.1, 1.28, 0], [0.14, 1.1, 0], [0.36, 1.12, 0]], [0.055, 0.045, 0.05, 0.05, 0.045, 0.03], 7, 3);
      sweep(g, gold, [[-0.36, 0.06, 0], [0, 0.46, 0], [0.36, 1.08, 0]], [0.08, 0.085, 0.05], 7, 3);
      box(g, look.bed, -0.24, 0.05, 0, 0.5, 0.1, 0.3, 0.03);
      for (let i = 0; i < 8; i++) {
        const f = (i + 0.7) / 8.6;
        tube(g, lit('#fffbe6', 0.7), 0.006, [[-0.36 + f * 0.72, 0.08 + f * 1, 0.01], [-0.38 + f * 0.7, 1.2 - 0.12 * Math.sin(f * pi * 0.9), 0.01]], 1, 3);
      }
      for (const [dx, dy] of [[-0.2, 0.18], [-0.26, 0.05], [-0.22, -0.08]]) leaf(g, { c: ['#ef8a6a', '#ffe6b0'], glow: 0.3 }, [-0.38, 1.12, 0.04], [-0.38 + dx, 1.14 + dy, 0.05], 0.07, { steps: 3, single: true });
    }
    halo(g, look.glow, 0, 0.8, 0.2, 1.4, 0.2);
    spot.space = space;
  }
  if (has('plants')) {
    const plant = (g, s, seed) => {
      lathe(g, { c: space ? ['#6f66cf', '#c9c2ff'] : ['#d9705f', '#ffc2a4'] }, [[0.15 * s, 0], [0.2 * s, 0.08 * s], [0.22 * s, 0.26 * s], [0.25 * s, 0.29 * s], [0.18 * s, 0.28 * s]], 12);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * tau + seed,
          r = (0.26 + (i % 3) * 0.1) * s,
          h = (0.62 + ((i * 5) % 4) * 0.13) * s;
        leaf(g, { c: i % 2 ? ['#3f9a7c', '#a5e39a'] : ['#58ad84', '#d6f5b0'], sway: 0.06 }, [Math.cos(a) * 0.05 * s, 0.26 * s, Math.sin(a) * 0.05 * s], [Math.cos(a) * r, h, Math.sin(a) * r * 0.8], 0.11 * s, { steps: 3, single: true, face: [Math.cos(a) * 0.4, 0.7, 0.7], bow: [0, 0.1 * s, 0] });
      }
    };
    const { g } = put('plants', 0.5, 2.5, 1, 'להשקות', 'tend', 0.8, 0.42);
    plant(g, 1.05, 0.3);
    const bloom = group(g, 0.02, 0.36, 0.04);
    bloom.scale.setScalar(0.62);
    flower(bloom, space ? '#8fe8f7' : '#ff9cc4', 'star');
    plant(group(floors[0], 6.6, 0, 0.46), 1.15, 1);
    if (floors[2]) plant(group(floors[2], 3.62, 0, 2.86), 0.62, 2);
    for (const [f, x] of [[0, 0.5], [1, 6.45]]) {
      // Hanging baskets of trailing leaves.
      const b = group(floors[f], x, 2.5, 0.42);
      tube(b, house.look.stone, 0.01, [[0, 0.45, 0], [0, 0.05, 0]], 1, 3);
      lathe(b, house.look.wood, [[0.05, -0.16], [0.16, -0.08], [0.19, 0.03]], 10);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * tau;
        leaf(b, { c: i % 2 ? ['#3f9a7c', '#a5e39a'] : ['#58ad84', '#e2f7b8'], sway: 0.02 }, [Math.cos(a) * 0.14, 0.02, Math.sin(a) * 0.14], [Math.cos(a) * 0.32, -0.12 - (i % 3) * 0.12, Math.sin(a) * 0.3], 0.08, { steps: 3, single: true, bow: [0, 0.1, 0] });
      }
    }
  }
  if (has('homeGlow')) {
    // A pull cord on the ground floor lights every room at once.
    const { g, spot } = put('homeGlow', 2.02, 2.62, 0, 'לכבות', 'lamp', 1.3, 0.34);
    tube(g, gold, 0.012, [[0, 2.98, 0], [0, 1.32, 0]], 1, 4);
    if (space) relief(g, lit('#fff0b0', 0.8), 0, 1.22, -0.03, starShape(0.11), 0.06, 0.015, 1);
    else relief(g, lit('#ffc0cc', 0.8), 0, 1.22, -0.03, heart(0.1), 0.06, 0.015, 4);
    const lamps = floors.map((f, i) => {
      const w = i === 2 ? wallAt : house.width,
        string = group(f, 0, 0, 0, true),
        cord = [],
        n = Math.round(w * 2.6);
      for (let k = 0; k <= n; k++) {
        const x = 0.2 + (k * (w - 0.3)) / n,
          y = 2.79 - 0.12 * Math.abs(Math.sin((k * pi) / 6)),
          c = ['#ffe79a', '#ffb3d2', '#a9e4ff'][k % 3];
        cord.push([x, y, 0.13]);
        oval(string, lit(c), x, y - 0.055, 0.15, 0.036, 0.05, 0.036, 6);
        if (k % 3 === 1) halo(string, c, x, y - 0.05, 0.2, 0.42, 0.4);
      }
      tube(f, look.trim, 0.01, cord, n * 2, 3);
      return string;
    });
    // The chandelier over the table.
    const c = group(floors[0], 3.7, 2.45, 1.62),
      flames = group(floors[0], 3.7, 2.45, 1.62, true);
    tube(c, gold, 0.016, [[0, 0.55, 0], [0, 0.1, 0]], 1, 4);
    ring(c, gold, 0, 0, 0, 0.42, 0.024, 1, true, 5, 24);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * tau,
        x = Math.cos(a) * 0.42,
        z = Math.sin(a) * 0.42;
      tube(c, gold, 0.012, [[0, 0.14, 0], [x * 0.6, 0.12, z * 0.6], [x, 0, z]], 3, 4);
      lathe(c, space ? look.trim : ['#fff0dc', '#ffffff'], [[0.05, 0.01], [0.035, 0.12]], 6, x, 0, z);
      diamond(c, { c: [look.accent, '#ffffff'], glow: 0.4 }, x, -0.1, z, 0.035, 0.07, 0.035);
      diamond(flames, lit('#fff6cf'), x, 0.17, z, 0.032, 0.065, 0.032);
      if (i % 2) halo(flames, look.glow, x, 0.17, z, 0.42, 0.42);
    }
    halo(flames, look.glow, 0, 0, 0.3, 2.2, 0.2);
    lamps.push(flames);
    animations.push((t) => {
      spot.label = spot.open ? 'להדליק' : 'לכבות';
      for (const l of lamps) l.visible = !spot.open;
      if (!spot.open) flames.position.y = 2.45 + 0.004 * Math.sin(t * 9);
    });
  }
}
