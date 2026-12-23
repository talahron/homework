import * as T from './three.js';
import { group, jointed, joints } from './shape.js';

// One draw call for many moving parts. A home with its garden has about a
// hundred groups that move by themselves, and drawing them one after another is
// what an older phone is slowest at. rig() puts the baked meshes below `roots`
// together, one mesh per kind of paint. Every point remembers the number of its
// part, and right before the mesh is drawn the places of all its parts are
// handed to the shader. Nothing else has to know: groups are moved, turned,
// scaled and hidden as if each of them were still on its own.
//
// The meshes of the parts stay where they are, on a layer that the camera does
// not see (`backstage`). A part whose points change, such as an opening bud,
// goes back to drawing itself, because only then is its small buffer cheaper.
export const backstage = 1;
// A model as large as the whole meadow is one call already.
const heavy = 14000;
const points = (m) => m.geometry.attributes.position;

// `room` is how far a part may move beyond where all of them were built.
export function rig(parent, roots = [parent], room = 1.2) {
  const kinds = new Map();
  if (joints.most)
    for (const root of roots)
      root.traverse((m) => {
        const { kind } = m.userData;
        // Feathers that open and close every frame and see-through paint are
        // left alone, and nothing belongs to two rigs.
        if (!kind || m.layers.mask !== 1 || m.parent.userData.loose || points(m).count > heavy) return;
        if (kind.startsWith('paint') && m.material.transparent) return;
        if (!kinds.has(kind)) kinds.set(kind, []);
        kinds.get(kind).push(m);
      });
  parent.updateWorldMatrix(true, true);
  const holder = group(parent),
    joined = [];
  holder.matrixAutoUpdate = false;
  for (const [kind, meshes] of kinds) {
    const all = meshes.map((m) => ({ m, box: box(m), at: middle(m) })).sort((a, b) => a.at - b.at);
    for (let i = 0; i < all.length; i += joints.most) {
      const some = all.slice(i, i + joints.most);
      // One alone gains nothing, except that shades and lights then need only
      // one of their two shaders.
      if (some.length < 2 && kind.startsWith('paint')) continue;
      holder.add(join(parent, kind, some, room));
      joined.push(...some.map(({ m }) => m));
    }
  }
  // Lets the parts draw themselves again, before the rig is replaced.
  holder.userData.undo = () => {
    for (const m of joined) m.layers.set(0);
  };
  return holder;
}

// The space that a baked mesh takes up in its own group: its middle and half
// its size. A light is listed by its centre and reaches as far as its glow, and
// wind needs a little room.
function box({ geometry: { attributes } }) {
  const { centre, position } = attributes;
  let more = 0.3;
  if (centre) for (const v of position.array) more = Math.max(more, v + 0.8);
  return bounds((centre ?? position).array, more);
}
function bounds(p, more) {
  const b = [0, 0, 0, 0, 0, 0];
  for (let k = 0; k < 3; k++) {
    let low = Infinity,
      high = -Infinity;
    for (let i = k; i < p.length; i += 3) {
      const v = p[i];
      if (v < low) low = v;
      if (v > high) high = v;
    }
    b[k] = (low + high) / 2;
    b[k + 3] = (high - low) / 2 + more;
  }
  return b;
}
const along = (e, b, k) => e[k] * b[0] + e[k + 4] * b[1] + e[k + 8] * b[2] + e[k + 12];
function middle(m) {
  return along(m.matrixWorld.elements, box(m), 0);
}

