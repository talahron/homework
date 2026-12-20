import * as T from './three.js';
import { children, other } from './catalog.js';
import { buildIsland, rx, rz } from './island.js';
import { back, front, ground, inHome, left, step, width as houseWidth } from './home.js';
import { createCreature } from './creature.js';
import { clamp, dispose, flat, glow, group, pi, ring, spark, tau, vec } from './shape.js';
import { $, button, inputs, sound } from './controls.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const mix = (from, to, k) => from + (to - from) * k;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const labels = ['כוכב קטן נפל אל האגם.', 'חתולה עם כנפיים משתה אותו.', 'דרקונית ורודה החזירה אותו לשמיים.'];

export function createGame() {
  const canvas = document.querySelector('canvas');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
  const camera = new T.OrthographicCamera(-10, 10, 6, -6, 0.1, 100);
  const pointer = new T.Vector2(),
    ray = new T.Raycaster(),
    plane = new T.Plane(vec(0, 1, 0), 0);
  const note = sound();
  let scene,
    land,
    pet,
    resident,
    data,
    area,
    target,
    nearest,
    rest = null;
  let p,
    fly = false,
    altitude = 0,
    jump = -10,
    jumpHeight = 0.61,
    transition = null,
    skyView = false;
  let t = 0,
    last = 0,
    yaw = 0.086,
    pitch = 0.276,
    zoom = 1,
    inspect = false,
    angle = 0.08;
  let quality = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.35 : 1.5),
    frames = 0,
    elapsed = 0;
  let distance = 20.7,
    focus = vec(0, 2.41, 0),
    first = true,
    toastTimer;
  const particles = [];
  let gate,
    page = 0;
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
  function mount(next, visit = false) {
    const prev = data,
      was = area;
    data = next;
    area = visit ? other(area) : prev?.player === data.player ? area : data.player;
    if (scene) {
      scene.background.dispose();
      scene.remove(camera);
      for (const sky of [...camera.children]) dispose(sky);
      dispose(scene);
      particles.length = 0;
      renderer.renderLists.dispose();
    }
    scene = new T.Scene();
    scene.add(camera);
    const hemi = new T.HemisphereLight('#fff5fa', '#ad8ebc', 1.82);
    const sun = new T.DirectionalLight('#ffe8d2', 2.148);
    sun.position.set(-6, 10, 6);
    const rim = new T.DirectionalLight('#e3e7ff', 1.285);
    rim.position.set(4, 6, -7);
    scene.add(hemi, sun, rim);
    land = buildIsland(scene, camera, area, data.islands[area]);
    pet = createCreature(scene, data.player, data.islands[data.player]);
    resident = area === data.player ? null : createCreature(scene, area, data.islands[area]);
    const spawn = land.ids.has('egg') && !land.ids.has('crack') ? 0 : 2.875;
    if (resident) {
      resident.root.position.set(spawn, 0, -0.311);
      resident.root.rotation.y = 0.215;
      resident.root.scale.setScalar(0.859);
      land.spots.push({
        id: 'visitor',
        x: spawn,
        y: 0,
        z: -0.311,
        floor: 0,
        height: 1.1,
        radius: 1.1,
        kind: 'greet',
        label: 'שלום',
        last: -10,
      });
    }
    if (was !== area || prev?.player !== data.player) {
      p = { x: resident ? (spawn === 0 ? 3.902 : -1.431) : spawn, z: resident ? 2.249 : 0.514, floor: 0 };
      inspect = false;
      zoom = 1;
      yaw = 0.086;
      pitch = 0.276;
      angle = 0.08;
    }
    if (!land.ids.has('upper')) p.floor = 0;
    target = rest = nearest = transition = null;
    fly = skyView = false;
    altitude = 0;
    jump = -10;
    gate = group(scene, 9.245, 1.657, 0.287);
    gate.visible = false;
    ring(gate, flat('#fff5ce'), 0, 0, 0, 1.073, 0.057, 1.489);
    ring(gate, flat('#b5fffb'), 0, 0, 0, 1.175, 0.026, 1.5);
    glow(gate, '#a6f8ff', 0, 0, 0, 4.928, 0.941);
    for (let i = 0; i < 12; i++)
      spark(gate, 1.148 * Math.cos((i * pi) / 6), 1.727 * Math.sin((i * pi) / 6), 0.12, 0.147);
    $('name').textContent = 'העולם של ' + children[area];
    button('travel', 'portal', area === data.player ? 'אל ' + children[other(area)] : 'הביתה');
    $('flight').hidden = !pet.canFly;
    $('ui').hidden = false;
    $('veil').classList.remove('on');
    first = true;
    if (!prev) {
      $('hint').textContent = matchMedia('(pointer: coarse)').matches
        ? 'גררי את העיגול או נגעי באי'
        : 'חצים להליכה · גרירה לסיבוב · רווח לפעולה';
      setTimeout(() => {
        $('hint').textContent = '';
      }, 6000);
      requestAnimationFrame(frame);
    }
    syncCamera(1);
    update(0);
    renderer.render(scene, camera);
    canvas.dataset.area = area;
  }
  function stand() {
    if (rest) {
      p.z = Math.min(front - 0.122, p.z + 0.617);
      rest = null;
    }
    skyView = false;
  }
  function goFloor(floor) {
    stand();
    fly = false;
    p.floor = floor;
    p.x = left + houseWidth / 2;
    p.z = front - 0.439;
    target = null;
    burst(p.x, ground + floor * step + 0.31, p.z);
  }
  function use(s) {
    if (!s) return;
    stand();
    fly = false;
    s.last = t;
    note(s.note ?? 4);
    burst(s.x, s.y + (s.height || 0.67), s.z, s.kind === 'splash' ? '#cafaff' : '#fff2bc');
    switch (s.kind) {
      case 'sit':
      case 'sleep':
        p.x = s.x + (s.kind === 'sleep' ? 0.211 : 0);
        p.z = s.z + (s.kind === 'sit' ? 0.192 : 0);
        angle = 0.08;
        rest = s;
        break;
      case 'drawer':
      case 'lamp':
        s.open = !s.open;
        break;
      case 'read':
        toast(labels[page++ % labels.length] + '  ✧');
        note(7);
        break;
      case 'look':
        skyView = true;
        break;
      case 'pass':
        target = { x: s.x, z: p.z > s.z ? s.z - 1.095 : s.z + 1.14 };
        break;
      case 'bounce':
        jump = t;
        jumpHeight = 2.322;
        break;
      case 'greet':
        toast('שלום ' + children[area] + '!');
        break;
      case 'butterfly':
        break;
    }
  }
  function travel() {
    stand();
    fly = false;
    if (p.floor) goFloor(0);
    gate.visible = true;
    transition = { start: t, x: p.x, z: p.z };
    note(3);
    target = null;
  }
  function action(id) {
    if (!data || transition) return;
    $('hint').textContent = '';
    if (id === 'travel') return travel();
    if (id === 'camera') {
      skyView = false;
      inspect = !inspect;
      zoom = 1;
      yaw = 0.086;
      pitch = 0.276;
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
    if (id !== 'action') return;
    if (rest || skyView) {
      stand();
      return;
    }
    if (nearest && !fly) {
      use(nearest);
      return;
    }
    if (t - jump > 0.731) {
      jump = t;
      jumpHeight = 0.866;
      note(0);
      burst(p.x, 0.125, p.z);
    }
  }
  function tap(x, y) {
    if (!scene || transition) return;
    $('hint').textContent = '';
    if (skyView) {
      stand();
      return;
    }
    let picked = null,
      best = Infinity;
    for (const s of land.spots) {
      if (s.floor === 1 && !land.house.floors[1].visible) continue;
      const v = vec(s.x, s.y + (s.kind === 'look' ? 1.89 : s.height), s.z).project(camera);
      const dx = ((v.x + 1) * innerWidth) / 2 - x,
        dy = ((1 - v.y) * innerHeight) / 2 - y;
      const score = Math.hypot(dx, dy) / Math.max(19, (innerWidth * s.radius) / distance);
      if (score <= 1.26 && score < best) {
        best = score;
        picked = s;
      }
    }
    stand();
    if (picked) {
      if (p.floor !== picked.floor) goFloor(picked.floor);
      fly = false;
      target = {
        x: picked.x + (picked.kind === 'greet' ? (p.x > picked.x ? 3.31 : -3.31) : 0),
        z: picked.z + (picked.kind === 'pass' ? 0.763 : 0.476),
        spot: picked,
      };
      return;
    }
    pointer.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight);
    ray.setFromCamera(pointer, camera);
    plane.constant = p.floor ? -(step + ground) : 0;
    const point = ray.ray.intersectPlane(plane, vec(0, 0, 0));
    if (!point) return;
    if (p.floor && !inHome(point.x, point.z)) goFloor(0);
    const factor = Math.max(1, Math.hypot(point.x / (rx - 0.564), point.z / (rz - 0.497)));
    target = { x: point.x / factor, z: point.z / factor };
  }
  const input = inputs(
    canvas,
    action,
    tap,
    (dx, dy) => {
      yaw = clamp(yaw - dx * 0.006, -1.02, 1.02);
      pitch = clamp(pitch + dy * 0.004, 0.196, 0.856);
    },
    (delta) => {
      zoom = clamp(zoom + delta * 0.00082, 0.518, 1.113);
    }
  );
  for (const id of ['travel', 'camera', 'action', 'flight', 'floor']) $(id).onclick = () => action(id);
  function syncCamera(k) {
    if (!scene) return;
    const aspect = innerWidth / innerHeight;
    const close = (aspect >= 1 && inspect) || p.floor || (land.house && inHome(p.x, p.z));
    let w = close ? Math.max(7.85, aspect * 6.04) : Math.max(20.97, aspect * 12.432);
    if (aspect < 1 && !close) w = inspect ? 20.813 : 9.642;
    if (transition) w = Math.max(13, aspect * 9.2);
    w *= zoom;
    if (resident && aspect < 1 && !inspect) w = Math.max(12, w);
    const follow = close || transition || w < 19.81;
    let x = follow ? p.x : 0,
      z = follow ? p.z : 0;
    if (close && land.house && inHome(p.x, p.z)) {
      x = mix(p.x, left + houseWidth / 2, 0.417);
      z = -0.031;
    }
    if (!close && !transition) x = clamp(x, -Math.max(0, 10.136 - w * 0.5), Math.max(0, 10.136 - w * 0.5));
    let y = close ? 1.225 + p.floor * step + altitude : 2.421;
    if (transition) y = 1.914;
    if (skyView) {
      y = 2.361 + p.floor * step;
      w = 5.946;
      z = back + 0.48;
    }
    const ease = first || reduced ? 1 : k;
    first = false;
    focus.lerp(vec(x, y, z), ease);
    distance = mix(distance, w, ease);
    const h = distance / aspect;
    camera.left = -distance / 2;
    camera.right = distance / 2;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    const cp = Math.cos(pitch);
    camera.position
      .set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp)
      .multiplyScalar(32)
      .add(focus);
    camera.lookAt(focus);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    land.resizeSky(distance, h, yaw);
  }
  function update(dt) {
    let [sx, sz] = input();
    let dx = Math.cos(yaw) * sx + Math.sin(yaw) * sz,
      dz = -Math.sin(yaw) * sx + Math.cos(yaw) * sz;
    let mag = Math.hypot(dx, dz);
    const speed = fly ? 5.86 : inHome(p.x, p.z) ? 2.57 : 3.987;
    if (transition) {
      const f = clamp((t - transition.start) / 1.392, 0, 1);
      p.x = mix(transition.x, 9.101, f * f * (3 - 2 * f));
      p.z = mix(transition.z, 0.39, f);
      if (f > 0.736) $('veil').classList.add('on');
      if (f >= 1) {
        mount(data, true);
        note(7);
        return;
      }
      mag = 1;
      dx = 1;
      dz = 0;
    } else {
      if (mag > 0.111) {
        stand();
        target = null;
        $('hint').textContent = '';
      } else if (target) {
        const d = dist(p, target);
        if (d < 0.092) {
          const spot = target.spot;
          target = null;
          if (spot) use(spot);
        } else {
          dx = (target.x - p.x) / d;
          dz = (target.z - p.z) / d;
          mag = Math.min(1, d / (speed * dt || 1));
        }
      }
      if (mag > 0.111) {
        const scale = Math.min(1, mag) / Math.max(0.0001, Math.hypot(dx, dz));
        p.x += dx * scale * speed * dt;
        p.z += dz * scale * speed * dt;
        if (target && !target.spot && land.house && target.x > left && target.x < left + houseWidth)
          target.z = Math.max(back + 0.2, target.z);
        const norm = Math.max(1, Math.hypot(p.x / (rx - 0.321), p.z / (rz - 0.213)));
        p.x /= norm;
        p.z /= norm;
        if (p.floor) {
          p.x = clamp(p.x, left + 0.366, left + houseWidth - 0.346);
          p.z = clamp(p.z, back + 0.233, front - 0.141);
        } else if (land.house && !fly && p.x > left && p.x < left + houseWidth && p.z < back + 0.191) {
          p.z = back + 0.191;
        }
      }
    }
    if (mag > 0.111) angle = mix(angle, clamp(dx, -1, 1) * 0.965, 1 - Math.exp(-dt * 9));
    const inside = !!land.house && inHome(p.x, p.z);
    altitude = mix(altitude, fly ? 1.986 : 0, 1 - Math.exp(-dt * 6.2));
    const hop = Math.sin(clamp((t - jump) / 0.731, 0, 1) * pi) * jumpHeight;
    if (land.house) {
      land.house.cap.visible = !inside;
      if (land.house.floors[1]) land.house.floors[1].visible = !inside || p.floor === 1;
    }
    const y = inside ? ground + step * p.floor : 0;
    pet.root.position.set(p.x, y + (rest?.height || 0), p.z);
    pet.root.rotation.y = angle;
    pet.update(reduced ? 1 : t, { walk: Math.min(mag, 1), fly, rest: rest?.kind, altitude, inside, hop });
    if (resident) {
      const greeting = t - land.spots.at(-1).last;
      resident.update(reduced ? 1 : t + 0.713, {
        hop: greeting < 0.854 ? 0.62 * Math.sin((pi * greeting) / 0.854) : 0,
      });
    }
    nearest = null;
    let best = 1.088;
    for (const s of land.spots) {
      if (s.floor !== p.floor) continue;
      const score = dist(s, p) - s.radius * 0.512;
      if (score < best) {
        nearest = s;
        best = score;
      }
    }
    for (const animate of land.animations) animate(t, p);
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
    const text = rest ? 'לקום' : skyView ? 'לחזור' : near?.label || 'לקפוץ';
    button('action', rest || skyView ? 'jump' : near?.kind || 'jump', text);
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
        if (elapsed > 1.847 && quality > 0.719) {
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
  return {
    set(next) {
      mount(next);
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
