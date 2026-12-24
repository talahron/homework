import * as T from './three.js';

// The storybook kit. Every opaque model is modelled from the helpers below
// and baked by batch() into one vertex-coloured mesh per moving part, drawn by
// one small shader. Gradients, contact darkening, glow and wind are stored in
// the vertices, so a richly painted island costs an older phone fewer draw
// calls than separate plain meshes, with no lights, shadow maps or image files.
export const pi = Math.PI,
  tau = pi * 2;
export const vec = (x, y, z) => new T.Vector3(x, y, z);
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
// three.js works out the place of every object again before every picture, and
// with it the places of all objects below. Hardly anything in a world moves at
// any one moment, so these look first whether they have been moved at all. The
// scene itself must stand still for that (see `mount` in play.js).
const calm = (Base) =>
  class extends Base {
    updateMatrix() {
      const { position: p, quaternion: q, scale: s, parent } = this,
        k = (this.known ??= new Float64Array(10));
      if (
        this.under === parent &&
        k[0] === p.x && k[1] === p.y && k[2] === p.z &&
        k[3] === q.x && k[4] === q.y && k[5] === q.z && k[6] === q.w &&
        k[7] === s.x && k[8] === s.y && k[9] === s.z
      )
        return;
      this.under = parent;
      k[0] = p.x;
      k[1] = p.y;
      k[2] = p.z;
      k[3] = q.x;
      k[4] = q.y;
      k[5] = q.z;
      k[6] = q.w;
      k[7] = s.x;
      k[8] = s.y;
      k[9] = s.z;
      super.updateMatrix();
    }
  };
