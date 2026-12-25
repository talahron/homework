import * as T from './three.js';
import { beckon, greeted, greeting, nudge, recall, touched } from './beckon.js';
import { filmMap, hoop, through } from './blower.js';
import { children, other } from './catalog.js';
import { spray, wake } from './effects.js';
import { ease } from './gestures.js';
import { bubbleSite } from './places.js';
import { deck, east, midpoint, origin, west } from './route.js';
import { clamp, picture, pi, release, solid, vec } from './shape.js';
import { soap } from './soap.js';
import { asks, discard, forget, listen, record, send } from './voice.js';
import { spoken } from './voice-rules.js';

// What happens at a bubble blower: a child speaks and a bubble grows around her
// voice, it flies over the bridge to her sister, waits there, and gives the
// voice back when her sister asks for it. blower.js calls this module when it
// is needed; voice.js opens the microphone and talks to the Worker, soap.js
// draws the film.
//
// There are two bubbles at most, and each knows by one word what it is doing:
//   mine  ask → speak → close → send → fly → there → gone
//   hers  come → wait → call → sing → gone, or back when it was not heard out,
//         and gone as well when she lets one go that has no sound here
// Nothing is said to be delivered before the Worker has said so.

const mix = (a, b, k) => a + (b - a) * k;
const near = (rate, dt) => 1 - Math.exp(-dt * rate);
// The size of a bubble after five seconds, and while it waits. And how far its
// wall stands before the ring when the first number shows.
const blown = 1.2,
  resting = 0.8,
  first = 0.72;
const why = {
  denied: 'צריך לאשר את המיקרופון כדי להפריח בועה',
  missing: 'לא נמצא מיקרופון במכשיר הזה',
  busy: 'המיקרופון תפוס כרגע. אפשר לנסות שוב',
  silent: 'לא שמענו כלום. אפשר לנסות שוב',
  broken: 'ההקלטה נעצרה. אפשר לנסות שוב',
  unable: 'המכשיר הזה עדיין לא יודע להקליט בועות',
};
// How many seconds a bubble without an answer waits before it asks again, and
// for how long a voice is kept at all while there is no connection.
const patience = [1, 3, 8],
  keeps = 150;

// A cap of soap over a ring: how large the whole bubble is when its wall stands
// `h` over the ring, and how far its middle is from the ring.
function cap(h) {
  const r = (hoop.r ** 2 + h * h) / (2 * h);
  return { r, out: h - r };
}
const high = (r) => r + Math.sqrt(r * r - hoop.r ** 2);
// How far the wall stands before the ring when a share `f` of the five seconds
// is over. She sees it grow all the time, by the same step with every number,
// and with the last moment it is as large as it stays on its way. Each step is
// one breath, stronger at first; `even` leaves the breaths out.
export function swell(f, even) {
  const k = clamp(f, 0, 1) * spoken,
    n = Math.floor(k),
    q = k - n;
  return mix(first, high(blown), (n + (even ? q : mix(q, ease(q / 0.6), 0.6))) / spoken);
}
// The station of a child in the world: the ring, the way a breath takes through
// it, where a bubble comes off, and where one waits.
function station(id) {
  const [x, z] = bubbleSite[id],
    d = id === 'beginner' ? -1 : 1,
    n = vec(...through(d)),
    ring = vec(origin[id] + x, hoop.y, z);
  return { d, n, ring, free: ring.clone().addScaledVector(n, high(blown) - blown + 0.8), above: vec(ring.x, 3.95, ring.z + 0.15) };
}
// The way from one station to the other: up, along the breeze over the arch and
// down again. It is the same for both children, only mirrored, and nothing in
// either world is in its way (bubbles.test.mjs). `f` is the share of the way,
// `from` where it sets out, and `size` how large it is there.
export function course(player, from = station(player).free, size = blown) {
  const { ring, d } = station(player),
    curve = new T.CatmullRomCurve3([
      from.clone(),
      ...[[1.25, 1.75, 1.05], [3.5, 3, 2], [6.9, 3.65, 3.9], [10.9, 3.8, 5.6], [15.1, 3.3, 4.9], [19, 2.5, 2.3], [21.4, 1.95, 0.4]].map(([x, y, z]) => vec(ring.x + x * d, hoop.y + y, ring.z + z)),
      station(other(player)).above,
    ]);
  return { at: (f, into) => curve.getPointAt(f, into), r: (f) => mix(mix(size, blown, ease(f / 0.12)), resting, ease((f - 0.72) / 0.28)) };
}

