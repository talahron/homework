import * as T from './three.js';
import { almond, balance, calm, coat, gape, gold, lids, ovum, plume, sides, skin, smiles, trailing } from './anatomy.js';
import { rig } from './rig.js';
import { batch, blend, clamp, diamond, group, halo, leaf, lit, oval, paint, pi, relief, ring, sculpt, shadow, spark, sweep, tau, thin, vec } from './shape.js';

// Yuval's moon rabbit. Silver fur with a breath of ice blue, violet eyes with a
// star in them, a crescent on the brow and a plush star for a tail. She has no
// wings: her long ears open into two sails when she leaves the ground.
const silver = {
  kit: { shade: '#9fb6ea', body: '#dcebfb', light: '#ffffff', belly: '#ffffff', blush: '#ffb1d2', line: '#7f95d3' },
  young: { shade: '#8ca9e2', body: '#cfe3f8', light: '#ffffff', belly: '#ffffff', blush: '#ffb1d2', line: '#7089cc' },
  grown: { shade: '#7c9bdc', body: '#c3dbf5', light: '#fbfeff', belly: '#ffffff', blush: '#ffabd0', line: '#647fc6' },
};
const violet = { tilt: 0.1, pupil: [0.46, 0.56], white: ['#ffffff', '#cdd4f6'], ring: '#2c2580', honey: ['#9be4ff', '#4c33c4'], dark: '#150f4a', lash: '#3b3a8c', under: '#9db1ea', brow: '#93a9e2', rise: [1.6, 1.82, 1.7, 1.28], line: 0.7, star: '#fff6c9' };
const moon = ['#b9a7f5', '#f7f0ff'];

// One build per stage. `droop` is how far the ears hang at rest, `flop` bends
// only the tips, `stars` counts the constellation, `trail` the comet's ribbons.
const forms = {
  12: { size: 1.44, body: 0.92, head: 1.06, ear: 0.62, wide: 0.125, droop: 1, trail: 0, star: 0.62 },
  13: { size: 1.5, body: 0.98, head: 1.03, ear: 0.76, wide: 0.128, droop: 0.1, flop: 0.85, trail: 1, star: 0.74, down: 1 },
  14: { size: 1.54, body: 1.03, head: 0.99, ear: 0.9, wide: 0.13, droop: 0.02, flop: 0.32, trail: 2, star: 0.92, down: 1, stars: 5 },
  15: { size: 1.5, tall: 0.92, slim: 0.9, head: 1.08, ear: 1.0, wide: 0.115, flop: 0.12, trail: 2, star: 1.15, stars: 5 },
  16: { size: 1.56, tall: 0.98, slim: 0.94, head: 1.04, ear: 1.08, wide: 0.12, flop: 0.08, trail: 3, star: 1.28, stars: 7, glow: 1 },
  17: { size: 1.6, tall: 1.06, slim: 0.98, head: 1, ear: 1.2, wide: 0.125, trail: 3, star: 1.36, stars: 7, glow: 1, ruff: 1 },
  18: { size: 1.64, tall: 1.12, slim: 1, head: 0.98, ear: 1.32, wide: 0.13, trail: 4, star: 1.46, stars: 9, glow: 1, ruff: 2 },
  19: { size: 1.66, tall: 1.14, slim: 1.01, head: 0.98, ear: 1.38, wide: 0.132, trail: 5, star: 1.54, stars: 9, glow: 1, ruff: 2, collar: 1 },
  20: { size: 1.7, tall: 1.18, slim: 1.02, head: 0.98, ear: 1.5, wide: 0.138, trail: 7, star: 1.72, stars: 11, glow: 1, ruff: 3, collar: 1, crown: 1 },
};

// The moon egg: pearl with soft craters, a rabbit drawn in stars, and a band
// of moon phases, asleep in a silver crescent.
function egg(g, light) {
  const night = (x, y, z, f) => (f < 0.4 ? blend('#6f7fd8', '#a9bdf2', f / 0.4) : blend('#a9bdf2', '#ffffff', (f - 0.4) / 0.6));
  const on = ovum(g, { c: night, glow: 0.24, shine: 0.6 });
  // Craters lie in the shell: a dim floor with a bright far rim.
  for (const [a, y, r] of [[-0.95, 1.02, 0.1], [0.9, 0.58, 0.12], [1.45, 1.05, 0.08], [-1.7, 0.62, 0.13], [-0.72, 0.42, 0.075], [2.5, 0.9, 0.12], [0.42, 1.3, 0.06], [3.4, 0.55, 0.1]]) {
    const c = group(g, ...on(a, y, -0.004));
    c.rotation.set((0.75 - y) * 0.95, a, 0, 'YXZ');
    oval(c, { c: ['#ffffff', '#c4d2f7'], glow: 0.2 }, 0, 0, 0, r * 1.12, r * 1.06, 0.018, 12);
    oval(c, { c: ['#b4c5f4', '#8fa2e4'], glow: 0.15 }, 0, r * 0.07, 0.006, r * 0.92, r * 0.86, 0.018, 12);
  }
  // The constellation of a leaping rabbit.
  const sky = [[-0.42, 0.7], [-0.2, 0.86], [0.08, 0.84], [0.26, 0.98], [0.1, 1.2], [0.36, 1.18], [0.4, 0.9], [0.3, 0.68], [-0.08, 0.64]],
    at = sky.map(([a, y]) => on(a, y, 0.012));
  for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [3, 6], [6, 7], [2, 8], [8, 0]]) {
    const [a, b] = [sky[i], sky[j]];
    sweep(g, lit('#dff7ff', 0.85), [0, 0.5, 1].map((k) => on(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 0.008)), [0.0055, 0.0055, 0.0055], 4, 2);
  }
  at.forEach((p, i) => {
    const s = i === 3 ? 0.052 : 0.032,
      star = group(g, ...p);
    star.rotation.y = sky[i][0];
    for (const r of [0, pi / 2]) diamond(star, lit('#fffbe0', 1), 0, 0, 0, s * 0.3, s, 0.014).rotation.z = r;
  });
  // Moon phases run round the shell between two silver threads.
  for (const y of [0.3, 0.47]) {
    const loop = Array.from({ length: 33 }, (_, i) => on((i / 32) * tau, y, 0.004));
    sweep(g, { c: ['#c9d6f8', '#ffffff'], shine: 1, glow: 0.3 }, loop, loop.map(() => 0.0095), 5, 1);
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * tau,
      phase = i % 7,
      disc = group(g, ...on(a, 0.385, 0.004));
    disc.rotation.set(0.32, a, 0, 'YXZ');
    oval(disc, { c: ['#5f6cc9', '#7f8ee0'] }, 0, 0, 0, 0.052, 0.052, 0.012, 9);
    oval(disc, lit('#fff8d8', 0.9), (phase - 3) * 0.008, 0, 0.007, 0.05 * (1 - Math.abs(phase - 3) * 0.24), 0.05, 0.012, 9);
  }
  oval(g, lit('#ffffff', 0.9), ...on(-0.55, 1.2), 0.07, 0.17, 0.02).rotation.set(-0.5, -0.52, -0.33);
  // The crescent cradle and its clouds.
  const cradle = Array.from({ length: 13 }, (_, i) => {
    const a = -1.36 + (i / 12) * 2.72;
    return [Math.sin(a) * 0.92, 0.78 - Math.cos(a) * 0.78, 0.13 + 0.1 * Math.cos(a)];
  });
  sweep(g, { c: ['#a9b6ee', '#fffbe6'], glow: 0.3, shine: 0.9 }, cradle, cradle.map((_, i) => 0.012 + 0.125 * Math.sin((i / 12) * pi) ** 0.8), 10, 2);
  for (const d of sides) spark(g, d * 0.94, 0.72, 0.2, 0.12, '#fff3c0');
  for (const [x, z, s] of [[-0.62, 0.42, 1], [0.66, 0.4, 0.92], [-0.36, 0.62, 0.7], [0.38, 0.64, 0.76], [0, 0.66, 0.6], [-0.8, 0.02, 0.8], [0.84, 0.02, 0.8]])
    for (const [dx, dy, r] of [[0, 0.05, 0.15], [-0.13, 0.02, 0.1], [0.13, 0.02, 0.11]]) oval(g, { c: ['#b8b4f2', '#ffffff'], glow: 0.35 }, x + dx * s, dy * s + 0.03, z, r * s, r * s * 0.72, r * s * 0.8, 9);
  halo(light, '#a9c8ff', 0, 0.8, -0.2, 2.7, 0.26);
  for (let i = 0; i < 7; i++) halo(light, i % 2 ? '#bfe6ff' : '#fff0c0', Math.cos(i * 0.9) * 1.0, 0.4 + (i % 3) * 0.44, Math.sin(i * 0.9) * 0.7 + 0.2, 0.15, 0.95, 0.15);
}
function shell(g) {
  for (const d of sides) {
    const half = group(g, d * 0.62, 0.01, 0.22);
    half.rotation.set(0.1, -d * 0.4, d * 0.13);
    for (let i = 0; i < 8; i++) {
      const a = -1.5 + (i / 7) * 3,
        h = 0.19 + (i % 2) * 0.07 + (i % 3) * 0.02;
      leaf(half, { c: ['#8597e2', i % 2 ? '#f2f6ff' : '#d3defa'], shine: 0.7 }, [Math.sin(a) * 0.17, 0, Math.cos(a) * 0.12], [Math.sin(a) * 0.225, h, Math.cos(a) * 0.16], 0.075, { steps: 3, shape: 0.82, blunt: 0.3, face: [Math.sin(a), 0, Math.cos(a)], cup: -0.2 });
    }
    oval(half, { c: ['#c9d6f8', '#fffbe6'], shine: 1, glow: 0.3 }, 0, 0.035, 0.02, 0.19, 0.03, 0.12, 12);
  }
}

