import { SphereGeometry, CatmullRomCurve3, Vector3 } from './three.js';
import { solid, box, cone, diamond, flat, glow, group, oval, pi, relief, ring, shadow, tube } from './shape.js';

import { left, width, back, front } from './places.js';
export { left, width, back, front };
export const step = 3.015,
  ground = 0.18;
export const inHome = (x, z) => x >= left && x <= left + width && z >= back && z <= front;
const pages = ['#cc8b9d', '#d5b47e', '#7f9ab7', '#a998bc', '#8eac9b'];
function room(g, space) {
  const w = width,
    h = step,
    d = front - back;
  box(g, space ? '#b8c2df' : '#d9c7b3', w / 2, h / 2, 0, w, h, 0.16, 0.09);
  box(g, space ? '#7b8db7' : '#9d94a1', 0, h / 2, d / 2, 0.16, h, d);
  box(g, space ? '#8e9ac5' : '#b59980', w / 2, -0.096, d / 2, w + 0.34, 0.19, d + 0.138, 0.079);
  for (let i = 0; i < 5; i++) box(g, '#e1d5c8', (i * w) / 5, 0.001, d / 2, 0.023, 0.01, d, 0.004);
  for (const [y, c] of [
    [h - 0.088, space ? '#8b9bc1' : '#bba594'],
    [0.108, space ? '#7786ab' : '#aa947e'],
  ]) {
    box(g, c, w / 2, y, 0.101, w, 0.162, 0.09);
    box(g, c, 0.084, y, d / 2, 0.09, 0.162, d);
  }
}
function feet(g, w, d, h = 0.215, c = '#79665f') {
  for (const x of [-w, w]) for (const z of [-d, d]) box(g, c, x, h / 2, z, 0.131, h, 0.135, 0.024);
}
function seat(g, space, big) {
  const c = big ? (space ? '#a5a9d0' : '#93b5a6') : space ? '#ba9bc8' : '#c69882';
  const w = big ? 2.295 : 1.12;
  feet(g, w * 0.387, 0.357, 0.297);
  box(g, big ? '#687087' : c, 0, 0.296, 0, w - 0.09, 0.288, 1.076, 0.129);
  box(g, c, 0, 0.804, -0.37, w - 0.141, 0.859, 0.395, 0.172).rotation.x = -0.094;
  for (const d of [-1, 1]) {
    box(g, c, d * (w / 2 - 0.117), 0.537, 0, 0.289, 0.728, 1.105, 0.134);
    if (big) {
      box(g, c, d * 0.448, 0.524, 0.167, 0.871, 0.313, 0.85, 0.132);
      const pillow = box(g, d === -1 ? '#e3b9a9' : '#e8d7a7', d * 0.574, 0.898, -0.048, 0.536, 0.473, 0.248, 0.114);
      pillow.rotation.set(-0.23, 0, d * -0.184);
    }
  }
  if (!big) box(g, c, 0, 0.52, 0.157, 0.812, 0.31, 0.854, 0.139);
}
function bed(g, space) {
  feet(g, 1, 0.378, 0.235, '#645e80');
  box(g, space ? '#778fb4' : '#8e766f', 0, 0.334, 0, 2.34, 0.386, 1.2, 0.112);
  box(g, space ? '#879bc0' : '#a08475', -1.076, 0.592, 0, 0.286, 1.031, 1.25, 0.125);
  box(g, '#f1e7e3', 0.101, 0.574, 0, 2.132, 0.286, 1.19, 0.116);
  box(g, '#fff8f0', -0.572, 0.761, 0, 0.57, 0.248, 0.861, 0.114);
  box(g, space ? '#a9b2db' : '#bda6ca', 0.581, 0.612, 0, 1.189, 0.324, 1.254, 0.114);
  for (const x of [0.22, 0.681]) box(g, '#eae1ea', x, 0.607, 0, 0.05, 0.359, 1.272, 0.023);
}
function table(g, space) {
  feet(g, 0.419, 0.207, 0.478, '#856c62');
  cone(g, space ? '#a3b6d3' : '#c3a68a', 0, 0.518, 0, 0.723, 0.704, 0.145, 32).scale.z = 0.693;
  oval(g, '#f0d9c6', 0, 0.592, 0, 0.531, 0.012, 0.334);
  for (const i of [0, 1])
    box(
      g,
      i ? '#bc8fa9' : '#e6d4b6',
      i * 0.068,
      0.64 + i * 0.084,
      0,
      i ? 0.335 : 0.482,
      0.085,
      0.267,
      0.021,
    ).rotation.y = i * 0.31;
}
function art(g, space, window) {
  if (window) {
    const r = space ? 0.175 : 0.044;
    box(g, '#65738c', 0, 0, 0, 0.845, 1.096, 0.112, r);
    box(g, space ? '#5b6899' : '#7893ad', 0, 0, 0.057, 0.772, 1.014, 0.079, r);
    oval(g, flat(space ? '#e8bed7' : '#f8dcaa'), 0.077, 0.252, 0.106, 0.132, 0.132, 0.019);
    box(g, '#7c829d', 0, -0.54, 0.072, 1.047, 0.091, 0.29);
  } else {
    box(g, '#a69898', 0, 0, 0, 0.916, 0.69, 0.101);
    box(g, '#f9e8d5', 0, 0, 0.056, 0.831, 0.603, 0.073);
    oval(g, '#edc783', 0.162, 0.127, 0.104, 0.106, 0.106, 0.013);
  }
  const y = window ? -0.436 : -0.204;
  relief(
    g,
    window ? (space ? '#9ba4d0' : '#b0bfbd') : space ? '#9c9cc7' : '#87a9a1',
    0,
    y,
    0.127,
    [
      [-0.343, 0],
      [-0.343, 0.062],
      [-0.101, window ? 0.437 : 0.287],
      [0.112, 0.101],
      [0.214, 0.182],
      [0.343, 0.047],
      [0.343, 0],
    ],
    0.023,
    0.006,
  );
  if (window) {
    box(g, '#d8e3ed', 0, 0, 0.155, 0.041, 0.998, 0.045, 0.014);
    box(g, '#d8e3ed', 0, 0, 0.151, 0.76, 0.042, 0.045, 0.013);
  }
}
function roof(g, space, has, h) {
  const w = width,
    d = front - back;
  if (space) {
    solid(
      g,
      new SphereGeometry(1, 36, 14, 0, pi * 2, 0, pi / 2),
      '#879abc',
      w / 2,
      h + 0.035,
      d * 0.427,
      w * 0.577,
      1.275,
      d * 0.563,
    );
    box(g, '#879abc', w / 2, h + 0.009, d * 0.499, w * 1.08, 0.167, d * 1.002, 0.08);
    const arc = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i * pi) / 24;
      arc.push([w / 2 + w * 0.557 * Math.cos(a), h + 1.137 * Math.sin(a), d * 0.5 + 0.933]);
    }
    tube(g, '#ccd9ef', 0.061, arc, 32);
    box(g, '#687ea7', w / 2, -0.087, d + 0.09, w + 0.563, 0.24, 0.22, 0.102);
    for (const x of has('beacon') ? [2.588, 5.749] : [2.588])
      box(g, flat('#a7ede8'), x, -0.071, d + 0.21, x < 4 ? 1.42 : 1.11, 0.105, 0.037);
    if (has('beacon')) {
      cone(g, '#b7d3ec', w / 2, h + 1.398, d / 2, 0.046, 0.068, 0.56);
      oval(g, flat('#f6da97'), w / 2, h + 1.736, d / 2, 0.135, 0.135, 0.135);
      glow(g, '#ffd28c', w / 2, h + 1.744, d / 2, 0.963, 0.79);
    }
  } else {
    for (const x of [0, w]) box(g, '#8191a5', x, h / 2, d, 0.244, h + 0.228, 0.229, 0.063);
    for (const x of [0.36, w / 2, w - 0.36]) {
      const mid = x === w / 2,
        rise = mid ? 1.473 : 1.014;
      const y = h + rise;
      const span = mid ? 1.905 : 1.589;
      const roof = group(g, x, h, d / 2);
      const peak = cone(roof, '#53678c', 0, rise / 2, 0, 0.015, 1.414, rise, 4);
      peak.rotation.y = pi / 4;
      roof.scale.set(span, 1, d / 2 + 0.081);
      box(g, '#3e5378', x, h, d / 2, span * 2, 0.126, d + 0.215, 0.046);
      tube(
        g,
        '#798bb2',
        0.043,
        [
          [x - span, h, d + 0.102],
          [x, y, d / 2 + 0.012],
          [x + span, h, d + 0.102],
        ],
        2,
      );
      if (has('flags') && x > 0.37) {
        cone(g, '#f4d89f', x, y + 0.19, d / 2, 0.027, 0.027, 0.491);
        relief(
          g,
          '#b38bc3',
          x,
          y + 0.414,
          d / 2,
          [
            [0, 0],
            [0.569, -0.11],
            [0, -0.284],
          ],
          0.034,
          0.012,
        );
      }
    }
  }
}

