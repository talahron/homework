import * as T from './three.js';
import { comets, quads, radiance, spray } from './effects.js';
import { ease, span } from './gestures.js';
import { batch, clamp, clock, group, joints, paint, passing, pi, release, rgb, surge, tau, thin, vec } from './shape.js';

// The workshop of the shows in Chapter Three: light that is drawn, light that
// gathers and scatters, a figure made of light, small things that exist for a
// few seconds, and the joints of the companion herself. Everything is made for
// one show and given back when it ends (`free`). Whatever moves is a function
// of the seconds since the show began, so it can be stopped, repeated and
// tested at any moment.

// ---- Time ---------------------------------------------------------------
export { ease, span };
export const mix = (a, b, k) => a + (b - a) * k;
// From 0 to 1 between two moments, softly. (`span` also comes back to 0.)
export const step = (s, a, b) => ease((s - a) / (b - a || 1e-6));
// A single wave between two moments.
export const arc = (s, a, b) => Math.sin(clamp((s - a) / (b - a), 0, 1) * pi);
// [second, value, second, value, …], with a soft step from each to the next.
export function line(keys) {
  return (s) => {
    let i = 0;
    while (i < keys.length - 2 && s >= keys[i + 2]) i += 2;
    if (i >= keys.length - 2 || s <= keys[0]) return s <= keys[0] ? keys[1] : keys.at(-1);
    return mix(keys[i + 1], keys[i + 3], ease((s - keys[i]) / (keys[i + 2] - keys[i])));
  };
}
// A smooth path through [second, x, y, z, …]: it passes each place at its
// moment without stopping there, and begins and ends at rest.
export function track(keys) {
  const slope = (i, k) => {
    if (!i || i === keys.length - 1) return 0;
    const [a, b, c] = [keys[i - 1], keys[i], keys[i + 1]],
      u = (b[k] - a[k]) / (b[0] - a[0]),
      v = (c[k] - b[k]) / (c[0] - b[0]);
    return (u * (c[0] - b[0]) + v * (b[0] - a[0])) / (c[0] - a[0]);
  };
  const slopes = keys.map((key, i) => key.map((_, k) => (k ? slope(i, k) : 0)));
  return (s) => {
    if (s <= keys[0][0]) return keys[0].slice(1);
    if (s >= keys.at(-1)[0]) return keys.at(-1).slice(1);
    let i = 0;
    while (s >= keys[i + 1][0]) i++;
    const a = keys[i],
      b = keys[i + 1],
      h = b[0] - a[0],
      u = (s - a[0]) / h,
      w = u * u;
    return a.slice(1).map((v, j) => {
      const k = j + 1;
      return v * (1 + w * (2 * u - 3)) + b[k] * w * (3 - 2 * u) + h * u * ((1 - u) ** 2 * slopes[i][k] + u * (u - 1) * slopes[i + 1][k]);
    });
  };
}
// How steeply somebody climbs who flies along `way`, and how far she leans into
// the curve, from -1 to 1.
export function slant(way, s, d = 0.1) {
  const [a, b, c] = [way(s - d), way(s), way(s + d)],
    [u, v, x, z] = [b[0] - a[0], b[2] - a[2], c[0] - b[0], c[2] - b[2]];
  return [Math.atan2(c[1] - a[1], Math.max(Math.hypot(c[0] - a[0], c[2] - a[2]), 0.12)), clamp(((u * z - v * x) / (d * d)) * 0.03, -1, 1)];
}
// How loud a tune is that was struck at these seconds: up at once, and slowly
// down again.
export const struck = (times, s, fade = 4) => times.reduce((most, t) => (s < t ? most : Math.max(most, Math.min(1, (s - t) * 14) * Math.exp((t - s) * fade))), 0);
// A melody in beats: [beat, tone, how many beats it sounds, how loud].
export const bars = (from, beat, loud, notes) => notes.map(([at, tone, long = 1.6, k = 1]) => [from + at * beat, tone, long * beat, loud * k]);
// The channels of a pose (`calm` in anatomy.js), each as a line of its own.
export function moves(tracks) {
  const lines = Object.entries(tracks).map(([name, keys]) => [name, typeof keys === 'function' ? keys : line(keys)]);
  return (s) => {
    const act = {};
    for (const [name, at] of lines) act[name] = at(s);
    return act;
  };
}
// ---- Figures ------------------------------------------------------------
// n + 1 places along f(0) … f(1).
export const curve = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
// The blue hour, for drawings that need a darker world to shine in (`kit.sky`).
export const evening = { light: [0.6, 0.63, 0.88], shade: [0.6, 0.6, 0.86], rim: [0.85, 0.9, 1.2], fill: [0.9, 0.95, 1.3], dusk: [0.56, 0.58, 0.84] };
// Closed lines of size 1 around the middle, upright and seen from the front:
// answered as [x, y] for a share of the way round.
export const figures = {
  circle: (f) => [Math.sin(f * tau), Math.cos(f * tau)],
  heart(f) {
    const a = f * tau;
    return [0.95 * Math.sin(a) ** 3, 0.84 * Math.cos(a) - 0.33 * Math.cos(2 * a) - 0.13 * Math.cos(3 * a) - 0.06 * Math.cos(4 * a) + 0.1];
  },
  star(f, points = 5, waist = 0.45) {
    const k = f * points * 2,
      i = Math.floor(k),
      at = (j) => [Math.sin((j / points) * pi) * (j % 2 ? waist : 1), Math.cos((j / points) * pi) * (j % 2 ? waist : 1)],
      [a, b] = [at(i), at(i + 1)];
    return a.map((v, j) => mix(v, b[j], k - i));
  },
  // A new moon that is open to the right.
  crescent(f) {
    const a = 0.72,
      outer = f < 0.5,
      k = outer ? f * 2 : 2 - f * 2,
      q = mix(a, tau - a, k);
    if (outer) return [Math.cos(q), Math.sin(q)];
    // The inner edge is a wider circle through the same two horns.
    const x = Math.cos(a) + 0.42,
      r = Math.hypot(x - Math.cos(a), Math.sin(a)),
      b = Math.atan2(Math.sin(a), Math.cos(a) - x);
    return [x + r * Math.cos(mix(b, tau - b, k)), r * Math.sin(mix(b, tau - b, k))];
  },
};
// The same figure as places in a show: upright, or `flat` on the ground.
export const place = (shape, r, [x, y, z] = [0, 0, 0], { flat = false, n = 48, turn = 0 } = {}) =>
  curve(n, (f) => {
    const [a, b] = shape(f % 1),
      [c, s] = [Math.cos(turn), Math.sin(turn)],
      [u, v] = [(a * c - b * s) * r, (a * s + b * c) * r];
    return flat ? [x + u, y, z - v] : [x + u, y + v, z];
  });

