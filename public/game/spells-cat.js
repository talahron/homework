import { starShape } from './grove.js';
import { arc, curve, ease, figures, line, mix, place, slant, span, step, track } from './lightwork.js';
import { clamp, lit, oval, pi, relief, tau } from './shape.js';

// The ten abilities of the winged cat (see spells.js for what a row means). She
// is playful and proud of her balance: everything is a toy or a tightrope.
// Four paws in a row, along her own body.
function pace({ parts }, swing, k = 1, narrow = 0) {
  for (const { leg, phase, d } of parts.legs) {
    leg.rotation.x = leg.rotation.x * (1 - k) + k * narrow * phase * d;
    leg.rotation.z += k * 0.44 * phase * d * Math.sin(swing) * (d < 0 ? 1 : 0.9);
  }
}
function ears({ parts }, left, right, back = 0) {
  parts.ears.forEach((ear, i) => {
    ear.rotation.z += i ? -right : left;
    ear.rotation.x += back;
  });
}
// A small golden star. With a face it is somebody.
const star = (kit, r, face = false) =>
  kit.thing((o) => {
    relief(o, { c: ['#ffb02e', '#fff3b0'], glow: 0.55, shine: 0.5 }, 0, 0, 0, starShape(r, 5, 0.52), r * 0.42, r * 0.13, 4);
    if (!face) return;
    for (const d of [-1, 1]) {
      oval(o, lit('#4a2f6e'), d * r * 0.2, r * 0.02, r * 0.52, r * 0.075, r * 0.12, r * 0.04, 8);
      oval(o, lit('#ffffff'), d * r * 0.2 + r * 0.03, r * 0.07, r * 0.56, r * 0.03, r * 0.035, r * 0.02, 6);
      oval(o, lit('#ff8fb4', 0.8), d * r * 0.36, -r * 0.12, r * 0.5, r * 0.08, r * 0.05, r * 0.03, 8);
    }
  });

// A flat star with five sharp points that lies on the ground.
const spark = (kit, r, [low, high]) =>
  kit.stroke(
    Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * tau; return { points: curve(8, (f) => [Math.sin(a) * r * f, 0.002 * i, Math.cos(a) * r * f]), width: (f) => r * (0.02 + 0.37 * (1 - f)) }; }),
    { colors: [high, low, low], core: 0.15, rim: 0.55, edge: 0.25, taper: 0, soft: 0, tip: 1000, shimmer: 0.05, order: 3 },
  );

// She sits as only a cat can sit: chest up on straight front legs, the hind ones
// folded, and the tail round her paws. `swish` moves the end of it.
function sit({ parts, turn }, k, swish = 0) {
  turn('z', -0.62 * k, -0.42, 0.55, 0);
  parts.body.position.y += 0.27 * k;
  for (const { leg, d } of parts.legs) {
    leg.rotation.z += (d < 0 ? 0.62 : -0.5) * k;
    leg.scale.y *= 1 + (d < 0 ? 0.3 : -0.28) * k;
  }
  parts.neck.rotation.z += 0.5 * k;
  parts.tail.rotation.z += (0.55 + swish) * k;
}