// ---- Ears that are wings ------------------------------------------------
// One sheet with its own coordinates: v runs from root to tip, u across. At
// rest it is a cupped rabbit's ear with a furry rim. Opened, the same skin
// widens behind its leading edge into a long glowing sail. Stars and lines
// carry (u, v) as well, so the constellation stretches with the sail.
function ear(parent, d, { long, wide, glow = 0, crown = 0, tones }) {
  const rows = 16,
    cols = 8,
    U = [],
    V = [],
    ox = [],
    oy = [],
    lift = [],
    tone = [],
    index = [],
    add = (u, v, c, lamp, x = 0, y = 0, h = 0) => {
      U.push(u);
      V.push(v);
      ox.push(x);
      oy.push(y);
      lift.push(h);
      tone.push(...c.map((q) => clamp(q, 0, 1)), lamp);
      return U.length - 1;
    };
  const skinTone = (u, v) => {
    // Rosy lilac in the hollow, violet towards the tip, aqua at the hem.
    let c = blend('#e6b4ee', '#9a86f2', clamp(v * 1.35, 0, 1));
    c = blend(c, '#8fe3ff', clamp((u - 0.1) * 0.9, 0, 0.75) * clamp(v * 2, 0, 1));
    c = blend(c, '#efe6ff', 0.35 * clamp(1 - Math.abs(u) * 1.4, 0, 1));
    return blend(c, '#f4fdff', 0.8 * clamp((u - 0.72) / 0.12, 0, 1));
  };
  for (const front of [1, 0])
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        const v = i / rows,
          u = (j / cols) * 2 - 1,
          fur = clamp((-u - 0.62) / 0.2, 0, 1) + clamp((u - 0.8) / 0.16, 0, 1) + clamp((v - 0.9) / 0.1, 0, 1);
        const coatTone = blend(blend(tones.body, tones.light, 0.65), tones.shade, front ? 0 : 0.12 + 0.35 * v);
        add(u, v, front ? blend(skinTone(u, v), coatTone, clamp(fur, 0, 1)) : coatTone, front ? 0.34 + 0.2 * glow : 0.12, 0, 0, front ? 0.012 : -0.012);
      }
  const n = cols + 1,
    size = (rows + 1) * n,
    quad = (a, b, c, e, flip) => (flip ? index.push(a, c, b, b, c, e) : index.push(a, b, c, b, e, c));
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const a = i * n + j;
      quad(a, a + 1, a + n, a + n + 1, d < 0);
      quad(a + size, a + 1 + size, a + n + size, a + n + 1 + size, d > 0);
    }
  const grid = U.length;
  if (glow) {
    const nodes = [[-0.2, 0.2], [0.3, 0.33], [-0.05, 0.47], [0.52, 0.55], [0.12, 0.68], [0.45, 0.78], [-0.05, 0.86]],
      joins = [[0, 1], [1, 2], [2, 4], [1, 3], [3, 5], [4, 6]];
    for (const [a, b] of joins) {
      const c = rgbOf('#d8fbff'),
        w = 0.0065;
      const k = [add(...nodes[a], c, 1, -w, 0, 0.018), add(...nodes[a], c, 1, w, 0, 0.018), add(...nodes[b], c, 1, -w, 0, 0.018), add(...nodes[b], c, 1, w, 0, 0.018)];
      index.push(k[0], k[1], k[2], k[1], k[3], k[2], k[0], k[2], k[1], k[1], k[2], k[3]);
    }
    nodes.forEach(([u, v], i) => {
      const s = (i % 3 === 0 ? 0.062 : 0.042) * (1 + crown * 0.2),
        c = rgbOf(i % 2 ? '#fffdf0' : '#fff2b4'),
        mid = add(u, v, c, 1, 0, 0, 0.026),
        rim = Array.from({ length: 8 }, (_, k) => {
          const a = (k / 8) * tau,
            r = k % 2 ? s * 0.24 : s;
          return add(u, v, c, 1, Math.cos(a) * r, Math.sin(a) * r, 0.022);
        });
      for (let k = 0; k < 8; k++) index.push(mid, rim[k], rim[(k + 1) % 8], mid, rim[(k + 1) % 8], rim[k]);
    });
  }
  const count = U.length,
    pos = new Float32Array(count * 3),
    normal = new Float32Array(count * 3),
    geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(normal, 3));
  geo.setAttribute('tone', new T.BufferAttribute(new Uint8Array(tone.map((q) => q * 255)), 4, true));
  geo.setIndex(index);
  const material = paint('actor'),
    mesh = new T.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.userData.baked = true;
  parent.add(mesh);
  // The spine of the ear, integrated from its bend.
  const cx = new Float32Array(rows * 2 + 1),
    cy = new Float32Array(rows * 2 + 1),
    turn = new Float32Array(rows * 2 + 1);
  let was = '';
  const pose = (open, droop, flop, wave, back, curl = 0) => {
    pose.now = [open, droop, flop, wave, back, curl];
    const key = pose.now.map((v) => v.toFixed(3)).join();
    if (key === was) return;
    was = key;
    const steps = rows * 2,
      length = long * (1 + 0.5 * open),
      s = 1 / steps;
    let x = 0,
      y = 0;
    for (let i = 0; i <= steps; i++) {
      const v = i * s,
        hang = clamp((v - 0.1) / 0.32, 0, 1),
        tip = clamp((v - 0.5) / 0.22, 0, 1),
        hook = clamp((v - 0.3) / 0.7, 0, 1);
      const rest = 0.1 + 0.16 * v + droop * (0.5 + 2.1 * hang * hang * (3 - 2 * hang)) + flop * 2.2 * tip * tip * (3 - 2 * tip) + curl * hook * hook * (3 - 2 * hook),
        sail = 0.72 + 0.62 * v + wave * (0.25 + 0.75 * v);
      const a = rest + (sail - rest) * open;
      turn[i] = a;
      cx[i] = x;
      cy[i] = y;
      x += Math.sin(a) * length * s;
      y += Math.cos(a) * length * s;
    }
    for (let i = 0; i < count; i++) {
      const v = V[i],
        u = U[i],
        f = v * steps,
        k = Math.min(steps - 1, Math.floor(f)),
        r = f - k,
        a = turn[k] + (turn[k + 1] - turn[k]) * r,
        px = cx[k] + (cx[k + 1] - cx[k]) * r,
        py = cy[k] + (cy[k + 1] - cy[k]) * r;
      // Narrow at the root, fullest at a third, rounded at the tip.
      const e = Math.min(1, v / 0.36),
        shape = (0.46 + 0.54 * e * e * (3 - 2 * e)) * Math.sqrt(Math.max(0, 1 - v ** 3.4)),
        sailing = u > 0 ? (1 + 2.9 * Math.sin(pi * Math.min(1, v * 0.86 + 0.1)) ** 0.8) * (1 - 0.1 * Math.abs(Math.sin(v * 10.5)) * u) : 0.8,
        w = wide * (shape + (shape * sailing - shape) * open),
        across = u * w + ox[i] * (0.4 + 0.6 * open),
        along = oy[i] * (0.4 + 0.6 * open),
        cup = wide * shape * (0.78 - 0.5 * open),
        // The open sail bellies in the wind and trails a little behind.
        z = -cup * (1 - u * u) - back * v * v - open * (0.12 * u * u * w * 3 + 0.18 * wave * v) + lift[i];
      pos[i * 3] = d * (px + Math.cos(a) * across + Math.sin(a) * along);
      pos[i * 3 + 1] = py - Math.sin(a) * across + Math.cos(a) * along;
      pos[i * 3 + 2] = z;
    }
    for (let g = 0; g < 2; g++)
      for (let i = 0; i <= rows; i++)
        for (let j = 0; j <= cols; j++) {
          const o = g * size,
            at = o + i * n + j,
            r = Math.min(i, rows - 1),
            l = o + r * n + Math.max(0, j - 1),
            m = o + r * n + Math.min(cols, j + 1),
            b = o + Math.max(0, i - 1 - (i === rows)) * n + j,
            t = o + Math.min(rows - 1, i + 1) * n + j;
          const ax = pos[m * 3] - pos[l * 3],
            ay = pos[m * 3 + 1] - pos[l * 3 + 1],
            az = pos[m * 3 + 2] - pos[l * 3 + 2],
            bx = pos[t * 3] - pos[b * 3],
            by = pos[t * 3 + 1] - pos[b * 3 + 1],
            bz = pos[t * 3 + 2] - pos[b * 3 + 2];
          const q = (g ? -1 : 1) * d,
            nx = (ay * bz - az * by) * q,
            ny = (az * bx - ax * bz) * q,
            nz = (ax * by - ay * bx) * q,
            len = Math.hypot(nx, ny, nz) || 1;
          normal[at * 3] = nx / len;
          normal[at * 3 + 1] = ny / len;
          normal[at * 3 + 2] = nz / len;
        }
    for (let i = grid; i < count; i++) normal[i * 3 + 2] = 1;
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;
    // Only an open sail is see-through.
    thin(material, open > 0.04 ? 1 - 0.24 * open : 1);
    pose.tip.set(d * cx[steps], cy[steps], -back);
  };
  // Where the ear ends, for whoever lets light come from there.
  pose.tip = vec(0, long, 0);
  return pose;
}
const rgbOf = (c) => blend(c, c, 0);