function join(parent, kind, some, room) {
  const [base, theme] = kind.split('/'),
    parts = some.map(({ m }) => m),
    pose = new Float32Array(joints.most * 12),
    { geometry, starts } = merge(base, parts),
    mesh = new T.Mesh(geometry, jointed(base, theme, pose)),
    // What each part looked like when it was taken in.
    known = parts.map((m) => points(m).version);
  mesh.userData.rig = kind;
  mesh.matrixAutoUpdate = false;
  if (base !== 'paint') mesh.userData.soft = true;
  // Contact shadows lie below every light, and lights come last.
  mesh.renderOrder = { paint: 0, shade: -1, halo: 2 }[base];
  geometry.boundingSphere = around(parent, some, room);
  for (const m of parts) m.layers.set(backstage);
  mesh.onBeforeRender = (renderer, scene, camera) => {
    look(camera);
    let first = -1,
      last = -1;
    for (let i = 0, at = 0; i < parts.length; i++, at += 12) {
      const m = parts[i];
      let o = m;
      if (m.layers.mask === 1) o = null;
      // It is drawn here one last time, and by itself from the next frame on.
      else if (points(m).version !== known[i]) m.layers.set(0);
      while (o && o !== parent && o.visible) o = o.parent;
      if (o !== parent) {
        pose.fill(0, at, at + 12);
        continue;
      }
      const e = m.matrixWorld.elements;
      pose[at] = e[0];
      pose[at + 1] = e[4];
      pose[at + 2] = e[8];
      pose[at + 3] = e[12];
      pose[at + 4] = e[1];
      pose[at + 5] = e[5];
      pose[at + 6] = e[9];
      pose[at + 7] = e[13];
      pose[at + 8] = e[2];
      pose[at + 9] = e[6];
      pose[at + 10] = e[10];
      pose[at + 11] = e[14];
      if (!seen(e, some[i].box)) continue;
      if (first < 0) first = i;
      last = i;
    }
    // The parts are in order from west to east, so those in the picture are
    // neighbours in the list as well.
    if (first < 0) geometry.setDrawRange(0, 0);
    else geometry.setDrawRange(starts[first], starts[last + 1] - starts[first]);
  };
  return mesh;
}

// A ball around all parts, in the space of the parent.
const paper = new T.CircleGeometry(1, 3);
paper.computeBoundingSphere();
function around(parent, some, room) {
  const ball = paper.boundingSphere.clone(),
    back = parent.matrixWorld.clone().invert(),
    to = new T.Matrix4(),
    size = [0, 1, 2].map((k) => {
      let low = Infinity,
        high = -Infinity;
      for (const { m, box } of some) {
        const e = to.multiplyMatrices(back, m.matrixWorld).elements,
          at = along(e, box, k),
          half = Math.abs(e[k]) * box[3] + Math.abs(e[k + 4]) * box[4] + Math.abs(e[k + 8]) * box[5];
        low = Math.min(low, at - half);
        high = Math.max(high, at + half);
      }
      ball.center.setComponent(k, (low + high) / 2);
      return high - low;
    });
  ball.radius = Math.hypot(...size) / 2 + room;
  return ball;
}

function merge(base, parts) {
  const geometry = new T.BufferGeometry(),
    names = new Set(parts.flatMap((m) => Object.keys(m.geometry.attributes)));
  let count = 0,
    corners = 0;
  for (const m of parts) {
    count += points(m).count;
    corners += m.geometry.index.count;
  }
  for (const name of names) {
    const like = parts.find((m) => m.geometry.attributes[name]).geometry.attributes[name],
      n = like.itemSize,
      all = new like.array.constructor(count * n);
    let at = 0;
    for (const m of parts) {
      const from = m.geometry.attributes[name],
        end = at + points(m).count * n;
      if (from) all.set(from.array, at);
      // No wind and no wave: what a mesh without `fx` reads.
      else for (let i = at + 3; i < end; i += 4) all[i] = 255;
      at = end;
    }
    geometry.setAttribute(name, new T.BufferAttribute(all, n, like.normalized));
  }
  // The number of the part: in the spare fourth byte of the normal, or beside
  // the few corners of a shade or a light.
  const number = base === 'paint' ? geometry.attributes.normal : new T.BufferAttribute(new Float32Array(count), 1),
    step = number.itemSize,
    index = count > 65535 ? new Uint32Array(corners) : new Uint16Array(corners),
    starts = [0];
  let start = 0,
    k = 0;
  parts.forEach((m, part) => {
    const list = m.geometry.index.array,
      // A mirrored part would turn its back on the camera.
      flip = m.matrixWorld.determinant() < 0 ? 1 : 0;
    for (let i = 0; i < list.length; i += 3) {
      index[k++] = start + list[i];
      index[k++] = start + list[i + 1 + flip];
      index[k++] = start + list[i + 2 - flip];
    }
    starts.push(k);
    const end = start + points(m).count;
    for (let i = start; i < end; i++) number.array[(i + 1) * step - 1] = part;
    start = end;
  });
  geometry.setAttribute(base === 'paint' ? 'facing' : 'part', number);
  geometry.setIndex(new T.BufferAttribute(index, 1));
  return { geometry, starts };
}

