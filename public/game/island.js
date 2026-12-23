import * as T from './three.js';
import { buildBlower } from './blower.js';
import { inventory } from './catalog.js';
import { buildHome } from './home.js';
import { buildGarden } from './garden.js';
import { backdrop, clouds, haze, puff, skyTexture } from './scenery.js';
import { batch, blend, clamp, dice, group, halo, leaf, oval, pi, picture, prism, rock, share, sheet, solid, tau, tube, turf } from './shape.js';
import { buildGrove } from './grove.js';
import { clearGround, groveSites, landShape } from './places.js';
import { rig, stretch } from './rig.js';
import { rx, rz, origin, wideZ, walkZ } from './route.js';

// The turf reaches a little past the walkable ellipse with an uneven lip. It
// is narrow at both ends, where the bridge lands.
const wobble = (a) =>
  0.016 * Math.sin(3 * a + 1) + 0.013 * Math.sin(7 * a + 2.2) + 0.009 * Math.sin(13 * a) + 0.005 * Math.sin(29 * a);
// Math 12 deepens the same outline; both docks keep their width and place.
const deeper = wideZ / walkZ;
function rimOf(wide) {
  const deep = wide ? deeper : 1;
  return (a) => {
    const dock = Math.abs(Math.sin(a)) < 0.2 ? 1 - Math.abs(Math.sin(a)) / 0.2 : 0;
    const k = 1 + (1 - dock) * (0.018 + wobble(a));
    return [Math.cos(a) * (rx + 0.32 * (1 - dock)) * k, Math.sin(a) * (rz * deep + 0.4) * k];
  };
}