// ---- Face ---------------------------------------------------------------
function face(head, { tones, kit, stage, blink, wear }) {
  const k = kit ? 1 : 0.78,
    c = tones.body,
    masses = kit
      ? [
          [0, 0.06, -0.02, 0.385, 0.345, 0.355, c],
          [-0.185, -0.08, 0.1, 0.18, 0.155, 0.18, c],
          [0.185, -0.08, 0.1, 0.18, 0.155, 0.18, c],
          [-0.05, -0.09, 0.3, 0.09, 0.07, 0.08, c],
          [0.05, -0.09, 0.3, 0.09, 0.07, 0.08, c],
          [0, 0.0, 0.29, 0.08, 0.07, 0.09, c],
          [0, -0.165, 0.25, 0.075, 0.05, 0.075, c],
        ]
      : [
          [0, 0.07, -0.03, 0.285, 0.27, 0.285, c],
          [-0.14, -0.06, 0.07, 0.135, 0.125, 0.15, c],
          [0.14, -0.06, 0.07, 0.135, 0.125, 0.15, c],
          [-0.042, -0.095, 0.26, 0.073, 0.057, 0.072, c],
          [0.042, -0.095, 0.26, 0.073, 0.057, 0.072, c],
          [0, 0.02, 0.18, 0.08, 0, -0.035, 0.29, 0.056, c],
          [0, -0.16, 0.21, 0.06, 0.045, 0.065, c],
        ],
    eye = kit ? { x: 0.19, y: 0.07, w: 0.13, h: 0.15, turn: 0.52, iris: 0.88 } : { x: 0.15, y: 0.07, w: 0.108 - (stage - 15) * 0.0008, h: 0.112 - (stage - 15) * 0.0028, turn: 0.52, iris: 0.8 };
  const wash = coat(tones);
  const skull = sculpt(head, masses, {
    cell: kit ? 0.05 : 0.042,
    soft: kit ? 0.075 : 0.06,
    paint: (p, n, base) => {
      let out = wash(p, n, base);
      const x = Math.abs(p[0]) / k,
        y = p[1] / k,
        z = p[2] / k,
        near = (px, py, pz, r) => Math.exp(-((x - px) ** 2 + (y - py) ** 2 + (z - pz) ** 2) / (r * r));
      // Snow on the muzzle and round the eyes, a cool mask over the brow.
      out = blend(out, '#8fb0ea', 0.38 * clamp((y - 0.12) * 3.2, 0, 1) * clamp((z + 0.1) * 2.4, 0, 1));
      out = blend(out, tones.belly, clamp(1.25 - ((x - 0.1) / 0.24) ** 2 - ((y + 0.1) / 0.17) ** 2, 0, 1) * clamp((z - 0.05) * 6, 0, 1));
      out = blend(out, '#8d9fe6', 0.4 * near(eye.x / k + 0.05, eye.y / k + 0.12, 0.26, 0.1));
      return blend(out, tones.blush, 0.62 * near(0.262, -0.075, 0.24, 0.09));
    },
  });
  const find = skin(skull),
    on = (x, y, up = 0) => {
      const hit = find([x, y, 1.4], [0, 0, -1]);
      return [x, y, (hit ? hit.point[2] : 0.25 * k) + up];
    };
  for (const d of sides) almond(head, find, blink, d, { ...violet, ...eye, line: kit ? 0.68 : 0.72, star: stage > 13 ? violet.star : undefined });
  const happy = smiles(head, find, { ...eye, lash: violet.lash });
  // A small heart of a nose, and the soft Y of a rabbit's mouth.
  const tip = on(0, -0.052 * (kit ? 1 : 0.86), 0),
    s = kit ? 1 : 0.86;
  relief(head, { c: ['#d987c4', '#ffc3e4'], glow: 0.35, shine: 0.6 }, tip[0], tip[1], tip[2] + 0.006, [[-0.036 * s, 0.012 * s], [-0.03 * s, 0.03 * s, -0.012 * s, 0.024 * s], [0, 0.014 * s, 0.012 * s, 0.024 * s], [0.03 * s, 0.03 * s, 0.036 * s, 0.012 * s], [0.02 * s, -0.018 * s, 0, -0.026 * s], [-0.02 * s, -0.018 * s, -0.036 * s, 0.012 * s]], 0.014, 0.008, 4);
  sweep(head, lit('#7a78c8', 0.5), [-0.075, -0.095, -0.112].map((y) => on(0, y * s, 0.002)), [0.005, 0.005, 0.005], 5, 2);
  for (const d of sides) {
    sweep(head, lit('#7a78c8', 0.5), [[0, -0.112], [0.022, -0.133], [0.052, -0.137], [0.08, -0.12], [0.094, -0.1]].map(([x, y]) => on(x * d * s, y * s, 0.002)), [0.005, 0.0068, 0.0068, 0.005, 0.001], 5, 3);
    for (let i = 0; i < 3; i++) {
      const y = (-0.07 - i * 0.024) * s,
        from = on(d * (0.09 + i * 0.004) * s, y, -0.004);
      sweep(head, lit('#ffffff', 0.8), [from, [d * 0.26 * s, y + 0.03 - i * 0.022, from[2] + 0.02], [d * (0.45 - i * 0.03) * s, y + 0.012 - i * 0.05, from[2] - 0.08]], [0.004, 0.0036, 0.001], 4, 3);
    }
    // Cheek fur: two, then three soft points.
    for (const [y, dx, dy] of kit && !wear.down ? [[-0.1, 0.1, -0.03]] : [[-0.03, 0.12, 0.02], [-0.09, 0.13, -0.045], [-0.145, 0.1, -0.09]])
      leaf(head, { c: [blend(c, tones.light, 0.3), '#ffffff'], glow: 0.18 }, [d * 0.29 * k, y, 0.04], [d * (0.33 * k + dx), y + dy, -0.05], 0.052 * k, { steps: 4, shape: 0.8, face: [d * 0.4, 0, 0.9], cup: 0.3 });
  }
  // A forelock falls between the ears.
  if (!kit || wear.down)
    for (const [x, l, w] of [[-0.065, 0.12, 0.042], [0.06, 0.13, 0.042], [0, 0.17, 0.05]])
      leaf(head, { c: ['#dfe9ff', '#ffffff'], glow: 0.25 }, [x * 0.5, 0.33 * (kit ? 1.16 : 0.96), 0.03], [x * 1.5, 0.33 * (kit ? 1.16 : 0.96) + l * 0.35, 0.05 + l * 1.05], w, { steps: 5, shape: 0.85, face: [0, 1, 0.3], bow: [0, 0.055, 0], cup: 0.35 });
  // The crescent on the brow.
  const y0 = kit ? 0.24 : 0.205,
    brow = find([0, y0, 1.4], [0, 0, -1]),
    mark = group(head, ...brow.point),
    m = (kit ? 0.046 : 0.046) * (stage > 15 ? 1.2 : 0.92);
  mark.rotation.set(-Math.asin(clamp(brow.normal.y, -1, 1)), 0, -0.5);
  relief(mark, { c: ['#ffe9a6', '#ffffff'], glow: 0.7, shine: 1 }, 0, 0, 0.006, [[m * 0.55, m * 0.95], [-m * 1.5, m * 0.75, -m * 0.75, -m * 0.5], [-m * 0.3, -m * 1.35, m * 0.8, -m * 0.75], [-m * 0.75, -m * 0.45, -m * 0.1, m * 0.35], [m * 0.1, m * 0.75, m * 0.55, m * 0.95]], 0.008, 0.004, 6);
  if (stage > 15) halo(mark, '#fff0b8', 0, 0, 0.08, 0.3, 0.22);
  const lips = kit ? null : gape((k) => [[0, -0.114, -0.082], [0.022, -0.133, -0.059], [0.05, -0.137, -0.035], [0.07, -0.126, -0.003]].map(([x, y, low]) => on(x * s, (y + low * k) * s, 0.004)));
  return { find, happy, lips };
}
// A plush five-pointed star, and the comet ribbons that stream from it.
function starTail(tail, wear, stage) {
  const k = wear.star,
    points = Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * tau + 0.32;
      return [0, 0, 0, 0.088 * k, Math.sin(a) * 0.2 * k, Math.cos(a) * 0.2 * k, 0, 0.026 * k, i % 2 ? '#ffe08f' : '#ffeaae'];
    });
  sculpt(tail, [[0, 0, 0.0, 0.1 * k, 0.1 * k, 0.085 * k, '#ffffff'], ...points], { cell: 0.036 * k, soft: 0.06, paint: (p, n, c) => blend(blend(c, '#ffffff', clamp(n.y * 0.4, 0, 0.4)), '#e3b4f0', clamp(-n.y * 0.55, 0, 0.55)) }).userData.tint.glow = stage > 13 ? 0.42 : 0.24;
  if (stage > 13) {
    // Its bright heart shows on both faces.
    oval(tail, { c: ['#ffd980', '#fffdf0'], glow: 0.7 }, 0, 0, 0, 0.034 * k, 0.034 * k, 0.098 * k, 10);
    halo(tail, '#ffe7a0', 0, 0, -0.05, 0.62 * k, 0.16);
  }
}
function comet(g, wear, stage) {
  const n = wear.trail,
    long = [0, 0.36, 0.52, 0.86, 1.15, 1.4, 1.6, 1.95][n];
  for (let order = 0; order < n; order++) {
    const i = order % 2 ? n - 1 - (order >> 1) : order >> 1,
      f = n > 1 ? (i / (n - 1)) * 2 - 1 : 0,
      l = long * (1 - 0.24 * Math.abs(f)) * (i % 2 ? 0.86 : 1),
      hue = [['#fff6d0', '#c6ecff', '#a792ff'], ['#ffffff', '#d9c6ff', '#86dcff'], ['#fff6d0', '#a8e8ff', '#9a86f7']][i % 3],
      path = [0, 0.16, 0.34, 0.52, 0.7, 0.86, 1].map((u) => [l * (u - 0.1 * u * u), l * (0.26 * f * u ** 1.3 - 0.13 * Math.sin(u * pi * 1.25) + 0.36 * u ** 2.6), 0.05 * Math.sin(u * 5 + i) - 0.06 * u - order * 0.006]);
    plume(g, { c: (x, y, z, q) => (q < 0.4 ? blend(hue[0], hue[1], q / 0.4) : blend(hue[1], hue[2], (q - 0.4) / 0.6)), glow: 0.8, flow: 0.55 * Math.min(1, long), phase: 0.1 * i }, path, (q) => (0.05 + 0.03 * long) * Math.min(1, q * 5 + 0.3) * (1 - q ** 1.6) ** 0.8 + 0.002, { face: [0, 0.35, 1], steps: 12 + Math.round(long * 5), cup: 0.2 });
    if (stage > 15 && i % 2 === 0) for (const k of [3, 5]) halo(g, k === 3 ? '#fff2c0' : '#bfe9ff', path[k][0], path[k][1], path[k][2] + 0.08, 0.12, 0.7, 0.1);
  }
}
// The constellation is drawn on the fur: thin lines that follow the skin, with
// a small star at each joint.
function constellation(g, find, nodes, joins, glow) {
  for (const d of sides) {
    const at = nodes.map(([z, y]) => find([d * 1.2, y, z], [-d, 0, 0]));
    for (const [i, j] of joins) {
      if (!nodes[i] || !nodes[j]) continue;
      const line = [0, 0.33, 0.67, 1].map((k) => find([d * 1.2, nodes[i][1] + (nodes[j][1] - nodes[i][1]) * k, nodes[i][0] + (nodes[j][0] - nodes[i][0]) * k], [-d, 0, 0])).filter(Boolean);
      if (line.length === 4) sweep(g, lit(glow ? '#8fe4ff' : '#a9c4ff', glow ? 0.95 : 0.6), line.map((h) => h.point.map((v, q) => v + h.normal.toArray()[q] * 0.002)), [0.005, 0.0065, 0.0065, 0.005], 4, 2);
    }
    at.forEach((hit, i) => {
      if (!hit) return;
      const s = (i % 3 === 0 ? 0.046 : 0.031) * (glow ? 1.2 : 1),
        star = group(g, ...hit.point.map((v, q) => v + hit.normal.toArray()[q] * 0.006));
      star.quaternion.setFromUnitVectors(vec(0, 0, 1), hit.normal);
      for (const r of [0, pi / 2]) diamond(star, lit(i % 2 ? '#ffffff' : '#fff3bd', 1), 0, 0, 0, s * 0.3, s, 0.01).rotation.z = r;
      if (glow && i % 3 === 0) halo(star, '#a9ecff', 0, 0, 0.03, 0.2, 0.2);
    });
  }
}
const links = [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [5, 6], [2, 7], [7, 8], [3, 9], [9, 10]];