// ---- Drawn light --------------------------------------------------------
// A stroke of light is a band along a line. In the air it always turns its broad
// side to the viewer; with a `face` it lies in a plane, on the grass or in the
// sky. A petal is a short and broad stroke, and a disc one that goes round.
const inkVertex = `
attribute vec3 way;
attribute vec3 tone;
attribute vec4 trait;
uniform vec4 reveal, look;
uniform vec3 cup;
uniform float lies;
varying vec4 vInk;
varying vec3 vTone;
void main() {
  float f = trait.x, thin = mix(1.0, smoothstep(reveal.x - 0.001, reveal.x + reveal.z, f), look.w);
  float wide = trait.y * trait.z * (0.25 + 0.75 * thin);
  vec4 v;
  if (lies > 0.5) {
    vec3 p = position + way * wide;
    // The petals of a flower rise from its middle and curl.
    float r = length(p.xz), q = max(0.0, r - cup.x), a = cup.y + cup.z * q;
    if (cup.y != 0.0) p = vec3(p.x / max(r, 0.001) * (r - q + q * cos(a)), p.y + q * sin(a), p.z / max(r, 0.001) * (r - q + q * cos(a)));
    v = modelViewMatrix * vec4(p, 1.0);
  } else {
    v = modelViewMatrix * vec4(position, 1.0);
    vec2 t = (modelViewMatrix * vec4(way, 0.0)).xy;
    float l = length(t);
    v.xy += (l > 0.0001 ? vec2(-t.y, t.x) / l : vec2(0.0, 1.0)) * wide * length(modelMatrix[0].xyz);
  }
  vInk = vec4(f, trait.y, trait.w, thin);
  vTone = tone;
  gl_Position = projectionMatrix * v;
}`;
const inkFragment = `
uniform vec4 reveal, look;
uniform float power, time, edge, fade;
varying vec4 vInk;
varying vec3 vTone;
void main() {
  float f = vInk.x, d = 1.0 - abs(vInk.y);
  float a = smoothstep(reveal.x - 0.001, reveal.x + reveal.z, f) * (1.0 - smoothstep(reveal.y, reveal.y + 0.012, f)) * (1.0 - fade * smoothstep(0.93, 1.0, f));
  float soft = smoothstep(0.0, edge, d);
  float white = look.x * smoothstep(0.45, 0.95, d);
  float rim = look.y * smoothstep(0.0, 0.05, d) * (1.0 - smoothstep(0.09, 0.2, d));
  float tip = exp(-abs(f - reveal.y) * reveal.w) * step(0.001, 1.0 - reveal.y);
  float shine = 1.0 + look.z * sin(f * 70.0 - time * 7.0 + vInk.z * 6.3);
  float light = clamp((max(soft * mix(1.0, 0.5, look.y), rim) + 0.6 * tip * soft) * shine, 0.0, 1.0);
  gl_FragColor = vec4(mix(vTone, vec3(1.0), clamp(white + 0.7 * tip + 0.35 * rim, 0.0, 1.0)), light * a * power);
}`;
const inks = () => ({
  // From where to where it is seen, how softly it begins, and how short its
  // shining end is.
  reveal: { value: [0, 1, 0.02, 60] },
  // White in the middle, a bright rim, how it shimmers, and whether it tapers.
  look: { value: [0.6, 0, 0.12, 1] },
  // From how far inside it is solid: 1 is a soft glow, 0.2 a painted leaf.
  edge: { value: 0.8 },
  // Whether the very end of the line is soft too.
  fade: { value: 0 },
  lies: { value: 0 },
  // Where petals begin to rise, how far, and how much they curl.
  cup: { value: [0, 0, 0] },
  power: { value: 1 },
  time: clock,
});
const light = (vertexShader, fragmentShader, uniforms, more) => new T.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, side: 2, ...more });
const tones = (colors, f) => {
  if (typeof colors === 'function') return rgb(colors(f));
  const list = [colors].flat(),
    k = clamp(f, 0, 1) * (list.length - 1),
    i = Math.min(list.length - 2, Math.floor(k));
  if (list.length < 2) return rgb(list[0]);
  const a = rgb(list[i]),
    b = rgb(list[i + 1]);
  return a.map((v, j) => v + (b[j] - v) * (k - i));
};
// `lines` are { points, width, colors, f: [from, to], face }.
function bands(lines) {
  const pos = [],
    way = [],
    tone = [],
    trait = [],
    index = [],
    [t, n] = [vec(0, 0, 0), vec(0, 0, 0)];
  lines.forEach(({ points, width = 0.1, colors = '#ffffff', f: [from, to] = [0, 1], face }, k) => {
    const last = points.length - 1,
      round = Math.hypot(...points[0].map((v, i) => v - points[last][i])) < 1e-4;
    points.forEach((p, i) => {
      const u = i / last,
        a = points[i ? i - 1 : round ? last - 1 : 0],
        b = points[i < last ? i + 1 : round ? 1 : last];
      t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      if (face) t.crossVectors(n.set(...(typeof face === 'function' ? face(u) : face)), t).normalize();
      const w = typeof width === 'function' ? width(u) : width,
        c = tones(colors, u);
      for (const d of [-1, 1]) {
        pos.push(...p);
        way.push(t.x, t.y, t.z);
        tone.push(...c);
        trait.push(from + (to - from) * u, d, w, (k * 0.37) % 1);
      }
      if (i < last) {
        const at = pos.length / 3 - 2;
        index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
      }
    });
  });
  return sheet({ position: [pos, 3], way: [way, 3], tone: [tone, 3], trait: [trait, 4] }, index);
}
function sheet(attributes, index) {
  const geo = new T.BufferGeometry();
  for (const name in attributes) geo.setAttribute(name, new T.Float32BufferAttribute(...attributes[name]));
  geo.setIndex(index);
  return geo;
}
// A round spot of light: the middle is s = 0 and the rim s = 1.
function spot(r, colors, face, n = 40) {
  const pos = [0, 0, 0],
    way = [0, 0, 0],
    tone = [...tones(colors, 0)],
    trait = [0, 0, r, 0],
    index = [],
    up = vec(...face).normalize(),
    a = vec(0, 0, 0).crossVectors(up, Math.abs(up.y) > 0.9 ? vec(1, 0, 0) : vec(0, 1, 0)).normalize(),
    b = vec(0, 0, 0).crossVectors(up, a);
  for (let i = 0; i <= n; i++) {
    const q = (i / n) * tau,
      [c, s] = [Math.cos(q), Math.sin(q)];
    pos.push(0, 0, 0);
    way.push(a.x * c + b.x * s, a.y * c + b.y * s, a.z * c + b.z * s);
    tone.push(...tones(colors, 1));
    trait.push(0, 1, r, 0);
    if (i) index.push(0, i, i + 1);
  }
  return sheet({ position: [pos, 3], way: [way, 3], tone: [tone, 3], trait: [trait, 4] }, index);
}

