import { batch, box, clamp, cone, diamond, flat, group, oval, pi, ring, tube, vec } from './shape.js';
import { calm } from './anatomy.js';
import { flower } from './garden.js';
import { ease } from './gestures.js';
import { routines } from './routines.js';

// Chapter One activities. Those of Chapter Two are rows in routines.js; both
// kinds run through the one engine below.
const duration = { sleep: Infinity, sit: Infinity, swim: Infinity, drink: 4.4, read: 4.65, pick: 4.3, water: 3.9 };
const white = '#fff3da',
  aqua = '#90eaff',
  gold = '#ffd579';

export function choice(s, egg) {
  if (s?.kind === 'drink' && egg) return 'stir';
  if (s?.kind === 'swim' && egg) return 'float';
  return s?.kind;
}

function bouquet(g, color, kind) {
  for (const d of [-1, 1, 0]) {
    const bloom = group(g, d * 0.055, 0, d === 0 ? 0.095 : 0);
    bloom.rotation.z = -d * 0.51;
    bloom.scale.setScalar(d === 0 ? 1.172 : 0.948);
    flower(bloom, color, kind);
  }
  for (const d of [-1, 1]) {
    oval(g, '#ed7999', d * 0.129, 0.241, 0.101, 0.164, 0.085, 0.049).rotation.z = d * 0.314;
    box(g, '#f8a2bb', d * 0.073, 0.092, 0.088, 0.078, 0.27, 0.036, 0.013).rotation.z = d * 0.24;
  }
  oval(g, gold, 0, 0.233, 0.139, 0.077, 0.077, 0.048);
  batch(g);
  return ({ actor, weight, age, height, reduced }) => {
    g.position.set(actor.x + 0.081, actor.y + height * 0.21, actor.z + 1.087);
    g.rotation.z = reduced ? 0 : Math.sin(age * 3) * 0.066;
    g.scale.setScalar(1.04 * weight);
  };
}
function watering(g) {
  const jug = group(g);
  cone(jug, '#62bfc6', 0, 0, 0, 0.245, 0.324, 0.491, 16);
  ring(jug, white, 0, 0.249, 0, 0.246, 0.035, 1, true);
  ring(jug, '#52a7b6', 0.31, 0.021, 0, 0.175, 0.041, 1.33);
  tube(jug, '#62bfc6', 0.062, [
    [-0.195, -0.09, 0],
    [-0.43, -0.046, 0],
    [-0.694, 0.291, 0],
  ]);
  cone(jug, gold, -0.698, 0.285, 0, 0.107, 0.061, 0.128).rotation.z = 0.733;
  diamond(jug, white, 0, 0, 0.305, 0.091, 0.104, 0.031);
  batch(jug);
  const drops = Array.from({ length: 12 }, () => oval(g, flat(aqua), 0, 0, 0, 0.044, 0.086, 0.041, 8));
  return ({ point, age, weight, reduced }) => {
    g.position.set(point.x, point.y, point.z);
    g.scale.setScalar(weight);
    jug.position.set(0.894, 1.722, 0.297);
    jug.rotation.z = 0.947 * ease(age * 2.45) + (reduced ? 0 : 0.058 * Math.sin(age * 4));
    drops.forEach((drop, i) => {
      const u = reduced ? i / 12 : (age * 1.573 + i / 12) % 1;
      drop.visible = age > 0.29;
      drop.position.set(
        0.252 - 0.531 * u + 0.207 * Math.sin(4.21 * i) * u,
        1.432 - u * u * 1.303,
        ((i % 4) - 1.5) * 0.122 * u + 0.297 * (1 - u * u),
      );
      drop.scale.set(0.044, 0.086, 0.041).multiplyScalar(0.52 + 0.563 * Math.sin(pi * u));
    });
  };
}
function juice(g) {
  const cup = group(g);
  cone(cup, '#ee925a', 0, 0, 0, 0.182, 0.135, 0.397, 18);
  ring(cup, '#ffebcc', 0, 0.197, 0, 0.183, 0.018, 1, true);
  cone(cup, '#ffd469', 0, 0.183, 0, 0.171, 0.171, 0.029, 18);
  ring(cup, '#ffbe80', 0.158, 0, 0, 0.098, 0.026, 1.29);
  diamond(cup, white, 0, 0, 0.168, 0.045, 0.071, 0.02);
  const straw = group(cup, 0, 0.161, 0, true);
  tube(straw, '#fdf2dd', 0.022, [
    [0, 0, 0],
    [0, 0.21, 0],
    [0.108, 0.266, 0],
  ]);
  batch(cup);
  const mouth = vec(0, 0, 0);
  return ({ point, age, weight, pet, reduced }) => {
    const up = pet.egg ? 0 : ease((age - 0.39) / 0.69) * ease((3.86 - age) / 0.65);
    g.position.copy(point);
    g.position.x += 0.042;
    g.position.y += 0.866;
    g.position.z += 0.234;
    if (up) {
      pet.mouth(mouth);
      mouth.x -= 0.105;
      mouth.y -= 0.419;
      mouth.z += 0.105;
      g.position.lerp(mouth, up);
    }
    straw.rotation.z = pet.egg && !reduced ? Math.sin(age * 8) * 0.36 : 0;
    cup.rotation.z = reduced ? 0 : up * 0.057 * Math.sin(age * 5);
    g.scale.setScalar(weight);
  };
}
function story(g) {
  for (const d of [-1, 1]) {
    const side = group(g);
    side.rotation.z = d * 0.292;
    box(side, '#915894', d * 0.218, 0, 0, 0.464, 0.067, 0.534, 0.02);
    box(side, white, d * 0.218, 0.04, 0, 0.412, 0.047, 0.484, 0.015);
    for (let i = 0; i < 3; i++) box(side, '#d7aaa4', d * 0.22, 0.071, i * 0.074 - 0.12, 0.263, 0.007, 0.014, 0);
  }
  batch(g);
  return ({ actor, age, weight, reduced }) => {
    g.position.set(actor.x, actor.y + 0.583, actor.z + 0.704);
    g.rotation.x = 0.75 + (reduced ? 0 : 0.064 * Math.sin(age * 2.74));
    g.scale.setScalar(weight);
  };
}
function dreams(g) {
  const marks = Array.from({ length: 3 }, () => {
    const mark = group(g);
    tube(
      mark,
      flat('#fff0b1'),
      0.022,
      [
        [-0.095, 0.112, 0],
        [0.102, 0.112, 0],
        [-0.096, -0.108, 0],
        [0.101, -0.108, 0],
      ],
      10,
    );
    return mark;
  });
  return ({ actor, age, weight, reduced }) => {
    g.position.set(actor.x - 0.487, actor.y + 1.248, actor.z);
    marks.forEach((mark, i) => {
      const u = reduced ? (i + 0.5) / 3 : (i / 3 + 0.36 * age) % 1;
      mark.position.set(-0.476 * u, u * 0.879, 0.119);
      mark.scale.setScalar(weight * (0.72 + u) * Math.sin(pi * u));
    });
  };
}
function ripples(g) {
  const arcs = Array.from({ length: 3 }, () => ring(g, flat('#e0ffff', 0.95), 0, 0, 0, 1, 0.022, 0.55, true));
  const drops = Array.from({ length: 10 }, () => oval(g, flat('#bdedff'), 0, 0, 0, 0.031, 0.064, 0.036, 8));
  return ({ point, age, weight, reduced }) => {
    g.position.copy(point);
    g.position.y += 0.234;
    arcs.forEach((r, i) => {
      const u = reduced ? (i + 1) / 3 : (i / 3 + age * 0.533) % 1;
      const size = weight * (0.364 + 0.722 * u);
      r.scale.set(size, size * 0.522, 1);
    });
    drops.forEach((d, i) => {
      const u = reduced ? 0.33 : (age * 1.4 + i * 0.171) % 1;
      d.position.set((i % 2 ? 1 : -1) * (0.42 + 0.48 * u), 0.295 * Math.sin(u * pi), 0.21 * Math.cos(i * 4));
      d.scale.set(0.031, 0.064, 0.036).multiplyScalar(weight * Math.sin(pi * u));
    });
  };
}

