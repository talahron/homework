import { current, head } from './garden.js';
import { glide, jets, lights, morph, running } from './effects.js';
import { boughs, fruit, wonderCrown, wonderTrunk } from './trees.js';
import { gateSite, groveSites, lagoonDepth, walks } from './places.js';
import { blend, clamp, cone, diamond, dice, group, halo, lathe, leaf, lit, oval, pi, prism, relief, ring, rock, shades, slab, solid, sweep, tau, tube } from './shape.js';
import { BufferGeometry, CatmullRomCurve3, CircleGeometry, Float32BufferAttribute, Vector3 } from './three.js';

// The garden of stages 11–20. Static parts join the island's own batch; each
// moving part is one small group of its own. Mountains / space share every
// function and place, and differ in material, motif and light.
const looks = {
  advanced: {
    stone: ['#9693b4', '#f4ebe6'], wood: ['#a9705c', '#ecc095'], leaf: ['#3f9a7c', '#b4ea9c'],
    light: ['#ffd98a', '#ffb0c8', '#fff3c0'], tile: ['#fff4e0', '#f8dfca', '#f4e7d2'], under: '#a98478', bloom: ['#ff9cc4', '#ffd873', '#ff8f7a'], glow: '#ffd98a', rope: '#f4dcb4',
  },
  beginner: {
    stone: ['#8f77d6', '#f0e2ff'], wood: ['#7488dc', '#d5e2ff'], leaf: ['#4f72c4', '#a9ecf0'],
    light: ['#8ff2ff', '#ffb3e6', '#fff0b8'], tile: ['#f3e9ff', '#dccdf9', '#d3f1fb'], under: '#6f58c0', bloom: ['#ffb1ec', '#8fe8f7', '#cdb4ff'], glow: '#9fefff', rope: '#e4ecff',
  },
};
const gold = { c: ['#d9944a', '#ffeaa0'], shine: 0.6 };
export const heart = (s) => [[0, -s], [-s * 1.5, s * 0.15, -s * 0.72, s * 0.72], [-s * 0.2, s * 0.98, 0, s * 0.42], [s * 0.2, s * 0.98, s * 0.72, s * 0.72], [s * 1.5, s * 0.15, 0, -s]];
export const starShape = (r, n = 5, inner = 0.45) => Array.from({ length: n * 2 }, (_, i) => {
  const a = (i / (n * 2)) * tau + pi / 2,
    k = i % 2 ? r * inner : r;
  return [Math.cos(a) * k, Math.sin(a) * k];
});
// A crescent opening upwards, for boats, seats and finials.
export const crescent = (r, thick = 0.42) => {
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const a = pi + (i / 14) * pi;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  for (let i = 13; i > 0; i--) {
    const a = pi + (i / 14) * pi;
    pts.push([Math.cos(a) * r * (1 - thick * 0.12), Math.sin(a) * r * (1 - thick)]);
  }
  return pts;
};