// ---- Gathered light -----------------------------------------------------
// Sparks that come from one place, make a figure together, and part again.
const moteVertex = `
attribute vec3 at;
attribute vec3 tone;
attribute vec4 trait;
attribute vec3 source;
uniform float gather, part, power, time, size;
uniform vec4 burst;
varying vec2 vP;
varying vec4 vTone;
void main() {
  float k = clamp(gather * 1.5 - trait.y * 0.5, 0.0, 1.0);
  k = k * k * (3.0 - 2.0 * k);
  float a = trait.z * 6.2831;
  vec3 c = mix(source, at, k) + sin(3.1416 * k) * 0.45 * vec3(cos(a), 0.6 + 0.4 * sin(a * 3.0), sin(a));
  float o = clamp(part * 1.35 - trait.z * 0.35, 0.0, 1.0);
  c += (normalize(at - burst.xyz + vec3(0.001)) * (0.5 + trait.w) + 0.35 * vec3(cos(a * 5.0), sin(a * 7.0), cos(a * 3.0))) * o * (2.0 - o) * abs(burst.w);
  c.y -= max(burst.w, 0.0) * 0.55 * o * o;
  vTone = vec4(tone, power * smoothstep(0.0, 0.12, k) * (1.0 - o * o) * (0.8 + 0.2 * sin(time * 5.0 + a * 9.0)));
  vP = position.xy;
  vec4 p = modelViewMatrix * vec4(c, 1.0);
  p.xy += position.xy * trait.x * size * (1.0 - 0.45 * o) * length(modelMatrix[0].xyz);
  gl_Position = projectionMatrix * p;
}`;
const moteFragment = `
varying vec2 vP;
varying vec4 vTone;
void main() {
  float r = length(vP), d = clamp(1.0 - r, 0.0, 1.0);
  float ray = clamp(1.0 - abs(vP.x) * 7.0 - abs(vP.y), 0.0, 1.0) + clamp(1.0 - abs(vP.y) * 7.0 - abs(vP.x), 0.0, 1.0);
  float a = clamp(d * d * 0.55 + ray + smoothstep(0.32, 0.1, r), 0.0, 1.0);
  gl_FragColor = vec4(mix(vTone.rgb, vec3(1.0), 0.75 * smoothstep(0.45, 0.05, r)), a * vTone.a);
}`;
const dust = () => ({ gather: { value: 1 }, part: { value: 0 }, power: { value: 1 }, size: { value: 1 }, burst: { value: [0, 0, 0, 1] }, time: clock });

