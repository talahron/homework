import { gardenSites } from './places.js';
import {
  blend,
  clock,
  cone,
  dice,
  dusk,
  flat,
  group,
  halo,
  lathe,
  leaf,
  lit,
  oval,
  pi,
  prism,
  relief,
  rgb,
  ring,
  rock,
  shades,
  share,
  solid,
  spark,
  sweep,
  tau,
  tube,
} from './shape.js';
import { seasonTree } from './trees.js';
import { flowerColor } from './catalog.js';
import { CircleGeometry, BufferGeometry, Float32BufferAttribute, ShaderMaterial, CatmullRomCurve3, Vector3 } from './three.js';

// Each bed has its own kind of bloom; colour still identifies the source.
export const kinds = { bloom: 'daisy', rose: 'rose', violet: 'bell', tall: 'star' };
export const kindOf = (id) => kinds[id] ?? (Number(id.slice(6)) % 2 ? 'tulip' : 'daisy');
const green = ['#3f9a7c', '#a5e39a'];
const wind = 0.16;
// Pastel sources are painted a little richer, so they hold up in warm light.
function vivid(c, k = 0.55) {
  const v = rgb(c),
    grey = (v[0] + v[1] + v[2]) / 3;
  return v.map((x) => Math.max(0, Math.min(1, x + (x - grey) * k)));
}
function petal(g, c, from, to, w, options) {
  return leaf(g, { c: [blend(vivid(c, 0.9), '#b0307a', 0.14), blend(vivid(c), '#ffffff', 0.12)], sway: wind, glow: 0.22 }, from, to, w, { steps: 3, cup: 0.3, single: true, ...options });
}
// A flower head facing the player, about 0.6 across.
export function head(g, c, kind) {
  const deep = blend(c, '#8a3f9a', 0.3);
  if (kind === 'rose') {
    // Three whorls of overlapping petals around a bud.
    for (const [n, r, lift, w, k] of [[6, 0.31, -0.02, 0.17, 0], [5, 0.22, 0.06, 0.14, 0.12], [4, 0.13, 0.12, 0.11, 0.24]])
      for (let i = 0; i < n; i++) {
        const a = ((i + k * 3) / n) * tau;
        const p = [Math.sin(a) * r, Math.cos(a) * r, lift + 0.05];
        petal(g, blend(c, deep, k), [0, 0, lift - 0.05], p, w, { shape: 1.7, blunt: 0.45, cup: 0.5 });
      }
    oval(g, { c: [deep, c], sway: wind }, 0, 0, 0.14, 0.075, 0.075, 0.07, 8);
  } else if (kind === 'bell') {
    // A spray of small bells, darkest at the top.
    for (const [x, y, s, t] of [[0, 0.22, 0.62, 0.2], [-0.17, 0.08, 0.8, 0.1], [0.17, 0.06, 0.8, 0.1], [-0.05, -0.13, 1, 0], [0.24, -0.17, 0.72, 0]]) {
      const b = group(g, x, y, 0.06);
      b.rotation.x = 0.35;
      b.rotation.z = -x * 1.2;
      lathe(b, { c: [blend(blend(c, deep, t), '#ffffff', 0.35), blend(c, deep, 0.25 + t)], sway: wind, glow: 0.2 }, [[0.165 * s, -0.2 * s], [0.115 * s, -0.12 * s], [0.105 * s, 0.0], [0.06 * s, 0.09 * s], [0, 0.11 * s]], 8);
      oval(b, lit('#ffe59c', 0.7), 0, -0.18 * s, 0, 0.035, 0.045, 0.035, 6);
    }
  } else if (kind === 'tulip') {
    for (const [n, r, w, t] of [[3, 0.12, 0.17, 0.12], [3, 0.17, 0.18, 0]])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * tau + (t ? 0 : pi / 3) + 0.5;
        petal(g, blend(c, deep, t), [Math.sin(a) * 0.03, -0.24, Math.cos(a) * 0.03], [Math.sin(a) * r, 0.3, Math.cos(a) * r], w, {
          face: [Math.sin(a), 0, Math.cos(a)],
          bow: [Math.sin(a) * 0.13, 0, Math.cos(a) * 0.13],
          shape: 0.85,
          single: false,
        });
      }
  } else {
    const n = kind === 'star' ? 6 : 8,
      r = kind === 'star' ? 0.4 : 0.32;
    if (kind === 'star')
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * tau;
        petal(g, blend(c, deep, 0.35), [0, 0, 0], [Math.sin(a) * 0.29, Math.cos(a) * 0.29, 0.03], 0.09);
      }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * tau;
      petal(g, c, [0, 0, 0.03], [Math.sin(a) * r, Math.cos(a) * r, 0.06], kind === 'star' ? 0.13 : 0.1, { shape: kind === 'star' ? 0.9 : 1.6, blunt: kind === 'star' ? 0 : 0.3 });
    }
    oval(g, { c: ['#f09a3e', '#ffe58e'], sway: wind, glow: 0.35 }, 0, 0, 0.09, 0.115, 0.115, 0.075, 10);
    if (kind === 'star')
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.5) / 6) * tau;
        oval(g, lit('#fff3b8', 0.8), Math.sin(a) * 0.14, Math.cos(a) * 0.14, 0.16, 0.022, 0.022, 0.022, 5);
      }
  }
}
// One portable flower: stem, two leaves and a bloom. Also used for gifts.
export function flower(g, c, kind = 'daisy') {
  tube(g, { c: green, sway: wind }, 0.032, [[0, 0, 0], [-0.03, 0.36, 0], [0.05, 0.74, 0]], 5, 5);
  for (const d of [-1, 1])
    leaf(g, { c: green, sway: wind }, [0, 0.1 + d * 0.04, 0], [d * 0.36, 0.42 + d * 0.05, 0.07], 0.095, { bow: [0, 0.07, 0], steps: 3, face: [0, 0.6, 0.8], single: true });
  const top = group(g, 0.05, kind === 'bell' ? 0.74 : 0.79, 0);
  top.rotation.x = kind === 'tulip' ? 0.05 : -0.36;
  head(top, c, kind);
}
// The planted version is a small bed around the same flower, so it reads from
// the wide view: a leafy base, two younger blooms and a bud.
function bed(g, c, kind, seed) {
  const random = dice(seed);
  const main = group(g);
  main.scale.setScalar(1.42);
  flower(main, c, kind);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * tau + random() * 0.4,
      r = 0.4 + random() * 0.24;
    leaf(g, { c: i % 2 ? green : ['#58ad84', '#cdf0a2'], sway: wind }, [Math.cos(a) * 0.06, 0, Math.sin(a) * 0.05], [Math.cos(a) * r, 0.22 + random() * 0.2, Math.sin(a) * r * 0.7], 0.1, { bow: [0, 0.12, 0], face: [0, 1, 0.4], steps: 2, single: true });
  }
  for (const [x, z, s, lean] of [[-0.45, 0.16, 0.72, 0.16], [0.46, 0.2, 0.6, -0.2]]) {
    const small = group(g, x, 0, z);
    small.scale.setScalar(s);
    small.rotation.z = lean;
    flower(small, blend(c, '#ffffff', 0.2), kind);
  }
}
const pine = {
  advanced: [['#2f7f74', '#7fcf9a'], ['#37907a', '#a5e39c'], ['#46a184', '#d2f3a8']],
  beginner: [['#5a49b4', '#a78cf0'], ['#6a55c4', '#c1a2fb'], ['#7a66d4', '#b8ecff']],
};
function fir(g, space, seed) {
  const random = dice(seed),
    tones = pine[space ? 'beginner' : 'advanced'];
  lathe(g, space ? ['#6b559f', '#a68fd0'] : ['#8a5f5a', '#c99a80'], [[0.34, -0.02], [0.2, 0.1], [0.16, 0.9]], 8);
  for (let k = 0; k < 4; k++) {
    // Drooping boughs: the rim of each tier dips between its tips.
    const n = 9 + ((k + 1) % 2),
      r = 1.24 - k * 0.27,
      y = 0.52 + k * 0.62,
      h = 1.16 - k * 0.08;
    const pos = [],
      tone = [],
      turn = random() * tau;
    const c = tones[Math.min(2, Math.floor(k * 0.8))];
    for (let i = 0; i < n * 2; i++) {
      const at = (j) => {
        const a = turn + (j / (n * 2)) * tau,
          tip = j % 2 === 0;
        return [Math.sin(a) * r * (tip ? 1 : 0.73), y + (tip ? -0.13 : 0.1), Math.cos(a) * r * (tip ? 1 : 0.73)];
      };
      const a = at(i),
        b = at(i + 1);
      for (const [p, t] of [[a, i % 2], [b, (i + 1) % 2], [[0, y + h, 0], 2]]) {
        pos.push(...p);
        tone.push(...(t === 2 ? blend(c[1], c[0], 0.35) : rgb(c[t ? 0 : 1])));
      }
      for (const [p, t] of [[b, 0], [a, 0], [[0, y + 0.24, 0], 0]]) {
        pos.push(...p);
        tone.push(...blend(c[t], '#2a2466', 0.35));
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    geo.userData.tones = tone;
    solid(g, geo, { c: '#ffffff', plain: true, sway: 0.035, glow: 0.1 });
  }
  for (const [a, y, r, c] of [
    [-0.7, 0.62, 1.12, '#ffd77a'],
    [0.5, 1.2, 0.94, '#ffd77a'],
    [0.1, 0.5, 1.2, '#fff6ea'],
  ]) {
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    oval(g, { c: [blend(c, '#d9824f', 0.4), c], shine: 0.8, glow: 0.35, sway: 0.035 }, x, y - 0.14, z, 0.13, 0.13, 0.13, 10);
    halo(g, c, x, y - 0.14, z + 0.1, 0.6, 0.35);
  }
}
function crystals(g, c) {
  const base = blend(c, '#4a35a8', 0.5),
    top = blend(c, '#ffffff', 0.32);
  const gem = (x, z, dx, h, r, dz = 0.06) => prism(g, { c: [base, top], glow: 0.25, shine: 0.45 }, [x, -0.03, z], [x + dx, h, z + dz], r);
  gem(0.2, 0, 0.2, 1.62, 0.27);
  gem(-0.24, 0.04, -0.2, 1.06, 0.22);
  gem(-0.02, 0.24, 0.02, 0.62, 0.15, 0.18);
  gem(0.55, 0.12, 0.26, 0.58, 0.13, 0.12);
  gem(-0.56, 0.1, -0.24, 0.42, 0.11, 0.12);
  for (const [x, z, s] of [[0.42, 0.3, 0.12], [-0.34, 0.33, 0.1], [0.72, -0.05, 0.09]]) rock(g, [base, blend(c, '#ffffff', 0.2)], x, 0.03, z, s * 1.3, s, s, 2, 0);
  spark(g, 0.62, 1.56, 0.1, 0.17);
  halo(g, c, 0.12, 0.8, -0.3, 2.9, 0.34);
  
}
export function mushroom(g, space, d) {
  const x = 0.3 * d,
    y = d > 0 ? 0.74 : 0.47,
    r = d > 0 ? 0.52 : 0.42;
  const c = space ? (d > 0 ? ['#3fa9cf', '#a5f0f2'] : ['#8a63dc', '#d9bcff']) : d > 0 ? ['#e39a4c', '#ffdc92'] : ['#e0618d', '#ffaec4'];
  lathe(g, ['#d9b9d8', '#fff7f2'], [[0.15, -0.02], [0.125, 0.08], [0.085, y * 0.6], [0.1, y]], 10, x, 0, 0);
  // Gills under a domed cap with a rolled rim.
  lathe(g, { c: ['#f6dff0', '#c99fc4'], glow: space ? 0.45 : 0.15 }, [[0.08, y + 0.02], [r * 0.93, y - 0.045]], 16, x, 0, 0);
  lathe(g, { c, shine: 0.55, glow: space ? 0.22 : 0.06 }, [[r * 0.93, y - 0.05], [r, y + 0.0], [r * 0.95, y + 0.1], [r * 0.72, y + 0.25], [r * 0.38, y + 0.345], [0, y + 0.375]], 18, x, 0, 0);
  const spots = d > 0 ? [[0.35, 0.62, 0.075], [-0.5, 0.75, 0.06], [0.05, 0.25, 0.055], [1.1, 0.7, 0.05]] : [[0.1, 0.6, 0.075], [-0.9, 0.7, 0.05], [0.95, 0.74, 0.045]];
  for (const [a, f, s] of spots) {
    const rr = r * f,
      h = y + 0.375 - 0.33 * f ** 2.3;
    oval(g, lit('#fff8e6', 0.5), x + Math.sin(a) * rr, h + 0.005, Math.cos(a) * rr, s, s * 0.5, s, 8);
  }
  if (space) halo(g, c[1], x, y, 0.4, 1.5, 0.3);
}
function butterfly(g, space, animations, spot) {
  const c = space ? ['#7f63e6', '#dcc4ff'] : ['#f08a5a', '#ffd9a0'],
    edge = space ? ['#4b3bb0', '#7a68dc'] : ['#a34d6e', '#d9785f'];
  for (const d of [-1, 1]) {
    const side = group(g, 0, 0, 0, true);
    for (const [k, tone, z] of [[1.12, edge, 0], [0.94, c, 0.018]]) {
      relief(side, { c: tone, glow: 0.35 }, 0.02 * d, 0.02, z, [[0, 0], [d * 0.12 * k, 0.5 * k, d * 0.52 * k, 0.46 * k], [d * 0.7 * k, 0.3 * k, d * 0.42 * k, 0.06 * k], [d * 0.2 * k, -0.02, 0, 0]], 0.03, 0.01, 5);
      relief(side, { c: [tone[1], tone[0]], glow: 0.35 }, 0.02 * d, -0.02, z, [[0, 0], [d * 0.44 * k, 0.02, d * 0.4 * k, -0.2 * k], [d * 0.28 * k, -0.46 * k, d * 0.1 * k, -0.3 * k], [d * 0.04, -0.16 * k, 0, 0]], 0.03, 0.01, 5);
    }
    oval(side, lit('#fff5da', 0.8), 0.39 * d, 0.3, 0.05, 0.07, 0.07, 0.02, 9);
    oval(side, lit('#fff5da', 0.8), 0.27 * d, -0.19, 0.05, 0.045, 0.045, 0.02, 8);
    tube(g, '#6b5b8c', 0.013, [[0, 0.12, 0], [0.04 * d, 0.29, 0], [d * 0.15, 0.36, 0]], 6, 4);
    oval(g, '#ffd98a', d * 0.15, 0.37, 0, 0.026, 0.026, 0.026, 6);
    animations.push((t) => {
      side.rotation.y = d * Math.sin(t * 9) * 0.93;
    });
  }
  sweep(g, ['#6b5b8c', '#a58fc4'], [[0, -0.24, 0.02], [0, -0.02, 0.03], [0, 0.13, 0.02]], [0.018, 0.05, 0.045], 7, 3);
  halo(g, c[1], 0, 0, -0.1, 1.5, 0.28);
  animations.push((t, player) => {
    const follow = t - spot.last < 6;
    g.position.x += ((follow ? player.x + 2.902 : spot.x + Math.sin(t) * 0.441) - g.position.x) * 0.082;
    g.position.z += ((follow ? player.z + 0.576 : spot.z) - g.position.z) * 0.082;
    g.position.y = (follow ? 2.54 : 3.25) + Math.cos(t * 1.924) * 0.213;
  });
}
// Moving water: one program for the pond, the falls (`true`) and the lagoon
// ('lagoon'), which adds the sky and a broken reflection of the moon or sun.
const water = new Map();
export function current(space, kind) {
  const key = space + '/' + kind;
  if (water.has(key)) return water.get(key);
  const fall = kind === true;
  // The colours are numbers handed over, so both worlds share the program.
  const [deep, clear, foam, sheen, gleam] = space
    ? [[0.36, 0.35, 0.86], [0.56, 0.83, 1.0], [1.0, 0.9, 1.0], [0.72, 0.5, 0.92], [1.0, 0.86, 0.95]]
    : [[0.2, 0.6, 0.76], [0.55, 0.91, 0.92], [1.0, 1.0, 0.97], [1.0, 0.82, 0.74], [1.0, 0.9, 0.6]];
  const material = share(
    new ShaderMaterial({
      uniforms: { time: clock, dusk, kind: { value: fall ? 2 : kind ? 1 : 0 }, deep: { value: deep }, clear: { value: clear }, foam: { value: foam }, sheen: { value: sheen }, gleam: { value: gleam } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
uniform float time, kind;
uniform vec3 deep, clear, foam, sheen, gleam, dusk;
varying vec2 vUv;
vec3 pond(vec2 p, float r) {
  float w = sin(p.x * 9.0 + time * 1.1 + sin(p.y * 7.0 - time * 0.8)) + sin(p.y * 11.0 - time * 0.9 + p.x * 4.0);
  vec3 c = mix(clear, deep, smoothstep(1.0, 0.15, r));
  c += (foam - c) * smoothstep(1.45, 1.75, w) * 0.75;
  return mix(c, foam, smoothstep(0.88, 0.97, r + 0.02 * w) * 0.6);
}
vec3 lagoon(vec2 p, float r) {
  float w = sin(p.x * 13.0 + time * 0.9 + sin(p.y * 9.0 - time * 0.7)) + sin(p.y * 17.0 - time * 0.8 + p.x * 5.0);
  vec3 c = mix(clear, deep, smoothstep(1.0, 0.1, r));
  c = mix(c, sheen, smoothstep(-0.3, 1.0, p.y) * 0.5);
  float column = (p.x + 0.12 + 0.05 * sin(p.y * 22.0 + time * 1.6)) * 5.0;
  float bands = 0.5 + 0.5 * sin(p.y * 36.0 + sin(p.x * 21.0 + time) * 1.4 - time * 1.2);
  c += gleam * exp(-column * column) * smoothstep(0.2, 0.95, bands) * 0.62 * smoothstep(1.0, 0.45, r);
  c += (foam - c) * smoothstep(1.55, 1.85, w) * 0.55;
  return mix(c, foam, smoothstep(0.9, 0.985, r + 0.012 * w) * 0.5);
}
vec4 falls() {
  float x = vUv.x * 6.283;
  float y = vUv.y * 9.0 - time * 1.5;
  float s = sin(x * 2.0 + sin(y * 0.7)) * 0.5 + sin(x * 5.0 + y * 0.35) * 0.35 + sin(y * 1.9 + x) * 0.25;
  vec3 c = mix(clear, foam, smoothstep(0.35, 0.8, s));
  c = mix(c, deep, smoothstep(0.15, -0.8, s) * 0.55);
  c = mix(c, foam, smoothstep(0.74, 1.0, vUv.y));
  return vec4(c, 0.96 * (1.0 - smoothstep(0.62, 1.0, vUv.y)));
}
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  if (kind > 1.5) gl_FragColor = falls();
  else gl_FragColor = vec4(kind > 0.5 ? lagoon(p, r) : pond(p, r), 1.0);
  gl_FragColor.rgb *= dusk;
}`,
      transparent: fall,
      // Solid water does not blend at all, so it needs no program of its own.
      blending: fall ? 1 : 0,
    }),
  );
  water.set(key, material);
  return material;
}
export function buildGarden({ world, has, space, spots, animations, shape, rim }) {
  function plant(id, scale, label, kind = 'chime', height = 0.55, radius = 0.41, base = 1) {
    const [x, z] = gardenSites[id];
    const spot = { id, x, z, label, kind, height, radius, y: 0, floor: 0, last: -20 };
    const g = group(world, x, 0, z, true);
    g.scale.setScalar(scale);
    spots.push(spot);
    if (kind !== 'butterfly' && kind !== 'splash' && kind !== 'swim') shades(world, x + 0.08 * base, z - 0.02, scale * 1.25 * base, scale * 0.72 * base, 0.012, 0.5);
    if (['chime', 'shake', 'water', 'pick'].includes(kind))
      animations.push((t) => {
        const active = t - spot.last < 1;
        g.rotation.z = Math.sin(t * (active ? 16 : 1.76) + x) * (active ? 0.247 : kind === 'pick' ? 0.05 : 0.012);
        const life = t - spot.last;
        if (kind === 'pick' || kind === 'water') {
          const bend = spot.previous === 'pick' ? 0.43 : -0.179;
          g.scale.y = scale * (1 - (life < 1.68 ? bend * Math.sin((pi * life) / 1.68) : 0));
        }
        if (kind === 'chime')
          g.scale.y = scale * (1 + 0.012 * Math.sin(t * 2 + x) + (active ? 0.185 * Math.sin(life * pi) : 0));
      });
    return { g, spot };
  }
  if (has('sprout')) {
    const { g } = plant('sprout', 1.13, 'להשקות', 'water');
    // A seedling on a freshly turned mound.
    oval(g, space ? ['#5f49ac', '#a78be6'] : ['#8a5f5a', '#c99a7c'], 0, 0.0, 0, 0.62, 0.17, 0.42, 14);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * tau;
      rock(g, space ? ['#8f77d6', '#efe0ff'] : ['#a98a86', '#f1dcc8'], Math.cos(a) * 0.62, 0.03, Math.sin(a) * 0.42, 0.1, 0.07, 0.08, i, 0);
    }
    tube(g, { c: green, sway: wind }, 0.045, [[0, 0.1, 0], [-0.04, 0.5, 0], [0.02, 0.88, 0]], 6, 6);
    const a = space ? ['#6f7fd8', '#c6d4ff'] : ['#3f9a7c', '#a5e39a'],
      b = space ? ['#c06fc0', '#ffc6ee'] : ['#58ad6c', '#d6f5a0'];
    leaf(g, { c: a, sway: wind }, [-0.02, 0.5, 0], [-0.62, 0.72, 0.08], 0.2, { bow: [0, 0.14, 0], face: [0, 0.5, 0.86], steps: 5 });
    leaf(g, { c: b, sway: wind }, [0.02, 0.84, 0], [0.62, 1.12, 0.08], 0.2, { bow: [0, 0.14, 0], face: [0, 0.5, 0.86], steps: 5 });
    oval(g, { c: b, sway: wind }, 0.03, 0.92, 0.02, 0.06, 0.1, 0.06, 8);
    halo(g, '#fff3b0', 0, 0.8, 0.2, 1.8, 0.2);
  }
  const flowers = [
    ['bloom', 0.75],
    ['rose', 0.73],
    ['violet', 0.54],
    ['tall', 1.01],
    ...Array.from({ length: 7 }, (_, i) => ['border' + i, 0.67]),
  ];
  for (const [i, [id, s]] of flowers.entries())
    if (has(id)) {
      const { g, spot } = plant(id, s * 1.154 * (id === 'violet' ? 1.25 : 1.12), id.startsWith('border') ? 'לנגן' : 'לקטוף', 'pick');
      spot.color = flowerColor(id, space);
      spot.bloom = kindOf(id);
      spot.note = id.startsWith('border') ? Number(id.slice(6)) : flowers.findIndex((row) => row[0] === id);
      bed(g, spot.color, kindOf(id), i + 3);
      if (id === 'tall') halo(g, spot.color, 0.07, 1.15, 0.3, 2.1, 0.3);
    }
  if (has('mushrooms')) {
    const { g } = plant('mushrooms', 1.12, 'לקפוץ', 'bounce', 0.518, 0.618);
    mushroom(g, space, -1);
    mushroom(g, space, 1);
    for (const [x, z] of [[-0.75, 0.1], [0.05, 0.34], [0.82, 0.12]])
      for (const d of [-1, 0, 1]) leaf(g, { c: green, sway: wind }, [x, 0, z], [x + d * 0.13, 0.27 - Math.abs(d) * 0.06, z + 0.05], 0.05, { steps: 2, single: true });
  }
  for (const [i, [id, s]] of [
    ['firEast', 0.58],
    ['firWest', 0.51],
    ['firBack', 0.66],
  ].entries()) {
    if (has(id)) {
      const w = id === 'firEast';
      const { g } = plant(id, s * 1.52, w ? 'להשקות' : 'לנער', w ? 'water' : 'shake', 1.182, 0.676, 1.35);
      // Reading 13 gives each of the three trees a season of its own.
      if (has('seasons')) seasonTree(g, space, ['blossom', 'autumn', 'frost'][i]);
      else fir(g, space, i + 2);
    }
  }
  for (const [id, s, c] of [
    ['crystals', 0.92, space ? '#91dcd6' : '#9abbdc'],
    ['geodes', 0.65, '#d0b9df'],
  ])
    if (has(id)) crystals(plant(id, s * 1.06, 'לנגן').g, id === 'geodes' ? '#d79bf0' : space ? '#6fe6ea' : '#7fb4f5', c);
  if (has('pond')) {
    const { g, spot } = plant('pond', 1, 'לשחות', 'swim', 0.116, 0.875);
    // Rounded bank stones hold a pool of moving water.
    oval(g, space ? ['#5f49ac', '#a78be6'] : ['#5f8a7c', '#a5d0a4'], 0, 0.02, 0, 1.36, 0.1, 0.86, 28);
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * tau + 0.1,
        s = 0.17 + 0.05 * Math.sin(i * 2.7);
      if (has('falls') && a > 0.35 && a < 1.05) continue;
      rock(g, space ? ['#8f77d6', '#f0e2ff'] : ['#9693b4', '#f4ebe6'], Math.cos(a) * 1.2, 0.09, Math.sin(a) * 0.735, s * 1.25, s * 0.85, s, i);
    }
    const surface = solid(g, new CircleGeometry(1, 28), current(space, false), 0, 0.15, 0, 1.13, 0.66, 1);
    surface.rotation.x = -pi / 2;
    for (const [x, z, s] of [[0.5, -0.24, 0.27], [0.18, -0.36, 0.17], [-0.62, 0.2, 0.19]]) {
      const pad = cone(g, ['#4fa585', '#a8e6a0'], x, 0.175, z, 1, 1, 0.02, 11);
      pad.scale.set(s, 0.02, s * 0.66);
      if (s < 0.2) continue;
      // The pink lily.
      for (const [n, r, y] of [[7, 0.2, 0.08], [5, 0.12, 0.15]])
        for (let i = 0; i < n; i++) {
          const a = (i / n) * tau;
          leaf(g, { c: ['#e77fae', '#fff0f5'], glow: 0.3 }, [x, 0.18, z], [x + Math.cos(a) * r, 0.18 + y, z + Math.sin(a) * r * 0.8], 0.06, { steps: 2, single: true, face: [0, 1, 0] });
        }
      oval(g, lit('#ffe08a', 0.6), x, 0.25, z, 0.05, 0.06, 0.05, 7);
    }
    for (const [x, z, h] of [[-1.12, -0.3, 1.05], [-0.98, -0.42, 0.8], [-1.2, -0.12, 0.7]]) {
      // Reeds with soft heads.
      tube(g, { c: green, sway: 0.12 }, 0.02, [[x, 0.05, z], [x - 0.03, h * 0.6, z], [x - 0.06, h, z]], 4, 4);
      oval(g, { c: space ? ['#b765c0', '#ffc4ef'] : ['#a8694f', '#e3a878'], sway: 0.12 }, x - 0.05, h * 0.92, z, 0.045, 0.13, 0.045, 8);
      leaf(g, { c: green, sway: 0.12 }, [x, 0.05, z], [x + 0.2, h * 0.72, z + 0.05], 0.05, { steps: 3, single: true });
    }
    const ripple = ring(g, flat('#ffffff', 0.91), 0, 0.2, 0, 0.829, 0.02, 0.625, true);
    animations.push((t) => {
      ripple.visible = t - spot.last < 1;
      ripple.scale.setScalar(0.129 + ((t - spot.last) % 1));
      ripple.scale.y *= 0.625;
    });
  }
  if (has('arch')) {
    const { g } = plant('arch', 1, 'לעבור', 'pass', 1.16, 0.877);
    // Two woven stems, leaves all along and seven full blooms.
    const at = (a, r) => [-r * Math.cos(a), 1.2 + r * Math.sin(a), 0];
    const wood = space ? ['#4f8fb8', '#a5e6ea'] : ['#6d9a78', '#c2e0a0'];
    for (const phase of [0, pi]) {
      const pts = [];
      for (let i = 0; i <= 18; i++) {
        const f = i / 18,
          a = clampArc(f),
          p = f < 0.2 ? [-1.02, f * 6, 0] : f > 0.8 ? [1.02, (1 - f) * 6, 0] : at(a, 1.02);
        const twist = f * 22 + phase;
        pts.push([p[0] + 0.055 * Math.cos(twist), p[1], 0.075 * Math.sin(twist)]);
      }
      tube(g, wood, 0.062, pts, 46, 6);
    }
    for (let i = 0; i < 22; i++) {
      const f = i / 21,
        a = clampArc(f),
        p = f < 0.2 ? [-1.02, f * 6 + 0.1, 0] : f > 0.8 ? [1.02, (1 - f) * 6 + 0.1, 0] : at(a, 1.02),
        d = i % 2 ? 1 : -1;
      leaf(g, { c: i % 3 ? green : ['#58ad84', '#cdf0a2'], sway: 0.05 }, p, [p[0] + d * 0.24, p[1] + 0.12, 0.17], 0.09, { steps: 2, single: true });
    }
    for (let i = 0; i < 7; i++) {
      const p = at((pi * i) / 6, 1.02),
        c = ['#ff9cc4', '#ffd873', '#b79bf5'][i % 3];
      const b = group(g, p[0], p[1], 0.13);
      b.scale.setScalar(0.72);
      head(b, c, i % 2 ? 'rose' : 'daisy');
    }
    for (const d of [-1, 1]) {
      const pot = group(g, d * 1.02, 0, 0);
      for (let i = 0; i < 6; i++) leaf(pot, green, [0, 0, 0], [Math.cos(i) * 0.3, 0.26, Math.sin(i) * 0.22], 0.08, { steps: 2, single: true, face: [0, 1, 0.3], bow: [0, 0.08, 0] });
    }
    halo(g, '#ffd9f0', 0, 1.3, -0.2, 3, 0.16);
  }
  if (has('butterfly')) {
    const { g, spot } = plant('butterfly', 1.2, 'בואי איתי', 'butterfly', 3.21, 0.54);
    butterfly(g, space, animations, spot);
  }
  if (has('falls')) {
    const { g } = plant('falls', 1, 'להשפריץ', 'splash', 0, 0.643);
    // A sheet of water pours from the pond over the lip and turns to mist.
    // Where the ground now reaches further, a brook carries it to the new lip.
    const far = brook(shape, rim, has('lagoon')),
      [fx, fz] = far ? [-0.12, far - gardenSites.falls[1]] : [0.6, 1.62];
    const path = new CatmullRomCurve3(
      (far
        ? [[-0.62, 0.15, -0.12], [-0.1, 0.12, 0.6], [-0.3, 0.075, 1.7], [-0.5, 0.06, 3.1], [-0.2, 0.055, fz - 0.7], [fx, -0.34, fz], [fx, -1.7, fz + 0.24], [fx, -3.5, fz + 0.36], [fx, -5.6, fz + 0.4]]
        : [[-0.62, 0.15, -0.12], [0.02, 0.13, 0.5], [0.42, 0.08, 1.2], [0.56, -0.34, 1.62], [0.6, -1.7, 1.86], [0.62, -3.5, 1.98], [0.62, -5.6, 2.02]]
      ).map((p) => new Vector3(...p)),
    );
    const n = far ? 42 : 30,
      pos = [],
      uv = [],
      index = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n,
        p = path.getPoint(f),
        w = (0.36 + 0.2 * f) * (f < 0.1 ? 0.7 + f * 3 : 1);
      for (let k = 0; k <= 4; k++) {
        const u = k / 4 - 0.5;
        pos.push(p.x + u * 2 * w, p.y - u * u * 0.18, p.z - u * 0.5 * w + (0.25 - u * u) * 0.25);
        uv.push(k / 4, f);
        if (i < n && k < 4) {
          const b = i * 5 + k;
          index.push(b, b + 5, b + 1, b + 1, b + 5, b + 6);
        }
      }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    solid(g, geo, current(space, true));
    for (const [x, z, s] of far ? [[-0.85, 0.75, 0.2], [0.62, 0.7, 0.22], [-1.02, 1.6, 0.17], [0.42, 1.55, 0.2], [-0.95, fz - 0.9, 0.2], [0.6, fz - 1, 0.18], [-0.8, fz - 0.25, 0.22], [0.62, fz - 0.3, 0.2]] : [[-0.42, 0.62, 0.2], [0.72, 0.42, 0.22], [-0.1, 1.2, 0.17], [1.02, 1.06, 0.2]]) rock(g, space ? ['#8f77d6', '#f0e2ff'] : ['#9693b4', '#f4ebe6'], x, 0.05, z, s * 1.2, s * 0.8, s, 3);
    for (const [x, y, r, a] of [[0.62, -4.7, 2.6, 0.26], [0.1, -5.3, 2.4, 0.2], [1.2, -5.2, 2.2, 0.2]]) halo(g, space ? '#e6d6ff' : '#ffffff', x + fx - 0.6, y, fz + 0.68, r, a);
    halo(g, space ? '#b9a5ff' : '#bff2f0', fx, -2.4, fz + 0.58, 2.6, 0.22);
    const drops = Array.from({ length: 6 }, () => oval(g, flat('#f1ffff'), 0, 0, 0, 0.035, 0.081, 0.034, 6));
    animations.push((t) =>
      drops.forEach((drop, i) => {
        const f = (t + i / 6) % 1;
        drop.position.set(fx - 0.04 + 0.52 * Math.sin(i * 6.7), 0.1 - f * 3.1, fz + 0.13 + 0.35 * f);
      }),
    );
  }
  if (has('glints'))
    for (const [x, y, z, s] of [
      [16.91, 3.693, -3.56, 0.183],
      [10.88, 3.941, -7.42, 0.15],
      [17.896, 1.77, 2.105, 0.218],
      [18.45, 1.359, 1.927, 0.136],
    ]) {
      spark(world, x, y, z, s * 1.35);
      halo(world, '#ffe7a0', x, y, z, s * 6, 0.55, 0.04);
    }
}
// Where the brook leaves the ground, when that is no longer the old rim.
function brook(shape, rim, lagoon) {
  if (!shape || (!shape.wide && !lagoon)) return 0;
  const x = gardenSites.falls[0] - 0.12;
  if (!shape.wide) return 11 + Math.sqrt(2.92 ** 2 - (x - 14.6) ** 2);
  let a = pi / 2;
  while (a > 0 && rim(a)[0] < x) a -= 0.01;
  return rim(a)[1] + 0.04;
}
function clampArc(f) {
  return Math.max(0, Math.min(pi, ((f - 0.2) / 0.6) * pi));
}
