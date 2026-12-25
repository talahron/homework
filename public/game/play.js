import { giftsLayer } from './gifts.js';
import * as T from './three.js';
import { children, other } from './catalog.js';
import { buildIsland, buildSky } from './island.js';
import { buildBridge } from './bridge.js';
import { activities as createActivities, choice, samePlace } from './activities.js';
import { attendant } from './blower.js';
import { aside, callNames, companion, createSecond, eggSpot, facing, friendSpot, gap, hatched, hostess, pairs, tend, visitors, waiting, wear } from './companions.js';
import { motion, wake } from './effects.js';
import { ease as smooth, signature } from './gestures.js';
import { primer } from './primer.js';
import { backstage } from './rig.js';
import { tray } from './props.js';
import { footing, nearness, offered, routines } from './routines.js';
import { captions } from './vistas.js';
import { enchanter } from './wand.js';
import {
  origin,
  west,
  east,
  midpoint,
  span,
  walkingSpeed,
  arrival,
  onIsland,
  onBridge,
  side,
  deck,
  crossing,
  advance,
  route,
  roomPath,
  roomStep,
} from './route.js';
import { back, front, ground, inHome, left, step, width as houseWidth } from './home.js';
import { createCreature } from './creature.js';
import { clamp, clock, dispose, joints, mood, pi, release, spark, tau, vec } from './shape.js';
import { CHAPTER_ONE_STAGES, subjects } from '../progression.js';
import { $, button, inputs, sound } from './controls.js';
import { bedtime, noon } from './daylight.js';
import { visit } from './sundial.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const mix = (from, to, k) => from + (to - from) * k;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const labels = ['כוכב קטן נפל אל האגם.', 'חתולה עם כנפיים משתה אותו.', 'דרקונית ורודה החזירה אותו לשמיים.'];
// The small choices that some activities offer, and how to leave the others.
const words = {
  cup: 'לשתות', soap: 'לשטוף כפות', pancake: 'פנקייק', soup: 'מרק', apple: 'תפוח', melon: 'אבטיח', cake: 'עוגה', juice: 'מיץ',
  bow: 'סרט', hat: 'כובע', wreath: 'זר', bare: 'בלי', heart: 'חברות', sun: 'שמיים', mountain: 'הרים', flower: 'פרחים',
  highfive: 'כיף!', nuzzle: 'חיבוק', duet: 'ריקוד', listen: 'להקשיב', pop: 'לפוצץ',
};
const leaving = { swim: 'לצאת', sleep: 'לקום', sit: 'לקום', raft: 'למים!', swing: 'לרדת', scope: 'לחזור' };
const plain = ['swim', 'sit', 'sleep', 'drink', 'water', 'pick'];