export function buildHome({ world, space, has, spots, animations }) {
  if (!has('room')) return null;
  const upper = has('upper');
  const floors = [group(world, left, ground, back, true)];
  shadow(world, left + width / 2, back + 1.956, 4.619, 2.348, 0.04);
  if (upper) floors.push(group(world, left, ground + step, back, true));
  floors.forEach((f) => room(f, space));
  const cap = group(world, left, ground, back, true);
  roof(cap, space, has, step * floors.length);
  const bedroom = upper ? 1 : 0;
  function item(id, slot, z, floor = 0, label = '', kind = id, height = 0, radius = 0.69) {
    const x = (width * slot) / 210;
    const g = group(floors[floor], x, 0, z);
    const spot = { id, kind, label, x: x + left, z: z + back, floor, y: ground + floor * step, height, radius };
    if (label) spots.push(spot);
    if (height) shadow(g, 0.11, 0.102, radius * 1.61, 0.949, 0.016);
    return { g, spot };
  }
  const rug = item('rug', 108, 2.333, 0, 'לנוח', 'sit', 0.039, 0.87).g;
  oval(rug, space ? '#c3b4da' : '#d9c79c', 0, 0.028, 0, 1.275, 0.026, 0.792, 28);
  for (const r of [1.205, 0.916]) ring(rug, '#efe2d0', 0, 0.057, 0, r, 0.024, 0.61, true);
  diamond(rug, '#eaebd8', 0, 0.054, 0, 0.313, 0.015, 0.188);
  if (has('bed')) bed(item('bed', upper ? 55 : 43, 1.091, bedroom, 'לישון', 'sleep', 0.802, 0.987).g, space);
  if (has('sofa')) seat(item('sofa', upper ? 52 : 153, 1.049, 0, 'לשבת', 'sit', 0.683, 0.978).g, space, true);
  if (has('chair'))
    seat(item('chair', upper ? 173 : 63, upper ? 1.087 : 2.349, 0, 'לשבת', 'sit', 0.687, 0.655).g, space, false);
  if (has('table')) table(item('table', upper ? 117 : 116, 2.325, 0, 'לשתות', 'drink', 0.6, 0.61).g, space);
  for (const [id, x, z, floor] of [
    ['lamp', upper ? 115 : 92, 1.176, bedroom],
    ['lampLow', 15, 2.452, 0],
  ]) {
    if (!has(id)) continue;
    const { g, spot } = item(id, x, z, floor, 'לכבות', 'lamp', 0.75, 0.368);
    oval(g, '#827587', 0, 0.073, 0, 0.211, 0.061, 0.211);
    cone(g, '#927f83', 0, 0.422, 0, 0.029, 0.034, 0.714, 10);
    cone(g, '#f3d799', 0, 0.856, 0, 0.183, 0.298, 0.334, 24);
    cone(g, '#eac689', 0, 0.698, 0, 0.309, 0.309, 0.037, 24);
    const light = glow(g, '#ffe58f', 0, 0.866, 0.173, 1.59, 0.81);
    animations.push(() => {
      light.visible = !spot.open;
      spot.label = spot.open ? 'להדליק' : 'לכבות';
    });
  }
  if (has('dresser')) {
    const { g, spot } = item('dresser', 151, 0.981, 1, 'לפתוח', 'drawer', 0.81, 0.552);
    feet(g, 0.398, 0.221, 0.159, '#756d75');
    box(g, space ? '#8495bc' : '#b99980', 0, 0.611, 0, 1.087, 1.013, 0.67);
    box(g, space ? '#95a9ce' : '#c9aa85', 0, 1.091, 0, 1.17, 0.15, 0.751);
    for (let i = 0; i < 3; i++) {
      const drawer = group(g, 0, 0.304 + i * 0.29, 0.313, true);
      box(drawer, space ? '#adb9d7' : '#e1c2a5', 0, 0, 0, 0.903, 0.244, 0.149);
      oval(drawer, '#6f7088', 0, 0, 0.081, 0.052, 0.052, 0.057);
      if (i === 2)
        animations.push(() => {
          drawer.position.z += ((spot.open ? 0.647 : 0.313) - drawer.position.z) * 0.17;
          spot.label = spot.open ? 'לסגור' : 'לפתוח';
        });
    }
  }
  if (has('shelf')) {
    const { g } = item('shelf', 188, 0.863, 1, 'לקרוא', 'read', 0.875, 0.47);
    box(g, space ? '#788bb4' : '#aa8f83', 0, 0.743, 0, 0.879, 1.48, 0.49);
    for (let j = 0; j < 3; j++) {
      box(g, '#c8d1dc', 0, 0.286 + 0.45 * j, 0.238, 0.74, 0.366, 0.055, 0.014);
      for (let i = 0; i < 5; i++) {
        const h = 0.278 - 0.021 * (i % 3);
        box(g, pages[i], (i - 2) * 0.136, 0.116 + j * 0.45 + h / 2, 0.333, 0.11, h, 0.142, 0.013);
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
    art(g, space, isWindow);
  }
  if (has('path')) trails(world, space);
  // The expanded rear lawn can put the whole house between the player
  // and the camera. Fade its batched meshes only when they obstruct her.
  let faded = false;
  function fade(behind) {
    if (behind === faded) return;
    faded = behind;
    for (const part of [...floors, cap])
      part.traverse((m) => {
        if (!m.isMesh || !m.material.vertexColors) return;
        m.material.transparent = behind;
        m.material.depthWrite = !behind;
        m.material.opacity = behind ? 0.16 : 1;
        m.material.needsUpdate = true;
      });
  }
  return { floors, cap, fade };
}

// Keep the English-4 reward. The original cream path now winds past the
// front door, branches towards the arch and reaches the two shores.
function trails(world, space) {
  const road = (coords, r) => {
    const pts = coords.map(([x, z]) => [x, 0, z]);
    for (const [fill, w, y] of [
      [space ? '#ae95bd' : '#a5af96', r + 0.108, 0.014],
      ['#dfd5c9', r, 0.031],
    ]) {
      const surface = tube(world, fill, w, pts, coords.length * 9, 10);
      surface.scale.y = 0.024;
      surface.position.y = y;
    }
    const path = new CatmullRomCurve3(pts.map((p) => new Vector3(...p)));
    const count = Math.floor(path.getLength() / 1.52);
    for (let i = 1; i < count; i++) {
      const p = path.getPointAt(i / count),
        v = path.getTangentAt(i / count);
      const d = Math.sin(i * 7.54) * r * 0.471;
      oval(
        world,
        i % 3 ? '#eee1cd' : '#d3c0b9',
        p.x + v.z * d,
        0.054,
        p.z - v.x * d,
        0.221,
        0.014,
        0.104,
        8,
      ).rotation.y = Math.atan2(-v.z, v.x);
    }
  };
  road(
    [
      [-20.6, 0],
      [-17.97, 0.34],
      [-14.29, -0.326],
      [-10.42, -1.469],
      [-7.1, 0.52],
      [-3.4, 2.438],
      [1.3, 2.866],
      [5.77, 1.69],
      [9.8, 1.407],
      [14.61, 0.11],
      [17.319, -0.381],
      [20.6, 0],
    ],
    0.624,
  );
  road(
    [
      [-7.1, 0.52],
      [-5.1, 4.83],
      [-0.2, 7.115],
      [5.952, 7.784],
      [11.6, 6.79],
      [14.61, 4.933],
      [14.61, 0.11],
    ],
    0.402,
  );
  road(
    [
      [14.61, 0.11],
      [13.1, -2.22],
      [13, -3.5],
      [12.75, -5.338],
      [8.27, -6.08],
      [3.77, -3.46],
      [1.3, 2.866],
    ],
    0.407,
  );
}