const makers = { pick: bouquet, read: story, drink: juice, sleep: dreams, swim: ripples, water: watering };
// A bed that has moved to a new room is not the bed she is lying in.
export const samePlace = (a, b) => (a.floor ?? 0) === (b.floor ?? 0) && Math.hypot(a.x - b.x, a.z - b.z) < 0.3;
// The remainder of a turn, so that nobody unwinds when a dance ends.
const wrap = (a) => a - 2 * pi * Math.round(a / (2 * pi));

// Visual props are transient. Only actual spots from the gated scene can
// start an activity. Reuse meshes within that scene, never store any reward.
// `camera` carries the lens of the observation deck, `play` and `hush` are
// sounds, `wear` dresses the companion and `finish` hears how it ended.
export function activities(scene, pet, reduced, { space = false, camera, play = () => {}, hush = () => {}, wear = () => {}, finish = () => {} } = {}) {
  const cache = new Map(),
    mouth = vec(0, 0, 0),
    crown = vec(0, 0, 0);
  let active = null;
  // Ends the activity. Someone who gets off a boat in the middle of the water,
  // or out of a show high above the garden, stays there, so the answer is where
  // she is now.
  function stop(t) {
    if (!active || active.end <= t) return null;
    const { routine, spot, start, point } = active,
      ride = routine?.lands ? routine.seat(t - start, spot, pet) : null;
    active.end = t;
    if (routine) spot.halt = t;
    active.cut = true;
    active.ashore = !!ride;
    active.quiet?.();
    return ride && { x: point.x + ride[0], z: point.z + ride[2] };
  }
  function launch(kind, spot, point, t, about = {}) {
    // A show of Chapter Three brings along what it needs (spells.js), and it is
    // given back when it is over. Everything else is kept for the next time.
    const routine = about.show ?? routines[kind];
    active?.quiet?.();
    if (active?.effect) active.effect.g.visible = false;
    if (active) release();
    about = { space, ...about };
    const key = routine ? [kind, about.space, about.pick, about.food].join() : kind + (spot.color || '') + (spot.bloom || ''),
      make = routine ? routine.make : makers[kind];
    let effect = cache.get(key);
    if (make && !effect) {
      const g = group(routine?.lens ? camera : scene, 0, 0, 0, !!routine);
      effect = { g, display: routine ? routine.make(g, about) : make(g, spot.color, spot.bloom) };
      if (!about.show) cache.set(key, effect);
    }
    if (effect) effect.g.visible = true;
    const song = routine?.song ?? [];
    active = {
      spot,
      kind,
      routine,
      effect,
      about,
      start: t,
      end: t + (routine ? routine.seconds : duration[kind]),
      point,
      song: typeof song === 'function' ? song(spot) : song,
      sung: 0,
      hushed: 0,
      quiet: routine?.quiet,
    };
  }
  function begin(spot, land, t, about) {
    const kind = about?.kind ?? spot.kind,
      routine = routines[kind];
    if (!(duration[kind] || routine) || !land.spots.includes(spot) || !land.ids.has(spot.id)) return;
    const n = routine?.choices?.length,
      pick = n ? (spot.pick ?? 0) % n : undefined;
    // What was chosen now is shown now; the next press offers the next one.
    if (n) {
      spot.now = pick;
      spot.pick = (pick + 1) % n;
    }
    if (routine?.views) spot.view = ((spot.view ?? -1) + 1) % routine.views;
    launch(kind, spot, about?.point ?? vec(land.x + spot.x, spot.y, spot.z), t, { space: land.space ?? space, pick, view: spot.view, ...about });
  }
  // A gesture or a picnic needs no object: only the place where she stands.
  const perform = (kind, point, t, about) => launch(kind, { id: '', kind, height: 0, last: t }, point, t, about);
  function release() {
    const { spot, effect, routine, about } = active;
    if (effect) effect.g.visible = false;
    if (routine) spot.busy = spot.riding = spot.afloat = false;
    active = null;
    about.show?.over(effect.g);
  }
  function pose(t) {
    if (!active) return {};
    const { start, end, kind, spot, routine } = active;
    if (t >= end && !active.over) {
      const was = active;
      was.over = true;
      was.quiet?.();
      if (routine && !was.cut) finish(was, t);
      if (active !== was) return pose(t);
      if (was.about.after && was.effect) was.effect.g.visible = false;
    }
    if (t >= end + 0.281) {
      release();
      return {};
    }
    const age = t - start;
    const weight = reduced ? Number(t < end) : ease(age / 0.378) * ease((end + 0.28 - t) / 0.28);
    if (routine) return routed(t, age, weight);
    const sit = kind === 'sit' || kind === 'sleep';
    const swim = kind === 'swim' ? weight : 0;
    return {
      weight,
      age,
      rest: sit ? kind : '',
      swim,
      garden: kind === 'pick' || kind === 'water',
      raise: sit ? weight * spot.height : 0,
      sip: kind === 'drink' ? weight * ease((age - 0.41) * 1.42) * ease((3.841 - age) * 1.58) : 0,
      bob: reduced ? 0 : swim * Math.sin(t * 5.42),
      drift: reduced ? 0 : swim * Math.sin(t * 2.63),
    };
  }
  function routed(t, age, weight) {
    const { end, start, routine, spot, about, song, point } = active,
      held = Math.min(t, end) - start,
      f = Number.isFinite(routine.seconds) ? clamp(held / routine.seconds, 0, 1) : 0,
      act = { ...calm, ...routine.act?.(f, reduced ? 0 : held, { ...about, spot }) };
    // With reduced motion every step still shows, without jumps or spins.
    if (reduced) for (const k of ['turn', 'lift', 'roll', 'wag', 'squash', 'flutter']) act[k] = 0;
    if (t >= end) act.turn = wrap(act.turn);
    for (const k in act) act[k] *= weight;
    act.hand = routine.free ? (about.side ?? 1) : -1;
    act.turn += (routine.turn ?? 0) * weight;
    const seat = routine.seat && !active.ashore ? routine.seat(held, spot, pet) : null;
    if (t < end) {
      while (active.sung < song.length && song[active.sung][0] <= held) play(song[active.sung++][1]);
      const wind = routine.hush?.[active.hushed];
      if (wind && wind[0] <= held) {
        active.hushed++;
        const before = routine.quiet,
          still = hush(wind[2] ?? 'water', wind[1]);
        active.quiet = () => {
          before?.();
          still?.();
        };
      }
      routine.during?.({ f, held, pick: about.pick, wear });
    }
    return {
      weight,
      // A show may let her fall asleep (`weight`) while its light goes on.
      power: weight,
      age: reduced ? 1.7 : age,
      held,
      f,
      act,
      rest: routine.rest ?? '',
      raise: weight * (seat?.[1] ?? 0),
      // Where she sits, and how far she has come from where she stood.
      seat: seat && { x: point.x + seat[0], z: point.z + seat[2], k: weight },
      shrink: weight * (routine.shrink ?? 0),
      tip: weight * (routine.tip?.(spot) ?? 0),
      mirror: !!(spot.mirror ?? routine.mirror) && t < end,
      view: routine.view,
      lens: routine.lens ? weight * routine.lens(held) : 0,
      // Where a show leads her through the air, and how it moves what no other
      // activity moves.
      ...(t < end ? routine.leads?.(held) : routine.leaves?.(weight)),
      dress: routine.dress && (() => routine.dress(pet, held, weight)),
    };
  }
  function render(pose, { inside = false } = {}) {
    if (!active?.effect) return;
    const o = {
      ...pose,
      weight: pose.power ?? pose.weight,
      point: active.point,
      actor: pet.root.position,
      pet,
      height: pet.egg ? 2.69 : 3.21,
      reduced,
    };
    if (active.routine) {
      const [x, y, z, r] = pet.crown,
        body = inside ? 0.536 : 1;
      pet.head.updateWorldMatrix(true, false);
      const e = pet.head.matrixWorld.elements;
      pet.head.localToWorld(crown.set(x, y, z));
      crown.s = r * Math.hypot(e[0], e[1], e[2]);
      pet.mouth(mouth);
      Object.assign(o, active.about, {
        spot: active.spot,
        crown,
        mouth,
        body,
        // Props are modelled for a grown companion indoors.
        k: (body / 0.536) * pet.reach,
        height: pet.height,
        camera,
        meet: active.about.meet?.(),
      });
    }
    active.effect.display(o);
  }
  // After an island is rebuilt, keep an ongoing activity on the equivalent
  // new spot (same stable ID) without restarting it, or end it if the object
  // no longer exists or now stands somewhere else.
  function retarget(land, t) {
    if (!active || !active.spot.id || active.spot.moving) return;
    const spot = land.spots.find((s) => s.id === active.spot.id);
    if (!spot || !land.ids.has(spot.id) || !samePlace(spot, active.spot)) return stop(t);
    active.spot = spot;
    active.point = vec(land.x + spot.x, spot.y, spot.z);
  }
  return {
    begin,
    perform,
    stop,
    // Ends at once, without fading: somebody else takes over.
    drop() {
      if (!active) return;
      active.quiet?.();
      release();
    },
    pose,
    render,
    retarget,
    setPet(next) {
      pet = next;
    },
    current: (t) => (active && t < active.end ? active.kind : ''),
    // Everything else that a scene needs to know about what is going on.
    get running() {
      return active;
    },
  };
}
