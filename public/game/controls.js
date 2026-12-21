import { mixer } from './music.js';
export const $ = (id) => document.getElementById(id);
const icons = {
  gift: 'M3 10h18v11H3zM2 7h20v4H2zM12 7v14M12 7C3 7 4 0 8 2c2 1 4 5 4 5s2-4 4-5c4-2 5 5-4 5',
  place: 'M12 3v12M7 10l5 5 5-5M3 15v5h18v-5',
  carry: 'M7 3h10v10H7zM12 3v10M2 15l4 5h12l4-5M7 16h10',
  wait: 'M6 2h12v4l-6 6 6 6v4H6v-4l6-6-6-6zM8 6h8M8 18h8',
  star: 'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2ZM4 2V6M2 4H6M20 18V22M18 20H22',
  bridge: 'M3 20V6m18 14V6M1 13h22M3 6q9 11 18 0M7 10v3m5-2v2m5-3v3M2 19h3m14 0h3',
  zoom: 'M10 5H5v5m9-5h5v5M5 14v5h5m9-5v5h-5M5 5l5 5m9-5-5 5m-4 4-5 5m9-5 5 5',
  music: 'M9 17V6l11-3v12M9 10l11-3M9 17a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0m11-2a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0',
  mute: 'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6M22 9l-6 6',
  stairs: 'M2 20h6v-5h5v-5h5V5h4M4 12l7-8M4 4h7v7',
  wing: 'M3 19q0-12 18-16-1 5-7 8l5-1q-2 6-9 6l3 1q-5 5-10 2ZM3 19l8-8',
  drink: 'M4 8h13l-1 13H6L4 8ZM17 10h2a3 3 0 0 1-2 6h-1M9 8l2-5h4M7 12h7',
  stir: 'M5 9h13l-2 12H7L5 9ZM10 15l4-12M8 13q6 2 8 0M4 5q-3-3 3-3',
  pick: 'M12 21L5 12m7 9 7-9m-7 9v-9M8 18l8-1M9 8C2 3 13-2 12 5c3-7 10 2 3 3 6 4-4 8-3 2-1 6-10 2-3-2Z',
  water: 'M5 9h9v10H5V9Zm0 2C0 9 1 18 5 16m9-2 5-6 2 2-7 8M7 9a3 3 0 1 1 6 0m7 5v1m-2 3v1m4-2v1',
  swim: 'M2 16q3-3 5 0t5 0 5 0 5 0M2 20q3-3 5 0t5 0 5 0 5 0M6 14l7-5-5-4 2-2 7 6-5 5M21 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  float: 'M3 17q3-3 5 0t5 0 5 0 4 0M3 21q3-3 5 0t5 0 5 0 4 0M7 14C4 10 9 2 12 2s8 8 5 12M6 10l3 2 3-2 3 2 3-2',
  butterfly: 'M12 10C3-1-2 8 6 13c-6 6 3 10 6 1 3 9 12 5 6-1 8-5 3-14-6-3Zm0 4V7l-2-3m2 3 2-3',
  chime: 'M8 17V6l12-3v12M8 10l12-3M8 17a3 2 0 1 1-6 0 3 2 0 1 1 6 0m12-2a3 2 0 1 1-6 0 3 2 0 1 1 6 0',
  pass: 'M3 20V10a9 8 0 0 1 18 0v10M7 19v-8a5 5 0 0 1 10 0v8M12 20V10m-3 4 3-4 3 4',
  drawer: 'M4 4h16v15H4ZM4 11h16M10 7h4m-4 8h4M6 19v2m12-2v2',
  shake: 'M12 2 5 11h3l-4 6h16l-4-6h3L12 2ZM12 17v5M4 3 2 7m18-4 2 4',
  look: 'M2 12q10-15 20 0-10 15-20 0Zm14 0a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  greet:
    'M6 11V5a1 1 0 1 1 3 0v5-7a1 1 0 1 1 3 0v7-6a1 1 0 1 1 3 0v6-4a1 1 0 1 1 3 0v10a6 6 0 0 1-11 3l-5-6c-1-2 1-3 4-2',
  exit: 'M5 6v5h5M5 11a8 8 0 1 1 2 7',
  bounce: 'M12 19V4m-5 5 5-5 5 5M4 19q8 5 16 0',
  jump: 'M4 20h16M12 16V4M6 10l6-6 6 6',
  sleep: 'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11ZM16 3v6M13 6h6',
  sit: 'M5 13V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8M5 20v-3m14 3v-3M3 13h18v4H3Z',
  read: 'M2 5q5-2 10 2 5-4 10-2v14q-5-2-10 2-5-4-10-2ZM12 7v14',
  lamp: 'M4 13 8 4h8l4 9ZM12 13v7m-4 0h8',
  splash: 'M12 2Q4 12 5 15a7 7 0 1 0 14 0q1-3-7-13ZM9 15q0 3 3 3',
};
export function button(id, kind, label) {
  const element = $(id);
  if (element.dataset.current !== kind) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    for (const [k, v] of Object.entries({
      class: 'icon',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.8',
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
      'aria-hidden': 'true',
    }))
      svg.setAttribute(k, v);
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', icons[kind] || icons.star);
    svg.append(path);
    element.querySelector('svg')?.remove();
    element.prepend(svg);
    element.dataset.current = kind;
  }
  const span = element.querySelector('span');
  if (span && label && span.textContent !== label) span.textContent = label;
}
export function inputs(canvas, doAction, tap, orbit, zoom) {
  let stickId = null,
    pointer,
    dx = 0,
    dz = 0,
    moved = false;
  const keys = new Set(),
    joy = $('joystick');
  for (const [i, el] of document.querySelectorAll('[data-icon]').entries()) {
    if (!el.id) el.id = 'icon' + i;
    button(el.id, el.dataset.icon);
  }
  const reset = () => {
    keys.clear();
    pointer = null;
    stickId = null;
    dx = dz = 0;
    joy.firstElementChild.style.transform = '';
  };
  const move = (e) => {
    if (e.pointerId !== stickId) return;
    const r = joy.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      z = e.clientY - r.top - r.height / 2;
    const length = Math.max(Math.hypot(x, z), r.width * 0.29);
    dx = x / length;
    dz = z / length;
    joy.firstElementChild.style.transform =
      'translate(' + dx * r.width * 0.29 + 'px,' + dz * r.height * 0.29 + 'px)';
  };
  joy.onpointerdown = (e) => {
    stickId = e.pointerId;
    joy.setPointerCapture(stickId);
    move(e);
  };
  joy.onpointermove = move;
  joy.onlostpointercapture = (e) => {
    if (e.pointerId === stickId) reset();
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointer = { x: e.clientX, y: e.clientY, id: e.pointerId };
    moved = false;
  };
  canvas.onpointermove = (e) => {
    if (pointer?.id !== e.pointerId) return;
    const x = e.clientX - pointer.x,
      y = e.clientY - pointer.y;
    if (!moved && Math.hypot(x, y) < 6) return;
    moved = true;
    orbit(x, y);
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  };
  canvas.onpointerup = (e) => {
    if (pointer?.id === e.pointerId && !moved) tap(e.clientX, e.clientY);
    pointer = null;
  };
  canvas.onpointercancel = () => {
    pointer = null;
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(e.deltaY);
  };
  const arrows = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'KeyW', 'KeyD', 'KeyS', 'KeyA'];
  window.addEventListener('blur', reset);
  window.addEventListener('keydown', (e) => {
    if (e.target.matches('input,select,textarea') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (arrows.includes(e.code)) {
      if (e.target.matches('button')) e.target.blur();
      keys.add(e.code);
      e.preventDefault();
    }
    const action = {
      Space: 'action',
      KeyE: 'action',
      KeyG: 'gardenAction',
      KeyF: 'flight',
      KeyQ: 'floor',
      KeyV: 'camera',
      KeyT: 'travel',
    }[e.code];
    if (action && !e.repeat && !(e.code === 'Space' && e.target.matches('button:focus-visible'))) {
      e.preventDefault();
      doAction(action);
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  const pressed = (i) => Number(keys.has(arrows[i]) || keys.has(arrows[i + 4]));
  return () => [dx + pressed(1) - pressed(3), dz + pressed(2) - pressed(0)];
}
export function sound() {
  const toggle = $('audio'),
    preference = 'two-islands.mute';
  let context,
    volume,
    music,
    area,
    muted = false;
  try {
    muted = localStorage.getItem(preference) === '1';
  } catch {}
  function show() {
    toggle.setAttribute('aria-pressed', String(muted));
    toggle.setAttribute('aria-label', muted ? 'להפעיל מוזיקה וצלילים' : 'להשתיק מוזיקה וצלילים');
    button('audio', muted ? 'mute' : 'music');
  }
  function resume() {
    if (muted || document.hidden || !window.AudioContext || !area) return;
    if (!context) {
      try {
        context = new AudioContext();
        volume = context.createGain();
        volume.connect(context.destination);
        music = mixer(context, volume);
      } catch {
        return;
      }
    }
    if (!music) return;
    if (context.state !== 'running') context.resume().catch(() => {});
    music.arrive(area);
  }
  function pause() {
    if (context && context.state !== 'closed') context.suspend().catch(() => {});
  }
  const unlock = (event) => {
    if (!event.isTrusted || toggle.contains(event.target)) return;
    if (!context || context.state !== 'running') resume();
  };
  // Called once per game, not on a progress update or a bridge opening.
  for (const event of ['pointerdown', 'touchend', 'keydown'])
    window.addEventListener(event, unlock, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else if (context) resume();
  });
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', () => {
    if (context) resume();
  });
  function note(index = 0) {
    if (muted || !context || !volume || document.hidden) return;
    const osc = context.createOscillator(),
      gain = context.createGain(),
      t = context.currentTime;
    osc.frequency.value = 392 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][index % 8] / 12);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.093, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.74);
    osc.connect(gain).connect(volume);
    osc.start(t);
    osc.stop(t + 0.76);
  }
  note.arrive = (id) => {
    area = id;
    if (context && !muted && !document.hidden) music?.arrive(area);
  };
  toggle.onclick = () => {
    muted = !muted;
    try {
      localStorage.setItem(preference, muted ? '1' : '0');
    } catch {}
    show();
    if (muted) pause();
    else {
      resume();
      note(4);
    }
  };
  show();
  return note;
}