const Mesh = calm(T.Mesh);
class Group extends calm(T.Group) {
  // Most groups only held shapes that were baked into a larger mesh. An empty
  // one is taken out of the tree, so that nobody visits it before every picture.
  // It still knows where it belongs, and is back as soon as it holds something.
  rest() {
    const { children } = this.parent,
      i = children.indexOf(this);
    if (i >= 0) children.splice(i, 1);
    this.away = true;
  }
  add(...things) {
    if (this.away) {
      this.away = false;
      this.parent.children.push(this);
    }
    return super.add(...things);
  }
}
export function group(parent, x = 0, y = 0, z = 0, live = false) {
  const g = new Group();
  g.position.set(x, y, z);
  g.userData.live = live;
  parent?.add(g);
  return g;
}
// A small deterministic generator. Scenery is identical on every visit.
export function dice(seed = 1) {
  let s = seed * 7919 + 13;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// Resource ownership. Cached geometries, materials and textures are shared
// by every model on the page and are registered here; release() never
// disposes them. Everything else (batched geometry, swept tubes, per-object
// materials) belongs to the model that created it.
const materials = new Map(),
  forms = new Map(),
  shared = new WeakSet();
export function share(resource) {
  shared.add(resource);
  return resource;
}
function form(key, make) {
  if (!forms.has(key)) forms.set(key, share(make()));
  return forms.get(key);
}
function cached(key, make) {
  if (!materials.has(key)) materials.set(key, share(make()));
  return materials.get(key);
}

// ---- Colour -------------------------------------------------------------
// Colours are mixed and lit in display space, so a hex value in a builder is
// the colour on the screen and matches the same value in the SVG.
const inks = new Map();
export function rgb(c) {
  if (typeof c !== 'string') return c;
  if (!inks.has(c)) inks.set(c, [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));
  return inks.get(c);
}
export const blend = (a, b, k) => {
  const x = rgb(a),
    y = rgb(b);
  return [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k];
};
// A tint is a colour, a [bottom, top] pair, a function of the local point, or
// an object adding effects: glow (0–1 unlit), sway (wind), shine, facet, and
// flow: a wave that travels along a plume and grows towards its tip.
export const tint = (c, effects) => ({ c, ...effects });
export const lit = (c, glow = 1) => ({ c, glow });

// ---- Light --------------------------------------------------------------
export const clock = { value: 0 };
const moods = {
  // Alpine sunrise: honey light, lilac shade, a peach rim from the low sun.
  advanced: { light: [1.09, 1.03, 0.96], shade: [0.66, 0.62, 0.86], rim: [1.0, 0.72, 0.56], fill: [0.05, 0.08, 0.14] },
  // Nebula night: pearl light, violet shade, an aqua rim from the small planet.
  beginner: { light: [1.05, 1.0, 1.1], shade: [0.6, 0.53, 0.9], rim: [0.48, 0.86, 1.0], fill: [0.09, 0.05, 0.16] },
};
// The hour of the day colours all of that: by day it is white, at sunset warm,
// and at night only the moon is left. `dusk` is the same for painted pictures.
// Lamps, sparks, windows and crystals keep the light they have.
export const dusk = { value: [1, 1, 1] };
const noon = { light: [1, 1, 1], shade: [1, 1, 1], rim: [1, 1, 1], fill: [1, 1, 1], dusk: [1, 1, 1] },
  sunset = { light: [1.03, 0.8, 0.64], shade: [0.94, 0.68, 0.72], rim: [1.25, 0.86, 0.62], fill: [1.5, 0.75, 0.7], dusk: [1.02, 0.76, 0.66] },
  moonlight = { light: [0.29, 0.34, 0.58], shade: [0.2, 0.22, 0.44], rim: [0.36, 0.5, 0.86], fill: [0.4, 0.5, 0.9], dusk: [0.2, 0.22, 0.45] };
// A show may tint the light of the hour for a while (`passing`), and send a
// wave of magic through all that is painted: `wave` is its middle x, z, how far
// it has come and how strong it is, `gust` how it bends what the wind can move
// (x, z, outwards) and whether it is a ring (1) or a full circle (0), `lift` how
// it makes the same things stretch, and `gleam` the colour that it brings and
// how much of it. With 1 more than that it brings all colours, one after the
// other from its middle outwards.
let hour = noon,
  cast = null;
const still = { value: [0, 0, 0, 0] };
export const surge = { wave: { value: [0, 0, 0, 0] }, gust: { value: [0, 0, 0, 1] }, gleam: { value: [1, 1, 1, 0] }, breadth: { value: 1 }, lift: { value: 0 } };
const themes = new Map();
function theme(name) {
  if (!themes.has(name)) {
    const day = moods[name] ?? between(0.5);
    themes.set(name, { day, actor: name === 'actor', lights: Object.fromEntries(Object.keys(day).map((k) => [k, { value: [0, 0, 0] }])) });
    relight(themes.get(name));
  }
  return themes.get(name);
}
function between(k) {
  return Object.fromEntries(Object.keys(moods.advanced).map((key) => [key, blend(moods.advanced[key], moods.beginner[key], k)]));
}
const tinted = (key, own = 0) => (cast ? hour[key].map((v, i) => v * (1 + ((cast.light[key] ?? noon[key])[i] - 1) * cast.k * (1 - own))) : hour[key]);
function relight({ day, lights, actor }) {
  for (const key in lights) {
    const now = tinted(key, actor && cast ? cast.own : 0);
    lights[key].value = day[key].map((v, i) => v * now[i]);
  }
}
function relightAll() {
  dusk.value = tinted('dusk');
  for (const all of themes.values()) relight(all);
}
// `light` holds what each part of the light is multiplied by, as in `sunset`
// above. The characters keep the share `own` of the light that they have. It is
// gone again with k = 0.
export function passing(k, light, own = 0) {
  if (!k && !cast) return;
  cast = k ? { k, light, own } : null;
  relightAll();
}
// The character is lit by the island around it, blended along the bridge.
export function mood(name, k) {
  const all = theme(name);
  all.day = between(k);
  relight(all);
}
// How far the evening has come and then the night, each from 0 to 1.
export const today = { evening: 0, night: 0 };
export function daytime(evening, night) {
  Object.assign(today, { evening, night });
  hour = Object.fromEntries(Object.keys(noon).map((key) => [key, blend(blend(noon[key], sunset[key], evening), moonlight[key], night)]));
  relightAll();
}
// Parts that move by themselves can still share one draw call (rig.js). Each
// point then carries the number of its part, and the places of all parts are
// handed over together, three rows for each. Every other mesh has one place.
export const joints = { most: 40 };
const placing = `
#ifdef PARTS
uniform vec4 pose[PARTS * 3];
vec4 across, up, along;
void join(float part) {
  int i = int(part + 0.5) * 3;
  across = pose[i];
  up = pose[i + 1];
  along = pose[i + 2];
}
vec3 place(vec3 p) {
  vec4 q = vec4(p, 1.0);
  return vec3(dot(across, q), dot(up, q), dot(along, q));
}
vec3 aim(vec3 n) { return vec3(dot(across.xyz, n), dot(up.xyz, n), dot(along.xyz, n)); }
float scale() { return length(vec3(across.x, up.x, along.x)); }
#else
#define join(part)
vec3 place(vec3 p) { return (modelMatrix * vec4(p, 1.0)).xyz; }
vec3 aim(vec3 n) { return mat3(modelMatrix) * n; }
float scale() { return length(modelMatrix[0].xyz); }
#endif
`;
// With `pose` a material draws a rig, otherwise an ordinary mesh.
const brush = (vertexShader, fragmentShader, uniforms, look, pose) =>
  new T.ShaderMaterial({
    vertexShader: placing + vertexShader,
    fragmentShader,
    uniforms: pose ? { ...uniforms, pose: { value: pose } } : uniforms,
    defines: pose ? { PARTS: joints.most } : {},
    ...look,
  });
const vertex = `
attribute vec4 tone;
attribute vec4 fx;
attribute vec4 facing;
uniform float time, breadth, lift;
uniform vec4 wave, gust, gleam;
varying vec4 vTone;
varying vec4 vLit;
varying float vShine;
const vec3 sun = vec3(-0.42, 0.72, 0.55);
const vec3 back = vec3(0.62, 0.34, -0.71);
void main() {
  // The fourth byte of the normal is free, so it holds the number of the part.
  join(facing.w * 127.0);
  vec4 w = vec4(place(position), 1.0);
  if (fx.x > 0.0) {
    float a = time * 1.6 + w.x * 0.55 + w.z * 0.35 + fx.y * 6.3;
    w.x += fx.x * (sin(a) + 0.35 * sin(a * 2.3 + 1.0)) * 0.7;
    w.z += fx.x * cos(a * 0.8) * 0.25;
  }
  // A mesh without this attribute reads w = 1, so 1 means no flow.
  if (fx.w < 0.998) {
    float flow = 1.0 - fx.w,
      b = time * 2.1 - flow * 5.2 + fx.y * 6.3;
    w.xyz += flow * scale() * vec3(0.09 * sin(b * 0.7 + 1.0), 0.16 * sin(b), 0.11 * cos(b * 0.8));
  }
  vTone = tone;
  if (wave.w > 0.0) {
    vec2 away = w.xz - wave.xy;
    float far = length(away), k = (far - wave.z) / breadth;
    if (k < 0.0) k *= gust.w;
    k = wave.w * exp(-k * k);
    w.xz += (gust.xy + away * gust.z / max(far, 0.2)) * fx.x * k;
    w.y += lift * fx.x * k;
    bool all = gleam.w > 1.0;
    k *= all ? gleam.w - 1.0 : gleam.w;
    vec3 hue = all ? 0.64 + 0.36 * cos(far * 0.8 - wave.z * 0.6 + vec3(0.0, 2.1, 4.2)) : gleam.rgb;
    vTone = vec4(mix(tone.rgb, hue, k), max(tone.a, k * 0.7));
  }
  vec3 n = normalize(aim(normal));
  vec3 v = normalize((viewMatrix * vec4(n, 0.0)).xyz);
  vLit = vec4(dot(n, sun), n.y, v.z, dot(n, back));
  vShine = fx.z * max(0.0, dot(v, vec3(-0.31, 0.55, 0.775)));
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const fragment = `
uniform vec3 light;
uniform vec3 shade;
uniform vec3 rim;
uniform vec3 fill;
uniform float opacity;
varying vec4 vTone;
varying vec4 vLit;
varying float vShine;
void main() {
  float k = smoothstep(-0.45, 0.85, vLit.x);
  vec3 c = vTone.rgb * mix(shade, light, k);
  c += fill * max(vLit.y, 0.0) * 0.6;
  float edge = 1.0 - clamp(vLit.z, 0.0, 1.0);
  c += rim * edge * edge * edge * (0.12 + 0.5 * max(vLit.w, 0.0));
  float s = vShine * vShine; s *= s; s *= s;
  c += vec3(1.0, 0.98, 0.94) * s * s * 0.85;
  gl_FragColor = vec4(mix(c, vTone.rgb, vTone.a), opacity);
}`;
// three.js writes into the program itself whether paint is solid, unless it is
// told not to blend at all. That way solid and see-through paint are drawn by
// the same program, and nothing has to be prepared when a wall fades.
const [solidly, blended] = [0, 1];
export function thin(material, opacity) {
  material.uniforms.opacity.value = opacity;
  material.transparent = opacity < 1;
  material.blending = opacity < 1 ? blended : solidly;
}
function art(name, own, pose) {
  // The companions themselves stand in the middle of it and are not touched.
  const magic = name === 'actor' ? { ...surge, wave: still } : surge;
  const make = () => brush(vertex, fragment, { ...theme(name).lights, ...magic, time: clock, opacity: { value: 1 } }, { blending: solidly }, pose);
  return own ? make() : cached('art/' + name, make);
}
// The same paint for a mesh that a model shapes by itself every frame.
export const paint = (name) => art(name, true);
// Fade a model that has its own material (a house in front of the player).
export function veil(root, opacity) {
  root.traverse((m) => {
    // Its contact shadows and lights share materials with the island, so they
    // step aside while the walls are see-through.
    if (m.userData.soft) m.visible = opacity === 1;
    if (!m.isMesh || !m.material.uniforms.opacity || shared.has(m.material)) return;
    if (m.userData.lamp) {
      m.material.opacity = (m.userData.full ??= m.material.opacity) * opacity;
      return;
    }
    thin(m.material, opacity);
    m.material.depthWrite = opacity === 1;
  });
}

// ---- Pictures -----------------------------------------------------------
// Painted pictures, soft spots, lamps and plain colours are one short program.
// The materials of three.js would be five long ones, and the graphics chip has
// to prepare every program before its first use.
const pictureVertex = `
uniform float front;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  // The light of a lamp faces the player from every side.
  if (front > 0.5) {
    p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    p.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
  }
  gl_Position = projectionMatrix * p;
}`;
const pictureFragment = `
uniform sampler2D map;
uniform vec3 ink, dusk;
uniform float opacity, plain;
varying vec2 vUv;
void main() {
  gl_FragColor = mix(texture2D(map, vUv), vec4(1.0), plain) * vec4(ink * dusk, opacity);
}`;
const always = { value: [1, 1, 1] };
// Without a map it is a plain colour. The opacity can be changed like that of
// any material of three.js.
export function picture(map, { color = '#ffffff', opacity = 1, opaque = false, front = false, bright = false } = {}) {
  const uniforms = { map: { value: map }, ink: { value: rgb(color) }, dusk: bright ? always : dusk, opacity: { value: opacity }, front: { value: +front }, plain: { value: +!map } };
  const material = new T.ShaderMaterial({
    vertexShader: pictureVertex,
    fragmentShader: pictureFragment,
    uniforms,
    transparent: !opaque,
    depthWrite: opaque,
    blending: opaque ? solidly : bright ? T.AdditiveBlending : blended,
  });
  return Object.defineProperty(material, 'opacity', {
    get: () => uniforms.opacity.value,
    set: (v) => {
      uniforms.opacity.value = v;
    },
  });
}
// An upright sheet of paper, one wide and one high. `floor` repeats the last
// row of the picture below it.
export const sheet = (floor = 0) =>
  form('sheet' + floor, () => {
    const geo = new T.BufferGeometry(),
      rows = [[-0.5 - floor, 0], [-0.5, 0], [0.5, 1]].slice(floor ? 0 : 1);
    geo.setAttribute('position', new T.Float32BufferAttribute(rows.flatMap(([y]) => [-0.5, y, 0, 0.5, y, 0]), 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(rows.flatMap(([, v]) => [0, v, 1, v]), 2));
    geo.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4].slice(0, floor ? 12 : 6));
    return geo;
  });
export function flat(color, opacity = 1) {
  return cached(color + '/' + opacity, () => {
    const material = picture(null, { color, opacity, opaque: opacity === 1 });
    material.userData.flat = opacity === 1 && color;
    return material;
  });
}

// ---- Forms --------------------------------------------------------------
// A painted shape is only a note for batch(): a form, a tint, a place, a turn
// and a size. An island has four thousand of them, and a mesh of three.js
// would be some twenty objects each, thrown away again a moment later.
const none = Object.freeze([]);
class Part {
  constructor(parent, geometry, tint, x, y, z, w, h, d) {
    this.isObject3D = this.isMesh = true;
    this.parent = parent;
    this.children = none;
    this.geometry = geometry;
    this.userData = { tint };
    this.position = vec(x, y, z);
    this.scale = vec(w, h, d);
    this.pivot = null;
    // Nothing is drawn before it is baked.
    this.visible = false;
  }
  get rotation() {
    return (this.pivot ??= new T.Group()).rotation;
  }
  get quaternion() {
    return (this.pivot ??= new T.Group()).quaternion;
  }
  // Its place under `inverse`, asked for once, by the baker.
  place(inverse, out) {
    const { position: p, scale: s, pivot } = this;
    if (pivot) out.compose(p, pivot.quaternion, s);
    else out.set(s.x, 0, 0, p.x, 0, s.y, 0, p.y, 0, 0, s.z, p.z, 0, 0, 0, 1);
    return out.premultiply(this.parent.matrixWorld).premultiply(inverse);
  }
  // three.js tells an object when it moves to another group.
  dispatchEvent() {}
  updateMatrixWorld() {}
  updateWorldMatrix() {}
  traverse(visit) {
    visit(this);
  }
  removeFromParent() {
    clear([this]);
  }
}
export function solid(g, geo, c, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1) {
  if (!c?.isMaterial) {
    const part = new Part(g, geo, c, x, y, z, w, h, d);
    g.children.push(part);
    return part;
  }
  const m = new Mesh(geo.real?.() ?? geo, c);
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  g.add(m);
  return m;
}
export function oval(g, c, x, y, z, w, h, d, segments = 14) {
  return solid(
    g,
    form('o' + segments, () => new T.SphereGeometry(1, segments, Math.ceil(segments * 0.68))),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  );
}
// A chamfered box: 24 vertices whose normals stay on the faces, so the
// chamfers shade like a soft rounded edge for 44 triangles. Every box is the
// same pattern with other lengths, so the pattern is worked out only once.
function chamfer(w, h, d, r) {
  const s = [w / 2, h / 2, d / 2];
  r = Math.min(r, ...s.map((v) => v * 0.98));
  const pattern = form(r > 0 ? 'chamfer' : 'cuboid', () => cuboid(r > 0 ? 0.5 : 0)),
    corner = pattern.attributes.position.array,
    normal = pattern.attributes.normal.array,
    pos = new Float32Array(72);
  for (let i = 0; i < 72; i++) pos[i] = Math.sign(corner[i]) * (normal[i] ? s[i % 3] : s[i % 3] - r);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(normal, 3));
  geo.setIndex(new T.BufferAttribute(pattern.index.array, 1));
  return geo;
}
function cuboid(r) {
  const s = [1, 1, 1];
  const pos = [],
    normal = [],
    index = [],
    at = {};
  for (let axis = 0; axis < 3; axis++)
    for (const q of [-1, 1])
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const u = (axis + 1) % 3,
          v = (axis + 2) % 3,
          p = [0, 0, 0],
          n = [0, 0, 0];
        p[axis] = q * s[axis];
        p[u] = i * (s[u] - r);
        p[v] = j * (s[v] - r);
        n[axis] = q;
        const corner = [];
        corner[axis] = q;
        corner[u] = i;
        corner[v] = j;
        at[axis + ':' + corner] = pos.length / 3;
        pos.push(...p);
        normal.push(...n);
      }
  const face = (list, out) => {
    const p = list.map((i) => vec(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]));
    const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    if (n.dot(vec(...out)) < 0) list.reverse();
    index.push(list[0], list[1], list[2]);
    if (list[3] !== undefined) index.push(list[0], list[2], list[3]);
  };
  const signs = [-1, 1];
  for (let a = 0; a < 3; a++)
    for (const q of signs) {
      const n = [0, 0, 0];
      n[a] = q;
      const start = (a * 2 + (q > 0)) * 4;
      face([start, start + 1, start + 2, start + 3], n);
    }
  if (r > 0) {
    for (let e = 0; e < 3; e++) {
      const a = (e + 1) % 3,
        b = (e + 2) % 3;
      for (const i of signs)
        for (const j of signs) {
          const c = (k) => {
            const p = [];
            p[e] = k;
            p[a] = i;
            p[b] = j;
            return p;
          };
          const n = [0, 0, 0];
          n[a] = i;
          n[b] = j;
          face([at[a + ':' + c(-1)], at[a + ':' + c(1)], at[b + ':' + c(1)], at[b + ':' + c(-1)]], n);
        }
    }
    for (const i of signs)
      for (const j of signs)
        for (const k of signs) face([0, 1, 2].map((a) => at[a + ':' + [i, j, k]]), [i, j, k]);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  geo.setIndex(index);
  return geo;
}
export function box(g, c, x, y, z, w, h, d, r = 0.04) {
  return solid(g, form(['b', w, h, d, r].join(), () => chamfer(w, h, d, r)), c, x, y, z);
}
// A flat stone set in the ground: a top and a low side, no underside.
export function slab(g, c, x, y, z, w, h, d, n = 6) {
  const make = () => {
    const pos = [0, 1, 0],
      index = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * tau;
      pos.push(Math.cos(a) * 0.92, 1, Math.sin(a) * 0.92, Math.cos(a) * 1.06, 0, Math.sin(a) * 1.06);
      const p = 1 + i * 2,
        q = 1 + ((i + 1) % n) * 2;
      index.push(0, q, p, p, q, p + 1, q, q + 1, p + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(index);
    return geo;
  };
  return solid(g, form('slab' + n, make), c?.c ? { facet: true, ...c } : { c, facet: true }, x, y, z, w, h, d);
}
export function cone(g, c, x, y, z, top, base, h, n = 16) {
  return solid(
    g,
    form('c' + [top, base, n].join(), () => new T.CylinderGeometry(top, base, 1, n)),
    c,
    x,
    y,
    z,
    1,
    h,
    1,
  );
}
export function diamond(g, c, x, y, z, w, h = w * 1.35, d = w * 0.6) {
  return solid(g, form('gem', () => new T.OctahedronGeometry(1)), c, x, y, z, w, h, d);
}
// A cut crystal: a tapering prism with a pointed tip between two points.
export function prism(g, c, from, to, r, sides = 6) {
  const a = vec(...from),
    axis = vec(...to).sub(a),
    len = axis.length();
  const geo = form('prism' + sides, () =>
    new T.LatheGeometry([[0, 0], [0.72, 0], [1, 0.68], [0, 1]].map((p) => new T.Vector2(...p)), sides),
  );
  const m = solid(g, geo, c?.c ? { facet: true, ...c } : { c, facet: true }, a.x, a.y, a.z, r, len, r);
  m.quaternion.setFromUnitVectors(vec(0, 1, 0), axis.divideScalar(len));
  return m;
}
export function ring(g, c, x, y, z, r, size, stretch = 1, horizontal = false, sides = 6, steps = 32) {
  const m = solid(
    g,
    form(['r', r, size, sides, steps].join(), () => new T.TorusGeometry(r, size, sides, steps)),
    c,
    x,
    y,
    z,
    1,
    stretch,
    1,
  );
  if (horizontal) m.rotation.x = pi / 2;
  return m;
}
// The Catmull-Rom curve of three.js, with the terms of every stretch worked out
// once instead of at each of the few hundred steps that measure its length.
// Returns places along it, evenly spaced by length or by parameter, and a
// frame at each that never twists (three.js, computeFrenetFrames).
const measure = 200;
function track(points, count, { even = false, soft = false } = {}) {
  const n = points.length - 1,
    terms = new Float64Array(n * 12),
    far = (i, j, a) => 2 * points[i][a] - points[j][a];
  for (let i = 0; i < n; i++) {
    const b = points[i],
      c = points[i + 1],
      d = i + 2 <= n ? points[i + 2] : [0, 1, 2].map((a) => far(n, n - 1, a)),
      // Two points alone share one imagined neighbour.
      a = i ? points[i - 1] : n === 1 ? d : [0, 1, 2].map((k) => far(0, 1, k));
    let u = 1,
      v = 1,
      w = 1;
    if (soft) {
      // Centripetal: the time between two points grows with the root of the way.
      const gap = (p, q) => ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2) ** 0.25;
      v = gap(b, c);
      if (v < 1e-4) v = 1;
      u = gap(a, b);
      if (u < 1e-4) u = v;
      w = gap(c, d);
      if (w < 1e-4) w = v;
    }
    for (let k = 0; k < 3; k++) {
      const p = b[k],
        q = c[k],
        s = soft ? ((p - a[k]) / u - (q - a[k]) / (u + v) + (q - p) / v) * v : (q - a[k]) * 0.5,
        e = soft ? ((q - p) / v - (d[k] - p) / (v + w) + (d[k] - q) / w) * v : (d[k] - p) * 0.5,
        at = i * 12 + k * 4;
      terms[at] = p;
      terms[at + 1] = s;
      terms[at + 2] = -3 * p + 3 * q - 2 * s - e;
      terms[at + 3] = 2 * p - 2 * q + s + e;
    }
  }
  let x = 0,
    y = 0,
    z = 0;
  const go = (t) => {
    const f = n * t,
      i = Math.min(n - 1, Math.floor(f)),
      k = f - i,
      at = i * 12;
    x = terms[at] + k * (terms[at + 1] + k * (terms[at + 2] + k * terms[at + 3]));
    y = terms[at + 4] + k * (terms[at + 5] + k * (terms[at + 6] + k * terms[at + 7]));
    z = terms[at + 8] + k * (terms[at + 9] + k * (terms[at + 10] + k * terms[at + 11]));
  };
  const lengths = new Float64Array(measure + 1);
  go(0);
  for (let i = 1; i <= measure; i++) {
    const px = x,
      py = y,
      pz = z;
    go(i / measure);
    lengths[i] = lengths[i - 1] + Math.sqrt((x - px) ** 2 + (y - py) ** 2 + (z - pz) ** 2);
  }
  const path = new Float64Array(count * 3 + 3),
    normals = new Float64Array(count * 3 + 3),
    binormals = new Float64Array(count * 3 + 3);
  let tx = 0,
    ty = 0,
    tz = 0,
    nx = 0,
    ny = 0,
    nz = 0;
  for (let i = 0, low = 0; i <= count; i++) {
    // The parameter at this share of the whole length.
    const goal = (i / count) * lengths[measure];
    while (low < measure - 1 && lengths[low + 1] <= goal) low++;
    const t = i === count ? 1 : (low + (goal - lengths[low]) / (lengths[low + 1] - lengths[low] || 1)) / measure;
    go(even ? t : i / count);
    path[i * 3] = x;
    path[i * 3 + 1] = y;
    path[i * 3 + 2] = z;
    go(Math.max(0, t - 1e-4));
    const ax = x,
      ay = y,
      az = z;
    go(Math.min(1, t + 1e-4));
    const ox = tx,
      oy = ty,
      oz = tz,
      q = 1 / (Math.sqrt((x - ax) ** 2 + (y - ay) ** 2 + (z - az) ** 2) || 1);
    tx = (x - ax) * q;
    ty = (y - ay) * q;
    tz = (z - az) * q;
    if (!i) {
      // Any direction across the start will do: the axis it leans to least.
      const u = Math.abs(tx),
        v = Math.abs(ty),
        w = Math.abs(tz),
        a = w <= u && w <= v ? [0, 0, 1] : v <= u ? [0, 1, 0] : [1, 0, 0];
      let cx = ty * a[2] - tz * a[1],
        cy = tz * a[0] - tx * a[2],
        cz = tx * a[1] - ty * a[0];
      const k = 1 / (Math.sqrt(cx * cx + cy * cy + cz * cz) || 1);
      cx *= k;
      cy *= k;
      cz *= k;
      nx = ty * cz - tz * cy;
      ny = tz * cx - tx * cz;
      nz = tx * cy - ty * cx;
    } else {
      // Turn the last frame by as much as the direction has turned.
      let cx = oy * tz - oz * ty,
        cy = oz * tx - ox * tz,
        cz = ox * ty - oy * tx;
      const len = Math.sqrt(cx * cx + cy * cy + cz * cz);
      if (len > Number.EPSILON) {
        cx /= len;
        cy /= len;
        cz /= len;
        const a = Math.acos(clamp(ox * tx + oy * ty + oz * tz, -1, 1)),
          cos = Math.cos(a),
          sin = Math.sin(a),
          dot = (cx * nx + cy * ny + cz * nz) * (1 - cos),
          mx = nx * cos + (cy * nz - cz * ny) * sin + cx * dot,
          my = ny * cos + (cz * nx - cx * nz) * sin + cy * dot;
        nz = nz * cos + (cx * ny - cy * nx) * sin + cz * dot;
        nx = mx;
        ny = my;
      }
    }
    normals[i * 3] = nx;
    normals[i * 3 + 1] = ny;
    normals[i * 3 + 2] = nz;
    binormals[i * 3] = ty * nz - tz * ny;
    binormals[i * 3 + 1] = tz * nx - tx * nz;
    binormals[i * 3 + 2] = tx * ny - ty * nx;
  }
  return { path, normals, binormals };
}
// Rings of `sides` points along a track, joined into a skin. Many share one
// size, and with it the same list of triangles. `back` is for rings that run
// the other way round.
const skins = new Map();
function rings(count, sides, back = false) {
  const key = count + (back ? '-' : '/') + sides;
  if (!skins.has(key)) {
    const index = new Uint16Array(count * sides * 6);
    for (let i = 0, at = 0; i < count; i++)
      for (let j = 0; j < sides; j++) {
        const a = i * sides + j,
          d = i * sides + ((j + 1) % sides),
          b = a + sides,
          c = d + sides;
        for (const v of back ? [a, b, d, b, c, d] : [a, d, b, d, c, b]) index[at++] = v;
      }
    skins.set(key, index);
  }
  return skins.get(key);
}
// The least a form can be for the baker. Only a shape with a material of its
// own, which is never baked, needs the real thing.
class Form {
  constructor(position, normal, index) {
    this.attributes = { position: { array: position, count: position.length / 3 }, normal: { array: normal } };
    this.index = { array: index };
    this.userData = {};
  }
  real() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(this.attributes.position.array, 3));
    geo.setAttribute('normal', new T.BufferAttribute(this.attributes.normal.array, 3));
    geo.setIndex(new T.BufferAttribute(this.index.array, 1));
    return geo;
  }
  dispose() {}
}
const skinned = (position, normal, index) => new Form(position, normal, index);
export function tube(g, c, r, points, steps = 12, sides = 6) {
  const { path, normals, binormals } = track(points, steps, { even: true, soft: true }),
    pos = new Float32Array((steps + 1) * sides * 3),
    normal = new Float32Array(pos.length);
  for (let i = 0, at = 0; i <= steps; i++)
    for (let j = 0; j < sides; j++) {
      const a = (tau * j) / sides,
        u = -Math.cos(a),
        v = Math.sin(a);
      for (let k = i * 3; k < i * 3 + 3; k++, at++) {
        normal[at] = normals[k] * u + binormals[k] * v;
        pos[at] = path[k] + normal[at] * r;
      }
    }
  return solid(g, skinned(pos, normal, rings(steps, sides, true)), c);
}
export function lathe(g, c, profile, n = 24, x = 0, y = 0, z = 0) {
  return solid(g, form('lathe' + [n, ...profile].join(), () => new T.LatheGeometry(profile.map((p) => new T.Vector2(...p)), n)), c, x, y, z);
}
// Swept tapered tubes give necks, tails and horns a smooth varying section.
export function sweep(g, c, points, radii, sides = 10, detail = 4) {
  const count = (points.length - 1) * detail,
    { path, normals, binormals } = track(points, count),
    pos = new Float32Array((count + 1) * sides * 3),
    normal = new Float32Array(pos.length),
    index = rings(count, sides);
  for (let i = 0, at = 0; i <= count; i++) {
    const f = i / detail,
      k = Math.floor(f),
      r = radii[k] + ((radii[k + 1] ?? 0) - radii[k]) * (f - k);
    for (let j = 0; j < sides; j++) {
      const a = (tau * j) / sides,
        u = Math.cos(a) * r,
        v = Math.sin(a) * r;
      for (let q = i * 3; q < i * 3 + 3; q++) pos[at++] = path[q] + normals[q] * u + binormals[q] * v;
    }
  }
  smooth(pos, normal, index);
  return solid(g, skinned(pos, normal, index), c);
}
// Outlines are drawn in local xy with optional quadratic control points.
export function relief(g, c, x, y, z, outline, depth = 0.06, b = 0.015, curve = 6) {
  return solid(g, form(['relief', depth, b, curve, ...outline].join(), () => carve(outline, depth, b, curve)), c, x, y, z - depth / 2);
}
function carve(outline, depth, b, curve) {
  const s = new T.Shape();
  s.moveTo(...outline[0]);
  for (const p of outline.slice(1)) {
    if (p.length === 2) s.lineTo(...p);
    else s.quadraticCurveTo(...p);
  }
  s.closePath();
  return new T.ExtrudeGeometry(s, {
    depth,
    steps: 1,
    bevelEnabled: !!b,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 1,
    curveSegments: curve,
  });
}
// One pointed leaf, petal, feather or grass blade with a raised midrib, seen
// from both sides. It starts at `from`, ends at `to` and arches along `bow`.
// `shape` moves the widest point: below 1 near the base, above 1 near the tip.
// `single` keeps the front only, for blades the camera never gets behind.
export function leaf(g, c, from, to, width, { bow = [0, 0, 0], face = [0, 0, 1], shape = 1, cup = 0.22, steps = 4, blunt = 0, single = false } = {}) {
  const { index, along, half } = blades(steps, single),
    outline = contour(steps, shape, blunt),
    count = (steps + 1) * 3,
    pos = new Float32Array(count * (single ? 3 : 6)),
    normal = new Float32Array(pos.length);
  const dx = to[0] - from[0],
    dy = to[1] - from[1],
    dz = to[2] - from[2],
    rib = cup * width;
  for (let i = 0, at = 0; i <= steps; i++) {
    const f = i / steps,
      arch = 4 * f * (1 - f),
      lean = 4 - 8 * f;
    // Tangent of the arched spine, then a frame facing `face`.
    let tx = dx + bow[0] * lean,
      ty = dy + bow[1] * lean,
      tz = dz + bow[2] * lean;
    let q = 1 / (Math.sqrt(tx * tx + ty * ty + tz * tz) || 1);
    tx *= q;
    ty *= q;
    tz *= q;
    let sx = ty * face[2] - tz * face[1],
      sy = tz * face[0] - tx * face[2],
      sz = tx * face[1] - ty * face[0];
    q = 1 / (Math.sqrt(sx * sx + sy * sy + sz * sz) || 1);
    sx *= q;
    sy *= q;
    sz *= q;
    const x = from[0] + dx * f + bow[0] * arch,
      y = from[1] + dy * f + bow[1] * arch,
      z = from[2] + dz * f + bow[2] * arch,
      w = width * outline[i];
    pos[at++] = x - sx * w;
    pos[at++] = y - sy * w;
    pos[at++] = z - sz * w;
    pos[at++] = x + (sy * tz - sz * ty) * rib;
    pos[at++] = y + (sz * tx - sx * tz) * rib;
    pos[at++] = z + (sx * ty - sy * tx) * rib;
    pos[at++] = x + sx * w;
    pos[at++] = y + sy * w;
    pos[at++] = z + sz * w;
  }
  smooth(pos, normal, half);
  // Both faces carry their own outward normals.
  if (!single)
    for (let i = 0, back = count * 3; i < count * 3; i++, back++) {
      pos[back] = pos[i];
      normal[back] = -normal[i];
    }
  const geo = skinned(pos, normal, index);
  geo.userData.along = along;
  return solid(g, geo, c);
}
// What all leaves with the same number of steps have in common: the triangles
// (of the front alone in `half`) and the leaf-local coordinate along the blade,
// for base-to-tip gradients.
const foliage = new Map();
function blades(steps, single) {
  const key = steps + (single ? '/' : '//');
  if (foliage.has(key)) return foliage.get(key);
  const count = (steps + 1) * 3,
    sides = single ? 1 : 2,
    half = [];
  for (let i = 0; i < steps; i++)
    for (let k = i * 3; k < i * 3 + 2; k++) half.push(k, k + 1, k + 3, k + 1, k + 4, k + 3);
  const back = [];
  for (let i = 0; i < half.length; i += 3) back.push(half[i] + count, half[i + 2] + count, half[i + 1] + count);
  const made = {
    half: new Uint16Array(half),
    index: new Uint16Array(single ? half : [...half, ...back]),
    along: Float64Array.from({ length: count * sides }, (_, i) => Math.floor((i % count) / 3) / steps),
  };
  foliage.set(key, made);
  return made;
}
const contours = new Map();
function contour(steps, shape, blunt) {
  const key = steps + '/' + shape + '/' + blunt;
  if (!contours.has(key))
    contours.set(
      key,
      Float64Array.from({ length: steps + 1 }, (_, i) =>
        Math.max(Math.max(0, Math.sin(pi * Math.pow(i / steps, shape))) ** 0.8, blunt * (i > 0 ? 1 : 0.4)),
      ),
    );
  return contours.get(key);
}
// Blades of grass, two triangles each, always facing the camera side. A meadow
// has hundreds, so they are noted down one by one and made as a single part:
//   const grow = turf(world, { sway, glow }); grow(tint, root, tip, width); grow.done();
export function turf(g, look) {
  const pos = [],
    normal = [],
    tones = [],
    index = [];
  function grow(c, [x, y, z], [tx, ty, tz], width) {
    const mx = x + (tx - x) * 0.36,
      my = y + (ty - y) * 0.42,
      a = rgb(c[0]),
      b = rgb(c[1]),
      at = pos.length / 3;
    pos.push(x, y, z, mx + width, my, z, tx, ty, tz, mx - width, my, z);
    normal.push(0, 0.5, 1, 0.6, 0.6, 1, 0, 1, 0.8, -0.6, 0.6, 1);
    for (const f of [0, 0.42, 1, 0.42]) tones.push(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
    index.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  grow.done = () => {
    if (!index.length) return;
    const geo = skinned(new Float32Array(pos), new Float32Array(normal), new (pos.length > 196605 ? Uint32Array : Uint16Array)(index));
    geo.userData.tones = Float64Array.from(tones);
    solid(g, geo, { c: '#ffffff', ...look });
  };
  return grow;
}
// Area-weighted vertex normals, left unnormalised: the baker scales them.
function smooth(p, n, index) {
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3;
    const ax = p[b] - p[a],
      ay = p[b + 1] - p[a + 1],
      az = p[b + 2] - p[a + 2],
      bx = p[c] - p[a],
      by = p[c + 1] - p[a + 1],
      bz = p[c + 2] - p[a + 2];
    const x = ay * bz - az * by,
      y = az * bx - ax * bz,
      z = ax * by - ay * bx;
    n[a] += x;
    n[a + 1] += y;
    n[a + 2] += z;
    n[b] += x;
    n[b + 1] += y;
    n[b + 2] += z;
    n[c] += x;
    n[c + 1] += y;
    n[c + 2] += z;
  }
}

// ---- Sculpting ----------------------------------------------------------
// Smoothly blended masses for characters, so a cheek flows into a muzzle and
// a hip into a belly instead of balls touching. A coarse distance field is
// meshed once with surface nets when the model is built. Each mass is
// [x, y, z, rx, ry, rz, colour] or a capsule [x, y, z, r, x2, y2, z2, r2, colour].
export function sculpt(g, masses, { cell = 0.055, soft = 0.09, paint } = {}) {
  const size = masses.length,
    colours = new Float64Array(size * 3),
    lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity],
    // The numbers of all masses in one row, as the innermost loop reads them:
    // a centre and one over the radii, or an end, the way to the other end,
    // one over its square, the radius there and by how much it changes.
    round = new Uint8Array(size),
    data = new Float64Array(size * 9);
  masses.forEach((m, i) => {
    const o = i * 9;
    round[i] = m.length === 7 ? 1 : 0;
    colours.set(rgb(m[round[i] ? 6 : 8]), i * 3);
    for (let a = 0; a < 3; a++) {
      lo[a] = Math.min(lo[a], round[i] ? m[a] - m[3 + a] : Math.min(m[a] - m[3], m[4 + a] - m[7]));
      hi[a] = Math.max(hi[a], round[i] ? m[a] + m[3 + a] : Math.max(m[a] + m[3], m[4 + a] + m[7]));
      data[o + a] = m[a];
      data[o + 3 + a] = round[i] ? 1 / m[3 + a] : m[4 + a] - m[a];
    }
    data[o + 6] = round[i] ? Math.min(m[3], m[4], m[5]) : 1 / (data[o + 3] ** 2 + data[o + 4] ** 2 + data[o + 5] ** 2);
    data[o + 7] = round[i] ? 0 : m[3];
    data[o + 8] = round[i] ? 0 : m[7] - m[3];
  });
  const n = lo.map((v, a) => Math.ceil((hi[a] - v + soft) / cell) + 3);
  for (let a = 0; a < 3; a++) lo[a] = (lo[a] + hi[a]) / 2 - ((n[a] - 1) * cell) / 2;
  const near = new Float32Array(size),
    sharp = 4 / soft;
  function field(x, y, z) {
    let min = Infinity;
    for (let i = 0, o = 0; i < size; i++, o += 9) {
      const px = x - data[o],
        py = y - data[o + 1],
        pz = z - data[o + 2],
        ax = data[o + 3],
        ay = data[o + 4],
        az = data[o + 5];
      let d;
      if (round[i]) {
        const ux = px * ax,
          uy = py * ay,
          uz = pz * az,
          vx = ux * ax,
          vy = uy * ay,
          vz = uz * az,
          k0 = Math.sqrt(ux * ux + uy * uy + uz * uz),
          k1 = Math.sqrt(vx * vx + vy * vy + vz * vz);
        d = k1 ? (k0 * (k0 - 1)) / k1 : -data[o + 6];
      } else {
        let f = (px * ax + py * ay + pz * az) * data[o + 6];
        f = f < 0 ? 0 : f > 1 ? 1 : f;
        const qx = px - ax * f,
          qy = py - ay * f,
          qz = pz - az * f;
        d = Math.sqrt(qx * qx + qy * qy + qz * qz) - data[o + 7] - data[o + 8] * f;
      }
      near[i] = d;
      if (d < min) min = d;
    }
    // Exponential smooth minimum, anchored at the nearest mass. What is far
    // behind it adds nothing a number could hold.
    let sum = 0;
    for (let i = 0; i < size; i++) {
      const q = (near[i] - min) * sharp;
      if (q > 40) near[i] = 0;
      else sum += near[i] = Math.exp(-q);
    }
    return min - Math.log(sum) / sharp;
  }
  const [nx, ny, nz] = n,
    layer = nx * ny,
    grid = new Float32Array(layer * nz),
    [ox, oy, oz] = lo;
  for (let k = 0, at = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; ) {
        // Far from the surface the distance itself says how many samples
        // along the row can only have the same sign.
        const d = field(ox + i * cell, oy + j * cell, oz + k * cell),
          skip = Math.max(1, Math.floor((Math.abs(d) / cell) * 0.45));
        for (const end = Math.min(nx, i + skip); i < end; i++) grid[at++] = d;
      }
  const ids = new Int32Array(layer * nz).fill(-1),
    pos = [],
    normal = [],
    tones = [],
    index = [],
    steps = [1, nx, layer],
    around = [0, 1, nx, nx + 1, layer, layer + 1, layer + nx, layer + nx + 1];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0, base = nx * (j + ny * k); i < nx - 1; i++, base++) {
        // Most cells lie wholly inside or outside.
        const inside = grid[base] < 0;
        if (
          inside === grid[base + 1] < 0 &&
          inside === grid[base + nx] < 0 &&
          inside === grid[base + nx + 1] < 0 &&
          inside === grid[base + layer] < 0 &&
          inside === grid[base + layer + 1] < 0 &&
          inside === grid[base + layer + nx] < 0 &&
          inside === grid[base + layer + nx + 1] < 0
        )
          continue;
        let count = 0,
          sx = 0,
          sy = 0,
          sz = 0;
        for (let c = 0; c < 8; c++) {
          const va = grid[base + around[c]];
          for (let axis = 0; axis < 3; axis++) {
            if ((c >> axis) & 1) continue;
            const vb = grid[base + around[c] + steps[axis]];
            if (va < 0 === vb < 0) continue;
            const f = va / (va - vb);
            sx += (c & 1) + (axis === 0 ? f : 0);
            sy += ((c >> 1) & 1) + (axis === 1 ? f : 0);
            sz += (c >> 2) + (axis === 2 ? f : 0);
            count++;
          }
        }
        const x = ox + (i + sx / count) * cell,
          y = oy + (j + sy / count) * cell,
          z = oz + (k + sz / count) * cell,
          h = cell * 0.4;
        const v = vec(
          field(x + h, y, z) - field(x - h, y, z),
          field(x, y + h, z) - field(x, y - h, z),
          field(x, y, z + h) - field(x, y, z - h),
        ).normalize();
        const d = field(x, y, z);
        let total = 0,
          r = 0,
          g = 0,
          b = 0;
        for (let m = 0; m < size; m++) {
          total += near[m];
          r += colours[m * 3] * near[m];
          g += colours[m * 3 + 1] * near[m];
          b += colours[m * 3 + 2] * near[m];
        }
        const c = [r / total, g / total, b / total],
          p = [x - v.x * d, y - v.y * d, z - v.z * d],
          t = paint?.(p, v, c) ?? c;
        ids[base] = pos.length / 3;
        pos.push(p[0], p[1], p[2]);
        normal.push(v.x, v.y, v.z);
        tones.push(t[0], t[1], t[2]);
      }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1, base = 1 + nx * (j + ny * k); i < nx - 1; i++, base++) {
        const inside = grid[base] < 0;
        for (let axis = 0; axis < 3; axis++) {
          if (inside === grid[base + steps[axis]] < 0) continue;
          const u = steps[(axis + 1) % 3],
            v = steps[(axis + 2) % 3],
            a = ids[base - u - v],
            b = ids[base - v],
            c = ids[base],
            d = ids[base - u];
          if (inside) index.push(a, b, c, a, c, d);
          else index.push(d, c, b, d, b, a);
        }
      }
  const geo = skinned(new Float32Array(pos), new Float32Array(normal), new Uint16Array(index));
  geo.userData.tones = Float64Array.from(tones);
  return solid(g, geo, { c: '#ffffff', plain: true });
}
// A weathered stone: a sphere pushed in and out, shaded in facets.
export function rock(g, c, x, y, z, w, h, d, seed = 1, detail = 1) {
  const geo = form(['rock', seed % 7, detail].join(), () => {
    const ball = new T.IcosahedronGeometry(1, detail),
      p = ball.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const v = vec(p.getX(i), p.getY(i), p.getZ(i)),
        s = (seed % 7) + 1;
      const f = 1 + 0.17 * Math.sin(v.x * 4.1 + s * 2) * Math.cos(v.z * 3.7 - s) + 0.13 * Math.sin(v.y * 5 + s * 3);
      p.setXYZ(i, v.x * f, v.y * f, v.z * f);
    }
    ball.computeVertexNormals();
    return ball;
  });
  return solid(g, geo, c?.c ? { facet: true, ...c } : { c, facet: true }, x, y, z, w, h, d);
}

// ---- Light effects ------------------------------------------------------
export function spark(g, x, y, z, s, color = '#fff1b5') {
  const star = group(g, x, y, z);
  for (const d of [0, pi / 2]) diamond(star, flat(color), 0, 0, 0, s * 0.2, s, s * 0.16).rotation.z = d;
  return star;
}
let glowMap;
function radial() {
  if (glowMap) return glowMap;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d'),
    gradient = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [offset, alpha] of [
    [0, 1],
    [0.28, 0.7],
    [0.66, 0.16],
    [1, 0],
  ])
    gradient.addColorStop(offset, 'rgba(255,255,255,' + alpha + ')');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 96, 96);
  glowMap = share(new T.CanvasTexture(canvas));
  return glowMap;
}
export function glow(g, c, x, y, z, size, opacity = 0.5) {
  const lamp = solid(g, sheet(), picture(radial(), { color: c, opacity, front: true, bright: true }), x, y, z, size, size);
  lamp.userData.lamp = true;
  return lamp;
}
// Soft painted light: camera-facing motes that batch() merges into one draw.
// `drift` lets a mote wander and twinkle, like pollen or fireflies.
export function halo(g, c, x, y, z, size, strength = 0.5, drift = 0) {
  const o = group(g, x, y, z);
  o.userData.halo = { c: rgb(c), size, strength, drift };
  return o;
}
const haloVertex = `
attribute vec3 centre;
attribute vec4 tone;
attribute float drift;
attribute float part;
uniform float time, dim;
varying vec2 vUv;
varying vec4 vTone;
void main() {
  join(part);
  vec4 w = vec4(place(centre), 1.0);
  float a = time * (0.35 + 0.3 * fract(centre.x * 7.13)) + centre.x * 5.0 + centre.z * 3.0;
  w.xyz += drift * vec3(sin(a), 0.55 * sin(a * 1.31 + 1.0), 0.6 * cos(a * 0.83));
  vec4 p = viewMatrix * w;
  p.xy += position.xy * scale();
  vUv = uv;
  vTone = tone;
  if (drift > 0.0) vTone.a *= 0.62 + 0.38 * sin(a * 3.1);
  // The wide light behind a companion who turns her back would hide her.
  vTone.a *= 1.0 - dim * smoothstep(0.7, 1.3, length(position.xy));
  gl_Position = projectionMatrix * p;
}`;
const haloFragment = `
varying vec2 vUv;
varying vec4 vTone;
void main() {
  float d = clamp(1.0 - length(vUv), 0.0, 1.0);
  float a = d * d * (0.55 + 0.9 * d * d);
  gl_FragColor = vec4(vTone.rgb * a * vTone.a * 1.6, 1.0);
}`;
function haloMaterial(pose) {
  const make = () => brush(haloVertex, haloFragment, { time: clock, dim: { value: 0 } }, { transparent: true, depthWrite: false, blending: T.AdditiveBlending }, pose);
  return pose ? make() : cached('halo', make);
}
// A soft contact shadow. Static ones are merged into one draw per island.
export function shadow(g, x, z, w, d, y = 0.019, strength = 0.42) {
  const mesh = solid(g, form('disc', () => new T.CircleGeometry(1, 24)), picture(radial(), { color: '#2a2052', opacity: strength }), x, y, z, w, d, 1);
  mesh.rotation.x = -pi / 2;
  return mesh;
}
export function shades(g, x, z, w, d, y = 0.019, strength = 0.42) {
  const o = group(g, x, y, z);
  o.userData.shade = { w, d, strength };
  return o;
}
const shadeVertex = `
attribute float strength;
attribute float part;
varying vec3 vShade;
void main() {
  vShade = vec3(uv, strength);
  join(part);
  gl_Position = projectionMatrix * viewMatrix * vec4(place(position), 1.0);
}`;
const shadeFragment = `
varying vec3 vShade;
void main() {
  float d = clamp(1.0 - length(vShade.xy), 0.0, 1.0);
  gl_FragColor = vec4(0.17, 0.11, 0.33, vShade.z * d * d * (3.0 - 2.0 * d));
}`;
function shadeMaterial(pose) {
  const make = () => brush(shadeVertex, shadeFragment, {}, { transparent: true, depthWrite: false }, pose);
  return pose ? make() : cached('shade', make);
}
// What a rig is drawn with: the same paint, shade or light. `pose` holds the
// places of its parts.
export const jointed = (kind, name, pose) => (kind === 'paint' ? art(name, true, pose) : kind === 'shade' ? shadeMaterial(pose) : haloMaterial(pose));
function quads(rows) {
  const geo = new T.BufferGeometry(),
    index = [];
  for (let i = 0; i < rows; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  geo.setIndex(index);
  return geo;
}
const corners = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

// ---- Baking -------------------------------------------------------------
// Plain views of a geometry for the baker. A faceted part gets three corners of
// its own per triangle; shared forms keep that cut version for the next one.
const cuts = new WeakMap();
const raw = (geo) => ({
  count: geo.attributes.position.count,
  position: geo.attributes.position.array,
  normal: geo.attributes.normal.array,
  index: geo.index?.array,
  ...geo.userData,
});
function cut(geo) {
  if (cuts.has(geo)) return cuts.get(geo);
  const from = geo.attributes.position.array,
    list = geo.index?.array,
    count = list?.length ?? from.length / 3,
    position = new Float32Array(count * 3),
    normal = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const at = (list ? list[i] : i) * 3;
    position[i * 3] = from[at];
    position[i * 3 + 1] = from[at + 1];
    position[i * 3 + 2] = from[at + 2];
  }
  facets(position, normal);
  const made = { count, position, normal };
  if (shared.has(geo)) cuts.set(geo, made);
  return made;
}
function facets(p, n) {
  for (let i = 0; i < p.length; i += 9) {
    const ax = p[i + 3] - p[i],
      ay = p[i + 4] - p[i + 1],
      az = p[i + 5] - p[i + 2],
      bx = p[i + 6] - p[i],
      by = p[i + 7] - p[i + 1],
      bz = p[i + 8] - p[i + 2];
    for (let k = 0; k < 9; k += 3) {
      n[i + k] = ay * bz - az * by;
      n[i + k + 1] = az * bx - ax * bz;
      n[i + k + 2] = ax * by - ay * bx;
    }
  }
}
// The inner loops of the baker. An island has well over a hundred thousand
// points and is baked once, on a page that has only just opened. Each loop is
// short and always meets the same kinds of lists, so that the browser has it
// compiled after the first few parts.
let low = 0,
  high = 0,
  rise = new Float64Array(4096);
function move(from, count, m, to, at) {
  const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m;
  low = Infinity;
  high = -Infinity;
  for (let k = 0; k < count * 3; k += 3, at += 3) {
    const u = from[k],
      v = from[k + 1],
      w = from[k + 2],
      up = b * u + e * v + h * w + y;
    to[at] = a * u + d * v + g * w + x;
    to[at + 1] = up;
    to[at + 2] = c * u + f * v + i * w + z;
    if (up < low) low = up;
    if (up > high) high = up;
  }
}
// Cofactors of the 3x3 part carry normals through uneven scales. Returns
// whether the part is mirrored.
function turn(from, count, m, to, at) {
  const [m0, m1, m2, , m4, m5, m6, , m8, m9, m10] = m,
    n0 = m5 * m10 - m6 * m9,
    n1 = m6 * m8 - m4 * m10,
    n2 = m4 * m9 - m5 * m8,
    n4 = m2 * m9 - m1 * m10,
    n5 = m0 * m10 - m2 * m8,
    n6 = m1 * m8 - m0 * m9,
    n8 = m1 * m6 - m2 * m5,
    n9 = m2 * m4 - m0 * m6,
    n10 = m0 * m5 - m1 * m4,
    flipped = m0 * n0 + m1 * n1 + m2 * n2 < 0,
    sign = flipped ? -127 : 127;
  for (let k = 0; k < count * 3; k += 3, at += 4) {
    const x = from[k],
      y = from[k + 1],
      z = from[k + 2],
      nx = n0 * x + n4 * y + n8 * z,
      ny = n1 * x + n5 * y + n9 * z,
      nz = n2 * x + n6 * y + n10 * z,
      len = sign / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    to[at] = nx * len;
    to[at + 1] = ny * len;
    to[at + 2] = nz * len;
  }
  return flipped;
}
// How far up its part each point lies, from 0 to 1.
function climb(pos, start, count) {
  const span = high - low > 0.03 ? high - low : 0;
  if (!span) rise.fill(1, 0, count);
  else for (let i = 0, at = start * 3 + 1; i < count; i++, at += 3) rise[i] = (pos[at] - low) / span;
}
// Three ways to choose a colour, all noted in `ink` before contact darkening:
// evenly from `a` (below) by `b` (to the top), or asked for point by point.
// Sculpted masses and grass bring their own.
function wash(ink, count, a, b) {
  const [r, g, u] = a,
    [dr, dg, du] = b;
  for (let i = 0, at = 0; i < count; i++) {
    const f = rise[i];
    ink[at++] = r + dr * f;
    ink[at++] = g + dg * f;
    ink[at++] = u + du * f;
  }
}
function ask(ink, count, c, from, normal, at) {
  for (let i = 0; i < count * 3; i += 3, at += 4) {
    const t = rgb(c(from[i], from[i + 1], from[i + 2], rise[i / 3], normal[at + 1] / 127));
    ink[i] = t[0];
    ink[i + 1] = t[1];
    ink[i + 2] = t[2];
  }
}
const byte = (v) => (v <= 0 ? 0 : v >= 1 ? 255 : v * 255);
// `dim` darkens a model where it meets the ground.
function dry(ink, count, tone, start, pos, lamp, dim) {
  for (let i = 0, y = start * 3 + 1, at = start * 4; i < count * 3; i += 3, y += 3, at += 4) {
    let k = 1,
      cool = 1;
    if (dim && pos[y] < 0.42) {
      const f = pos[y] > 0 ? 1 - pos[y] / 0.42 : 1;
      k = 1 - 0.24 * f * f;
      cool = k * 1.04;
    }
    tone[at] = byte(ink[i] * k);
    tone[at + 1] = byte(ink[i + 1] * k);
    tone[at + 2] = byte(ink[i + 2] * cool);
    tone[at + 3] = lamp;
  }
}
// Wind bends a plant by its height, so its parts move together.
function stir(fx, start, count, pos, { sway = 0, shine = 0, flow = 0, phase = 0 }) {
  const wave = typeof flow === 'function' ? flow : null;
  for (let i = 0, y = start * 3 + 1, at = start * 4; i < count; i++, y += 3, at += 4) {
    const f = rise[i];
    if (sway) fx[at] = byte((sway * pos[y]) / 3);
    fx[at + 1] = phase;
    fx[at + 2] = shine * 255;
    fx[at + 3] = flow ? 255 - Math.round(clamp(wave ? wave(f) : flow * f * f, 0, 1) * 255) : 255;
  }
}
function weave(index, cursor, list, count, start, flipped) {
  const second = flipped ? 2 : 1,
    third = 3 - second;
  if (list)
    for (let i = 0; i < count; i += 3) {
      index[cursor++] = start + list[i];
      index[cursor++] = start + list[i + second];
      index[cursor++] = start + list[i + third];
    }
  else
    for (let i = 0; i < count; i += 3) {
      index[cursor++] = start + i;
      index[cursor++] = start + i + second;
      index[cursor++] = start + i + third;
    }
  return cursor;
}
// Take baked parts out of their groups, all of a group at once.
function clear(parts) {
  const homes = new Set();
  for (const part of parts) {
    homes.add(part.parent);
    part.parent = null;
  }
  for (const { children } of homes) {
    let n = 0;
    for (const child of children) if (child.parent) children[n++] = child;
    children.length = n;
  }
}
const world = new T.Matrix4();
const warmer = [0.13, 0.15, 0.07],
  even = [0, 0, 0];
let inkpot = new Float64Array(12288);
// Bake opaque shapes into one mesh per moving part, static shadows into a
// second and static glows into a third. Explicitly animated children and
// see-through materials stay independent.
export function batch(root, name = 'both', { own = false, ground = false } = {}) {
  const parts = [],
    halos = [],
    marks = [],
    holders = [];
  let material;
  (function collect(obj) {
    for (const child of [...obj.children]) {
      if (child.userData.live) batch(child, name, { own, ground });
      else if (child.userData.halo) halos.push(child);
      else if (child.userData.shade) marks.push(child);
      else if (child.isMesh && (child.userData.tint || child.material.userData.flat)) parts.push(child);
      else if (child.isGroup) {
        collect(child);
        holders.push(child);
      }
    }
  })(root);
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert(),
    p = vec(0, 0, 0);
  if (parts.length) {
    let total = 0,
      indices = 0,
      most = 0,
      windy = false;
    const baked = parts.map((part) => {
      const t = part.userData.tint,
        look = t && !Array.isArray(t) && typeof t === 'object' ? t : { c: t ?? part.material.userData.flat, glow: t ? 0 : 1 };
      const mesh = look.facet ? cut(part.geometry) : raw(part.geometry);
      total += mesh.count;
      indices += mesh.index?.length ?? mesh.count;
      most = Math.max(most, mesh.count);
      windy ||= !!(look.sway || look.shine || look.flow);
      return { mesh, look };
    });
    if (rise.length < most) {
      rise = new Float64Array(most * 2);
      inkpot = new Float64Array(most * 6);
    }
    const pos = new Float32Array(total * 3),
      normal = new Int8Array(total * 4),
      tone = new Uint8Array(total * 4),
      fx = windy && new Uint8Array(total * 4),
      index = total > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    let start = 0,
      cursor = 0;
    baked.forEach(({ mesh, look }, order) => {
      const { count, position, along, tones, index: list } = mesh,
        { c, glow = 0, plain = false } = look,
        m = (parts[order].place?.(inverse, world) ?? world.multiplyMatrices(inverse, parts[order].matrixWorld)).elements;
      move(position, count, m, pos, start * 3);
      const flipped = turn(mesh.normal, count, m, normal, start * 4);
      if (along) rise.set(along);
      else climb(pos, start, count);
      let ink = inkpot;
      if (tones) ink = tones;
      else if (typeof c === 'function') ask(ink, count, c, position, normal, start * 4);
      else if (Array.isArray(c) && typeof c[0] !== 'number') {
        const a = rgb(c[0]),
          b = rgb(c[1]);
        wash(ink, count, a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      } else {
        // A plain colour is painted a little warmer above and cooler below.
        const a = rgb(c);
        if (plain || glow === 1) wash(ink, count, a, even);
        else wash(ink, count, [a[0] - 0.62 * warmer[0], a[1] - 0.62 * warmer[1], a[2] - 0.62 * warmer[2]], warmer);
      }
      const glows = typeof glow === 'function';
      dry(ink, count, tone, start, pos, glows ? 0 : glow * 255, ground && !(glow >= 1));
      if (glows) for (let i = 0; i < count; i++) tone[(start + i) * 4 + 3] = glow(rise[i]) * 255;
      if (fx) {
        const { sway = 0, shine = 0, flow = 0 } = look;
        stir(fx, start, count, pos, { sway, shine, flow, phase: flow ? (look.phase ?? 0) * 255 : sway && look.loose ? (order * 97) % 256 : 0 });
      }
      cursor = weave(index, cursor, list, list ? list.length : count, start, flipped);
      start += count;
      if (!shared.has(parts[order].geometry)) parts[order].geometry.dispose();
    });
    clear(parts);
    const merged = new T.BufferGeometry();
    merged.setIndex(new T.BufferAttribute(index, 1));
    merged.setAttribute('position', new T.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new T.BufferAttribute(normal, 4, true));
    merged.setAttribute('tone', new T.BufferAttribute(tone, 4, true));
    if (fx) merged.setAttribute('fx', new T.BufferAttribute(fx, 4, true));
    material = art(name, own);
    const mesh = new T.Mesh(merged, material);
    mesh.userData.baked = true;
    mesh.userData.kind = 'paint/' + name;
    mesh.matrixAutoUpdate = false;
    root.add(mesh);
  }
  if (marks.length) {
    const geo = quads(marks.length),
      pos = [],
      uv = [],
      strength = [];
    for (const m of marks) {
      const { w, d, strength: s } = m.userData.shade,
        matrix = inverse.clone().multiply(m.matrixWorld);
      for (const [u, v] of corners) {
        p.set(u * w, 0, -v * d).applyMatrix4(matrix);
        pos.push(p.x, p.y, p.z);
        uv.push(u, v);
        strength.push(s);
      }
      m.removeFromParent();
    }
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setAttribute('strength', new T.Float32BufferAttribute(strength, 1));
    const mesh = new T.Mesh(geo, shadeMaterial());
    mesh.userData.soft = true;
    mesh.userData.kind = 'shade';
    mesh.matrixAutoUpdate = false;
    root.add(mesh);
  }
  if (halos.length) {
    const geo = quads(halos.length),
      pos = [],
      uv = [],
      centre = [],
      tone = [],
      drift = [];
    for (const h of halos) {
      const { c, size, strength, drift: d } = h.userData.halo;
      h.getWorldPosition(p).applyMatrix4(inverse);
      for (const [u, v] of corners) {
        pos.push((u * size) / 2, (v * size) / 2, 0);
        uv.push(u, v);
        centre.push(p.x, p.y, p.z);
        tone.push(...c, strength);
        drift.push(d);
      }
      h.removeFromParent();
    }
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setAttribute('centre', new T.Float32BufferAttribute(centre, 3));
    geo.setAttribute('tone', new T.Float32BufferAttribute(tone, 4));
    geo.setAttribute('drift', new T.Float32BufferAttribute(drift, 1));
    const mesh = new T.Mesh(geo, haloMaterial());
    mesh.userData.soft = true;
    mesh.userData.kind = 'halo';
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    root.add(mesh);
  }
  for (const g of holders) if (!g.children.length) g.rest?.();
  return material;
}
// Remove a model and dispose only what it owns, so a single island or
// creature can be replaced while the rest of the scene keeps rendering.
export function release(root) {
  const geometries = new Set(),
    mats = new Set(),
    textures = new Set();
  root.traverse((obj) => {
    if (obj.geometry && !shared.has(obj.geometry)) geometries.add(obj.geometry);
    const m = obj.material,
      map = m?.uniforms?.map?.value;
    if (!m || shared.has(m)) return;
    mats.add(m);
    if (map && !shared.has(map)) textures.add(map);
  });
  root.removeFromParent();
  for (const g of geometries) g.dispose();
  for (const m of mats) m.dispose();
  for (const t of textures) t.dispose();
  return { geometries: geometries.size, materials: mats.size, textures: textures.size };
}
// Full teardown of a scene, including every cached resource.
export function dispose(root) {
  const geometries = new Set(),
    mats = new Set();
  root.traverse((obj) => {
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) mats.add(obj.material);
  });
  for (const geometry of forms.values()) geometries.add(geometry);
  for (const material of materials.values()) mats.add(material);
  for (const g of geometries) g.dispose();
  for (const m of mats) m.dispose();
  root.removeFromParent();
  forms.clear();
  materials.clear();
}