// Paint light, mown bands and speckling into the ground itself. The zero level
// remains an empty platform with no paths, plants or other rewards.
// The painted ground is deterministic per island style. Draw it once per page
// and share it, so rebuilding an island after an unlock repaints nothing.
const meadows = new Map();
const extent = [rx * 1.07, rz * 1.1];
const ground = {
  advanced: { light: '#d6efac', mid: '#9ad79c', edge: '#62b892', deep: '#3f9184', blades: ['#f1f7b4', '#c5eba2', '#5fb584', '#4aa283'] },
  beginner: { light: '#d3bcf6', mid: '#a98ae2', edge: '#7d62c6', deep: '#54409f', blades: ['#f0d2ff', '#c9a9f7', '#8266cf', '#77d4ea'] },
};
function meadowTexture(space, wide) {
  // The deeper ground is painted on a taller sheet at the same scale, so every
  // crater stays under the same spot.
  const deep = wide ? deeper : 1,
    tall = 720 * deep;
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 576 * deep;
  const ctx = c.getContext('2d'),
    tones = ground[space ? 'beginner' : 'advanced'],
    random = dice(77);
  const X = (x) => (x / extent[0] / 2 + 0.5) * 1280,
    Z = (z) => (z / (extent[1] * deep) / 2 + 0.5) * tall;
  haze(ctx, (ctx) => {
    ctx.scale(0.8, 0.8);
    ctx.fillStyle = tones.mid;
    ctx.fillRect(0, 0, 1280, tall);
    // Sunlight falls across the middle, cool shade gathers at the edge.
    const g = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 1);
    g.addColorStop(0, tones.light);
    g.addColorStop(0.42, tones.mid);
    g.addColorStop(0.8, tones.edge);
    g.addColorStop(1, tones.deep);
    ctx.save();
    ctx.translate(600, 330 * deep);
    ctx.scale(680, 400 * deep);
    ctx.fillStyle = g;
    ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
    ctx.restore();
    for (let i = 0; i < 64 * deep; i++) {
      const x = random() * 1280,
        y = random() * tall;
      puff(ctx, x, y, 40 + random() * 100, i % 3 ? tones.light : tones.edge, 0.24, 0.42, random() * 0.6 - 0.3);
    }
  });
  // Everything below is laid out on a 1280 x 720 sheet (1080 when wide).
  ctx.scale(0.8, 0.8);
  if (space) {
    // Shallow craters with a lit lower lip, and patches of star dust.
    for (const [x, z, r] of [[-3, -8.2, 1.5], [6.4, -4.3, 0.9], [-17, 3.1, 1.1], [1.9, 5, 0.75], [-9.6, 8.6, 1.2], [18.4, -0.9, 0.85], [-5.6, 4.6, 0.6], [9.3, 9.6, 1], [-1.5, -3.4, 0.55], [-17.6, -4.2, 0.8], ...(wide ? [[-13.6, -12.6, 1.3], [8.4, -15.8, 0.9], [-5.4, 15.4, 1.1], [6.2, 14.9, 1.3]] : [])]) {
      const w = (r / extent[0]) * 640,
        px = X(x),
        py = Z(z);
      puff(ctx, px, py, w * 1.5, '#6a4fc0', 0.5, 0.6);
      for (const [dy, tone, a] of [[-0.05, '#6a4fc0', 0.75], [0.07, '#fbe6ff', 0.95]]) {
        ctx.strokeStyle = tone;
        ctx.globalAlpha = a;
        ctx.lineWidth = w * 0.13;
        ctx.beginPath();
        ctx.ellipse(px, py + dy * w, w, w * 0.6, 0, dy < 0 ? pi : 0.12, dy < 0 ? tau : pi - 0.12);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    for (let i = 0; i < 12; i++) puff(ctx, random() * 1280, random() * tall, 60 + random() * 60, i % 2 ? '#8fe3f4' : '#ff9fd8', 0.2, 0.5);
  }
  // Short brushed blades in loose clumps, one stroke per colour.
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 2.4;
  const strokes = tones.blades.map(() => new Path2D());
  for (let i = 0; i < 480 * deep; i++) {
    const x = random() * 1280,
      y = random() * tall,
      path = strokes[i % 4];
    for (let k = 0; k < 6; k++) {
      const dx = (random() - 0.5) * 40,
        dy = (random() - 0.5) * 15,
        lean = (random() - 0.5) * 7;
      path.moveTo(x + dx, y + dy);
      path.quadraticCurveTo(x + dx, y + dy - 5, x + dx + lean, y + dy - 8 - random() * 6);
    }
  }
  strokes.forEach((path, i) => {
    ctx.strokeStyle = tones.blades[i];
    ctx.stroke(path);
  });
  ctx.globalAlpha = 1;
  const map = share(new T.CanvasTexture(c));
  map.anisotropy = 4;
  return map;
}
function meadow(world, space, wide, rim) {
  const key = space + '/' + wide,
    map = meadows.get(key) ?? meadowTexture(space, wide),
    depth = extent[1] * (wide ? deeper : 1);
  meadows.set(key, map);
  const n = 128,
    pos = [0, 0.004, 0],
    uv = [0.5, 0.5],
    index = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = rim((i / n) * tau);
    pos.push(x, 0.004, z);
    uv.push(x / extent[0] / 2 + 0.5, 0.5 - z / depth / 2);
    index.push(0, ((i + 1) % n) + 1, i + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  solid(world, geo, picture(map, { opaque: true }));
  return map;
}
// The cliff: faceted columns that step inwards on ledges and end in a point.
function cliff(world, n, seed, bands, rim) {
  const levels = [[-0.05, 0.975], [-0.9, 0.97], [-1.05, 1], [-2.5, 0.965], [-2.7, 0.9], [-4.4, 0.8], [-4.7, 0.73], [-6.6, 0.55], [-7.1, 0.47], [-10, 0.22], [-13.8, 0.012]];
  const random = dice(seed),
    columns = Array.from({ length: n }, (_, i) => ({
      a: ((i + (random() - 0.5) * 0.6) / n) * tau,
      out: (random() - 0.5) * 0.05,
      drop: 0.82 + random() * 0.36,
      tone: (random() - 0.5) * 0.1,
    }));
  const at = (i, k) => {
    const { a, out, drop } = columns[i % n],
      [y, f] = levels[k],
      [x, z] = rim(a);
    const big = 0.07 * Math.sin(a * 5 + seed) + 0.05 * Math.sin(a * 9 + seed * 2);
    const r = Math.min(k < 5 ? 0.985 : 1, f + (k > 1 ? out + big * Math.min(1, k / 5) : 0) * f);
    const settle = k === 10 ? 0 : k > 8 ? 0.75 : 1;
    return [x * r, k < 2 ? y : y * (1 + (drop - 1 + (k > 4 ? big * 1.4 : 0)) * settle), z * r];
  };
  const pos = [],
    tones = [];
  for (let k = 0; k < levels.length - 1; k++)
    for (let i = 0; i < n; i++) {
      const a = at(i, k),
        b = at(i + 1, k),
        c = at(i, k + 1),
        d = at(i + 1, k + 1);
      for (const t of (i + k) % 2 ? [[a, d, c], [a, b, d]] : [[a, b, c], [b, d, c]]) {
        pos.push(...t.flat());
        const y = (t[0][1] + t[1][1] + t[2][1]) / 3,
          f = clamp(-y / 9, 0, 1) * (bands.length - 1),
          j = Math.min(bands.length - 2, Math.floor(f));
        // Ledges catch the light, the faces between keep their own tone.
        const ledge = k > 0 && k % 2 ? 0.06 : 0;
        const tone = blend(bands[j], bands[j + 1], f - j).map((q) => q + columns[i].tone * 0.8 + ledge);
        tones.push(...tone, ...tone, ...tone);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  geo.userData.tones = tones;
  return solid(world, geo, { c: '#ffffff', plain: true });
}
// A small round terrace beside the old rim, with its own turf and roots. Its
// top lies a touch below the meadow, which covers the seam.
function terrace(world, x, z, r, order, tones, bands) {
  const n = 26,
    pos = [],
    skin = [],
    index = [];
  const levels = [[0.62, 0, 0], [0.93, 0, 0.35], [1.03, -0.03, 0.8], [1.045, -0.16, 1], [1.02, -0.5, 1.2], [0.9, -0.56, 2], [0.8, -1.2, 2.6], [0.52, -2.05, 3.6], [0.2, -3.05, 4.4], [0.02, -3.7, 5]];
  const top = -0.012 - order * 0.006;
  const tone = (f) => (f <= 0.35 ? blend(tones.mid, tones.light, 0.25 - f * 0.5) : f <= 1.2 ? blend(tones.edge, tones.deep, (f - 0.35) / 0.85) : blend(bands[Math.min(4, Math.floor(f) - 1)], bands[Math.min(5, Math.floor(f))], f % 1));
  pos.push(x, top, z);
  skin.push(...blend(tones.mid, tones.light, 0.45));
  levels.forEach(([f, y, shade], k) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * tau,
        w = 1 + 0.035 * Math.sin(a * 3 + x) + 0.02 * Math.sin(a * 7 + z) + (k > 4 ? 0.06 * Math.sin(a * 5 + k + x) : 0);
      const hang = k === 4 ? 0.16 * Math.sin(i * 1.9) : 0;
      pos.push(x + Math.cos(a) * r * f * w, top + y * (k > 4 ? 0.7 + r * 0.16 : 1) + hang, z + Math.sin(a) * r * f * w);
      skin.push(...tone(shade).map((c) => c + (k > 4 ? 0.035 * Math.sin(i * 2.7 + k) : 0)));
      const j = (i + 1) % n;
      if (!k) index.push(0, 1 + j, 1 + i);
      else {
        const u = 1 + (k - 1) * n,
          v = 1 + k * n;
        index.push(u + i, u + j, v + j, u + i, v + j, v + i);
      }
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  geo.userData.tones = skin;
  solid(world, geo, { c: '#ffffff', plain: true });
}
// The new ground has its own quiet landmarks near the rim, away from every
// garden site. They are scenery of the land itself, like its stones.
const outcrops = [[-15.4, -11.2, 1.15], [-10.2, -14.6, 0.8], [-6.6, 16.1, 0.7], [-16.2, 10.6, 1], [9.3, -15.9, 0.7], [5.4, 16.4, 0.95], [8.8, 13.9, 0.55], [-13.2, -13, 0.6]];
function landmarks(world, space, tones, bands) {
  for (const [i, [x, z, s]] of outcrops.entries()) {
    rock(world, [bands[3], bands[0]], x, s * 0.42, z, s * 1.05, s * 0.86, s * 0.8, i + 3);
    rock(world, [bands[2], bands[0]], x + s * 0.95, s * 0.2, z + s * 0.25, s * 0.6, s * 0.46, s * 0.5, i + 9);
    if (space)
      for (const [dx, h, r] of [[-0.55, 1.5, 0.2], [-0.95, 0.9, 0.15], [0.25, 1.15, 0.16]])
        prism(world, { c: [blend(i % 2 ? '#ff9ede' : '#6fe3f7', '#5b3fae', 0.45), blend(i % 2 ? '#ff9ede' : '#6fe3f7', '#ffffff', 0.45)], glow: 0.5, shine: 0.4 }, [x + dx * s, 0, z + 0.35 * s], [x + dx * s * 1.5, h * s, z + 0.4 * s], r * s, 5);
    else {
      oval(world, [tones.deep, tones.mid], x - s * 0.1, s * 1.05, z, s * 0.78, s * 0.3, s * 0.6, 12);
      for (const [dx, dz, r] of [[-1.05, 0.3, 0.5], [-0.7, 0.62, 0.38], [0.5, 0.75, 0.34]]) oval(world, { c: [tones.deep, tones.light], sway: 0.02 }, x + dx * s, r * s * 0.62, z + dz * s, r * s, r * s * 0.86, r * s * 0.8, 10);
    }
  }
}
function platform(world, space, shape, rim) {
  const random = dice(space ? 31 : 17),
    tones = ground[space ? 'beginner' : 'advanced'];
  const map = meadow(world, space, shape.wide, rim);
  // Turf rolls over the edge in scallops.
  const n = 168,
    pos = [],
    normal = [],
    index = [],
    skin = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * tau,
      [x, z] = rim(a);
    const hang = 0.36 + 0.24 * Math.abs(Math.sin(i * 0.75)) + 0.17 * Math.sin(i * 0.31);
    const nx = Math.cos(a) * 0.5,
      nz = Math.sin(a);
    for (const [out, y, ny, c] of [
      [1, 0.004, 1, blend(tones.edge, tones.deep, 0.45)],
      [1.011, -0.1, 0.45, tones.edge],
      [1.006, -hang * 0.62, 0, blend(tones.edge, tones.deep, 0.7)],
      [0.992, -hang, -0.4, tones.deep],
    ]) {
      pos.push(x * out, y, z * out);
      normal.push(nx, ny, nz);
      skin.push(...blend(c, c, 0));
    }
    if (i < n)
      for (let k = 0; k < 3; k++) {
        const b = i * 4 + k;
        index.push(b, b + 4, b + 1, b + 4, b + 5, b + 1);
      }
  }
  const lip = new T.BufferGeometry();
  lip.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  lip.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  lip.setIndex(index);
  lip.userData.tones = skin;
  solid(world, lip, { c: '#ffffff', plain: true });

  const bands = space
    ? ['#d3b5f5', '#b592e8', '#9270d2', '#7253b8', '#573d9d', '#43327f']
    : ['#ecd3c2', '#cdb5c6', '#aaa0cc', '#8a8ac0', '#6d78b0', '#58659f'];
  cliff(world, 72, space ? 5 : 3, bands, rim);
  shape.shelves.forEach(([x, z, r], i) => terrace(world, x, z, r + 0.32, i, tones, bands));
  if (shape.wide) landmarks(world, space, tones, bands);
  const joined = (x, z) => shape.shelves.some(([u, v, r]) => Math.hypot(x - u, z - v) < r + 0.5);
  // Stones along the lip, outside the walkable ellipse and off the landings.
  for (let i = 0; i < 46; i++) {
    const a = random() * tau;
    if (Math.abs(Math.sin(a)) < 0.27 || (a > 0.72 && a < 1.12)) continue;
    const [x, z] = rim(a),
      s = 0.16 + random() ** 2 * 0.42;
    if (joined(x, z)) continue;
    rock(world, space ? ['#8f79d2', '#e0cdfa'] : ['#8f8fb8', '#ece1dc'], x * 0.993, s * 0.18 - 0.05, z * 0.993, s * 1.25, s * 0.8, s, i);
  }
  // Loose blocks break from the cliff and float beside it.
  for (const [a, f, y, s] of [[2.25, 1.06, -2.7, 1.05], [2.55, 1.13, -4.6, 0.62], [0.8, 1.12, -3.9, 0.8], [0.52, 1.13, -1.9, 0.5], [1.45, 0.93, -7.6, 0.75], [3.6, 1.14, -2.2, 0.8], [5.7, 1.12, -2.6, 0.9]]) {
    const [x, z] = rim(a);
    rock(world, [bands[4], bands[1]], x * f, y, z * f, s * 1.1, s * 0.8, s, Math.round(a * 9));
    oval(world, [tones.deep, tones.mid], x * f, y + s * 0.6, z * f, s * 1.22, s * 0.5, s * 1.12, 10);
  }
  if (space) {
    // Clusters of glowing crystal grow from the ledges.
    for (let i = 0; i < 13; i++) {
      const a = 0.3 + (i / 12) * (pi - 0.6) + (random() - 0.5) * 0.12,
        k = random();
      const [x, z] = rim(a),
        r = 0.97 - k * 0.13,
        y = -1.7 - k * 2.3,
        c = ['#6fe3f7', '#ff9ede', '#b9a2ff'][i % 3],
        s = 0.55 + random() * 0.65;
      for (let q = 0; q < 3; q++) {
        const w = a + (q - 1) * 0.5,
          reach = s * (q === 1 ? 1.5 : 1);
        prism(
          world,
          { c: [blend(c, '#5b3fae', 0.45), blend(c, '#ffffff', 0.45)], glow: 0.62 },
          [x * r + (q - 1) * s * 0.3, y, z * r],
          [x * r + Math.cos(w) * reach + (q - 1) * s * 0.3, y + reach * 0.62, z * r + Math.sin(a) * reach * 0.8],
          s * (q === 1 ? 0.26 : 0.18),
          5,
        );
      }
      halo(world, c, x * r, y + s * 0.4, z * r + s * 0.6, s * 5, 0.42);
    }
  } else {
    // Ivy trails from the turf in a few loose curtains.
    for (let i = 0; i < 26; i++) {
      const curtain = Math.floor(i / 3.3),
        a = 0.3 + (curtain / 7.6) * (pi - 0.5) + (random() - 0.5) * 0.16,
        [x, z] = rim(a),
        len = 0.9 + random() ** 2 * 3.1,
        swing = (random() - 0.5) * 0.7,
        steps = Math.ceil(len * 3.4);
      const at = (f) => [x * 1.014 + swing * f * f, -0.15 - len * f, z * (1.016 - f * f * 0.03)];
      tube(world, ['#4d9a7c', '#7fcf98'], 0.03, [0, 0.4, 0.75, 1].map(at), 4, 3);
      for (let k = 0; k <= steps; k++) {
        const p = at(k / steps),
          d = k % 2 ? 1 : -1,
          s = 0.19 - 0.06 * (k / steps);
        leaf(
          world,
          { c: k % 3 ? ['#58ad84', '#c2eda4'] : ['#4b9f86', '#98dba0'] },
          p,
          [p[0] + d * s * 1.15, p[1] - s * 0.75, p[2] + 0.1],
          s * 0.6,
          { steps: 2, shape: 0.7, single: true },
        );
      }
    }
  }
  tufts(world, space, random, rim, shape);
  const c = space ? ['#c79fe6', '#8f86e0', '#e6a6d4', '#7f79d0'] : ['#ffffff', '#ffe9e4', '#e3e6ff', '#fff4ea'];
  clouds(
    world,
    [
      [-19, -7.2, -6, 13, 0, 0.8],
      [20, -7.8, -4, 14, 1, 0.8],
      [-12, -14.6, -5, 14, 2, 0.9],
      [9, -16.2, -6, 15, 3, 0.92],
      [-1, -17.6, -6, 17, 0, 0.9],
      [22.5, -6.4, 7, 10, 2, 0.9],
      [-23, -5.6, 5, 9, 3, 0.9],
      [3, -14.6, 9, 20, 1, 0.75],
    ],
    c,
  );
  return map;
}
// Grass as real blades in a breeze. They keep off the reserved paths, plots
// and house, so nothing has to be removed when those unlock.
const lanes = [
  [[-20.6, 0], [-14.3, -0.3], [-10.4, -1.5], [-7.1, 0.5], [-3.4, 2.4], [1.3, 2.9], [5.8, 1.7], [9.8, 1.4], [14.6, 0.1], [20.6, 0]],
  [[-7.1, 0.5], [-5.1, 4.8], [-0.2, 7.1], [6, 7.8], [11.6, 6.8], [14.6, 4.9], [14.6, 0.1], [13, -3.5], [12.7, -5.3], [8.3, -6.1], [3.8, -3.5], [1.3, 2.9]],
];
function offPath(x, z) {
  for (const line of lanes)
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1],
        [bx, bz] = line[i],
        dx = bx - ax,
        dz = bz - az;
      const f = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
      if (Math.hypot(x - ax - dx * f, z - az - dz * f) < 0.95) return false;
    }
  return true;
}
function tufts(world, space, random, rim, { wide }) {
  const pair = space
    ? [['#9a7fe0', '#f0d8ff'], ['#8f7fe0', '#b5f0ff'], ['#a583e2', '#ffc9ec']]
    : [['#69bd8b', '#dcf5a8'], ['#74c68f', '#f6fbbb'], ['#5fb78c', '#b9ea9f']];
  const grow = turf(world, { sway: 0.9, glow: 0.6 });
  let made = 0;
  // The wider ground keeps its walkways and new garden plots free of grass.
  const plots = wide ? Object.values(groveSites) : [];
  const open = (x, z) => !plots.some(([u, v, r]) => Math.hypot(x - u, (z - v) * (r > 2.6 ? 1.5 : 1)) < r + 0.15);
  for (let i = 0; made < (wide ? 450 : 330) && i < (wide ? 2400 : 1500); i++) {
    const a = random() * tau,
      near = i % 4 === 0,
      f = near ? 0.955 + random() * 0.05 : Math.sqrt(random()) * 0.95;
    const [ex, ez] = rim(a),
      x = ex * f,
      z = ez * f;
    if (Math.abs(z) < 2.1 && Math.abs(x) > 19) continue;
    if (!near && (!clearGround(x, z) || !offPath(x, z))) continue;
    if (!open(x, z)) continue;
    made++;
    const n = 3 + Math.floor(random() * 3),
      tall = (near ? 0.42 : 0.3) + random() * 0.24;
    for (let k = 0; k < n; k++) {
      const lean = (k - (n - 1) / 2) * 0.15 + (random() - 0.5) * 0.1,
        bx = x + lean * 0.5,
        h = tall * (1 - Math.abs(k - (n - 1) / 2) * 0.17);
      grow(pair[(made + k) % 3], [bx, 0, z], [bx + lean * 1.5, h, z + 0.05], 0.052);
    }
  }
  grow.done();
  // Pebbles, some with a pale face to the light.
  for (let i = 0; i < (wide ? 56 : 40); i++) {
    const a = random() * tau,
      f = Math.sqrt(random()) * 0.94,
      [ex, ez] = rim(a),
      x = ex * f,
      z = ez * f,
      s = 0.06 + random() * 0.09;
    if (!clearGround(x, z) || !offPath(x, z) || !open(x, z)) continue;
    rock(world, space ? ['#8f77d6', '#efe0ff'] : ['#9a99b4', '#f6efe6'], x, s * 0.3, z, s * 1.4, s * 0.7, s, i, 0);
  }
}

// Blend the two skies as the player crosses. Both landscapes are tied to a
// single orthographic camera. No scene reconstruction at either landing.
// Each world is painted when it first comes into view, so a visit that stays
// at home never waits for the pictures of the other one.
export function buildSky(scene, camera) {
  let ratio = innerWidth / innerHeight;
  const worlds = [false, true].map((space) => ({ space }));
  function paint(world) {
    if (world.dome) return world;
    world.dome = solid(camera, sheet(), picture(skyTexture(world.space, ratio)), 0, 0, -366);
    world.dome.renderOrder = world.space ? -10 : -11;
    world.rig = backdrop(camera, world.space);
    return world;
  }
  return {
    resize(width, height, yaw, blend, pitch = 0.504) {
      const aspect = width / height;
      if (Math.abs(aspect - ratio) > 0.17) {
        ratio = aspect;
        for (const { space, dome } of worlds) {
          if (!dome) continue;
          const { map } = dome.material.uniforms;
          map.value.dispose();
          map.value = skyTexture(space, ratio);
        }
      }
      for (const world of worlds) {
        const shown = world.space ? blend : 1 - blend;
        if (shown > 0) paint(world);
        if (!world.dome) continue;
        // The night fades in over the day, which stays solid behind it.
        world.dome.visible = shown > 0;
        world.dome.material.opacity = world.space ? blend : 1;
        world.dome.scale.set(width, height, 1).multiplyScalar(world.space ? 1.01 : 1);
        world.rig.place(width, height, yaw, shown, pitch);
      }
    },
    // Paint what is missing and hand it to the graphics chip while the bridge
    // is being built, so that the first step onto it does not wait for large
    // pictures.
    warm(renderer) {
      for (const world of worlds) for (const map of [paint(world).dome.material.uniforms.map.value, ...world.rig.maps]) renderer.initTexture(map);
    },
    dispose() {
      for (const { dome } of worlds) dome?.material.uniforms.map.value.dispose();
    },
  };
}

// Pollen in the sun, or star dust over the moon meadow.
function motes(world, space, rim) {
  const random = dice(space ? 8 : 3);
  for (let i = 0; i < 34; i++) {
    const a = random() * tau,
      f = Math.sqrt(random()) * 0.9,
      [x, z] = rim(a);
    halo(
      world,
      space ? ['#9ff2ff', '#ffb3e6', '#fff0b8'][i % 3] : ['#fff0b0', '#ffffff', '#ffd9a0'][i % 3],
      x * f,
      0.5 + random() * 3.2,
      z * f,
      0.2 + random() * 0.16,
      0.8,
      0.7,
    );
  }
}

// `voice` says that bubbles can be sent, and then each world has its blower
// (blower.js). Only the one of the player, `mine`, can be used.
export function buildIsland(scene, student, progress, { voice = false, mine = true } = {}) {
  const space = student === 'beginner',
    ids = inventory(student, progress);
  const world = group(scene),
    spots = [],
    animations = [];
  const has = (id) => ids.has(id),
    shape = landShape(has),
    rim = rimOf(shape.wide);
  const ctx = { world, space, theme: student, has, spots, animations, shape, rim };
  const grass = platform(world, space, shape, rim);
  motes(world, space, rim);
  const house = buildHome(ctx);
  buildGarden(ctx);
  const { rises } = buildGrove(ctx);
  const blower = voice && buildBlower(ctx, mine);
  if (blower) ids.add('blower');
  batch(world, student, { ground: true });
  rig(world);
  for (const m of world.children) if (m.userData.baked && m.layers.mask === 1) stretch(m);
  world.position.x = origin[student];
  return { world, space, house, spots, animations, grass, ids, shape, rises, blower, x: origin[student] };
}