function kit(o) {
  const { body, head, wear, stage, tones, blink } = o,
    { body: k, head: h } = wear,
    c = tones.body;
  const torso = sculpt(
    body,
    [
      [0, 0.36 * k, -0.01, 0.285 * k, 0.32 * k, 0.28 * k, c],
      [0, 0.24 * k, -0.05, 0.33 * k, 0.23 * k, 0.32 * k, c],
      [0, 0.52 * k, 0.03, 0.2 * k, 0, 0.7 * k, 0.05, 0.15 * k, c],
      [-0.21 * k, 0.2 * k, 0.05, 0.15 * k, 0.19 * k, 0.2 * k, c],
      [0.21 * k, 0.2 * k, 0.05, 0.15 * k, 0.19 * k, 0.2 * k, c],
    ],
    { cell: 0.06, soft: 0.1, paint: coat(tones, (p, n) => n.z * 1.9 - 0.7 - Math.abs(p[0]) * 3.4) },
  );
  head.position.set(0, 0.95 * k, 0.07);
  head.scale.setScalar(h);
  o.face = face(head, { tones, kit: true, stage, blink, wear });
  o.earAt = [0.15, 0.3, -0.02];
  for (const d of sides) {
    // Long hind feet point forward; small forepaws rest on the chest.
    const leg = group(body, d * 0.19 * k, 0.1, 0.1, true);
    o.legs.push({ leg, d });
    sculpt(leg, [[0, -0.03, 0.0, 0.082, 0.02 * d, -0.045, 0.26 * k, 0.07, c], [0.02 * d, -0.035, 0.27 * k, 0.082, 0.06, 0.075, c]], { cell: 0.045, soft: 0.05, paint: (p, n, q) => blend(coat(tones)(p, n, q), '#ffffff', clamp((p[2] - 0.14) * 5, 0, 0.8)) });
    for (const [x, y, r] of [[0, 0.0, 0.026], [-0.036, 0.024, 0.014], [0, 0.036, 0.014], [0.036, 0.024, 0.014]]) oval(leg, { c: ['#e9a2d0', '#ffd0ea'], glow: 0.2 }, 0.02 * d + x, -0.05 + y, 0.268 * k + 0.07, r, r * 0.9, 0.012, 8);
    const arm = group(body, d * 0.16 * k, 0.6 * k, 0.12, true);
    o.arms.push({ arm, d });
    sculpt(arm, [[0, 0, 0, 0.07, -0.02 * d, -0.15, 0.1, 0.05, c], [-0.03 * d, -0.17, 0.12, 0.056, 0.05, 0.056, '#ffffff']], { cell: 0.042, soft: 0.05, paint: coat(tones) });
  }
  if (wear.down)
    for (let row = 1; row >= 0; row--)
      for (let i = 0; i < 5 - row; i++) {
        // A puff of chest fur.
        const f = (i / (4 - row)) * 2 - 1,
          x = Math.sin(f * 0.95),
          z = Math.cos(f * 0.95);
        leaf(body, { c: ['#f1f6ff', '#ffffff'], glow: 0.28 }, [x * 0.15 * k, (0.66 - row * 0.08) * k, 0.05 + z * 0.15 * k], [x * 0.2 * k, (0.47 - row * 0.09 + 0.05 * f * f) * k, 0.1 + z * 0.2 * k], 0.065, { steps: 5, shape: 0.8, face: [x, 0.1, z], cup: 0.3 });
      }
  if (wear.stars) constellation(body, skin(torso), [[-0.12, 0.42], [0.0, 0.5], [0.08, 0.36], [0.02, 0.22], [-0.16, 0.26]].map(([z, y]) => [z * k, y * k]), [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]], wear.glow);
  o.tail.position.set(0.3 * k, 0.24 * k, -0.2 * k);
  starTail(o.tail, wear, stage);
  o.trail.position.copy(o.tail.position);
  comet(o.trail, wear, stage);
  if (stage === 12) shell(o.still);
  o.height = 0.95 * k + 0.45;
}
function hare(o) {
  const { body, head, wear, stage, tones, blink } = o,
    { tall: q, slim: w, head: h, ruff = 0, collar, crown } = wear,
    c = tones.body;
  // An alert hare: deep haunches, a slim lifted chest and a long throat.
  const torso = sculpt(
    body,
    [
      [0, 0.62 * q, 0.1, 0.19 * w, 0.25 * q, 0.185, c],
      [0, 0.42 * q, -0.12, 0.22 * w, 0.28 * q, 0.28, c],
      [-0.16 * w, 0.28 * q, -0.17, 0.145 * w, 0.235 * q, 0.255, c],
      [0.16 * w, 0.28 * q, -0.17, 0.145 * w, 0.235 * q, 0.255, c],
      [0, 0.72 * q, 0.11, 0.16 * w, 0, 1.0 * q, 0.15, 0.115, c],
    ],
    { cell: 0.06, soft: 0.1, paint: coat(tones, (p, n) => n.z * 1.6 - 0.55 - Math.abs(p[0]) * 3.2 + (p[1] - 0.5 * q) * 0.3) },
  );
  const neck = group(body, 0, 0.94 * q, 0.12, true);
  o.neck = neck;
  neck.add(head);
  head.position.set(0, 0.17 + 0.06 * q, 0.06);
  head.scale.setScalar(h);
  o.face = face(head, { tones, kit: false, stage, blink, wear });
  o.earAt = [0.108, 0.27, -0.03];
  for (const d of sides) {
    const leg = group(body, d * 0.185 * w, 0.17 * q, -0.2, true);
    o.legs.push({ leg, d });
    sculpt(leg, [[0, 0, 0.0, 0.1, 0.0, -0.17 * q + 0.055, -0.04, 0.06, c], [0, -0.17 * q + 0.055, -0.06, 0.058, 0.015 * d, -0.17 * q + 0.055, 0.32, 0.055, c]], { cell: 0.046, soft: 0.06, paint: (p, n, z) => blend(coat(tones)(p, n, z), '#ffffff', clamp((p[2] - 0.12) * 4, 0, 0.75)) });
    const arm = group(body, d * 0.095 * w, 0.52 * q, 0.2, true);
    o.arms.push({ arm, d });
    sculpt(arm, [[0, 0, 0, 0.074, 0.0, -0.24 * q, 0.035, 0.05, c], [0, -0.24 * q, 0.035, 0.05, 0.0, -0.46 * q, 0.05, 0.044, c], [0, -0.48 * q, 0.085, 0.058, 0.043, 0.078, '#ffffff']], { cell: 0.042, soft: 0.045, paint: (p, n, z) => blend(coat(tones)(p, n, z), '#ffffff', clamp((-p[1] - 0.3 * q) * 5, 0, 0.8)) });
  }
  // Silk on the breast: longer and in more layers as she matures.
  for (let row = ruff + 1; row >= 0; row--) {
    const count = 6 - (row % 2);
    for (let i = 0; i < count; i++) {
      const f = (i / (count - 1)) * 2 - 1,
        a = f * (1.35 - row * 0.12),
        x = Math.sin(a),
        z = Math.cos(a),
        rr = 0.15 * w + row * 0.012,
        y = (0.93 - row * 0.072) * q,
        l = (0.15 + ruff * 0.04) * (1.15 - 0.4 * f * f);
      leaf(body, { c: [row > ruff ? '#cfdcff' : '#eaf1ff', '#ffffff'], glow: 0.26 }, [x * rr, y, 0.12 + z * rr], [x * (rr + 0.045), y - l, 0.13 + z * (rr + 0.06)], 0.058, { steps: 5, shape: 0.76, face: [x, 0.1, z], bow: [x * 0.03, 0, z * 0.03], cup: 0.28 });
    }
  }
  // Tufts at the haunch and the elbow keep the outline soft.
  for (const d of sides) for (const [y, z, l] of [[0.16, -0.4, 0.12], [0.26, -0.42, 0.1]]) leaf(body, { c: [c, '#ffffff'], glow: 0.15 }, [d * 0.13 * w, y * q, z + 0.05], [d * (0.15 * w + 0.05), y * q - 0.05, z - l], 0.05, { steps: 4, shape: 0.8, face: [d, 0.3, 0], cup: 0.3 });
  const sky = [[-0.34, 0.3], [-0.24, 0.46], [-0.08, 0.5], [0.02, 0.38], [-0.3, 0.6], [-0.12, 0.68], [0.06, 0.72], [-0.02, 0.24], [-0.16, 0.2], [0.14, 0.56], [0.16, 0.84]].slice(0, wear.stars);
  constellation(body, skin(torso), sky.map(([z, y]) => [z, y * q]), links.filter(([i, j]) => i < wear.stars && j < wear.stars), wear.glow);
  if (collar) {
    // A thread of moon beads with a crescent, from nineteen on.
    const y = 0.93 * q,
      loop = Array.from({ length: 11 }, (_, i) => { const a = -2.4 + (i / 10) * 4.8; return [Math.sin(a) * 0.142, y - 0.028 * Math.cos(a), 0.142 + Math.cos(a) * 0.142]; });
    sweep(body, { c: ['#b9c6f6', '#ffffff'], shine: 1, glow: 0.25 }, loop, loop.map((_, i) => (i % 10 ? 0.0105 : 0.004)), 6, 2);
    loop.slice(1, -1).forEach(([x, yy, z], i) => i !== 4 && oval(body, { c: ['#c9b8f7', '#ffffff'], shine: 1, glow: 0.4 }, x * 1.05, yy, 0.142 + (z - 0.142) * 1.05, 0.021, 0.021, 0.021, 8));
    const gem = group(body, 0, y - 0.1, 0.32);
    gem.rotation.set(-0.2, 0, -0.4);
    const m = 0.062;
    relief(gem, { c: gold, glow: 0.4, shine: 1 }, 0, 0, 0, [[m * 0.55, m * 0.95], [-m * 1.5, m * 0.75, -m * 0.75, -m * 0.5], [-m * 0.3, -m * 1.35, m * 0.8, -m * 0.75], [-m * 0.75, -m * 0.45, -m * 0.1, m * 0.35], [m * 0.1, m * 0.75, m * 0.55, m * 0.95]], 0.014, 0.006, 6);
    diamond(gem, lit('#bff4ff', 0.9), m * 0.35, m * 0.05, 0.014, 0.018, 0.028, 0.014);
  }
  if (crown) {
    // A tiara of moonlight: a silver arc, a crescent and four stars.
    const arc = Array.from({ length: 9 }, (_, i) => { const a = -1.15 + (i / 8) * 2.3; return [Math.sin(a) * 0.262, 0.215 + 0.075 * Math.cos(a), 0.0 + Math.cos(a) * 0.225]; });
    sweep(head, { c: ['#b5c4f7', '#ffffff'], glow: 0.35, shine: 1 }, arc, arc.map((_, i) => 0.005 + 0.0075 * Math.sin((i / 8) * pi)), 6, 2);
    for (const [i, s] of [[1, 0.036], [2, 0.05], [3, 0.062], [5, 0.062], [6, 0.05], [7, 0.036]]) spark(head, arc[i][0] * 1.02, arc[i][1] + s * 0.75, arc[i][2] * 1.03, s * 1.15, i % 2 ? '#fff3b8' : '#c9f3ff');
    const top = group(head, 0, arc[4][1] + 0.075, arc[4][2] + 0.01),
      m = 0.075;
    top.rotation.set(-0.35, 0, -0.85);
    relief(top, { c: ['#ffe39a', '#ffffff'], glow: 0.55, shine: 1 }, 0, 0, 0, [[m * 0.55, m * 0.95], [-m * 1.5, m * 0.75, -m * 0.75, -m * 0.5], [-m * 0.3, -m * 1.35, m * 0.8, -m * 0.75], [-m * 0.75, -m * 0.45, -m * 0.1, m * 0.35], [m * 0.1, m * 0.75, m * 0.55, m * 0.95]], 0.014, 0.006, 6);
    halo(top, '#fff0b8', 0, 0, 0.06, 0.42, 0.26);
  }
  o.tail.position.set(0.1, 0.27 * q, -0.45);
  starTail(o.tail, wear, stage);
  o.trail.position.set(0.1, 0.27 * q, -0.5);
  comet(o.trail, wear, stage);
  if (stage >= 18) {
    halo(body, '#a9b8ff', 0, 1.25 * q, -0.55, stage === 20 ? 3.1 : 2.6, stage === 20 ? 0.26 : 0.15);
    for (let i = 0; i < (stage === 20 ? 9 : 5); i++) halo(body, i % 2 ? '#fff4c6' : '#a9e6ff', Math.cos(i * 1.7) * (0.75 + (i % 3) * 0.3), 0.25 + ((i * 0.37) % 1) * 1.35, Math.sin(i * 1.7) * 0.6, 0.13, 0.8, 0.2);
  }
  o.height = 1.65 * q;
}