// ---- A figure of light --------------------------------------------------
// Her own shape once more, made of nothing but light: `turned` says where it
// stands and `pool` keeps a picture of her inside its water (x, z and both
// radii).
const auraVertex = `
attribute vec4 facing;
attribute vec4 tone;
#ifdef PARTS
uniform vec4 pose[PARTS * 3];
#endif
uniform mat4 turned;
uniform vec4 pool;
varying vec3 vN;
varying vec3 vAt;
varying vec3 vTone;
varying vec2 vPool;
void main() {
  vec4 q = vec4(position, 1.0);
#ifdef PARTS
  int i = int(facing.w * 127.0 + 0.5) * 3;
  vec4 w = vec4(dot(pose[i], q), dot(pose[i + 1], q), dot(pose[i + 2], q), 1.0);
  vec3 n = vec3(dot(pose[i].xyz, normal), dot(pose[i + 1].xyz, normal), dot(pose[i + 2].xyz, normal));
#else
  vec4 w = modelMatrix * q;
  vec3 n = mat3(modelMatrix) * normal;
#endif
  vAt = w.xyz;
  vTone = tone.rgb;
  w = turned * w;
  // A picture on the water shows her as she is, seen from the front.
  vN = normalize(mat3(viewMatrix) * (pool.z > 0.0 ? n : mat3(turned) * n));
  vPool = pool.z > 0.0 ? (w.xz - pool.xy) / pool.zw : vec2(0.0);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const auraFragment = `