// `picture` gives the address of a small drawing: `dragon`, `phoenix-12` …
// `day` is the clock of the visit (daylight.js). `ended` is told that the sun
// has set, and `dark`, a few seconds later, that the night covers everything.
export function createGame(sendGift, picture = (name) => './faces/' + name + '.svg', { day = noon, ended = () => {}, dark = () => {} } = {}) {
  const canvas = document.querySelector('canvas');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
  const camera = new T.OrthographicCamera(-10, 10, 6, -6, 0.1, 400);
  // Shaders are asked for now, while the first look at the world is still on
  // its way. Asking each one whether it worked would mean waiting for it, so
  // that is left to the tests (scripts/game/browser.mjs).
  renderer.debug.checkShaderErrors = false;
  // The places of forty parts need 120 vectors. The oldest chips have room for
  // little more in a shader, and there every part is drawn by itself.
  if (renderer.capabilities.maxVertexUniforms < 200) joints.most = 0;
  const prime = primer(renderer, camera);
  prime('world');
  const pointer = new T.Vector2(),
    ray = new T.Raycaster(),
    plane = new T.Plane(vec(0, 1, 0), 0);
  // The boards of the bridge are touched where they are, not where they are drawn.
  ray.layers.enable(backstage);
  const note = sound();
  motion.reduced = reduced;
  const gifts = giftsLayer(sendGift, toast, note, reduced);
  let giftButton = null;
  let scene,
    land,
    pet,
    residents = [],
    data,
    area,
    target,
    nearest,
    activities,
    engaged = null,
    pose = {},
    elevation = 0;
  // Both companions of the player, and which of them she leads. `p`, `pet`,
  // `angle`, `altitude` and `elevation` always belong to the one in the lead.
  let crew = [],
    lead = 0,
    load = null,
    carry,
    trail,
    winged = false,
    facing = 1,
    // How many frames were shown.
    shown = 0,
    used = null,
    turns = 0;
  const meeting = friendSpot(),
    // What is left of the way down, for somebody who came out of the air over a
    // place where she cannot stand.
    slip = { x: 0, z: 0 };
  let p,
    fly = false,
    altitude = 0,
    jump = { start: -10, seconds: 0.731, height: 0.61 },
    preview = false,
    skyView = false;
  let t = 0,
    last = 0,
    yaw = 0,
    cameraYaw = 0,
    pitch = 0.504,
    cameraPitch = 0.504,
    zoom = 1,
    overview = false,
    pinned = false,
    angle = 0.08;
  let quality = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.35 : 1.5),
    frames = 0,
    elapsed = 0;
  let distance = 20.7,
    focus = vec(0, 2.41, 0),
    first = true,
    toastTimer;
  const particles = [];
  // Whether she may play now.
  const awake = () => day.left() > 0;
  let sky,
    islands,
    bridge,
    openedAt = 0,
    started = false,
    page = 0;
  const deckMeshes = [],
    glow = {},
    told = {},
    shows = {};
  // Whoever helps a child, and every test, can read from the page where she is
  // and what goes on. It is written down only when it has changed.
  function tell(name, value, element = canvas) {
    if (told[name] === value) return false;
    element.dataset[name] = told[name] = value;
    return true;
  }
  function show(id, on) {
    if (shows[id] === !!on) return;
    shows[id] = !!on;
    $(id).hidden = !on;
  }
  function toast(text, seconds = 3.5) {
    clearTimeout(toastTimer);
    $('toast').textContent = text;
    toastTimer = setTimeout(() => {
      $('toast').textContent = '';
    }, seconds * 1000);
  }
  function resize() {
    renderer.setPixelRatio(Math.min(quality, 1650 / Math.max(innerWidth, innerHeight)));
    renderer.setSize(innerWidth, innerHeight, false);
  }
  window.addEventListener('resize', resize);
  resize();
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    $('state').hidden = false;
    $('state').querySelector('p').textContent = 'התצוגה נחה לרגע';
    $('retry').hidden = false;
    $('retry').onclick = () => location.reload();
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  function burst(x, y, z, c = '#fff1bd') {
    if (reduced) return;
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9,
        item = spark(scene, x, y, z, 0.082, c);
      particles.push({ item, x, y, z, dx: Math.cos(a), dz: Math.sin(a), start: t });
    }
  }
  function addIsland(id) {
    const island = buildIsland(scene, id, data.islands[id], { voice: !!data.voice, mine: id === data.player });
    islands[id] = island;
    island.gate = island.spots.find((s) => s.id === 'gate');
    island.beds = island.spots.filter((s) => s.kind === 'sleep');
    if (id !== data.player) residents = visitors(island, id, data.islands[id]);
    else if (island.ids.has('secondEgg')) island.spots.push(eggSpot());
  }
  // Each half of the bridge follows the reading stage of the girl it leads to.
  function raise() {
    if (bridge) release(bridge.root);
    deckMeshes.length = 0;
    bridge = buildBridge(scene, data.player, reduced, deckMeshes, Object.fromEntries(Object.entries(islands).map(([id, { gate }]) => [id, !!gate])));
  }
  // For a bubble that flies over it the bridge opens by itself, and quietly.
  function openBridge(restore = false, quiet = false) {
    if (!bridge) {
      if (!islands[other(data.player)]) addIsland(other(data.player));
      raise();
      sky.warm(renderer);
      openedAt = restore ? t - 2 : t;
      $('map').hidden = false;
      $('travel').setAttribute('aria-pressed', 'true');
      button('travel', 'bridge', 'גשר פתוח');
    }
    // No movement, floor changes, flight changes or queued walk on opening.
    if (!restore && !quiet) {
      target = null;
      preview = true;
      pinned = false;
      yaw = 0;
      note(3);
      toast('לכי אל הגשר וחצי אותו');
    }
  }
  function mount(next) {
    const fresh = !data || next.player !== data.player;
    const restore = !fresh && !!bridge;
    data = next;
    if (subjects.some((s) => next.islands[next.player][s] > CHAPTER_ONE_STAGES)) prime('family');
    if (scene) {
      // Full teardown only when the player changes (demo profile switch).
      // Progress and gift updates are applied incrementally by update().
      sky.dispose();
      caster.drop();
      dispose(scene);
      station.drop();
      camera.clear();
      particles.length = 0;
      renderer.renderLists.dispose();
    }
    scene = new T.Scene();
    // It never moves, and if it says so, only what moves is worked out again.
    scene.matrixAutoUpdate = false;
    scene.add(camera);
    sky = buildSky(scene, camera);
    islands = {};
    deckMeshes.length = 0;
    residents = [];
    bridge = null;
    addIsland(data.player);
    pet = createCreature(scene, data.player, data.islands[data.player]);
    crew = [companion(pet, 0, 0)];
    lead = 0;
    load = trail = used = null;
    winged = false;
    facing = 1;
    carry = tray(scene, data.player === 'beginner');
    meet(data.islands[data.player].math);
    faces();
    if (fresh) {
      area = data.player;
      const ids = islands[area].ids;
      p = { x: origin[area] + (ids.has('egg') && !ids.has('crack') ? 0 : 3.264), z: 0.414, floor: 0 };
      crew[0].p = p;
      preview = false;
      pinned = false;
      overview = innerWidth >= innerHeight;
      angle = 0.08;
      zoom = 1;
      yaw = 0;
      pitch = 0.504;
      first = true;
    }
    $('map').hidden = true;
    button('travel', 'bridge', 'לפתוח גשר');
    $('travel').setAttribute('aria-pressed', 'false');
    if (restore) openBridge(true);
    land = islands[area];
    note.arrive(area);
    if (!land.ids.has('upper')) p.floor = 0;
    target = nearest = null;
    activities = createActivities(scene, pet, reduced, {
      space: data.player === 'beginner',
      camera,
      play: note,
      hush: note.hush,
      wear: (kind) => wear(crew[lead], kind, data.player === 'beginner'),
      // A dish that is ready goes along to the table.
      finish(active) {
        if (active.about.show) return alight(active.about.show.goal);
        const { carry: dish } = active.routine.next?.(active.about) ?? {};
        if (!dish) return;
        load = dish;
        active.about.after = true;
      },
    });
    engaged = null;
    gifts.mount(scene, next);
    clearTimeout(toastTimer);
    $('toast').textContent = '';
    elevation = p.floor * step;
    fly = skyView = false;
    altitude = 0;
    jump.start = -10;
    if (!started) {
      started = true;
      requestAnimationFrame(frame);
    }
    pass(0, area);
    update(0);
    renderer.render(scene, camera);
  }
  // The course of the visit. Until it begins nobody here can be moved, and
  // from sunset on nothing new starts.
  const pass = visit(day, {
    begin() {
      $('ui').hidden = false;
      $('hint').textContent = matchMedia('(pointer: coarse)').matches
        ? 'גררי את העיגול או נגעי באי'
        : 'חצים להליכה · גרירה לסיבוב · רווח לפעולה';
      if (crew[1] && !crew[1].pet.egg) $('hint').textContent += ' · נגיעה בתמונה מחליפה דמות';
      setTimeout(() => {
        $('hint').textContent = '';
      }, 6000);
    },
    // Everything that is held lets go at once. What is going on may end in
    // peace, and a present stays in her hands.
    sunset() {
      input.reset();
      station.sunset();
      caster.sunset();
      fly = preview = false;
      target = null;
      $('hint').textContent = '';
      $('ui').inert = true;
      $('ui').classList.add('asleep');
      note.fade(0, bedtime - 0.6);
      ended();
    },
    // Whoever has nothing else to do lies down where she is.
    lie() {
      if (!activities.current(t) && !skyView && !gifts.held && !load && !pet.egg) activities.perform('sleep', vec(p.x, 0, p.z), t, { dozing: true });
      const other = friend();
      if (other && !other.pet.egg && !other.rest) Object.assign(other, { goal: null, gesture: null, rest: { kind: 'sleep', raise: 0, dozing: true } });
    },
    // More time has come in the last moment: the night draws back.
    sunrise() {
      $('ui').inert = false;
      $('ui').classList.remove('asleep');
      note.fade(1, 1.6);
      for (const who of crew) if (who.rest?.dozing) who.rest = null;
      if (activities.running?.about.dozing) stand();
    },
    dark,
    hour: (name) => tell('hour', name),
  });
  // The second companion arrives with math 11 and grows with it. Only her own
  // stages rebuild her; she stays where she was.
  function meet(math) {
    const old = crew[1],
      next = createSecond(scene, data.player, math);
    if (!next) return;
    if (!old) crew.push(companion(next, origin[data.player] + waiting(next)[0], waiting(next)[1]));
    else {
      release(old.pet.root);
      old.pet = next;
      wear(old, old.wears, data.player === 'beginner');
      if (lead === 1) {
        pet = next;
        activities.setPet(pet);
      }
    }
  }
  const friend = () => crew[1 - lead];
  const playable = () => crew.length > 1 && !crew[1].pet.egg;
  // The two buttons that change companions. Each shows how the homework page
  // draws her at the stage she has reached: a ready picture, not a new one.
  function faces() {
    $('pets').hidden = !playable();
    if (!playable()) return;
    crew.forEach(({ pet: { kind, stage } }, i) => {
      const b = $('pet' + i),
        image = b.firstElementChild,
        source = picture(stage ? kind + '-' + stage : kind);
      b.title = callNames[kind] + ' · ' + signature(stage ?? 14).label;
      b.setAttribute('aria-label', callNames[kind]);
      if (image.getAttribute('src') !== source) image.src = source;
    });
  }
  const shapes = {};
  function grounds() {
    for (const id of Object.keys(islands)) shapes[id] = islands[id].shape;
    return shapes;
  }
  const indoors = (q, island) => !!island.house && (q.floor > 0 || inHome(q.x - island.x, q.z));
  // How high the ground is: a room, the arch of the bridge or a garden deck.
  function level(q, island, inside, onDeck) {
    if (inside) return ground;
    if (onDeck) return deck(q.x);
    let h = 0;
    for (const r of island.rises) h = Math.max(h, r.h * smooth((r.r + 0.22 - Math.hypot(q.x - island.x - r.x, q.z - r.z)) / 0.34));
    return h;
  }
  // The nearest place where she can stand, in a room or on the ground.
  const within = (q, room) => (room ? settle(q, p.floor) : advance(q, q.x, q.z, area, ready(), grounds()));
  // Keep a point inside the room it belongs to.
  function settle(q, floor, island = land) {
    const at = roomStep(island.house.plan[floor], { x: q.x - island.x, z: q.z }, { x: q.x - island.x, z: q.z }, back, front);
    return { x: at.x + island.x, z: at.z };
  }
  const local = () => ({ x: p.x - land.x, z: p.z, floor: p.floor });
  // Whether a spot can be used now: a thing on this island, or the friend.
  const available = (s) => !!s && (s === meeting ? !!meeting.here : land.spots.includes(s));
  function ready() {
    return !!bridge && (reduced || t - openedAt >= 1.6);
  }
  function aim(point, spot) {
    let path;
    if (p.floor) {
      const room = land.house.plan[p.floor],
        to = settle(point, p.floor);
      path = roomPath(room, { x: p.x - land.x, z: p.z }, { x: to.x - land.x, z: to.z }).map((q) => ({ x: q.x + land.x, z: q.z }));
    } else path = route(p, point, area, ready(), grounds());
    path.at(-1).spot = spot;
    target = path;
    preview = false;
    overview = pinned && !spot;
  }
  function stand() {
    if ($('toast').textContent && activities.current(t) === 'read') {
      clearTimeout(toastTimer);
      $('toast').textContent = '';
    }
    gifts.cancel();
    station.leave();
    caster.leave();
    // Whoever leaves a boat in the middle of the lagoon is there, not ashore.
    const show = activities.running?.about.show,
      ashore = activities.stop(t);
    if (ashore && show) alight(ashore);
    else if (ashore) Object.assign(p, { x: ashore.x, z: ashore.z });
    skyView = null;
  }
  // She comes down from a show in the air, or ends it at another place: from
  // now on she stands there, on the grass and never on the roof.
  function alight(q) {
    const at = advance(q, q.x, q.z, area, false, grounds());
    if (land.house && inHome(at.x - land.x, at.z)) at.z = front + 0.9;
    Object.assign(slip, { x: q.x - at.x, z: q.z - at.z });
    Object.assign(p, { x: at.x, z: at.z, floor: 0 });
    altitude = Math.max(0, altitude - level(p, land, false, false));
  }
  function goFloor(floor) {
    stand();
    fly = false;
    p.floor = floor;
    Object.assign(p, settle(p, floor));
    preview = overview = pinned = false;
    target = null;
    burst(p.x, ground + floor * step + 0.31, p.z);
  }
  function approach(s) {
    if (!available(s)) return;
    fly = false;
    if (!p.floor && s.floor) {
      aim({ x: land.x + left + houseWidth / 2, z: front - 0.439 });
      target.at(-1).upstairs = s;
      return;
    }
    if (p.floor !== s.floor) goFloor(s.floor);
    aim(beside(s), s);
  }
  // How near she is to something. What she has just used stays hers for as long
  // as she remains where she stood for it, even beside the next thing.
  function reach(s, here) {
    return s === used?.spot ? -9 : nearness(s, here);
  }
  // Where she stands to use something.
  function beside(s) {
    const x = land.x + s.x,
      room = s.floor || (land.house && inHome(s.x, s.z));
    if (s === meeting) {
      const d = lead ? -1 : 1;
      return { x: x + d * gap(pairs[s.pick % pairs.length], crew[lead], friend(), room), z: s.z };
    }
    if (routines[s.kind]) {
      const [dx, dz] = footing(s, pet.long, room),
        at = { x: x + dx, z: s.z + dz };
      return room ? settle(at, s.floor) : at;
    }
    const dx =
      s.kind === 'greet' ? (p.x > x ? 2.95 : -2.95) : s.kind === 'drink' ? 0.76 : s.kind === 'sleep' ? 0.371 : 0;
    const dz =
      { sleep: 0, sit: 0.192, swim: 0, pass: 0.763, drink: 0.349, water: -0.96, pick: -0.96 }[s.kind] ?? 0.476;
    return { x: x + dx, z: s.z + dz };
  }
  function use(s) {
    if (!available(s)) return;
    const meal = s.id === 'table' ? load : null;
    stand();
    fly = false;
    preview = overview = pinned = false;
    if (s === meeting) return play();
    load = null;
    clear(s);
    if (routines[s.kind]) used = { spot: s, x: p.x, z: p.z };
    if (s.kind === 'bubble') {
      // Whatever is still held down belongs to the way here.
      input.reset();
      burst(land.x + s.x, s.y + s.height, s.z);
      return station.use();
    }
    if (meal) {
      activities.begin(s, land, t, { kind: 'eat', food: meal });
      engaged = area;
      return;
    }
    s.last = t;
    s.previous = s.kind;
    note(s.note ?? 4);
    burst(
      land.x + s.x,
      s.y + (s.height || 0.67),
      s.z,
      ['water', 'splash', 'swim'].includes(s.kind) ? '#cafaff' : '#fff2bc',
    );
    activities.begin(s, land, t);
    engaged = area;
    gifts.offer(s, area, t);
    switch (s.kind) {
      case 'sit':
      case 'sleep':
      case 'swim':
        break;
      case 'drink':
        s.kind = 'read';
        s.label = 'לקרוא';
        break;
      case 'pick':
        if (!s.id.startsWith('border')) {
          s.kind = 'water';
          s.label = 'להשקות';
        }
        break;
      case 'water': {
        const butterfly = land.spots.find((item) => item.id === 'butterfly');
        if (butterfly) butterfly.last = t;
        if (s.color) {
          s.kind = 'pick';
          s.label = 'לקטוף';
        }
        break;
      }
      case 'drawer':
      case 'lamp':
      case 'lantern':
        s.open = !s.open;
        break;
      case 'scope':
        toast(captions[land.space ? 'space' : 'mountains'][s.view]);
        break;
      case 'read':
        if (s.id === 'table') {
          s.kind = 'drink';
          s.label = 'לשתות';
        }
        toast(labels[page++ % labels.length] + '  ✧');
        note(7);
        break;
      case 'look':
        skyView = s;
        break;
      case 'pass':
        aim({ x: land.x + s.x, z: p.z > s.z ? s.z - 1.095 : s.z + 1.14 });
        break;
      case 'bounce':
        leap(2.322);
        break;
      case 'greet':
        toast('שלום ' + children[area] + '!');
        break;
    }
  }
  // A jump belongs to whoever makes it: a plain hop, a flutter of wings, or a
  // slow leap in the gravity of the moon.
  function leap(height) {
    const own = pet.leap ?? { seconds: 0.731, height: 0.866 };
    jump = { ...own, start: t, seconds: height ? own.seconds * (pet.leap && !pet.egg ? 1.18 : 1) : own.seconds, height: height ? Math.max(height, own.height * 1.25) : own.height };
  }
  // The friend makes room when something is about to happen where she stands,
  // and gets up when it is her own place that is wanted. A show of wings and
  // light needs a wider stage than a thing to use.
  function clear(s, wide = 1) {
    const other = friend();
    if (!other || other.pet.egg || other.p.floor !== p.floor || side(other.p.x) !== area) return;
    const room = indoors(other.p, land),
      near = (room ? 1.15 : 2.5) * wide,
      thing = { x: land.x + s.x, z: s.z };
    if (other.rest && other.rest.spot !== s) return;
    if (Math.min(dist(other.p, p), dist(other.p, thing)) > near) return;
    other.rest = other.gesture = null;
    other.goal = aside(other.p, [p, thing], (q) => within(q, room), near * 1.15);
  }
  // Something for two. The friend takes the last small step, so that both are
  // at the right distance however crowded the place is.
  function play() {
    const mine = crew[lead],
      other = friend(),
      room = indoors(p, land),
      two = meeting.kind === 'petPlay',
      name = two ? pairs[meeting.pick % pairs.length] : 'hello',
      d = lead ? 1 : -1,
      far = gap(name, mine, other, room),
      to = { x: p.x + d * far, z: p.z };
    meeting.last = t;
    meeting.now = meeting.pick;
    if (two) meeting.pick = (meeting.pick + 1) % pairs.length;
    note(7);
    other.rest = null;
    other.goal = { ...within(to, room), quiet: true, speed: 3.4 };
    const second = lead ? mine : other,
      k = room ? 0.536 : 1;
    activities.perform(name, vec(p.x, 0, p.z), t, {
      side: d,
      long: pet.long,
      friends: true,
      meet: () => {
        const a = second.pet.root.position,
          b = (second === mine ? other : mine).pet.root.position;
        return vec(a.x + (b.x - a.x) * 0.36, a.y + 2.3 * k, a.z + 0.4 * k);
      },
    });
    other.gesture = { name, start: t + (two || reduced ? 0 : 0.3), side: -d };
    meeting.show = activities.running;
    engaged = area;
  }
  // Her own small show, on a tap on her portrait or on herself.
  function magic() {
    if (!playable() || activities.current(t) === 'scope') return;
    stand();
    fly = false;
    target = load = null;
    preview = false;
    const { moves } = signature(pet.stage ?? 14),
      name = moves[turns++ % moves.length];
    note(5);
    clear({ x: p.x - land.x, z: p.z }, 1.5);
    activities.perform(name, vec(p.x, 0, p.z), t, { side: 1, long: pet.long });
    engaged = area;
  }
  // Lead the other companion. The one who stays behind lands, or goes on with
  // what she was doing. Nothing else changes: not the girl, not a present in
  // her hands and not a present on its way to the server.
  function swap(to = 1 - lead) {
    if (!playable() || to === lead || !crew[to]) return;
    const was = crew[lead],
      active = activities.running,
      kind = activities.current(t),
      lagoon = kind === 'raft' && land.spots.find((s) => s.id === 'lagoon'),
      spot = lagoon || active?.spot,
      rest = lagoon ? { kind: 'swim', spot, raise: 0 } : ['sleep', 'sit', 'swim'].includes(kind) ? { kind, spot, raise: spot.height } : null;
    stand();
    activities.drop();
    target = load = null;
    Object.assign(was, { angle, altitude, elevation, rest, was: rest, settled: Number(!!rest), gesture: null, goal: null, next: t + 6 });
    lead = to;
    const now = crew[lead],
      held = now.rest,
      far = Math.abs(now.p.x - p.x) > 26;
    p = now.p;
    pet = now.pet;
    ({ angle, altitude, elevation } = now);
    Object.assign(now, { rest: null, gesture: null, goal: null, settled: 0 });
    facing = 1;
    fly = false;
    jump.start = -10;
    if (side(p.x) !== area) {
      area = side(p.x);
      land = islands[area];
      note.arrive(area);
    }
    activities.setPet(pet);
    // She may be lying in her bed or swimming: then the player finds her so.
    if (held && land.spots.includes(held.spot)) {
      activities.begin(held.spot, land, t - 1, held.kind === 'swim' ? { point: vec(p.x, held.spot.y, p.z) } : {});
      engaged = area;
    }
    preview = false;
    overview = pinned;
    first = first || far;
    note(4);
    toast(callNames[pet.kind]);
    burst(p.x, elevation + 1, p.z);
  }
  function handleGifts() {
    if (!giftButton) return false;
    if (gifts.held && fly) {
      fly = false;
      return true;
    }
    if (!gifts.pending) {
      target = null;
      stand();
      gifts.act();
    }
    return true;
  }
  function action(id) {
    if (!data || !awake()) return;
    $('hint').textContent = '';
    // While she speaks or listens there is only one button, and one that was
    // pressed twice by mistake does not end it at once.
    if (station.busy && (id !== 'action' || station.young)) return;
    if (id === 'travel') return openBridge();
    if (id === 'camera') {
      skyView = false;
      overview = preview || !overview;
      pinned = overview;
      preview = false;
      zoom = 1;
      yaw = 0;
      pitch = 0.504;
      return;
    }
    if (id === 'swap') return swap();
    if (id === 'magic') return magic();
    if (id === 'wand') return caster.tap();
    if (id.startsWith('pick')) return pick(Number(id.slice(4)));
    if (id === 'floor' && !$('floor').hidden) {
      goFloor(p.floor < land.house.plan.length - 1 ? p.floor + 1 : p.floor - 1);
      return;
    }
    if (id === 'floorDown' && !$('floorDown').hidden) {
      goFloor(p.floor - 1);
      return;
    }
    if (id === 'flight' && pet.canFly && !p.floor) {
      stand();
      fly = !fly;
      note(fly ? 7 : 1);
      target = null;
      return;
    }
    if (id === 'gardenAction' && !$('gardenAction').hidden && giftButton?.garden && nearest) {
      target = null;
      if (nearest.kind === 'bubble') approach(nearest);
      else use(nearest);
      return;
    }
    if (id !== 'action') return;
    if (station.watching) return stand();
    if (handleGifts()) return;
    if (activities.current(t) || skyView) {
      const boat = activities.current(t) === 'raft';
      stand();
      if (boat) dive();
      return;
    }
    if (load) {
      const table = land.spots.find((s) => s.id === 'table' && s.floor === p.floor);
      if (table && indoors(p, land)) approach(table);
      else picnic();
      return;
    }
    if (nearest && !fly) {
      target = null;
      if (plain.includes(nearest.kind) || routines[nearest.kind] || nearest === meeting) approach(nearest);
      else use(nearest);
      return;
    }
    if (t - jump.start > jump.seconds) {
      leap();
      note(0);
      burst(p.x, 0.125, p.z);
    }
  }
  // No table nearby: she eats where she stands.
  function picnic() {
    const food = load;
    stand();
    target = load = null;
    activities.perform('eat', vec(p.x, 0, p.z), t, { food });
    engaged = area;
  }
  // From the boat straight into the water.
  function dive() {
    const lagoon = land.spots.find((s) => s.id === 'lagoon');
    if (!lagoon) return;
    // Over the side, with a splash.
    p.x = Math.min(p.x + 1.7, land.x + lagoon.x + 0.9);
    p.z += 0.2;
    jump = { start: t, seconds: 0.5, height: 0.5 };
    note(2);
    burst(p.x, 0.5, p.z, '#cafaff');
    lagoon.last = t;
    activities.begin(lagoon, land, t, { point: vec(p.x, lagoon.y, p.z) });
    engaged = area;
  }
  // One of the small pictures above the buttons.
  function options(s) {
    if (!s) return [];
    if (s === meeting) return meeting.kind === 'petPlay' ? pairs : [];
    return s.choices ?? routines[s.kind]?.choices ?? [];
  }
  function pick(i) {
    const wish = options(nearest)[i];
    if ($('choices').hidden || !wish) return;
    // This one is never remembered as what the button does.
    if (wish === 'pop') return station.letGo();
    nearest.pick = i;
    stand();
    approach(nearest);
  }
  // In portrait the whole bridge can be thinner than a fingertip. Allow
  // near misses around the visible edge, without attracting taps on land.
  function nearbyBoard(x, y) {
    if (!matchMedia('(pointer: coarse)').matches) return;
    const projected = vec(0, 0, 0);
    let best = 22,
      destination;
    for (let i = 0; i <= 48; i++) {
      const u = west + (span * i) / 48;
      for (const z of [-1.86, 0, 1.86]) {
        projected.set(u, deck(u), z).project(camera);
        const d = Math.hypot(((projected.x + 1) * innerWidth) / 2 - x, ((1 - projected.y) * innerHeight) / 2 - y);
        if (d < best) {
          best = d;
          destination = { x: u, z: 0 };
        }
      }
    }
    return destination;
  }
  function tap(x, y) {
    if (!scene || !awake() || station.busy) return;
    $('hint').textContent = '';
    if (skyView || station.watching) {
      stand();
      return;
    }
    // Her sister's bubble shows her the way, and a touch on it is enough.
    if (station.touched(x, y)) return toStation();
    let picked = null,
      best = Infinity;
    for (const s of gifts.held || gifts.pending ? [] : meeting.here ? [...land.spots, meeting] : land.spots) {
      if (s.floor && !land.house.floors[s.floor].visible) continue;
      const v = vec(land.x + s.x, s.y + (s.kind === 'look' ? 1.89 : s.height), s.z).project(camera);
      const dx = ((v.x + 1) * innerWidth) / 2 - x,
        dy = ((1 - v.y) * innerHeight) / 2 - y;
      const score =
        Math.hypot(dx, dy) / Math.max(overview || preview ? 10 : 18, (innerWidth * s.radius) / distance);
      if (score <= 1.17 && score < best) {
        best = score;
        picked = s;
      }
    }
    // A tap on a gift walks to it. Only the contextual button can take it.
    if (!fly)
      for (const gift of gifts.targets(area)) {
        const v = vec(land.x + gift.x, 0.6, gift.z).project(camera);
        const d = Math.hypot(((v.x + 1) * innerWidth) / 2 - x, ((1 - v.y) * innerHeight) / 2 - y);
        const score = d / Math.max(overview || preview ? 11 : 19, (innerWidth * 0.63) / distance);
        if (score < 1.17 && score < best) {
          best = score;
          picked = { gift };
        }
      }
    // A tap on the companion herself is a tap on her portrait.
    if (playable() && !fly && !overview && !preview && best > 0.6) {
      const v = pet.head.localToWorld(vec(0, 0, 0)).project(camera);
      if (Math.hypot(((v.x + 1) * innerWidth) / 2 - x, ((1 - v.y) * innerHeight) / 2 - y) < Math.max(20, (innerWidth * 0.8) / distance)) return magic();
    }
    stand();
    if (picked?.gift) {
      if (p.floor) goFloor(0);
      aim({ x: land.x + picked.gift.x, z: picked.gift.z - 1.08 });
      return;
    }
    if (picked) {
      if (picked.color && area === data.player) {
        pinned = false;
        if (p.floor) goFloor(0);
        aim({ x: land.x + picked.x, z: picked.z - 0.85 });
      } else if (picked.kind === 'bubble' && reach(picked, local()) > offered) {
        // From afar she only goes there. The microphone is never asked for by a
        // touch that may have meant the way.
        if (p.floor) goFloor(0);
        fly = false;
        aim(beside(picked));
      } else approach(picked);
      return;
    }
    pointer.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight);
    ray.setFromCamera(pointer, camera);
    // Intersect the actual raised planks before the horizontal ground plane.
    if (ready()) {
      const hit = ray.intersectObjects(deckMeshes, false)[0];
      if (hit) {
        if (p.floor) goFloor(0);
        aim(hit.point);
        return;
      }
    }
    plane.constant = p.floor ? -(p.floor * step + ground) : 0;
    let point = ray.ray.intersectPlane(plane, vec(0, 0, 0));
    if (!point) return;
    const storey = p.floor && land.house.plan[p.floor];
    if (p.floor && !(point.x - land.x >= storey.left && point.x - land.x <= storey.left + storey.width && point.z >= back && point.z <= front)) {
      goFloor(0);
      plane.constant = 0;
      point = ray.ray.intersectPlane(plane, vec(0, 0, 0));
    }
    if (!ready() || onIsland(point.x, point.z, side(point.x), grounds()[side(point.x)]) || (crossing(point.x) && Math.abs(point.z) < 2.3))
      aim(point);
    else {
      const board = nearbyBoard(x, y);
      if (board) aim(board);
      else if (!onBridge(p)) aim({ x: land.x + clamp(point.x - land.x, -21, 21), z: point.z });
    }
  }
  // What the buttons leave free of the picture, in pixels: from both sides, from
  // above and from below. It changes only when the screen is turned.
  const free = {};
  function room() {
    if (free.width === innerWidth && free.height === innerHeight) return free;
    const box = (id) => $(id).getBoundingClientRect(),
      stick = box('joystick'),
      b = stick.height / 2.25,
      ground = innerHeight - stick.bottom;
    return Object.assign(free, {
      width: innerWidth,
      height: innerHeight,
      side: Math.max(stick.left, innerWidth - box('actions').right) + 16,
      above: box('audio').bottom + 12,
      // Above the stick there may be one more button, and above the others the
      // things to choose from.
      below: ground + (innerWidth > 520 ? 3.5 * b + 20 : 5.2 * b + 24),
    });
  }
  // To the bubble that waits for her, from wherever she is.
  function toStation() {
    const { x, blower } = islands[data.player],
      [dx, dz] = footing(blower.spot, pet.long, false);
    stand();
    if (p.floor) goFloor(0);
    fly = false;
    aim({ x: x + blower.spot.x + dx, z: blower.spot.z + dz });
  }
  // The bubble blower, and what it may ask of the game (bubbles.js).
  const station = attendant({
    renderer,
    camera,
    note,
    still: reduced,
    say: toast,
    get scene() {
      return scene;
    },
    get player() {
      return data.player;
    },
    now: () => t,
    // How much of the visit is left, in seconds.
    left: () => day.left() / 1000,
    here: () => p,
    land: (id) => islands[id],
    // Quiet moments have come, after the first pictures.
    settled: () => shown > 45,
    idle: () => !target && !fly && !activities.current(t),
    free: () => awake() && !activities.current(t) && !skyView && !caster.open,
    room,
    // The width of one point of the picture.
    pixel: () => distance / canvas.width,
    tall: () => (pet.egg ? 0 : pet.height),
    // Nothing else sounds while a voice is recorded or heard.
    quiet: (on) => awake() && note.fade(on ? 0 : 1, on ? 0.3 : 0.9),
    begin(voice) {
      activities.begin(land.blower.spot, land, t, { voice });
      engaged = area;
    },
    end() {
      if (activities.current(t) === 'bubble') activities.stop(t);
    },
    wave() {
      if (!station.busy && !activities.current(t) && !target) activities.perform('farewell', vec(p.x, 0, p.z), t, { side: -1, long: pet.long });
    },
    // The other world is built ahead, in a moment when nothing much moves.
    prepare: () => islands[other(data.player)] ?? addIsland(other(data.player)),
    open: () => openBridge(false, true),
  });
  // The magic wand, and what a show may ask of the game (spells.js).
  const caster = enchanter({
    renderer,
    camera,
    note,
    still: reduced,
    say: toast,
    // The shows are drawn with the lights of a flight and of the activities.
    // Whoever is quick opens the menu before the quiet moment for them comes.
    prime: () => prime('play'),
    get scene() {
      return scene;
    },
    get pet() {
      return pet;
    },
    // Which of her two companions she leads, and what the other one is called.
    get lead() {
      return lead;
    },
    get friend() {
      return callNames[crew[1 - lead]?.pet.kind ?? pet.kind];
    },
    get player() {
      return data.player;
    },
    get land() {
      return land;
    },
    // How high above the grass she is: in the air, or on a deck of the garden.
    get height() {
      return altitude + level(p, land, false, false);
    },
    get outfit() {
      return crew[lead].dressed;
    },
    now: () => t,
    here: () => p,
    awake,
    // Whether she has her paws free. A present, a dish and whatever else she is
    // busy with come first.
    free: () => !pet.egg && !gifts.held && !gifts.pending && !load && !skyView && !station.busy && !station.watching && !activities.current(t),
    // A show needs the open sky and firm ground: out of the house and off the
    // bridge she walks before it begins.
    outside: () => !indoors(p, land) && !crossing(p.x),
    out(then) {
      if (crossing(p.x)) aim({ x: p.x < midpoint ? west - 2.4 : east + 2.4, z: 0 });
      else {
        if (p.floor) goFloor(0);
        aim({ x: land.x + left + houseWidth / 2, z: front + 1.3 });
      }
      target.at(-1).then = then;
    },
    perform(show) {
      stand();
      fly = preview = false;
      target = null;
      jump.start = -10;
      activities.perform('spell', vec(p.x, 0, p.z), t, { show, side: show.hand, long: pet.long });
      engaged = area;
      const other = friend();
      if (other && !other.pet.egg && !other.rest && !other.p.floor && side(other.p.x) === area && !indoors(other.p, land)) {
        const seat = show.audience(other.p, other.pet.long > 0);
        if (seat) Object.assign(other, { gesture: null, goal: seat });
      }
    },
    stop: () => activities.current(t) === 'spell' && stand(),
    // For how long this show has been running, or -1.
    held: (show) => (show && activities.current(t) && activities.running.about.show === show ? t - activities.running.start : -1),
  });
  const input = inputs(
    canvas,
    action,
    tap,
    (dx, dy) => {
      if (!awake()) return;
      preview = false;
      yaw = clamp(yaw - dx * 0.006, -1.02, 1.02);
      pitch = clamp(pitch + dy * 0.004, 0.196, 0.856);
    },
    (delta) => {
      if (!awake()) return;
      pinned = preview = overview = false;
      zoom = clamp(zoom + delta * 0.00082, 0.518, 1.113);
    },
  );
  for (const id of ['travel', 'camera', 'wand', 'action', 'flight', 'floor', 'floorDown', 'gardenAction', 'pick0', 'pick1', 'pick2', 'pick3']) $(id).onclick = () => action(id);
  for (const i of [0, 1]) $('pet' + i).onclick = () => awake() && (i === lead ? magic() : swap(i));
  // Everything about the companion who is not in the lead, for one frame.
  function accompany(dt) {
    const other = friend();
    meeting.here = false;
    if (!other) return;
    const { p: q } = other,
      home = islands[side(q.x)],
      inside = indoors(q, home),
      deckHere = ready() && onBridge(q),
      together = home === land && q.floor === p.floor,
      d = dist(q, p),
      shown = home.world.visible && (!q.floor || home.house.floors[q.floor].visible);
    other.elevation = mix(other.elevation, inside ? q.floor * step : 0, 1 - Math.exp(-dt * 8));
    const base = level(q, home, inside, deckHere) + other.elevation;
    other.pet.root.visible = shown;
    if (other.pet.egg) {
      // Not hatched yet: it hums, leans over when somebody comes close and
      // rocks under her hand.
      other.pet.root.position.set(q.x, base, q.z);
      other.pet.root.rotation.y = other.angle;
      if (shown)
        other.pet.update(reduced ? 1 : t, {
          near: together && !reduced ? smooth((4.4 - d) / 2.6) : 0,
          touch: !reduced && activities.current(t) === 'touch' ? pose.weight * smooth((2.5 - pose.held) / 0.8) : 0,
        });
      return;
    }
    if (!shown && !other.goal) return;
    const slope = deckHere ? Math.atan((deck(q.x + 0.4) - deck(q.x - 0.4)) / 0.8) : 0;
    const watch = together && activities.current(t) === 'spell';
    tend(other, { t, dt, base, inside, slope, lead: { p: watch ? pet.root.position : p }, close: together && d < 9, watch, reduced });
    if (!together) return;
    const two = crew[1].pet.stage >= 19;
    Object.assign(meeting, { here: true, x: q.x - land.x, z: q.z, y: base, floor: q.floor, height: inside ? 1 : 2, kind: two ? 'petPlay' : 'greet', label: two ? words[pairs[(meeting.pick ?? 0) % pairs.length]] : 'שלום' });
    meeting.pick ??= 0;
  }
  // The small pictures for a choice, only while it can be made.
  function offer(list, chosen) {
    const box = $('choices'),
      key = list.join() + chosen;
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.hidden = !list.length;
    for (let i = 0; i < 4; i++) {
      const b = $('pick' + i);
      b.hidden = !list[i];
      if (!list[i]) continue;
      button('pick' + i, list[i]);
      b.setAttribute('aria-label', words[list[i]]);
      b.title = words[list[i]];
      b.setAttribute('aria-pressed', String(i === chosen));
    }
  }
  function syncCamera(k) {
    const aspect = innerWidth / innerHeight;
    const inside = indoors(p, land),
      storey = land.house?.plan[p.floor],
      // The wider ground and a third storey need a little more of the sky.
      tall = land.shape.wide || land.house?.plan.length > 2;
    // Something at the bubble blower may be worth looking at instead of her.
    const scenery = station.view(aspect) ?? caster.view(aspect);
    const travel = clamp(((scenery ? mix(p.x, scenery.x, scenery.k) : p.x) - west) / span, 0, 1);
    const blend = travel * travel * (3 - 2 * travel);
    const above = ready() && onBridge(p) ? deck(p.x) : 0;
    const approaching = clamp((Math.min(p.x - west, east - p.x) + 6) / 6, 0, 1);
    let w = aspect < 1 ? 10.87 : Math.max(21.4, aspect * 12.84),
      x = p.x,
      y = 1.84 + altitude * 0.81 + above,
      z = p.z;
    let tilt = pitch;
    if (preview) {
      // Widen just enough to show the stationary player and both landings.
      const lo = Math.min(p.x - 3.4, west - 5),
        hi = Math.max(p.x + 3.4, east + 5);
      x = (lo + hi) / 2;
      z = p.z * 0.5;
      y = 1.1;
      w = Math.max(hi - lo + 3, aspect * (15 + Math.abs(p.z)));
      tilt = 0.563;
    } else if (overview) {
      w = Math.max(48.5, aspect * (tall ? 30 : 26.4));
      x = origin.beginner * blend;
      y = tall ? 2.5 : 1.78;
      z = 0;
    } else if (skyView) {
      y = 1.954 + elevation;
      w = 4.382;
      x = land.x + skyView.x;
      z = back + 0.136;
    } else if (pose.swim) {
      w = aspect < 1 ? 5.64 : Math.max(8.17, aspect * 5.304);
      y = 0.706;
      tilt = 0.642;
    } else if (pose.view === 'close' && !inside) {
      // Near enough to see what the two of them do, thing and companion.
      const { x: ax, z: az } = pet.root.position,
        { spot, point } = activities.running ?? {};
      w = aspect < 1 ? 10.2 : Math.max(15, aspect * 9.2);
      x = spot?.id ? (ax + point.x) / 2 : ax;
      z = spot?.id ? (az + point.z) / 2 : az;
      y = 2.35;
      tilt = 0.44;
    } else if (pose.garden) {
      w = aspect < 1 ? 7.88 : Math.max(11.16, aspect * 6.87);
      y = 1.51;
      tilt = 0.561;
    } else if (inside || p.floor) {
      w = Math.max(7.85, aspect * 6.04);
      x = mix(p.x, land.x + storey.left + storey.width / 2, 0.417);
      z = back + 2.135;
      y = 1.225 + elevation + altitude;
      tilt = clamp(pitch - 0.156, 0.239, 0.725);
    } else {
      w = mix(w, aspect < 1 ? 12.95 : Math.max(28.92, aspect * 12.66), approaching);
      tilt = mix(pitch, Math.max(0.37, pitch - 0.114), approaching);
    }
    if (!preview && !overview) w *= zoom;
    if (scenery) {
      x = mix(x, scenery.x, scenery.k);
      y = mix(y, scenery.y, scenery.k);
      z = mix(z, scenery.z, scenery.k);
      w = mix(w, scenery.w, scenery.k) + scenery.back;
      tilt = mix(tilt, scenery.tilt, scenery.k);
    }
    const ease = first || scenery?.cut ? 1 : k;
    first = false;
    focus.lerp(vec(x, y, z), ease);
    distance = mix(distance, w, ease);
    cameraPitch = mix(cameraPitch, tilt, ease);
    cameraYaw = mix(cameraYaw, preview ? 0 : scenery ? mix(yaw, scenery.yaw, scenery.k) : yaw, ease);
    const h = distance / aspect;
    camera.left = -distance / 2;
    camera.right = distance / 2;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    const cp = Math.cos(cameraPitch);
    camera.position
      .set(Math.sin(cameraYaw) * cp, Math.sin(cameraPitch), Math.cos(cameraYaw) * cp)
      .multiplyScalar(91)
      .add(focus);
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    sky.resize(distance, h, cameraYaw, blend, cameraPitch);
    mood('actor', blend);
    // Keep the active area and the approaches visible, cull the distant island.
    // The margin clears its outermost clouds, so nothing vanishes in view.
    for (const island of Object.values(islands)) {
      island.world.visible =
        Math.abs((island.x - focus.x) * Math.cos(cameraYaw) + focus.z * Math.sin(cameraYaw)) < distance * 0.5 + 31;
    }
    const wide = overview && !preview;
    if (told.wide !== wide) $('camera').setAttribute('aria-pressed', String((told.wide = wide)));
  }
  function update(dt) {
    clock.value = reduced ? 1 : t;
    const [sx, sz] = awake() ? input() : [0, 0];
    let dx = Math.cos(cameraYaw) * sx + Math.sin(cameraYaw) * sz,
      dz = -Math.sin(cameraYaw) * sx + Math.cos(cameraYaw) * sz,
      mag = Math.hypot(dx, dz);
    const speed = fly ? 5.86 : indoors(p, land) ? 2.57 : walkingSpeed;
    // Only a clear push of the stick interrupts a voice.
    if (mag > 0.111 && station.busy && (mag < 0.6 || station.young)) mag = dx = dz = 0;
    if (mag > 0.111) {
      stand();
      preview = false;
      overview = pinned;
      target = null;
      $('hint').textContent = '';
    } else if (target) {
      const next = target[0],
        d = dist(p, next);
      if (d < 0.087) {
        target.shift();
        if (!target.length) target = null;
        if (next.upstairs) {
          const s = next.upstairs;
          goFloor(s.floor);
          approach(s);
        } else if (next.spot) use(next.spot);
        else next.then?.();
      } else {
        dx = (next.x - p.x) / d;
        dz = (next.z - p.z) / d;
        mag = Math.min(1, d / (speed * dt || 1));
      }
    }
    if (mag > 0.111) {
      const unit = Math.min(1, mag) / Math.max(0.0001, Math.hypot(dx, dz));
      const next = advance(p, p.x + dx * unit * speed * dt, p.z + dz * unit * speed * dt, area, ready(), grounds());
      if (p.floor) {
        const at = roomStep(land.house.plan[p.floor], { x: p.x - land.x, z: p.z }, { x: next.x - land.x, z: next.z }, back, front);
        next.x = at.x + land.x;
        next.z = at.z;
      }
      if (dt && target && dist(p, next) < 0.00001) target = null;
      Object.assign(p, next);
    }
    const current = arrival(p.x, area);
    if (current !== area) {
      area = current;
      note.arrive(area);
      land = islands[area];
      note(7);
    }
    const crossingNow = ready() && onBridge(p);
    tell('area', area);
    tell('x', p.x.toFixed(3));
    tell('z', p.z.toFixed(3));
    tell('surface', crossingNow ? 'bridge' : 'island');
    tell('bridge', ready() ? 'open' : bridge ? 'opening' : 'closed');
    if (bridge) {
      for (const id of Object.keys(islands)) glow[id] = islands[id].gate?.lit;
      bridge(t, clamp((t - openedAt) / 1.6, 0, 1), glow);
      const spot = 'translate(' + ((100 * p.x) / 60).toFixed(1) + 'px,' + (p.z * (land.shape.wide ? 1.02 : 1.51)).toFixed(1) + 'px)';
      if (told.marker !== spot) $('marker').style.transform = told.marker = spot;
    }
    if (mag > 0.111) angle = mix(angle, clamp(dx, -1, 1) * 0.965, 1 - Math.exp(-dt * 9));
    const here = local();
    const inside = indoors(p, land);
    // From high up, out of a show, she comes down no faster than she can glide.
    altitude = Math.max(mix(altitude, fly ? 1.986 : 0, 1 - Math.exp(-dt * 6.2)), altitude > 2.1 ? altitude - dt * 8 : 0);
    const leaping = clamp((t - jump.start) / jump.seconds, 0, 1),
      air = Math.sin((jump.float ? leaping ** 0.7 : leaping) * pi),
      hop = air * jump.height;
    if (land.house) {
      const atWall = here.x + Math.tan(cameraYaw) * (back - here.z);
      const behind = here.z < back && atWall > left - 1.33 && atWall < left + houseWidth + 1.33;
      const wholeHouse = !inside || overview || preview;
      land.house.cap.visible = wholeHouse;
      land.house.floors.forEach((storey, i) => i && (storey.visible = wholeHouse || p.floor >= i));
      land.house.fade(behind);
    }
    elevation = mix(elevation, inside ? p.floor * step : 0, 1 - Math.exp(-dt * 8));
    let y = level(p, land, inside, crossingNow) + elevation;
    pose = activities.pose(t);
    const active = activities.current(t);
    // In a show she is as high above the grass as the show says, wherever she
    // was when it began, and looks where it leads her.
    if (pose.altitude !== undefined) [altitude, y] = [pose.altitude, 0];
    for (const k in slip) slip[k] *= Math.exp(-dt * 6.2);
    // The newer friend is on the left of a pair, and turns to the other one.
    if (pose.heading === undefined) angle -= tau * Math.round(angle / tau);
    if (active) angle = mix(angle, pose.heading ?? (lead && activities.running === meeting.show ? facing : 0.08), 1 - Math.exp(-dt * 8));
    // On a swing, in a tub or in a boat she is where the seat is.
    const seat = pose.seat,
      k = seat?.k ?? 0;
    pet.root.position.set(
      p.x + slip.x + (pose.drift || 0) * 0.266 + (seat ? (seat.x - p.x) * k : 0),
      y + (pose.raise || 0) - (pose.swim || 0) * 0.089 + (pose.bob || 0) * 0.038,
      p.z + slip.z + (seat ? (seat.z - p.z) * k : 0),
    );
    // To use a thing on her other side she turns round by way of the viewer,
    // and in the middle of the turn her mirror image takes over.
    const away = pose.mirror || station.facing ? -1 : 1;
    facing = reduced ? away : clamp(facing + away * dt * 7, -1, 1);
    const round = (1 - Math.abs(facing)) * (facing < 0 ? -1 : 1) * (pet.long ? 1.35 : 0.6);
    pet.root.scale.x = facing < 0 ? -1 : 1;
    // After a pirouette she looks the way she did before, not one turn further.
    const way = angle + (pose.drift || 0) * 0.217 + round;
    pet.root.rotation.set(0, way - tau * Math.round(way / tau), pose.tip || 0);
    // On the arched bridge the contact shadow leans with the boards.
    const slope = crossingNow ? Math.atan((deck(p.x + 0.4) - deck(p.x - 0.4)) / 0.8) : 0;
    pet.root.visible = !pose.lens;
    pet.update(reduced ? 1 : t, { walk: Math.min(mag, 1), fly, altitude, inside, hop, air: jump.flutter || jump.float ? air : 0, slope, ...pose });
    pose.dress?.();
    pet.root.updateMatrixWorld();
    activities.render(pose, { inside });
    carry(load, pet, (inside ? 1 : 1 / 0.536) * pet.reach, reduced ? 0 : Math.sin(t * 5) * mag);
    // Those with their own light leave some of it behind in the air.
    if (pet.leap && !pet.egg && pet.stage >= 13 && (fly || altitude > 0.2 || hop > 0.2)) trail ??= wake(scene, pet.kind === 'phoenix' ? ['#ffc94f', '#ff9f6a', '#ffe58a', '#ff94b4'] : ['#cfe6ff', '#b9a6ff', '#fff3c4', '#ffb8ec'], pet.lights ? 216 : 30, !!pet.lights);
    // Light runs over the grass where the phoenix takes off and where she lands.
    if (pet.lights && winged !== (fly || altitude > 0.3)) {
      winged = !winged;
      trail?.ring(t, pet.root.position.x, y + 0.5, pet.root.position.z);
    }
    trail?.update(t, pet.lights ?? (() => [{ x: p.x, y: y + altitude + hop + pet.height * 0.4, z: p.z }]), pet.leap && !inside && (altitude > 0.5 ? mag > 0.1 || fly : hop > 0.25), pet.lights ? 0.14 : 0.4, camera);
    accompany(dt);
    station.update(dt);
    caster.update();
    for (const guest of residents) {
      const spot = guest.spot,
        island = islands[other(data.player)];
      if (island.world.visible) hostess(guest, t, 1 - clamp((Math.hypot(p.x - island.x - spot.x, p.z - spot.z) - 1.6) / 2.2, 0, 1), reduced);
    }
    if (used && dist(used, p) > 0.3) used = null;
    nearest = null;
    let best = offered;
    for (const s of land.spots) {
      if (s.floor !== p.floor) continue;
      const score = reach(s, here);
      if (score < best) {
        nearest = s;
        best = score;
      }
    }
    // A thing within reach comes first; the friend is asked when nothing is.
    if (meeting.here && meeting.floor === p.floor && best > 0.45) {
      const score = dist(meeting, here) - meeting.radius - (inside ? 0 : 1.4);
      if (score < best) nearest = meeting;
    }
    // Whoever lies in a bed is under its blanket.
    const dreamer = active === 'sleep' ? activities.running.spot : null,
      napper = friend()?.rest?.kind === 'sleep' ? friend().rest.spot : null;
    for (const island of Object.values(islands)) {
      for (const s of island.beds) s.sleeper = s === dreamer || s === napper;
      if (!island.world.visible) continue;
      const player = { x: p.x - island.x, z: p.z };
      for (const animate of island.animations) animate(t, player);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const { item, start, x, y, z, dx, dz } = particles[i],
        f = (t - start) / 0.934;
      if (f > 1) {
        item.removeFromParent();
        particles.splice(i, 1);
        continue;
      }
      item.position.set(x + dx * f, y + 1.274 * f + 0.279 * dz, z + dz * f);
      item.scale.setScalar(1.084 - f);
      item.rotation.z = f * pi * 0.638;
    }
    const storeys = land.house?.plan.length ?? 1,
      stairs = inside && storeys > 1,
      up = p.floor < storeys - 1;
    show('floor', stairs);
    if (stairs) button('floor', up || storeys < 3 ? 'stairs' : 'down', up ? 'לעלות' : 'לרדת');
    // Only the middle floor of three leads both ways.
    show('floorDown', stairs && up && p.floor);
    if (stairs && up && p.floor) button('floorDown', 'down', 'לרדת');
    show('flight', pet.canFly && !p.floor);
    if (pet.canFly) button('flight', 'wing', fly ? 'לנחות' : 'לעוף');
    const near = fly || load ? null : nearest,
      list = active || skyView ? [] : options(near),
      chosen = list.length ? (near.pick ?? 0) % list.length : 0;
    const icon = load ? 'eat' : near === meeting && list.length ? list[chosen] : near?.icon ?? choice(near, pet.egg);
    const actionLabel =
      load ? 'לאכול'
      : icon === 'stir' ? 'לערבב'
      : icon === 'float' ? 'לצוף'
      : near?.kind === 'sink' ? words[list[chosen]] ?? near.label
      : near?.label || 'לקפוץ';
    const { watching } = station,
      endLabel = watching ? leaving.scope : active === 'bubble' ? station.ending : leaving[active] ?? (skyView ? 'לחזור' : 'לסיים');
    const live = active || skyView || watching;
    giftButton = gifts.draw({
      t,
      area,
      islands,
      here,
      pet,
      altitude: altitude + hop,
      inside,
      flying: fly,
      crossing: crossingNow,
      active: live || load,
      spot: near,
    });
    // A present beside the bubble blower does not take its button away.
    if (giftButton && near?.kind === 'bubble' && !gifts.held && !gifts.pending) giftButton.garden = true;
    offer(giftButton && !giftButton.garden ? [] : list, chosen);
    show('gardenAction', giftButton?.garden);
    if (giftButton?.garden) button('gardenAction', near.id.startsWith('border') ? 'music' : icon, actionLabel);
    const { mine = '', size, hers = '', sign } = station.state;
    tell('bubble', mine);
    tell('swell', mine && size.toFixed(2));
    tell('letter', hers);
    tell('sign', sign ? [sign.x, sign.y, sign.r].map(Math.round).join() : '');
    if (giftButton) button('action', giftButton.icon, giftButton.label);
    else button('action', live ? (active === 'raft' ? 'splash' : 'exit') : icon || 'jump', live ? endLabel : actionLabel);
    tell('holding', gifts.held?.id || '');
    tell('placed', gifts.rows.filter((row) => row.island === area).length);
    tell('activity', active || (skyView ? 'look' : ''));
    tell('item', near?.id ?? '', $('action'));
    if (tell('pet', pet.kind)) for (const i of [0, 1]) $('pet' + i).setAttribute('aria-pressed', String(i === lead));
    tell('floor', p.floor);
    tell('load', load ?? '');
    syncCamera(1 - Math.exp(-dt * 5.37));
    station.frame(dt);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || !scene) {
      last = 0;
      return;
    }
    const delta = (now - last) * 0.001;
    if (last && delta < 1 / 46) return;
    if (last && delta < 0.45) {
      elapsed += delta;
      if (++frames >= 36) {
        // A new drawing size blanks the canvas for a moment on some phones, so
        // it waits until the bridge has opened and the player is off it.
        const steady = !bridge || (ready() && !onBridge(p));
        if (steady && elapsed > 1.847 && quality > 0.719) {
          quality = Math.max(0.7, quality * 0.797);
          resize();
        }
        frames = elapsed = 0;
      }
    }
    const dt = last ? Math.min(0.085, delta) : 0;
    const seen = pass(last ? Math.min(0.5, delta) : 0, area);
    last = now;
    // Behind the night sky there is nothing left to draw.
    if (!seen) return;
    t += dt;
    update(dt);
    // Quiet moments to get ready for what may come.
    if (++shown === 30) prime('family');
    if (shown === 45) prime('play');
    renderer.render(scene, camera);
  }
  const sameStages = (a, b) => subjects.every((s) => a?.[s] === b?.[s]);
  // Replace one island after its stages change, keeping the player's position,
  // floor, flight, bridge, camera, gifts and the other island as they are. An
  // ongoing activity continues on the rebuilt object with the same stable ID.
  function rebuild(id) {
    const old = islands[id];
    release(old.world);
    addIsland(id);
    const fresh = islands[id];
    // What the player lit, opened or chose in Chapter Two stays that way.
    for (const s of fresh.spots) {
      const before = s.last === -20 && old.spots.find((q) => q.id === s.id);
      if (before) for (const k of ['last', 'open', 'now', 'pick', 'view', 'turn']) if (before[k] !== undefined) s[k] = before[k];
    }
    if (bridge && !old.gate !== !fresh.gate) raise();
    if (area === id) land = fresh;
    for (const who of crew) {
      if (side(who.p.x) !== id) continue;
      who.p.floor = Math.min(who.p.floor, (fresh.house?.plan.length ?? 1) - 1);
      if (!who.rest?.spot) continue;
      const spot = fresh.spots.find((s) => s.id === who.rest.spot.id);
      if (spot && samePlace(spot, who.rest.spot)) who.rest.spot = spot;
      else who.rest = null;
    }
    if (engaged === id) activities.retarget(fresh, t);
    if (skyView && area === id) skyView = fresh.spots.find((s) => s.id === skyView.id) ?? null;
    const end = target?.at(-1);
    if (end?.spot && end.spot !== meeting && area === id) end.spot = fresh.spots.find((s) => s.id === end.spot.id);
    if (end?.upstairs && area === id) end.upstairs = fresh.spots.find((s) => s.id === end.upstairs.id);
    nearest = null;
  }
  function apply(next) {
    if (!scene || !data || next.player !== data.player) return mount(next);
    const previous = data;
    data = next;
    const guest = other(data.player);
    // The other island exists only while the bridge is open; otherwise it is
    // built from the latest data when the bridge opens.
    const arrives = !previous.voice !== !next.voice;
    if (!next.voice) station.drop();
    if (islands[guest] && (arrives || !sameStages(previous.islands[guest], next.islands[guest]))) rebuild(guest);
    const own = data.player;
    if (arrives || !sameStages(previous.islands[own], next.islands[own])) {
      rebuild(own);
      const before = previous.islands[own].math,
        now = next.islands[own].math;
      if (Math.min(before, CHAPTER_ONE_STAGES) !== Math.min(now, CHAPTER_ONE_STAGES)) {
        // The first companion depends only on the math stages of Chapter One.
        const first = crew[0];
        release(first.pet.root);
        first.pet = createCreature(scene, own, next.islands[own]);
        wear(first, first.wears, own === 'beginner');
        if (!lead) {
          pet = first.pet;
          activities.setPet(pet);
        }
      }
      if (before !== now && now > CHAPTER_ONE_STAGES) {
        meet(now);
        faces();
        if (before < hatched && now >= hatched) {
          // The shell opens: a small celebration, and a word about the switch.
          burst(crew[1].p.x, 1, crew[1].p.z);
          note(7);
          toast('נולדה לך חברה חדשה! נגעי בתמונה שלה');
        }
      }
    }
    gifts.merge(next.gifts ?? []);
  }
  return {
    setGifts(snapshot) {
      gifts.merge(snapshot);
    },
    // Which voice bubbles wait, and when the server was asked for that.
    setVoice(signs, asked) {
      station.set(signs, asked?.[0]);
    },
    // What all three subjects have reached together.
    setShared(stage) {
      caster.set(stage);
    },
    set(next) {
      apply(next);
    },
    reset(next) {
      data = { player: null };
      mount(next);
    },
    describe() {
      return { area, pet: pet?.kind };
    },
  };
}
