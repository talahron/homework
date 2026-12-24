import * as T from './three.js';
import { blend, clamp, group, lathe, lit, rgb, solid, sweep, tau, vec } from './shape.js';

// What every companion's face and coat are made with, whatever its species.
export const sides = [-1, 1],
  gold = ['#d9944a', '#ffeaa0'];
// Paint a coat onto a sculpted mass: light from above, shade below, a pale
// front where `belly` says so.
export function coat(tones, belly = () => 0) {
  return (p, n, c) => {
    let out = blend(c, tones.light, clamp(n.y * 0.55, 0, 0.5));
    out = blend(out, tones.shade, clamp(-n.y * 0.6 - 0.02, 0, 0.55));
    return blend(out, tones.belly, clamp(belly(p, n), 0, 1));
  };
}
// Find where a level ray meets a sculpted head, so that eyes, lips and nostrils
// lie in the skin instead of floating in front of it. One face asks a thousand
// times, so the triangles are sorted by height first and a ray only looks at
// those of its own layer.
export function skin(mesh) {
  const p = mesh.geometry.attributes.position.array,
    index = mesh.geometry.index.array;
  let low = Infinity,
    high = -Infinity;
  for (let i = 1; i < p.length; i += 3) {
    if (p[i] < low) low = p[i];
    if (p[i] > high) high = p[i];
  }
  const rows = 48,
    layers = Array.from({ length: rows }, () => []),
    row = (y) => clamp(Math.floor(((y - low) / (high - low)) * rows), 0, rows - 1);
  for (let i = 0; i < index.length; i += 3) {
    const a = p[index[i] * 3 + 1],
      b = p[index[i + 1] * 3 + 1],
      c = p[index[i + 2] * 3 + 1];
    for (let k = row(Math.min(a, b, c) - 1e-5), end = row(Math.max(a, b, c) + 1e-5); k <= end; k++) layers[k].push(i);
  }
  return ([ox, oy, oz], [dx, dy, dz], far = false) => {
    let best = far ? -Infinity : Infinity,
      out = null;
    for (const i of layers[row(oy)]) {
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
// Where an eye sits on the skin, and place(u, v, lift): a point of it, measured
// from there. `u` runs to the outer corner, which lies a little higher.
export function socketOf(find, d, { x, y, turn, tilt = 0 }) {
  const seat = find([d * x, y, 1.4], [0, 0, -1]).point,
    right = vec(Math.cos(turn), 0, -d * Math.sin(turn)),
    out = vec(d * Math.sin(turn), 0, Math.cos(turn)),
    place = (u, v, lift) => {
      const px = u * d,
        py = v + u * tilt;
      const from = [seat[0] + right.x * px + out.x * 0.35, seat[1] + py, seat[2] + right.z * px + out.z * 0.35];
      const hit = find(from, [-out.x, 0, -out.z]);
      const t = 0.35 - (hit ? Math.min(hit.t, 0.47) : 0.47) + lift;
      return [right.x * px + out.x * t, py, right.z * px + out.z * t];
    };
  return { seat, place };
}
// A shape from a list of points and triangles, shaded softly.
export function form3(g, points, index, c) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return solid(g, geo, c);
}
// What an eye is painted with: thin sheets that follow the skin and end at the
// lids. `low` and `top` say where those are for every place along the eye.
export const foils = (socket, place, { w, low, top }, d) =>
  function sheet(c, cx, cy, rx, ry, lift, glow, steps = 22) {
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
// An almond eye painted onto the skin. `d` is the side, `iris` the size of the
// coloured ring, `tilt` how far the outer corner lifts.
export function almond(head, find, blink, d, { x, y, w, h, turn, iris: k, tilt, pupil, white, ring, honey, dark, lash, under, brow, rise, line, star }) {
  // ---- Eye: every layer is a thin sheet following the skin.
  const { seat, place } = socketOf(find, d, { x, y, turn, tilt }),
    socket = group(head, ...seat, true);
  blink.push(socket);
  const top = (u) => h * Math.max(0, 1 - Math.abs(u / w) ** 2.3) ** 0.62,
    low = (u) => -h * 0.72 * Math.max(0, 1 - Math.abs(u / w) ** 2.1) ** 0.8;
  const sheet = foils(socket, place, { w, low, top }, d);
  const iris = w * k,
    look = -w * 0.06;
  sheet((px, py) => blend(white[0], white[1], clamp(py / h, 0, 1)), 0, 0, w * 1.3, h * 1.6, 0.005, 0.8);
  sheet(ring, look, h * 0.1, iris * 1.09, iris * 1.13, 0.011, 0.85);
  sheet((px, py) => blend(honey[0], honey[1], clamp(0.45 + py / h, 0, 1)), look, h * 0.1, iris * 0.95, iris, 0.017, 0.85);
  sheet(dark, look, h * 0.12, iris * pupil[0], iris * pupil[1], 0.023, 1, 16);
  sheet('#ffffff', look - iris * 0.34 * d, h * 0.42, iris * 0.28, iris * 0.28, 0.03, 1, 10);
  sheet(star ?? '#fff3d8', look + iris * 0.36 * d, -h * 0.22, iris * 0.14, iris * 0.14, 0.03, 1, 8);
  // A tiny four-pointed star shines in the eye.
  if (star) for (const [rx, ry] of [[0.07, 0.34], [0.34, 0.07]]) sheet(star, look + iris * 0.36 * d, -h * 0.22, iris * rx, iris * ry, 0.031, 1, 8);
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
// Closed, smiling eyes. They replace the open ones for a moment of joy.
export function smiles(head, find, { x, y, w, h, turn = 0.5, lash }) {
  const g = group(head, 0, 0, 0, true);
  for (const d of sides) {
    const line = [-1, -0.55, 0, 0.55, 1].map((u) => {
      const hit = find([d * x + d * u * w * Math.cos(turn), y + h * (0.62 * (1 - u * u) - 0.2), 1.4], [0, 0, -1]);
      return hit ? hit.point.map((v, i) => v + [hit.normal.x, hit.normal.y, hit.normal.z][i] * 0.012) : [d * x, y, 0.3];
    });
    sweep(g, lit(lash, 0.9), line, [0.006, 0.017, 0.021, 0.017, 0.004], 6, 4);
    sweep(g, lit(lash, 0.9), [line[4], line[4].map((v, i) => v + [d * 0.035, 0.022, -0.012][i])], [0.012, 0.001], 5, 2);
  }
  g.visible = false;
  return g;
}
// Closed eyes that lie exactly where the open ones are, also on a slender face:
// `bend` 1 is laughter, an arc with a small flick, and -1 is sleep, a hanging
// arc with lashes on the cheek.
export function closed(head, find, eye, bend) {
  const { w, h, line = 1, lash } = eye,
    g = group(head, 0, 0, 0, true);
  for (const d of sides) {
    // Asleep, the outer corners sink.
    const { seat, place } = socketOf(find, d, bend > 0 ? eye : { ...eye, tilt: 0.4 * (eye.tilt ?? 0) }),
      arc = (u) => h * (bend > 0 ? 0.62 * (1 - u * u) - 0.2 : 0.02 - 0.46 * (1 - u * u)),
      on = (u, v, lift = 0.012) => place(u * w, v, lift).map((p, i) => p + seat[i]),
      stroke = (points, r) => sweep(g, lit(lash, 0.9), points, r.map((v) => v * line), points.length > 2 ? 6 : 5, points.length > 2 ? 4 : 2);
    stroke([-1, -0.55, 0, 0.55, 1].map((u) => on(u, arc(u))), [0.003, 0.015, 0.021, 0.019, 0.006]);
    if (bend > 0) stroke([on(0.9, arc(0.9)), on(1.3, arc(0.9) + 0.2 * h, 0.02)], [0.014, 0.001]);
    else for (const u of [0.24, 0.6, 0.94]) stroke([on(u, arc(u)), on(u + 0.2, arc(u) - 0.4 * h, 0.03)], [0.013, 0.001]);
  }
  g.visible = false;
  return g;
}
// Where the lips lie when a mouth opens for a voice (lightwork.js): three lines
// over the skin, from the smile (k = 0) down to where the lower lip ends (1).
// `line(k)` lists one half of each, from the middle outwards.
export const gape = (line) =>
  [0, 0.5, 1].map((k) => {
    const half = line(k);
    return [...half.slice(1).map(([x, y, z]) => [-x, y, z]).reverse(), ...half];
  });
// A long soft plume: a ribbon that follows a curve, with a raised quill and
// a width of its own at every step. Seen from both sides. What lies on a plume,
// its quill or an eye, takes the same curve, but only a `part` of it, and lies
// `lift` above it.
export function plume(g, c, points, width, { face = [0, 0, 1], steps = 14, cup = 0.16, single = false, part = [0, 1], lift = () => 0 } = {}) {
  const curve = new T.CatmullRomCurve3(points.map((q) => vec(...q))),
    far = Array.from({ length: steps + 1 }, (_, i) => part[0] + ((part[1] - part[0]) * i) / steps),
    path = far.map((q) => curve.getPoint(q)),
    count = (steps + 1) * 3,
    faces = single ? 1 : 2,
    pos = new Float32Array(count * 3 * faces),
    index = [],
    f = vec(...face),
    t = vec(0, 0, 0),
    s = vec(0, 0, 0),
    n = vec(0, 0, 0);
  for (let i = 0; i <= steps; i++) {
    t.subVectors(path[Math.min(steps, i + 1)], path[Math.max(0, i - 1)]).normalize();
    s.crossVectors(t, f).normalize();
    n.crossVectors(s, t);
    const w = width(far[i]),
      up = lift(far[i]);
    for (let k = 0; k < 3; k++) {
      const rib = up + (k === 1 ? cup * w : 0);
      for (let back = 0; back < faces; back++) {
        const at = (back * count + i * 3 + k) * 3;
        pos[at] = path[i].x + s.x * (k - 1) * w + n.x * rib;
        pos[at + 1] = path[i].y + s.y * (k - 1) * w + n.y * rib;
        pos[at + 2] = path[i].z + s.z * (k - 1) * w + n.z * rib;
      }
    }
    if (i < steps)
      for (let k = i * 3; k < i * 3 + 2; k++) {
        index.push(k, k + 1, k + 3, k + 1, k + 4, k + 3);
        if (!single) index.push(count + k, count + k + 3, count + k + 1, count + k + 1, count + k + 3, count + k + 4);
      }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  geo.userData.along = Array.from({ length: count * faces }, (_, i) => far[Math.floor((i % count) / 3)]);
  return solid(g, geo, c);
}
// One broad feather with a rounded end, painted point by point: deep where the
// next row covers it, pale along the rim, and curved back like a sickle. It lies
// in the plane of its wing, with its root at the origin and its tip along +x.
// `dye` gives the colour along the quill, `rim` the colour of the edge. The
// feather is tilted like a roof tile, so that its neighbours never cut into it.
const outline = {
  long: [[0, 0.3], [0.16, 0.62], [0.38, 0.9], [0.6, 1], [0.78, 0.94], [0.9, 0.7], [0.97, 0.4], [1, 0.05]],
  short: [[0, 0.42], [0.3, 0.9], [0.62, 1], [0.86, 0.74], [1, 0.12]],
  round: [[0, 0.12], [0.1, 0.55], [0.32, 0.92], [0.6, 1], [0.86, 0.72], [1, 0.12]],
};
function vane(g, { l, w, z, c, bow = 0.035, faces = [1, -1], round }, d) {
  const rows = outline[round ? 'round' : l > 0.65 ? 'long' : 'short'],
    pos = [],
    tones = [],
    index = [],
    along = [];
  for (const face of faces) {
    const at = pos.length / 3,
      out = faces.length > 1 ? 1 : face;
    rows.forEach(([f, half], i) => {
      const y = l * bow * 4 * f * (1 - f),
        deep = rgb(c.dye(f)),
        rim = blend(deep, c.rim, (c.edge ?? 0.45) * (0.3 + 0.7 * f));
      for (const e of [-1, 0, 1]) {
        // The vane behind the quill is the wider one.
        pos.push(l * f, y + w * half * (e < 0 ? -1.12 : e * 0.88), d * (z + out * w * half * (e ? -0.13 * e : 0.05)));
        tones.push(...(e ? rim : deep));
        along.push(f);
      }
      if (i)
        for (const k of [0, 1]) {
          const a = at + (i - 1) * 3 + k;
          index.push(...(face * d > 0 ? [a, a + 3, a + 1, a + 1, a + 3, a + 4] : [a, a + 1, a + 3, a + 1, a + 4, a + 3]));
        }
    });
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  Object.assign(geo.userData, { tones, along });
  return solid(g, geo, { c: '#ffffff', plain: true, glow: c.glow ?? 0, shine: c.shine ?? 0 });
}
// A hand of feathers that really opens. Every quill lies between a folded place
// and a spread one and turns about its own root.
// `quills` are { l, w, c, z, open: [x, y, angle], fold: [x, y, angle, z], late }.
export function fan(parent, quills, d) {
  const g = group(parent, 0, 0, 0, true);
  // Its points move nearly all the time, so it is always drawn by itself.
  g.userData.loose = true;
  for (const q of quills) q.count = vane(g, q, d).geometry.attributes.position.count;
  // Call once after baking; returns pose(open 0–1, curl, sweep, flex). `curl`
  // bends the tips to the front and `flex` upwards, so that they can trail
  // behind the beat of the wing.
  return () => {
    const { position, normal } = g.children.find((m) => m.userData.baked).geometry.attributes,
      from = position.array.slice(),
      turn = normal.array.slice(),
      p = position.array,
      n = normal.array;
    let was = '';
    return (open, curl = 0, back = 0, flex = 0) => {
      const key = [open, curl, back, flex].map((v) => v.toFixed(3)).join();
      if (key === was) return;
      was = key;
      let i = 0;
      for (const q of quills) {
        const x = clamp(open * 1.3 - (q.late ?? 0) * 0.3, 0, 1),
          k = x * x * (3 - 2 * x),
          a = q.fold[2] + (q.open[2] - q.fold[2]) * k - back * k,
          bx = q.fold[0] + (q.open[0] - q.fold[0]) * k,
          by = q.fold[1] + (q.open[1] - q.fold[1]) * k,
          mid = d * q.z,
          bz = mid + d * ((q.fold[3] ?? q.z) - q.z) * (1 - k),
          c = Math.cos(a),
          s = Math.sin(a);
        for (const end = i + q.count; i < end; i++) {
          const x0 = from[i * 3],
            y0 = from[i * 3 + 1],
            px = bx + x0 * c - y0 * s,
            nx = turn[i * 4],
            ny = turn[i * 4 + 1],
            nz = turn[i * 4 + 2];
          p[i * 3] = px;
          p[i * 3 + 1] = by + x0 * s + y0 * c + flex * px * px;
          // Folded, the feathers lie flat on each other, one layer above the next.
          p[i * 3 + 2] = bz + (from[i * 3 + 2] - mid) * k + d * curl * px * px;
          n[i * 4] = 0.8 * (nx * c - ny * s - 2 * d * curl * px * nz);
          n[i * 4 + 1] = 0.8 * (nx * s + ny * c);
          n[i * 4 + 2] = 0.8 * nz;
        }
      }
      position.needsUpdate = normal.needsUpdate = true;
    };
  };
}
// Body-neutral channels for gestures. Each companion maps them to its own
// anatomy: `spread` opens wings, feathers or long ears, `raise` lifts a paw or
// a wing tip (`hand` says which: 1 right, -1 left), `joy` closes the eyes.
export const calm = { hand: 1, nod: 0, look: 0, tilt: 0, lean: 0, roll: 0, turn: 0, spread: 0, flutter: 0, raise: 0, both: 0, squash: 0, lift: 0, wag: 0, joy: 0, shine: 0 };
// The lids: a quick blink now and then, closed in sleep, smiling in joy. With
// `dream` the sleeping eyes have a drawing of their own.
export function lids(blink, happy, t, sleep, joy, offset = 1.31, dream) {
  const smile = joy > 0.5 && sleep < 0.5,
    away = !!dream && sleep > 0.6;
  if (happy) happy.visible = smile;
  if (dream) dream.visible = away;
  for (const e of blink) {
    e.visible = !smile && !away;
    e.scale.y = (t + offset) % 4.1 < 0.098 ? 0.09 : 1 - 0.942 * sleep;
  }
}
// A train of feathers and the light of a comet are flat: seen along the edge
// they would be a few thin lines. A companion carries hers on the side that
// shows it, and when she turns round it swings across behind her. `now.across`
// goes from 0, on her left, to 1. The answer is how much of her resting turn is
// left: standing sideways already, she needs none to show herself.
export function balance(root, now, ease) {
  const way = root.rotation.y * root.scale.x;
  if (Math.abs(way - 0.25) > 0.1) now.side = Number(way > 0.25);
  now.across = ease(now.across, now.side, 5);
  return 1 - clamp((Math.abs(way) - 0.15) / 0.6, 0, 1);
}
// The turn of a tail that hangs `back` behind her, on whichever side she carries
// it, for a body that faces `way`. However she stands, it opens to the viewer.
export function trailing(back, way, across) {
  const left = Math.min(back, 0.6 - way),
    right = Math.PI - Math.min(back, 0.3 + way);
  return left + across * (right - left);
}
// A plain egg, and the points on its shell: on(angle, height, lift).
export function ovum(g, c) {
  const profile = [];
  for (let i = 0; i <= 26; i++) {
    const a = (Math.PI * i) / 26;
    profile.push([0.61 * Math.sin(a) * (1 + 0.16 * Math.cos(a)), 0.75 - 0.75 * Math.cos(a)]);
  }
  lathe(g, c, profile, 36);
  return (a, y, lift = 0) => {
    const t = (0.75 - y) / 0.75,
      r = 0.61 * Math.sqrt(Math.max(0, 1 - t * t)) * (1 + 0.16 * t) + lift;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };
}
