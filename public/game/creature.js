import { inventory } from './catalog.js';
import * as T from './three.js';
import {
  batch,
  blend,
  clamp,
  diamond,
  group,
  halo,
  lathe,
  leaf,
  lit,
  oval,
  pi,
  relief,
  ring,
  sculpt,
  shadow,
  solid,
  spark,
  sweep,
  tau,
  tube,
  vec,
} from './shape.js';

const sides = [-1, 1],
  // The cat's tail rises in a slow S and ends in a brush.
  catTail = [[-0.12, 0.02, 0.05], [0.4, -0.12, -0.06], [0.76, 0.0, -0.1], [0.93, 0.34, -0.07], [0.86, 0.68, 0], [0.83, 1.02, 0.05]],
  gold = ['#d9944a', '#ffeaa0'],
  ink = '#3a2b57';
// Coats run shade, body, light. Bellies, manes and wings have their own pairs.
const coats = {
  cat: { shade: '#7b7fd6', body: '#a5b4f0', light: '#dfe5ff', belly: '#fff0fa', blush: '#ff9ec4', ear: ['#f08fb8', '#ffd3e4'], line: '#6a6bb8' },
  dragon: { shade: '#b0439c', body: '#ef7cbd', light: '#ffcbe6', belly: '#fff0ea', blush: '#ff6fa6', ear: ['#d566b0', '#ffe0ee'], line: '#9a3f82' },
};
// Paint a coat onto a sculpted mass: light from above, shade below, a pale
// front where `belly` says so.
function coat(tones, belly = () => 0) {
  return (p, n, c) => {
    let out = blend(c, tones.light, clamp(n.y * 0.55, 0, 0.5));
    out = blend(out, tones.shade, clamp(-n.y * 0.6 - 0.02, 0, 0.55));
    return blend(out, tones.belly, clamp(belly(p, n), 0, 1));
  };
}
function egg(g, cat, has) {
  const profile = [];
  for (let i = 0; i <= 26; i++) {
    const a = (pi * i) / 26;
    profile.push([0.61 * Math.sin(a) * (1 + 0.16 * Math.cos(a)), 0.75 - 0.75 * Math.cos(a)]);
  }
  lathe(g, { c: cat ? ['#7c69d8', '#dccbff'] : ['#cf6db8', '#ffcfea'], shine: 0.42 }, profile, 36);
  const skin = (a, y, offset = 0) => {
    const t = (0.75 - y) / 0.75,
      r = 0.61 * Math.sqrt(1 - t * t) * (1 + 0.16 * t) + offset;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };
  // A wavy sash between two fine gold lines.
  const wave = (a) => 0.066 * Math.cos(5 * a);
  const band = (from, to, off, c) => {
    const strip = lathe(g, c, Array.from({ length: 5 }, (_, i) => [0.61, i / 4]), 60);
    for (let k = 0; k <= 60; k++)
      for (let i = 0; i < 5; i++) {
        const a = (tau * k) / 60;
        strip.geometry.attributes.position.setXYZ(k * 5 + i, ...skin(a, from + ((to - from) * i) / 4 - wave(a), off));
      }
    strip.geometry.computeVertexNormals();
  };
  band(0.4, 0.6, 0.009, { c: cat ? ['#5fc3dc', '#c9f8ff'] : ['#4fb59d', '#bff2d2'], shine: 1 });
  band(0.375, 0.4, 0.016, { c: gold, shine: 1 });
  band(0.6, 0.625, 0.016, { c: gold, shine: 1 });
  // Highlight, jewel in a gold setting, pearls and painted stars.
  oval(g, lit('#ffffff', 0.85), ...skin(-0.52, 1.17), 0.085, 0.19, 0.02).rotation.set(-0.5, -0.51, -0.33);
  oval(g, lit('#ffffff', 0.85), ...skin(-0.36, 0.95), 0.032, 0.045, 0.015, 8).rotation.set(-0.3, -0.36, -0.2);
  diamond(g, { c: gold, shine: 1 }, ...skin(0, 0.79, 0.008), 0.125, 0.17, 0.045);
  diamond(g, { c: ['#ffb03f', '#fff3b8'], glow: 0.4, shine: 1 }, ...skin(0, 0.79, 0.028), 0.08, 0.115, 0.05);
  for (const d of sides) {
    oval(g, { c: ['#e8c9ea', '#ffffff'], shine: 1 }, ...skin(0.64 * d, 0.23), 0.055, 0.055, 0.04, 10);
    oval(g, { c: ['#e8c9ea', '#ffffff'], shine: 1 }, ...skin(0.3 * d, 0.16), 0.038, 0.038, 0.03, 8);
  }
  for (const [a, y, s] of [[0.75, 1.02, 0.05], [-0.95, 0.88, 0.045], [0.4, 1.28, 0.035], [1.5, 0.8, 0.05], [-1.7, 1.1, 0.05], [2.6, 0.95, 0.05]]) {
    const star = group(g, ...skin(a, y, 0.006));
    star.rotation.y = a;
    for (const r of [0, pi / 2]) diamond(star, lit('#fff6d8', 0.7), 0, 0, 0, s * 0.3, s, 0.012).rotation.z = r;
  }
  if (has('crack')) {
    const points = [];
    for (let i = 0; i < 31; i++) {
      const y = 0.94 + 0.15 * Math.abs((i % 10) / 5 - 1);
      points.push(skin((i - 15) * 0.078, y, 0.006));
    }
    // Light escapes through the crack.
    tube(g, lit(cat ? '#6a5bc0' : '#a0559a', 0.6), 0.03, points, 60, 5);
    tube(g, lit('#fff3b0', 1), 0.014, points.map(([x, y, z]) => [x * 1.028, y, z * 1.028]), 60, 4);
    halo(g, '#ffdf8a', 0, 1.0, 0.75, 1.3, 0.16);
    spark(g, -0.72, 1.14, 0, 0.17);
    spark(g, 0.66, 1.4, 0, 0.14);
    spark(g, 0.62, 0.98, 0.45, 0.09);
  }
}
// Find where a ray meets a sculpted head, so that eyes, lips and nostrils lie
// in the skin instead of floating in front of it.
function skin(mesh) {
  const p = mesh.geometry.attributes.position.array,
    index = mesh.geometry.index.array;
  return ([ox, oy, oz], [dx, dy, dz], far = false) => {
    let best = far ? -Infinity : Infinity,
      out = null;
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i] * 3,
        b = index[i + 1] * 3,
        c = index[i + 2] * 3;
      const e1x = p[b] - p[a],
        e1y = p[b + 1] - p[a + 1],
        e1z = p[b + 2] - p[a + 2],
        e2x = p[c] - p[a],
        e2y = p[c + 1] - p[a + 1],
        e2z = p[c + 2] - p[a + 2];
      const hx = dy * e2z - dz * e2y,
        hy = dz * e2x - dx * e2z,
        hz = dx * e2y - dy * e2x,
        det = e1x * hx + e1y * hy + e1z * hz;
      if (Math.abs(det) < 1e-9) continue;
      const sx = ox - p[a],
        sy = oy - p[a + 1],
        sz = oz - p[a + 2],
        u = (sx * hx + sy * hy + sz * hz) / det;
      if (u < -1e-6 || u > 1.000001) continue;
      const qx = sy * e1z - sz * e1y,
        qy = sz * e1x - sx * e1z,
        qz = sx * e1y - sy * e1x,
        v = (dx * qx + dy * qy + dz * qz) / det;
      if (v < -1e-6 || u + v > 1.000001) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) / det;
      if (t > 0 && (far ? t > best : t < best)) {
        best = t;
        const n = vec(e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x).normalize();
        out = { t, point: [ox + dx * t, oy + dy * t, oz + dz * t], normal: n };
      }
    }
    return out;
  };
}
// An almond eye painted onto the skin, shared by both friends. `d` is the side,
// `k` the size of the iris, `tilt` how far the outer corner lifts.
const dragonEye = { tilt: 0.2, pupil: [0.46, 0.64], white: ['#fffafd', '#d9b8e6'], ring: '#7a3a2c', honey: ['#ffdf83', '#d9772f'], dark: '#34163f', lash: '#5a2358', under: '#a5508f', brow: '#a8488f', rise: [1.7, 1.92, 1.78, 1.3], line: 1 };
const catEye = { tilt: 0.21, pupil: [0.47, 0.76], white: ['#fdfbff', '#b9b6ec'], ring: '#7a4a2a', honey: ['#ffe58a', '#dd8a2a'], dark: '#241a4a', lash: '#37307c', under: '#7a78cc', brow: '#7577cf', rise: [2.12, 2.16, 1.93, 1.5], line: 0.72 };
function almond(head, find, blink, d, { x, y, w, h, turn, iris: k, tilt, pupil, white, ring, honey, dark, lash, under, brow, rise, line }) {
  // ---- Eye: every layer is a thin sheet following the skin.
  const seat = find([d * x, y, 1.4], [0, 0, -1]).point,
    socket = group(head, ...seat, true);
  blink.push(socket);
  const right = vec(Math.cos(turn), 0, -d * Math.sin(turn)),
    out = vec(d * Math.sin(turn), 0, Math.cos(turn));
  // Local (u, v): u runs to the outer corner, which sits a little higher.
  const place = (u, v, lift) => {
    const px = u * d,
      py = v + u * tilt;
    const from = [seat[0] + right.x * px + out.x * 0.35, seat[1] + py, seat[2] + right.z * px + out.z * 0.35];
    const hit = find(from, [-out.x, 0, -out.z]);
    const t = 0.35 - (hit ? Math.min(hit.t, 0.47) : 0.47) + lift;
    return [right.x * px + out.x * t, py, right.z * px + out.z * t];
  };
  const top = (u) => h * Math.max(0, 1 - Math.abs(u / w) ** 2.3) ** 0.62,
    low = (u) => -h * 0.72 * Math.max(0, 1 - Math.abs(u / w) ** 2.1) ** 0.8;
  const sheet = (c, cx, cy, rx, ry, lift, glow, steps = 22) => {
    const pos = [],
      index = [];
    pos.push(...place(cx, cy, lift));
    for (let r = 1; r <= 3; r++)
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * tau,
          u = clamp(cx + (Math.cos(a) * rx * r) / 3, -w, w),
          v = clamp(cy + (Math.sin(a) * ry * r) / 3, low(u), top(u));
        pos.push(...place(u, v, lift));
      }
    for (let i = 0; i < steps; i++) {
      const j = (i + 1) % steps;
      const flip = (a, b, c) => index.push(a, d > 0 ? b : c, d > 0 ? c : b);
      flip(0, 1 + i, 1 + j);
      for (let r = 0; r < 2; r++) {
        const p = 1 + r * steps;
        flip(p + i, p + steps + i, p + j);
        flip(p + j, p + steps + i, p + steps + j);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    solid(socket, geo, { c, glow });
  };
  const iris = w * k,
    look = -w * 0.06;
  sheet((px, py) => blend(white[0], white[1], clamp(py / h, 0, 1)), 0, 0, w * 1.3, h * 1.6, 0.005, 0.8);
  sheet(ring, look, h * 0.1, iris * 1.09, iris * 1.13, 0.011, 0.85);
  sheet((px, py) => blend(honey[0], honey[1], clamp(0.45 + py / h, 0, 1)), look, h * 0.1, iris * 0.95, iris, 0.017, 0.85);
  sheet(dark, look, h * 0.12, iris * pupil[0], iris * pupil[1], 0.023, 1, 16);
  sheet('#ffffff', look - iris * 0.34 * d, h * 0.42, iris * 0.28, iris * 0.28, 0.03, 1, 10);
  sheet('#fff3d8', look + iris * 0.36 * d, -h * 0.22, iris * 0.14, iris * 0.14, 0.03, 1, 8);
  // One tapering stroke along the upper lid ends in a lifted corner.
  const lid = [-1, -0.6, -0.1, 0.45, 0.85].map((k) => place(k * w, top(k * w) + 0.004, 0.012));
  lid.push(place(w * 1.12, h * 0.16, 0.014), place(w * 1.42, h * 0.5, 0.012));
  sweep(socket, lit(lash, 0.9), lid, [0.004, 0.013, 0.019, 0.021, 0.02, 0.014, 0.001].map((r) => r * line), 6, 3);
  sweep(socket, lit(lash, 0.9), [place(w * 0.7, h * 0.72, 0.018), place(w * 1.0, h * 0.95, 0.026), place(w * 1.22, h * 1.32, 0.026)], [0.013, 0.009, 0.001].map((r) => r * line), 5, 3);
  sweep(socket, lit(under, 0.7), [-0.85, -0.2, 0.5, 1.05].map((k) => place(k * w, low(k * w) - 0.003, 0.004)), [0.002, 0.006, 0.008, 0.002], 5, 3);
  // A fine arched brow stays on the face while blinking.
  const arch = [-0.5, 0.05, 0.65, 1.2].map((k, i) => {
    const q = place(k * w, h * rise[i], 0.006);
    return [q[0] + seat[0], q[1] + seat[1], q[2] + seat[2]];
  });
  sweep(head, { c: brow, glow: 0.35 }, arch, [0.003, 0.009, 0.009, 0.001], 6, 3);
}
// The dragon's face, for the hatchling and the grown dragon alike: a slim
// tapering muzzle, a calm brow, and almond eyes painted onto the skin.
function dragonFace(head, baby, has, blink) {
  const tones = coats.dragon,
    { body, belly } = tones;
  const eye = baby ? { x: 0.205, y: 0.055, w: 0.135, h: 0.118, turn: 0.62 } : { x: 0.188, y: 0.105, w: 0.14, h: 0.114, turn: 0.52 };
  const wash = coat(tones);
  const paint = (p, n, c) => {
    let out = wash(p, n, c);
    const x = Math.abs(p[0]),
      near = (px, py, pz, r) => Math.exp(-((x - px) ** 2 + (p[1] - py) ** 2 + (p[2] - pz) ** 2) / (r * r));
    // Pearl under the jaw, a mauve shadow round the eyes, a breath of blush.
    out = blend(out, belly, clamp((-0.07 - p[1]) * 6 - n.y * 0.7 + (p[2] - 0.35) * 0.9, 0, 0.92) * (p[2] > 0 ? 1 : 0.5));
    out = blend(out, '#b64aa6', 0.55 * near(eye.x + 0.05, eye.y + 0.07, 0.24, 0.15));
    return blend(out, tones.blush, 0.5 * near(baby ? 0.28 : 0.235, baby ? -0.09 : -0.045, 0.24, 0.1));
  };
  const skull = sculpt(
    head,
    baby
      ? [
          [0, 0.07, -0.03, 0.4, 0.365, 0.365, body],
          [-0.19, -0.08, 0.09, 0.19, 0.17, 0.2, body],
          [0.19, -0.08, 0.09, 0.19, 0.17, 0.2, body],
          [0, 0.02, 0.2, 0.2, 0, -0.085, 0.45, 0.115, body],
          [0, -0.15, 0.14, 0.15, 0, -0.165, 0.4, 0.075, body],
          [-0.045, -0.06, 0.485, 0.06, 0.045, 0.05, body],
          [0.045, -0.06, 0.485, 0.06, 0.045, 0.05, body],
        ]
      : [
          [0, 0.1, -0.05, 0.345, 0.305, 0.36, body],
          [-0.165, -0.05, 0.06, 0.155, 0.15, 0.2, body],
          [0.165, -0.05, 0.06, 0.155, 0.15, 0.2, body],
          [0, -0.01, 0.2, 0.165, 0, -0.075, 0.52, 0.105, body],
          [0, -0.125, 0.14, 0.13, 0, -0.15, 0.47, 0.07, body],
          [-0.048, -0.045, 0.555, 0.06, 0.045, 0.055, body],
          [0.048, -0.045, 0.555, 0.06, 0.045, 0.055, body],
          [-0.12, 0.24, 0.17, 0.045, -0.25, 0.21, 0.05, 0.04, body],
          [0.12, 0.24, 0.17, 0.045, 0.25, 0.21, 0.05, 0.04, body],
        ],
    { cell: 0.05, soft: 0.075, paint },
  );
  const find = skin(skull);
  for (const d of sides) {
    almond(head, find, blink, d, { ...eye, ...dragonEye, iris: baby ? 0.66 : 0.62 });

    // ---- Horns sweep back from the brow in one long curve.
    const horn = baby
      ? [[d * 0.2, 0.33, -0.1], [d * 0.27, 0.47, -0.17], [d * 0.31, 0.6, -0.27], [d * 0.33, 0.71, -0.4]]
      : [[d * 0.17, 0.32, -0.12], [d * 0.24, 0.5, -0.22], [d * 0.29, 0.68, -0.38], [d * 0.31, 0.84, -0.58], [d * 0.39, 1.0, -0.74]];
    sweep(head, { c: ['#dca06c', '#fff4d6'], shine: 0.6 }, horn, baby ? [0.07, 0.054, 0.034, 0.002] : [0.07, 0.058, 0.044, 0.026, 0.002], 9, 4);
    // Long fins fold back behind the cheek.
    const fin = group(head, d * (baby ? 0.34 : 0.27), baby ? 0.03 : 0.05, -0.1);
    fin.rotation.set(0.05, d * 0.62, d * 0.1);
    const k = baby ? 0.86 : 1;
    const lobes = [[0.52, 0.3, 0.085], [0.5, 0.1, 0.08], [0.38, -0.08, 0.066]];
    lobes.forEach(([fx, fy, fw], i) => {
      leaf(fin, { c: [tones.shade, blend(body, tones.light, 0.45)] }, [0, 0.02 - i * 0.02, -0.02 - i * 0.02], [d * fx * k, fy * k, -0.05 - i * 0.02], fw * 1.12, { steps: 5, shape: 0.9, bow: [0, 0.03, 0] });
      leaf(fin, { c: ['#e27cbc', '#ffe3e6'], glow: 0.25 }, [d * 0.05, 0.02 - i * 0.02, 0.012 - i * 0.02], [d * fx * k * 0.9, fy * k * 0.92, -0.005 - i * 0.02], fw * 0.72, { steps: 5, shape: 0.9, bow: [0, 0.03, 0] });
      if (has('earLines') && i < 2)
        tube(fin, lit('#fff8e4', 0.7), 0.009, [[d * 0.08, 0.03 - i * 0.02, 0.04 - i * 0.02], [d * fx * k * 0.5, fy * k * 0.5 + 0.03, 0.045 - i * 0.02], [d * fx * k * 0.84, fy * k * 0.86 + 0.01, 0.022 - i * 0.02]], 6, 4);
    });
    // ---- Nostril and one side of a quiet smile.
    const nose = find([d * (baby ? 0.042 : 0.046), baby ? -0.045 : -0.03, 1.4], [0, 0, -1]);
    const slit = oval(head, lit('#a2417f', 0.5), ...nose.point, 0.0165, 0.01, 0.011, 8);
    slit.rotation.z = d * 0.5;
    const jaw = baby ? [-0.135, 0.4, 0.31] : [-0.118, 0.46, 0.33];
    const smile = [-0.06, 0.4, 0.8, 1.1, 1.3, 1.42].map((a, i) => {
      const f = i / 5,
        z = jaw[1] + (jaw[2] - jaw[1]) * clamp((f - 0.45) / 0.55, 0, 1);
      const hit = find([0, jaw[0] - Math.sin(f * pi) * 0.012 + f ** 4 * 0.04, z], [d * Math.sin(a), 0, Math.cos(a)], true);
      return hit.point.map((q, j) => q + [d * Math.sin(a), 0, Math.cos(a)][j] * 0.001);
    });
    sweep(head, lit('#93386f', 0.55), smile, [0.0085, 0.0095, 0.009, 0.008, 0.006, 0.001], 5, 4);
  }
  if (has('tuft'))
    for (const [tx, ty, tz, tw] of [[-0.1, 0.62, -0.24, 0.07], [0, 0.76, -0.28, 0.085], [0.1, 0.62, -0.24, 0.07]])
      leaf(head, { c: ['#cf57a6', '#ffd3ea'] }, [tx * 0.5, 0.36, 0.06], [tx, ty, tz], tw, { steps: 5, bow: [0, 0.08, 0.05], cup: 0.4 });
  if (has('dragonStar') || has('hatchling')) {
    const at = find([0, baby ? 0.27 : 0.27, 1.4], [0, 0, -1]),
      gem = group(head, ...at.point),
      k = baby ? 0.046 : 0.056;
    gem.rotation.x = -Math.asin(clamp(at.normal.y, -1, 1));
    diamond(gem, { c: gold, shine: 1 }, 0, 0, 0, k * 1.3, k * 1.9, 0.026);
    diamond(gem, { c: ['#ffbe4f', '#fff8d0'], glow: 0.5, shine: 1 }, 0, 0, 0.014, k * 0.85, k * 1.3, 0.03);
    if (!baby) halo(gem, '#ffd77a', 0, 0, 0.1, 0.45, 0.2);
  }
}
// One ear: a thin curved shell, open to the front, with a pale rim round a
// rosy hollow. It is a single painted sheet, so nothing overlaps inside it.
function catEar(g, d, tall, wide) {
  const { body, light, shade, ear } = coats.cat,
    rows = 9,
    cols = 10,
    pos = [],
    tones = [],
    index = [];
  for (const front of [true, false])
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        const v = i / rows,
          u = (j / cols) * 2 - 1,
          half = wide * (1 - v) ** 0.72 * (1 + 0.42 * v),
          hollow = (1 - u * u) * (1 - 0.75 * v) * wide;
        pos.push(u * half + d * 0.1 * v * v, tall * v - 0.05 * (1 - u * u) * (1 - v), -hollow * (front ? 0.42 : 0.62) - (front ? 0 : 0.03 * (1 - u ** 4)) - 0.05 * v * v);
        const rim = clamp((Math.abs(u) - 0.62) / 0.2, 0, 1),
          tip = clamp((v - 0.66) / 0.2, 0, 1);
        tones.push(...(front ? blend(blend(ear[0], ear[1], 0.25 + v * 0.9), blend(body, light, 0.75), Math.max(rim, tip)) : blend(body, shade, v * 0.7)));
      }
  const n = cols + 1,
    size = (rows + 1) * n;
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const a = i * n + j;
      index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
      const b = a + size;
      index.push(b, b + n, b + 1, b + 1, b + n, b + n + 1);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  geo.userData.tones = tones;
  solid(g, geo, { c: '#ffffff', plain: true, glow: 0.12 });
}
// The cat's face, for the kitten and the grown cat alike: a small heart-shaped
// head on high cheekbones, tall ears, and almond eyes drawn out at the corners.
function catFace(head, baby, has, blink) {
  const tones = coats.cat,
    { body, belly } = tones;
  const eye = baby ? { x: 0.172, y: 0.03, w: 0.134, h: 0.122, turn: 0.46 } : { x: 0.17, y: 0.045, w: 0.134, h: 0.108, turn: 0.46 };
  const wash = coat(tones);
  const paint = (p, n, c) => {
    let out = wash(p, n, c);
    const x = Math.abs(p[0]),
      near = (px, py, pz, r) => Math.exp(-((x - px) ** 2 + (p[1] - py) ** 2 + (p[2] - pz) ** 2) / (r * r));
    // Pearl muzzle and chin, a slim blaze, violet round the eyes, a little blush.
    out = blend(out, '#7a76d8', 0.5 * near(eye.x + 0.05, eye.y + 0.06, 0.24, 0.13));
    out = blend(out, tones.blush, 0.5 * near(0.225, -0.085, 0.22, 0.085));
    const pearl = clamp((-0.055 - p[1]) * 9, 0, 1) * clamp((p[2] - 0.12) * 5, 0, 1) * clamp(1.5 - x * 7.5, 0, 1),
      blaze = clamp(1 - x / (0.035 + clamp(-p[1] + 0.1, 0, 1) * 0.12), 0, 1) * clamp((p[2] - 0.2) * 9, 0, 1) * clamp((0.2 - p[1]) * 5, 0, 1);
    return blend(out, belly, Math.max(pearl, blaze * 0.6));
  };
  const skull = sculpt(
    head,
    baby
      ? [
          [0, 0.075, -0.03, 0.375, 0.325, 0.33, body],
          [-0.165, -0.055, 0.08, 0.165, 0.145, 0.18, body],
          [0.165, -0.055, 0.08, 0.165, 0.145, 0.18, body],
          [0, 0.06, 0.22, 0.1, 0, -0.07, 0.32, 0.065, body],
          [-0.052, -0.13, 0.285, 0.08, 0.06, 0.075, body],
          [0.052, -0.13, 0.285, 0.08, 0.06, 0.075, body],
          [0, -0.195, 0.225, 0.075, 0.055, 0.08, body],
        ]
      : [
          [0, 0.085, -0.04, 0.345, 0.3, 0.325, body],
          [-0.165, -0.035, 0.07, 0.15, 0.125, 0.17, body],
          [0.165, -0.035, 0.07, 0.15, 0.125, 0.17, body],
          [0, 0.08, 0.21, 0.095, 0, -0.07, 0.34, 0.06, body],
          [-0.052, -0.135, 0.3, 0.078, 0.058, 0.075, body],
          [0.052, -0.135, 0.3, 0.078, 0.058, 0.075, body],
          [0, -0.205, 0.235, 0.07, 0.055, 0.08, body],
        ],
    { cell: 0.046, soft: 0.07, paint },
  );
  const find = skin(skull),
    on = (x, y, lift = 0) => {
      const hit = find([x, y, 1.4], [0, 0, -1]);
      return [x, y, (hit ? hit.point[2] : 0.2) + lift];
    };
  for (const d of sides) {
    almond(head, find, blink, d, { ...eye, ...catEye, iris: baby ? 0.7 : 0.64 });
    // Tall ears turn a little outwards.
    const ear = group(head, d * 0.205, baby ? 0.26 : 0.255, -0.015);
    ear.rotation.set(-0.06, d * 0.36, -d * 0.24);
    catEar(ear, d, baby ? 0.44 : 0.5, baby ? 0.165 : 0.16);
    for (const [x, l, lean] of [[-0.05, 0.2, 0.02], [0.0, 0.25, 0.035], [0.05, 0.17, 0.05]])
      leaf(ear, { c: ['#ffffff', '#ffeaf6'], glow: 0.3 }, [-d * (0.05 + x), -0.02, 0.0], [-d * (0.02 + x * 0.6 - lean), l, 0.045], 0.02, { steps: 5, shape: 0.8, bow: [0, 0, 0.03] });
    // Two silky locks end the cheek in a point.
    if (!baby)
      for (const [y, l, drop] of [[-0.06, 0.15, 0.07], [-0.125, 0.12, 0.095]])
        leaf(head, { c: [body, tones.light] }, [d * 0.225, y, 0.03], [d * (0.265 + l), y - drop, -0.05], 0.05, { steps: 5, shape: 0.75, bow: [0, -0.02, 0.02], face: [d * 0.5, 0, 0.87] });
    // Fine whiskers curve down from the muzzle.
    for (let i = 0; i < 3; i++) {
      const y = -0.105 - i * 0.024,
        from = on(d * (0.085 + i * 0.004), y, -0.004);
      sweep(head, lit('#ffffff', 0.8), [from, [d * 0.25, y + 0.035 - i * 0.022, from[2] + 0.03], [d * (0.46 - i * 0.03), y + 0.02 - i * 0.055, from[2] - 0.07]], [0.0045, 0.004, 0.001], 4, 4);
      oval(head, lit('#b9a6dc', 0.5), ...on(d * (0.05 + i * 0.018), -0.115 - (i % 2) * 0.022, 0.0005), 0.0055, 0.0055, 0.004, 6);
    }
    // One side of a small, closed smile.
    sweep(head, lit('#6b4a94', 0.5), [[0, -0.143], [0.018, -0.163], [0.048, -0.168], [0.078, -0.153], [0.094, -0.132]].map(([x, y]) => on(x * d, y, 0.001)), [0.006, 0.0075, 0.0075, 0.006, 0.001], 5, 4);
  }
  const tip = on(0, -0.09, -0.004);
  relief(head, { c: ['#d9628f', '#ffa9c6'], glow: 0.35, shine: 0.5 }, tip[0], tip[1], tip[2] + 0.004, [[-0.036, 0.014], [-0.02, 0.028, 0, 0.02], [0.02, 0.028, 0.036, 0.014], [0.018, -0.018, 0, -0.026], [-0.018, -0.018, -0.036, 0.014]], 0.014, 0.008, 4);
  sweep(head, lit('#6b4a94', 0.5), [on(0, -0.112, 0.002), on(0, -0.13, 0.002), on(0, -0.146, 0.002)], [0.005, 0.005, 0.005], 5, 2);
  // The white forelock is swept back between the ears.
  for (const [x, y, z, w] of [[-0.085, 0.5, -0.17, 0.05], [0, 0.57, -0.17, 0.062], [0.085, 0.5, -0.17, 0.05]])
    leaf(head, { c: ['#e9e4ff', '#ffffff'], glow: 0.25 }, [x * 0.45, 0.345, 0.1], [x, y, z], w, { steps: 6, bow: [0, 0.055, 0.03], cup: 0.35 });
  if (has('kittenGem') || has('catFinery') || has('catStar')) {
    const at = find([0, baby ? 0.235 : 0.25, 1.4], [0, 0, -1]),
      gem = group(head, ...at.point),
      k = baby ? 0.036 : 0.044;
    gem.rotation.x = -Math.asin(clamp(at.normal.y, -1, 1));
    diamond(gem, { c: gold, shine: 1 }, 0, 0, 0, k * 1.3, k * 1.9, 0.024);
    diamond(gem, { c: ['#ffbe4f', '#fff8d0'], glow: 0.5, shine: 1 }, 0, 0, 0.013, k * 0.85, k * 1.3, 0.028);
    if (!baby) halo(gem, '#ffd77a', 0, 0, 0.1, 0.4, 0.2);
  }
}
// Seated upright: folded haunches, a slim waist and a long neck.
const seat = (c, k) => [
  [0, 0.3, -0.12, 0.25, 0.27, 0.26, c],
  [-0.19, 0.25, -0.02, 0.135, 0.22, 0.25, c],
  [0.19, 0.25, -0.02, 0.135, 0.22, 0.25, c],
  [0, 0.68 * k, 0.0, 0.185, 0.32 * k, 0.185, c],
  [0, 0.82 * k, 0.01, 0.145, 0, 1.3 * k, 0.06, 0.1, c],
  [-0.215, 0.055, 0.2, 0.075, 0.055, 0.11, c],
  [0.215, 0.055, 0.2, 0.075, 0.055, 0.11, c],
];
// White socks fade into the coat instead of ending in a line.
const socks = (tones, y) => {
  const wash = coat(tones);
  return (p, n, c) => blend(wash(p, n, c), '#f8f5ff', 0.9 * clamp((y - p[1]) * 7 + 0.5, 0, 1));
};
// A silky bib: a soft swell over the breast, with long locks that gather
// towards a point instead of a ring of equal tufts.
function ruff(g, x, y, z, r, turn, k = 1) {
  const frame = group(g, x, y, z);
  frame.rotation.y = turn;
  for (let row = 2; row >= 0; row--)
    for (let i = 0; i < 7 - (row % 2); i++) {
      const n = 6 - (row % 2),
        f = (i / n) * 2 - 1,
        a = f * (1.45 - row * 0.3),
        l = k * (0.3 - 0.13 * f * f) * (1 - row * 0.06),
        out = r + 0.012 + (2 - row) * 0.014,
        top = -row * 0.1 * k + 0.02 * f * f,
        sx = Math.sin(a),
        sz = Math.cos(a),
        end = out + 0.045 + row * 0.012;
      leaf(frame, { c: [row === 2 ? '#e9e4ff' : '#f6f2ff', row === 0 ? '#ffffff' : '#fff6fc'], glow: 0.3 }, [sx * out, top, sz * out], [sx * end * 0.86, top - l, sz * end], 0.078 * (k * 0.4 + 0.6), {
        steps: 7,
        shape: 0.72,
        face: [sx, 0.1, sz],
        bow: [sx * 0.05, 0, sz * 0.05],
        cup: 0.26,
      });
    }
}
function wings(g, cat, baby, adult, has) {
  const joints = [],
    bud = has('budWing');
  for (const d of sides) {
    if (bud && d === 1) continue;
    // The cat and the seated hatchling open their wings at the shoulders, as
    // in the picture. The grown dragon's long body runs along X, so its wings
    // attach on opposite sides of the spine (Z) and sweep back toward the tail
    // instead of crossing the neck.
    const joint = cat || baby
      ? group(g, d * (adult ? 0.2 : cat ? 0.09 : 0.187), adult ? 0.93 : !cat ? 0.624 : baby ? 0.74 : 0.86, cat && !adult ? -0.13 : -0.17, true)
      : group(g, bud ? 0.08 : 0.06, 0.92, -d * 0.18, true);
    joints.push({ joint, d });
    const k = has('shortFeathers') ? 0.61 : has('foldedFans') ? 0.72 : bud ? 0.64 : baby ? 0.595 : 1;
    joint.scale.set(k * (cat && adult && d === -1 ? 1.29 : 1), k, k);
    const wing = group(joint);
    wing.rotation.y = cat || baby ? (d < 0 ? pi : 0) : d * 0.78;
    if (!cat && baby) wing.scale.setScalar(1.15);
    if (cat) {
      // Built like a bird's: an arm that bends at the wrist, long flight
      // feathers fanning from it, and two shorter rows over their roots.
      const arm = (t) => [0.56 * t * (1 - t) + 0.82 * t * t, 1.06 * t * (1 - t) + 0.8 * t * t];
      const feather = (t, a, l, w, z, bend, c) => {
        const [x, y] = arm(t),
          s = Math.sin(a),
          k = Math.cos(a);
        leaf(wing, { c, glow: 0.24 }, [x, y, z], [x + k * l, y + s * l, z * 0.8], w, { steps: 6, shape: 1.75, cup: 0.1, bow: [-s * bend, k * bend, 0] });
        return [x, y, k, s, l, bend];
      };
      const row = (n, long, less, w, z, step, c, quill) => {
        for (let i = n - 1; i >= 0; i--) {
          const f = i / (n - 1),
            at = z ? z - Math.sign(z) * i * step : (4.5 - i) * step,
            [x, y, k, s, l, bend] = feather(1 - f * 0.86, 1.02 - f * 1.42, long - f * less, w, at, 0.1 - f * 0.04, c);
          if (quill && i % 2 === 0 && i < 7)
            for (const face of sides)
              sweep(wing, lit('#fffaff', 0.6), [0.35, 0.6, 0.85].map((q) => [x + k * l * q - s * bend * 4 * q * (1 - q), y + s * l * q + k * bend * 4 * q * (1 - q), at + (face > 0 ? w * 0.1 + 0.006 : -0.006)]), [0.008, 0.007, 0.001], 4, 3);
        }
      };
      row(10, 1.08, 0.36, 0.125, 0, 0.012, ['#8a90ea', '#fff0fb'], !baby);
      for (const z of sides) {
        row(8, 0.68, 0.22, 0.105, z * 0.122, 0.0075, ['#98a4f2', '#e6eaff']);
        row(8, 0.42, 0.14, 0.09, z * 0.142, 0.0075, ['#a8b5f8', '#ffffff']);
        // Down lies along the arm itself, from the shoulder to the wrist.
        for (let i = 5; i >= 0; i--) feather(0.12 + i * 0.16, 0.86 - i * 0.05, 0.3, 0.085, z * (0.16 - i * 0.008), 0.03, ['#bcc7fc', '#f6f4ff']);
      }
      oval(wing, { c: [blend(coats.cat.body, coats.cat.light, 0.2), blend(coats.cat.body, coats.cat.light, 0.6)] }, 0.03, 0.03, 0, 0.13, 0.13, 0.15, 12);
      sweep(wing, { c: [coats.cat.body, '#eef1ff'] }, [[0, 0, 0], ...[0.3, 0.6, 0.85, 1.04].map((t) => [...arm(t), 0])], [0.1, 0.075, 0.055, 0.042, 0.004], 8, 4);
    } else {
      // A raised leading edge, three long fingers and scalloped membranes that
      // glow from a deep rose shoulder to a peach hem.
      const rim = baby ? ['#d56bab', '#ff9fd0'] : ['#c04f99', '#f58ac3'];
      const sail = (x, y) => {
        const f = clamp(Math.hypot(x, y) / 1.9, 0, 1);
        return f < 0.55 ? blend('#ef7fc0', '#ffb3df', f / 0.55) : blend('#ffb3df', '#ffe6d2', (f - 0.55) / 0.45);
      };
      const outline = [
        [0, -0.04],
        [0.13, 0.6, 0.48, 0.99],
        [0.91, 1.49, 1.55, 1.5],
        [1.25, 1.13, 1.42, 0.66],
        [1.05, 0.92, 0.96, 0.2],
        [0.66, 0.47, 0.48, -0.05],
        [0.25, 0.18, 0, -0.04],
      ];
      relief(wing, { c: (x, y) => blend(sail(x, y), '#c04f99', 0.35), glow: 0.2 }, 0, 0, 0, outline, 0.012, 0.008, 7);
      relief(
        wing,
        { c: sail, glow: 0.42 },
        0,
        0,
        0,
        [
          [0.05, 0.03],
          [0.2, 0.58, 0.51, 0.93],
          [0.88, 1.37, 1.41, 1.42],
          [1.15, 1.08, 1.29, 0.73],
          [1.0, 0.93, 0.89, 0.29],
          [0.62, 0.49, 0.44, 0.05],
          [0.24, 0.24, 0.05, 0.03],
        ],
        0.064,
        0,
        7,
      );
      sweep(wing, { c: rim, shine: 0.3 }, [[0, 0, 0], [0.18, 0.55, 0], [0.5, 1.0, 0], [0.95, 1.38, 0], [1.56, 1.51, 0]], [0.085, 0.07, 0.056, 0.04, 0.006], 8, 3);
      for (const path of [
        [[0.04, 0.05], [0.58, 0.55], [1.05, 0.85], [1.42, 0.66]],
        [[0.04, 0.04], [0.46, 0.36], [0.74, 0.46], [0.96, 0.2]],
        [[0.03, 0.02], [0.2, 0.18], [0.36, 0.14], [0.48, -0.05]],
      ])
        for (const z of sides) sweep(wing, { c: rim }, path.map(([x, y]) => [x, y, z * 0.034]), [0.034, 0.026, 0.018, 0.004], 5, 3);
      // A small thumb claw on the leading edge.
      sweep(wing, { c: ['#e9b98a', '#fff6dc'] }, [[0.49, 0.99, 0], [0.42, 1.12, 0], [0.47, 1.22, 0]], [0.04, 0.028, 0.002], 6, 2);
      oval(wing, [coats.dragon.body, coats.dragon.light], 0.04, 0.05, 0, 0.14, 0.17, 0.125, 14);
      if (adult && !bud) for (const [x, y, r] of [[0.95, 1.14, 0.035], [1.14, 1.22, 0.026], [0.72, 0.72, 0.03], [0.6, 0.3, 0.028]]) for (const z of sides) diamond(wing, lit('#fff6dc', 0.7), x, y, z * 0.04, r, r * 1.4, 0.01);
    }
  }
  return joints;
}
export function createCreature(parent, student, progress) {
  const ids = inventory(student, progress),
    has = (id) => ids.has(id);
  const cat = student === 'beginner',
    baby = has('hatchling') || has('kitten'),
    adult = has('lynx') || has('dragon');
  const root = group(parent, 0, 0, 0, true),
    body = group(root, 0, 0, 0, true),
    head = group(body, 0, 0, 0, true);
  const shade = group(root, 0, 0, 0, true),
    shadowMesh = shadow(shade, 0, 0, adult ? 1.75 : 1.2, 0.8);
  const blink = [],
    legs = [];
  let tail,
    neckJoint,
    joints = [];
  const size = has('egg')
    ? 1.965
    : has('bellyLines')
      ? 1.936
      : baby
        ? 1.76
        : has('budWing')
          ? 1.322
          : adult
            ? 1.514
            : 1.642;
  if (has('egg')) egg(body, cat, has);
  else {
    const tones = coats[cat ? 'cat' : 'dragon'],
      c = tones.body,
      fur = [tones.shade, blend(c, tones.light, 0.45)];
    if (has('catFinery') || has('catStar') || has('dragonStar')) {
      halo(body, '#ffd070', 0, 1.1, -0.5, 4.6, 0.3);
      for (let i = 0; i < 7; i++) halo(body, i % 2 ? '#fff0b4' : tones.light, Math.cos(i * 0.9) * 1.25, 1.1 + Math.sin(i * 2.3) * 0.75, Math.sin(i * 0.9) * 0.6, 0.17, 0.9, 0.16);
    }
    // The curled tail, brushed or finned at the tip.
    tail = group(body, adult ? 0.62 : 0.231, adult ? 0.66 : 0.335, adult ? -0.05 : -0.21, true);
    const path = cat ? catTail : [
      [0, 0, 0],
      [0.45, -0.08, -0.06],
      [0.812, -0.012, -0.08],
      [1.007, 0.25, -0.05],
      [0.929, 0.47, 0.016],
      [0.726, 0.45, 0.083],
    ];
    sweep(tail, fur, path, cat ? (baby ? [0.1, 0.078, 0.064, 0.056, 0.05, 0.03] : [0.13, 0.092, 0.074, 0.062, 0.054, 0.03]) : baby ? [0.115, 0.095, 0.078, 0.074, 0.074, 0.03] : [0.19, 0.125, 0.092, 0.07, 0.05, 0.02], 12, 5);
    if (cat) {
      // The brush: a rosy core that swells and curls over, with soft locks
      // lying along it.
      const curl = [[0.89, 0.5, -0.03], [0.86, 0.68, 0], [0.84, 0.86, 0.03], [0.88, 1.03, 0.05], [1.0, 1.13, 0.06], [1.13, 1.11, 0.05]];
      const blush = (x, y, z, f) => (f < 0.4 ? blend('#a3adf3', '#f3a0d0', f / 0.4) : blend('#f3a0d0', '#fff4fb', (f - 0.4) / 0.6));
      sweep(tail, blush, curl, [0.052, 0.088, 0.115, 0.108, 0.07, 0.003], 12, 4);
      for (const [x, y, z, tx, ty, w, bx, by] of [
        [0.8, 0.66, 0.07, 0.82, 1.1, 0.062, -0.05, 0], [0.88, 0.7, 0.09, 0.98, 1.1, 0.066, -0.03, 0.03], [0.93, 0.76, 0.06, 1.1, 1.02, 0.055, -0.01, 0.05],
        [0.8, 0.66, -0.06, 0.84, 1.12, 0.062, -0.05, 0], [0.9, 0.7, -0.06, 1.0, 1.1, 0.066, -0.02, 0.03], [0.8, 0.8, 0.0, 0.92, 1.21, 0.06, -0.06, 0.02],
      ])
        leaf(tail, { c: blush, glow: 0.15 }, [x, y, z], [tx, ty, z * 1.15 + 0.02], w, { steps: 7, shape: 0.95, bow: [bx, by, Math.sign(z) * 0.035], cup: 0.35 });
    } else {
      const plume = group(tail, baby ? 0.78 : 0.76, 0.455, 0.075);
      const s = baby ? 0.82 : 1.1;
      for (const [x, y, w] of [[-0.33, 0.12, 0.13], [-0.16, 0.38, 0.15], [0.12, 0.33, 0.12]]) {
        leaf(plume, { c: ['#d95fa8', '#ffc9e6'], glow: 0.15 }, [0.03, -0.02, 0], [x * s, y * s, 0.03], w * s, { steps: 5, shape: 1.1, cup: 0.3 });
        tube(plume, lit('#fff1f7', 0.6), 0.011, [[0.01, 0.0, 0.03], [x * s * 0.5, y * s * 0.5, 0.075], [x * s * 0.88, y * s * 0.88, 0.05]], 5, 4);
      }
      if (has('earLines') || has('dragonStar')) spark(plume, 0.06, 0.62, 0.045, 0.13);
      if (adult) for (let i = 0; i < 5; i++) leaf(tail, { c: ['#d95fa8', '#ffb8dd'] }, [0.05 + i * 0.17, 0.12 - i * 0.035, -0.04], [0.16 + i * 0.17, 0.3 - i * 0.04, -0.05], 0.055, { steps: 2, face: [0, 0, 1] });
    }
    if (baby) tail.scale.setScalar(cat ? 0.832 : 0.981);
    joints = wings(body, cat, baby, adult, has);
    if (adult) {
      let flank;
      const under = (p, n) => -n.y * 1.9 - 0.75 + (n.z > 0 ? 0.25 : 0) * -n.y;
      const torso = sculpt(
        body,
        cat
          ? [
              [-0.4, 0.79, 0, 0.29, 0.32, 0.255, c],
              [0.05, 0.83, 0, 0.5, 0.2, 0.215, c],
              [0.45, 0.765, 0, 0.31, 0.265, 0.25, c],
              [-0.46, 0.6, 0.155, 0.145, 0.25, 0.115, c],
              [-0.46, 0.6, -0.155, 0.145, 0.25, 0.115, c],
              [0.47, 0.6, 0.17, 0.215, 0.28, 0.125, c],
              [0.47, 0.6, -0.17, 0.215, 0.28, 0.125, c],
              [0.48, 0.76, 0, 0.2, 0.7, 0.66, -0.05, 0.12, c],
            ]
          : [
              [-0.4, 0.79, 0, 0.32, 0.34, 0.28, c],
              [0.04, 0.76, 0, 0.5, 0.255, 0.255, c],
              [0.44, 0.77, 0, 0.32, 0.3, 0.27, c],
              [-0.47, 0.6, 0.175, 0.16, 0.25, 0.13, c],
              [-0.47, 0.6, -0.175, 0.16, 0.25, 0.13, c],
              [0.47, 0.6, 0.18, 0.22, 0.29, 0.13, c],
              [0.47, 0.6, -0.18, 0.22, 0.29, 0.13, c],
              [0.46, 0.75, 0, 0.23, 0.7, 0.66, -0.05, 0.15, c],
            ],
        { cell: 0.075, soft: 0.13, paint: coat(tones, under) },
      );
      const neck = cat
        ? [
            [-0.4, 0.79, 0],
            [-0.565, 1.0, 0.03],
            [-0.605, 1.21, 0.05],
            [-0.6, 1.45, 0.06],
          ]
        : [
            [-0.42, 0.79, 0],
            [-0.68, 1.03, 0.02],
            [-0.735, 1.3, 0.03],
            [-0.72, 1.6, 0.035],
            [-0.79, 1.93, 0.049],
          ];
      neckJoint = group(body, -0.37, 0.68, 0, true);
      const arch = group(neckJoint, 0.37, -0.68, 0);
      arch.add(head);
      const r = cat ? [0.29, 0.215, 0.158, 0.14] : [0.31, 0.225, 0.165, 0.135, 0.13];
      sculpt(
        arch,
        neck.slice(1).map((p, i) => [...neck[i], r[i], ...p, r[i + 1], c]),
        {
          cell: 0.07,
          soft: 0.07,
          // A pale throat runs from the chin to the chest.
          paint: coat(tones, (p, n) => (cat ? n.z * 1.1 - n.x * 0.9 - 0.75 - n.y * 0.6 : -n.x * 1.7 + n.z * 0.9 - 0.95)),
        },
      );
      if (cat) {
        ruff(arch, -0.575, 1.13, 0.045, 0.2, -0.45);
      } else {
        // Pearl scutes lie flat down the throat and overlap like petals.
        const find = skin(arch.children.at(-1));
        for (let i = 0; i < 9; i++) {
          const y = 1.76 - i * 0.098,
            k = clamp((y - 1.03) / 0.27, 0, 1),
            cx = -0.68 - 0.045 * Math.sin(k * pi) - (y > 1.6 ? (y - 1.6) * 0.2 : 0);
          const hit = find([cx, y, 0.03], [-0.86, 0, 0.51], true);
          if (!hit) continue;
          const plate = oval(arch, { c: ['#ffc6d6', '#fffaf4'], glow: 0.2 }, ...hit.point, 0.07 + i * 0.006, 0.062, 0.02, 10);
          plate.quaternion.setFromUnitVectors(vec(0, 0, 1), hit.normal);
        }
      }
      head.position.set(...neck.at(-1));
      head.position.y += cat ? 0.13 : 0.06;
      head.rotation.y = cat ? -0.2 : -0.5;
      head.scale.setScalar(cat ? 1.08 : 1.22);
      if (has('mane'))
        for (let i = 0; i < 9; i++) {
          // A flowing crest from brow to shoulder.
          const f = i / 8,
            x = -0.66 + 0.05 * Math.sin(f * pi) + f ** 4 * 0.3,
            y = 2.12 - f * 1.08,
            l = 0.34 - f * 0.08;
          for (const z of [-0.06, 0.05]) leaf(arch, { c: z > 0 ? ['#e05fae', '#ffc0e4'] : ['#a96be0', '#f0c9ff'] }, [x, y, z * 0.5], [x + l, y + 0.14 - f * 0.08 + z, z * 1.8], 0.1, { steps: 4, bow: [0, 0.09, 0], shape: 0.9, cup: 0.35 });
        }
      if (has('stripes'))
        for (let i = 0; i < 4; i++) {
          // Curved flank stripes lie on the coat, tapered like brush strokes.
          const x = -0.16 + i * 0.19;
          flank ??= skin(torso);
          for (const z of sides) {
            const line = [[0, 0.97], [0.035, 0.9], [0.075, 0.8], [0.13, 0.69]].map(([dx, y]) => flank([x + dx, y, 1.2 * z], [0, 0, -z])).filter(Boolean);
            if (line.length > 2) sweep(body, { c: ['#e6dcff', '#ffffff'], glow: 0.35 }, line.map((q) => q.point), line.map((_, k) => [0.003, 0.02, 0.019, 0.002][k + 4 - line.length]), 5, 4);
          }
        }
      if (has('scales'))
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 6; i++) {
            // Pearly scales in two rows along each flank.
            const x = -0.36 + i * 0.17 + j * 0.085,
              y = 0.95 - j * 0.115 - Math.abs(i - 2.5) * 0.006;
            for (const z of sides) {
              const hit = (flank ??= skin(torso))([x, y, 1.2 * z], [0, 0, -z]);
              if (!hit) continue;
              const s = oval(body, { c: ['#ff9fd0', '#fff4fb'], shine: 1, glow: 0.2 }, ...hit.point, 0.056, 0.042, 0.018, 9);
              s.quaternion.setFromUnitVectors(vec(0, 0, 1), hit.normal);
            }
          }
    } else if (baby) {
      sculpt(
        body,
        cat
          ? [
              ...seat(c, 0.92),
            ]
          : [
              [0, 0.32, 0, 0.31, 0.3, 0.31, c],
              [0, 0.62, 0.01, 0.225, 0.3, 0.215, c],
              [-0.2, 0.22, 0.07, 0.165, 0.2, 0.22, c],
              [0.2, 0.22, 0.07, 0.165, 0.2, 0.22, c],
              [0, 0.78, 0, 0.165, 0, 1.2, 0.04, 0.115, c],
            ],
        { cell: 0.062, soft: 0.1, paint: coat(tones, (p, n) => n.z * 1.8 - 0.75 - Math.abs(p[0]) * (cat ? 5 : 3.2) - Math.max(0, p[1] - 0.85) * 5) },
      );
      head.position.set(0, cat ? 1.325 : 1.335, 0.108);
      if (has('bellyLines'))
        for (let i = 0; i < 3; i++) {
          const y = 0.62 - i * 0.13,
            z = [0.236, 0.262, 0.302][i],
            w = [0.09, 0.1, 0.1][i];
          tube(body, { c: '#ff9ccb', glow: 0.3 }, 0.015, [[-w, y, z - 0.055], [0, y + 0.03, z], [w, y, z - 0.055]], 7, 5);
        }
      if (cat) ruff(body, 0, 1.0, 0.045, 0.125, 0, 0.8);
    } else {
      // Seated upright on slim forelegs, like a small sphinx.
      sculpt(body, seat(c, 1), { cell: 0.062, soft: 0.09, paint: coat(tones, (p, n) => n.z * 1.8 - 0.8 - Math.abs(p[0]) * 5) });
      ruff(body, 0, 1.13, 0.045, 0.14, 0);
      head.position.set(0, 1.47, 0.115);
      head.scale.setScalar(1.04);
    }
    if (cat) catFace(head, baby, has, blink);
    else dragonFace(head, baby, has, blink);
    if (has('collar') || has('catFinery')) {
      const x = adult ? -0.6 : 0,
        y = adult ? 1.235 : 1.19,
        z = adult ? 0.05 : 0.05,
        r = adult ? 0.165 : 0.112,
        neck = adult ? neckJoint.children[0] : body;
      ring(neck, { c: ['#5b3fb0', '#a98af0'], shine: 0.4 }, x, y, z, r, 0.027, 1, true, 8, 26);
      // The pendant hangs where she is facing.
      const turn = adult ? -0.2 : 0,
        at = (a, k) => [x + Math.sin(a + turn) * k, z + Math.cos(a + turn) * k];
      for (let i = -3; i <= 3; i++) {
        if (!i) continue;
        const [bx, bz] = at(i * 0.42, r + 0.025);
        oval(neck, { c: gold, shine: 1 }, bx, y, bz, 0.018, 0.018, 0.018, 6);
      }
      const [px, pz] = at(0, r + (adult ? 0.075 : 0.11)),
        pendant = group(neck, px, y - 0.085, pz);
      pendant.rotation.set(-0.12, turn, 0);
      diamond(pendant, { c: gold, shine: 1 }, 0, 0, 0, 0.068, 0.1, 0.03);
      diamond(pendant, { c: ['#ffbe4f', '#fff8d0'], glow: 0.5, shine: 1 }, 0, 0, 0.018, 0.044, 0.068, 0.03);
    }
    let limb, paw;
    for (const d of sides) {
      for (const front of adult ? [-1, 1] : [1]) {
        const leg = group(
          body,
          adult ? 0.47 * d + 0.0 * front - 0.02 : 0.218 * d,
          adult ? 0.541 : 0.211,
          adult ? 0.187 * front : 0.192,
          true,
        );
        legs.push({ leg, phase: d * front, d });
        const paint = cat ? socks(tones, adult ? -0.3 : 0.02) : coat(tones);
        if (adult) {
          limb ??= sculpt(
            leg,
            [
              [0, 0, 0, cat ? 0.105 : 0.085, 0.01, -0.22, 0, cat ? 0.07 : 0.074, c],
              [0.01, -0.22, 0, cat ? 0.07 : 0.074, -0.035, -0.4, 0.01, cat ? 0.056 : 0.066, c],
              [cat ? -0.08 : -0.09, cat ? -0.46 : -0.45, 0.02, cat ? 0.118 : 0.14, 0.07, cat ? 0.092 : 0.1, c],
            ],
            { cell: 0.06, soft: 0.05, paint },
          );
          if (limb.parent !== leg) solid(leg, limb.geometry, limb.userData.tint);
          for (const z of cat ? [-0.012, 0.052] : [-0.04, 0.02, 0.08])
            if (cat) tube(leg, tones.line, 0.008, [[-0.172, -0.425, z], [-0.199, -0.455, z], [-0.193, -0.5, z]], 4, 4);
            else sweep(leg, { c: ['#f0c79c', '#fffaf0'] }, [[-0.21, -0.45, z], [-0.285, -0.47, z], [-0.31, -0.52, z]], [0.024, 0.017, 0.002], 6, 2);
        } else {
          leg.position.x = (cat ? 0.098 : 0.234) * d;
          leg.position.z = cat ? 0.2 : 0.139;
          if (cat) {
            const up = baby ? 0.5 : 0.6;
            sculpt(leg, [[0.012 * d, up, -0.1, 0.085, 0, 0.2, 0, 0.068, c], [0, 0.2, 0, 0.068, 0, -0.1, 0.01, 0.056, c], [0, -0.135, 0.06, 0.088, 0.068, 0.12, c]], { cell: 0.045, soft: 0.05, paint });
            for (const toe of [-0.03, 0.03]) tube(leg, tones.line, 0.0065, [[toe, -0.09, 0.158], [toe, -0.115, 0.178], [toe, -0.16, 0.175]], 4, 4);
          } else {
            paw ??= sculpt(leg, [[0, -0.1, 0.07, 0.155, 0.092, 0.17, c], [0, -0.02, 0, 0.12, 0.09, 0.12, c]], { cell: 0.055, soft: 0.05, paint });
            if (paw.parent !== leg) solid(leg, paw.geometry, paw.userData.tint);
            for (const toe of [-0.045, 0.045]) tube(leg, tones.line, 0.0085, [[toe, -0.06, 0.215], [toe, -0.09, 0.24], [toe, -0.14, 0.235]], 4, 4);
          }
        }
      }
      if (baby && !cat) {
        // Tiny forepaws resting on the tummy.
        sculpt(body, [[d * 0.17, 0.72, 0.08, 0.075, d * 0.235, 0.52, 0.17, 0.06, c], [d * 0.235, 0.52, 0.17, 0.06, d * 0.15, 0.37, 0.29, 0.05, c], [d * 0.14, 0.355, 0.305, 0.06, 0.05, 0.055, tones.light]], { cell: 0.045, soft: 0.05, paint: coat(tones) });
      }
    }
    if (has('hatchling') || has('catFinery') || has('dragonStar') || has('catStar') || has('kittenGem')) {
      if (has('catStar')) spark(tail, 1.2, 1.2, 0.094, 0.13);
      else if (has('dragonStar')) spark(body, 1.11, 2.2, 0.018, 0.14);
      else spark(head, 0.738, 0.561, 0.261, 0.115);
      if (!has('kittenGem')) spark(head, -0.76, 0.52, 0.215, 0.12);
      if (has('catFinery')) spark(body, 1.328, 0.88, 0.177, 0.12);
    }
    if (has('shell'))
      for (const d of sides) {
        // Two halves of the painted shell, hollow and bright inside.
        const half = group(body, d * 0.72, 0.02, 0.16);
        half.rotation.set(0.12, -d * 0.35, d * 0.16);
        const tips = 7;
        for (let i = 0; i < tips; i++) {
          const a0 = -1.5 + (i / tips) * 3,
            a1 = -1.5 + ((i + 1) / tips) * 3;
          relief(half, { c: i % 2 ? (cat ? ['#a68fe8', '#e9dcff'] : ['#e08ccb', '#ffe2f3']) : cat ? ['#b7a3f0', '#f3ebff'] : ['#ea9fd6', '#fff0f8'], shine: 0.6 }, 0, 0, 0.06 * Math.cos((i / (tips - 1) - 0.5) * 2.4), [[Math.sin(a0) * 0.2, 0], [Math.sin(a0) * 0.23, 0.14], [Math.sin((a0 + a1) / 2) * 0.24, 0.19 + (i % 2) * 0.07], [Math.sin(a1) * 0.23, 0.14], [Math.sin(a1) * 0.2, 0]], 0.03, 0.012, 2);
        }
        oval(half, { c: cat ? ['#5fc3dc', '#c9f8ff'] : ['#4fb59d', '#bff2d2'] }, 0, 0.055, 0.05, 0.205, 0.022, 0.06, 10);
      }
  }
  batch(body, 'actor');
  const lean = shade.quaternion.clone(),
    upright = vec(0, 1, 0),
    across = vec(0, 0, 1);
  function update(
    t,
    { walk = 0, fly = false, rest = '', altitude = 0, inside = false, hop = 0, weight = 1, swim = 0, sip = 0, slope = 0 } = {},
  ) {
    const sleep = rest === 'sleep' ? weight : 0,
      sit = rest === 'sit' ? weight : sleep,
      stride = Math.sin(t * 10) * walk + swim * 0.55 * Math.sin(t * 7);
    const breath = Math.sin(t * 2.4);
    const scale = size * (inside ? 0.536 : 1) * (1 - 0.286 * sleep) * (1 - 0.649 * swim);
    body.scale.set(scale, scale * (1 + breath * 0.013 - 0.077 * sleep), scale);
    if (neckJoint)
      neckJoint.rotation.z =
        sleep * (cat ? 0.713 : 0.914) + (sit - sleep) * 0.144 + breath * 0.017 + sip * (0.213 + breath * 0.046);
    body.position.y =
      altitude +
      hop +
      0.024 -
      (adult ? scale * (sit * 0.417 + sleep * 0.016) : 0) +
      Math.abs(stride) * 0.079 +
      (fly ? 0.119 * breath : 0);
    body.rotation.z =
      (has('egg') ? 0.216 : 0.043) * stride +
      (sleep * 0.024 - (adult ? 0.242 : 0.068) * (sit - sleep) + breath * 0.019 + swim * breath * 0.046);
    head.rotation.z = breath * 0.055 + (adult ? -0.312 * sleep : 0);
    head.rotation.x = -0.139 + sleep * 0.174 + Math.sin(t * 1.7) * 0.042 + sip * 0.139;
    if (tail) tail.rotation.y = Math.sin(t * 1.94) * 0.227;
    for (const { leg, phase, d } of legs) {
      leg.rotation.x = stride * phase * 0.65;
      leg.rotation.z = adult ? -d * 1.278 * sleep + (sit - sleep) * (d === 1 ? -1.41 : 0.238) : 0;
    }
    for (const { joint, d } of joints) {
      if (!cat && adult) {
        const wave = Math.sin(t * (fly ? 10 : 2.7));
        // Fold toward the back inside the house, flap around the dragon's
        // spine when flying, and keep a small resting motion.
        joint.rotation.y = d * (inside ? -0.53 : -sit * 0.43 + wave * (fly ? 0.19 : 0.07));
        joint.rotation.x =
          -d * (sleep * 0.91 + (sit - sleep) * 0.46 + (1 - sit) * (fly ? wave * 0.62 : -0.09 + wave * 0.045));
      } else {
        joint.rotation.y =
          d *
          (sit * 0.81 + (1 - sit) * (inside ? 0.665 : 0.26 + Math.sin(t * (fly ? 10 : 2.7)) * (fly ? 0.85 : 0.18)));
        joint.rotation.z =
          d *
          (-sleep * 1.062 -
            (sit - sleep) * 0.489 +
            (1 - sit) * (fly ? 0.05 : baby ? -0.236 : -0.069) +
            Math.sin(t * (fly ? 10 : 2.7)) * (fly ? 0.502 : 0.053));
      }
    }
    for (const e of blink) e.scale.y = (t + 1.31) % 4.1 < 0.098 ? 0.09 : 1 - 0.942 * sleep;
    shadowMesh.material.opacity = (0.5 * (1 - sit) * (1 - swim)) / (1 + altitude + hop);
    shade.scale.setScalar(scale);
    // Undo the turn of the root, lean along the bridge, and clear its inlays.
    lean.setFromAxisAngle(across, slope);
    shade.quaternion.setFromAxisAngle(upright, -root.rotation.y).multiply(lean);
    shade.position.y = slope ? 0.04 : 0;
  }
  update(0);
  const mouth = (out) => head.localToWorld(out.set(0, -0.2, cat ? 0.456 : baby ? 0.51 : 0.6));
  return { root, update, mouth, canFly: has('fans') || has('sails'), egg: has('egg') };
}
