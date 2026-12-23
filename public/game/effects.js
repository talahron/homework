import * as T from './three.js';
import { batch, clamp, clock, dice, group, release, rgb } from './shape.js';

// Chapter Two's moving light and water. Each effect is one draw call whose
// motion happens on the graphics chip, whatever the number of its parts.

// Set once by the game. Travelling lights rest for whoever prefers it.
export const motion = { reduced: false };
// Small numbers that glide towards a goal, independent of the frame rate.
export function glide(rate = 7) {
  let value = 0,
    last = 0;
  return (goal, t, snap = false) => {
    const dt = clamp(t - last, 0, 0.1);
    last = t;
    value = snap ? goal : value + (goal - value) * (1 - Math.exp(-dt * rate));
    return value;
  };
}
// The share (0–1) of a spot's own performance that has passed, or -1 at rest.
// `last` is when it was used and `halt` when the player walked away from it.
export function running(spot, t, seconds) {
  const age = t - (spot.last ?? -99);
  if (age < 0 || age >= seconds || spot.halt > spot.last) return -1;
  return age / seconds;
}

// One square for each point { x, y, z, c }, and four numbers of its own.
export function quads(points, extra) {
  const n = points.length,
    pos = new Float32Array(n * 12),
    at = new Float32Array(n * 12),
    tone = new Float32Array(n * 12),
    trait = new Float32Array(n * 16),
    index = new Uint16Array(n * 6);
  points.forEach((p, i) => {
    const c = rgb(p.c ?? '#ffffff'),
      row = extra(p, i);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], k) => {
      const j = i * 4 + k;
      pos.set([x, y, 0], j * 3);
      at.set([p.x ?? 0, p.y ?? 0, p.z ?? 0], j * 3);
      tone.set(c, j * 3);
      trait.set(row, j * 4);
    });
    index.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6);
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('at', new T.BufferAttribute(at, 3));
  geo.setAttribute('tone', new T.BufferAttribute(tone, 3));
  geo.setAttribute('trait', new T.BufferAttribute(trait, 4));
  geo.setIndex(new T.BufferAttribute(index, 1));
  return geo;
}
const star = `
varying vec2 vP;
varying vec3 vTone;
varying float vGlow;
void main() {
  float r = length(vP);
  float d = clamp(1.0 - r, 0.0, 1.0);
  float ray = clamp(1.0 - abs(vP.x) * 9.0 - abs(vP.y), 0.0, 1.0) + clamp(1.0 - abs(vP.y) * 9.0 - abs(vP.x), 0.0, 1.0);
  float core = smoothstep(0.3, 0.05, r);
  gl_FragColor = vec4((vTone * d * d * 0.55 + mix(vTone, vec3(1.0), 0.6) * (core + ray * 0.5)) * vGlow, 1.0);
}`;
// Points of light that wake near a visitor. `follow` lets them drift towards
// her, and `lift` sends them up and around when they are set free.
export function lights(parent, points, { reach = 1.6, base = 0.35, follow = 0 } = {}) {
  const uniforms = {
    time: clock,
    walker: { value: new T.Vector3(99, 0, 99) },
    reach: { value: reach },
    base: { value: base },
    follow: { value: follow },
    boost: { value: 0 },
    lift: { value: 0 },
    heart: { value: new T.Vector3() },
  };
  const mesh = new T.Mesh(
    quads(points, (p, i) => [p.s ?? 0.16, p.phase ?? (i * 0.37) % 1, p.drift ?? 0, p.far ?? 1]),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fragmentShader: star,
      vertexShader: `
attribute vec3 at;
attribute vec3 tone;
attribute vec4 trait;
uniform float time, reach, base, follow, boost, lift;
uniform vec3 walker, heart;
varying vec2 vP;
varying vec3 vTone;
varying float vGlow;
void main() {
  float ph = trait.y * 6.2831;
  vec3 c = at + trait.z * vec3(sin(time * 0.6 + ph), 0.5 * sin(time * 0.9 + ph * 1.7), cos(time * 0.5 + ph * 1.3));
  float d = distance(c.xz, walker.xz);
  float near = exp(-d * d / (reach * reach));
  vec2 side = vec2(cos(time * 1.3 + ph), sin(time * 1.3 + ph)) * (0.9 + 0.5 * trait.y);
  c.xz = mix(c.xz, walker.xz + side, near * follow * 0.75);
  c.y += near * follow * 0.7;
  // Each leaves in its own moment, so they rise as a loose swirling cloud.
  float turn = fract(trait.y * 7.31 + at.y);
  float u = clamp(lift * 1.8 - turn * 0.8, 0.0, 1.0);
  float a = ph * 3.0 + u * (3.0 + 2.0 * turn);
  vec3 up = heart + vec3(cos(a) * (0.35 + (1.6 + 1.5 * turn) * u), 0.5 + (3.4 + 2.2 * turn) * u, sin(a) * (0.3 + 1.7 * u));
  c = mix(c, up, smoothstep(0.0, 0.16, u) * (1.0 - smoothstep(0.82, 1.0, u)));
  float wake = max(near, boost);
  vGlow = (base + (1.35 - base) * wake) * (0.78 + 0.22 * sin(time * 2.7 + ph * 5.0));
  vTone = tone;
  vP = position.xy;
  vec4 p = modelViewMatrix * vec4(c, 1.0);
  p.xy += position.xy * trait.x * (0.72 + 0.6 * wake);
  gl_Position = projectionMatrix * p;
}`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  parent.add(mesh);
  return { mesh, uniforms };
}
// A fountain: drops on ballistic arcs in rings. `power` sets their height.
export function jets(parent, rings, { tone = ['#8fe9ff', '#ffffff'], size = 0.075 } = {}) {
  const points = [];
  for (const { n = 8, per = 7, r = 0.2, out = 0.8, up = 1.4, y = 0.6, turn = 0, c = tone[0] } of rings)
    for (let i = 0; i < n; i++)
      for (let k = 0; k < per; k++) {
        const a = turn + (i / n) * Math.PI * 2;
        points.push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r, c, out, up, a, phase: k / per + i * 0.137 });
      }
  const uniforms = { time: clock, size: { value: size }, power: { value: 0.5 }, hue: { value: new T.Vector3(1, 1, 1) } };
  const mesh = new T.Mesh(
    quads(points, (p) => [p.a, p.phase % 1, p.out, p.up]),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fragmentShader: star,
      vertexShader: `
attribute vec3 at;
attribute vec3 tone;
attribute vec4 trait;
uniform float time, power, size;
uniform vec3 hue;
varying vec2 vP;
varying vec3 vTone;
varying float vGlow;
void main() {
  float u = fract(time * 0.72 + trait.y);
  float rise = trait.w * power;
  vec3 c = at + vec3(cos(trait.x), 0.0, sin(trait.x)) * trait.z * (0.4 + 0.6 * power) * u;
  c.y += rise * (3.4 * u - 3.7 * u * u);
  vGlow = (0.35 + 0.65 * power) * sin(3.1416 * min(1.0, u * 1.06)) * 1.1;
  vTone = tone * hue;
  vP = position.xy;
  vec4 p = modelViewMatrix * vec4(c, 1.0);
  p.xy += position.xy * vec2(size, size * 1.5) * (0.75 + 0.5 * power);
  gl_Position = projectionMatrix * p;
}`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  parent.add(mesh);
  return { mesh, uniforms };
}
// One model in two poses with the same parts, such as a bud and its blossom.
// The shape is blended on the processor, and only while it is moving.
export function morph(parent, build, name) {
  const pose = (k) => {
    const g = group(parent, 0, 0, 0, true);
    build(g, k);
    batch(g, name);
    return g;
  };
  const root = pose(0),
    other = pose(1);
  const mesh = (g) => g.children.find((m) => m.userData.baked).geometry.attributes;
  const from = mesh(root),
    to = mesh(other);
  const p0 = from.position.array.slice(),
    p1 = to.position.array.slice(),
    n0 = from.normal.array.slice(),
    n1 = to.normal.array.slice();
  release(other);
  let now = 0;
  return {
    root,
    set(k) {
      if (Math.abs(k - now) < 0.003 && !(k === 0 && now) && !(k === 1 && now !== 1)) return;
      now = k;
      const p = from.position.array,
        n = from.normal.array;
      for (let i = 0; i < p.length; i++) p[i] = p0[i] + (p1[i] - p0[i]) * k;
      for (let i = 0; i < n.length; i++) n[i] = n0[i] + (n1[i] - n0[i]) * k;
      from.position.needsUpdate = from.normal.needsUpdate = true;
    },
  };
}