export function buildGrove({ world, space, has, spots, animations, theme }) {
  const look = looks[theme],
    rises = [];
  const site = (id) => groveSites[id];
  function spot(id, label, kind, height = 1, radius = 0.9, dx = 0, dz = 0) {
    const [x, z] = site(id) ?? gateSite[theme];
    // `reach` is the edge of the thing: she can use it from right beside it.
    const s = { id, label, kind, x: x + dx, z: z + dz, y: 0, floor: 0, height, radius, reach: { lagoon: 1.9, raft: 1.2, gate: 1.2, fountain: 2.3 }[id] ?? site(id)[2], last: -20 };
    spots.push(s);
    return s;
  }
  const at = (id) => group(world, site(id)[0], 0, site(id)[1]);
  const here = (id) => ({ x: site(id)[0], z: site(id)[1] });
  const lily = (g, x, y, z, s, c, glowing = 0.3) => {
    for (const [n, r, h] of [[7, 0.2, 0.07], [5, 0.11, 0.15]])
      for (let i = 0; i < n; i++) {
        const a = (i / n) * tau + h * 9;
        leaf(g, { c, glow: glowing }, [x, y, z], [x + Math.cos(a) * r * s, y + h * s, z + Math.sin(a) * r * 0.8 * s], 0.062 * s, { steps: 2, single: true, face: [0, 1, 0] });
      }
    oval(g, lit('#ffe08a', 0.7), x, y + 0.09 * s, z, 0.045 * s, 0.05 * s, 0.045 * s, 6);
  };

  if (has('trail')) {
    // Stepping stones with inlaid flowers or stars. The English path, when it
    // exists, keeps its flagstones and gets the inlaid ones between them.
    const random = dice(41),
      every = has('path') ? 2.9 : 1.5,
      base = has('path') ? 0.026 : 0.004,
      disc = new CircleGeometry(1, 9),
      points = [];
    let count = 0;
    for (const [line, r] of [[walks.main, 0.46], [walks.garden, 0.38], [walks.back, 0.38]]) {
      const path = new CatmullRomCurve3(line.map(([x, z]) => new Vector3(x, 0, z))),
        length = path.getLength();
      for (let s = 1.1; s < length - 0.8; s += every) {
        const p = path.getPointAt(s / length),
          t = path.getTangentAt(s / length),
          tone = look.tile[count % 3],
          x = p.x - t.z * (random() - 0.5) * 0.16,
          z = p.z + t.x * (random() - 0.5) * 0.16;
        slab(world, { c: [blend(tone, look.under, 0.5), blend(tone, look.under, 0.12)], glow: 0.25 }, x, base, z, r * 1.06, 0.026, r * 0.86, 8).rotation.y = random() * 3;
        const face = solid(world, disc, { c: tone, glow: 0.35 }, x, base + 0.031, z, r * 0.84, r * 0.68, 1);
        face.rotation.x = -pi / 2;
        const c = look.bloom[count % 3],
          k = space ? 4 : 5;
        if (count % 3 === 0)
          for (let i = 0; i < k; i++) {
            const a = (i / k) * tau + 0.3;
            const ray = diamond(world, { c: [c, blend(c, '#ffffff', 0.4)], glow: 0.5 }, x + Math.cos(a) * r * 0.32, base + 0.037, z + Math.sin(a) * r * 0.26, r * 0.3, 0.006, r * (space ? 0.09 : 0.15));
            ray.rotation.y = -a;
          }
        for (const d of every > 2 ? [-1, 1] : [count % 2 ? 1 : -1]) {
          const lx = p.x - t.z * d * (r + (has('path') ? 0.36 : 0.27)),
            lz = p.z + t.x * d * (r + (has('path') ? 0.36 : 0.27));
          // A bud on a short stem holds each light.
          cone(world, look.leaf, lx, 0.07, lz, 0.012, 0.03, 0.14, 3);
          diamond(world, { c: [look.light[count % 3], '#ffffff'], glow: 0.35 }, lx, 0.18, lz, 0.055, 0.075, 0.055);
          points.push({ x: lx, y: 0.2, z: lz, s: 0.34, c: look.light[(count + (d > 0)) % 3] });
        }
        count++;
      }
    }
    const { uniforms } = lights(world, points, { reach: 2.3, base: 0.16 });
    animations.push((t, player) => uniforms.walker.value.set(player.x, 0, player.z));
  }

  if (has('raisedBed')) {
    const g = at('raisedBed');
    shades(world, site('raisedBed')[0], site('raisedBed')[1], 2.2, 1.3, 0.012, 0.5);
    // An oval planter of carved wood, or of moonstone with a line of light.
    const wall = lathe(g, space ? look.stone : look.wood, [[1.02, 0], [1, 0.08], [0.94, 0.14], [0.95, 0.46], [1.02, 0.5], [1.03, 0.58], [0.95, 0.6], [0.87, 0.54], [0.86, 0.42]], 30);
    wall.scale.set(1.68, 1, 0.84);
    const soil = lathe(g, space ? ['#4a3896', '#7d66cf'] : ['#6d4a48', '#a5745c'], [[0.88, 0.42], [0.5, 0.52], [0, 0.55]], 20);
    soil.scale.set(1.68, 1, 0.84);
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * tau,
        x = Math.cos(a) * 1.64,
        z = Math.sin(a) * 0.82;
      if (z < -0.2) continue;
      if (space) diamond(g, lit('#9ff6ff', 0.85), x * 0.985, 0.3, z * 0.985, 0.07, 0.1, 0.07);
      else {
        const h = relief(g, { c: ['#f2a4a0', '#ffd8cc'], glow: 0.2 }, x * 0.965, 0.31, z * 0.965, heart(0.09), 0.05, 0.012, 3);
        h.rotation.y = pi / 2 - Math.atan2(z / 0.7, x / 2.7);
      }
    }
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * tau,
        r = 0.5 + (i % 3) * 0.14;
      leaf(g, { c: i % 2 ? look.leaf : [look.leaf[0], '#e2f7b8'], sway: 0.1 }, [Math.cos(a) * r * 1.5, 0.5, Math.sin(a) * r * 0.72], [Math.cos(a) * (r + 0.24) * 1.6, 0.76 + (i % 4) * 0.05, Math.sin(a) * (r + 0.2) * 0.86], 0.1, { bow: [0, 0.1, 0], face: [0, 1, 0.4], steps: 2, single: true });
    }
    // Five new flowers as buds and as blossoms, in one blended mesh.
    const tones = space ? [['#8f6fe8', '#e9d9ff'], ['#ff9fdc', '#fff0fb'], ['#6fd6f2', '#f0fdff'], ['#ffc98f', '#fff6d8'], ['#b98cf5', '#ffe3fb']] : [['#ef6a6f', '#ffd0ac'], ['#f08fb8', '#fff0f4'], ['#f7b04f', '#fff3b8'], ['#e86f98', '#ffd9dd'], ['#f58a5f', '#ffe9b0']];
    const plants = [[-1.12, 0.02, 0.98], [-0.6, -0.2, 1.3], [0.02, 0.06, 1.12], [0.62, -0.18, 1.34], [1.14, 0.03, 0.96]];
    const flowers = morph(
      g,
      (m, k) => {
        plants.forEach(([x, z, h], i) => {
          const [deep, pale] = tones[i],
            y = 0.5 + h,
            open = 0.13 + 1.12 * k;
          tube(m, { c: look.leaf, sway: 0.1 }, 0.035, [[x, 0.48, z], [x + 0.03, 0.5 + h * 0.5, z], [x, y, z + 0.02]], 4, 5);
          for (const d of [-1, 1]) leaf(m, { c: look.leaf, sway: 0.1 }, [x, 0.58, z], [x + d * 0.24, 0.86 + d * 0.05, z + 0.08], 0.075, { steps: 2, single: true, face: [0, 0.6, 0.8] });
          // The axis leans from upright to facing the visitor as it opens.
          const lean = 0.25 + 0.75 * k,
            axis = [0, Math.cos(lean), Math.sin(lean)],
            side = [0, -Math.sin(lean), Math.cos(lean)];
          for (const [n, len, w, off, inner] of i % 2 ? [[6, 0.54, 0.2, 0, 0], [6, 0.41, 0.16, 0.5, 0.35]] : [[5, 0.5, 0.27, 0, 0], [5, 0.34, 0.2, 0.5, 0.3]])
            for (let p = 0; p < n; p++) {
              const a = ((p + off) / n) * tau,
                spread = open * (1 - inner * 0.55),
                out = Math.sin(spread) * len,
                up = Math.cos(spread) * len + 0.03;
              const tip = [0, 1, 2].map((q) => [x, y, z][q] + axis[q] * up + (q === 0 ? Math.cos(a) * out : side[q] * -Math.sin(a) * out));
              const face = [0, 1, 2].map((q) => axis[q] * 0.9 - (q === 0 ? Math.cos(a) : side[q] * -Math.sin(a)) * 0.35);
              leaf(m, { c: [deep, blend(pale, '#ffffff', inner)], glow: 0.26, sway: 0.1 }, [x, y, z], tip, w * (0.62 + 0.38 * k), { steps: 3, single: true, face, shape: 1.3, blunt: i % 2 ? 0 : 0.35, bow: axis.map((q) => q * -0.04 * k) });
            }
          oval(m, { c: ['#f09a3e', '#ffe58e'], glow: 0.45, sway: 0.1 }, x + axis[0] * 0.07, y + axis[1] * 0.07, z + axis[2] * 0.07, 0.075 * k + 0.01, 0.075 * k + 0.01, 0.06 * k + 0.01, 7);
        });
      },
      theme,
    );
    const s = spot('raisedBed', 'להשקות', 'tend', 1.2, 1.3);
    s.stand = [2.65, 0.5];
    s.note = 5;
    const open = glide(2.4);
    animations.push((t) => {
      // They open while the water falls and close again much later.
      const age = t - s.last;
      flowers.set(clamp(open(s.last > -19 && age > 0.75 && age < 45 ? 1 : 0.3, t), 0, 1));
    });
  }

  if (has('wonderTree')) {
    const g = at('wonderTree'),
      k = 1.18;
    g.scale.setScalar(k);
    shades(world, site('wonderTree')[0] + 0.1, site('wonderTree')[1], 1.9, 1.1, 0.012, 0.5);
    wonderTrunk(g, space);
    const crown = group(g, 0, 1.1, 0, true),
      inner = group(crown, 0, -1.1, 0);
    wonderCrown(inner, space);
    boughs.forEach(([x, y, z], i) => i !== 2 && fruit(inner, space, x, y - 0.26, z, 0.15));
    const ripe = group(g, boughs[2][0], boughs[2][1] - 0.26, boughs[2][2], true);
    fruit(ripe, space, 0, 0, 0, 0.17);
    const s = spot('wonderTree', 'לנער', 'gather', 2, 1);
    s.space = space;
    s.from = [boughs[2][0] * k, (boughs[2][1] - 0.26) * k, boughs[2][2] * k];
    const grow = glide(3);
    animations.push((t) => {
      const f = running(s, t, 5.2),
        shake = f >= 0 && f < 0.24 ? Math.sin(f * pi / 0.24) : 0;
      crown.rotation.z = 0.012 * Math.sin(t * 1.3) + shake * 0.11 * Math.sin(t * 27);
      crown.rotation.x = shake * 0.05 * Math.sin(t * 22);
      const gone = f > 0.16;
      ripe.visible = !gone;
      ripe.scale.setScalar(gone ? grow(0, t, true) + 0.01 : Math.max(0.05, grow(1, t)));
      ripe.rotation.z = 0.1 * Math.sin(t * 1.9) + shake * 0.5 * Math.sin(t * 25);
    });
  }

  if (has('lagoon')) {
    const g = at('lagoon'),
      [, , r] = site('lagoon'),
      d = lagoonDepth;
    // A wide pool that shares the water of the old pond, and its brook.
    const bank = lathe(g, space ? ['#5f49ac', '#a78be6'] : ['#5f8a7c', '#b5dca8'], [[1.09, 0.0], [1.04, 0.08], [0.97, 0.11], [0.93, 0.05]], 40);
    bank.scale.set(r, 1, d);
    const surface = solid(g, new CircleGeometry(1, 40), current(space, 'lagoon'), 0, 0.09, 0, r * 0.97, d * 0.97, 1);
    surface.rotation.x = -pi / 2;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * tau,
        s = 0.18 + 0.07 * Math.sin(i * 2.7);
      // Openings for the brook from the pond and towards the lip.
      if ((a > 4.75 && a < 5.3) || (a > 0.82 && a < 1.32)) continue;
      rock(g, look.stone, Math.cos(a) * r * 1.03, 0.07, Math.sin(a) * d * 1.05, s * 1.3, s * 0.85, s, i, i % 3 ? 0 : 1);
    }
    for (const [x, z, s] of [[1.75, -0.85, 0.34], [1.25, -1.15, 0.22], [-1.9, 0.75, 0.32], [-1.45, 1.05, 0.2], [0.25, 1.15, 0.26], [2.2, 0.35, 0.22], [-2.2, -0.35, 0.22]]) {
      const pad = lathe(g, space ? ['#4f63c0', '#a9d8f2'] : ['#4fa585', '#b8eba6'], [[1, 0.35], [0.96, 0], [0, 0.1]], 11, x, 0.1, z);
      pad.scale.set(s, 0.07, s * 0.72);
      if (s > 0.25) lily(g, x, 0.12, z, s * 3.6, space ? ['#b18cf0', '#f6ecff'] : ['#f0879f', '#fff2e8']);
    }
    for (const [x, z, h] of [[-2.55, 0.65, 1.25], [-2.7, 0.35, 0.95], [-2.4, 0.95, 0.85], [2.65, 0.6, 1.15], [2.5, 0.9, 0.85], [2.8, 0.25, 0.8]]) {
      tube(g, { c: look.leaf, sway: 0.12 }, 0.022, [[x, 0.03, z], [x - 0.03, h * 0.6, z], [x - 0.06, h, z]], 3, 4);
      oval(g, { c: space ? ['#b765c0', '#ffc4ef'] : ['#a8694f', '#e3a878'], sway: 0.12 }, x - 0.05, h * 0.92, z, 0.05, 0.15, 0.05, 6);
      leaf(g, { c: look.leaf, sway: 0.12 }, [x, 0.03, z], [x + 0.22, h * 0.74, z + 0.05], 0.055, { steps: 3, single: true });
    }
    halo(g, space ? '#b9a5ff' : '#fff0c0', 0, 0.3, 0, 5, 0.14);
    const s = spot('lagoon', 'לשחות', 'swim', 0.05, 1.15, 0.85, 0.25);
    s.water = true;
  }
  if (has('raft')) {
    // A crescent boat with a star lantern, or a curled leaf with a flower.
    const g = group(world, site('raft')[0], 0, site('raft')[1], true),
      boat = group(g);
    if (space) {
      sweep(boat, { c: ['#c9b26a', '#fff6c8'], glow: 0.35, shine: 0.3 }, [[-1.2, 0.95, 0], [-1.02, 0.42, 0], [-0.55, 0.12, 0], [0, 0.03, 0], [0.55, 0.12, 0], [1.02, 0.42, 0], [1.2, 0.95, 0]], [0.03, 0.17, 0.3, 0.36, 0.3, 0.17, 0.03], 10, 3).scale.z = 1.5;
      slab(boat, { c: ['#7a63cf', '#c9b2ff'], glow: 0.2 }, 0, 0.3, 0, 0.72, 0.06, 0.42, 16);
      tube(boat, gold, 0.02, [[1.2, 0.95, 0], [1.24, 1.22, 0], [1.08, 1.32, 0]], 6, 4);
      relief(boat, lit('#fff0b0', 0.9), 1.08, 1.12, -0.03, starShape(0.15), 0.06, 0.015, 1);
      halo(boat, '#ffe9a0', 1.08, 1.12, 0.1, 1.1, 0.5);
    } else {
      sweep(boat, { c: ['#3f9a6c', '#c8f0a0'], glow: 0.15 }, [[-1.15, 0.52, 0], [-0.8, 0.2, 0], [-0.3, 0.05, 0], [0.3, 0.05, 0], [0.85, 0.24, 0], [1.25, 0.72, 0]], [0.05, 0.24, 0.36, 0.38, 0.24, 0.03], 10, 3).scale.z = 1.65;
      slab(boat, { c: ['#5fae72', '#e4f8b4'], glow: 0.2 }, 0, 0.27, 0, 0.78, 0.07, 0.46, 16);
      sweep(boat, look.leaf, [[1.22, 0.7, 0], [1.42, 1.02, 0], [1.28, 1.24, 0], [1.12, 1.12, 0]], [0.045, 0.035, 0.025, 0.015], 6, 3);
      for (let i = -2; i <= 2; i++) leaf(boat, { c: ['#8fd08a', '#f0fbc8'], glow: 0.2 }, [i * 0.3, 0.33, 0], [i * 0.3 + 0.18, 0.35, 0.42], 0.03, { steps: 2, single: true, face: [0, 1, 0] });
      const f = group(boat, -1.12, 0.6, 0.1);
      f.scale.setScalar(0.8);
      head(f, '#ff9cc4', 'daisy');
    }
    ring(g, lit(space ? '#d9f6ff' : '#f4ffff', 0.6), 0, 0.03, 0, 1.02, 0.014, 1, true, 3, 26).scale.y = 0.62;
    g.position.y = 0.06;
    const s = spot('raft', 'לשוט', 'raft', 0.42, 0.85);
    s.ride = g;
    s.sail = { x: site('lagoon')[0] - site('raft')[0], z: site('lagoon')[1] - site('raft')[1] };
    const [hx, hz] = site('raft'),
      calm = glide(1.6);
    animations.push((t) => {
      // The activity steers the boat; on its own it only rocks at anchor.
      const k = calm(s.afloat ? 1 : 0, t);
      if (!s.afloat) {
        g.position.x += (hx - g.position.x) * 0.05;
        g.position.z += (hz - g.position.z) * 0.05;
      }
      g.position.y = 0.06 + 0.02 * Math.sin(t * 1.7);
      g.rotation.z = (0.03 + 0.05 * k) * Math.sin(t * 1.35);
      g.rotation.x = 0.02 * Math.sin(t * 1.1 + 1);
    });
  }

  if (has('grotto')) {
    const g = at('grotto');
    shades(world, site('grotto')[0], site('grotto')[1] - 0.1, 2.3, 1.2, 0.012, 0.55);
    const tone = space ? ['#5b459f', '#b79cf0'] : ['#77759c', '#e8dcd8'];
    for (const [x, y, z, w, h, d, seed] of [[0, 1.02, -0.62, 1.55, 1.5, 0.66, 3], [-1.12, 0.72, 0.06, 0.56, 1.06, 0.58, 5], [1.16, 0.8, 0.02, 0.6, 1.14, 0.62, 8], [-0.72, 1.92, 0.06, 0.66, 0.46, 0.56, 2], [0.02, 2.2, 0.02, 0.74, 0.46, 0.6, 7], [0.76, 1.98, 0.04, 0.62, 0.46, 0.56, 4], [-1.5, 0.26, 0.42, 0.42, 0.36, 0.38, 6], [1.62, 0.28, 0.4, 0.44, 0.38, 0.4, 9]]) rock(g, tone, x, y, z, w, h, d, seed);
    // The hollow, darker towards its back, where the old picture waits.
    oval(g, { c: space ? ['#2c2170', '#4a3a9c'] : ['#4a4478', '#7d76a8'], glow: 0.2 }, 0, 0.98, -0.04, 0.98, 1.08, 0.16, 18);
    const mural = (m, k, c) => {
      if (space) {
        // A leaping moon hare under a crescent.
        relief(m, { c, glow: k }, -0.05, 0.82, 0.1, [[-0.42, 0.02], [-0.34, 0.24, -0.1, 0.25], [0.06, 0.26, 0.14, 0.34], [0.02, 0.52, 0.08, 0.7], [0.18, 0.52, 0.22, 0.36], [0.26, 0.54, 0.36, 0.66], [0.38, 0.46, 0.3, 0.3], [0.44, 0.26, 0.42, 0.16], [0.3, 0.12, 0.24, 0.02], [0.34, -0.1, 0.46, -0.18], [0.24, -0.18, 0.1, -0.02], [-0.12, -0.02, -0.2, -0.06], [-0.34, -0.2, -0.5, -0.18], [-0.4, -0.08, -0.42, 0.02]], 0.05, 0.008, 3);
        const moon = relief(m, { c, glow: k }, -0.42, 1.44, 0.08, crescent(0.17, 0.5), 0.05, 0.006, 1);
        moon.rotation.z = -0.7;
      } else {
        // A sun bird with raised wings.
        relief(m, { c, glow: k }, 0, 0.86, 0.1, [[0, -0.3], [-0.1, -0.12, -0.08, 0.02], [-0.3, 0.02, -0.56, 0.3], [-0.56, 0.02, -0.4, -0.12], [-0.28, -0.2, -0.12, -0.2], [-0.16, -0.36, -0.24, -0.5], [-0.08, -0.4, 0, -0.52], [0.08, -0.4, 0.24, -0.5], [0.16, -0.36, 0.12, -0.2], [0.28, -0.2, 0.4, -0.12], [0.56, 0.02, 0.56, 0.3], [0.3, 0.02, 0.08, 0.02], [0.1, -0.12, 0, -0.3]], 0.05, 0.006, 3);
        oval(m, { c, glow: k }, 0, 1.0, 0.13, 0.1, 0.13, 0.04, 8);
        ring(m, { c, glow: k }, 0, 1.42, 0.08, 0.15, 0.025, 1, false, 4, 16);
      }
      for (let i = 0; i < 7; i++) {
        const a = pi * 0.08 + (i / 6) * pi * 0.84;
        diamond(m, { c, glow: k }, Math.cos(a) * 0.76, 0.92 + Math.sin(a) * 0.86, 0.06, 0.045, 0.07, 0.03);
      }
    };
    mural(g, 0.15, space ? ['#6f5cc4', '#9f8ce8'] : ['#a58a9c', '#d6bcb0']);
    const symbol = group(g, 0, 0.98, 0.05, true),
      picture = group(symbol, 0, -0.98, 0);
    mural(picture, 1, space ? ['#8ff2ff', '#ffffff'] : ['#ffc35a', '#fff8d0']);
    halo(picture, look.glow, 0, 1, 0.4, 3.2, 0.6);
    const hues = space ? ['#6fe3f7', '#ff9ede', '#b9a2ff'] : ['#ffc27a', '#ff9fb4', '#9fe0dc'];
    for (const [i, [x, z, h, w]] of [[-1.45, 0.62, 0.7, 0.15], [-1.22, 0.78, 0.42, 0.11], [1.35, 0.66, 0.85, 0.17], [1.62, 0.72, 0.5, 0.12], [1.1, 0.8, 0.36, 0.1], [-0.75, 2.2, 0.55, 0.12], [0.86, 2.24, 0.5, 0.12], [0.5, 2.5, 0.38, 0.09]].entries())
      prism(g, { c: [blend(hues[i % 3], '#5b3fae', 0.35), blend(hues[i % 3], '#ffffff', 0.5)], glow: 0.5, shine: 0.5 }, [x, z > 1 ? z - 0.02 : 0, z > 1 ? 0.1 : z], [x * 1.08, (z > 1 ? z : 0) + h, (z > 1 ? 0.16 : z) + 0.05], w, 5);
    for (let i = 0; i < 9; i++) {
      const x = -0.9 + i * 0.23;
      leaf(g, { c: i % 2 ? look.leaf : [look.leaf[0], '#dff6b4'], sway: 0.03 }, [x, 1.95 - Math.abs(x) * 0.12, 0.5], [x + 0.05, 1.5 - (i % 3) * 0.1 - Math.abs(x) * 0.1, 0.56], 0.075, { steps: 3, single: true });
    }
    // A thin cascade slips down its side into the lagoon.
    const fall = [],
      uv = [],
      index = [];
    for (let i = 0; i <= 12; i++) {
      const f = i / 12,
        x = -0.98 - 0.45 * f ** 0.8,
        y = 2.05 * (1 - f ** 1.6) + 0.05,
        z = 0.42 + 0.5 * f ** 0.7;
      for (const k of [0, 1]) {
        fall.push(x + (k - 0.5) * (0.3 + 0.14 * f), y, z + (k ? 0.03 : -0.03));
        uv.push(k * 0.5, f * 0.64);
      }
      if (i < 12) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    }
    const sheet = new BufferGeometry();
    sheet.setAttribute('position', new Float32BufferAttribute(fall, 3));
    sheet.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    sheet.setIndex(index);
    solid(g, sheet, current(space, true));
    for (const [x, y, s, a] of [[-1.45, 0.3, 1.3, 0.34], [-1.1, 0.7, 1.1, 0.2], [0.2, 0.55, 1.1, 0.14]]) halo(g, '#f4fbff', x, y, 0.9, s, a, 0.03);
    const s = spot('grotto', 'לגעת', 'symbol', 1.2, 0.95),
      glowing = glide(3.4),
      close = here('grotto');
    animations.push((t, player) => {
      const f = running(s, t, 5.4),
        near = clamp(1.5 - Math.hypot(player.x - close.x, player.z - close.z) * 0.36, 0, 1);
      const k = glowing(f >= 0 ? 1 : near * 0.52, t);
      symbol.visible = k > 0.03;
      symbol.scale.setScalar(Math.max(0.01, k * (1 + 0.025 * Math.sin(t * 5))));
    });
  }

  if (has('gate')) {
    const [x] = gateSite[theme],
      inner = Math.sign(-x),
      g = group(world, x, 0, 0);
    const flames = group(world, x, 0, 0, true);
    for (const d of [-1, 1]) {
      const p = group(g, 0, 0, d * 2.22);
      shades(world, x, d * 2.22, 0.62, 0.42, 0.012, 0.5);
      lathe(p, look.stone, [[0.36, 0], [0.34, 0.12], [0.24, 0.2], [0.2, 0.34]], 10);
      lathe(p, look.wood, [[0.15, 0.3], [0.1, 0.5], [0.085, 1.4], [0.09, 2.35], [0.15, 2.45], [0.13, 2.55]], 9);
      for (const y of [0.62, 1.5, 2.3]) ring(p, gold, 0, y, 0, 0.105, 0.028, 1, true, 5, 12);
      if (space) relief(p, { c: ['#e0b85a', '#fff6cf'], glow: 0.3 }, 0, 2.82, -0.04, crescent(0.26, 0.45), 0.08, 0.02, 1);
      else relief(p, { c: ['#ef7f9c', '#ffd0b8'], glow: 0.25 }, 0, 2.78, -0.04, heart(0.21), 0.08, 0.02, 4);
      // The lantern hangs towards the walkway from a curled arm.
      sweep(p, gold, [[0, 2.25, 0], [inner * 0.02, 2.42, -d * 0.28], [0, 2.3, -d * 0.52], [0, 2.12, -d * 0.52]], [0.035, 0.03, 0.025, 0.018], 5, 3);
      const l = group(p, 0, 1.78, -d * 0.52);
      lathe(l, gold, [[0.05, 0.34], [0.2, 0.22], [0.19, 0.19]], 8);
      lathe(l, gold, [[0.17, -0.2], [0.2, -0.17], [0.12, -0.13]], 8);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * tau + pi / 4;
        cone(l, gold, Math.cos(a) * 0.16, 0.01, Math.sin(a) * 0.16, 0.014, 0.014, 0.38, 4);
      }
      oval(l, { c: space ? ['#5f6fc8', '#a9c4f6'] : ['#a8748a', '#f0c4b0'], glow: 0.15 }, 0, 0, 0, 0.12, 0.17, 0.12, 8);
      const f = group(flames, 0, 1.78, d * 1.7);
      oval(f, lit(space ? '#bff6ff' : '#fff0b0'), 0, 0, 0, 0.14, 0.19, 0.14, 8);
      diamond(f, lit('#ffffff'), 0, 0.02, 0.1, 0.06, 0.12, 0.05);
      halo(f, look.glow, 0, 0, 0.1, 2.3, 0.7);
    }
    // A garland of pennants or stars from post to post.
    const rope = [];
    for (let i = 0; i <= 10; i++) rope.push([0, 2.55 - 0.62 * Math.sin((i / 10) * pi) + 0.02, -2.22 + 0.444 * i]);
    tube(g, look.rope, 0.022, rope, 16, 4);
    for (let i = 1; i < 10; i++) {
      const [, y, z] = rope[i],
        c = look.bloom[i % 3];
      const flag = group(g, 0.01, y - 0.03, z);
      flag.rotation.y = pi / 2;
      if (space) relief(flag, { c: [c, blend(c, '#ffffff', 0.5)], glow: 0.55, sway: 0.03 }, 0, -0.15, -0.02, starShape(0.13), 0.04, 0.01, 1);
      else relief(flag, { c: [c, blend(c, '#ffffff', 0.4)], glow: 0.2, sway: 0.05 }, 0, 0, -0.01, [[-0.13, 0], [0.13, 0], [0, -0.3]], 0.03, 0.008, 1);
      oval(g, { c: [c, '#ffffff'], glow: 0.6 }, 0, y - 0.17, z, 0.05, 0.05, 0.05, 5);
    }
    const s = spot('gate', 'להדליק', 'lantern', 1.8, 1.05, inner * 0.7);
    s.lanterns = -inner * 0.7;
    // She stands on the grass and faces the bridge, on either shore.
    s.stand = [inner * 1.2, 0.5];
    s.mirror = inner < 0;
    s.open = false;
    const lighted = glide(5);
    animations.push((t) => {
      const k = lighted(s.open && t - s.last > 0.8 ? 1 : 0, t);
      flames.visible = k > 0.03;
      flames.position.y = 0.014 * Math.sin(t * 7) - 0.12 * (1 - k);
      s.label = s.open ? 'לכבות' : 'להדליק';
      s.lit = k;
    });
  }

  if (has('swing')) {
    const g = at('swing');
    shades(world, site('swing')[0], site('swing')[1], 2.5, 0.8, 0.012, 0.4);
    const seat = group(g, 0, 3.62, 0.12, true);
    if (space) {
      // A star frame: one tall silver arc with a crescent seat.
      const arc = [];
      for (let i = 0; i <= 12; i++) arc.push([-Math.cos((i / 12) * pi) * 1.95, 0.2 + Math.sin((i / 12) * pi) * 3.5, 0]);
      sweep(g, { c: ['#7f8ede', '#f3f7ff'], shine: 0.5 }, arc, arc.map((_, i) => 0.17 - 0.07 * Math.sin((i / 12) * pi)), 7, 2);
      for (let i = 1; i < 12; i++) {
        const [x, y] = arc[i],
          k = i % 2 ? 0.1 : 0.15;
        relief(g, lit(look.light[i % 3], 0.8), x * 1.07, y + 0.12, 0.04, starShape(k), 0.05, 0.012, 1);
      }
      for (const d of [-1, 1]) lathe(g, look.stone, [[0.42, 0], [0.38, 0.14], [0.22, 0.24], [0.16, 0.36]], 9, d * 1.95, 0, 0);
      const boat = relief(seat, { c: ['#d5b45c', '#fff8d8'], glow: 0.32, shine: 0.3 }, 0, -2.42, -0.3, crescent(1.12, 0.36), 0.6, 0.1, 1);
      boat.userData.tint.shine = 0.3;
      oval(seat, { c: ['#7a63cf', '#cbb6ff'], glow: 0.15 }, 0, -3.06, 0.02, 0.62, 0.12, 0.34, 12);
      for (const d of [-1, 1]) tube(seat, look.rope, 0.025, [[d * 0.2, 0, 0], [d * 0.72, -1.25, 0], [d * 1.05, -2.42, 0]], 5, 4);
      halo(seat, '#ffeeb0', 0, -2.7, 0.3, 2.6, 0.3);
    } else {
      // A carved beam with roses, and a heart-backed bench on two ropes.
      for (const d of [-1, 1]) {
        sweep(g, look.wood, [[d * 2.15, -0.04, 0.1], [d * 1.95, 1.4, 0], [d * 1.72, 2.9, -0.02], [d * 1.62, 3.78, 0]], [0.17, 0.13, 0.12, 0.09], 8, 3);
        rock(g, look.stone, d * 2.2, 0.1, 0.16, 0.36, 0.2, 0.3, 4 + d);
        for (let i = 0; i < 9; i++) {
          const y = 0.25 + i * 0.38,
            x = d * (2.12 - y * 0.135);
          leaf(g, { c: i % 3 ? look.leaf : [look.leaf[0], '#dff6b4'], sway: 0.03 }, [x, y, 0.1], [x + (i % 2 ? 0.26 : -0.26), y + 0.16, 0.24], 0.1, { steps: 2, single: true });
        }
      }
      sweep(g, look.wood, [[-2.1, 3.5, 0], [-1.1, 3.72, 0], [0, 3.8, 0], [1.1, 3.72, 0], [2.1, 3.5, 0]], [0.05, 0.12, 0.13, 0.12, 0.05], 8, 3);
      for (const [i, x] of [-1.5, -0.8, 0, 0.8, 1.5].entries()) {
        const b = group(g, x, 3.82 - Math.abs(x) * 0.12, 0.14);
        b.scale.setScalar(i % 2 ? 0.62 : 0.8);
        head(b, look.bloom[i % 3], i % 2 ? 'daisy' : 'rose');
      }
      for (const d of [-1, 1]) tube(seat, look.rope, 0.03, [[d * 0.92, 0.06, 0], [d * 0.95, -1.5, 0], [d * 0.95, -3.08, 0]], 3, 4);
      sweep(seat, look.wood, [[-1.08, -3.1, 0.04], [0, -3.14, 0.04], [1.08, -3.1, 0.04]], [0.09, 0.1, 0.09], 8, 2).scale.z = 3.2;
      oval(seat, { c: ['#ef8fae', '#ffd9e4'], glow: 0.1 }, 0, -3.02, 0.12, 0.8, 0.1, 0.27, 12);
      relief(seat, look.wood, 0, -2.52, -0.3, heart(0.5), 0.1, 0.03, 5);
      relief(seat, { c: ['#f6b0a8', '#ffe6d8'], glow: 0.1 }, 0, -2.52, -0.22, heart(0.36), 0.06, 0.02, 5);
    }
    const s = spot('swing', 'להתנדנד', 'swing', 0.6, 1.1),
      still = glide(1.1);
    s.length = 3.02;
    animations.push((t) => {
      const k = still(s.riding ? 1 : 0, t);
      s.sway = Math.sin(t * 1.95) * (0.02 + 0.34 * k);
      seat.rotation.z = s.sway;
    });
  }

  if (has('lookout')) {
    const g = at('lookout'),
      top = 0.36;
    shades(world, site('lookout')[0], site('lookout')[1], 2.4, 1.4, 0.012, 0.5);
    rises.push({ ...here('lookout'), r: 1.78, h: top });
    lathe(g, space ? look.stone : look.wood, [[1.86, 0], [1.8, 0.1], [1.86, 0.2], [1.84, top - 0.04], [1.74, top], [0, top + 0.002]], 26);
    for (let i = -3; i <= 3; i++) {
      // Boards, or a disc engraved with orbits.
      if (!space) prism(g, { c: ['#b98468', '#f0cda4'] }, [i * 0.48, top + 0.006, -Math.sqrt(2.9 - (i * 0.48) ** 2)], [i * 0.48, top + 0.008, Math.sqrt(2.9 - (i * 0.48) ** 2)], 0.015, 3);
    }
    if (space) for (const r of [0.62, 1.12, 1.58]) ring(g, lit('#9ff6ff', 0.8), 0, top + 0.004, 0, r, 0.018, 1, true, 3, 28);
    for (let i = 0; i <= 6; i++) {
      // A rail around the back.
      const a = pi + (i / 6) * pi,
        x = Math.cos(a) * 1.66,
        z = Math.sin(a) * 1.66;
      lathe(g, look.wood, [[0.075, top], [0.05, top + 0.2], [0.05, top + 0.66], [0.09, top + 0.72], [0, top + 0.82]], 7, x, 0, z);
    }
    for (const y of [0.42, 0.68]) {
      const rail = [];
      for (let i = 0; i <= 14; i++) rail.push([Math.cos(pi + (i / 14) * pi) * 1.66, top + y, Math.sin(pi + (i / 14) * pi) * 1.66]);
      tube(g, y > 0.5 ? gold : look.wood, 0.035, rail, 22, 5);
    }
    const p = group(g, 0.78, top, 0.42);
    if (space) {
      // Rings of an old star instrument around a clear lens.
      lathe(p, gold, [[0.36, 0], [0.32, 0.07], [0.09, 0.14], [0.06, 0.75], [0.12, 0.84]], 12);
      const turn = group(p, 0, 1.36, 0, true);
      for (const [rx, ry, r] of [[0.3, 0.4, 0.54], [1.2, 0.9, 0.48], [-0.8, 1.9, 0.42]]) {
        const o = ring(turn, gold, 0, 0, 0, r, 0.03, 1, false, 5, 26);
        o.rotation.set(rx, ry, 0);
      }
      oval(turn, { c: ['#7fb6ff', '#f0ffff'], glow: 0.7, shine: 0.6 }, 0, 0, 0, 0.17, 0.17, 0.17, 12);
      relief(turn, lit('#fff0b0'), 0.4, 0.34, 0, starShape(0.09), 0.04, 0.01, 1);
      halo(turn, '#9fdcff', 0, 0, 0.2, 1.5, 0.42);
      animations.push((t) => turn.rotation.set(0.12 * Math.sin(t * 0.5), t * 0.35, 0.1));
    } else {
      // A brass telescope on a tripod, pointed at the high peaks.
      for (const a of [0.4, 2.5, 4.6]) tube(p, look.wood, 0.04, [[0, 1.12, 0], [Math.cos(a) * 0.22, 0.6, Math.sin(a) * 0.22], [Math.cos(a) * 0.46, 0, Math.sin(a) * 0.4]], 3, 5);
      const tubeAt = (f) => [-0.62 + f * 1.5, 1.02 + f * 0.72, 0.12 - f * 0.34];
      for (const [a, b, r, c] of [[0, 0.3, 0.075, ['#8f5f7c', '#e6b4b8']], [0.27, 0.66, 0.11, gold], [0.62, 1, 0.15, ['#8f5f7c', '#e6b4b8']]]) sweep(p, c, [tubeAt(a), tubeAt((a + b) / 2), tubeAt(b)], [r, r, r * 1.06], 10, 2);
      for (const f of [0.3, 0.64, 0.99]) {
        const o = ring(p, gold, ...tubeAt(f), f > 0.9 ? 0.165 : f > 0.5 ? 0.15 : 0.11, 0.028, 1, false, 5, 14);
        o.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(1.5, 0.72, -0.34).normalize());
      }
      const [lx, ly, lz] = tubeAt(1.02);
      halo(p, '#fff3c8', lx, ly, lz, 0.9, 0.4);
    }
    for (const d of [-1, 1]) {
      const c = look.bloom[d > 0 ? 0 : 1];
      relief(g, { c: [c, blend(c, '#ffffff', 0.45)], glow: 0.2, sway: 0.06 }, d * 1.66, top + 0.78, 0, [[0, 0], [0.42 * d, 0.08, 0.72 * d, -0.1], [0.42 * d, -0.16, 0, -0.32]], 0.03, 0.008, 3);
    }
    const s = spot('lookout', 'להביט', 'scope', 1.6, 1.05, 0.2, 0.2);
    s.y = top;
  }

  if (has('fireflies')) {
    const g = at('fireflies'),
      random = dice(space ? 5 : 9);
    // Flowers with a lamp in each heart stand around one large glass lily.
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * tau + 0.28,
        x = Math.cos(a) * 1.72,
        z = Math.sin(a) * 1.28,
        h = 0.42 + random() * 0.34,
        c = look.bloom[i % 3];
      if (z < -1.05 && Math.abs(x) < 0.7) continue;
      tube(g, { c: look.leaf, sway: 0.12 }, 0.025, [[x, 0, z], [x * 1.02, h * 0.6, z], [x, h, z + 0.03]], 3, 4);
      for (let k = 0; k < 6; k++) {
        const b = (k / 6) * tau;
        leaf(g, { c: [blend(c, '#7a3fa0', 0.12), blend(c, '#ffffff', 0.35)], glow: 0.4, sway: 0.12 }, [x, h, z + 0.03], [x + Math.cos(b) * 0.2, h + 0.17, z + 0.03 + Math.sin(b) * 0.17], 0.085, { steps: 2, single: true, face: [0, 0.8, 0.5], shape: 1.4 });
      }
      oval(g, { c: lit('#fff6cc').c, glow: 1, sway: 0.12 }, x, h + 0.09, z + 0.03, 0.055, 0.07, 0.055, 6);
      halo(g, look.light[i % 3], x, h + 0.12, z + 0.1, 0.85, 0.42);
      for (const d of [-1, 1]) leaf(g, { c: look.leaf, sway: 0.1 }, [x, 0.02, z], [x + d * 0.2, 0.24, z + 0.06], 0.06, { steps: 2, single: true });
    }
    lathe(g, space ? look.stone : look.wood, [[0.46, 0], [0.42, 0.1], [0.2, 0.2], [0.13, 0.36]], 12);
    const petals = morph(
      g,
      (m, k) => {
        for (const [n, w, off] of [[6, 0.24, 0], [6, 0.19, 0.5]])
          for (let i = 0; i < n; i++) {
            const a = ((i + off) / n) * tau,
              r = (off ? 0.16 : 0.24) + k * (off ? 0.34 : 0.5),
              h = 1.18 - k * (off ? 0.24 : 0.5);
            leaf(m, { c: space ? ['#8f7fe6', '#e4fbff'] : ['#f29a86', '#fff3d4'], glow: 0.35 }, [Math.cos(a) * 0.08, 0.32, Math.sin(a) * 0.08], [Math.cos(a) * r, h, Math.sin(a) * r], w, { steps: 4, face: [Math.cos(a), 0.25, Math.sin(a)], bow: [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], shape: 1.1 });
          }
      },
      theme,
    );
    oval(g, lit('#fffbe0'), 0, 0.62, 0, 0.13, 0.17, 0.13, 8);
    halo(g, look.glow, 0, 0.85, 0.4, 1.7, 0.6);
    const [cx, cz] = site('fireflies');
    const points = Array.from({ length: 46 }, (_, i) => {
      const a = random() * tau,
        r = 0.7 + random() * 1.9;
      return { x: cx + Math.cos(a) * r, y: 0.5 + random() * 2.3, z: cz + Math.sin(a) * r * 0.74, s: 0.13 + random() * 0.12, drift: 0.42, c: look.light[i % 3] };
    });
    const swarm = lights(world, points, { reach: 1.9, base: 0.62, follow: 0.85 });
    swarm.uniforms.heart.value.set(cx, 0.5, cz);
    const s = spot('fireflies', 'לשחרר אורות', 'release', 1, 1.05),
      open = glide(2.6);
    animations.push((t, player) => {
      const f = running(s, t, 6);
      swarm.uniforms.walker.value.set(player.x, 0, player.z);
      swarm.uniforms.lift.value = f < 0 ? 0 : clamp((f - 0.12) / 0.86, 0, 1);
      swarm.uniforms.boost.value = f < 0 ? 0 : Math.sin(Math.min(1, f * 1.1) * pi);
      petals.set(open(f >= 0 ? 1 : 0, t));
    });
  }

  if (has('pavilion')) {
    const g = at('pavilion'),
      top = 0.34;
    shades(world, site('pavilion')[0], site('pavilion')[1], 3.2, 1.9, 0.012, 0.5);
    rises.push({ ...here('pavilion'), r: 2.42, h: top });
    lathe(g, look.stone, [[2.62, 0], [2.58, 0.15], [2.36, 0.17], [2.34, 0.31], [2.2, top], [0, top + 0.002]], 32);
    ring(g, gold, 0, 0.17, 0, 2.48, 0.03, 1, true, 4, 36);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * tau;
      const ray = diamond(g, { c: [look.bloom[i % 3], '#ffffff'], glow: 0.35 }, Math.cos(a) * 1.55, top + 0.006, Math.sin(a) * 1.55, 0.42, 0.008, 0.12);
      ray.rotation.y = -a;
    }
    const high = 3.35;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * tau,
        x = Math.cos(a) * 2,
        z = Math.sin(a) * 2;
      lathe(g, space ? look.wood : ['#e6c9c4', '#fffaf2'], [[0.21, top], [0.18, top + 0.14], [0.1, top + 0.3], [0.085, high * 0.6], [0.095, high - 0.3], [0.2, high - 0.08], [0.22, high]], 8, x, 0, z);
      ring(g, space ? lit('#9ff6ff', 0.9) : gold, x, high - 0.28, z, 0.115, 0.03, 1, true, 4, 8);
      if (!space)
        for (let k = 0; k < 8; k++) {
          const b = k * 1.25,
            y = top + 0.35 + k * 0.33;
          leaf(g, { c: k % 3 ? look.leaf : ['#f08fb8', '#fff0f4'], sway: 0.02 }, [x + Math.cos(b) * 0.1, y, z + Math.sin(b) * 0.1], [x + Math.cos(b) * 0.34, y + 0.14, z + Math.sin(b) * 0.3 + 0.05], 0.095, { steps: 2, single: true });
        }
    }
    ring(g, space ? look.wood : look.stone, 0, high + 0.04, 0, 2.02, 0.12, 1, true, 6, 30);
    if (space) {
      // An open dome of slender ribs holds small stars and a crescent.
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * tau + 0.2,
          pts = [];
        for (let k = 0; k <= 5; k++) {
          const f = (k / 5) * pi * 0.5;
          pts.push([Math.cos(a) * 2.02 * Math.cos(f), high + 0.05 + 1.55 * Math.sin(f), Math.sin(a) * 2.02 * Math.cos(f)]);
        }
        sweep(g, { c: ['#8f9ae6', '#ffffff'], shine: 0.4 }, pts, [0.075, 0.065, 0.055, 0.05, 0.04, 0.035], 5, 2);
        for (const k of [1, 2, 3]) {
          const [x, y, z] = pts[k];
          diamond(g, lit(look.light[(i + k) % 3], 0.95), x * 1.03, y + 0.05, z * 1.03, 0.09, 0.13, 0.09);
        }
const b = a + pi / 8,
          x = Math.cos(b),
          z = Math.sin(b);
        leaf(g, { c: ['#7a69dc', '#e6dcff'], glow: 0.22 }, [x * 2.06, high + 0.06, z * 2.06], [x * 0.22, high + 1.58, z * 0.22], 0.36, { steps: 5, face: [x, 0.7, z], bow: [x * 0.86, 0.4, z * 0.86], shape: 0.9 });
      }
      for (const r of [1.62, 0.95]) ring(g, { c: ['#8f9ae6', '#ffffff'] }, 0, high + (r > 1 ? 0.98 : 1.42), 0, r, 0.03, 1, true, 4, 26);
      const m = relief(g, { c: ['#e6b94f', '#fff7cf'], glow: 0.45 }, 0.05, high + 2.05, -0.06, crescent(0.42, 0.42), 0.12, 0.03, 1);
      m.rotation.z = 1.05;
      relief(g, lit('#fff6cf'), 0.12, high + 2.02, 0, starShape(0.17), 0.06, 0.015, 1);
      halo(g, '#fff0b0', 0, high + 2, 0.2, 2.6, 0.55);
    } else {
      // A roof like an upturned blossom, tipped with gold.
      for (const [n, r, y, tip, w, off, c] of [[10, 2.62, -0.16, 1.28, 0.95, 0, ['#ffd0b4', '#ef7f9f']], [10, 1.72, 0.62, 1.72, 0.66, 0.5, ['#fff0d4', '#f8a37f']]])
        for (let i = 0; i < n; i++) {
          const a = ((i + off) / n) * tau,
            x = Math.cos(a),
            z = Math.sin(a);
          leaf(g, { c, glow: 0.12 }, [x * r, high + y, z * r], [x * 0.1, high + tip, z * 0.1], w, { steps: 5, face: [x, 0.9, z], bow: [x * 0.42, 0.34, z * 0.42], shape: 0.75, blunt: 0.25, cup: 0.35 });
          if (!off) oval(g, gold, x * (r + 0.02), high + y - 0.02, z * (r + 0.02), 0.07, 0.09, 0.07, 6);
        }
      lathe(g, gold, [[0.24, 1.62], [0.13, 1.76], [0.15, 1.84], [0.05, 1.98], [0, 2]], 10, 0, high, 0);
      relief(g, { c: ['#ef6f94', '#ffd6bd'], glow: 0.35, shine: 0.5 }, 0, high + 2.24, -0.06, heart(0.24), 0.12, 0.03, 5);
      halo(g, '#ffd9b0', 0, high + 2.1, 0.2, 2.2, 0.42);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * tau;
      diamond(g, { c: [look.light[i % 3], '#ffffff'], glow: 0.9 }, Math.cos(a) * 2.02, high - 0.16, Math.sin(a) * 2.02, 0.06, 0.1, 0.06);
      if (Math.sin(a) > -0.3) halo(g, look.light[i % 3], Math.cos(a) * 2.02, high - 0.16, Math.sin(a) * 2.02 + 0.05, 0.8, 0.5);
    }
  }
  if (has('fountain')) {
    const g = at('fountain'),
      top = has('pavilion') ? 0.34 : 0;
    lathe(g, look.stone, [[0.92, top], [0.98, top + 0.08], [0.9, top + 0.14], [1.04, top + 0.34], [1.12, top + 0.42], [1.03, top + 0.46], [0.96, top + 0.4]], 24);
    const pool = solid(g, new CircleGeometry(1, 28), current(space, false), 0, top + 0.4, 0, 0.99, 0.99, 1);
    pool.rotation.x = -pi / 2;
    lathe(g, look.stone, [[0.26, top + 0.38], [0.14, top + 0.55], [0.11, top + 0.86], [0.2, top + 0.96], [0.5, top + 1.08], [0.54, top + 1.14], [0.44, top + 1.12], [0.1, top + 1.08]], 18);
    if (space) {
      // A star that floats free above the bowl.
      const f = group(g, 0, top + 1.62, 0, true);
      relief(f, { c: ['#ffd77a', '#fffbe0'], glow: 0.7 }, 0, 0, -0.06, starShape(0.3), 0.12, 0.03, 1);
      halo(f, '#fff0b0', 0, 0, 0.2, 1.8, 0.6);
      animations.push((t) => {
        f.position.y = top + 1.62 + 0.09 * Math.sin(t * 1.6);
        f.rotation.y = t * 0.8;
      });
    } else {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * tau;
        leaf(g, { c: ['#f0879f', '#fff2e8'], glow: 0.35 }, [0, top + 1.1, 0], [Math.cos(a) * 0.24, top + 1.42, Math.sin(a) * 0.24], 0.13, { steps: 3, face: [Math.cos(a), 0.3, Math.sin(a)], bow: [Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08] });
      }
      oval(g, { c: ['#f2a94f', '#fff3b0'], glow: 0.5, shine: 0.6 }, 0, top + 1.36, 0, 0.12, 0.15, 0.12, 10);
    }
    const water = jets(g, [
      { n: 6, per: 6, r: 0.08, out: 0.55, up: 1.5, y: top + 1.12, c: space ? '#ffe9a8' : '#bff4ff' },
      { n: 10, per: 6, r: 0.92, out: -0.62, up: 1.25, y: top + 0.42, c: space ? '#8fdcff' : '#d9fbff', turn: 0.3 },
    ]);
    halo(g, look.glow, 0, top + 0.9, 0.6, 3, 0.3);
    const beam = group(g, 0, 0, 0, true);
    for (const [r, y, s] of [[0.7, 1.5, 2.4], [0.4, 2.4, 1.9], [-0.6, 2.1, 2.1], [0, 3, 2.6]]) halo(beam, look.light[Math.abs(Math.round(r * 5)) % 3], r, top + y, 0.6, s, 0.42, 0.15);
    const s = spot('fountain', 'להפעיל', 'fountain', 1.4, 1.75, 0, 0.75),
      power = glide(2.2);
    animations.push((t) => {
      const f = running(s, t, 8.6);
      // The show builds in three waves of light and height.
      const wave = f < 0 ? 0 : 0.55 + 0.45 * Math.sin(f * pi * 5) ** 2;
      const k = power(f < 0 ? 0.42 : 0.8 + 0.75 * wave, t);
      water.uniforms.power.value = k;
      const warm = f < 0 ? 0 : 0.5 + 0.5 * Math.sin(t * 2.4);
      water.uniforms.hue.value.set(1 + warm * 0.5, 1 - warm * 0.22, 1 - 0.3 * warm * (space ? 0.4 : 1));
      beam.visible = f >= 0;
      beam.rotation.y = t * 0.6;
    });
  }
  return { rises };
}