// The land with everything that stands still on it is one mesh as wide as the
// island. Its triangles are put in order from west to east, and only the
// stretch that the camera sees is drawn.
export function stretch(mesh, strips = 14) {
  const { geometry } = mesh,
    list = geometry.index.array,
    p = points(mesh).array,
    total = list.length / 3,
    whole = bounds(p, 0),
    left = whole[0] - whole[3],
    width = (2 * whole[3]) / strips || 1,
    of = new Uint8Array(total),
    starts = new Uint32Array(strips + 1),
    ends = Array.from({ length: strips }, () => [Infinity, -Infinity]);
  for (let i = 0; i < total; i++) {
    const a = p[list[i * 3] * 3],
      b = p[list[i * 3 + 1] * 3],
      c = p[list[i * 3 + 2] * 3],
      strip = Math.min(strips - 1, Math.floor(((a + b + c) / 3 - left) / width)),
      end = ends[strip];
    of[i] = strip;
    starts[strip + 1] += 3;
    end[0] = Math.min(end[0], a, b, c);
    end[1] = Math.max(end[1], a, b, c);
  }
  for (let s = 0; s < strips; s++) starts[s + 1] += starts[s];
  const next = starts.slice(),
    index = new list.constructor(list.length);
  for (let i = 0; i < total; i++) {
    let at = next[of[i]];
    next[of[i]] += 3;
    index[at++] = list[i * 3];
    index[at++] = list[i * 3 + 1];
    index[at] = list[i * 3 + 2];
  }
  geometry.setIndex(new T.BufferAttribute(index, 1));
  const boxes = ends.map(([low, high]) => (high < low ? whole : [(low + high) / 2, whole[1], whole[2], (high - low) / 2 + 0.3, whole[4] + 0.3, whole[5] + 0.3]));
  mesh.onBeforeRender = (renderer, scene, camera) => {
    look(camera);
    const e = mesh.matrixWorld.elements;
    let first = 0,
      last = strips;
    while (first < last && !seen(e, boxes[first])) first++;
    while (last > first && !seen(e, boxes[last - 1])) last--;
    geometry.setDrawRange(starts[first], starts[last] - starts[first]);
  };
}

// Is a box in the picture? Every camera of the game is orthographic, so its
// middle and half its size, both turned into picture coordinates, decide.
const view = new T.Matrix4();
const look = (camera) => view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
function seen(e, [x, y, z, w, h, d]) {
  const v = view.elements;
  for (let k = 0; k < 2; k++) {
    const a = v[k] * e[0] + v[k + 4] * e[1] + v[k + 8] * e[2],
      b = v[k] * e[4] + v[k + 4] * e[5] + v[k + 8] * e[6],
      c = v[k] * e[8] + v[k + 4] * e[9] + v[k + 8] * e[10],
      middle = a * x + b * y + c * z + v[k] * e[12] + v[k + 4] * e[13] + v[k + 8] * e[14] + v[k + 12];
    if (Math.abs(middle) > 1 + Math.abs(a) * w + Math.abs(b) * h + Math.abs(c) * d) return false;
  }
  return true;
}