export const scores = {
  // Her own voice: ears and whiskers first, then a small meow, a slow blink and
  // a purr that runs through all of her.
  21: {
    voice: true,
    before: 1,
    after: 2.2,
    still: 1.6,
    stage(kit) {
      const { voice, parts } = kit,
        end = 1 + voice.seconds,
        lips = kit.lips(),
        arcs = [0, 1, 2].map(() => kit.stroke(curve(18, (f) => { const a = mix(-0.8, 0.8, f); return [-Math.cos(a), Math.sin(a), 0.5 * Math.cos(a)]; }), { width: 0.085, colors: ['#5a7bff', '#b06bff', '#ff8fd0'], tip: 1000 })),
        notes = kit.spray(7, { shape: 'heart', colors: ['#b18cff', '#ff9ad2', '#8fd8ff'], size: 0.17, dir: [-0.9, 1.4, 0.4], scatter: [0.35, 0.25, 0.2], wobble: 0.08, rate: 0.4, once: true, grow: [0.6, 1.15] }),
        at = kit.vec(0, 0, 0);
      return {
        act: (s) => {
          const up = span(s, 0.1, 0.7, end, end + 0.5),
            purr = span(s, end + 0.35, end + 0.6, end + 1.75, end + 2.1),
            call = kit.loud();
          return {
            tilt: 0.34 * up - 0.3 * purr,
            nod: -0.3 * up - 0.16 * call + 0.12 * purr,
            look: 0.3 * up + 0.2 * purr,
            raise: 0.62 * span(s, end + 0.3, end + 0.6, end + 1.5, end + 1.9),
            spread: 0.3 * call,
            wag: 0.35 * up,
            lean: -0.05 * up,
            joy: span(s, end + 0.45, end + 0.6, end + 1.7, end + 1.85),
          };
        },
        dress(s, k) {
          lips(kit.loud() * k);
          const twitch = Math.sin(s * 26) * (arc(s, 0.25, 0.62) + 0.7 * arc(s, 0.72, 1) + 0.6 * arc(s, end + 0.2, end + 0.6)),
            purr = k * span(s, end + 0.35, end + 0.6, end + 1.75, end + 2.1);
          ears(kit, k * (0.3 * twitch + 0.22 * kit.loud()), k * (-0.2 * twitch + 0.22 * kit.loud()), -k * 0.14 * kit.loud());
          parts.whisk.forEach((q, i) => {
            q.rotation.z += k * (i ? -1 : 1) * (0.16 * Math.sin(s * 31) * (arc(s, 0.45, 0.95) + arc(s, end + 0.1, end + 0.5)) - 0.2 * kit.loud());
          });
          // The tail stands up like a question mark, and she trembles a little.
          parts.tail.rotation.z += 0.3 * purr + 0.16 * k * span(s, 0.4, 0.9, end, end + 0.4);
          parts.body.position.x += 0.011 * purr * Math.sin(s * 70);
          parts.body.position.y += 0.007 * purr * Math.sin(s * 83);
        },
        light(s, k) {
          kit.mouth(at);
          arcs.forEach(({ mesh, set }, i) => {
            const u = ((s - 1) * 1.15 + i / 3 + 1) % 1;
            mesh.position.set(at.x - 0.15, at.y + 0.05, at.z);
            mesh.scale.setScalar(0.3 + 1.2 * u);
            set(k * Math.sin(u * pi) ** 0.6 * Math.min(1, 0.3 + kit.loud()) * span(s, 1, 1.12, end, end + 0.35));
          });
          notes.mesh.position.set(at.x - 0.35, at.y + 0.1, at.z);
          notes.set(s - end - 0.3, k * (s > end + 0.3 ? 0.95 : 0));
        },
        view: () => ({ x: -0.45, y: 1.95, wide: 6.6, high: 6.4, tilt: 0.3 }),
      };
    },
  },

  // A thread of stars slips between her legs, she winds it up, and plays ball.
  23: {
    seconds: 9.8,
    still: 6.3,
    room: 2.6,
    tune: [[0.5, 7, 0.9, 0.35], [1.5, 9, 0.9, 0.35], [3.3, 4, 0.6, 0.35], [3.7, 5, 0.6, 0.35], [4.1, 7, 0.6, 0.35], [5.55, 7, 0.9, 0.55], [6.45, 9, 0.9, 0.55], [7.3, 12, 0.9, 0.6], [8.35, 16, 1.6, 0.5], [8.45, 19, 1.8, 0.5]],
    stage(kit) {
      const { parts } = kit,
        // In from the left, round a fore leg, between them, round a hind leg,
        // out in front of her and up to her paws.
        way = track([[0, -4.4, 0.7, 1.9], [0.12, -2.4, 0.35, 1.3], [0.24, -0.72, 0.3, 0.75], [0.33, 0.05, 0.32, 0], [0.42, 0.75, 0.3, -0.75], [0.52, 1.5, 0.32, 0.1], [0.62, 0.75, 0.32, 0.85], [0.7, 0, 0.34, 0.1], [0.78, -0.8, 0.4, -0.72], [0.87, -1.75, 0.65, 0], [0.94, -1.9, 1.05, 0.75], [1, -1.55, 1.3, 0.85]]),
        thread = kit.stroke(curve(120, (f) => way(f)), { width: 0.12, colors: ['#00b7ff', '#5a5cff', '#ff3fae', '#ffb01f'], core: 0.45, edge: 0.35, shimmer: 0.3, soft: 0.1, tip: 45 }),
        stars = kit.spray(16, { colors: ['#fff2a8', '#bfe9ff', '#ffc9ee'], size: 0.17, scatter: [0.5, 0.35, 0.4], dir: [0, 0.2, 0], fall: 0.35, rate: 1.1 }),
        ball = kit.stroke(
          Array.from({ length: 9 }, (_, i) => {
            const tilt = (i * pi) / 9,
              roll = i * 1.9;
            return { points: curve(30, (f) => { const a = f * tau, x = Math.cos(a), y = Math.sin(a) * Math.cos(tilt), z = Math.sin(a) * Math.sin(tilt); return [x * Math.cos(roll) - z * Math.sin(roll), y, x * Math.sin(roll) + z * Math.cos(roll)].map((v) => v * 0.46); }), width: 0.085, colors: [['#00b7ff', '#5a5cff', '#ff3fae', '#ffb01f'][i % 4]], f: [i / 9, (i + 1) / 9] };
          }),
          { core: 0.35, edge: 0.3, taper: 0, tip: 30 },
        ),
        heart = kit.disc(0.5, ['#fff0b0', '#7a5cff'], { face: [0, 0.35, 1], core: 0.5, order: 2 }),
        burst = kit.motes(Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, r = Math.sqrt(i / 34); return [Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4, 0]; }), { colors: ['#ffe27a', '#9fe8ff', '#ff9ede', '#ffffff'], size: 0.3, burst: 1.7 }),
        at = kit.vec(0, 0, 0),
        hits = [5.55, 6.45, 7.3],
        top = [-1.0, 3.5, 0.35];
      // The ball: in her paws, a toss, three times off her head, and high up.
      const ballAt = (s) => {
        if (s < 4.75) return [-1.72, 1.35 + 0.06 * Math.sin(s * 9), 0.95];
        const throws = [[4.75, 5.55, [-1.72, 1.35, 0.95], top, 1.5], [5.55, 6.45, top, top, 1.5], [6.45, 7.3, top, top, 1.35], [7.3, 8.35, top, [-0.7, 5.6, 0.2], 0]],
          [a, b, from, to, up] = throws.find(([, end]) => s < end) ?? throws[3],
          u = clamp((s - a) / (b - a), 0, 1);
        return from.map((v, i) => mix(v, to[i], i === 1 && !up ? 1 - (1 - u) ** 2 : u) + (i === 1 ? up * 4 * u * (1 - u) : i === 0 && up && a > 5 ? 0.35 * Math.sin(u * pi) * (a > 6 ? -1 : 1) : 0));
      };
      return {
        act: (s) => {
          const wind = span(s, 2.9, 3.2, 4.6, 4.95),
            near = Math.min(...hits.map((h) => (s < h ? (h - s) * 1.6 : s - h))),
            hit = near < 0.32 ? Math.cos((near / 0.32) * (pi / 2)) : 0,
            play = span(s, 4.8, 5.2, 8.6, 9.2);
          return {
            nod: 0.42 * span(s, 0.2, 0.7, 2.3, 2.9) + 0.25 * wind - 0.62 * play + 0.34 * hit,
            look: 0.35 * Math.sin(s * 2.4) * span(s, 0.2, 0.7, 2.3, 2.8) + 0.15 * play,
            tilt: 0.12 * Math.sin(s * 5) * wind + 0.1 * Math.sin(s * 3.5) * play,
            both: 0.34 * wind,
            raise: wind * (0.42 + 0.16 * Math.sin(s * 15)),
            squash: 0.09 * hit + 0.08 * arc(s, 4.5, 4.8),
            lift: 0.1 * play * (1 - hit) * Number(near < 0.6),
            wag: 0.5 * span(s, 0.4, 0.8, 9, 9.5),
            spread: 0.35 * play + 0.5 * arc(s, 8.2, 9.3),
            joy: span(s, 8.4, 8.5, 9.4, 9.6),
          };
        },
        dress(s, k) {
          const lifted = (a, b) => k * arc(s, a, b);
          // One paw after the other makes room for the thread.
          parts.legs.forEach(({ leg, phase, d }) => {
            const i = d < 0 ? (phase < 0 ? 0 : 1) : phase > 0 ? 2 : 3;
            leg.rotation.z -= (d < 0 ? 0.55 : -0.35) * lifted(0.7 + i * 0.35, 1.15 + i * 0.35);
          });
          ears(kit, k * 0.14 * arc(s, 5.4, 5.8), k * 0.14 * arc(s, 6.3, 6.7), -0.1 * k * span(s, 5, 5.3, 8, 8.6));
        },
        light(s, k) {
          const u = clamp((s - 0.35) / 2.9, 0, 1),
            wound = clamp((s - 2.95) / 1.55, 0, 1),
            [x, y, z] = ballAt(s),
            alive = s > 2.9 && s < 8.36;
          thread.set(k * (s > 0.35 && wound < 1 ? 1 : 0), clamp(Math.max(u - 0.55, wound), 0, 1), u);
          const head = way(u);
          stars.mesh.position.set(...(alive ? [x, y, z] : head));
          stars.set(s, k * span(s, 0.4, 0.7, 8.1, 8.4));
          ball.mesh.position.set(x, y, z);
          ball.mesh.rotation.set(s * 3.1, s * 2.2, s * 4.3);
          ball.mesh.scale.setScalar(0.35 + 0.65 * ease(wound));
          ball.set(alive ? k : 0, 0, 0.12 + 0.88 * wound);
          heart.mesh.position.set(x, y, z - 0.05);
          heart.mesh.scale.setScalar(0.4 + 0.75 * wound);
          heart.set(alive ? k * 0.7 * wound : 0);
          burst.mesh.position.set(-0.7, 5.6, 0.2);
          burst.set(s > 8.3 ? k : 0, 1, clamp((s - 8.35) / 1.35, 0, 1));
          at.set(x, y, z);
        },
        view: (s) => ({ x: -0.5, y: mix(1.75, 2.85, span(s, 4.7, 5.5, 8.9, 9.6)), wide: mix(7.6, 8.2, step(s, 4.7, 5.5)), high: mix(6.6, 8.6, step(s, 4.7, 5.5)), tilt: mix(0.42, 0.3, step(s, 4.6, 5.4)) }),
      };
    },
  },

  // A ray of moonlight just above the grass, and she walks on it.
  25: {
    seconds: 9.2,
    still: 4.4,
    room: 4,
    from: [3.1, 0],
    tune: [[0.5, 12, 1.4, 0.3], [1.6, 7, 0.8, 0.35], [2.2, 9, 0.8, 0.35], [2.8, 11, 0.8, 0.35], [3.4, 12, 0.8, 0.35], [4.5, 11, 0.8, 0.35], [5.1, 9, 0.8, 0.35], [6.2, 12, 1, 0.45], [6.5, 16, 1.4, 0.45], [8.15, 7, 1.6, 0.45]],
    stage(kit) {
      const { parts } = kit,
        high = 0.72,
        // Where she is on the ray, from its right end to its left one.
        walk = line([0, 3.1, 1.1, 3.1, 3.4, 0.55, 4.5, 0.35, 6.1, -2.35, 9.2, -2.35]),
        sag = (x, at) => -0.16 * Math.exp(-((x - at) ** 2) / 2.2),
        wave = (s) => arc(s, 3.35, 4.7) * Math.sin(s * 8.5),
        ray = kit.stroke(curve(60, (f) => [mix(4.3, -4.3, f), high, 0]), { width: 0.09, colors: ['#b7a4ff', '#ffffff', '#9fe9ff'], core: 0.9, shimmer: 0.35, taper: 0 }),
        haze = kit.stroke(curve(60, (f) => [mix(4.3, -4.3, f), high, -0.02]), { width: 0.42, colors: ['#8f7bff', '#b8c8ff', '#6fd8ff'], core: 0, taper: 0, edge: 1, tip: 1000 }),
        horns = [-1, 1].map((d) => kit.stroke(place(figures.crescent, 0.62, [d * 4.35, high + 0.2, 0], { turn: d > 0 ? pi : 0 }), { width: 0.075, colors: ['#ffe9a0', '#ffffff'], taper: 0 })),
        glow = [-1, 1].map((d) => kit.disc(0.85, ['#fff2bd', '#b8a6ff'], { face: [0, 0.3, 1], core: 0.2 })),
        prints = kit.spray(18, { colors: ['#ffffff', '#fff0a6', '#bfe6ff'], size: 0.15, spread: [0.9, 0.02, 0.1], dir: [0, -0.35, 0], scatter: [0.35, 0.15, 0.3], rate: 0.9 }),
        shine = kit.motes(Array.from({ length: 46 }, (_, i) => [mix(4.3, -4.3, i / 45), high + 0.05 * Math.sin(i * 2), 0]), { colors: ['#ffffff', '#ffe9a0', '#a9e4ff', '#c6b5ff'], size: 0.2, burst: 0.9, heart: [0, -3, 0] });
      glow.forEach((q, i) => q.mesh.position.set((i ? 1 : -1) * 4.35, high + 0.2, -0.1));
      return {
        lead(s) {
          const x = walk(s),
            up = step(s, 0.75, 1.15),
            down = arc(s, 7.35, 8.15),
            off = step(s, 7.45, 8.1);
          return {
            x: x - 0.55 * off,
            y: (high - 0.02) * up * (1 - step(s, 7.7, 8.12)) + 0.55 * arc(s, 0.6, 1.2) + 0.95 * down,
            z: 1.15 * off,
            heading: mix(kit.front, 0.02, span(s, 0.4, 0.9, 7.3, 8)),
            walk: 0,
            free: true,
          };
        },
        act: (s) => {
          const on = span(s, 1.1, 1.6, 6.1, 6.6),
            w = wave(s);
          return {
            roll: 0.07 * Math.sin(s * 3.1) * on + 0.24 * w,
            spread: 0.55 * on + 0.45 * span(s, 3.3, 3.6, 4.7, 5.2) + 0.7 * span(s, 7.3, 7.6, 8.1, 8.6),
            flutter: 0.35 * arc(s, 3.4, 4.6) + 0.3 * arc(s, 7.4, 8.1),
            look: 0.18 * on,
            nod: 0.08 * on + 0.72 * arc(s, 6.25, 7.35) - 0.2 * arc(s, 4.6, 5.4),
            tilt: 0.12 * Math.sin(s * 3.1 + 1) * on,
            lean: 0.16 * arc(s, 6.25, 7.35),
            raise: 0.75 * span(s, 6.2, 6.5, 6.95, 7.3),
            squash: 0.12 * arc(s, 0.42, 0.72) + 0.12 * arc(s, 8.08, 8.4),
            joy: span(s, 4.75, 4.85, 5.7, 5.9) + span(s, 8.2, 8.3, 9, 9.1),
          };
        },
        dress(s, k) {
          const going = span(s, 1.15, 1.45, 3.2, 3.6) + span(s, 4.5, 4.8, 5.9, 6.2);
          pace(kit, s * 8.2, k * going, 0.26);
          // The tail is her balancing pole.
          parts.tail.rotation.z += k * (0.3 * span(s, 1.1, 1.7, 6.4, 7) + 0.1 * Math.sin(s * 3.1));
          parts.tail.rotation.x -= k * (0.3 * Math.sin(s * 3.1) * going + 0.65 * wave(s));
        },
        light(s, k) {
          const on = k * span(s, 0.1, 0.7, 8.1, 8.6),
            drawn = clamp((s - 0.1) / 0.75, 0, 1),
            x = walk(s),
            [gone, y] = [step(s, 7.9, 8.3), s > 1.1 && s < 7.6 ? sag(0, 0) : 0];
          for (const q of [ray, haze]) {
            q.mesh.position.y = 0.4 * y * (1 + 0.6 * wave(s));
            q.set((1 - gone) * on * (q === ray ? 1 : 0.55), 0, drawn);
          }
          horns.forEach((q) => q.set(on * (1 - gone)));
          glow.forEach((q) => q.set(0.7 * on * (1 - gone)));
          prints.mesh.position.set(x, high, 0);
          prints.set(s, k * span(s, 1.1, 1.4, 7.2, 7.6));
          shine.set(s > 7.9 ? k : 0, 1, clamp((s - 7.9) / 1.25, 0, 1));
        },
        view: () => ({ x: 0, y: 2.1, wide: 9.9, high: 7, tilt: 0.3 }),
      };
    },
  },

  // Up on her front paws: one kick too small, one just right, half a turn, and
  // three stars to juggle with her hind paws.
  27: {
    seconds: 8.8,
    still: 5,
    room: 2,
    tune: [[0.3, 7, 0.7, 0.3], [0.85, 4, 0.5, 0.35], [1.65, 7, 0.5, 0.4], [1.95, 9, 0.5, 0.4], [2.3, 12, 1.2, 0.45], [3.2, 11, 0.6, 0.35], [3.65, 12, 0.6, 0.35], [4.1, 14, 0.6, 0.35], [4.55, 16, 0.6, 0.35], [5.1, 19, 1.3, 0.5], [6.4, 12, 0.7, 0.4], [7.35, 12, 1.4, 0.45], [7.45, 16, 1.6, 0.45], [7.55, 19, 1.8, 0.45]],
    stage(kit) {
      const { parts } = kit,
        shoulder = [-0.487, 0.54, 0],
        reach = 0.487 * parts.body.scale.x,
        // How far she is up, with a first try that does not get there.
        lift = (s) => 0.36 * arc(s, 0.75, 1.3) + 1.36 * span(s, 1.5, 2.35, 5.75, 6.5),
        spin = (s) => pi * ease((s - 3.05) / 1.75) + pi * ease((s - 6.7) / 0.75),
        spot = kit.disc(2.4, ['#fff6cf', '#c9a8ff'], { core: 0.1, edge: 1 }),
        rings = [0, 1].map((i) => kit.ring(i ? ['#ffb91f', '#ff4fc4'] : ['#ffffff', '#00b7ff'], { width: 0.05 })),
        toys = [0, 1, 2].map(() => star(kit, 0.27)),
        glows = toys.map((_, i) => kit.disc(0.55, [['#fff3b0', '#ffb02e'], ['#ffd6f2', '#ff6fd0'], ['#d6f4ff', '#3fb8ff']][i], { face: [0, 0.3, 1], core: 0.1 })),
        burst = kit.motes(Array.from({ length: 42 }, (_, i) => { const a = i * 2.4, r = 0.75 * Math.sqrt(i / 42); return [Math.cos(a) * r, Math.sin(a) * r, 0]; }), { colors: ['#ffc83a', '#ffffff', '#ff8fdc', '#6fd8ff'], size: 0.3, burst: 1.6 }),
        medal = kit.stroke(place(figures.star, 0.62, [0, 0, 0], { n: 80 }), { width: 0.075, colors: ['#ffb91f', '#fff3b0', '#ffb91f'], core: 0.5, edge: 0.4, taper: 0, soft: 0, tip: 25 }),
        paws = kit.vec(0, 0, 0),
        at = kit.vec(0, 0, 0);
      return {
        // Her front paws stay on one spot while the rest of her goes round it.
        lead(s) {
          const a = kit.front + spin(s - 0.1);
          return { x: reach * (Math.cos(a) - Math.cos(kit.front)), y: 0.45 * arc(s, 6.75, 7.4), z: -reach * (Math.sin(a) - Math.sin(kit.front)), heading: kit.front + spin(s), free: true };
        },
        act(s) {
          const up = span(s, 1.6, 2.3, 5.8, 6.4),
            proud = span(s, 7.4, 7.7, 8.3, 8.8);
          return {
            nod: 0.3 * span(s, 0.1, 0.4, 0.6, 0.9) + 0.25 * arc(s, 0.8, 1.5) - 0.3 * proud,
            tilt: 0.18 * arc(s, 1.1, 1.6) + 0.1 * Math.sin(s * 3) * up,
            look: 0.35 * arc(s, 1.15, 1.6),
            spread: 0.35 * arc(s, 0.7, 1.4) + 0.75 * up + 0.8 * proud,
            flutter: 0.16 * up + 0.3 * arc(s, 6.7, 7.4),
            squash: 0.11 * arc(s, 0.45, 0.8) + 0.13 * arc(s, 1.3, 1.62) + 0.08 * arc(s, 6.4, 6.75) + 0.1 * arc(s, 7.35, 7.65),
            wag: 0.8 * proud,
            raise: 0.55 * proud,
            joy: span(s, 4.7, 4.8, 5.6, 5.75) + span(s, 7.5, 7.6, 8.5, 8.7),
          };
        },
        dress(s, k) {
          const up = k * lift(s),
            on = k * span(s, 1.9, 2.4, 5.8, 6.4),
            sway = on * (0.06 * Math.sin(s * 4.7) + 0.035 * Math.sin(s * 7.9));
          kit.turn('z', up + sway, ...shoulder);
          for (const { leg, phase, d } of parts.legs) {
            // Straight under her in front, stretched up and playing behind.
            if (d < 0) leg.rotation.z -= up + sway + 0.22 * phase * on * Math.sin(s * 9) * span(s, 3, 3.2, 4.6, 4.8);
            else leg.rotation.z += on * (1.25 + 0.38 * Math.sin(s * 6 + phase * 1.57)) + 0.5 * k * arc(s, 0.8, 1.3);
          }
          parts.neck.rotation.z -= 0.72 * up;
          parts.tail.rotation.z -= 0.4 * up + 1.6 * sway;
          // Once she has turned round, the wing beside her head is in front of it.
          const round = 0.75 * k * ease((s - 3.05) / 1.75) * (1 - ease((s - 6.7) / 0.75));
          for (const { joint, d } of parts.wings) joint.rotation.z -= 0.85 * up + 2.2 * sway - (d < 0 ? round : 0);
          ears(kit, 0.25 * k * arc(s, 1.1, 1.6), 0.1 * k * arc(s, 1.1, 1.6), 0);
        },
        light(s, k) {
          const on = k * span(s, 0.2, 0.7, 7.9, 8.6),
            up = lift(s);
          spot.mesh.position.set(-reach, 0.05, 0);
          spot.set(0.7 * on);
          rings.forEach((ring, i) => ring.set(on * (i ? 0.9 : 0.7), (i ? 1.5 : 2.3) + 0.08 * Math.sin(s * 3 + i), -reach, 0.09, 0));
          // Where her hind paws are, and the stars that dance over them.
          const [a, b] = parts.legs.filter((q) => q.d > 0);
          kit.on(a.leg, 0, -0.5, 0, paws).add(kit.on(b.leg, 0, -0.5, 0, at)).multiplyScalar(0.5);
          const play = span(s, 2.45, 2.9, 5.45, 5.75);
          toys.forEach((toy, i) => {
            const q = s * 3.3 + (i * tau) / 3,
              r = 0.95 * play;
            toy.position.set(paws.x + Math.cos(q) * r, paws.y + 0.75 + Math.sin(q) * 0.62 * play, paws.z + 0.25 + Math.sin(q) * 0.2);
            toy.rotation.set(0, Math.sin(s * 2 + i) * 0.5, s * 2.4 + i);
            toy.scale.setScalar(0.3 + 0.7 * play);
            toy.fade(k * play);
            glows[i].mesh.position.copy(toy.position).z -= 0.2;
            glows[i].set(k * 0.75 * play);
          });
          if (s < 5.7) at.set(paws.x, paws.y + 0.75, 0.3);
          else at.set(-0.55, 3.95, 0.2);
          if (s < 5.6 || s > 7.3) burst.mesh.position.copy(at);
          burst.set(k * (up && ((s > 5.6 && s < 6.9) || s > 7.45) ? 1 : s > 7.45 ? 1 : 0), 1, clamp((s < 7.3 ? s - 5.6 : s - 7.45) / 1.2, 0, 1));
          medal.mesh.position.set(-0.55, 3.95, 0.1);
          medal.mesh.scale.setScalar(1 + 0.12 * Math.sin(s * 5));
          medal.set(k * span(s, 7.35, 7.5, 8.2, 8.7), 0, clamp((s - 7.35) / 0.5, 0, 1));
        },
        view: () => ({ x: -0.55, y: 2.3, wide: 7.8, high: 7.8, tilt: 0.3 }),
      };
    },
  },

  // A star loses its hold. She is up before it has fallen, turns over, and it
  // lands between her wings. Then she takes it home.
  29: {
    seconds: 9.8,
    still: 5.4,
    room: 2.6,
    hush: [[1.9, 1.8, 'wind'], [7.5, 1.4, 'whirl']],
    tune: [[0.5, 24, 0.8, 0.3], [0.8, 21, 0.8, 0.3], [1.1, 19, 0.8, 0.3], [1.4, 16, 0.8, 0.3], [2.0, 4, 0.7, 0.4], [2.4, 7, 0.7, 0.4], [2.8, 11, 0.7, 0.4], [3.75, 16, 1.6, 0.6], [5.0, 14, 0.9, 0.35], [5.6, 11, 0.9, 0.35], [6.3, 7, 1.2, 0.4], [7.4, 12, 0.7, 0.45], [7.7, 16, 0.7, 0.45], [8.0, 19, 0.7, 0.45], [8.6, 24, 2, 0.5]],
    stage(kit) {
      const { parts } = kit,
        caught = 3.75,
        away = 7.4,
        // Up in a curve to the right, and down again to the left, a little nearer.
        way = track([[1.75, 0, 0, 0], [2.2, 1.0, 1.2, 0.9], [2.7, 2.5, 3.0, 0.4], [3.2, 2.8, 4.4, -0.7], [3.75, 1.7, 4.9, -0.9], [4.4, 0.6, 4.4, -0.7], [5.1, -0.6, 3.1, -0.1], [5.8, -1.3, 1.2, 0.35], [6.4, -1.55, 0, 0.5]]),
        fall = track([[0.4, 3.5, 9.8, -2.2], [1.6, 3.3, 9.0, -1.9], [2.8, 2.5, 7.7, -1.3], [caught, 1.7, 6.3, -0.9]]),
        // Between her wings, on the way there, and on the way back up.
        seat = kit.vec(0, 0, 0),
        toy = star(kit, 0.44, true),
        glow = kit.disc(1.05, ['#fff3b0', '#ffb02e'], { face: [0, 0.3, 1], core: 0.15 }),
        tail = kit.trail((u) => fall(u + 0.7), caught - 0.7, { width: 0.16, colors: ['#5a8bff', '#ff6fd0', '#ffc83a', '#fff0b0'], core: 0.5, edge: 0.5, soft: 0.2 }),
        rise = track([[away, -1.45, 2.0, 0.5], [7.9, -0.8, 4.4, 0.0], [8.4, 0.6, 7.2, -0.9], [8.75, 1.6, 9.0, -1.8]]),
        home = kit.trail((u) => rise(u + away), 8.75 - away, { width: 0.13, colors: ['#ff6fd0', '#ffc83a', '#ffffff'], core: 0.5, edge: 0.5, soft: 0.25 }),
        plop = kit.motes(Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, r = 0.5 * Math.sqrt(i / 34); return [Math.cos(a) * r, Math.sin(a) * r, 0]; }), { colors: ['#ffc83a', '#ffffff', '#ff8fdc', '#6fd8ff'], size: 0.3, burst: 1.7 }),
        rays = kit.stroke(Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * tau, r = i % 2 ? 0.85 : 1.5; return { points: curve(6, (f) => [Math.cos(a) * mix(0.45, r, f), Math.sin(a) * mix(0.45, r, f), 0]), width: (f) => 0.09 * (1 - f), colors: ['#ffffff', '#ffd65c'] }; }), { core: 0.6, tip: 1000 }),
        flip = (s) => tau * ease((s - 2.55) / 1.05);
      return {
        lead(s) {
          const [x, y, z] = way(s);
          return { x, y, z, along: s > 1.8 && s < 6.3, fly: s > 1.8 && s < 6.4, walk: 0 };
        },
        act(s) {
          const air = span(s, 1.8, 2.1, 6.1, 6.5),
            [climb, bank] = slant(way, clamp(s, 1.85, 6.35)),
            sees = span(s, 0.45, 0.8, 1.5, 1.85),
            after = span(s, away + 0.05, away + 0.3, 9.0, 9.6);
          return {
            nod: -0.6 * sees - 0.62 * after + 0.2 * arc(s, 6.5, 7.2),
            look: 0.45 * sees + 0.35 * after,
            tilt: 0.2 * arc(s, 0.6, 1.4) + 0.16 * arc(s, 6.6, 7.3) + 0.14 * after,
            lean: -0.55 * climb * air + 0.12 * arc(s, 7.0, 7.4),
            roll: 0.45 * bank * air,
            squash: 0.15 * arc(s, 1.4, 1.85) + 0.12 * arc(s, 6.42, 6.8) + 0.14 * arc(s, 7.0, 7.45),
            lift: 0.35 * arc(s, 7.3, 7.7),
            spread: 0.3 * sees + 0.75 * span(s, 7.25, 7.5, 8.0, 8.6),
            wag: 0.5 * sees + 0.8 * span(s, 8.2, 8.6, 9.2, 9.7),
            raise: 0.8 * span(s, 8.0, 8.3, 9.0, 9.4) * (0.8 + 0.2 * Math.sin(s * 14)),
            joy: span(s, 3.95, 4.05, 5.2, 5.4) + span(s, 8.7, 8.8, 9.5, 9.7),
          };
        },
        dress(s, k) {
          kit.turn('x', flip(s) % tau);
          for (const { leg, d } of parts.legs) leg.rotation.z += k * d * 0.75 * span(s, 1.95, 2.4, 5.9, 6.4);
          ears(kit, -0.18 * k * span(s, 0.45, 0.7, 1.5, 1.8), 0.2 * k * span(s, 0.45, 0.7, 1.5, 1.8), 0.1 * k);
        },
        light(s, k) {
          // Right after she has moved: the seat between her wings.
          kit.on(parts.body, 0.04, 1.2, 0, seat);
          const ride = s >= caught && s < away,
            [x, y, z] = ride ? [seat.x, seat.y + 0.3 * Math.abs(Math.sin((s - caught) * 7)) * Math.exp((caught - s) * 3), seat.z] : s < caught ? fall(s) : rise(s),
            meet = s < caught ? step(s, caught - 0.5, caught) : s > away ? 1 - step(s, away, away + 0.35) : 0;
          toy.position.set(mix(x, seat.x, meet), mix(y, seat.y, meet), mix(z, seat.z, meet));
          toy.rotation.set(0, 0.35 * Math.sin(s * 1.7), ride ? 0.16 * Math.sin(s * 2.6) : s < caught ? (s - caught) * -2.6 : (s - away) * 5);
          toy.scale.setScalar(mix(0.55, 1, step(s, 0.4, 2.6)) * (1 - 0.45 * step(s, 8, 8.75)));
          const here = k * span(s, 0.4, 0.7, 8.65, 8.85);
          toy.fade(here);
          glow.mesh.position.copy(toy.position).z -= 0.25;
          glow.mesh.scale.setScalar(0.8 + 0.12 * Math.sin(s * 8) + 0.6 * arc(s, caught - 0.1, caught + 0.6));
          glow.set(0.85 * here);
          tail.set(k * (s < caught ? 1 : 1 - step(s, caught, caught + 0.6)), Math.min(s, caught) - 0.7, 1.3 * (1 - step(s, caught, caught + 0.6)));
          home.set(k * (s > away ? 1 - step(s, 8.75, 9.4) : 0), Math.min(s, 8.75) - away, 0.8 * (1 - step(s, 8.75, 9.4)));
          const last = s > 8.6;
          if (last) plop.mesh.position.set(1.6, 9.0, -1.8);
          else if (s < caught + 0.05) plop.mesh.position.copy(seat);
          plop.set(k * (s > caught ? 1 : 0), 1, clamp((s - (last ? 8.7 : caught)) / 1.1, 0, 1));
          rays.mesh.position.set(1.6, 9.0, -1.8);
          rays.mesh.rotation.z = s * 0.7;
          rays.mesh.scale.setScalar(0.7 + 0.5 * arc(s, 8.6, 9.8));
          rays.set(k * arc(s, 8.6, 9.8));
        },
        view(s) {
          const up = span(s, 0.3, 1.3, 5.2, 6.5) + 0.9 * span(s, 7.3, 8.2, 9.2, 9.8);
          return { x: mix(0.35, -0.75, step(s, 4, 6.6)), y: mix(2.2, 5.0, up), wide: mix(8.2, 9, up), high: mix(8, 13, up), tilt: 0.28 };
        },
      };
    },
  },

  // A cloud of light, just large enough for one cat: she turns round once, as
  // cats do, curls up, dreams for a moment, and is awake again at once.
  31: {
    seconds: 11,
    still: 5.4,
    room: 2.6,
    from: [2.7, 0.3],
    tune: [[0.3, 7, 1, 0.3], [0.6, 12, 1.2, 0.3], [1.95, 16, 1, 0.4], [3.6, 12, 1.4, 0.3], [4.15, 11, 1.2, 0.28], [4.7, 7, 1.4, 0.28], [5.25, 4, 1.2, 0.26], [5.8, 7, 1.4, 0.26], [6.35, 0, 1.8, 0.26], [7.35, 7, 0.7, 0.35], [7.7, 11, 0.7, 0.35], [8.05, 12, 1, 0.35], [9.05, 16, 0.6, 0.45], [9.5, 12, 1.6, 0.45], [9.55, 19, 1.6, 0.35]],
    stage(kit) {
      const { parts } = kit,
        lips = kit.lips(),
        nap = (s) => span(s, 3.4, 4.3, 6.7, 7.3),
        rise = (s) => (kit.still ? 0.15 : 0.95 + 0.55 * span(s, 3.6, 5.6, 7.2, 8.6)),
        // It gives way under her and swings back.
        dip = (s) => -0.3 * arc(s, 1.85, 2.35) + 0.12 * arc(s, 2.35, 2.75) - 0.22 * arc(s, 8.85, 9.15) + 0.06 * Math.sin(s * 1.9) * step(s, 2.6, 3.4),
        top = (s) => rise(s) + dip(s) + 0.36,
        [snow, lilac, rose, blue] = [lit('#ffffff', 0.7), lit('#e2d2ff', 0.6), lit('#ffd3ef', 0.6), lit('#cfe6ff', 0.6)],
        cloud = kit.thing((o) => {
          for (const [c, x, y, z, w, h, d] of [
            [snow, 0, 0, 0, 1.35, 0.4, 0.85], [lilac, -1.15, -0.06, 0.05, 0.75, 0.36, 0.62], [blue, 1.2, -0.05, 0, 0.78, 0.38, 0.64], [snow, -0.6, -0.1, 0.5, 0.62, 0.34, 0.46], [rose, 0.55, -0.12, 0.5, 0.66, 0.33, 0.46],
            [rose, -0.75, 0.12, -0.5, 0.6, 0.46, 0.42], [snow, 0.1, 0.18, -0.62, 0.62, 0.5, 0.4], [lilac, 0.95, 0.14, -0.5, 0.58, 0.44, 0.42], [snow, -1.8, -0.1, 0.12, 0.4, 0.24, 0.36], [lilac, 1.9, -0.1, 0.1, 0.42, 0.25, 0.36], [blue, -0.1, -0.24, 0.42, 0.95, 0.26, 0.4],
          ])
            oval(o, c, x, y, z, w, h, d, 16);
        }),
        born = kit.motes(Array.from({ length: 64 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 64); return [1.9 * r * Math.cos(a), 0.95 + 0.4 * r * Math.sin(a * 1.7), 0.8 * r * Math.sin(a)]; }), { colors: ['#ffffff', '#d9c8ff', '#ffc9ec', '#bfe4ff'], size: 0.42, from: (f, p) => [p[0] * 2.6, p[1] + 2.4 * Math.sin(f * 40), p[2] * 2.4], burst: 1.6, heart: [0, 0.8, 0] }),
        halo = kit.disc(2.7, ['#ffffff', '#b79cff', '#8fc4ff'], { face: [0, 0.2, 1], core: 0, edge: 1 }),
        shade = kit.disc(1.9, ['#7a5cd0', '#8f74e0'], { core: 0, edge: 1 }),
        hearts = kit.spray(5, { shape: 'heart', colors: ['#ff6fc4', '#ffa9de'], size: 0.22, spread: [0.3, 0.05, 0.1], dir: [0, 1.5, 0.1], scatter: [0.5, 0.3, 0.1], wobble: 0.16, rate: 0.42, grow: [0.5, 1.1] }),
        // What does a cat dream of? The bubbles lead up to it.
        fish = kit.stroke(curve(64, (f) => { const a = f * tau; return [0.62 * (Math.cos(a) - Math.sin(a) ** 2 / 1.414), 0.78 * Math.cos(a) * Math.sin(a), 0]; }), { width: 0.075, colors: ['#ff8a2b', '#ffc83a', '#ff6fb8', '#ff8a2b'], core: 0.55, edge: 0.5, taper: 0, soft: 0, tip: 14 }),
        eye = kit.disc(0.09, ['#ffffff', '#ff8a2b'], { face: [0, 0, 1], core: 1, order: 5 }),
        bubbles = [0, 1, 2, 3].map((i) => kit.ring(['#ffffff', '#bfe6ff', '#ffd0f2'], { face: [0, 0, 1], width: i > 2 ? 0.05 : 0.09, core: 0.7, n: 40 })),
        sea = kit.disc(1.35, ['#c8f0ff', '#7f8cff'], { face: [0, 0, 1], core: 0, edge: 0.5, order: 2 }),
        splash = kit.motes(place(figures.circle, 1.0, [0, 0, 0], { n: 40 }), { colors: ['#ffffff', '#8fdcff', '#ffc83a', '#ff9ad6'], size: 0.32, burst: 1.3 }),
        purr = [0, 1].map((i) => kit.ring(i ? ['#ffb3e6', '#ffffff'] : ['#ffffff', '#a9d8ff'], { width: 0.05, n: 72 })),
        drops = kit.motes(Array.from({ length: 60 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 60); return [1.9 * r * Math.cos(a), 0.95 + 0.4 * r * Math.sin(a * 1.7), 0.8 * r * Math.sin(a)]; }), { colors: ['#ffffff', '#c9b4ff', '#ffb8e8', '#a4d8ff'], size: 0.4, burst: 1.9, heart: [0, 0.5, 0], seed: 3 }),
        land = kit.ring(['#ffffff', '#c9b4ff'], { width: 0.12 });
      const way = track([[1.15, 2.7, 0, 0.3], [1.55, 1.3, 2.35, 0.2], [1.9, 0.05, 0, 0]]),
        upright = kit.vec(0, 1, 0);
      return {
        lead(s) {
          const down = step(s, 8.85, 9.5),
            on = s < 8.85 ? top(s) : top(8.85) * (1 - ease((s - 8.85) / 0.65) ** 1.6) + 0.75 * arc(s, 8.85, 9.5);
          if (s < 1.9) { const [x, y, z] = way(s), k = ease((s - 1.15) / 0.75); return { x, y: y + top(1.9) * k, z, heading: kit.front, free: true, walk: 0 }; }
          return { x: 0.05 - 2.05 * down, y: Math.max(0, on), z: 0.9 * down, heading: kit.front - tau * ease((s - 2.35) / 1.15), rest: nap(s) > 0.01 ? 'sleep' : undefined, deep: nap(s), free: true, walk: 0 };
        },
        act: (s) => ({
          nod: -0.2 * span(s, 0.2, 0.5, 1.0, 1.2) + 0.2 * span(s, 0.75, 0.95, 1.1, 1.25) + 0.25 * arc(s, 2.0, 2.5) - 0.2 * arc(s, 7.35, 8.3),
          look: -0.35 * span(s, 0.2, 0.5, 1.0, 1.3),
          // Hips up and a wiggle, before she jumps.
          lean: 0.16 * span(s, 0.65, 0.85, 1.1, 1.2) + 0.34 * span(s, 7.4, 7.75, 8.2, 8.6),
          roll: 0.09 * Math.sin(s * 26) * span(s, 0.7, 0.85, 1.05, 1.15),
          wag: 1.0 * span(s, 0.6, 0.8, 1.1, 1.2) + 0.7 * span(s, 9.7, 9.9, 10.5, 10.9),
          squash: 0.12 * arc(s, 0.95, 1.2) + 0.14 * arc(s, 1.86, 2.2) + 0.012 * Math.sin(s * 40) * span(s, 4.6, 5, 6.4, 6.8) + 0.12 * arc(s, 9.42, 9.75),
          spread: 0.7 * span(s, 1.15, 1.35, 1.8, 2.2) + 0.75 * span(s, 8.85, 9.05, 9.4, 9.9),
          flutter: 0.3 * arc(s, 1.2, 1.9) + 0.3 * arc(s, 8.85, 9.5),
          joy: span(s, 7.5, 7.6, 8.25, 8.4) + span(s, 9.75, 9.85, 10.5, 10.7),
        }),
        dress(s, k) {
          pace(kit, s * 9, 0.7 * k * span(s, 2.35, 2.5, 3.3, 3.5));
          lips(k * 0.75 * span(s, 7.5, 7.75, 8.05, 8.3));
          const curl = k * nap(s),
            long = k * span(s, 7.4, 7.75, 8.2, 8.6);
          // The tail lies down and comes round to her nose. In the stretch her
          // paws go far ahead.
          parts.tail.rotateX(1.5 * curl);
          parts.tail.rotateOnWorldAxis(upright, -1.35 * curl);
          for (const { leg, d } of parts.legs) leg.rotation.z += (d < 0 ? -0.95 : 0.3) * long;
          ears(kit, 0.25 * curl + 0.3 * long, 0.25 * curl + 0.3 * long, -0.2 * curl);
        },
        light(s, k) {
          const here = span(s, 0.65, 1.2, 9.1, 9.5),
            y = rise(s) + dip(s),
            soft = arc(s, 1.85, 2.35) + 0.7 * arc(s, 8.85, 9.15),
            hum = 0.012 * Math.sin(s * 40) * span(s, 4.6, 5, 6.4, 6.8);
          cloud.position.set(0, y, 0);
          cloud.scale.set(1 + 0.1 * soft + hum, (0.35 + 0.65 * step(s, 0.65, 1.3)) * (1 - 0.3 * soft - hum), 1 + 0.12 * soft);
          cloud.fade(k * here * 0.94);
          born.set(k * (1 - step(s, 1.2, 1.7)), clamp((s - 0.05) / 1.1, 0, 1));
          halo.mesh.position.set(0, y, -0.55);
          halo.set(0.62 * k * here);
          shade.mesh.position.y = 0.04;
          shade.set(0.5 * k * here);
          hearts.mesh.position.set(-0.7, y + 1.5, 0.5);
          hearts.set(s - 4.6, k * span(s, 4.7, 5.0, 6.5, 6.9));
          const dream = span(s, 4.7, 5.1, 6.7, 6.85),
            [dx, dy] = [0.35, y + 3.35 + 0.06 * Math.sin(s * 2)];
          bubbles.forEach((ring, i) => ring.set(k * 0.95 * span(s, 4.3 + 0.17 * i, 4.5 + 0.17 * i, 6.68, 6.8), [0.09, 0.15, 0.23, 1.32 * ease((s - 4.8) / 0.4)][i], [-1.0, -0.86, -0.6, dx][i], y + [1.75, 2.02, 2.33, 0][i] + (i > 2 ? dy - y : 0.03 * Math.sin(s * 3 + i)), -0.2));
          sea.mesh.position.set(dx, dy, -0.25);
          sea.set(k * 0.6 * dream);
          // It swims to and fro, and turns round at the end of its sea.
          const swim = Math.sin((s - 4.9) * 2.6);
          fish.mesh.position.set(dx + 0.42 * swim, dy + 0.12 * Math.sin(s * 4.1), -0.15);
          fish.mesh.scale.set(clamp(Math.cos((s - 4.9) * 2.6) * 4, -1, 1) || 1, 1 + 0.12 * Math.sin(s * 13), 1);
          fish.mesh.rotation.z = 0.12 * Math.sin(s * 6.5);
          fish.set(k * dream, 0, clamp((s - 4.95) / 0.45, 0, 1));
          eye.mesh.position.set(fish.mesh.position.x + 0.3 * fish.mesh.scale.x, fish.mesh.position.y + 0.06, -0.14);
          eye.set(k * span(s, 5.25, 5.4, 6.7, 6.8));
          splash.mesh.position.set(dx, dy, -0.2);
          splash.set(s > 6.72 ? k : 0, 1, clamp((s - 6.72) / 0.9, 0, 1));
          purr.forEach((ring, i) => {
            const u = (s * 0.8 + i / 2) % 1;
            ring.set(k * 0.8 * Math.sin(u * pi) * span(s, 4.6, 5, 6.4, 6.8), 1.5 + 1.5 * u, 0, y - 0.05);
            ring.mesh.scale.z *= 0.6;
          });
          drops.mesh.position.y = rise(9.3) - 0.95;
          drops.set(s > 9.1 ? k : 0, 1, clamp((s - 9.1) / 1.5, 0, 1));
          const u = clamp((s - 9.46) / 0.7, 0, 1);
          land.set(k * (u > 0 ? 1 - u : 0), 0.4 + 1.3 * u, -2, 0.1, 0.9);
        },
        view: (s) => ({ x: mix(0.7, -0.2, step(s, 1.2, 2.2)), y: mix(2.1, 3.0, span(s, 3.4, 4.8, 7.4, 9)), wide: 8.2, high: mix(7.2, 8.2, nap(s)), tilt: 0.32 }),
      };
    },
  },

  // Three hoops, one after another: a leap through the first, a somersault
  // through the second, a spin with her legs drawn in through the third. She
  // lands on a star that is there for her bow and for nothing else.
  33: {
    seconds: 9.4,
    still: 6.3,
    room: 3.4,
    from: [3.7, 0],
    friend: 1,
    hush: [[1.5, 0.8, 'wind'], [2.35, 0.9, 'whirl'], [3.3, 0.9, 'whirl']],
    tune: [[0.3, 0, 0.9, 0.35], [0.6, 4, 0.9, 0.35], [0.9, 7, 0.9, 0.38], [2.0, 12, 1.2, 0.5], [2.95, 16, 1.2, 0.5], [3.85, 19, 1.3, 0.52], [4.6, 7, 1.4, 0.4], [6.2, 12, 0.7, 0.4], [6.4, 16, 0.7, 0.4], [6.6, 19, 0.7, 0.42], [6.8, 24, 1.9, 0.5]],
    stage(kit) {
      const { parts } = kit,
        through = [2.0, 2.95, 3.85],
        landed = 4.55,
        gone = 7.4,
        heart = 1.25,
        seat = 0.62,
        way = track([[1.5, 3.7, 0, 0], [2.0, 2.15, 1.35, 0.1], [2.45, 0.95, 1.55, 0.2], [2.95, -0.35, 2.5, 0.1], [3.4, -1.55, 2.2, 0.15], [3.85, -2.6, 1.55, 0.3], [landed, -3.8, seat, 0.5]]),
        // The star gives a little, and at the end it sets her down on the grass.
        dip = (s) => -0.24 * arc(s, landed - 0.03, landed + 0.4) + 0.1 * arc(s, landed + 0.4, landed + 0.75) + 0.04 * Math.sin(s * 2.4) * span(s, 5.2, 5.6, 6.8, 7.2),
        stand = (s) => (seat + dip(s)) * (1 - step(s, gone - 0.25, gone + 0.45)),
        looks = [
          [['#ff5fc0', '#ffb02e', '#ff5fc0', '#a86bff', '#ff5fc0'], 0.12],
          [['#2fb5ff', '#6fe9d8', '#2fb5ff', '#7f6bff', '#2fb5ff'], 0.12],
          [['#ffb02e', '#fff0a8', '#ff8a4c', '#ff5fc0', '#ffb02e'], 0.12],
        ],
        hoops = through.map((t, i) => {
          const [x, y, z] = way(t),
            ring = kit.ring(looks[i][0], { face: [0, 0, 1], width: looks[i][1], n: 72, core: 0.5, edge: 0.45, shimmer: 0.25 }),
            film = kit.disc(0.96, [['#ffd0f0', '#c8f2ff', '#fff0b8'][i], ['#ff9ee0', '#8fd0ff', '#ffc870'][i]], { face: [0, 0, 1], core: 0, edge: 1, order: 2 }),
            burst = kit.motes(place(figures.circle, 1.55, [0, 0, 0], { n: 30 }).map(([a, b]) => [a * 0.42, b, a * 0.9]), { heart: [0, 0, 0], burst: 0.9, size: 0.26, seed: i + 3, colors: looks[i][0], from: (f) => [0.42 * 1.55 * Math.sin(f * tau), 1.55 * Math.cos(f * tau), 1.4 * Math.sin(f * tau)] });
          return { ring, film, burst, x, y: y + heart, z };
        }),
        stage = star(kit, 1.55),
        floor = kit.disc(2.1, ['#fff0b0', '#ffb84a'], { core: 0.2, order: 2 }),
        // At last all three stand behind her, one inside the other.
        final = kit.motes(looks.flatMap(([colors], i) => place(figures.circle, 1.7 + 0.42 * i, [0, 0, 0], { n: 26 }).map(([x, y]) => [x, y, 0, colors[(i + 1) % 3]])), { heart: [0, 0, -0.4], burst: 1.6, size: 0.3, seed: 9, from: (f, p) => p.slice(0, 3) }),
        drops = kit.motes(Array.from({ length: 56 }, (_, i) => { const [a, b] = figures.star((i * 0.618034) % 1); const r = 1.5 * Math.sqrt(((i * 7) % 56) / 56 + 0.02); return [a * r, 0, b * r]; }), { heart: [0, -0.4, 0], burst: 1.5, size: 0.3, colors: ['#ffc83a', '#ffffff', '#ff8fdc', '#6fd8ff', '#a98bff'], from: (f, p) => p.slice(0, 3) }),
        trail = kit.trail((u) => { const [x, y, z] = way(u + 1.5); return [x + 0.5, y + heart, z]; }, 3.05, { width: 0.13, colors: ['#ff5fc0', '#2fb5ff', '#ffb02e'], core: 0.45, edge: 0.6, soft: 0.3 }),
        flip = (s) => -tau * ease((s - 2.45) / 1.0),
        spin = (s) => tau * ease((s - 3.4) / 0.95),
        // She shows herself to the left and to the right, one paw up.
        bow = (s) => span(s, 6.1, 6.45, 6.85, 7.2);
      return {
        lead(s) {
          const [x, y, z] = way(s);
          return { x, y: s > landed ? stand(s) : y, z, along: s > 1.55 && s < landed - 0.25, fly: s > 1.6 && s < landed - 0.15, walk: 0, free: false };
        },
        act(s) {
          const air = span(s, 1.55, 1.8, landed - 0.3, landed),
            [climb] = slant(way, clamp(s, 1.6, landed - 0.1));
          return {
            squash: 0.16 * arc(s, 0.95, 1.6) + 0.15 * arc(s, landed - 0.05, landed + 0.4) + 0.1 * bow(s) + 0.1 * arc(s, gone + 0.35, gone + 0.8),
            lean: -0.5 * climb * air * (1 - span(s, 2.35, 2.5, 3.4, 3.55)) + 0.26 * bow(s),
            nod: -0.2 * span(s, 0.3, 0.6, 1.2, 1.5) + 0.35 * bow(s) - 0.2 * span(s, 5, 5.3, 5.8, 6.1),
            look: 0.3 * Math.sin((s - 4.9) * 3.2) * span(s, 5, 5.2, 5.9, 6.1),
            tilt: 0.16 * span(s, 5, 5.3, 5.9, 6.2),
            raise: 0.85 * span(s, 4.95, 5.25, 6.0, 6.25),
            spread: 0.75 * span(s, 4.7, 5.0, 5.9, 6.4) + 0.4 * bow(s) + 0.5 * span(s, 7.5, 7.8, 8.6, 9.1),
            wag: 0.5 * span(s, 1, 1.2, 1.4, 1.6) + 0.6 * span(s, 8.1, 8.4, 8.9, 9.3),
            joy: span(s, 5.0, 5.1, 6.0, 6.15) + span(s, 8.15, 8.3, 8.9, 9.1),
          };
        },
        dress(s, k) {
          const tuckIn = span(s, 3.3, 3.55, 4.1, 4.4),
            reach = span(s, 1.6, 1.85, 2.2, 2.45),
            ball = span(s, 2.45, 2.7, 3.2, 3.45);
          kit.turn('z', flip(s) % tau);
          kit.turn('x', spin(s) % tau);
          for (const { leg, d } of parts.legs) {
            // Stretched out in the leap, drawn in for the turns.
            leg.rotation.z += k * d * (0.95 * reach - 0.75 * (ball + tuckIn));
            leg.scale.y *= 1 - 0.35 * k * (0.6 * ball + tuckIn);
          }
          // Her wings are laid back wherever she passes.
          const slim = k * through.reduce((most, t) => Math.max(most, span(s, t - 0.38, t - 0.14, t + 0.16, t + 0.4)), 0);
          for (const { joint, d } of parts.wings) joint.rotation.z = mix(joint.rotation.z, d < 0 ? -1.95 : -0.7, slim);
          parts.tail.rotation.z += k * (0.5 * ball - 0.35 * reach);
          ears(kit, -0.1 * k * tuckIn, 0.1 * k * tuckIn, 0.25 * k * (reach + tuckIn));
        },
        light(s, k) {
          hoops.forEach(({ ring, film, burst, x, y, z }, i) => {
            const t = through[i],
              open = step(s, 0.3 + 0.3 * i, 0.95 + 0.3 * i),
              hit = s > t ? Math.exp((t - s) * 2.6) : 0,
              // It rings after her and turns over, and flies to the star.
              home = step(s, 5.35 + 0.16 * i, 6.15 + 0.12 * i),
              r = mix(1.55 * (open + 0.12 * Math.sin(open * pi)) * (1 + 0.12 * hit * Math.sin((s - t) * 19)), 1.7 + 0.42 * i, home),
              power = k * open * (1 - step(s, 6.8, 6.95)),
              at = [mix(x, -3.8, home), mix(y, 2.5, home) + 0.8 * Math.sin(home * pi), mix(z, -0.7, home)];
            for (const { mesh } of [ring, film]) mesh.rotation.y = mix(1.13 + 0.55 * hit * Math.sin((s - t) * 9) + (i === 1 ? 1 : -1) * pi * step(s, t + 0.02, t + 1.3), i === 1 ? tau : 0, home);
            ring.set(power, r, ...at);
            film.mesh.position.set(...at);
            film.mesh.scale.setScalar(Math.max(0.01, r));
            film.set(power * 0.4 * (1 - home) * (s < t ? 1 : 0.35 + 0.65 * hit));
            burst.mesh.position.set(x, y, z);
            burst.set(k * Number(s > t), 1, clamp((s - t) / 1.0, 0, 1));
          });
          final.mesh.position.set(-3.8, 2.5, -0.7);
          final.set(k * Number(s > 6.8), 1, clamp((s - 6.8) / 1.5, 0, 1));
          const y = 0.03 + stand(s),
            grown = step(s, 3.7, 4.4),
            left = 1 - step(s, gone - 0.45, gone - 0.05);
          const wide = Math.max(0.01, grown * (1 + 0.16 * arc(s, landed, landed + 0.5)));
          stage.position.set(-3.8, y - 0.16, 0.5);
          stage.rotation.set(-pi / 2, 0, 0.35 * (s - 4) * grown);
          stage.scale.set(wide, wide, 0.42 * wide);
          stage.fade(k * grown * left);
          floor.mesh.position.set(-3.8, 0.05, 0.5);
          floor.set(k * 0.7 * grown * left);
          drops.mesh.position.set(-3.8, Math.max(0.12, y), 0.5);
          drops.set(k * Number(s > gone - 0.4), 1, clamp((s - gone + 0.4) / 1.5, 0, 1));
          trail.set(k * 0.85 * span(s, 1.6, 1.8, landed, landed + 0.6), s - 1.5, 0.75);
        },
        view: (s) => ({ x: mix(0.4, -3.4, step(s, 3.2, 5.0)), y: mix(2.6, 2.35, step(s, 4, 5.4)), z: 0.2, wide: mix(10.4, 8.4, step(s, 3.9, 5.2)), high: mix(9.5, 8.4, step(s, 4, 5.2)), tilt: 0.28 }),
      };
    },
  },

  // A path of stars that nobody sees until she steps on it: every paw plays a
  // note of its own. She dances along, jumps two chords, rolls over, and plays
  // the scale up into the air with all four paws.
  35: {
    seconds: 10.8,
    still: 5.3,
    room: 2.8,
    from: [2.5, -0.5],
    stage(kit) {
      const { parts } = kit,
        hues = [['#ff4f8f', '#ffd0e4'], ['#ff8a2b', '#ffe2b0'], ['#ffc21f', '#fff6b8'], ['#2fc48a', '#d0ffe4'], ['#1fa8f0', '#c8f0ff'], ['#5f6bff', '#d4d8ff'], ['#a85fff', '#ecd4ff'], ['#ff6fd0', '#ffe0f6']],
        way = track([[1.35, 2.5, 0, -0.5], [4.55, -1.6, 0, -0.45]]),
        // Which paw steps when: fore and hind, near and far.
        order = [[-1, -1], [1, 1], [-1, 1], [1, -1]],
        paw = (d, phase) => [d * 0.74 - 0.04, -phase * 0.36],
        lands = [5.15, 5.75],
        // Down on her back, a while of playing, and over to the other side.
        roll = line([6.3, 0, 6.85, 0.61, 8.2, 0.65, 8.65, 1]),
        [rx, rz] = [2.5, 1.25],
        lies = [-1.6 + rx * 0.56, -0.45 + rz * 0.56],
        scale = [0, 2, 4, 5, 7, 9, 11, 12],
        keys = [
          ...[0.85, 1.65, 2.05, 2.45, 2.85, 3.25, 3.65, 4.05, 4.45].map((t, i) => { const [d, phase] = order[i % 4], [x, , z] = way(t), [a, b] = paw(d, phase); return { t, d, phase, x: x + a - (i ? 0.12 : 0.1), z: z + b, tone: [7, 4, 7, 9, 7, 12, 11, 9, 7][i] }; }),
          ...lands.flatMap((t, i) => order.map(([d, phase], j) => { const [a, b] = paw(d, phase); return { t: t + 0.02 * j, x: -1.6 + a * 1.1, z: -0.45 + b * 1.3, tone: [[0, 7, 12, 4], [5, 9, 12, 17]][i][j], chord: true }; })),
          ...scale.map((tone, i) => { const a = pi * (0.93 - 0.86 * (i / 7)); return { t: 6.85 + 0.17 * i, x: lies[0] + 1.25 + 1.55 * Math.cos(a), y: 1.4 + 1.3 * Math.sin(a), z: lies[1] + 0.5, tone: tone + 7, air: true }; }),
          { t: 9.35, d: -1, phase: -1, x: 0.12, z: 1.32, tone: 24, last: true },
        ],
        pool = hues.map((colors) => ({ star: spark(kit, 0.66, colors), ring: kit.ring([colors[0], colors[1]], { width: 0.11, n: 40 }), beam: kit.stroke(curve(8, (f) => [0, 0.05 + 1.5 * f, 0]), { width: (f) => 0.42 - 0.24 * f, colors: [colors[0], colors[1]], core: 0.1, edge: 1, taper: 0, tip: 1000 }) })),
        hint = kit.motes(keys.filter(({ air }) => !air).map(({ x, z }, i) => [x, 0.1, z, hues[i % 8][1]]), { size: 0.26, burst: 1.3, heart: [0, -0.6, 0], from: (f, p) => p.slice(0, 3) }),
        notes = kit.spray(18, { shape: 'note', colors: hues.map(([c]) => c), size: 0.34, spread: [2.3, 0.2, 0.5], dir: [0, 1.9, 0], scatter: [0.4, 0.4, 0.2], wobble: 0.14, rate: 0.5, grow: [0.5, 1.1] }),
        climb = kit.spray(16, { shape: 'note', colors: hues.map(([c]) => c), size: 0.36, spread: [1.0, 0.2, 0.4], dir: [0.4, 2.6, 0], scatter: [0.9, 0.5, 0.3], wobble: 0.14, rate: 0.5, once: true, grow: [0.6, 1.1] }),
        press = (s, d, phase) => keys.reduce((sum, q) => sum + (q.d === d && q.phase === phase ? arc(s, q.t - 0.34, q.t + 0.02) : 0), 0),
        lie = (s) => span(s, 5.95, 6.35, 8.35, 8.8),
        over = (s) => tau * roll(s),
        hop = (s) => 0.55 * arc(s, 4.75, lands[0]) + 0.7 * arc(s, 5.3, lands[1]);
      return {
        tune: keys.map(({ t, tone, chord }) => [t, tone, chord ? 1.2 : 0.8, chord ? 0.32 : 0.42]).sort((a, b) => a[0] - b[0]),
        lead(s) {
          const [x, , z] = way(s),
            f = roll(s);
          return { x: x + rx * f, y: hop(s), z: z + rz * f, heading: kit.front + 0.5 * step(s, 5.35, 6.0) - 0.5 * step(s, 8.5, 9.1), walk: 0, air: clamp(hop(s) * 1.6, 0, 1), free: false };
        },
        act(s) {
          const on = keys.reduce((sum, { t, chord, d }) => sum + (d ? arc(s, t - 0.02, t + 0.3) : chord ? 0.4 * arc(s, t - 0.02, t + 0.3) : 0), 0),
            wow = span(s, 0.9, 1.05, 1.3, 1.6),
            end = span(s, 9.4, 9.55, 10.3, 10.7);
          return {
            squash: 0.05 * on + 0.1 * arc(s, 4.55, 4.85) + 0.1 * lie(s),
            nod: 0.4 * span(s, 0.2, 0.5, 0.85, 1.0) - 0.15 * wow + 0.16 * Math.sin((s - 1.65) * (pi / 0.4)) * span(s, 1.5, 1.7, 4.4, 4.6) + 0.3 * span(s, 8.9, 9.15, 9.35, 9.55) - 0.12 * end,
            tilt: 0.22 * wow + 0.13 * Math.sin((s - 1.65) * (pi / 0.8)) * span(s, 1.5, 1.7, 4.4, 4.6) + 0.2 * end,
            look: 0.22 * Math.sin((s - 1.65) * (pi / 0.8)) * span(s, 1.5, 1.8, 4.4, 4.6),
            spread: 0.25 * wow + 0.5 * arc(s, 4.7, 5.3) + 0.6 * arc(s, 5.3, 5.95) + 0.45 * end,
            wag: 0.7 * span(s, 1.5, 1.8, 5.9, 6.1) + 0.7 * end,
            joy: span(s, 2.4, 2.5, 3.6, 3.7) + span(s, 5.2, 5.3, 6.0, 6.1) + span(s, 6.55, 6.65, 8.3, 8.4) + end,
          };
        },
        dress(s, k) {
          // Each paw is lifted high and set down with care.
          for (const { leg, d, phase } of parts.legs) {
            const up = press(s, d, phase);
            leg.rotation.x *= 1 - k * span(s, 1.3, 1.6, 4.5, 4.7);
            leg.rotation.z -= k * 0.85 * up;
            leg.scale.y *= 1 - 0.22 * k * up;
          }
          const down = k * lie(s);
          kit.turn('x', over(s) % tau, 0, 0.6, 0);
          if (down > 0) {
            parts.body.position.y -= 0.26 * down;
            // She looks at us over her shoulder while she plays.
            parts.neck.quaternion.premultiply(kit.spin('x', 1.15 * k * span(s, 6.45, 6.85, 8.2, 8.5)));
            for (const { leg, d, phase } of parts.legs) {
              leg.rotation.z += down * (-0.35 * d + 0.42 * Math.sin((s - 6.85) * (pi / 0.17) * 0.5 + phase * 1.3 + d));
              leg.scale.y *= 1 - 0.12 * down;
            }
            // Her wings are folded small, so that nothing is in her way.
            for (const { joint, d } of parts.wings) {
              joint.rotation.z = mix(joint.rotation.z, d < 0 ? -1.95 : -0.7, down);
              joint.scale.multiplyScalar(1 - 0.5 * down);
            }
          }
          ears(kit, -0.12 * down, 0.12 * down, 0);
          return down;
        },
        light(s, k) {
          // The youngest eight that were touched.
          const played = keys.filter(({ t }) => s >= t).length;
          pool.forEach(({ star: own, ring, beam }, i) => {
            const n = played - 1 - ((((played - 1 - i) % 8) + 8) % 8),
              q = keys[n];
            if (!q) return [own, ring, beam].forEach((m) => m.set(0, 0));
            const u = s - q.t,
              hold = q.last ? 1.2 : 0.7,
              left = Math.min(1, u * 14) * (1 - step(u, hold * 0.6, hold * 1.7)),
              size = (q.last ? 1.5 : q.chord ? 1.15 : 1) * (1 + 0.45 * Math.exp(-u * 7) * Math.sin(u * 22 + 1.2));
            // On the ground, or up in the air for the paws of one who lies on her back.
            own.mesh.position.set(q.x, (q.y ?? 0.06) + 0.004 * i, q.z);
            own.mesh.rotation.set(q.air ? 1.15 : 0, q.air ? 0 : 0.3 + 0.35 * u, q.air ? 0.3 + 0.35 * u : 0, 'XZY');
            own.mesh.scale.setScalar(size);
            own.set(k * left);
            ring.set(k * Math.max(0, 1 - u / 0.7) * Number(!q.air), 0.35 + (q.last ? 2.6 : 0.95) * clamp(u / 0.7, 0, 1) ** 0.6, q.x, 0.07, q.z);
            beam.mesh.position.set(q.x, 0, q.z);
            beam.mesh.scale.set(size, 0.6 + 0.6 * clamp(u * 5, 0, 1), 1);
            beam.set(k * 0.62 * Math.min(1, u * 16) * (1 - step(u, 0.12, 0.75)) * Number(!q.air));
          });
          hint.set(k * (0.75 + 0.25 * Math.sin(s * 5)) * span(s, 0.1, 0.8, 10.1, 10.8), clamp((s - 0.1) / 1.2, 0, 1), clamp((s - 9.4) / 1.4, 0, 1));
          notes.mesh.position.set(0.3, 1.6, -0.6);
          notes.set(s, k * span(s, 1.6, 2.0, 5.6, 6.2));
          climb.mesh.position.set(lies[0] + 1.0, 2.6, lies[1] - 0.5);
          climb.set(s - 6.9, k * Number(s > 6.9));
        },
        view(s) { const low = span(s, 6.0, 6.9, 8.4, 9.4); return { x: mix(0.35, 0.0, step(s, 5, 7)), y: 1.95 - 0.35 * low, z: mix(0, 0.5, step(s, 6, 7.4)), wide: 8.6 - 1.0 * low, high: 8 - 0.8 * low, tilt: 0.46 }; },
      };
    },
  },

  // She glides over the lagoon so low that her front paws touch the water, left
  // and right in turn, and every touch rings. One high leap, wings folded, and
  // she sits on the shore as only a cat can sit.
  37: {
    seconds: 11.2,
    still: 4.95,
    room: 2.4,
    friend: -1,
    site: ({ ids }) => (ids.has('lagoon') ? { x: 9.5, z: 10.2 } : null),
    hush: [[1.5, 4.6, 'water']],
    stage(kit) {
      const { parts, vec } = kit,
        water = 0.09,
        boat = kit.there && kit.land.spots.find((q) => q.ride && q.id === 'raft'),
        // Elsewhere she dances over a pool of light.
        light = kit.there ? null : kit.disc(1, ['#bff4ff', '#5f9bff'], { core: 0.1, edge: 0.3 }),
        pool = { x: kit.g.position.x - kit.land.x + 3.8, z: kit.g.position.z + 0.8, rx: 2.8, rz: 1.62, y: water - 0.02 },
        self = kit.double('#7f8fff', '#d8ecff', { pool }),
        // To the right along the far shore, round, and back along the near one.
        way = track([[1.15, 0, 0, 0], [1.55, 0.95, 0.95, -0.25], [2.05, 2.1, 0.62, -0.15], [2.75, 4.0, 0.58, -0.1], [3.35, 5.5, 0.66, 0.35], [3.75, 6.0, 0.8, 1.05], [4.2, 5.3, 0.66, 1.65], [4.8, 3.9, 0.58, 1.75], [5.6, 2.2, 0.6, 1.65], [6.1, 1.35, 0.95, 1.35], [6.75, 0.55, 3.05, 0.65], [7.5, 0, 0, 0.1]]),
        landed = 7.5,
        // When which of her front paws touches the water, and what it sounds like.
        touches = [[1.95, -1, 7], [2.35, 1, 9], [2.75, -1, 12], [3.15, 1, 14], [4.3, -1, 16], [4.7, 1, 14], [5.1, -1, 12], [5.5, 1, 19]],
        colors = [['#ffffff', '#ff9ad8'], ['#ffffff', '#8fd8ff'], ['#ffffff', '#ffe08a'], ['#ffffff', '#b8a0ff']],
        marks = touches.map(([t, d], i) => {
          const [x, , z] = way(t),
            [a, , b] = way(t + 0.05),
            long = Math.hypot(a - x, b - z) || 1,
            // In front of her, under the paw.
            at = [x + (0.95 * (a - x)) / long - (0.3 * d * (b - z)) / long, z + (0.95 * (b - z)) / long + (0.3 * d * (a - x)) / long];
          return {
            t, d, at,
            rings: [0, 1].map((j) => kit.ring(j ? [colors[i % 4][1], '#ffffff'] : colors[i % 4], { width: 0.075 - 0.02 * j, core: 0.6, edge: 0.6, n: 40 })),
            star: kit.flower(6, { r0: 0.06, long: 0.62, wide: 0.2, colors: [colors[i % 4][1], '#ffffff'], curl: 0, tip: 1000 }),
            drops: kit.spray(9, { shape: 'drop', colors: ['#ffffff', '#8fdcff', colors[i % 4][1]], size: 0.11, dir: [0, 1.9, 0], scatter: [1.0, 0.7, 0.7], fall: 2.6, rate: 1.5, once: true, seed: i + 1 }),
          };
        }),
        notes = touches.map(([t], i) => { const [x, y, z] = way(t), q = kit.spray(2, { shape: 'note', colors: [colors[i % 4][1]], size: 0.34, dir: [0, 1.7, 0], scatter: [0.4, 0.3, 0.1], wobble: 0.12, rate: 0.55, once: true, grow: [0.6, 1.1], seed: i + 3 }); q.mesh.position.set(x, y + 2.2, z - 0.4); return { t, q }; }),
        wake = kit.trail((u) => { const [x, , z] = way(u + 1.6); return [x, water + 0.02, z]; }, 4.6, { width: 0.16, face: [0, 1, 0], colors: ['#ffffff', '#9fe4ff', '#d0b8ff'], core: 0.2, edge: 1, soft: 0.4, tip: 1000, order: 2 }),
        puff = kit.ring(['#ffffff', '#ffd76a', '#ffb0e0'], { width: 0.13 }),
        shine = kit.motes(curve(27, (f) => { const a = f * tau, r = 2.2 + 0.35 * (Math.round(f * 27) % 2); return [Math.cos(a) * r - 0.1, 1.5 + Math.sin(a) * r * 0.86, -0.4]; }), { heart: [0, 1.5, -0.4], burst: 0.9, size: 0.34, from: [0, 0.3, 0], colors: ['#ffd76a', '#ffffff', '#ff9ad8', '#9fd8ff'] }),
        nose = vec(0, 0, 0),
        over = (s) => span(s, 1.35, 1.7, 5.9, 6.2),
        sat = (s) => span(s, landed + 0.15, landed + 0.75, 10.0, 10.8);
      light?.mesh.scale.set(pool.rx, 1, pool.rz);
      light?.mesh.position.set(3.8, 0.05, 0.8);
      return {
        tune: [[0.4, 0, 0.9, 0.34], [0.75, 4, 0.9, 0.34], ...touches.map(([t, , tone], i) => [t, tone, 0.9, 0.4 + 0.01 * i]), [6.1, 12, 0.5, 0.36], [6.3, 16, 0.5, 0.36], [6.5, 19, 0.5, 0.38], [6.7, 24, 1.1, 0.4], [landed, 0, 1.6, 0.4], [8.35, 12, 1.8, 0.46], [8.41, 16, 1.8, 0.4], [8.47, 19, 1.8, 0.4]],
        lead(s) {
          const [x, y, z] = way(s),
            dip = marks.reduce((sum, { t }) => sum + arc(s, t - 0.2, t + 0.2), 0),
            up = s > 1.15 && s < landed;
          return { x, y: up ? y - 0.36 * dip * over(s) : 0, z, along: s > 1.25 && s < 6.35, fly: s > 1.2 && s < 6.6, air: up ? 1 : 0, walk: 0 };
        },
        act(s) {
          const flat = over(s),
            [, bank] = slant(way, clamp(s, 1.4, 6.2)),
            chic = sat(s);
          return {
            nod: 0.32 * flat - 0.25 * arc(s, 6.0, 6.9) + 0.05 * chic - 0.1 * span(s, 8.9, 9.2, 9.6, 9.9),
            look: 0.55 * span(s, 0.1, 0.4, 0.8, 1.1) * -1 + 0.22 * Math.sin((s - 1.95) * (pi / 0.4)) * flat,
            tilt: 0.12 * Math.sin((s - 1.95) * (pi / 0.4)) * flat + 0.14 * span(s, 8.9, 9.2, 9.6, 9.9),
            lean: 0.12 * flat - 0.35 * arc(s, 5.9, 6.8) + 0.3 * arc(s, 6.7, 7.5),
            roll: 0.35 * bank * flat,
            squash: 0.15 * arc(s, 0.75, 1.2) + 0.13 * arc(s, landed - 0.05, landed + 0.4),
            wag: 0.7 * span(s, 0.3, 0.5, 0.9, 1.1) + 0.35 * chic,
            shine: span(s, 1.6, 2.2, 9.8, 10.8),
            joy: span(s, 2.6, 2.7, 5.4, 5.6) + span(s, 8.3, 8.45, 9.7, 9.85),
          };
        },
        dress(s, k) {
          const flat = k * over(s),
            chic = k * sat(s),
            fold = k * span(s, 6.35, 6.75, 10.2, 11);
          for (const { leg, d, phase } of parts.legs) {
            if (d < 0) {
              // Paddling: the paw whose turn it is reaches down, the other waits.
              const mine = marks.reduce((most, q) => Math.max(most, q.d === phase ? 0 : arc(s, q.t - 0.26, q.t + 0.22)), 0);
              leg.rotation.x *= 1 - flat;
              leg.rotation.z -= flat * (0.35 + 0.75 * (1 - mine));
              leg.scale.y *= 1 - 0.3 * flat * (1 - mine);
            } else {
              leg.rotation.x *= 1 - flat;
              leg.rotation.z += flat * 1.05;
              leg.scale.y *= 1 - 0.12 * flat;
            }
          }
          // The perfect cat: chest up, wings folded, the tail round her paws.
          if (chic > 0) {
            sit(kit, chic, 0.06 * Math.sin(s * 2.4));
          }
          for (const { joint, d } of parts.wings) {
            joint.rotation.z = mix(joint.rotation.z, d < 0 ? -1.5 : -0.95, fold);
            joint.scale.multiplyScalar(1 - 0.32 * fold);
          }
          ears(kit, 0.1 * flat, -0.1 * flat, 0);
        },
        light(s, k) {
          if (boat?.ride && k > 0) {
            const away = span(s, 0, 1.3, 8.6, 10.6);
            boat.afloat = true;
            boat.ride.position.x = boat.x + 1.1 * away;
            boat.ride.position.z = boat.z - 1.65 * away;
          }
          const [x, , z] = way(s);
          light?.set(k * 0.8 * span(s, 0.4, 1.2, 9, 10));
          self.mirror(z + 0.1, 0.62, 1, 0.05 * Math.sin(s * 9));
          self.set(k * 0.85 * over(s));
          wake.set(k * 0.75 * over(s), s - 1.6, 0.9);
          for (const { t, at: [a, b], rings, star: flower, drops } of marks) {
            rings.forEach((ring, j) => { const u = clamp((s - t - 0.22 * j) / 1.5, 0, 1); ring.set(k * (u > 0 ? (1 - u) ** 0.8 : 0), 0.12 + 1.15 * u ** 0.7, a, water + 0.02, b); });
            const u = clamp((s - t) / 1.1, 0, 1);
            flower.mesh.position.set(a, water + 0.03, b);
            flower.mesh.rotation.y = 0.6 * u;
            flower.mesh.scale.setScalar(0.3 + 0.9 * u ** 0.6);
            flower.set(k * (u > 0 ? Math.sin(pi * u) ** 0.6 : 0));
            drops.mesh.position.set(a, water, b);
            drops.set(s - t, k * Number(s > t));
          }
          for (const { t, q } of notes) q.set(s - t, k * Number(s > t));
          const u = clamp((s - landed) / 1.0, 0, 1);
          puff.set(k * (u > 0 ? (1 - u) ** 0.8 : 0), 0.4 + 1.7 * u ** 0.6, 0, 0.1, 0.1);
          shine.set(k * Number(s > 8.2), clamp((s - 8.2) / 0.8, 0, 1), clamp((s - 9.7) / 1.2, 0, 1), 1 + 0.2 * Math.sin(s * 7));
        },
        view(s) {
          const out = span(s, 1.0, 2.0, 5.6, 7.4);
          return { x: mix(0.2, 3.1, out), y: mix(1.95, 1.5, out) + 0.8 * arc(s, 5.9, 7.6), z: mix(0.3, 0.7, out), wide: mix(7.8, 8.8, out), high: mix(8, 8.6, out), tilt: mix(0.38, 0.56, out) };
        },
      };
    },
  },
};
