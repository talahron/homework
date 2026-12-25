import { abilityName } from '../abilities.js';
import { createFan, sign } from './fan.js';
import { ease, mix, primeLight, workshop } from './lightwork.js';
import { bring } from './parts.js';
import { back, front as porch, left, width } from './places.js';
import { walkX } from './route.js';
import { clamp, pi, tau } from './shape.js';
import { singer } from './voices.js';

// The engine of Chapter Three: it opens the fan, fetches the abilities of the
// companion in the lead, and turns one of them into a show that runs through
// the same activities as everything else in the game (activities.js).
//
// An ability is a row of numbers and one function (spells-dragon.js, …):
//   seconds  how long it lasts, or
//   voice    she lets her own voice be heard, with `before` and `after` around it
//   speaks   her voice is a part of it: kit.speak(loud), kit.speech.level(t)
//   still    the moment that is shown to whoever prefers reduced motion
//   room     how much free ground it needs around her
//   from     [x, z] where she begins, from the middle of the show
//   friend   -1 or 1: on which side the other one should rather sit
//   seat     [aside, nearer]: how far from the middle she sits there
//   site     a place on this island where it happens: land → { x, z } or null
//   tune     [second, tone, seconds, loudness]: a small music box
//   hush     [second, seconds, kind]: wind and water
//   stage    makes what is needed and answers with functions of the seconds:
//     lead   where she is, from the middle of the show: { x, y, z } and
//            `along` (she looks where she goes) or `heading`, `fly`, `walk`
//     act    her pose in the channels of anatomy.js
//     dress  moves single joints on top of it
//     light  moves everything that shines
//     view   what the camera looks at: { x, y, z, wide, high, tilt, yaw }
// Nothing of it is saved, rewarded or sent to the server.
const books = {
  dragon: () => bring(['spells-dragon.js'], () => import('./spells-dragon.js')),
  phoenix: () => bring(['spells-phoenix.js'], () => import('./spells-phoenix.js')),
  cat: () => bring(['spells-cat.js'], () => import('./spells-cat.js')),
  rabbit: () => bring(['spells-rabbit.js'], () => import('./spells-rabbit.js')),
};