// ---- Shared particles ----------------------------------------------------
// Drops, bubbles, steam, sparks, hearts and notes are one small program with
// different numbers, so a new activity never compiles a new shader.
const shapes = { star: 0, soft: 1, drop: 2, bubble: 3, heart: 4, note: 5, leaf: 6 };
const sprayVertex = `
attribute vec3 at;
attribute vec3 tone;
attribute vec4 trait;
uniform float age, power;
uniform vec3 dir, scatter, grow;
uniform vec4 move;
varying vec2 vP;
varying vec4 vTone;
void main() {
  float u = move.w > 0.5 ? clamp(age * move.z - trait.x * 0.35, 0.0, 1.0) : fract(age * move.z + trait.x);
  float a = trait.z * 6.2831;
  vec3 c = at + dir * u * (0.75 + 0.5 * trait.w) + scatter * vec3(cos(a), trait.w * 2.0 - 1.0, sin(a)) * u;
  c.y -= move.x * u * u;
  c.x += move.y * sin(u * 9.0 + a);
  vTone = vec4(tone, power * smoothstep(0.0, 0.1, u) * (1.0 - smoothstep(0.66, 1.0, u)));
  vP = position.xy;
  vec4 p = modelViewMatrix * vec4(c, 1.0);
  vec2 q = position.xy * trait.y * mix(grow.x, grow.y, u) * length(modelMatrix[0].xyz);
  if (abs(grow.z - 2.0) < 0.1) q.x *= 0.55;
  // Leaves turn over and round while they fly.
  if (grow.z > 5.5) {
    float b = a + u * 7.0;
    q.x *= 0.25 + 0.75 * abs(cos(u * 9.0 + a * 3.0));
    q = vec2(q.x * cos(b) - q.y * sin(b), q.x * sin(b) + q.y * cos(b));
  }
  p.xy += q;
  gl_Position = projectionMatrix * p;
}`;
const sprayFragment = `
uniform vec3 grow;
varying vec2 vP;
varying vec4 vTone;
void main() {
  float r = length(vP), k = grow.z, a;
  vec3 c = vTone.rgb;
  if (k < 0.5) {
    float ray = clamp(1.0 - abs(vP.x) * 7.0 - abs(vP.y), 0.0, 1.0) + clamp(1.0 - abs(vP.y) * 7.0 - abs(vP.x), 0.0, 1.0);
    float d = clamp(1.0 - r, 0.0, 1.0);
    a = clamp(d * d * 0.6 + ray + smoothstep(0.32, 0.1, r), 0.0, 1.0);
    c = mix(c, vec3(1.0), 0.7 * smoothstep(0.45, 0.05, r));
  } else if (k < 1.5) {
    float d = clamp(1.0 - r, 0.0, 1.0);
    a = d * d * 0.85;
  } else if (k < 2.5) {
    a = smoothstep(1.0, 0.8, r);
    c = mix(c, vec3(1.0), 0.8 * smoothstep(0.5, 0.1, length(vP - vec2(-0.25, 0.3))));
  } else if (k < 3.5) {
    a = smoothstep(1.0, 0.92, r) * (0.2 + 0.7 * smoothstep(0.6, 0.94, r));
    a = max(a, smoothstep(0.26, 0.12, length(vP - vec2(-0.36, 0.38))));
    c = mix(c, vec3(1.0), 0.45);
  } else if (k < 4.5) {
    float x = abs(vP.x) * 1.12, y = vP.y * 1.1 + 0.12 - 0.72 * sqrt(x);
    a = smoothstep(0.62, 0.5, x * x + y * y);
    c = mix(c, vec3(1.0), 0.55 * smoothstep(0.3, 0.05, length(vP - vec2(-0.36, 0.34))));
  } else if (k > 5.5) {
    float w = 0.5 * (1.0 - vP.y * vP.y) * (1.0 + 0.35 * vP.y);
    a = smoothstep(0.0, 0.07, w - abs(vP.x));
    c = mix(c, vec3(1.0), 0.3 * smoothstep(0.1, 0.02, abs(vP.x)) + 0.25 * smoothstep(-0.2, 1.0, vP.y));
  } else {
    a = smoothstep(0.36, 0.29, length((vP - vec2(-0.2, -0.55)) * vec2(0.8, 1.0)));
    a = max(a, step(abs(vP.x - 0.08), 0.065) * step(-0.55, vP.y) * step(vP.y, 0.82));
    a = max(a, smoothstep(0.17, 0.1, abs(vP.y - 0.7 + (vP.x - 0.08) * 0.75)) * step(0.08, vP.x) * step(vP.x, 0.52));
  }
  gl_FragColor = vec4(c, a * vTone.a);
}`;
// A cloud of `n` particles. They start inside `spread`, travel along `dir`,
// drift apart by `scatter` and sink by `fall`. set(age, power) moves them.
export function spray(
  parent,
  n,
  { shape = 'star', colors = ['#ffffff'], size = 0.1, spread = [0, 0, 0], dir = [0, 1, 0], scatter = [0.3, 0.2, 0.3], fall = 0, wobble = 0, rate = 0.8, once = false, grow = [1, 1], seed = 1 } = {},
) {
  const random = dice(seed),
    points = Array.from({ length: n }, (_, i) => ({
      x: (random() * 2 - 1) * spread[0],
      y: (random() * 2 - 1) * spread[1],
      z: (random() * 2 - 1) * spread[2],
      c: colors[i % colors.length],
      row: [(i * 0.618034) % 1, size * (0.7 + 0.6 * random()), random(), random()],
    }));
  const uniforms = {
    age: { value: 0 },
    power: { value: 0 },
    dir: { value: new T.Vector3(...dir) },
    scatter: { value: new T.Vector3(...scatter) },
    grow: { value: new T.Vector3(...grow, shapes[shape]) },
    move: { value: [fall, wobble, rate, Number(once)] },
  };
  const mesh = new T.Mesh(
    quads(points, (p) => p.row),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: sprayVertex,
      fragmentShader: sprayFragment,
      transparent: true,
      depthWrite: false,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.visible = false;
  parent.add(mesh);
  return {
    mesh,
    set(age, power) {
      mesh.visible = power > 0.01;
      uniforms.age.value = age;
      uniforms.power.value = power;
    },
  };
}
const cometVertex = `
attribute vec3 at;
attribute vec3 tone;
attribute vec4 trait;
uniform float f, turns;
uniform vec2 size;
varying vec2 vP;
varying vec3 vTone;
varying float vGlow;
varying float vHead;
void main() {
  float s = f * 1.2 - trait.y;
  float a = 6.2831 * (trait.x + turns * s) + at.x;
  float r = size.x * (0.4 + 0.6 * sin(3.1416 * clamp(s, 0.0, 1.0)));
  vec3 c = vec3(cos(a) * r, size.y * pow(clamp(s, 0.0, 1.0), 0.8), sin(a) * r * 0.8) + at.y * vec3(sin(a * 3.0), cos(a * 5.0), 0.0);
  vGlow = trait.w * smoothstep(0.0, 0.05, s) * (1.0 - smoothstep(0.85, 1.0, s));
  vHead = step(trait.y, 0.0001);
  vTone = tone;
  vP = position.xy;
  vec4 p = modelViewMatrix * vec4(c, 1.0);
  p.xy += position.xy * trait.z * length(modelMatrix[0].xyz);
  gl_Position = projectionMatrix * p;
}`;
// A bright star in front; behind it soft light that melts into one ribbon.
const cometFragment = `
varying vec2 vP;
varying vec3 vTone;
varying float vGlow;
varying float vHead;
void main() {
  float r = length(vP), d = clamp(1.0 - r, 0.0, 1.0);
  float ray = clamp(1.0 - abs(vP.x) * 9.0 - abs(vP.y), 0.0, 1.0) + clamp(1.0 - abs(vP.y) * 9.0 - abs(vP.x), 0.0, 1.0);
  float core = clamp(smoothstep(0.34, 0.06, r) + ray * 0.7, 0.0, 1.0);
  float a = mix(d * d * 0.85, clamp(d * d * 0.9 + core, 0.0, 1.0), vHead);
  gl_FragColor = vec4(mix(vTone, vec3(1.0), 0.75 * core * vHead), clamp(a * vGlow, 0.0, 1.0));
}`;
// Comets that climb in a spiral, each a bright head with a fading train. They
// draw the golden ribbons of a phoenix and the comet light of a moon rabbit.
export function comets(parent, colors, { count = 3, train = 15, turns = 1.6, radius = 1.4, height = 3.4, size = 0.34 } = {}) {
  const points = [],
    n = train * 2;
  for (let i = 0; i < count; i++)
    for (let k = 0; k < n; k++) {
      const fade = 1 - k / n;
      points.push({ x: 0, y: 0, c: colors[i % colors.length], row: [i / count, k * 0.0062, size * (k ? 0.3 + 0.55 * fade : 1), k ? 0.95 * fade ** 1.5 : 1.2] });
    }
  const uniforms = { f: { value: -1 }, turns: { value: turns }, size: { value: new T.Vector2(radius, height) } };
  const mesh = new T.Mesh(
    quads(points, (p) => p.row),
    new T.ShaderMaterial({ uniforms, vertexShader: cometVertex, fragmentShader: cometFragment, transparent: true, depthWrite: false }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.visible = false;
  parent.add(mesh);
  return {
    mesh,
    set(f) {
      mesh.visible = f > 0 && f < 1 && !motion.reduced;
      uniforms.f.value = f;
    },
  };
}
// A great soft light behind a companion at the height of a celebration: rays of
// a rising sun for the phoenix, rings of a full moon for the rabbit.
const radianceVertex = `
uniform vec2 size;
varying vec2 vP;
void main() {
  vP = position.xy;
  vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  p.xy += position.xy * size.x * length(modelMatrix[0].xyz);
  gl_Position = projectionMatrix * p;
}`;
const radianceFragment = `
uniform vec2 size;
uniform vec3 inner, outer;
uniform float age, power;
varying vec2 vP;
void main() {
  float r = length(vP), a = atan(vP.y, vP.x), soft = clamp(1.0 - r, 0.0, 1.0);
  float rays = 0.42 + 0.48 * cos(a * 14.0 + age * 0.7) + 0.24 * cos(a * 9.0 - age * 0.5);
  float rings = 0.3 + 0.9 * exp(-pow((r - 0.56) * 26.0, 2.0)) + 0.6 * exp(-pow((r - 0.76) * 40.0, 2.0)) + 0.5 * pow(abs(cos(a * 4.0 + age * 0.3)), 24.0);
  float light = soft * soft * 0.95 + soft * mix(rays, rings, size.y) * smoothstep(0.06, 0.3, r) * 1.15;
  // She stands on the ground, so the light fades out before it reaches it.
  light *= smoothstep(-0.5, -0.1, vP.y);
  gl_FragColor = vec4(mix(outer, inner, soft * soft), clamp(light, 0.0, 1.0) * power);
}`;
export function radiance(parent, inner, outer, size, moon) {
  const uniforms = { inner: { value: new T.Vector3(...rgb(inner)) }, outer: { value: new T.Vector3(...rgb(outer)) }, size: { value: new T.Vector2(size, Number(moon)) }, age: { value: 0 }, power: { value: 0 } },
    geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({ uniforms, vertexShader: radianceVertex, fragmentShader: radianceFragment, transparent: true, depthWrite: false }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.visible = false;
  parent.add(mesh);
  return {
    mesh,
    set(age, power) {
      mesh.visible = power > 0.01;
      uniforms.age.value = age;
      uniforms.power.value = power;
    },
  };
}
const wakeVertex = `
attribute vec3 at;
attribute vec3 tone;
attribute vec4 trait;
attribute float born;
uniform float now;
varying vec2 vP;
varying vec3 vTone;
varying float vGlow;
varying float vHead;
void main() {
  float u = (now - born) / 1.5;
  vec3 c = at + vec3(0.12 * sin(now * 2.0 + trait.x * 20.0), -0.35 * u, 0.0);
  vGlow = u < 0.0 || u > 1.0 ? 0.0 : (1.0 - u) * (1.0 - u) * 1.15;
  vHead = step(0.72, trait.x);
  vTone = tone;
  vP = position.xy;
  vec4 p = modelViewMatrix * vec4(c, 1.0);
  p.xy += position.xy * trait.y * (0.55 + 0.45 * (1.0 - u));
  gl_Position = projectionMatrix * p;
}`;
// Light left behind in the air by whoever flies or leaps past: sparks, and with
// `ribbons` also one band of light behind every place she names. A band is made
// of the same squares as the sparks, only that each one reaches from the place
// where she was to the place where she is.
export function wake(parent, colors, n = 30, ribbons = false) {
  const geo = quads(Array.from({ length: n }, () => ({})), () => [0, 0, 0, 0]),
    born = new T.BufferAttribute(new Float32Array(n * 4).fill(-99), 1),
    { position, at, trait, tone } = geo.attributes,
    gold = [rgb('#ffdc6e'), rgb('#ffdc6e'), rgb('#ffb978')],
    paints = colors.map((c) => rgb(c)),
    uniforms = { now: { value: 0 } };
  geo.setAttribute('born', born);
  const mesh = new T.Mesh(
    geo,
    // A band turns over in a curve, so both of its faces are drawn (side 2).
    new T.ShaderMaterial({ uniforms, vertexShader: wakeVertex, fragmentShader: cometFragment, transparent: true, depthWrite: false, side: 2 }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  parent.add(mesh);
  let next = 0,
    count = 0,
    last = -9,
    spark = -9,
    wave = null;
  const before = [],
    corner = (k, x, y, z, u, v, t, seed, size, c) => {
      const i = next * 4 + k;
      tone.setXYZ(i, ...c);
      position.setXY(i, u, v);
      at.setXYZ(i, x, y, z);
      trait.setXY(i, seed, size);
      born.setX(i, t);
    },
    turn = () => {
      next = (next + 1) % n;
    };
  function drop(t, x, y, z, size = 1) {
    const seed = (count * 0.618) % 1,
      s = (0.2 + 0.16 * ((count * 0.37) % 1)) * size,
      c = paints[count % paints.length];
    corner(0, x, y, z, -1, -1, t, seed, s, c);
    corner(1, x, y, z, 1, -1, t, seed, s, c);
    corner(2, x, y, z, 1, 1, t, seed, s, c);
    corner(3, x, y, z, -1, 1, t, seed, s, c);
    count++;
    turn();
  }
  // From where she was to where she is, always broad on the screen.
  function band(t, k, { x, y, z }, camera, size) {
    const was = before[k],
      e = camera.matrixWorld.elements,
      here = { x, y, z, u: 0, v: 0, t };
    before[k] = here;
    if (!was || t - was.t > 0.2) return;
    const [dx, dy, dz] = [x - was.x, y - was.y, z - was.z],
      a = e[0] * dx + e[1] * dy + e[2] * dz,
      b = e[4] * dx + e[5] * dy + e[6] * dz,
      long = Math.hypot(a, b);
    if (long < 0.001) Object.assign(here, { u: was.u, v: was.v });
    else Object.assign(here, { u: -b / long, v: a / long });
    if (here.u * was.u + here.v * was.v < 0) Object.assign(here, { u: -here.u, v: -here.v });
    corner(0, was.x, was.y, was.z, -was.u, -was.v, was.t, 0.2 * k, size, gold[k]);
    corner(1, x, y, z, -here.u, -here.v, t, 0.2 * k, size, gold[k]);
    corner(2, x, y, z, here.u, here.v, t, 0.2 * k, size, gold[k]);
    corner(3, was.x, was.y, was.z, was.u, was.v, was.t, 0.2 * k, size, gold[k]);
    turn();
  }
  return {
    mesh,
    // A ring of light that runs over the grass.
    ring(t, x, y, z) {
      wave = { t, x, y, z };
    },
    // `places` tells where light is left behind, and `loose` how far around.
    update(t, places, active, loose = 0.4, camera) {
      uniforms.now.value = t;
      mesh.visible = t - last < 1.6;
      const age = wave ? t - wave.t : 9;
      if (motion.reduced || t - last < (ribbons ? 0.03 : 0.05) || !(active || age < 0.4)) return;
      last = t;
      const sparks = !ribbons || t - spark > 0.09;
      if (sparks) spark = t;
      if (active)
        places().forEach((p, k) => {
          if (ribbons) band(t, k, p, camera, k < 2 ? 0.24 : 0.4);
          if (!sparks) return;
          const a = count * 2.4;
          drop(t, p.x + loose * Math.cos(a), p.y + 0.875 * loose * Math.sin(a * 1.7), p.z - 0.75 * loose + 0.5 * loose * Math.sin(a), ribbons ? 0.8 : 1);
        });
      if (age < 0.4 && sparks)
        for (let i = 0, r = 0.5 + 5 * age; i < 11; i++) {
          const a = i * 0.571 + age * 9;
          drop(t, wave.x + r * Math.cos(a), wave.y + 0.12 * Math.sin(a * 3), wave.z + 0.75 * r * Math.sin(a), 0.85);
        }
      position.needsUpdate = at.needsUpdate = trait.needsUpdate = tone.needsUpdate = born.needsUpdate = true;
    },
  };
}
