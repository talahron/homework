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
    // ---- Eye: every layer is a thin sheet following the skin.
    const { x, y, w, h, turn } = eye;
    const seat = find([d * x, y, 1.4], [0, 0, -1]).point,
      socket = group(head, ...seat, true);
    blink.push(socket);
    const right = vec(Math.cos(turn), 0, -d * Math.sin(turn)),
      out = vec(d * Math.sin(turn), 0, Math.cos(turn));
    // Local (u, v): u runs to the outer corner, which sits a little higher.
    const place = (u, v, lift) => {
      const px = u * d,
        py = v + u * 0.2;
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
    const lash = '#5a2358',
      iris = w * (baby ? 0.66 : 0.62),
      look = -w * 0.06;
    sheet((px, py) => blend('#fffafd', '#d9b8e6', clamp(py / h, 0, 1)), 0, 0, w * 1.3, h * 1.6, 0.005, 0.8);
    sheet('#7a3a2c', look, h * 0.1, iris * 1.09, iris * 1.13, 0.011, 0.85);
    sheet((px, py) => blend('#ffdf83', '#d9772f', clamp(0.45 + py / h, 0, 1)), look, h * 0.1, iris * 0.95, iris, 0.017, 0.85);
    sheet('#34163f', look, h * 0.12, iris * 0.46, iris * 0.64, 0.023, 1, 16);
    sheet('#ffffff', look - iris * 0.34 * d, h * 0.42, iris * 0.28, iris * 0.28, 0.03, 1, 10);
    sheet('#fff3d8', look + iris * 0.36 * d, -h * 0.22, iris * 0.14, iris * 0.14, 0.03, 1, 8);
    // One tapering stroke along the upper lid ends in a lifted corner.
    const lid = [-1, -0.6, -0.1, 0.45, 0.85].map((k) => place(k * w, top(k * w) + 0.004, 0.012));
    lid.push(place(w * 1.12, h * 0.16, 0.014), place(w * 1.42, h * 0.5, 0.012));
    sweep(socket, lit(lash, 0.9), lid, [0.004, 0.013, 0.019, 0.021, 0.02, 0.014, 0.001], 6, 3);
    sweep(socket, lit(lash, 0.9), [place(w * 0.7, h * 0.72, 0.018), place(w * 1.0, h * 0.95, 0.026), place(w * 1.22, h * 1.32, 0.026)], [0.013, 0.009, 0.001], 5, 3);
    sweep(socket, lit('#a5508f', 0.7), [-0.85, -0.2, 0.5, 1.05].map((k) => place(k * w, low(k * w) - 0.003, 0.004)), [0.002, 0.006, 0.008, 0.002], 5, 3);
    // A fine arched brow stays on the face while blinking.
    const brow = [-0.5, 0.05, 0.65, 1.2].map((k, i) => {
      const q = place(k * w, h * [1.7, 1.92, 1.78, 1.3][i], 0.006);
      return [q[0] + seat[0], q[1] + seat[1], q[2] + seat[2]];
    });
    sweep(head, { c: '#a8488f', glow: 0.35 }, brow, [0.003, 0.009, 0.009, 0.001], 6, 3);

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
function eyes(head, cat, baby, blink) {
  const at = cat ? (baby ? [0.215, 0.02, 0.375] : [0.205, 0.03, 0.352]) : baby ? [0.222, 0.02, 0.385] : [0.215, 0.075, 0.335];
  const w = baby ? 0.148 : cat ? 0.138 : 0.13,
    h = baby ? 0.186 : cat ? 0.142 : 0.152;
  for (const d of sides) {
    const eye = group(head, d * at[0], at[1], at[2], true);
    blink.push(eye);
    eye.rotation.y = d * (baby ? 0.4 : 0.44);
    eye.rotation.z = d * (baby ? 0 : cat ? 0.16 : 0.1);
    oval(eye, lit(ink, 0.7), 0, 0.006, 0, w * 1.1, h * 1.08, 0.05, 16);
    // Honey irises glow from below, as if light passes through them.
    oval(eye, { c: cat ? ['#ffe88f', '#e08a2c'] : ['#ffe07f', '#e07a3a'], glow: 0.75 }, 0, -0.008, 0.028, w * 0.92, h * 0.92, 0.04, 16);
    oval(eye, lit('#fff3b4', 0.9), 0, -h * 0.55, 0.054, w * 0.42, h * 0.2, 0.016, 10);
    oval(eye, lit('#2a1c46', 1), 0, 0.012, 0.05, cat && !baby ? w * 0.36 : w * 0.56, h * (cat && !baby ? 0.72 : 0.62), 0.028, 14);
    oval(eye, lit('#ffffff'), -w * 0.3, h * 0.36, 0.082, w * 0.29, w * 0.31, 0.014, 10);
    oval(eye, lit('#ffffff'), w * 0.26, -h * 0.34, 0.082, w * 0.13, w * 0.13, 0.01, 8);
    // Lid line and lashes.
    const lash = cat ? '#4b4590' : '#7c3568';
    tube(eye, lit(lash, 0.55), 0.017, [[-w * 1.02, h * 0.22, 0.03], [-w * 0.5, h * 0.92, 0.05], [w * 0.5, h * 0.92, 0.05], [w * 1.05, h * 0.2, 0.03]], 10, 5);
    for (const [a, l] of baby ? [[0.35, 0.07]] : [[0.15, 0.085], [0.6, 0.075]]) {
      const x = d * w * (0.98 - a * 0.45),
        y = h * (0.3 + a * 0.72);
      sweep(eye, lit(lash, 0.55), [[x, y, 0.035], [x + d * l * 0.7, y + l * 0.35, 0.03], [x + d * l, y + l * 0.95, 0.02]], [0.016, 0.012, 0.002], 5, 2);
    }
    // Soft brow and blush sit on the face, so they stay while blinking.
    tube(head, blend(cat ? coats.cat.shade : coats.dragon.shade, ink, 0.15), 0.014, [[d * (at[0] - 0.1), at[1] + h + 0.075, at[2] + 0.005], [d * at[0], at[1] + h + 0.105, at[2] - 0.03], [d * (at[0] + 0.12), at[1] + h + 0.06, at[2] - 0.1]], 6, 5);
    const cheek = baby ? [0.35, -0.17, 0.3] : cat ? [0.33, -0.12, 0.29] : [0.3, -0.12, 0.31];
    oval(head, { c: cat ? '#ffabd0' : '#ff78ac', glow: 0.45 }, d * cheek[0], cheek[1], cheek[2], 0.1, 0.055, 0.045, 10).rotation.y = d * 0.72;
  }
}
function face(head, cat, baby, has, blink) {
  const tones = coats[cat ? 'cat' : 'dragon'],
    { body, belly, ear } = tones;
  const muzzle = (p) => (cat ? p[2] * 3.2 - 0.62 - Math.max(0, p[1] + 0.08) * 5.5 - Math.abs(p[0]) * 1.8 : baby ? (p[2] - 0.24) * 4 - Math.max(0, p[1] + 0.1) * 9 - Math.max(0, Math.abs(p[0]) - 0.18) * 4 : (-p[1] - 0.12) * 5 * (p[2] > 0.12 ? 1 : 0.4));
  const paint = coat(tones, (p) => muzzle(p));
  if (cat) {
    sculpt(
      head,
      baby
        ? [
            [0, 0.03, 0, 0.545, 0.455, 0.41, body],
            [-0.28, -0.15, 0.09, 0.25, 0.21, 0.25, body],
            [0.28, -0.15, 0.09, 0.25, 0.21, 0.25, body],
            [-0.075, -0.215, 0.35, 0.115, 0.085, 0.095, belly],
            [0.075, -0.215, 0.35, 0.115, 0.085, 0.095, belly],
            [0, -0.3, 0.26, 0.13, 0.09, 0.12, belly],
          ]
        : [
            [0, 0.03, 0, 0.5, 0.415, 0.39, body],
            [-0.3, -0.13, 0.08, 0.2, 0.17, 0.2, body],
            [0.3, -0.13, 0.08, 0.2, 0.17, 0.2, body],
            [0, -0.05, 0.3, 0.13, 0.17, 0.14, body],
            [-0.085, -0.165, 0.37, 0.125, 0.09, 0.105, belly],
            [0.085, -0.165, 0.37, 0.125, 0.09, 0.105, belly],
            [0, -0.265, 0.29, 0.12, 0.08, 0.1, belly],
          ],
      { cell: 0.058, paint },
    );
    for (const d of sides) {
      const e = group(head, d * (baby ? 0.33 : 0.315), baby ? 0.26 : 0.25, -0.02);
      e.rotation.set(0.08, d * 0.3, -d * (baby ? 0.3 : 0.24));
      const tall = baby ? 0.5 : 0.52;
      relief(e, { c: [body, blend(body, tones.light, 0.6)] }, 0, 0, 0, [[-0.215, -0.08], [-0.2, 0.2, 0.0, tall], [0.2, 0.2, 0.215, -0.08], [0, -0.14, -0.215, -0.08]], 0.09, 0.045, 5);
      relief(e, { c: ear, glow: 0.2 }, 0, 0.01, 0.085, [[-0.125, -0.02], [-0.11, 0.17, 0, tall * 0.76], [0.11, 0.17, 0.125, -0.02], [0, -0.06, -0.125, -0.02]], 0.02, 0.012, 4);
      // Fluff inside each ear and at the cheeks.
      for (const k of [-0.6, 0, 0.6]) leaf(e, { c: ['#fff6fb', '#ffffff'], glow: 0.3 }, [k * 0.09, -0.07, 0.1], [k * 0.17 - d * 0.02, 0.15 - Math.abs(k) * 0.05, 0.16], 0.036, { steps: 2 });
      if (!baby)
        for (const [y, l] of [[-0.1, 0.2], [-0.19, 0.18], [-0.26, 0.14]])
          leaf(head, { c: [body, tones.light] }, [d * 0.36, y, 0.06], [d * (0.4 + l), y - 0.07, 0.0], 0.06, { steps: 2, shape: 0.6 });
      for (let i = 0; i < 2; i++)
        tube(head, lit('#ffffff', 0.7), 0.0075, [[0.17 * d, (baby ? -0.2 : -0.15) - i * 0.045, 0.42], [0.4 * d, (baby ? -0.17 : -0.12) - i * 0.07, 0.42], [0.62 * d, (baby ? -0.13 : -0.075) - i * 0.12, 0.35]], 5, 4);
    }
    relief(head, { c: ['#d95f95', '#ff9fc4'], glow: 0.35 }, 0, baby ? -0.158 : -0.1, 0.452, [[-0.058, 0.012], [-0.03, 0.036, 0, 0.022], [0.03, 0.036, 0.058, 0.012], [0.02, -0.055, 0, -0.056], [-0.02, -0.055, -0.058, 0.012]], 0.02, 0.012, 4);
    // Forelock and brow marks.
    for (const [x, l, t] of baby ? [[-0.09, 0.2, -0.1], [0.0, 0.25, 0.02], [0.09, 0.2, 0.14]] : [[-0.08, 0.15, -0.05], [0, 0.19, 0], [0.08, 0.15, 0.05]])
      leaf(head, { c: ['#fff0fb', '#ffffff'], glow: 0.25 }, [x * 0.6, 0.35, 0.22], [x + t, 0.35 + l, 0.2], 0.055, { steps: 3, bow: [0, 0, 0.05] });
  } else {
    sculpt(
      head,
      baby
        ? [
            [0, 0.04, 0, 0.545, 0.46, 0.41, body],
            [-0.27, -0.15, 0.1, 0.25, 0.21, 0.25, body],
            [0.27, -0.15, 0.1, 0.25, 0.21, 0.25, body],
            [0, -0.205, 0.34, 0.255, 0.15, 0.175, belly],
          ]
        : [
            [0, 0.07, -0.02, 0.445, 0.4, 0.4, body],
            [-0.22, -0.09, 0.13, 0.2, 0.19, 0.22, body],
            [0.22, -0.09, 0.13, 0.2, 0.19, 0.22, body],
            [0, -0.125, 0.42, 0.215, 0.15, 0.25, body],
            [0, -0.1, 0.6, 0.175, 0.115, 0.125, body],
            [-0.09, -0.045, 0.64, 0.07, 0.055, 0.07, body],
            [0.09, -0.045, 0.64, 0.07, 0.055, 0.07, body],
          ],
      { cell: 0.058, paint },
    );
    for (const d of sides) {
      // Champagne horns with soft rings.
      const horn = baby
        ? [[d * 0.29, 0.34, -0.05], [d * 0.38, 0.5, -0.07], [d * 0.43, 0.65, -0.1], [d * 0.4, 0.79, -0.12]]
        : [[d * 0.24, 0.34, -0.09], [d * 0.33, 0.56, -0.16], [d * 0.35, 0.78, -0.29], [d * 0.44, 0.97, -0.4]];
      sweep(head, { c: ['#e9b98a', '#fff6dc'], shine: 0.4 }, horn, baby ? [0.1, 0.082, 0.052, 0.004] : [0.095, 0.075, 0.046, 0.003], 9, 4);
      // Petal ears: a pale sail inside a rosy rim.
      const fin = group(head, d * (baby ? 0.45 : 0.37), baby ? 0.07 : 0.1, -0.04);
      fin.rotation.set(0.1, d * 0.5, d * 0.12);
      const lobes = [[0.44, 0.27, 0.13], [0.47, 0.08, 0.13], [0.36, -0.1, 0.11]];
      for (const [x, y, w] of lobes) {
        leaf(fin, { c: [tones.shade, blend(body, tones.light, 0.4)] }, [0, 0.02, -0.015], [d * x, y, -0.03], w * 1.15, { steps: 4, shape: 1.2 });
        leaf(fin, { c: ear, glow: 0.25 }, [d * 0.04, 0.02, 0.015], [d * x * 0.88, y * 0.9 + 0.005, 0.02], w * 0.8, { steps: 4, shape: 1.2 });
      }
      if (has('earLines'))
        for (const [x, y] of lobes.slice(0, 2)) tube(fin, lit('#fff8e4', 0.7), 0.014, [[d * 0.07, 0.03, 0.055], [d * x * 0.5, y * 0.55 + 0.01, 0.07], [d * x * 0.82, y * 0.86, 0.045]], 6, 4);
      oval(head, lit('#8f3f78', 0.4), d * (baby ? 0.06 : 0.072), baby ? -0.155 : -0.035, baby ? 0.505 : 0.705, 0.022, 0.018, 0.014, 8);
    }
    if (has('tuft'))
      for (const [x, y, z, w] of [[-0.11, 0.7, -0.02, 0.09], [0, 0.82, -0.06, 0.11], [0.11, 0.7, -0.02, 0.09]])
        leaf(head, { c: ['#e069ae', '#ffd3ea'] }, [x * 0.4, 0.4, 0.06], [x, y, z], w, { steps: 4, bow: [0, 0, 0.09], cup: 0.4 });
  }
  eyes(head, cat, baby, blink);
  const mouth = cat ? (baby ? 0.442 : 0.452) : baby ? 0.512 : 0.705;
  const lip = cat ? (baby ? -0.232 : -0.18) : baby ? -0.25 : -0.155;
  const s = !cat && !baby ? 1.25 : 1;
  for (const d of sides) tube(head, lit('#7c3f78', 0.45), 0.0115, [[0, lip + 0.012, mouth], [d * 0.055 * s, lip - 0.028, mouth - 0.004], [d * 0.12 * s, lip + 0.006, mouth - 0.04 * s]], 7, 5);
  if (has('kittenGem') || has('catFinery') || has('catStar') || has('dragonStar') || has('hatchling')) {
    const y = baby ? 0.3 : cat ? 0.27 : 0.32,
      z = baby ? 0.345 : cat ? 0.33 : 0.3,
      k = baby ? 0.062 : 0.078;
    const gem = group(head, 0, y, z);
    gem.rotation.x = -0.5;
    diamond(gem, { c: gold, shine: 1 }, 0, 0, 0, k * 1.3, k * 1.85, 0.035);
    diamond(gem, { c: ['#ffbe4f', '#fff8d0'], glow: 0.5, shine: 1 }, 0, 0, 0.018, k * 0.85, k * 1.3, 0.04);
    if (!baby) halo(gem, '#ffd77a', 0, 0, 0.1, 0.5, 0.2);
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
      ? group(g, d * (adult ? 0.258 : 0.187), adult ? 0.88 : baby ? 0.624 : 0.67, -0.17, true)
      : group(g, bud ? 0.08 : 0.06, 0.92, -d * 0.18, true);
    joints.push({ joint, d });
    const k = has('shortFeathers') ? 0.61 : has('foldedFans') ? 0.72 : bud ? 0.64 : baby ? 0.595 : 1;
    joint.scale.set(k * (cat && adult && d === -1 ? 1.29 : 1), k, k);
    const wing = group(joint);
    wing.rotation.y = cat || baby ? (d < 0 ? pi : 0) : d * 0.78;
    if (!cat && baby) wing.scale.setScalar(1.15);
    if (cat) {
      // Three overlapping rows: long pale-tipped flight feathers, then two
      // rows of coverts on both faces, then a downy shoulder.
      const row = (n, from, sweepBy, long, less, w, z, c) => {
        for (let i = n - 1; i >= 0; i--) {
          const a = from - i * sweepBy,
            l = long - i * less;
          leaf(wing, { c, glow: 0.24 }, [0.03 + i * 0.025, 0.02 - i * 0.012, z], [Math.cos(a) * l, Math.sin(a) * l, z * 0.6], w * (1 - i * 0.035), {
            steps: 5,
            shape: 1.5,
            cup: 0.12,
            bow: [-0.05, 0.13, 0],
          });
        }
      };
      row(8, 0.93, 0.17, 1.98, 0.13, 0.155, 0, ['#7f86e0', '#ffe3f7']);
      for (const z of [-0.035, 0.035]) {
        row(7, 0.95, 0.19, 1.36, 0.1, 0.13, z, ['#8f9bee', '#dfe6ff']);
        row(6, 0.98, 0.22, 0.86, 0.07, 0.115, z * 1.8, ['#a9b6f8', '#ffffff']);
      }
      oval(wing, { c: [coats.cat.body, coats.cat.light] }, 0.09, 0.05, 0, 0.17, 0.15, 0.1, 12);
      if (!baby)
        for (const z of [-0.055, 0.055])
          for (const [a, l] of [[0.93, 1.5], [0.76, 1.42], [0.59, 1.3]]) tube(wing, lit('#fff8ff', 0.6), 0.011, [[0.1, 0.1, z], [Math.cos(a) * l * 0.55 - 0.03, Math.sin(a) * l * 0.55 + 0.09, z], [Math.cos(a) * l, Math.sin(a) * l + 0.03, z * 0.5]], 6, 4);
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
    tail = group(body, adult ? 0.62 : 0.231, adult ? (cat ? 0.6 : 0.66) : 0.335, adult ? -0.05 : -0.21, true);
    const path = [
      [0, 0, 0],
      [0.45, -0.08, -0.06],
      [0.812, -0.012, -0.08],
      [1.007, 0.25, -0.05],
      [0.929, 0.47, 0.016],
      [0.726, 0.45, 0.083],
    ];
    sweep(tail, fur, path, baby ? [0.115, 0.095, 0.078, 0.074, 0.074, 0.03] : cat ? [0.17, 0.125, 0.115, 0.11, 0.1, 0.04] : [0.19, 0.125, 0.092, 0.07, 0.05, 0.02], 12, 5);
    if (cat) {
      // A pale rose brush.
      sweep(tail, ['#ff9fce', '#fff0fa'], [[1.01, 0.33, -0.03], [0.95, 0.47, 0.016], [0.8, 0.52, 0.06], [0.62, 0.42, 0.1]], baby ? [0.078, 0.098, 0.09, 0.004] : [0.112, 0.138, 0.12, 0.004], 10, 4);
      for (const [x, y] of [[0.62, 0.33], [0.55, 0.45], [0.66, 0.24]]) leaf(tail, { c: ['#ffc4e2', '#ffffff'] }, [0.82, 0.48, 0.07], [x, y, 0.12], 0.07, { steps: 3 });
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
              [-0.4, 0.72, 0, 0.36, 0.36, 0.31, c],
              [0.04, 0.68, 0, 0.5, 0.29, 0.3, c],
              [0.46, 0.7, 0, 0.36, 0.34, 0.31, c],
              [-0.42, 0.55, 0.17, 0.18, 0.25, 0.14, c],
              [-0.42, 0.55, -0.17, 0.18, 0.25, 0.14, c],
              [0.5, 0.55, 0.18, 0.25, 0.3, 0.16, c],
              [0.5, 0.55, -0.18, 0.25, 0.3, 0.16, c],
              [0.45, 0.7, 0, 0.24, 0.72, 0.62, -0.05, 0.15, c],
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
            [-0.42, 0.72, 0],
            [-0.56, 0.93, 0.05],
            [-0.588, 1.19, 0.072],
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
      const r = cat ? [0.33, 0.25, 0.21] : [0.31, 0.225, 0.165, 0.135, 0.13];
      sculpt(
        arch,
        neck.slice(1).map((p, i) => [...neck[i], r[i], ...p, r[i + 1], c]),
        {
          cell: 0.07,
          soft: 0.07,
          // A pale throat runs from the chin to the chest.
          paint: coat(tones, (p, n) => (cat ? n.z * 1.6 - 0.9 - n.y : -n.x * 1.7 + n.z * 0.9 - 0.95)),
        },
      );
      if (cat) {
        // A proud ruff of soft fur.
        for (let i = 0; i < 9; i++) {
          const a = (i / 8 - 0.5) * 2.5 - 0.35,
            l = 0.27 - Math.abs(i - 4) * 0.018;
          leaf(arch, { c: ['#ffffff', '#ffe0f2'], glow: 0.2 }, [-0.57 + Math.sin(a) * 0.14, 1.02, 0.07 + Math.cos(a) * 0.17], [-0.57 + Math.sin(a) * 0.3, 1.02 - l, 0.07 + Math.cos(a) * 0.33], 0.085, { steps: 3, face: [Math.sin(a), 0.2, Math.cos(a)], bow: [Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05] });
        }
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
      head.position.y += cat ? 0.115 : 0.06;
      head.rotation.y = cat ? -0.15 : -0.5;
      if (!cat) head.scale.setScalar(1.22);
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
          // Curved flank stripes, tapered like brush strokes.
          const x = -0.2 + i * 0.215;
          for (const z of sides) sweep(body, { c: ['#f0dcff', '#ffffff'], glow: 0.35 }, [[x, 0.985 - Math.abs(i - 1.5) * 0.008, z * 0.1], [x + 0.045, 0.85, z * 0.272], [x + 0.12, 0.68, z * 0.318]], [0.004, 0.024, 0.003], 5, 4);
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
              [0, 0.33, 0, 0.36, 0.33, 0.33, c],
              [0, 0.62, 0.0, 0.27, 0.32, 0.25, c],
              [-0.2, 0.2, 0.08, 0.2, 0.19, 0.21, c],
              [0.2, 0.2, 0.08, 0.2, 0.19, 0.21, c],
              [0, 0.75, 0, 0.21, 0, 1.12, 0.06, 0.17, c],
            ]
          : [
              [0, 0.32, 0, 0.31, 0.3, 0.31, c],
              [0, 0.62, 0.01, 0.225, 0.3, 0.215, c],
              [-0.2, 0.22, 0.07, 0.165, 0.2, 0.22, c],
              [0.2, 0.22, 0.07, 0.165, 0.2, 0.22, c],
              [0, 0.78, 0, 0.165, 0, 1.2, 0.04, 0.115, c],
            ],
        { cell: 0.062, soft: 0.1, paint: coat(tones, (p, n) => n.z * 1.8 - 0.75 - Math.abs(p[0]) * 3.2 - Math.max(0, p[1] - 0.85) * 5) },
      );
      head.position.set(0, cat ? 1.254 : 1.335, 0.108);
      if (cat) head.scale.set(0.927, 0.934, 0.955);
      if (has('bellyLines'))
        for (let i = 0; i < 3; i++) {
          const y = 0.62 - i * 0.13,
            z = [0.236, 0.262, 0.302][i],
            w = [0.09, 0.1, 0.1][i];
          tube(body, { c: '#ff9ccb', glow: 0.3 }, 0.015, [[-w, y, z - 0.055], [0, y + 0.03, z], [w, y, z - 0.055]], 7, 5);
        }
      if (cat) for (const [x, l] of [[-0.09, 0.17], [0, 0.22], [0.09, 0.17]]) leaf(body, { c: ['#ffffff', '#ffe6f4'], glow: 0.2 }, [x * 0.6, 0.86, 0.21], [x, 0.86 - l, 0.31], 0.065, { steps: 3 });
    } else {
      sculpt(
        body,
        [
          [0, 0.4, -0.03, 0.4, 0.38, 0.37, c],
          [0, 0.68, 0.02, 0.29, 0.32, 0.28, c],
          [-0.27, 0.27, 0.05, 0.2, 0.24, 0.25, c],
          [0.27, 0.27, 0.05, 0.2, 0.24, 0.25, c],
          [-0.13, 0.62, 0.17, 0.1, -0.14, 0.1, 0.24, 0.085, c],
          [0.13, 0.62, 0.17, 0.1, 0.14, 0.1, 0.24, 0.085, c],
        ],
        { cell: 0.062, soft: 0.09, paint: coat(tones, (p, n) => n.z * 1.8 - 0.8 - Math.abs(p[0]) * 3.6 - Math.max(0, 0.36 - p[1]) * 4) },
      );
      for (let i = 0; i < 7; i++) {
        const a = (i / 6 - 0.5) * 1.7;
        leaf(body, { c: ['#ffffff', '#ffe0f2'], glow: 0.2 }, [Math.sin(a) * 0.13, 0.86, 0.02 + Math.cos(a) * 0.2], [Math.sin(a) * 0.25, 0.62 + Math.abs(i - 3) * 0.02, 0.02 + Math.cos(a) * 0.36], 0.085, { steps: 3, face: [Math.sin(a), 0.2, Math.cos(a)] });
      }
      head.position.set(0, 1.155, 0.139);
    }
    if (cat) face(head, true, baby, has, blink);
    else dragonFace(head, baby, has, blink);
    if (has('collar') || has('catFinery')) {
      const x = adult ? -0.57 : 0,
        y = adult ? 1.0 : 0.86,
        z = adult ? 0.075 : 0.05,
        r = adult ? 0.292 : 0.285,
        neck = adult ? neckJoint.children[0] : body;
      ring(neck, { c: ['#5b3fb0', '#a98af0'], shine: 0.4 }, x, y, z, r, 0.042, 1, true, 8, 26);
      for (let i = -3; i <= 3; i++) if (i) oval(neck, { c: gold, shine: 1 }, x + Math.sin(i * 0.36) * (r + 0.038), y, z + Math.cos(i * 0.36) * (r + 0.038), 0.024, 0.024, 0.024, 6);
      const pendant = group(neck, x, y - 0.1, z + r + 0.05);
      diamond(pendant, { c: gold, shine: 1 }, 0, 0, 0, 0.1, 0.14, 0.04);
      diamond(pendant, { c: ['#ffbe4f', '#fff8d0'], glow: 0.5, shine: 1 }, 0, 0, 0.022, 0.064, 0.095, 0.04);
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
        const paint = coat(tones);
        if (adult) {
          limb ??= sculpt(
            leg,
            [
              [0, 0, 0, cat ? 0.13 : 0.085, 0.01, -0.22, 0, cat ? 0.09 : 0.074, c],
              [0.01, -0.22, 0, cat ? 0.09 : 0.074, -0.035, -0.4, 0.01, cat ? 0.08 : 0.066, c],
              [-0.09, -0.45, 0.02, cat ? 0.155 : 0.14, cat ? 0.085 : 0.07, cat ? 0.125 : 0.1, cat ? blend(c, tones.light, 0.6) : c],
            ],
            { cell: 0.06, soft: 0.05, paint },
          );
          if (limb.parent !== leg) solid(leg, limb.geometry, limb.userData.tint);
          for (const z of cat ? [-0.055, 0.02, 0.095] : [-0.04, 0.02, 0.08])
            if (cat) tube(leg, tones.line, 0.008, [[-0.215, -0.42, z], [-0.245, -0.455, z], [-0.235, -0.5, z]], 4, 4);
            else sweep(leg, { c: ['#f0c79c', '#fffaf0'] }, [[-0.21, -0.45, z], [-0.285, -0.47, z], [-0.31, -0.52, z]], [0.024, 0.017, 0.002], 6, 2);
        } else {
          if (baby) {
            leg.position.x = (cat ? 0.179 : 0.234) * d;
            leg.position.z = cat ? 0.278 : 0.139;
          }
          const foot = baby && cat ? blend(c, tones.light, 0.65) : cat ? blend(c, tones.light, 0.6) : c;
          if (baby && cat) {
            sculpt(leg, [[0, 0.34, -0.08, 0.1, -0.012 * d, 0.1, 0.0, 0.082, c], [-0.012 * d, 0.1, 0, 0.082, 0, -0.1, 0.03, 0.076, c], [0, -0.12, 0.09, 0.115, 0.08, 0.145, foot]], { cell: 0.055, soft: 0.05, paint });
          } else {
            paw ??= sculpt(leg, [[0, -0.1, 0.07, baby ? 0.155 : 0.17, 0.092, 0.17, foot], [0, -0.02, 0, 0.12, 0.09, 0.12, c]], { cell: 0.055, soft: 0.05, paint });
            if (paw.parent !== leg) solid(leg, paw.geometry, paw.userData.tint);
          }
          for (const toe of [-0.045, 0.045]) tube(leg, tones.line, 0.0085, [[toe, -0.06, baby ? 0.215 : 0.225], [toe, -0.09, baby ? 0.24 : 0.25], [toe, -0.14, baby ? 0.235 : 0.245]], 4, 4);
        }
      }
      if (baby && !cat) {
        // Tiny forepaws resting on the tummy.
        sculpt(body, [[d * 0.17, 0.72, 0.08, 0.075, d * 0.235, 0.52, 0.17, 0.06, c], [d * 0.235, 0.52, 0.17, 0.06, d * 0.15, 0.37, 0.29, 0.05, c], [d * 0.14, 0.355, 0.305, 0.06, 0.05, 0.055, tones.light]], { cell: 0.045, soft: 0.05, paint: coat(tones) });
      }
    }
    if (has('hatchling') || has('catFinery') || has('dragonStar') || has('catStar') || has('kittenGem')) {
      if (has('catStar')) spark(tail, 0.978, 0.72, 0.094, 0.13);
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