export function createBubbles(stage) {
  const { player, scene, renderer, camera, still } = stage,
    guest = other(player),
    home = station(player),
    away = station(guest),
    // Towards the other world.
    way = home.d,
    sister = children[guest];
  // Both bubbles, the drops and the glitter are made once and stay. The shader
  // is asked for at once, on a small stage of its own, and is ready in time.
  const box = new T.Scene(),
    make = (seed) => ({ film: soap(box, seed), at: vec(0, 0, 0), before: vec(0, 0, 0), r: 1, is: '', since: 0, clear: 0, light: 0.35, loud: 0 }),
    mine = make(player === 'beginner' ? 2 : 5),
    hers = make(player === 'beginner' ? 5 : 2);
  renderer.compile(box, camera);
  renderer.getContext().flush();
  for (const { film } of [mine, hers]) {
    scene.add(film.mesh);
    film.mesh.visible = false;
  }
  const drops = spray(scene, 18, { shape: 'bubble', colors: ['#ffffff', '#ffd2ec', '#bfeeff'], size: 0.085, spread: [0.5, 0.5, 0.5], dir: [0, 0.55, 0.1], scatter: [1.5, 1.1, 0.8], fall: 0.5, rate: 0.75, once: true, grow: [1, 0.3] }),
    glitter = spray(scene, 22, { shape: 'star', colors: ['#fff6cf', '#ffd0ea', '#c9f2ff'], size: 0.15, spread: [0.45, 0.45, 0.45], dir: [0, 0.4, 0.1], scatter: [1.35, 1.05, 0.6], rate: 0.8, once: true, grow: [1.1, 0.2] }),
    trail = wake(scene, ['#fff3c4', '#ffc7e6', '#bdeeff'], 30),
    // Small ones run ahead of the bubble that shows her the way.
    ahead = spray(scene, 7, { shape: 'bubble', colors: ['#ffffff', '#ffd2ec', '#bfeeff'], size: 0.2, spread: [0.1, 0.3, 0], dir: [2.5, 0, 0], scatter: [0.2, 0.3, 0], rate: 0.42, grow: [1, 0.45], seed: 7 }),
    // The sun shines through a bubble too, and paints on the boards below it.
    stain = solid(scene, new T.CircleGeometry(1, 28), picture(filmMap(), { bright: true }));
  stain.rotation.order = 'ZXY';
  stain.renderOrder = 1;
  let t = stage.now(),
    // What waits where, as the Worker has told it last.
    signs = { waiting: null, sent: null },
    // A recording, or a voice that sounds, right now (voice.js).
    take = null,
    voice = null,
    began = 0,
    // What she has said, until the Worker has it: { id, sound, … }.
    letter = null,
    // The bubble that was heard to the end on this page. If the Worker did not
    // hear about that, it is told again; she does not hear it twice.
    heard = null,
    // The bubble that she has just listened to and in which this page found no
    // sound: { id, print, … }. It waits like any other, and she may let it go.
    // `shown` is when she could first choose that.
    hollow = null,
    // The camera looks at this instead of at her, and `eye` says how much.
    scenery = null,
    eye = 0,
    path = null,
    popped = -9,
    shone = -9,
    // When her sister's bubble began to greet her, where on the picture it is
    // as long as it shows her the way, and where it was a moment ago.
    hailed = null,
    sign = null,
    places = [],
    hush = 1,
    song = [],
    words = null,
    online = navigator.onLine;
  // What her companion joins in with: speaking or listening, and how loud.
  const sounding = { mode: '', level: 0 };

  function to(bubble, is) {
    bubble.is = is;
    bubble.since = t;
  }
  // Whatever happens while nobody looks at the page is told when somebody does.
  const say = (text, seconds) => (words = [text, seconds]);
  const sing = (notes, after = 0) => (song = notes.map((n, i) => [t + after + i * 0.16, n]));
  function burst(at) {
    if (still) return;
    popped = shone = t;
    drops.mesh.position.copy(at);
    glitter.mesh.position.copy(at);
  }
  function shine(at) {
    if (still) return;
    shone = t;
    glitter.mesh.position.copy(at);
  }
  function vanish(bubble) {
    if (!bubble.is || bubble.is === 'gone') return;
    to(bubble, 'gone');
    burst(bubble.film.mesh.position);
  }
  // While she speaks or listens her companion takes part, the camera comes
  // close, and nothing else is to be heard.
  function begin(mode) {
    began = performance.now();
    Object.assign(sounding, { mode, level: 0 });
    scenery = { what: mode, since: t, k: 1 };
    stage.quiet(true);
    stage.begin(sounding);
  }
  function finish() {
    sounding.mode = '';
    stage.quiet(false);
    stage.end();
  }
  const lookBack = () => scenery && (scenery.k = 0);

  // ---- Speaking and sending ------------------------------------------------
  async function speak() {
    const now = (take = record(() => {
      if (take === now) to(mine, 'speak');
    }));
    mine.clear = 0;
    to(mine, 'ask');
    begin('speak');
    asks().then((first) => first && take === now && mine.is === 'ask' && say('צריך לאשר את המיקרופון', 6));
    let sound, word;
    try {
      sound = await now.sound;
    } catch (error) {
      word = error.word ?? 'broken';
    }
    if (take !== now) return;
    take = null;
    finish();
    if (word) {
      lookBack();
      // The film goes back into the ring, or bursts when it was large already.
      if (mine.is === 'speak') vanish(mine);
      else to(mine, '');
      if (why[word]) say(why[word]);
      return;
    }
    letter = { id: crypto.randomUUID(), sound, tries: 0, next: 0, until: t + keeps };
    to(mine, 'close');
    mine.film.kick(-0.7, 0.35, 0.3, 0.6);
    post();
  }
  // Her voice is on its way. The same letter may be sent again and again: the
  // Worker keeps it once, so an answer that got lost does no harm.
  async function post() {
    const one = letter;
    if (!one || one.busy || one.kept) return;
    one.busy = true;
    let answer = null;
    try {
      answer = await send(one.id, one.sound);
    } catch {}
    one.busy = false;
    if (answer?.voice) stage.told(answer.voice);
    if (letter !== one || one.kept) return;
    if (!answer) {
      one.next = t + (patience[one.tries++] ?? Infinity);
      if (one.tries === (navigator.onLine ? 3 : 1)) say('אין חיבור כרגע. הבועה שומרת על הקול שלך');
    } else if (!answer.error) one.kept = true;
    else {
      drop();
      if (answer.error === 'waiting') say('הבועה הקודמת עוד מחכה ל' + sister);
      else if (answer.error !== 'asleep') say('הבועה התפוצצה. אפשר לנסות שוב');
    }
  }
  function drop() {
    letter = null;
    vanish(mine);
    lookBack();
  }

  // ---- Hearing -------------------------------------------------------------
  async function hear() {
    const id = signs.waiting,
      now = (voice = listen(id, () => {
        if (voice === now) to(hers, 'sing');
      }));
    hollow = null;
    to(hers, 'call');
    begin('hear');
    let word, print;
    try {
      await now.heard;
    } catch (error) {
      ({ word = 'broken', print } = error);
    }
    if (voice !== now) return;
    voice = null;
    finish();
    if (!word || word === 'gone') {
      heard = id;
      vanish(hers);
      if (word) return stage.told({ ...signs, waiting: null });
      sing([7, 4, 5, 7], 0.3);
      return thank();
    }
    // It was not heard to the end, so it stays hers.
    lookBack();
    to(hers, 'back');
    if (word === 'offline') say('אין חיבור כרגע. הבועה תחכה לך');
    else if (word === 'broken') say('לא הצלחנו להשמיע. הבועה תחכה לך');
    else if (word === 'deaf') say('המכשיר הזה לא מצליח להשמיע בועות. הבועה תחכה לך');
    else if (word === 'spoiled') {
      hollow = { id, print };
      say('לא הצלחנו להשמיע את הבועה. היא תחכה לך, ואפשר גם לפוצץ אותה', 6);
    }
  }
  // She does not want to keep that one, and her sister can send another. It
  // bursts when the Worker has let go of it. A finger that was on its way when
  // the picture for this appeared did not mean it.
  async function letGo() {
    const one = hollow;
    if (!one?.shown || one.busy || performance.now() - one.shown < 600) return;
    one.busy = true;
    let answer = null;
    try {
      answer = await discard(one.id, one.print);
    } catch {}
    one.busy = false;
    if (answer?.ok) {
      hollow = null;
      say('הבועה התפוצצה. אפשר לבקש מ' + sister + ' בועה חדשה');
      stage.told({ ...signs, waiting: signs.waiting === one.id ? null : signs.waiting });
    } else if (answer?.error === 'kept') {
      // Only what arrived here was damaged.
      hollow = null;
      say('הבועה שלמה. אפשר לנסות להקשיב שוב');
    } else say('אין חיבור כרגע. הבועה תחכה לך');
  }
  // Now, and only now, it may be deleted.
  async function thank() {
    const id = heard;
    if (!id || thank.busy) return;
    thank.busy = true;
    try {
      const { ok } = await forget(id);
      if (ok) stage.told({ ...signs, waiting: signs.waiting === id ? null : signs.waiting });
    } catch {}
    thank.busy = false;
  }

  // ---- The way over the bridge ---------------------------------------------
  const lasts = still ? 6.5 : 9.8,
    [rises, sinks] = [2.4, 3];
  function depart() {
    letter = null;
    stage.open();
    to(mine, 'fly');
    path = course(player, mine.at, mine.r);
    mine.film.kick(0.8, -0.6, 0.7, 1);
    shine(mine.at);
    sing([4, 5, 7]);
    // She sees it off, unless she is somewhere else by now.
    if (scenery?.k || (stage.idle() && stage.near() < 6)) {
      scenery = { what: 'fly', since: t, k: 1 };
      stage.wave();
    } else say('הבועה בדרך ל' + sister);
  }
  // Slowly away, then even, and slowly down: the share of the way after `age`.
  function along(age) {
    const slow = (q) => q ** 3 - q ** 4 / 2,
      whole = lasts - (rises + sinks) / 2;
    if (age < rises) return (rises * slow(Math.max(0, age) / rises)) / whole;
    if (age < lasts - sinks) return (age - rises / 2) / whole;
    return 1 - (sinks * slow(Math.max(0, lasts - age) / sinks)) / whole;
  }

  // ---- One moment ----------------------------------------------------------
  // Hanging in the ring, with its wall `h` before it.
  function hang(bubble, h, { ring, n }) {
    const { r, out } = cap(h),
      { u } = bubble.film;
    bubble.r = r;
    bubble.at.copy(ring).addScaledVector(n, out);
    u.cut.value = [n.x, n.y, n.z, -out / r];
    u.source.value.copy(n).negate();
    // A shallow cap has no light around it yet.
    bubble.light = 0.4 * ease((h / r - 0.7) / 0.7);
  }
  // The air is never quite still.
  const sway = ({ film }, a) => (still ? [0, 0, 0] : [0.1 * Math.sin(t * 0.83 + film.u.seed.value) * a, 0.09 * Math.sin(t * 1.27 + film.u.seed.value) * a, 0.07 * Math.sin(t * 0.61 + 2) * a]);
  // On its way up it rises first, and on its way down it comes forward first:
  // so it never touches the ring.
  function rest(bubble, { x, y, z }, r, dt, rate = 2.2, air = 1) {
    const { at } = bubble,
      [a, b, c] = sway(bubble, air),
      k = near(rate, dt),
      side = near(rate * (at.y > y + 0.25 ? 2 : at.y < y - 0.25 ? 0.5 : 1), dt);
    at.set(mix(at.x, x + a, side), mix(at.y, y + b, k), mix(at.z, z + c, side));
    bubble.r = mix(bubble.r, r, k);
  }
  // A louder moment than the last one pushes the film.
  function tremble(bubble, level) {
    if (level > bubble.loud + 0.2) bubble.film.kick(0.3 * level, 0.16, -0.14, 0.5 * level);
    bubble.loud = mix(bubble.loud, level, 0.5);
  }
  function outgoing(dt) {
    const age = t - mine.since,
      { film } = mine,
      { n } = home;
    let inside = [0, 0],
      heart = 0,
      level = 0;
    mine.clear = mix(mine.clear, 1, near(9, dt));
    if (mine.is === 'ask') hang(mine, 0.18 + (still ? 0 : 0.05 * Math.sin(age * 3.6)), home);
    else if (mine.is === 'speak') {
      // Five seconds, one number for each. The bubble swells from the first to
      // the last, and trembles with her voice.
      const left = take?.left() ?? 0,
        now = clamp(Math.ceil(left), 1, spoken),
        q = clamp(now - left, 0, 1);
      level = sounding.level;
      hang(mine, mix(0.2, swell(1 - left / spoken, still), ease(age / 0.35)) + 0.05 * level, home);
      tremble(mine, level);
      inside = [now, ease(q / 0.14) * (1 - ease((q - 0.86) / 0.14)), (0.7 + 0.32 * ease(q / 0.2) + 0.05 * q) * (1 + (0.26 * left) / spoken), 0.85 * ease((q - 0.74) / 0.26)];
    } else if (mine.is === 'close') {
      // The film closes behind her voice, and the bubble comes off the ring.
      const k = ease(age / 0.5);
      rest(mine, home.free, blown, dt, 4, 0.5);
      film.u.cut.value = [n.x, n.y, n.z, mix(film.u.cut.value[3], -1.1, k)];
      film.u.pull.value = [n.x, n.y, n.z, 1 + 0.1 * Math.sin(k * pi)];
      heart = ease((age - 0.2) / 0.4);
      if (age > 0.65) {
        to(mine, 'send');
        stage.prepare();
      }
    } else if (mine.is === 'send') {
      // Without a connection it goes up and waits there, over the station.
      const patient = letter?.tries > 1;
      rest(mine, patient ? home.above : home.free, patient ? resting : blown, dt, patient ? 1.4 : 2.6);
      mine.light = 0.5 + (still ? 0 : 0.2 * Math.sin(age * 3));
      heart = 1;
      if (letter?.kept) depart();
      else if (letter && !letter.busy) {
        if (t > letter.until) {
          drop();
          say('לא הצלחנו לשלוח את הבועה. אפשר לנסות שוב');
        } else if (t > letter.next) post();
      }
    } else if (mine.is === 'fly') {
      const f = along(age),
        air = Math.sin(pi * f),
        [x, y, z] = sway(mine, 2.4 * air);
      path.at(f, mine.at);
      mine.at.set(mine.at.x + x, mine.at.y + y + (still ? 0 : 0.16 * air * Math.sin(t * 2.1)), mine.at.z + z);
      mine.r = path.r(f);
      const { x: over } = mine.at;
      stain.position.set(over, deck(over) + 0.05, clamp(mine.at.z * 0.4, -0.45, 0.45));
      stain.rotation.set(-pi / 2, 0, Math.atan((deck(over + 0.3) - deck(over - 0.3)) / 0.6));
      stain.scale.setScalar(1.05 * mine.r);
      stain.material.opacity = 0.55 * ease((over - west - 0.6) / 2.6) * ease((east - over - 0.6) / 2.6);
      mine.light = 0.55 + 0.35 * air;
      heart = 1;
      if (age >= lasts) {
        to(mine, 'there');
        film.kick(-1, 0.3, 0.3, 0.6);
        shine(mine.at);
        sing([7, 5, 7]);
        say('הבועה מחכה ל' + sister);
        if (scenery?.what === 'fly') scenery.landed = t;
      }
    } else if (mine.is === 'there') {
      rest(mine, away.above, resting, dt);
      mine.light = 0.8 + (still ? 0 : 0.15 * Math.sin(t * 1.5));
      heart = 1;
      // Her sister has heard it.
      if (!signs.sent && age > 1.2) vanish(mine);
    } else if (mine.is === 'gone') heart = 1 - ease(age / 0.35);
    if (heart) inside = [0, 0.78 * heart, (0.64 + (still ? 0 : 0.035 * Math.sin(t * 2.6))) * (mine.is === 'gone' ? 1 + age : 1), 0];
    show(mine, dt, inside, level);
  }
  function incoming(dt) {
    const age = t - hers.since,
      { film } = hers,
      beat = still ? 0 : 0.03 * Math.sin(t * 2.4);
    let clear = 0.85,
      size = 0.64 + beat,
      level = 0;
    hers.clear = mix(hers.clear, 1, near(hers.is === 'come' ? 1.6 : 5, dt));
    if (hers.is === 'come' && hailed) {
      // It greets her first (beckon.js), and her companion has seen it then.
      hers.at.copy(home.above);
      hers.light = 0.9;
      if (age > greeted) to(hers, 'wait');
    } else if (hers.is === 'come') {
      // From the side of the bridge, and slower and slower.
      const f = 1 - (1 - clamp(age / 4.8, 0, 1)) ** 2.4,
        air = Math.sin(pi * f),
        [x, y, z] = sway(hers, 2 * air);
      hers.at.set(mix(home.above.x + 11 * way, home.above.x, f) + x, mix(6.3, home.above.y, f) + 0.7 * air + y, mix(home.above.z + 4.2, home.above.z, f) + z);
      hers.r = resting;
      hers.light = 0.9;
      if (f === 1) {
        to(hers, 'wait');
        film.kick(-0.9, 0.3, 0.3, 0.5);
      }
    } else if (hers.is === 'wait' || hers.is === 'back') {
      rest(hers, home.above, resting, dt, hers.is === 'back' ? 1.8 : 3);
      hers.light = 0.85 + (still ? 0 : 0.18 * Math.sin(t * 1.5));
      if (hers.is === 'back' && age > 2) to(hers, 'wait');
    } else if (hers.is === 'call' || hers.is === 'sing') {
      // It comes down to her, and her sister's voice runs over the film.
      level = sounding.level;
      rest(hers, home.free, blown * 0.98, dt, 3.2, 0.5);
      film.u.source.value.copy(camera.position).sub(hers.at).normalize();
      tremble(hers, level);
      size = 0.72 + beat + 0.2 * level;
      hers.light = 0.8 + 0.4 * level;
    } else if (hers.is === 'gone') {
      clear = 0.85 * (1 - ease(age / 0.4));
      size = 0.72 * (1 + age);
    }
    show(hers, dt, [0, clear, size, 0], level);
  }
  // Hands everything over to the film.
  function show(bubble, dt, inside, level) {
    const { film, at, before, is } = bubble,
      { u, mesh } = film,
      age = t - bubble.since;
    mesh.position.copy(at);
    mesh.scale.setScalar(bubble.r);
    film.world(ease((at.x - midpoint + 7) / 14));
    film.sign(...inside);
    if (!['ask', 'speak', 'close'].includes(is) && !(is === 'gone' && u.cut.value[3] > -1)) u.cut.value = [0, 0, 1, -3];
    // It dissolves from the top.
    u.gone.value = is === 'gone' ? clamp(age / 0.75, 0, 1) : 0;
    // The breeze draws it out a little, along its way.
    const [dx, dy, dz] = [at.x - before.x, at.y - before.y, at.z - before.z],
      far = Math.hypot(dx, dy, dz);
    if (dt && !still && far > dt * 0.05 && far < dt * 30 && ['fly', 'come', 'send', 'there', 'wait', 'back'].includes(is))
      u.pull.value = [dx / far, dy / far, dz / far, mix(u.pull.value[3], 1 + clamp((far / dt) * 0.022, 0, 0.09), near(4, dt))];
    else if (is !== 'close') u.pull.value[3] = mix(u.pull.value[3], 1, near(6, dt));
    before.copy(at);
    u.power.value = bubble.clear;
    u.shine.value = bubble.light;
    film.update(t, dt, { level, pixel: stage.pixel(), still });
    if (is === 'gone' && age > 0.8) to(bubble, '');
  }

  // ---- The way to it -------------------------------------------------------
  // Whether she sees the place over her station anyway, and well enough.
  const beholds = () => beckon(camera, stage.room(), home.above, resting).leads < 0.3;
  // Where her sister's bubble is shown, once the camera has its place for this
  // picture. As long as she cannot see her station it comes to her (beckon.js).
  function lead(dt) {
    const { film, is } = hers,
      { mesh, u } = film,
      waits = ['come', 'wait', 'back'].includes(is);
    sign = null;
    if (!is) {
      mesh.visible = false;
      ahead.set(t, 0);
      return;
    }
    const age = hailed ? t - hailed.since : greeted,
      { greets, beyond, swells, clear } = greeting(age, hailed?.arrives, still),
      { x, y, r, leads, dx, dy, at, size } = beckon(camera, stage.room(), hers.at, hers.r, { greets, beyond, own: ease(eye) });
    mesh.visible = leads > 0 || !!stage.land(player)?.world.visible;
    // What waits has to be found, in its own place as well.
    u.shade.value = mix(u.shade.value, waits ? Math.max(0.5, leads) : 0, near(4, dt));
    // While she is in the middle of something it does not lead her away.
    hush = mix(hush, stage.free() ? 1 : 0, near(6, dt));
    const calls = leads * (1 - greets) * (still ? 0 : 1),
      push = nudge(t) * calls,
      right = vec(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 0),
      up = vec(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1),
      way = right.clone().multiplyScalar(dx).addScaledVector(up, dy);
    ahead.set(t, waits && (dx || dy) ? 0.95 * calls * hush * hers.clear : 0);
    if (!leads) return;
    const air = still ? 0 : size * leads;
    mesh.position
      .copy(at)
      .addScaledVector(way, 0.36 * size * push)
      .addScaledVector(up, 0.1 * air * Math.sin(t * 1.9))
      .addScaledVector(right, 0.06 * air * Math.sin(t * 1.2 + 1));
    mesh.scale.setScalar(size * swells);
    u.fine.value = stage.pixel() / (size * swells);
    u.power.value = hers.clear * clear * mix(1, hush, leads);
    u.shine.value = mix(u.shine.value, 1.2 + 0.4 * push, leads);
    if (push > 0.01) u.pull.value = [way.x, way.y, way.z, 1 + 0.11 * push];
    if (!waits) return;
    if (leads > 0.3 && hush > 0.5) sign = { x, y, r };
    // The light of her voice is larger in a small bubble.
    const { value } = u.number;
    value[1] = mix(value[1], 1, leads);
    value[2] = mix(value[2], 0.8 + (still ? 0 : 0.05 * Math.sin(t * 2.4)), leads);
    ahead.mesh.position.copy(mesh.position).addScaledVector(way, 0.95 * size);
    ahead.mesh.scale.setScalar(size);
    ahead.mesh.quaternion.copy(camera.quaternion);
    ahead.mesh.rotateZ(Math.atan2(dy, dx));
    if (hailed && !hailed.shone && hush > 0.5 && age > (hailed.arrives ? 1.7 : 0.3)) {
      hailed.shone = true;
      shine(mesh.position);
    }
  }

  // ---- The camera ----------------------------------------------------------
  function turnCamera(dt) {
    if (!scenery) return;
    const { what, landed, k } = scenery;
    if (what === 'speak' && ((!take && !letter) || letter?.tries > 1)) lookBack();
    if (what === 'hear' && !voice && t - hers.since > 1.2) lookBack();
    if (landed && t - landed > 1.5) lookBack();
    // Her own view is near, or all the way back over the bridge.
    const far = what === 'fly' ? clamp(Math.abs(mine.at.x - stage.here().x) / 22, 0.3, 1) : 0.4;
    // Without motion the picture changes at once instead of travelling.
    scenery.cut = still && (k !== eye || scenery.since === t);
    eye = still ? k : clamp(eye + ((k ? 1 : -1) * dt) / (k ? 0.75 : 0.5 + 1.7 * far), 0, 1);
    // On the way back it stands further off for a moment, to show both ends.
    scenery.back = k || what !== 'fly' || still ? 0 : Math.sin(pi * eye) * far * 11;
    if (!k && !eye && !scenery.cut) scenery = null;
  }
  // Where it looks from while something happens here. `k` is how much of that
  // it takes over from the usual view of her, and `x` moves the sky as well.
  function view(aspect) {
    if (!scenery) return null;
    const upright = aspect < 1,
      // From a little to the side, so that the lamp of the bridge does not stand
      // before the bubble. A small companion would be behind a tree there.
      seen = { k: ease(eye), yaw: -(0.04 + 0.22 * ease((stage.tall() - 2.3) / 0.7)) * way, x: home.ring.x - 0.05 * way, y: 2.5, z: home.ring.z, w: upright ? 6 : Math.max(9.6, aspect * 6.1), tilt: 0.42, back: scenery.back ?? 0, cut: scenery.cut };
    if (scenery.what !== 'fly') return seen;
    if (still) return { ...seen, yaw: 0, x: midpoint, y: 2.6, z: -1.5, w: Math.max(33, aspect * 15), tilt: 0.45 };
    // It starts at the station, stays with the bubble and the bridge below it,
    // and comes to rest where it lands.
    const off = ease((t - scenery.since) / 2.2),
      f = mine.is === 'fly' ? along(t - mine.since) : 1,
      land = ease((f - 0.7) / 0.3),
      wide = upright ? mix(9.6, 7.6, land) : mix(Math.max(16, aspect * 9.4), Math.max(12, aspect * 7.4), land);
    return {
      ...seen,
      x: mix(seen.x, mine.at.x + 0.9 * way * Math.sin(pi * f), off),
      y: mix(seen.y, mine.at.y - mix(1.15, upright ? 0.85 : 0.15, land), off),
      z: mix(seen.z, mine.at.z * 0.72 - 0.4, off),
      w: mix(seen.w, wide, off),
      yaw: seen.yaw * (1 - off),
      tilt: 0.42 + 0.04 * Math.sin(pi * f),
    };
  }

  return {
    // Comes with every look at the server.
    set(next) {
      signs = next;
      if (letter && signs.sent === letter.id) letter.kept = true;
      // The way is open again, so what was held back tries once more.
      else if (letter) letter.next = Math.min(letter.next, t);
      if (heard && signs.waiting === heard) thank();
    },
    update(dt) {
      t = stage.now();
      if (hollow) hollow.shown ??= performance.now();
      if (online !== navigator.onLine) {
        online = navigator.onLine;
        if (online && letter) letter.next = t;
      }
      const waits = signs.waiting && signs.waiting !== heard;
      if (waits && !hers.is) {
        // It was here before her, or it arrives, when she has time for it. Where
        // the station is in the picture she sees it arrive there.
        const first = signs.waiting === stage.early,
          there = beholds();
        if ((there || stage.free()) && (first || (!take && !letter && !scenery && mine.is !== 'fly'))) {
          hers.at.copy(home.above);
          hers.r = resting;
          hers.clear = 0;
          to(hers, first || still ? 'wait' : 'come');
          hailed = first || !there ? { since: t, arrives: !first } : null;
          if (!first) sing([5, 7, 4, 7]);
          else if (!still) hers.film.kick(-1.1, 0.7, 0.5, 0.9);
        }
      } else if (!waits && ['wait', 'come', 'back'].includes(hers.is)) vanish(hers);
      // Her own one, as long as it waits over there and can be seen.
      if (signs.sent && !mine.is && stage.land(guest)) {
        mine.at.copy(away.above);
        mine.r = resting;
        mine.clear = 0;
        to(mine, 'there');
      }
      sounding.level = mix(sounding.level, (take ?? voice)?.level() ?? 0, near(22, dt));
      if (mine.is) outgoing(dt);
      if (hers.is) incoming(dt);
      mine.film.mesh.visible = !!mine.is && (mine.is !== 'there' || !!stage.land(guest)?.world.visible);
      stain.visible = mine.is === 'fly' && stain.material.opacity > 0.01;
      drops.set(t - popped, t - popped < 2.2 ? 0.9 : 0);
      glitter.set(t - shone, t - shone < 2.2 ? 1 : 0);
      trail.update(t, () => [mine.at], mine.is === 'fly' && !still, 0.55, camera);
      while (song.length && song[0][0] <= t) stage.note(song.shift()[1]);
      if (words) {
        stage.say(...words);
        words = null;
      }
      turnCamera(dt);
      // There is soap in a ring while nothing from there is on its way or
      // waits to be heard.
      for (const [id, taken] of [[player, (mine.is && mine.is !== 'gone') || signs.sent], [guest, waits]]) {
        const blower = stage.land(id)?.blower;
        if (blower) blower.film = !taken;
      }
    },
    view,
    frame(dt) {
      lead(dt);
      places = recall(places, sign, t);
    },
    // Whether a touch there is one on the bubble that shows her the way.
    touched: (x, y) => touched(places, x, y),
    // What her button at the station says while something is on its way.
    offer() {
      if (letter) return letter.busy || letter.kept || letter.next < Infinity ? ['wait', 'רגע'] : ['bubble', 'לנסות שוב'];
      if (mine.is === 'fly') return ['wait', 'בדרך'];
      if (hollow?.busy) return ['wait', 'רגע'];
    },
    // What she can choose from while a bubble without a sound waits. The button
    // itself always listens once more.
    get choices() {
      return hollow && !hollow.busy && hollow.id === signs.waiting ? ['listen', 'pop'] : [];
    },
    letGo,
    // She has asked for it, standing at the station.
    use() {
      if (take || voice || mine.is === 'fly' || hollow?.busy) return;
      if (letter) return post();
      if (signs.waiting && signs.waiting !== heard) return hear();
      if (signs.sent) return say('הבועה שלך עוד מחכה ל' + sister);
      if (stage.left() < 8) return say('כבר ערב. נפריח בועה בפעם הבאה');
      speak();
    },
    // She does something else.
    leave() {
      take?.stop();
      voice?.stop();
      lookBack();
    },
    // The sun has set. What was not sent yet is not sent any more.
    sunset() {
      take?.stop();
      voice?.stop();
      lookBack();
      if (letter && !letter.kept) drop();
    },
    // Whether this one was heard already, even if the Worker does not know it.
    knows: (id) => id === heard,
    // While she speaks or listens a stray touch changes nothing, and in the
    // first moment not even the button does.
    get busy() {
      return !!take || !!voice;
    },
    get young() {
      return performance.now() - began < 600;
    },
    get watching() {
      return scenery?.what === 'fly' && !!scenery.k;
    },
    get turned() {
      return !!scenery?.k;
    },
    get ending() {
      return voice ? 'לעצור' : 'לבטל';
    },
    get state() {
      return { mine: mine.is, size: mine.r, hers: hers.is, sign };
    },
    remove() {
      for (const mesh of [mine.film.mesh, hers.film.mesh, drops.mesh, glitter.mesh, ahead.mesh, trail.mesh, stain]) release(mesh);
    },
  };
}