// The nearest place with `r` of free ground around it: on the island, not in the
// house, not in the water and not on a deck. What is `tall` stands beside the
// house and not before it, where the walls would hide the half of it.
export function clearing(x, z, land, r, tall = false) {
  const { ids, rises = [], shape } = land,
    ponds = [ids.has('pond') && [14.2, 8.15, 1.7], ids.has('lagoon') && [13.3, 11, 2.9], ...rises.map((q) => [q.x, q.z, q.r])].filter(Boolean);
  for (let i = 0; i < 6; i++) {
    for (const [u, v, w] of ponds) {
      const d = Math.hypot(x - u, z - v),
        far = w + r * 0.75;
      if (d >= far) continue;
      // Away from the rim of the island, towards its middle.
      const [a, b] = d > 0.01 ? [(x - u) / d, (z - v) / d] : [-1, 0];
      x = u + (a - 0.6) * far;
      z = v + (b - 0.4) * far;
    }
    if (land.house) {
      const west = left - r,
        east = left + width + r,
        south = porch + 0.8 + r * 0.8;
      if (x > west && x < east && z > back - r && z < south + (tall ? 3 : 0)) [x, z] = tall ? [east, z] : [x, south];
    }
    const m = Math.hypot(x / (walkX - r), z / (shape.z - Math.min(r, 3) * 0.9));
    if (m > 1) {
      x /= m;
      z /= m;
    }
  }
  return { x, z };
}
// One ability of hers as an activity. `sing` is the music box (voices.js).
export function compose(score, stage, sing) {
  const { pet, land, still } = stage,
    from = stage.here(),
    front = 0.08,
    long = pet.long > 0,
    hand = 1,
    site = still ? null : score.site?.(land),
    // What has a place of its own is often as high as the sky.
    place = site ?? clearing(from.x - land.x, from.z, land, score.room ?? 1.4, !!score.site),
    home = { x: land.x + place.x, z: place.z },
    start = { x: from.x, z: from.z },
    [fx, fz] = (!still && score.from) || [0, 0],
    away = Math.hypot(home.x + fx - start.x, home.z + fz - start.z),
    // She may have been in the air or on a deck when she was asked.
    high = stage.height,
    // She flies there first, and that is already a part of it. With reduced
    // motion she walks, and only if there is no room where she is.
    way = away > 0.4 || high > 0.1 ? clamp(Math.hypot(away, high) / (still ? 4.6 : 7.5), 0.7, 2.6) : 0,
    // Her voice, with or without a sound, tells how long she performs.
    voice = score.voice ? sing.voice(pet.kind) : null,
    // Keep the whole voice in reduced motion, but shorten the silent ending
    // of the still picture. There is no animated bow to wait for.
    seconds = still ? Math.max(3.4, voice ? score.before + voice.seconds + 0.5 : 0) : voice ? score.before + voice.seconds + score.after : score.seconds,
    // Towards (dx, dz): one half of them has a long body and leads with her
    // side, the other half looks straight ahead.
    toward = (dx, dz) => (long ? Math.atan2(dz, -dx) : Math.atan2(dx, dz)),
    nobody = { x: 0, y: 0, z: 0 },
    // A long neck turns the face to the viewer, whichever way she flies.
    turned = pet.kind === 'cat' ? 1.96 : 1.53;
  let kit = null,
    show = null,
    heading = front,
    resting = null,
    tune = [[0.3, 0, 1.4, 0.4], [0.5, 4, 1.4, 0.4], [0.7, 7, 1.6, 0.5]],
    sung = 0,
    said = false,
    // By how much a still picture is moved to where she stands.
    moved = nobody,
    now = -way,
    over = false;
  const halos = [],
    culled = [],
    // Every joint that a show may move, and how it was before. What the
    // companion does not set herself in every frame goes back to that.
    joints = [];
  const loosen = () => {
    for (const [joint, at, turn, size] of joints) {
      joint.position.copy(at);
      joint.quaternion.copy(turn);
      joint.scale.copy(size);
    }
  };
  const moment = (held) => (still && held >= way ? score.still : held - way);
  const at = (s) => (!still && show.lead?.(s)) || nobody;
  function path(held) {
    const s = held - way;
    if (s >= 0) return at(s);
    const k = ease(held / way),
      first = at(0),
      dx = home.x + first.x - start.x,
      dz = home.z + first.z - start.z,
      down = high * (1 - k),
      ahead = away > 0.4 && held < way * 0.86;
    return {
      x: mix(start.x - home.x, first.x, k),
      y: down + (still ? 0 : Math.sin(k * pi) * Math.min(1.9, away * 0.3) + first.y * k),
      z: mix(start.z - home.z, first.z, k),
      fly: down > 0.4 || (!still && away > 2),
      walk: 1,
      heading: ahead ? toward(dx, dz) : front,
      free: ahead,
    };
  }
  // The same angle, by the shortest way from the one before.
  function near(goal) {
    return (heading = goal + tau * Math.round((heading - goal) / tau));
  }
  const spell = {
    home,
    hand,
    // Where her friend `q` may watch from, once the show is made: beside it, a
    // step further back, and on the side that she is on already, if she can.
    audience(q, wide) {
      const away = Math.max(score.room ?? 1.4, 2.2) + 3.9,
        // The long train of a phoenix lies on this side of her.
        train = pet.kind === 'phoenix' ? 2.6 : 0,
        middle = place.x - moved.x;
      if (Math.hypot(land.x + middle - q.x, q.z - home.z) > away) return null;
      const seats = [-1, 1].map((d) => {
        const [aside, near] = score.seat ?? [away + (d < 0 ? (wide ? 1.4 : 0) : train), -1.6],
          at = clearing(middle + d * aside, place.z - moved.z + near, land, 1.2);
        return { x: land.x + at.x, z: at.z, speed: 4.4, free: Math.min(Math.abs(at.x - middle) - (d > 0 ? train : 0), 5) - 0.05 * Math.abs(land.x + at.x - q.x) };
      });
      seats[Number(score.friend > 0)].free += score.friend ? 3 : 0;
      return seats[Number(seats[1].free > seats[0].free)];
    },
    seconds: way + seconds,
    free: true,
    lands: true,
    hush: still ? [] : score.hush?.map(([at, long, kind]) => [at + way, long, kind]),
    quiet: () => sing.quiet(),
    get goal() {
      const { x, z } = path(way + seconds);
      return { x: home.x + x, z: home.z + z };
    },
    make(g) {
      g.position.set(home.x, 0, home.z);
      const speech = voice ?? sing.voice(pet.kind);
      kit = workshop(stage, g, {
        front,
        hand,
        still,
        // Whether she performs at the place in the garden that it was made for.
        there: !!site,
        voice,
        toward,
        speech,
        speak: (loud) => sing.sing(pet.kind, loud, speech),
        // How loud she is right now.
        loud: () => voice?.level(now - score.before) ?? 0,
      });
      show = score.stage(kit);
      // A melody and what goes with it may be written one after the other.
      if (!still) tune = [...(show.tune ?? score.tune ?? [])].sort((p, q) => p[0] - q[0]);
      // Whoever prefers reduced motion sees one moment of it. She stays where
      // she is, and everything around her comes to that place instead. Just
      // above the ground she is standing on it, and so are the drawings there.
      if (still) {
        const { x, y, z } = show.lead?.(score.still) ?? nobody;
        moved = { x, y: y > 0.7 ? y : 0, z };
        g.position.set(home.x - x, -moved.y, home.z - z);
      }
      // High in the air she is far from where her model was put together.
      pet.root.traverse((m) => {
        if (!m.userData.rig) return;
        if (m.frustumCulled) culled.push(m);
        if (m.material.uniforms.dim) halos.push(m.material.uniforms.dim);
      });
      for (const m of culled) m.frustumCulled = false;
      const { legs = [], arms = [], wings = [], ears = [], whisk = [], ...own } = pet.parts;
      for (const q of [own.body, own.neck, own.tail, own.trail, own.crest, own.jaw, ...[...legs, ...arms, ...wings, ...ears].map((p) => p.leg ?? p.arm ?? p.joint ?? p), ...whisk]) if (q) joints.push([q, q.position.clone(), q.quaternion.clone(), q.scale.clone()]);
      return ({ held, weight }) => {
        const s = moment(held);
        show.light?.(Math.max(0, s), (s < 0 ? 0 : 1) * weight * (still ? ease((held - way) / 0.6) * ease((way + seconds - held) / 0.5) : 1), s);
      };
    },
    act: (f, held) => {
      loosen();
      // With reduced motion this `held` stands still, but she may be on her way.
      const s = moment(still ? now + way : held),
        act = s < 0 ? {} : (show.act?.(s) ?? {});
      if (long) act.look = (act.look ?? 0) - turned * (1 - Math.cos(pet.root.rotation.y)) + turned * (1 - Math.cos(front));
      return act;
    },
    seat(held) {
      const { x, z } = path(held);
      return [home.x + x - start.x, 0, home.z + z - start.z];
    },
    leads(held) {
      now = held - way;
      const q = still && now >= 0 ? { ...show.lead?.(score.still), y: 0, fly: false, walk: 0, air: 0, along: false, free: false } : path(held),
        a = path(Math.max(0, held - 0.05)),
        b = path(Math.min(way + seconds, held + 0.05)),
        [dx, dz] = [b.x - a.x, b.z - a.z],
        speed = Math.hypot(dx, dz) / 0.1;
      if (q.heading !== undefined) near(q.heading);
      else if (q.along) speed > 0.35 && near(toward(dx, dz));
      else near(front);
      resting = q.rest && { rest: q.rest, weight: q.deep ?? 1 };
      return {
        altitude: Math.max(0, q.y),
        heading,
        inside: false,
        fly: !!q.fly,
        walk: q.walk ?? (q.along ? clamp(speed / 3.6, 0, 1) : 0),
        air: q.air ?? 0,
        free: q.free ?? !!q.along,
        level: q.level,
        ...resting,
      };
    },
    // Woken in the middle of it, she does not jump up.
    leaves: (weight) => resting && { rest: resting.rest, weight: resting.weight * weight },
    during({ held }) {
      if (voice) {
        if (!said && held - way >= score.before) said = sing.sing(pet.kind, 1, voice) || true;
        return;
      }
      while (sung < tune.length && tune[sung][0] + way <= held) {
        const [, tone, long, loud] = tune[sung++];
        sing.chime(tone, long, loud);
      }
      show.during?.(held - way);
    },
    dress(_, held, weight) {
      // The glow about her would wash her out from behind. A show in which she
      // lies on her back says itself how much of it is held back.
      const veil = show.dress?.(Math.max(0, moment(held)), weight * (moment(held) < 0 ? 0 : 1)) ?? 0,
        back = Math.max(veil, clamp(0.5 - 0.9 * Math.cos(pet.root.rotation.y + pet.parts.body.rotation.y), 0, 1));
      for (const dim of halos) dim.value = back;
    },
    view(held, aspect) {
      const s = moment(held),
        { x: px, y: py, z: pz } = path(held),
        q = { x: px + moved.x, y: 1.95 + py * 0.8 + moved.y, z: pz + moved.z, wide: 8.4, high: 8, tilt: 0.36, yaw: 0, ...(s >= 0 && show.view?.(s)) },
        k = ease(held / 0.9) * ease((way + seconds - held + 0.1) / 0.8);
      return { x: home.x + q.x - moved.x, y: still ? Math.max(q.y - moved.y, 1.95) : q.y, z: home.z + q.z - moved.z, w: Math.max(q.wide, q.high * aspect), k, yaw: q.yaw, tilt: q.tilt, back: 0, cut: false };
    },
    over() {
      if (over) return;
      over = true;
      loosen();
      for (const dim of halos.splice(0)) dim.value = 0;
      for (const m of culled.splice(0)) m.frustumCulled = true;
      kit?.free();
    },
  };
  return spell;
}

