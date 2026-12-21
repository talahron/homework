import * as T from './three.js';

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
function material(color) {
  if (typeof color === 'object') return color;
  if (!materials.has(color)) materials.set(color, share(new T.MeshLambertMaterial({ color })));
  return materials.get(color);
}
export function flat(color, opacity = 1) {
  const key = color + '/' + opacity;
  if (!materials.has(key))
    materials.set(
      key,
      share(
        new T.MeshBasicMaterial({
          color,
          opacity,
          transparent: opacity < 1,
          depthWrite: opacity === 1,
          side: T.DoubleSide,
        })
      )
    );
  return materials.get(key);
}
export function solid(g, geo, c, x, y, z, w = 1, h = 1, d = 1) {
  const m = new T.Mesh(geo, material(c));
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
    d
  );
}
export function box(g, c, x, y, z, w, h, d, r = 0.04) {
  const geo = form([w, h, d, r].join(), () => new T.RoundedBoxGeometry(w, h, d, r > 0 ? 1 : 0, r));
  return solid(g, geo, c, x, y, z);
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
    1
  );
}
export function diamond(g, c, x, y, z, w, h = w * 1.35, d = w * 0.6) {
  return solid(
    g,
    form('gem', () => new T.OctahedronGeometry(1)),
    c,
    x,
    y,
    z,
    w,
    h,
    d
  );
}
export function ring(g, c, x, y, z, r, size, stretch = 1, horizontal = false) {
  const m = solid(
    g,
    form('r' + [r, size].join(), () => new T.TorusGeometry(r, size, 6, 36)),
    c,
    x,
    y,
    z,
    1,
    stretch,
    1
  );
  if (horizontal) m.rotation.x = pi / 2;
  return m;
}
export function tube(g, c, r, points, steps = 12, sides = 6) {
  const curve = new T.CatmullRomCurve3(points.map((v) => vec(...v)));
  return solid(g, new T.TubeGeometry(curve, steps, r, sides, false), c, 0, 0, 0);
}
// Swept tapered tubes give necks, tails and horns a smooth varying section.
export function sweep(g, c, points, radii, sides = 10) {
  const curve = new T.CatmullRomCurve3(
    points.map((p) => vec(...p)),
    false,
    'catmullrom'
  );
  const count = (points.length - 1) * 4,
    path = curve.getPoints(count);
  const { normals, binormals } = curve.computeFrenetFrames(count, false);
  const verts = [],
    indices = [];
  for (let i = 0; i <= count; i++) {
    const f = i / 4,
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
  return solid(g, geo, c, 0, 0, 0);
}
// Outlines are drawn in local xy with optional quadratic control points.
export function relief(g, c, x, y, z, outline, depth = 0.06, b = 0.015) {
  const s = new T.Shape();
  s.moveTo(...outline[0]);
  for (const p of outline.slice(1)) {
    if (p.length === 2) s.lineTo(...p);
    else s.quadraticCurveTo(...p);
  }
  s.closePath();
  const geo = new T.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: !!b,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 6,
  });
  return solid(g, geo, c, x, y, z - depth / 2);
}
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
    new T.SpriteMaterial({ map: radial(), color: c, opacity, depthWrite: false, blending: T.AdditiveBlending })
  );
  sprite.position.set(x, y, z);
  sprite.scale.set(size, size, 1);
  g.add(sprite);
  return sprite;
}
export function shadow(g, x, z, w, d, y = 0.019) {
  const mat = new T.MeshBasicMaterial({
    color: '#2a2052',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    map: radial(),
  });
  const mesh = solid(
    g,
    form('disc', () => new T.CircleGeometry(1, 24)),
    mat,
    x,
    y,
    z,
    w,
    d,
    1
  );
  mesh.rotation.x = -pi / 2;
  return mesh;
}

// Bake opaque shapes into one vertex-coloured mesh per moving part. Keep
// lights, transparent shadows and explicitly animated children independent.
export function batch(root) {
  const parts = [];
  function collect(obj) {
    for (const child of [...obj.children]) {
      if (child.userData.live) batch(child);
      else if (child.isMesh && child.material.isMeshLambertMaterial) parts.push(child);
      else if (child.isGroup) collect(child);
    }
  }
  collect(root);
  if (parts.length < 2) return;
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const pos = [],
    normal = [],
    color = [],
    indices = [];
  for (const part of parts) {
    const geo = part.geometry.clone().applyMatrix4(inverse.clone().multiply(part.matrixWorld));
    const start = pos.length / 3,
      c = part.material.color;
    const { position, normal: n } = geo.attributes;
    for (let i = 0; i < position.count; i++) {
      pos.push(position.getX(i), position.getY(i), position.getZ(i));
      normal.push(n.getX(i), n.getY(i), n.getZ(i));
      color.push(c.r, c.g, c.b);
    }
    if (geo.index) for (const index of geo.index.array) indices.push(start + index);
    else for (let i = 0; i < position.count; i++) indices.push(start + i);
    geo.dispose();
    part.removeFromParent();
  }
  const merged = new T.BufferGeometry();
  merged.setIndex(indices);
  for (const [name, data] of Object.entries({ position: pos, normal, color }))
    merged.setAttribute(name, new T.Float32BufferAttribute(data, 3));
  solid(root, merged, new T.MeshLambertMaterial({ vertexColors: true }), 0, 0, 0);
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
