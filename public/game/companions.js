import { calm } from './anatomy.js';
import { createCreature } from './creature.js';
import { apart, ease, gesture, lasts, together } from './gestures.js';
import { secondHome, secondRest } from './places.js';
import { createPhoenix } from './phoenix.js';
import { dress } from './props.js';
import { createRabbit } from './rabbit.js';
import { clamp, pi, release } from './shape.js';

// A girl's two companions. One is led by the player; the other lives a small
// life of her own beside her: she lands, rests, looks around, steps aside and
// joins in when she is asked. Nothing about her is stored or sent anywhere.
export const callNames = { dragon: 'הדרקונית', phoenix: 'הפניקסית', cat: 'החתולה', rabbit: 'ארנבת הירח' };
export const secondStage = 11,
  hatched = 12;
// Where she is found when the game opens.
export const waiting = (pet) => (pet.egg ? secondRest : secondHome);
export const createSecond = (parent, id, math) =>
  math < secondStage ? null : (id === 'beginner' ? createRabbit : createPhoenix)(parent, math);

export function companion(pet, x, z) {
  return {
    pet,
    p: { x, z, floor: 0 },
    angle: 0.08,
    altitude: 0,
    elevation: 0,
    facing: 1,
    // What she keeps doing after the player turns to her friend, and how far
    // she has settled into it.
    rest: null,
    settled: 0,
    goal: null,
    gesture: null,
    next: 5,
    wears: null,
    dressed: null,
  };
}

// A bow, a hat or a wreath from the vanity. It lives as long as the page does.
export function wear(who, kind, space) {
  if (who.wears === kind && who.dressed?.parent === (kind ? who.pet.head : undefined)) return;
  // Its shapes are her own, so they are given back with it. A head that was
  // replaced took its hat along, and that one is gone already.
  if (who.dressed?.parent === who.pet.head) release(who.dressed);
  who.wears = kind;
  who.dressed = kind && !who.pet.egg ? dress(who.pet, kind, space) : null;
}

// How far a newer friend turns towards the first one beside her.
export const facing = 0.5;

// The places on an island where somebody can be met: the second egg at home,
// and both companions of the sister.
export function eggSpot() {
  return { id: 'secondEgg', kind: 'touch', label: 'ללטף', x: secondRest[0], y: 0, z: secondRest[1], floor: 0, height: 1.1, radius: 1.15, last: -20 };
}
export function visitors(island, id, stages) {
  const homes = [[createCreature(island.world, id, stages), island.ids.has('egg') && !island.ids.has('crack') ? 0 : 3.264, 'visitor']],
    second = createSecond(island.world, id, stages.math);
  if (second) homes.push([second, waiting(second)[0], 'visitor2']);
  return homes.map(([pet, x, name], i) => {
    pet.root.position.set(x, 0, -0.984);
    pet.root.rotation.y = i && !pet.egg ? facing : 0.215;
    pet.root.scale.setScalar(0.859);
    const spot = { id: name, x, y: 0, z: -0.984, floor: 0, height: 1.1, radius: 1.1, kind: 'greet', label: 'שלום', last: -10 };
    island.spots.push(spot);
    return { pet, spot, phase: 0.713 + i * 1.9 };
  });
}
export function hostess({ pet, spot, phase }, t, near, reduced) {
  const greeting = t - spot.last,
    second = spot.id !== 'visitor';
  pet.update(reduced ? 1 : t + phase, {
    hop: !second && greeting < 0.854 ? 0.62 * Math.sin((pi * greeting) / 0.854) : 0,
    // The second one answers in her own way, and an egg by rocking.
    ...(second && {
      near: pet.egg ? near : 0,
      touch: pet.egg ? 1 - ease(greeting / 1.4) : 0,
      act: !pet.egg && !reduced && greeting < lasts('hello') ? gesture('hello', greeting / lasts('hello')) : calm,
    }),
  });
}

// The spot that the idle companion carries with her. It becomes a small game
// for two when the second one reaches stage 19.
export function friendSpot() {
  return { id: 'friend', kind: 'greet', label: 'שלום', moving: true, x: 0, y: 0, z: 0, floor: 0, height: 1.6, radius: 1.35, last: -20 };
}
export const pairs = together;
// Where the led companion stands for it. The newer friend is always on the
// left, because the first one's long body stretches to the right.
export function gap(name, a, b, inside) {
  return (apart[name] ?? 2.35) * (inside ? 0.536 : 1) + Math.max(a.pet.long, b.pet.long) * (inside ? 1 : 1 / 0.536);
}