// `stage` is what the game lends (play.js), `learned` answers with the stages of
// all that the companion in the lead can do.
export function createSpells(stage, learned) {
  stage.prime();
  const scores = {},
    sing = singer(stage.note),
    unprime = primeLight(stage.renderer, stage.camera);
  let running = null,
    wanted = 0;
  const fan = createFan({ choose: cast });
  // Fetched once; asked again if the connection was gone.
  async function open(kind) {
    if (!scores[kind]) scores[kind] = (await books[kind]()).scores;
    return scores[kind];
  }
  async function cast(n) {
    const turn = ++wanted,
      { pet } = stage,
      mine = () => turn === wanted && stage.pet === pet && stage.free();
    if (!learned().includes(n)) return;
    // Out of the house or off the bridge first, on her own feet.
    if (!stage.outside()) return stage.out(() => stage.pet === pet && cast(n));
    let score;
    try {
      score = (await open(pet.kind))[n];
      // Her voice has been on its way since the fan was opened. She does not wait
      // long for it: it is her performance without a sound, too.
      if (score.voice || score.speaks) await Promise.race([sing.load(pet.kind), new Promise((go) => setTimeout(go, 2500))]);
    } catch {
      if (mine()) stage.say('אין חיבור כרגע. אפשר לנסות שוב');
      return;
    }
    if (!mine() || !stage.outside()) return;
    running = compose(score, stage, sing);
    stage.perform(running);
  }
  return {
    toggle() {
      if (fan.open) return fan.close();
      const list = learned().map((n) => ({ stage: n, name: abilityName(stage.player, n), d: sign(stage.player, n) }));
      if (!list.length) return;
      fan.show(list, stage.player);
      // Both are most likely wanted next.
      open(stage.pet.kind).catch(() => {});
      sing.load(stage.pet.kind);
    },
    get open() {
      return fan.open;
    },
    close() {
      wanted++;
      fan.close();
    },
    // What the camera should look at, or nothing.
    view(aspect) {
      const held = stage.held(running);
      return held < 0 ? undefined : running.view(held, aspect);
    },
    drop() {
      wanted++;
      running?.over();
      running = null;
      fan.drop();
      unprime();
    },
  };
}
