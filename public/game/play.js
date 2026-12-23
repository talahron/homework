import { giftsLayer } from './gifts.js';
import * as T from './three.js';
import { children, other } from './catalog.js';
import { buildIsland, buildSky } from './island.js';
import { buildBridge } from './bridge.js';
import { activities as createActivities, choice } from './activities.js';
import {
  origin,
  west,
  east,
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
} from './route.js';
import { back, front, ground, inHome, left, step, width as houseWidth } from './home.js';
import { createCreature } from './creature.js';
import { clamp, clock, dispose, mood, pi, release, spark, tau, vec } from './shape.js';
import { subjects } from '../progression.js';
import { $, button, inputs, sound } from './controls.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const mix = (from, to, k) => from + (to - from) * k;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const labels = ['כוכב קטן נפל אל האגם.', 'חתולה עם כנפיים משתה אותו.', 'דרקונית ורודה החזירה אותו לשמיים.'];

export function createGame(sendGift) {
  const canvas = document.querySelector('canvas');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
  const camera = new T.OrthographicCamera(-10, 10, 6, -6, 0.1, 400);
  const pointer = new T.Vector2(),
    ray = new T.Raycaster(),
    plane = new T.Plane(vec(0, 1, 0), 0);
  const note = sound();
  const gifts = giftsLayer(sendGift, toast, note, reduced);
  let giftButton = null;
  let scene,
    land,
    pet,
    resident,
    data,
    area,
    target,
    nearest,
    activities,
    engaged = null,
    pose = {},
    elevation = 0;
  let p,
    fly = false,
    altitude = 0,
    jump = -10,
    jumpHeight = 0.61,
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
  let sky,
    islands,
    bridge,
    openedAt = 0,
    started = false,
    page = 0;
  const deckMeshes = [];
  function toast(text) {
    clearTimeout(toastTimer);
    $('toast').textContent = text;
    toastTimer = setTimeout(() => {
      $('toast').textContent = '';
    }, 3500);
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
    const island = buildIsland(scene, id, data.islands[id]);
    islands[id] = island;
    if (id !== data.player) {
      resident = createCreature(island.world, id, data.islands[id]);
      const x = island.ids.has('egg') && !island.ids.has('crack') ? 0 : 3.264;
      resident.root.position.set(x, 0, -0.984);
      resident.root.rotation.y = 0.215;
      resident.root.scale.setScalar(0.859);
      island.spots.push({
        id: 'visitor',
        x,
        y: 0,
        z: -0.984,
        floor: 0,
        height: 1.1,
        radius: 1.1,
        kind: 'greet',
        label: 'שלום',
        last: -10,
      });
    }
  }
  function openBridge(restore = false) {
    if (!bridge) {
      addIsland(other(data.player));
      bridge = buildBridge(scene, data.player, reduced, deckMeshes);
      sky.warm(renderer);
      openedAt = restore ? t - 2 : t;
      $('map').hidden = false;
      $('travel').setAttribute('aria-pressed', 'true');
      button('travel', 'bridge', 'גשר פתוח');
    }
    // No movement, floor changes, flight changes or queued walk on opening.
    if (!restore) {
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
    if (scene) {
      // Full teardown only when the player changes (demo profile switch).
      // Progress and gift updates are applied incrementally by update().
      sky.dispose();
      dispose(scene);
      camera.clear();
      particles.length = 0;
      renderer.renderLists.dispose();
    }
    scene = new T.Scene();
    scene.add(camera);
    sky = buildSky(scene, camera);
    islands = {};
    deckMeshes.length = 0;
    resident = bridge = null;
    addIsland(data.player);
    pet = createCreature(scene, data.player, data.islands[data.player]);
    if (fresh) {
      area = data.player;
      const ids = islands[area].ids;
      p = { x: origin[area] + (ids.has('egg') && !ids.has('crack') ? 0 : 3.264), z: 0.414, floor: 0 };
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
    activities = createActivities(scene, pet, reduced);
    engaged = null;
    gifts.mount(scene, next);
    clearTimeout(toastTimer);
    $('toast').textContent = '';
    elevation = p.floor * step;
    fly = skyView = false;
    altitude = 0;
    jump = -10;
    $('ui').hidden = false;
    if (!started) {
      started = true;
      $('hint').textContent = matchMedia('(pointer: coarse)').matches
        ? 'גררי את העיגול או נגעי באי'
        : 'חצים להליכה · גרירה לסיבוב · רווח לפעולה';
      setTimeout(() => {
        $('hint').textContent = '';
      }, 6000);
      requestAnimationFrame(frame);
    }
    update(0);
    renderer.render(scene, camera);
  }
  function local() {
    return { x: p.x - land.x, z: p.z, floor: p.floor };
  }
  function ready() {
    return !!bridge && (reduced || t - openedAt >= 1.6);
  }
  function aim(point, spot) {
    const path = route(p, point, area, ready());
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
    activities.stop(t);
    skyView = null;
  }
  function goFloor(floor) {
    stand();
    fly = false;
    p.floor = floor;
    preview = overview = pinned = false;
    target = null;
    burst(p.x, ground + floor * step + 0.31, p.z);
  }
  function approach(s) {
    if (!s || !land.spots.includes(s)) return;
    fly = false;
    if (p.floor && !s.floor) goFloor(0);
    if (!p.floor && s.floor) {
      aim({ x: land.x + left + houseWidth / 2, z: front - 0.439 });
      target.at(-1).upstairs = s;
      return;
    }
    const x = land.x + s.x;
    const dx =
      s.kind === 'greet' ? (p.x > x ? 2.95 : -2.95) : s.kind === 'drink' ? 0.76 : s.kind === 'sleep' ? 0.371 : 0;
    const dz =
      { sleep: 0, sit: 0.192, swim: 0, pass: 0.763, drink: 0.349, water: -0.96, pick: -0.96 }[s.kind] ?? 0.476;
    aim({ x: x + dx, z: s.z + dz }, s);
  }
  function use(s) {
    if (!s || !land.spots.includes(s)) return;
    stand();
    fly = false;
    preview = overview = pinned = false;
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
        s.open = !s.open;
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
        jump = t;
        jumpHeight = 2.322;
        break;
      case 'greet':
        toast('שלום ' + children[area] + '!');
        break;
    }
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
    if (!data) return;
    $('hint').textContent = '';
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
    if (id === 'floor' && !$('floor').hidden) {
      goFloor(1 - p.floor);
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
      use(nearest);
      return;
    }
    if (id !== 'action') return;
    if (handleGifts()) return;
    if (activities.current(t) || skyView) {
      stand();
      return;
    }
    if (nearest && !fly) {
      target = null;
      if (['swim', 'sit', 'sleep', 'drink', 'water', 'pick'].includes(nearest.kind)) approach(nearest);
      else use(nearest);
      return;
    }
    if (t - jump > 0.731) {
      jump = t;
      jumpHeight = 0.866;
      note(0);
      burst(p.x, 0.125, p.z);
    }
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
    if (!scene) return;
    $('hint').textContent = '';
    if (skyView) {
      stand();
      return;
    }
    let picked = null,
      best = Infinity;
    for (const s of gifts.held || gifts.pending ? [] : land.spots) {
      if (s.floor === 1 && !land.house.floors[1].visible) continue;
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
    plane.constant = p.floor ? -(step + ground) : 0;
    let point = ray.ray.intersectPlane(plane, vec(0, 0, 0));
    if (!point) return;
    if (p.floor && !inHome(point.x - land.x, point.z)) {
      goFloor(0);
      plane.constant = 0;
      point = ray.ray.intersectPlane(plane, vec(0, 0, 0));
    }
    if (!ready() || onIsland(point.x, point.z, side(point.x)) || (crossing(point.x) && Math.abs(point.z) < 2.3))
      aim(point);
    else {
      const board = nearbyBoard(x, y);
      if (board) aim(board);
      else if (!onBridge(p)) aim({ x: land.x + clamp(point.x - land.x, -21, 21), z: point.z });
    }
  }
  const input = inputs(
    canvas,
    action,
    tap,
    (dx, dy) => {
      preview = false;
      yaw = clamp(yaw - dx * 0.006, -1.02, 1.02);
      pitch = clamp(pitch + dy * 0.004, 0.196, 0.856);
    },
    (delta) => {
      pinned = preview = overview = false;
      zoom = clamp(zoom + delta * 0.00082, 0.518, 1.113);
    },
  );
  for (const id of ['travel', 'camera', 'action', 'flight', 'floor', 'gardenAction']) $(id).onclick = () => action(id);
  function syncCamera(k) {
    const aspect = innerWidth / innerHeight;
    const inside = !!land.house && inHome(p.x - land.x, p.z);
    const travel = clamp((p.x - west) / span, 0, 1);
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
      w = Math.max(48.5, aspect * 26.4);
      x = origin.beginner * blend;
      y = 1.78;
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
    } else if (pose.garden) {
      w = aspect < 1 ? 7.88 : Math.max(11.16, aspect * 6.87);
      y = 1.51;
      tilt = 0.561;
    } else if (inside || p.floor) {
      w = Math.max(7.85, aspect * 6.04);
      x = mix(p.x, land.x + left + houseWidth / 2, 0.417);
      z = back + 2.135;
      y = 1.225 + elevation + altitude;
      tilt = clamp(pitch - 0.156, 0.239, 0.725);
    } else {
      w = mix(w, aspect < 1 ? 12.95 : Math.max(28.92, aspect * 12.66), approaching);
      tilt = mix(pitch, Math.max(0.37, pitch - 0.114), approaching);
    }
    if (!preview && !overview) w *= zoom;
    const ease = first ? 1 : k;
    first = false;
    focus.lerp(vec(x, y, z), ease);
    distance = mix(distance, w, ease);
    cameraPitch = mix(cameraPitch, tilt, ease);
    cameraYaw = mix(cameraYaw, preview ? 0 : yaw, ease);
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
    $('camera').setAttribute('aria-pressed', String(overview && !preview));
  }
  function update(dt) {
    clock.value = reduced ? 1 : t;
    const [sx, sz] = input();
    let dx = Math.cos(cameraYaw) * sx + Math.sin(cameraYaw) * sz,
      dz = -Math.sin(cameraYaw) * sx + Math.cos(cameraYaw) * sz,
      mag = Math.hypot(dx, dz);
    const speed = fly ? 5.86 : land.house && inHome(p.x - land.x, p.z) ? 2.57 : walkingSpeed;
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
          goFloor(1);
          approach(s);
        } else if (next.spot) use(next.spot);
      } else {
        dx = (next.x - p.x) / d;
        dz = (next.z - p.z) / d;
        mag = Math.min(1, d / (speed * dt || 1));
      }
    }
    if (mag > 0.111) {
      const unit = Math.min(1, mag) / Math.max(0.0001, Math.hypot(dx, dz));
      const next = advance(p, p.x + dx * unit * speed * dt, p.z + dz * unit * speed * dt, area, ready());
      if (p.floor) {
        next.x = clamp(next.x, land.x + left + 0.366, land.x + left + houseWidth - 0.346);
        next.z = clamp(next.z, back + 0.233, front - 0.141);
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
    canvas.dataset.area = area;
    canvas.dataset.x = p.x.toFixed(3);
    canvas.dataset.z = p.z.toFixed(3);
    canvas.dataset.surface = crossingNow ? 'bridge' : 'island';
    canvas.dataset.bridge = ready() ? 'open' : bridge ? 'opening' : 'closed';
    if (bridge) {
      bridge(t, clamp((t - openedAt) / 1.6, 0, 1));
      $('marker').style.transform = 'translate(' + (100 * p.x) / 60 + 'px,' + p.z * 1.51 + 'px)';
    }
    if (mag > 0.111) angle = mix(angle, clamp(dx, -1, 1) * 0.965, 1 - Math.exp(-dt * 9));
    const here = local();
    const inside = !!land.house && inHome(here.x, here.z);
    altitude = mix(altitude, fly ? 1.986 : 0, 1 - Math.exp(-dt * 6.2));
    const hop = Math.sin(clamp((t - jump) / 0.731, 0, 1) * pi) * jumpHeight;
    if (land.house) {
      const atWall = here.x + Math.tan(cameraYaw) * (back - here.z);
      const behind = here.z < back && atWall > left - 1.33 && atWall < left + houseWidth + 1.33;
      const wholeHouse = !inside || overview || preview;
      land.house.cap.visible = wholeHouse;
      if (land.house.floors[1]) land.house.floors[1].visible = wholeHouse || p.floor === 1;
      land.house.fade(behind);
    }
    elevation = mix(elevation, inside ? p.floor * step : 0, 1 - Math.exp(-dt * 8));
    const y = (inside ? ground : crossingNow ? deck(p.x) : 0) + elevation;
    pose = activities.pose(t);
    const active = activities.current(t);
    if (active) angle = mix(angle, 0.08, 1 - Math.exp(-dt * 8));
    pet.root.position.set(
      p.x + (pose.drift || 0) * 0.266,
      y + (pose.raise || 0) - (pose.swim || 0) * 0.089 + (pose.bob || 0) * 0.038,
      p.z,
    );
    pet.root.rotation.y = angle + (pose.drift || 0) * 0.217;
    // On the arched bridge the contact shadow leans with the boards.
    const slope = crossingNow ? Math.atan((deck(p.x + 0.4) - deck(p.x - 0.4)) / 0.8) : 0;
    pet.update(reduced ? 1 : t, { walk: Math.min(mag, 1), fly, altitude, inside, hop, slope, ...pose });
    activities.render(pose);
    if (resident) {
      const guest = islands[other(data.player)];
      const greeting = t - guest.spots.at(-1).last;
      resident.update(reduced ? 1 : t + 0.713, {
        hop: greeting < 0.854 ? 0.62 * Math.sin((pi * greeting) / 0.854) : 0,
      });
    }
    nearest = null;
    let best = 1.088;
    for (const s of land.spots) {
      if (s.floor !== p.floor) continue;
      const score = dist(s, here) - s.radius * 0.512;
      if (score < best) {
        nearest = s;
        best = score;
      }
    }
    for (const island of Object.values(islands)) {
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
    const floorVisible = land.ids.has('upper') && (inside || p.floor === 1);
    $('floor').hidden = !floorVisible;
    if (floorVisible) button('floor', 'stairs', p.floor ? 'לרדת' : 'לעלות');
    $('flight').hidden = !pet.canFly || !!p.floor;
    if (pet.canFly) button('flight', 'wing', fly ? 'לנחות' : 'לעוף');
    const near = fly ? null : nearest;
    const icon = choice(near, pet.egg);
    const actionLabel = icon === 'stir' ? 'לערבב' : icon === 'float' ? 'לצוף' : near?.label || 'לקפוץ';
    const endLabel =
      active === 'swim' ? 'לצאת' : ['sleep', 'sit'].includes(active) ? 'לקום' : skyView ? 'לחזור' : 'לסיים';
    const live = active || skyView;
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
      active: live,
      spot: near,
    });
    $('gardenAction').hidden = !giftButton?.garden;
    if (giftButton?.garden) button('gardenAction', near.id.startsWith('border') ? 'music' : icon, actionLabel);
    if (giftButton) button('action', giftButton.icon, giftButton.label);
    else button('action', live ? 'exit' : icon || 'jump', live ? endLabel : actionLabel);
    const heldId = gifts.held?.id || '';
    if (canvas.dataset.holding !== heldId) canvas.dataset.holding = heldId;
    const onGround = gifts.rows.filter((row) => row.island === area).length;
    if (canvas.dataset.placed !== String(onGround)) canvas.dataset.placed = String(onGround);
    canvas.dataset.activity = active || (skyView ? 'look' : '');
    $('action').dataset.item = near?.id ?? '';
    syncCamera(1 - Math.exp(-dt * 5.37));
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
    last = now;
    t += dt;
    update(dt);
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
    if (area === id) land = fresh;
    if (engaged === id) activities.retarget(fresh, t);
    if (skyView && area === id) skyView = fresh.spots.find((s) => s.id === skyView.id) ?? null;
    const end = target?.at(-1);
    if (end?.spot && area === id) end.spot = fresh.spots.find((s) => s.id === end.spot.id);
    if (end?.upstairs && area === id) end.upstairs = fresh.spots.find((s) => s.id === end.upstairs.id);
    if (area === id && p.floor && !fresh.ids.has('upper')) p.floor = 0;
    nearest = null;
  }
  function apply(next) {
    if (!scene || !data || next.player !== data.player) return mount(next);
    const previous = data;
    data = next;
    const guest = other(data.player);
    // The other island exists only while the bridge is open; otherwise it is
    // built from the latest data when the bridge opens.
    if (islands[guest] && !sameStages(previous.islands[guest], next.islands[guest])) rebuild(guest);
    const own = data.player;
    if (!sameStages(previous.islands[own], next.islands[own])) {
      rebuild(own);
      if (previous.islands[own].math !== next.islands[own].math) {
        // The character depends only on the math stage.
        release(pet.root);
        pet = createCreature(scene, own, next.islands[own]);
        activities.setPet(pet);
      }
    }
    gifts.merge(next.gifts ?? []);
  }
  return {
    setGifts(snapshot) {
      gifts.merge(snapshot);
    },
    set(next) {
      apply(next);
    },
    reset(next) {
      data = { player: null };
      mount(next);
    },
    describe() {
      return { area };
    },
  };
}