const whims = (stage) => (stage >= 18 ? ['curious', 'hello', 'flourish'] : stage >= 16 ? ['curious', 'hello', 'hello', 'flourish'] : ['curious', 'hello']);
// One frame of the companion who is not being led. `base` is the height of the
// ground under her and `lead` the other one.
export function tend(who, { t, dt, base, inside, slope = 0, lead, close, watch, reduced }) {
  const { pet, p } = who,
    glide = (from, to, speed) => from + (to - from) * (1 - Math.exp(-dt * speed));
  let walk = 0;
  who.altitude = glide(who.altitude, 0, 6.2);
  who.facing = 1;
  if (who.goal) {
    const dx = who.goal.x - p.x,
      dz = who.goal.z - p.z,
      d = Math.hypot(dx, dz),
      stride = (who.goal.speed ?? 3) * (inside ? 0.62 : 1) * dt;
    if (d <= Math.max(stride, 0.03)) {
      Object.assign(p, { x: who.goal.x, z: who.goal.z });
      who.goal = null;
    } else {
      p.x += (dx / d) * stride;
      p.z += (dz / d) * stride;
      // A short correction is a step to the side, not a walk.
      walk = who.goal.quiet ? 0.35 : 1;
      if (!who.goal.quiet) who.angle = glide(who.angle, clamp(dx / d, -1, 1) * 0.965, 9);
    }
  } else {
    // A friend on the side of her train: she turns to her, and the train swings
    // over to where it is free and hides nobody.
    const dx = lead.p.x - p.x,
      near = watch || Math.hypot(dx, lead.p.z - p.z) < (who.turned ? 6.5 : 5.5);
    // To doze off she lies down as she stands.
    if (!who.rest?.dozing) who.turned = !!pet.train && !who.rest && near && dx > (who.turned ? 0.3 : 0.8);
    who.angle = glide(who.angle, who.turned ? facing : 0.08, 5);
  }
  if (who.rest) who.was = who.rest;
  who.settled = reduced ? Number(!!who.rest) : glide(who.settled, who.rest ? 1 : 0, 6);
  if (who.settled < 0.004) who.settled = 0;
  const { was, settled } = who,
    swim = was?.kind === 'swim' ? settled : 0,
    raise = was && !swim ? settled * was.raise : 0;
  // Now and then she does something of her own, and otherwise follows her
  // friend with her eyes.
  let act = calm;
  if (who.gesture) {
    const { name, start, side } = who.gesture,
      f = (t - start) / lasts(name);
    if (f >= 1) {
      who.gesture = null;
      who.next = t + 9 + ((t * 7.3) % 5);
    } else if (f >= 0) {
      act = gesture(name, f, side, pet.long);
      if (reduced) for (const k of ['turn', 'lift', 'roll', 'wag', 'squash', 'flutter']) act[k] = 0;
      else act.turn -= 2 * pi * Math.round(act.turn / (2 * pi)) * Number(f > 0.97);
    }
  } else if (!reduced && !who.rest && !settled && t > who.next && !pet.egg) {
    const list = whims(pet.stage ?? 14);
    who.gesture = { name: list[Math.floor(t * 3.7) % list.length], start: t, side: 1 };
  }
  // During a show she looks up as well.
  if (act === calm && (close || watch) && !settled) act = { ...calm, look: clamp((lead.p.x - p.x) / 5, -1, 1) * 0.75, nod: watch ? -0.45 * clamp(lead.p.y / 6, 0, 1) : 0 };
  const time = reduced ? 1 : t,
    float = reduced ? 0 : swim;
  pet.root.position.set(p.x + float * Math.sin(t * 2.63) * 0.266, base + raise - swim * 0.089 + float * Math.sin(t * 5.42) * 0.038, p.z);
  pet.root.rotation.set(0, who.angle + float * Math.sin(t * 2.63) * 0.217, 0);
  pet.root.scale.set(1, 1, 1);
  pet.update(time, { walk, altitude: who.altitude, inside, slope, rest: was && !swim ? was.kind : '', weight: settled, swim, act });
}
// A free place beside somebody who is about to do something: as near as
// possible to where she already is, never between the player and the thing, and
// rather at the side than in front of her, where she would hide her friend.
export function aside(from, points, room, reach) {
  const away = Math.atan2(from.z - points[0].z, from.x - points[0].x);
  let best = null,
    score = -Infinity;
  for (const turn of [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, pi]) {
    const to = room({ x: points[0].x + Math.cos(away + turn) * reach, z: points[0].z + Math.sin(away + turn) * reach * 0.8 }),
      free = Math.min(...points.map((q) => Math.hypot(q.x - to.x, q.z - to.z)));
    // Far enough is enough; after that the shortest way wins.
    const value = Math.min(free, reach * 0.8) * 3 - Math.hypot(to.x - from.x, to.z - from.z) * 0.4 - Math.max(0, to.z - points[0].z - 0.3) * 0.6;
    if (value > score) {
      score = value;
      best = to;
    }
  }
  return best;
}
