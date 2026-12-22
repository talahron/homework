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
export function group(parent, x = 0, y = 0, z = 0, live = false) {
  const g = new T.Group();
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
  return [0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * k);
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
const themes = new Map();
function theme(name) {
  if (!themes.has(name)) {
    const m = moods[name] ?? Object.fromEntries(
      Object.keys(moods.advanced).map((k) => [k, blend(moods.advanced[k], moods.beginner[k], 0.5)]),
    );
    themes.set(name, Object.fromEntries(Object.entries(m).map(([k, v]) => [k, { value: [...v] }])));
  }
  return themes.get(name);
}
// The character is lit by the island around it, blended along the bridge.
export function mood(name, k) {
  for (const [key, u] of Object.entries(theme(name)))
    u.value = blend(moods.advanced[key], moods.beginner[key], k);
}
const vertex = `
attribute vec4 tone;
attribute vec4 fx;
uniform float time;
varying vec4 vTone;
varying vec4 vLit;
varying float vShine;
const vec3 sun = vec3(-0.42, 0.72, 0.55);
const vec3 back = vec3(0.62, 0.34, -0.71);
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  if (fx.x > 0.0) {
    float a = time * 1.6 + w.x * 0.55 + w.z * 0.35 + fx.y * 6.3;
    w.x += fx.x * (sin(a) + 0.35 * sin(a * 2.3 + 1.0)) * 0.7;
    w.z += fx.x * cos(a * 0.8) * 0.25;
  }
  // A mesh without this attribute reads w = 1, so 1 means no flow.
  if (fx.w < 0.998) {
    float flow = 1.0 - fx.w,
      b = time * 2.1 - flow * 5.2 + fx.y * 6.3;
    w.xyz += flow * length(modelMatrix[0].xyz) * vec3(0.09 * sin(b * 0.7 + 1.0), 0.16 * sin(b), 0.11 * cos(b * 0.8));
  }
  vec3 n = normalize(mat3(modelMatrix) * normal);
  vec3 v = normalize((viewMatrix * vec4(n, 0.0)).xyz);
  vTone = tone;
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
function art(name, own) {
  const make = () =>
    new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: { ...theme(name), time: clock, opacity: { value: 1 } },
    });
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
    if (m.isSprite) m.material.opacity = (m.userData.full ??= m.material.opacity) * opacity;
    if (!m.isMesh || !m.material.isShaderMaterial || shared.has(m.material)) return;
    m.material.uniforms.opacity.value = opacity;
    m.material.transparent = opacity < 1;
    m.material.depthWrite = opacity === 1;
  });
}
export function flat(color, opacity = 1) {
  return cached(
    color + '/' + opacity,
    () =>
      new T.MeshBasicMaterial({
        color,
        opacity,
        transparent: opacity < 1,
        depthWrite: opacity === 1,
        side: T.DoubleSide,
      }),
  );
}

// ---- Forms --------------------------------------------------------------
export function solid(g, geo, c, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1) {
  const material = c?.isMaterial;
  // An unbaked part falls back to its plain colour.
  const m = new T.Mesh(geo, material ? c : flat(typeof c === 'string' ? c : '#c9b8dc'));
  if (!material) m.userData.tint = c;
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
// chamfers shade like a soft rounded edge for 44 triangles.
function chamfer(w, h, d, r) {
  const s = [w / 2, h / 2, d / 2];
  r = Math.min(r, ...s.map((v) => v * 0.98));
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
export function tube(g, c, r, points, steps = 12, sides = 6) {
  const curve = new T.CatmullRomCurve3(points.map((v) => vec(...v)));
  return solid(g, new T.TubeGeometry(curve, steps, r, sides, false), c);
}
export function lathe(g, c, profile, n = 24, x = 0, y = 0, z = 0) {
  return solid(g, new T.LatheGeometry(profile.map((p) => new T.Vector2(...p)), n), c, x, y, z);
}
// Swept tapered tubes give necks, tails and horns a smooth varying section.
export function sweep(g, c, points, radii, sides = 10, detail = 4) {
  const curve = new T.CatmullRomCurve3(
    points.map((p) => vec(...p)),
    false,
    'catmullrom',
  );
  const count = (points.length - 1) * detail,
    path = curve.getPoints(count);
  const { normals, binormals } = curve.computeFrenetFrames(count, false);
  const verts = [],
    indices = [];
  for (let i = 0; i <= count; i++) {
    const f = i / detail,
      k = Math.floor(f),
      r = radii[k] + ((radii[k + 1] ?? 0) - radii[k]) * (f - k);
    for (let j = 0; j < sides; j++) {
      const a = (tau * j) / sides,
        p = path[i]
          .clone()
          .addScaledVector(normals[i], Math.cos(a) * r)
          .addScaledVector(binormals[i], Math.sin(a) * r);
      verts.push(p.x, p.y, p.z);
      if (i < count) {
        const b = i * sides + j,
          n = i * sides + ((j + 1) % sides);
        indices.push(b, n, b + sides, n, n + sides, b + sides);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return solid(g, geo, c);
}
// Outlines are drawn in local xy with optional quadratic control points.
export function relief(g, c, x, y, z, outline, depth = 0.06, b = 0.015, curve = 6) {
  const s = new T.Shape();
  s.moveTo(...outline[0]);
  for (const p of outline.slice(1)) {
    if (p.length === 2) s.lineTo(...p);
    else s.quadraticCurveTo(...p);
  }
  s.closePath();
  const geo = new T.ExtrudeGeometry(s, {
    depth,
    steps: 1,
    bevelEnabled: !!b,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 1,
    curveSegments: curve,
  });
  return solid(g, geo, c, x, y, z - depth / 2);
}
// One pointed leaf, petal, feather or grass blade with a raised midrib, seen
// from both sides. It starts at `from`, ends at `to` and arches along `bow`.
// `shape` moves the widest point: below 1 near the base, above 1 near the tip.
// `single` keeps the front only, for blades the camera never gets behind.
export function leaf(g, c, from, to, width, { bow = [0, 0, 0], face = [0, 0, 1], shape = 1, cup = 0.22, steps = 4, blunt = 0, single = false } = {}) {
  const rows = steps + 1,
    count = rows * 3,
    sides = single ? 1 : 2,
    pos = new Float32Array(count * 3 * sides),
    normal = new Float32Array(count * 3 * sides),
    index = [];
  const dx = to[0] - from[0],
    dy = to[1] - from[1],
    dz = to[2] - from[2];
  for (let i = 0; i <= steps; i++) {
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
    const nx = sy * tz - sz * ty,
      ny = sz * tx - sx * tz,
      nz = sx * ty - sy * tx;
    const w = width * Math.max(Math.max(0, Math.sin(pi * Math.pow(f, shape))) ** 0.8, blunt * (f > 0 ? 1 : 0.4));
    for (let k = 0; k < 3; k++) {
      const at = (i * 3 + k) * 3,
        side = (k - 1) * w,
        rib = k === 1 ? cup * width : 0;
      pos[at] = from[0] + dx * f + bow[0] * arch + sx * side + nx * rib;
      pos[at + 1] = from[1] + dy * f + bow[1] * arch + sy * side + ny * rib;
      pos[at + 2] = from[2] + dz * f + bow[2] * arch + sz * side + nz * rib;
    }
    if (i < steps)
      for (let k = i * 3; k < i * 3 + 2; k++) index.push(k, k + 1, k + 3, k + 1, k + 4, k + 3);
  }
  smooth(pos, normal, index);
  if (!single) {
    // Both faces carry their own outward normals.
    const faces = index.length;
    for (let i = 0; i < count * 3; i++) {
      pos[count * 3 + i] = pos[i];
      normal[count * 3 + i] = -normal[i];
    }
    for (let i = 0; i < faces; i += 3) index.push(index[i] + count, index[i + 2] + count, index[i + 1] + count);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(normal, 3));
  geo.setIndex(index);
  // Leaf-local coordinate along the blade, for base-to-tip gradients.
  geo.userData.along = Array.from({ length: count * sides }, (_, i) => Math.floor((i % count) / 3) / steps);
  return solid(g, geo, c);
}
// Two triangles of grass, always facing the camera side.
export function blade(g, c, [x, y, z], [tx, ty, tz], width) {
  const mx = x + (tx - x) * 0.36,
    my = y + (ty - y) * 0.42,
    geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array([x, y, z, mx + width, my, z, tx, ty, tz, mx - width, my, z]), 3));
  geo.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 0.5, 1, 0.6, 0.6, 1, 0, 1, 0.8, -0.6, 0.6, 1]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.userData.along = [0, 0.42, 1, 0.42];
  return solid(g, geo, c);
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
    for (const k of [a, b, c]) {
      n[k] += x;
      n[k + 1] += y;
      n[k + 2] += z;
    }
  }
}

// ---- Sculpting ----------------------------------------------------------
// Smoothly blended masses for characters, so a cheek flows into a muzzle and
// a hip into a belly instead of balls touching. A coarse distance field is
// meshed once with surface nets when the model is built. Each mass is
// [x, y, z, rx, ry, rz, colour] or a capsule [x, y, z, r, x2, y2, z2, r2, colour].
export function sculpt(g, masses, { cell = 0.055, soft = 0.09, paint } = {}) {
  const parts = masses.map((m) => (m.length === 7 ? { e: m, c: rgb(m[6]) } : { k: m, c: rgb(m[8]) }));
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (const { e, k } of parts)
    for (let a = 0; a < 3; a++) {
      lo[a] = Math.min(lo[a], e ? e[a] - e[3 + a] : Math.min(k[a] - k[3], k[4 + a] - k[7]));
      hi[a] = Math.max(hi[a], e ? e[a] + e[3 + a] : Math.max(k[a] + k[3], k[4 + a] + k[7]));
    }
  const n = lo.map((v, a) => Math.ceil((hi[a] - v + soft) / cell) + 3);
  for (let a = 0; a < 3; a++) lo[a] = (lo[a] + hi[a]) / 2 - ((n[a] - 1) * cell) / 2;
  const near = new Float32Array(parts.length);
  function field(x, y, z) {
    let sum = 0,
      min = Infinity;
    for (let i = 0; i < parts.length; i++) {
      const { e, k } = parts[i];
      let d;
      if (e) {
        const px = (x - e[0]) / e[3],
          py = (y - e[1]) / e[4],
          pz = (z - e[2]) / e[5];
        const k0 = Math.sqrt(px * px + py * py + pz * pz),
          k1 = Math.sqrt((px / e[3]) ** 2 + (py / e[4]) ** 2 + (pz / e[5]) ** 2);
        d = k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(e[3], e[4], e[5]);
      } else {
        const ax = k[4] - k[0],
          ay = k[5] - k[1],
          az = k[6] - k[2];
        const f = clamp(((x - k[0]) * ax + (y - k[1]) * ay + (z - k[2]) * az) / (ax * ax + ay * ay + az * az), 0, 1);
        d = Math.hypot(x - k[0] - ax * f, y - k[1] - ay * f, z - k[2] - az * f) - k[3] - (k[7] - k[3]) * f;
      }
      near[i] = d;
      if (d < min) min = d;
    }
    // Exponential smooth minimum, anchored at the nearest mass.
    for (let i = 0; i < parts.length; i++) sum += near[i] = Math.exp((-4 * (near[i] - min)) / soft);
    return min - (Math.log(sum) * soft) / 4;
  }
  const [nx, ny, nz] = n,
    grid = new Float32Array(nx * ny * nz),
    at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; ) {
        // Far from the surface the distance itself says how many samples
        // along the row can only have the same sign.
        const d = field(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell),
          skip = Math.max(1, Math.floor((Math.abs(d) / cell) * 0.45));
        for (const end = Math.min(nx, i + skip); i < end; i++) grid[at(i, j, k)] = d;
      }
  const ids = new Int32Array(nx * ny * nz).fill(-1),
    pos = [],
    normal = [],
    tones = [],
    index = [];
  const steps = [1, nx, nx * ny];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const base = at(i, j, k);
        let count = 0,
          sx = 0,
          sy = 0,
          sz = 0;
        for (let c = 0; c < 8; c++) {
          const a = [c & 1, (c >> 1) & 1, c >> 2],
            va = grid[base + a[0] + a[1] * nx + a[2] * nx * ny];
          for (let axis = 0; axis < 3; axis++) {
            if (a[axis]) continue;
            const vb = grid[base + a[0] + a[1] * nx + a[2] * nx * ny + steps[axis]];
            if (va < 0 === vb < 0) continue;
            const f = va / (va - vb);
            sx += a[0] + (axis === 0 ? f : 0);
            sy += a[1] + (axis === 1 ? f : 0);
            sz += a[2] + (axis === 2 ? f : 0);
            count++;
          }
        }
        if (!count) continue;
        const x = lo[0] + (i + sx / count) * cell,
          y = lo[1] + (j + sy / count) * cell,
          z = lo[2] + (k + sz / count) * cell;
        const h = cell * 0.4;
        const v = vec(
          field(x + h, y, z) - field(x - h, y, z),
          field(x, y + h, z) - field(x, y - h, z),
          field(x, y, z + h) - field(x, y, z - h),
        ).normalize();
        const d = field(x, y, z);
        let total = 0,
          c = [0, 0, 0];
        for (let m = 0; m < parts.length; m++) {
          total += near[m];
          for (let q = 0; q < 3; q++) c[q] += parts[m].c[q] * near[m];
        }
        c = c.map((q) => q / total);
        ids[base] = pos.length / 3;
        const p = [x - v.x * d, y - v.y * d, z - v.z * d];
        pos.push(...p);
        normal.push(v.x, v.y, v.z);
        tones.push(...(paint?.(p, v, c) ?? c));
      }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const base = at(i, j, k),
          inside = grid[base] < 0;
        for (let axis = 0; axis < 3; axis++) {
          if (inside === grid[base + steps[axis]] < 0) continue;
          const u = steps[(axis + 1) % 3],
            v = steps[(axis + 2) % 3];
          const q = [ids[base - u - v], ids[base - v], ids[base], ids[base - u]];
          if (!inside) q.reverse();
          index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
        }
      }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  geo.setIndex(index);
  geo.userData.tones = tones;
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
  const sprite = new T.Sprite(
    new T.SpriteMaterial({ map: radial(), color: c, opacity, depthWrite: false, blending: T.AdditiveBlending }),
  );
  sprite.position.set(x, y, z);
  sprite.scale.set(size, size, 1);
  g.add(sprite);
  return sprite;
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
uniform float time;
varying vec2 vUv;
varying vec4 vTone;
void main() {
  vec4 w = modelMatrix * vec4(centre, 1.0);
  float a = time * (0.35 + 0.3 * fract(centre.x * 7.13)) + centre.x * 5.0 + centre.z * 3.0;
  w.xyz += drift * vec3(sin(a), 0.55 * sin(a * 1.31 + 1.0), 0.6 * cos(a * 0.83));
  vec4 p = viewMatrix * w;
  p.xy += position.xy * length(modelMatrix[0].xyz);
  vUv = uv;
  vTone = tone;
  if (drift > 0.0) vTone.a *= 0.62 + 0.38 * sin(a * 3.1);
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
function haloMaterial() {
  return cached(
    'halo',
    () =>
      new T.ShaderMaterial({
        vertexShader: haloVertex,
        fragmentShader: haloFragment,
        uniforms: { time: clock },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
  );
}
// A soft contact shadow. Static ones are merged into one draw per island.
export function shadow(g, x, z, w, d, y = 0.019, strength = 0.42) {
  const mat = new T.MeshBasicMaterial({
    color: '#2a2052',
    transparent: true,
    opacity: strength,
    depthWrite: false,
    map: radial(),
  });
  const mesh = solid(g, form('disc', () => new T.CircleGeometry(1, 24)), mat, x, y, z, w, d, 1);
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
varying vec3 vShade;
void main() {
  vShade = vec3(uv, strength);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const shadeFragment = `
varying vec3 vShade;
void main() {
  float d = clamp(1.0 - length(vShade.xy), 0.0, 1.0);
  gl_FragColor = vec4(0.17, 0.11, 0.33, vShade.z * d * d * (3.0 - 2.0 * d));
}`;
function shadeMaterial() {
  return cached(
    'shade',
    () =>
      new T.ShaderMaterial({
        vertexShader: shadeVertex,
        fragmentShader: shadeFragment,
        transparent: true,
        depthWrite: false,
      }),
  );
}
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
const world = new T.Matrix4();
// Bake opaque shapes into one mesh per moving part, static shadows into a
// second and static glows into a third. Explicitly animated children and
// see-through materials stay independent.
export function batch(root, name = 'both', { own = false, ground = false } = {}) {
  const parts = [],
    halos = [],
    marks = [];
  let material;
  (function collect(obj) {
    for (const child of [...obj.children]) {
      if (child.userData.live) batch(child, name, { own, ground });
      else if (child.userData.halo) halos.push(child);
      else if (child.userData.shade) marks.push(child);
      else if (child.isMesh && (child.userData.tint || (child.material.isMeshBasicMaterial && !child.material.transparent && !child.material.map)))
        parts.push(child);
      else if (child.isGroup) collect(child);
    }
  })(root);
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert(),
    p = vec(0, 0, 0);
  if (parts.length) {
    let total = 0,
      indices = 0,
      windy = false;
    const baked = parts.map((part) => {
      const t = part.userData.tint,
        look = t && !Array.isArray(t) && typeof t === 'object' ? t : { c: t ?? '#' + part.material.color.getHexString(), glow: t ? 0 : 1 };
      const mesh = look.facet ? cut(part.geometry) : raw(part.geometry);
      total += mesh.count;
      indices += mesh.index?.length ?? mesh.count;
      windy ||= !!(look.sway || look.shine || look.flow);
      return { mesh, look, part, m: world.multiplyMatrices(inverse, part.matrixWorld).elements.slice() };
    });
    const pos = new Float32Array(total * 3),
      normal = new Int8Array(total * 4),
      tone = new Uint8Array(total * 4),
      fx = windy && new Uint8Array(total * 4),
      index = total > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    let start = 0,
      cursor = 0;
    baked.forEach(({ mesh, look, part, m }, order) => {
      const { count, position, along, tones, index: list } = mesh,
        turn = mesh.normal;
      const { c, glow = 0, sway = 0, shine = 0, flow = 0, plain = false } = look;
      // Cofactors of the 3x3 part carry normals through uneven scales.
      const [m0, m1, m2, , m4, m5, m6, , m8, m9, m10, , mx, my, mz] = m;
      const n0 = m5 * m10 - m6 * m9,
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
      let low = Infinity,
        high = -Infinity;
      for (let i = 0, at = start * 3; i < count * 3; i += 3, at += 3) {
        const x = position[i],
          y = position[i + 1],
          z = position[i + 2],
          up = m1 * x + m5 * y + m9 * z + my;
        pos[at] = m0 * x + m4 * y + m8 * z + mx;
        pos[at + 1] = up;
        pos[at + 2] = m2 * x + m6 * y + m10 * z + mz;
        if (up < low) low = up;
        if (up > high) high = up;
      }
      const pair = Array.isArray(c) && typeof c[0] !== 'number' ? [rgb(c[0]), rgb(c[1])] : null,
        mix = typeof c === 'function' ? c : null,
        one = pair || mix ? null : rgb(c),
        span = high - low > 0.03 ? high - low : 0,
        glows = typeof glow === 'function',
        phase = flow ? (look.phase ?? 0) * 255 : sway && look.loose ? (order * 97) % 256 : 0;
      for (let i = 0; i < count; i++) {
        const at = (start + i) * 4,
          y = pos[(start + i) * 3 + 1],
          f = along ? along[i] : span ? (y - low) / span : 1;
        const x = turn[i * 3],
          u = turn[i * 3 + 1],
          v = turn[i * 3 + 2];
        const nx = n0 * x + n4 * u + n8 * v,
          ny = n1 * x + n5 * u + n9 * v,
          nz = n2 * x + n6 * u + n10 * v,
          len = sign / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        normal[at] = nx * len;
        normal[at + 1] = ny * len;
        normal[at + 2] = nz * len;
        let r, gr, b;
        if (tones) {
          r = tones[i * 3];
          gr = tones[i * 3 + 1];
          b = tones[i * 3 + 2];
        } else if (pair) {
          r = pair[0][0] + (pair[1][0] - pair[0][0]) * f;
          gr = pair[0][1] + (pair[1][1] - pair[0][1]) * f;
          b = pair[0][2] + (pair[1][2] - pair[0][2]) * f;
        } else if (one) {
          // A plain colour is painted a little warmer above and cooler below.
          const k = plain || glow === 1 ? 0 : f - 0.62;
          r = one[0] + k * 0.13;
          gr = one[1] + k * 0.15;
          b = one[2] + k * 0.07;
        } else [r, gr, b] = rgb(mix(position[i * 3], position[i * 3 + 1], position[i * 3 + 2], f, (ny * len) / 127));
        const lamp = glows ? glow(f) : glow;
        // Contact darkening where a model meets the ground.
        if (ground && y < 0.42 && !(glow >= 1)) {
          const dim = 1 - 0.24 * clamp(1 - y / 0.42, 0, 1) ** 2;
          r *= dim;
          gr *= dim;
          b *= dim * 1.04;
        }
        tone[at] = clamp(r, 0, 1) * 255;
        tone[at + 1] = clamp(gr, 0, 1) * 255;
        tone[at + 2] = clamp(b, 0, 1) * 255;
        tone[at + 3] = lamp * 255;
        if (fx) {
          // Wind bends a plant by its height, so its parts move together.
          fx[at] = clamp((sway * y) / 3, 0, 1) * 255;
          fx[at + 1] = phase;
          fx[at + 2] = shine * 255;
          fx[at + 3] = 255 - Math.round(clamp(typeof flow === 'function' ? flow(f) : flow * f * f, 0, 1) * 255);
        }
      }
      const corner = list ? list.length : count,
        second = flipped ? 2 : 1;
      for (let i = 0; i < corner; i += 3) {
        index[cursor++] = start + (list ? list[i] : i);
        index[cursor++] = start + (list ? list[i + second] : i + second);
        index[cursor++] = start + (list ? list[i + 3 - second] : i + 3 - second);
      }
      start += count;
      if (!shared.has(part.geometry)) part.geometry.dispose();
      part.removeFromParent();
    });
    const merged = new T.BufferGeometry();
    merged.setIndex(new T.BufferAttribute(index, 1));
    merged.setAttribute('position', new T.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new T.BufferAttribute(normal, 4, true));
    merged.setAttribute('tone', new T.BufferAttribute(tone, 4, true));
    if (fx) merged.setAttribute('fx', new T.BufferAttribute(fx, 4, true));
    material = art(name, own);
    const mesh = new T.Mesh(merged, material);
    mesh.userData.baked = true;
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
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    root.add(mesh);
  }
  return material;
}
// Remove a model and dispose only what it owns, so a single island or
// creature can be replaced while the rest of the scene keeps rendering.
export function release(root) {
  const geometries = new Set(),
    mats = new Set(),
    textures = new Set();
  root.traverse((obj) => {
    // Sprites use one geometry owned by three.js itself.
    if (obj.geometry && !obj.isSprite && !shared.has(obj.geometry)) geometries.add(obj.geometry);
    for (const m of [obj.material].flat()) {
      if (!m || shared.has(m)) continue;
      mats.add(m);
      if (m.map && !shared.has(m.map)) textures.add(m.map);
    }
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
    if (obj.geometry && !obj.isSprite) geometries.add(obj.geometry);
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