uniform vec3 inner, outer;
uniform float power, melt, real, time;
varying vec3 vN;
varying vec3 vAt;
varying vec3 vTone;
varying vec2 vPool;
void main() {
  float shore = 1.0 - smoothstep(0.72, 1.0, dot(vPool, vPool));
  // Melting, she falls into round points of light that grow smaller.
  vec3 at = vAt * 8.0 + 0.8 * sin(vAt.yzx * 4.3 + vAt.zxy * 2.1);
  float grain = fract(sin(dot(floor(at), vec3(12.99, 78.23, 37.72))) * 43758.55);
  float left = 0.9 * (1.0 + grain - 2.0 * melt) - length(fract(at) - 0.5);
  if (shore <= 0.0 || left < 0.0) discard;
  float rim = 1.0 - abs(vN.z);
  float band = 0.5 + 0.5 * sin(vAt.y * 9.0 - time * 2.4);
  float edge = mix(1.0, smoothstep(0.0, 0.5, left), min(1.0, melt * 5.0));
  vec3 c = mix(mix(outer, vec3(1.0), 0.5), mix(inner, outer, rim), edge);
  // Real: the colours that she has, in a golden light.
  c = mix(c, mix(vTone * 1.06, outer, 0.45 * rim * rim), real);
  gl_FragColor = vec4(c, power * shore * mix(0.26 + 0.62 * rim * rim + 0.1 * band, 0.8 + 0.12 * band, real));
}`;
const ghosts = (inner, outer) => ({
  inner: { value: rgb(inner) },
  outer: { value: rgb(outer) },
  turned: { value: new T.Matrix4() },
  pool: { value: [0, 0, 0, 0] },
  real: { value: 0 },
  power: { value: 1 },
  melt: { value: 0 },
  time: clock,
});

// The programs of drawn and of gathered light are asked for when the menu opens,
// those of a twin when the show begins that she appears in. They stay until the
// world is left: thrown away with the last stroke, they would have to be
// prepared again for the next one.
let ask = () => {};
export function primeLight(renderer, camera) {
  const kept = new T.Scene(),
    asked = new Set();
  ask = (name, make) => {
    if (asked.has(name)) return;
    asked.add(name);
    const box = new T.Scene(),
      mesh = new T.Mesh(gathered([[0, 0, 0]]), make());
    box.add(mesh);
    renderer.compile(box, camera);
    // Send the request off now, not together with the first picture.
    renderer.getContext().flush();
    kept.add(mesh);
  };
  ask('ink', () => light(inkVertex, inkFragment, inks()));
  ask('motes', () => light(moteVertex, moteFragment, dust()));
  return () => {
    ask = () => {};
    release(kept);
  };
}
function gathered(points, { from = [0, 0, 0], colors = ['#ffffff'], size = 0.16, seed = 1 } = {}) {
  let s = seed * 7919 + 13;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647,
    geo = quads(points.map(([x, y, z, c], i) => ({ x, y, z, c: c ?? colors[i % colors.length] })), (_, i) => [size * (0.65 + 0.7 * random()), points.length > 1 ? i / (points.length - 1) : 0, random(), random()]),
    source = new Float32Array(points.length * 12);
  points.forEach((p, i) => {
    const q = typeof from === 'function' ? from(i / points.length, p) : from;
    for (let k = 0; k < 4; k++) source.set(q, (i * 4 + k) * 3);
  });
  geo.setAttribute('source', new T.BufferAttribute(source, 3));
  return geo;
}

// ---- The workshop itself ------------------------------------------------
// `g` stands on the ground at the middle of the show. All places are given and
// answered relative to it.
export function workshop(stage, g, more = {}) {
  const { pet } = stage,
    { parts } = pet,
    { body } = parts,
    [xx, yy, zz] = [vec(1, 0, 0), vec(0, 1, 0), vec(0, 0, 1)],
    axes = { x: xx, y: yy, z: zz },
    quat = body.quaternion.clone(),
    part = quat.clone(),
    [u, v, w] = [vec(0, 0, 0), vec(0, 0, 0), vec(0, 0, 0)],
    ends = [];
  const show = (geometry, material, { parent = g, order = 3 } = {}) => {
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    parent.add(mesh);
    if (parent !== g) ends.push(() => release(mesh));
    return mesh;
  };
  function inked(geometry, { core = 0.6, rim = 0, shimmer = 0.12, taper = 1, soft = 0.02, tip = 60, edge = 0.5, fade = 0, flat = false, ...where }) {
    const uniforms = inks(),
      mesh = show(geometry, light(inkVertex, inkFragment, uniforms), where);
    uniforms.look.value = [core, rim, shimmer, taper];
    uniforms.reveal.value = [0, 1, soft, tip];
    uniforms.edge.value = edge;
    uniforms.fade.value = fade;
    uniforms.lies.value = Number(flat);
    mesh.visible = false;
    return {
      mesh,
      uniforms,
      // Shows the part between two shares of its length.
      set(power, from = 0, to = 1) {
        mesh.visible = power > 0.01 && to > from;
        uniforms.power.value = power;
        uniforms.reveal.value[0] = from;
        // Drawn to the end, it has no shining tip any more.
        uniforms.reveal.value[1] = to;
      },
    };
  }
  const kit = {
    g,
    pet,
    land: stage.land,
    parts,
    size: parts.size,
    ...more,
    // One line of light. `points` is a list of places, or a list of lines
    // { points, width, colors, f } that are drawn one after another.
    stroke(points, { width, colors, face, ...look } = {}) {
      const lines = points[0].points ? points : [{ points }];
      return inked(bands(lines.map((l) => ({ width, colors, face, ...l }))), { flat: !!(face || lines[0].face), ...look });
    },
    // Light that stays behind somebody who moves along `path`, a function of the
    // seconds up to `long`. `set` shows the last `tail` seconds of it.
    trail(path, long, look) {
      const line = kit.stroke(curve(Math.ceil(long * 14), (f) => path(f * long)), look);
      return { mesh: line.mesh, set: (power, s, tail = 1) => line.set(power, clamp((s - tail) / long, 0, 1), clamp(s / long, 0, 1)) };
    },
    // A ring that grows on the ground, or in the air with another `face`.
    ring(colors, { width = 0.14, face = [0, 1, 0], n = 56, ...look } = {}) {
      const up = Math.abs(face[1]) > 0.7,
        line = kit.stroke(place(figures.circle, 1, [0, 0, 0], { flat: up, n }), { width, colors: [...colors, colors[0]], face, taper: 0, soft: 0, tip: 1000, ...look });
      return {
        mesh: line.mesh,
        // Its middle, its radius and how bright it is.
        set(power, r, x = 0, y = 0.1, z = 0) {
          line.set(r > 0.01 ? power : 0);
          line.mesh.position.set(x, y, z);
          line.mesh.scale.setScalar(Math.max(r, 0.01));
        },
      };
    },
    disc: (r, colors, { face = [0, 1, 0], ...look } = {}) => inked(spot(r, colors, face), { flat: true, core: 0.35, taper: 0, soft: 0, shimmer: 0, order: 1, edge: 0.9, ...look }),
    // A feather of light along +x of its own mesh, which may turn as it likes.
    feather: (long, wide, colors, look) =>
      kit.stroke(
        [
          { points: curve(14, (f) => [long * f, 0.05 * long * Math.sin(f * pi), 0]), width: (f) => wide * Math.sin(pi * Math.min(1, 0.1 + 0.9 * f ** 0.8)) ** 0.7, colors },
          { points: curve(8, (f) => [long * (f * 1.12 - 0.16), 0.05 * long * Math.sin(f * pi), 0.004]), width: (f) => wide * 0.13 * (1.2 - f), colors: '#ffffff' },
        ],
        { face: [0, 0, 1], core: 0.2, rim: 0.2, taper: 0, tip: 1000, edge: 0.22, shimmer: 0.05, ...look },
      ),
    // A flower of light that lies on the ground: `n` petals from `r0` on, each
    // `long` and `wide`. `set` draws a share of them, one after the other, and
    // lets them rise: from flat (0) to a cup (1 and more).
    flower(n, { r0 = 0.3, long = 1, wide = 0.4, colors = ['#ff5fa8', '#ffd0ea'], turn = 0, curl = -0.35, ...look } = {}) {
      const petals = Array.from({ length: n }, (_, i) => {
          const a = turn + (i / n) * tau,
            [c, s] = [Math.cos(a), -Math.sin(a)];
          return { points: curve(12, (f) => [c * (r0 + long * f), 0, s * (r0 + long * f)]), width: (f) => wide * Math.sin(pi * Math.min(1, 0.06 + 0.94 * f ** 0.85)) ** 0.75, colors: typeof colors[0] === 'string' ? colors : colors[i % colors.length], f: [i / n, (i + 1) / n] };
        }),
        { mesh, uniforms, set } = kit.stroke(petals, { face: [0, 1, 0], core: 0.3, rim: 0.25, taper: 0, tip: 30, edge: 0.16, shimmer: 0.05, ...look });
      return {
        mesh,
        uniforms,
        set(power, open = 0, drawn = 1) {
          uniforms.cup.value = [r0, open, curl * open];
          set(power, 0, drawn);
        },
      };
    },
    // Sparks that become a figure of `points` ([x, y, z, colour]).
    motes(points, { heart = [0, 0, 0], burst = 1.2, parent, order, ...look } = {}) {
      const uniforms = dust(),
        mesh = show(gathered(points, look), light(moteVertex, moteFragment, uniforms), { parent, order: order ?? 4 });
      uniforms.burst.value = [...heart, burst];
      mesh.visible = false;
      return {
        mesh,
        set(power, gather = 1, part = 0, size = 1) {
          mesh.visible = power > 0.01 && gather > 0 && part < 1;
          uniforms.power.value = power;
          uniforms.gather.value = gather;
          uniforms.part.value = part;
          uniforms.size.value = size;
        },
      };
    },
    // The light of Chapter Two, for as long as this show lasts.
    spray: (n, look, parent = g) => spray(parent, n, look),
    comets: (colors, look) => comets(g, colors, look),
    radiance: (inner, outer, size, moon, parent = g) => radiance(parent, inner, outer, size, moon),
    // A small thing with a paint of its own, so that it can fade.
    thing(build, parent = g) {
      const own = group(parent, 0, 0, 0, true);
      build(own);
      const material = batch(own, 'actor', { own: true });
      own.visible = false;
      if (parent !== g) ends.push(() => release(own));
      return Object.assign(own, {
        fade(k) {
          own.visible = k > 0.01;
          if (material) thin(material, k > 0.995 ? 1 : k);
          return own;
        },
      });
    },
    // Herself in light, in every movement that she makes. In a `pool` she looks
    // up at herself: upside down on the water, in her own colours. With `later`
    // it is somebody else, who does what she has done a moment ago.
    double(inner, outer, { pool, later = false } = {}) {
      const uniforms = ghosts(inner, outer),
        list = [],
        tapes = [],
        tape = (pose) => {
          const own = { value: pose.value.slice() },
            past = [];
          tapes.push((s, late) => {
            past.push([s, pose.value.slice()]);
            while (past.length > 1 && (past[1][0] <= s - late || past.length > 50)) past.shift();
            own.value.set(past[0][1]);
          });
          return own;
        };
      if (pool) {
        uniforms.pool.value = [pool.x + stage.land.x, pool.z, pool.rx, pool.rz];
        uniforms.real.value = 0.85;
      }
      pet.root.traverse((m) => m.isMesh && (m.userData.rig?.startsWith('paint') || (m.parent.userData.loose && m.userData.baked)) && list.push(m));
      const meshes = list.map((m) => {
        const { pose } = m.userData.rig ? m.material.uniforms : {},
          aura = (all) => light(auraVertex, auraFragment, pose ? { ...all, pose: { value: pose.value } } : all, { depthWrite: true, defines: pose ? { PARTS: joints.most } : {} }),
          material = aura(uniforms),
          mesh = new T.Mesh(m.geometry, material);
        if (pose) material.uniforms.pose = later ? tape(pose) : pose;
        ask(pose ? 'moving twin' : 'twin', () => aura(ghosts('#ffffff', '#ffffff')));
        mesh.frustumCulled = false;
        mesh.renderOrder = 5;
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(m.matrix);
        m.parent.add(mesh);
        // The shape itself stays hers.
        ends.push(() => {
          mesh.removeFromParent();
          material.dispose();
        });
        return mesh;
      });
      return {
        uniforms,
        // Lays the picture down: it begins at `shore` (z in the show), is `tall`
        // times as long as she is high, and `deep` tells how much of her depth
        // it keeps. With 1 it meets whatever touches the water.
        mirror(shore, tall, deep, sway = 0) {
          const z = shore + g.position.z;
          // Just above the water, and what is nearer to the viewer lies on top.
          uniforms.turned.value.set(1, 0, 0, sway, 0, 0, 0.015, pool.y + 0.06 - 0.015 * z, 0, tall, deep, z * (1 - deep), 0, 0, 0, 1);
        },
        // Face to face with her, on the other side of `x`.
        opposite: (x) => uniforms.turned.value.set(-1, 0, 0, 2 * (x + g.position.x), 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1),
        set(power, melt = 0, s = 0, late = 0) {
          for (const mesh of meshes) mesh.visible = power > 0.01 && melt < 1;
          for (const play of tapes) play(s, late);
          uniforms.power.value = power;
          uniforms.melt.value = melt;
        },
      };
    },
    // ---- Her body
    // A place on one of her parts. Only right after she has moved, in `light`.
    on: (part, x = 0, y = 0, z = 0, out = vec(0, 0, 0)) => part.localToWorld(out.set(x, y, z)).sub(g.position),
    mouth: (out = vec(0, 0, 0)) => pet.mouth(out).sub(g.position),
    // Turns all of her about a point of her body: her heart, or the paws that
    // she stands on.
    turn(axis, angle, x = 0, y = 0.85, z = 0) {
      if (!angle) return;
      quat.setFromAxisAngle(axes[axis] ?? axis, angle);
      u.set(x, y, z).multiply(body.scale).applyQuaternion(body.quaternion).add(body.position);
      body.quaternion.premultiply(quat);
      body.position.sub(u).applyQuaternion(quat).add(u);
    },
    // A turn about an axis, to be put before or behind that of any part.
    spin: (axis, angle) => part.setFromAxisAngle(axes[axis] ?? axis, angle),
    // Bends a part so that its end points at a place, or `k` of the way there.
    reach(joint, tip, goal, k = 1) {
      joint.parent.updateWorldMatrix(true, false);
      u.copy(goal).add(g.position);
      joint.parent.worldToLocal(u).sub(joint.position);
      v.set(...tip).multiply(joint.scale).applyQuaternion(joint.quaternion);
      quat.setFromUnitVectors(v.normalize(), u.normalize());
      joint.quaternion.premultiply(part.identity().slerp(quat, k));
    },
    // Lays a line that was drawn from 0 to 1 along x between two places.
    aim(mesh, from, to, thick = 1) {
      u.copy(to).sub(from);
      mesh.position.copy(from);
      mesh.scale.set(Math.max(u.length(), 0.001), thick, thick);
      mesh.quaternion.setFromUnitVectors(v.set(1, 0, 0), u.normalize());
    },
    // An open mouth: a rosy hollow with a tongue between her lips.
    lips() {
      if (!parts.lips) return (k) => parts.jaw?.rotation.set(0.62 * k, 0, 0);
      const [top, middle, low] = parts.lips,
        n = top.length,
        pos = new Float32Array(n * 15),
        tone = new Float32Array(n * 20),
        index = [],
        [deep, rose, tongue] = ['#7c2350', '#b8406f', '#ff96ad'].map(rgb);
      for (let i = 0; i < n; i++) {
        // Upper lip, hollow, tongue, tongue's rim, lower lip.
        [deep, deep, tongue, tongue, rose].forEach((c, row) => tone.set([...c, row > 1 && row < 4 ? 0.55 : 0.8], (row * n + i) * 4));
        if (i) for (let row = 0; row < 4; row++) index.push(row * n + i - 1, (row + 1) * n + i - 1, row * n + i, row * n + i, (row + 1) * n + i - 1, (row + 1) * n + i);
      }
      const geo = sheet({ tone: [tone, 4], normal: [Array.from({ length: n * 5 }, () => [0, 0.2, 0.98]).flat(), 3] }, index);
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      const holder = group(pet.head, 0, 0, 0, true),
        mesh = new T.Mesh(geo, paint('actor'));
      mesh.frustumCulled = false;
      holder.add(mesh);
      ends.push(() => release(holder));
      return (k) => {
        holder.visible = k > 0.03;
        if (!holder.visible) return;
        for (let i = 0; i < n; i++) {
          const f = (i / (n - 1)) * 2 - 1,
            round = Math.sqrt(Math.max(0, 1 - f * f)),
            at = [0, 0.3, mix(0.9, 0.52, round), 0.94, 1];
          for (let row = 0; row < 5; row++) {
            // Over the skin, by the curve through all three lines.
            const q = at[row] * k,
              [a, b, c] = [(1 - q) * (1 - 2 * q), 4 * q * (1 - q), q * (2 * q - 1)];
            for (let j = 0; j < 3; j++) pos[(row * n + i) * 3 + j] = a * top[i][j] + b * middle[i][j] + c * low[i][j] + (j === 2 ? 0.004 + 0.02 * k * round * Number(row && row < 4) : 0);
          }
        }
        geo.attributes.position.needsUpdate = true;
      };
    },
    // ---- The world around
    // A wave of magic through grass, leaves and flowers: a ring `r` wide, or
    // with `full` everything inside it.
    wave(k, { x = 0, z = 0, r = 0, push = 0, lift = 0, gust = [0, 0], color = '#ffffff', gleam = 0, breadth = 2, full = false } = {}) {
      surge.wave.value = [x + g.position.x, z + g.position.z, r, k];
      surge.gust.value = [...gust, push, full ? 0 : 1];
      surge.gleam.value = [...rgb(color), gleam];
      surge.breadth.value = breadth;
      surge.lift.value = lift;
      stirred = true;
    },
    // Another light over everything, for a moment. It falls less on those who
    // perform: they keep the share `own` of their colours.
    sky(k, light, own = 0.3) {
      passing(k, light, own);
      tinted = k > 0;
    },
    free() {
      for (const end of ends.splice(0)) end();
      release(g);
      if (stirred) surge.wave.value = [0, 0, 0, 0];
      if (tinted) passing(0);
      stirred = tinted = false;
    },
    // Something of the world was lent: here it is given back.
    after: (end) => ends.push(end),
    // For somebody who looks for a place in the sky or on the ground.
    vec,
    scratch: w,
  };
  let stirred = false,
    tinted = false;
  return kit;
}