export function createRabbit(parent, stage) {
  const root = group(parent, 0, 0, 0, true),
    body = group(root, 0, 0, 0, true),
    shade = group(root, 0, 0, 0, true),
    isEgg = stage < 12,
    isKit = stage < 15,
    wear = forms[stage] ?? { size: 1.5 },
    shadowMesh = shadow(shade, 0, 0, isEgg ? 1.15 : isKit ? 0.92 : 0.98, isEgg ? 0.85 : 0.8),
    light = group(body, 0, 0, 0, true);
  body.rotation.order = 'YXZ';
  const o = { body, wear, stage, blink: [], legs: [], arms: [], tones: silver[isKit ? 'kit' : stage < 17 ? 'young' : 'grown'], still: group(root, 0, 0, 0, true), height: 1.5 };
  if (isEgg) egg(body, light);
  else {
    o.head = group(body, 0, 0, 0, true);
    o.tail = group(body, 0, 0, 0, true);
    o.trail = group(body, 0, 0, 0, true);
    o.trail.rotation.order = 'YXZ';
    if (isKit) kit(o);
    else hare(o);
    if (stage >= 16) for (const [x, y, z, s] of [[-0.62, 0.62, 0.1, 0.12], [0.6, 0.3, 0.2, 0.1]]) spark(o.head, x, y, z, s, '#fff4c0');
  }
  // The ribbons of the comet are light, so they get a clear paint of their own.
  const mist = o.trail && batch(o.trail, 'actor', { own: true });
  if (mist) {
    thin(mist, 0.72);
    mist.depthWrite = false;
  }
  o.trail?.removeFromParent();
  batch(root, 'actor');
  rig(root, [root], 4);
  if (o.trail) body.add(o.trail);
  const { head, neck, tail, trail, legs, arms, blink } = o,
    happy = o.face?.happy,
    size = wear.size,
    lean = shade.quaternion.clone(),
    upright = vec(0, 1, 0),
    across = vec(0, 0, 1),
    ears = isEgg
      ? []
      : sides.map((d) => {
          const joint = group(head, d * o.earAt[0], o.earAt[1], o.earAt[2], true);
          joint.rotation.order = 'YXZ';
          return { joint, d, pose: ear(joint, d, { long: wear.ear, wide: wear.wide, glow: wear.glow, crown: wear.crown, tones: o.tones }) };
        });
  const now = { open: 0, droop: wear.droop ?? 0, yaw: isKit ? -0.14 : -0.56, air: 0, lag: 0, side: 0, across: 0, free: 0 },
    aside = [tail, trail].map((g) => [g, g?.position.x]);
  let last = -1;
  function update(t, { walk = 0, fly = false, rest = '', altitude = 0, inside = false, hop = 0, air = 0, weight = 1, swim = 0, sip = 0, slope = 0, near = 0, touch = 0, shrink = 0, act = calm, free = false } = {}) {
    const dt = clamp(t - last, 0, 0.1),
      ease = (from, to, speed) => (dt ? from + (to - from) * (1 - Math.exp(-dt * speed)) : to);
    last = t;
    const breath = Math.sin(t * 2.3),
      sleep = rest === 'sleep' ? weight : 0,
      sit = Math.max(rest === 'sit' ? weight : sleep, swim * 0.8),
      scale = size * (inside ? 0.536 : 1) * (1 - 0.12 * sleep) * (1 - 0.6 * swim) * (1 - shrink);
    if (isEgg) {
      const rock = 0.02 * breath + near * 0.08 * Math.sin(t * 3.6) + touch * 0.2 * Math.sin(t * 10);
      body.rotation.set(0, 0.12 * near * Math.sin(t * 1.5) + act.turn, rock);
      body.position.y = altitude + hop + 0.02 + touch * 0.16 * Math.abs(Math.sin(t * 5));
      body.scale.set(scale * (1 + 0.01 * breath), scale * (1 - 0.01 * breath), scale);
      light.scale.setScalar(1 + 0.05 * breath + 0.18 * near + 0.4 * touch);
    } else {
      // One bound: push off, float, and land softly on the forepaws.
      const phase = t * (isKit ? 8.4 : 6.4),
        up = Math.max(0, Math.sin(phase)) ** 0.85 * walk,
        push = Math.cos(phase) * walk,
        lift = Math.max(air, 0),
        crouch = 0.14 * sit + (isKit ? 0.02 : 0.17) * sleep;
      now.open = ease(now.open, clamp(Math.max(fly ? 1 : 0, act.spread * (stage >= 15 ? 1 : 0.45)) * (1 - sleep), 0, 1), fly ? 4 : 6);
      // In a show she is `free` to look anywhere: her light follows straight
      // behind her, and nothing turns her towards the viewer.
      now.free = ease(now.free, Number(free), 7);
      const loose = 1 - now.free;
      now.yaw = ease(now.yaw, (isKit ? -0.14 * (1 - walk) : fly ? -0.3 : -0.56 * (1 - walk) * (1 - sit * 0.3)) * balance(root, now, ease) * loose, 6);
      now.air = ease(now.air, fly ? 1 : 0, 4);
      now.lag = ease(now.lag, 0.4 * push + 0.55 * lift + sleep * 0.6, 10);
      now.droop = ease(now.droop, (wear.droop ?? 0) * (1 - 0.7 * Math.max(act.joy, lift)) + sleep * (isKit ? 0.5 : 0.16) + swim * 0.2, 5);
      const squash = act.squash + up * -0.06 + Math.max(0, -Math.sin(phase)) * walk * 0.07 - 0.08 * lift,
        beat = Math.sin(t * 3.7);
      body.scale.set(scale * (1 + squash * 0.5), scale * (1 - squash + breath * 0.009), scale * (1 + squash * 0.5));
      body.position.y = altitude + hop + scale * (act.lift - crouch) + 0.02 + up * (isKit ? 0.34 : 0.42) - 0.16 * beat * now.air;
      body.rotation.set(-0.2 * push + 0.42 * now.air + act.lean + 0.12 * lift + 0.08 * sleep, now.yaw + act.turn, act.roll + swim * 0.05 * breath + 0.03 * now.air * Math.sin(t * 1.3));
      if (neck) neck.rotation.set(0.02 * breath + 0.12 * push - 0.24 * now.air + sleep * 0.85 + act.nod * 0.45 + sip * 0.3, act.look * 0.35, sleep * 0.2);
      const facing = isKit ? 0.12 : -(now.yaw * 0.7);
      head.rotation.set((isKit ? -0.2 : -0.16) + 0.035 * Math.sin(t * 1.4) + sleep * 0.3 + act.nod * (neck ? 0.7 : 1) + sip * 0.3 - (neck ? 0.14 * now.air : 0), facing * (1 - sleep) + 0.1 * Math.sin(t * 0.57) * (1 - walk) + act.look * 0.65, 0.05 * Math.sin(t * 0.83) + act.tilt + sleep * 0.12);
      // The star wags; its light streams away from the way she moves.
      for (const [g, x] of aside) g.position.x = x * (1 - 2 * now.across);
      const way = root.rotation.y * root.scale.x + now.yaw,
        behind = (back) => 1.5 + (trailing(back, way, now.across) - 1.5) * loose;
      tail.rotation.set(0, behind((isKit ? 0.3 : 0.75) - now.yaw * 0.2), 0.1 * Math.sin(t * 2.1) + act.wag * 0.5 * Math.sin(t * 9));
      // While she rocks from bound to bound, the light behind her stays level.
      trail.rotation.set(0.67 * now.across * loose, behind(isKit ? 0.4 : 0.62 - now.yaw * 0.3 + 0.35 * now.air), wear.trail * (0.024 + 0.024 * walk) * (1 - now.air) + 0.05 * Math.sin(t * 1.4) - 0.28 * now.air + 0.13 * push);
      trail.scale.setScalar((inside ? 0.7 : 1) * (1 + 0.25 * now.air + 0.12 * walk + 0.2 * act.shine) * (1 - 0.35 * sleep));
      for (const { leg, d } of legs) leg.rotation.x = (isKit ? 0.5 : 0.75) * Math.max(0, push) + 0.95 * now.air + 0.55 * lift + d * 0.05 * now.air * beat;
      for (const { arm, d } of arms) {
        const wave = Math.max(act.both, d === act.hand ? act.raise : 0);
        arm.rotation.set((isKit ? -0.15 : -0.5) * Math.max(0, push) + 0.4 * Math.min(0, push) * (isKit ? -1 : 1) - (isKit ? 0.5 : 1.05) * now.air - wave * (isKit ? 1.9 : 2.3) - (isKit ? 0 : 0.35 * (sit - sleep) + 1.28 * sleep), 0, d * wave * (0.35 + 0.12 * Math.sin(t * 9)));
      }
      for (const { joint, d, pose } of ears) {
        const q = now.open,
          flick = Math.max(0, Math.sin(t * 0.9 + d * 1.3) - 0.93) * 3.2 * (1 - q) * (1 - sleep),
          wiggle = act.flutter * 0.32 * Math.sin(t * 13 + d * 0.7);
        const flop = (wear.flop ?? 0) * (stage === 13 && d === -1 ? 0.12 : 1);
        pose(q, clamp(now.droop - (q ? 0.3 * q : 0), 0, 1), clamp(flop + 0.35 * walk * up - 0.6 * lift, 0, 1), 0.34 * beat * now.air + 0.18 * act.flutter * Math.sin(t * 8), 0.12 + 0.3 * clamp(now.lag, -0.4, 1));
        joint.rotation.set(-0.42 * now.lag * (1 - q) - 0.16 * (1 - q) + 0.1 * q - sleep * (isKit ? 0.3 : 1.25), 0.2 * d * (1 - q) - (facing * 0.35 + now.yaw * 0.3) * q, -d * (0.02 * breath + wiggle + flick * 0.12) * (1 - 0.6 * q));
      }
      lids(blink, happy, t, sleep, act.joy, 0.6);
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
  const mouth = (out) => (isEgg ? body.localToWorld(out.set(0, 0.8, 0.5)) : head.localToWorld(out.set(0, isKit ? -0.13 : -0.12, isKit ? 0.42 : 0.38)));
  return {
    root,
    update,
    mouth,
    head: head ?? body,
    train: trail,
    // What a show of Chapter Three may move by itself (spells.js).
    parts: { body, neck, tail, trail, legs, arms, ears, lips: o.face?.lips, size },
    kind: 'rabbit',
    stage,
    egg: isEgg,
    canFly: stage >= 17,
    height: o.height * size,
    long: 0,
    reach: isEgg ? 0.7 : clamp((o.height * size) / 4.4, 0.6, 1),
    crown: isEgg ? [0, 1.02, 0, 0.42] : isKit ? [0, 0.07, -0.02, 0.37] : [0, 0.075, -0.03, 0.285],
    // The moon hardly holds her: a long rise and a slow, floating landing.
    leap: isEgg ? { seconds: 0.731, height: 0.5 } : { seconds: stage > 12 ? 1.5 : 1.1, height: stage < 13 ? 1.0 : isKit ? 1.7 : 2.3, float: true },
  };
}
