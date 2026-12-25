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
  // Chapter Two: the shared home, the garden, two friends and small choices.
  down: 'M2 5h4v5h5v5h5v5h6M19 3v8m-3-3 3 3 3-3',
  sink: 'M3 21h18M8 21V9a4.5 4.5 0 0 1 9 0v2M5 13h6M17 14.5q-1.7 2.4 0 3.2 1.7-.8 0-3.2',
  cook: 'M4 11h16v6a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3ZM2 11h20M9 7q-2-2 0-4m6 4q-2-2 0-4',
  snack: 'M6 2h12v20H6ZM6 10h12M9 5v2m0 6v4',
  eat: 'M6 2v6a3 3 0 0 0 6 0V2M9 2v20M17 22V2q-4 4-3 11h3',
  brush: 'M3 17h11v3H3ZM14 17h7v3h-7M15.5 17v-4m2.5 4v-4m2.5 4v-4M8 11q-3-3 0-6 3 3 0 6',
  soap: 'M9 15a5 5 0 1 0-.01 0ZM17 9a3 3 0 1 0-.01 0ZM17 21a3.5 3.5 0 1 0-.01 0ZM6.5 9q.5-2 2.5-2',
  bath: 'M2 12h20v2a6 6 0 0 1-6 6H8a6 6 0 0 1-6-6ZM6 20l-1 2m13-2 1 2M5 12V5a2.5 2.5 0 0 1 5 0M7.5 6h5',
  flush: 'M5 3h6v8H5ZM3 11h16q0 6-6 7v3H7v-4q-4-1-4-6ZM8 6v1',
  spin: 'M4 2h16v20H4ZM4 7h16M12 19a4.5 4.5 0 1 0-.01 0ZM7 4.5h.01M10 4.5h.01M9 15q1.5-1.5 3 0t3 0',
  groom: 'M3 6h18v4H3ZM5 10v8m2.8-8v8m2.8-8v8m2.8-8v8m2.8-8v8M19 10v8',
  musicbox: 'M4 12h16v9H4ZM4 12l2-3h12l2 3M20 17h2.5v-3M12 8V3l4-1v5M12 8a1.6 1.3 0 1 1-3.2 0 1.6 1.3 0 1 1 3.2 0',
  charm: 'M12 2v3M4 5h16M4 5v5m8-5v8m8-8v5M4 14a2 2 0 1 0-.01 0ZM12 19l2.5-3-2.5-3-2.5 3ZM20 14a2 2 0 1 0-.01 0Z',
  picture: 'M3 4h18v16H3ZM6 16l4-5 3 3 2-2 3 4ZM16 9a1.3 1.3 0 1 0-.01 0Z',
  play: 'M7 3q-4 8 1 16h8q5-8 1-16M7 3q5 4 10 0M9.5 5v14M12 5v14M14.5 5v14M6 22h12',
  gather: 'M12 13a5.5 5.5 0 1 0-5-7 4.5 4.5 0 0 0 1 8.5h8A4.5 4.5 0 0 0 17 6M12 14v8M5 18v3m-1.5-1.5h3M19 18v3m-1.5-1.5h3',
  raft: 'M3 13h18l-3 5H6ZM12 13V3q5 2 6 7h-6M2 21q2.5-2 5 0t5 0 5 0 5 0',
  symbol: 'M4 21V11a8 8 0 0 1 16 0v10M12 8l1.2 3.3 3.3 1.2-3.3 1.2L12 17l-1.2-3.3-3.3-1.2 3.3-1.2Z',
  lantern: 'M8 8h8l1.5 9h-11ZM9 8a3 3 0 0 1 6 0M10 17v3h4v-3M12 11v3M12 5V2',
  swing: 'M3 21 7 3h10l4 18M10 3v11m4-11v11M8 14h8',
  scope: 'M3 11 15 4l3 5L6 16ZM15 4l3-1.5 3 5L18 9M11 13l-4 8m4-8 4 8M11 13v8',
  release: 'M12 15a3 3 0 1 0-.01 0ZM12 5V3m0 18v-2M5 12H3m18 0h-2M7 7 5.5 5.5M17 7l1.5-1.5M7 17l-1.5 1.5M17 17l1.5 1.5',
  fountain: 'M3 18h18l-2 4H5ZM12 18V8M12 8q-5-5-7 3M12 8q5-5 7 3M12 6q-2-3 0-4 2 1 0 4',
  dance: 'M12 6a2 2 0 1 0-.01 0ZM6 9q6 4 12 0M12 11v4M12 15l-4 6m4-6 4 6M3 14q1 2 3 2M21 14q-1 2-3 2',
  heart: 'M12 21C2 14 3 5 8 5q3 0 4 3 1-3 4-3c5 0 6 9-4 16Z',
  cup: 'M5 8h12v5a6 6 0 0 1-12 0ZM17 9h2a2.5 2.5 0 0 1 0 6h-2M5 22h12M9 5V3m4 2V3',
  pancake: 'M12 7c5 0 9 1.2 9 2.7s-4 2.6-9 2.6-9-1.1-9-2.6S7 7 12 7ZM3 10v4c0 1.5 4 2.6 9 2.6s9-1.1 9-2.6v-4M3 14v4c0 1.5 4 2.6 9 2.6s9-1.1 9-2.6v-4M10 7V5h4v2',
  soup: 'M3 11h18a9 8 0 0 1-6 8H9a9 8 0 0 1-6-8ZM8 22h8M8.5 7q-1.5-2 0-4M12 7q-1.5-2 0-4m3.5 4q-1.5-2 0-4',
  apple: 'M12 8C8 5 3 7 4 14c1 6 5 8 8 6 3 2 7 0 8-6 1-7-4-9-8-6ZM12 8q-1-4 3-6',
  melon: 'M2 8a10.5 10.5 0 0 0 20 0ZM5 8a7.5 7.2 0 0 0 14 0M9 11v.01M12 12.5v.01M15 11v.01',
  cake: 'M3 21h18M4 21v-8h16v8M4 16q2.7 2.4 5.3 0t5.3 0 5.3 0M12 13V8M12 5.5q-1.5-1.5 0-3.5 1.5 2 0 3.5',
  juice: 'M6 8h12l-1.5 14h-9ZM6.5 12h11M13 8l2-6h4',
  bow: 'M12 12C7 5 2 6 3 12s5 6 9 0c4 6 8 6 9 0s-4-7-9 0ZM10 14l-3 7m7-7 3 7',
  hat: 'M2 18q10 5 20 0-2-2-4-2L16 6q-4-3-8 0L6 16q-2 0-4 2ZM6.5 12.5q5.5 3 11 0',
  wreath: 'M4 15a8 5 0 0 1 16 0M4 17a2 2 0 1 0-.01 0ZM8 12a2 2 0 1 0-.01 0ZM16 12a2 2 0 1 0-.01 0ZM20 17a2 2 0 1 0-.01 0ZM12 10.5a2 2 0 1 0-.01 0Z',
  bare: 'M12 20a8 8 0 1 0-.01 0ZM6.5 6.5l11 11',
  sun: 'M12 16.5a4.5 4.5 0 1 0-.01 0ZM12 4V2m0 20v-2M4 12H2m20 0h-2M6 6 4.5 4.5M18 6l1.5-1.5M6 18l-1.5 1.5M18 18l1.5 1.5',
  mountain: 'M2 20 9 7l4 7 3-5 6 11ZM6.5 12l2.5 1.5 2-1.5',
  flower: 'M12 14.5a2.5 2.5 0 1 0-.01 0ZM12 9.5c-5-8 5-8 0 0ZM14.5 12c8-5 8 5 0 0ZM12 14.5c5 8-5 8 0 0ZM9.5 12c-8 5-8-5 0 0Z',
  // Chapter Three: a wand with a star. The forty signs of the menu come with it.
  wand: 'M3 21 12.4 11.6M15.5 3.2q.7 4.6 5.3 5.3-4.6.7-5.3 5.3-.7-4.6-5.3-5.3 4.6-.7 5.3-5.3ZM5.5 4v4M3.5 6h4M19 16.5v4M17 18.5h4',
  // Voice bubbles: the ring with a bubble that leaves it, a voice, and a bubble
  // that bursts.
  bubble: 'M7.5 15.5a4 4 0 1 0-.01 0ZM5.2 14.9 2.5 21.5M16.5 13.5a5 5 0 1 0-.01 0ZM13.6 7.4q.6-2 2.6-2.4M18 20.5a1.8 1.8 0 1 0-.01 0Z',
  listen: 'M4 10v4M8 6.5v11M12 3.5v17M16 7v10M20 10v4',
  pop: 'M17.7 9a6.4 6.4 0 0 1 0 6M15 17.7a6.4 6.4 0 0 1-6 0M6.3 15a6.4 6.4 0 0 1 0-6M9 6.3a6.4 6.4 0 0 1 6 0M17.7 6.3l2.2-2.2M17.7 17.7l2.2 2.2M6.3 17.7l-2.2 2.2M6.3 6.3 4.1 4.1M9.3 11q.4-1.5 1.8-1.9',
};
// Kinds that share a drawing with an older one.
Object.assign(icons, { tend: icons.water, touch: icons.heart, petPlay: icons.heart, nuzzle: icons.heart, highfive: icons.greet, duet: icons.dance });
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
  for (const el of document.querySelectorAll('[data-icon]')) button(el.id, el.dataset.icon);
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
      KeyR: 'floorDown',
      KeyX: 'swap',
      KeyM: 'magic',
      KeyC: 'wand',
      Digit1: 'pick0',
      Digit2: 'pick1',
      Digit3: 'pick2',
      Digit4: 'pick3',
    }[e.code];
    if (action && !e.repeat && !(e.code === 'Space' && e.target.matches('button:focus-visible'))) {
      e.preventDefault();
      doAction(action);
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  const pressed = (i) => Number(keys.has(arrows[i]) || keys.has(arrows[i + 4]));
  // `reset` lets go of everything that is held down.
  return Object.assign(() => [dx + pressed(1) - pressed(3), dz + pressed(2) - pressed(0)], { reset });
}
export function sound() {
  const toggle = $('audio'),
    preference = 'two-islands.mute';
  let context,
    volume,
    music,
    area,
    loud = 1,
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
        volume.gain.value = loud;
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
  // Water, steam, a turning drum or wind: a loop of soft noise through one
  // filter. Returns a function that ends it early.
  const winds = { water: ['bandpass', 1700, 0.5, 0.055], steam: ['highpass', 4200, 0.4, 0.016], whirl: ['bandpass', 620, 1.4, 0.075], hum: ['lowpass', 240, 2.4, 0.12], wind: ['bandpass', 820, 0.7, 0.035] };
  let noise;
  note.hush = (kind, seconds) => {
    if (muted || !context || !volume || document.hidden || !winds[kind]) return () => {};
    const [type, frequency, q, loud] = winds[kind],
      t = context.currentTime;
    if (!noise) {
      noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const wave = noise.getChannelData(0);
      for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1;
    }
    const source = context.createBufferSource(),
      filter = context.createBiquadFilter(),
      gain = context.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(loud, t + 0.18);
    gain.gain.setValueAtTime(loud, t + Math.max(0.2, seconds - 0.35));
    gain.gain.linearRampToValueAtTime(0.0001, t + seconds);
    source.connect(filter).connect(gain).connect(volume);
    source.start(t);
    source.stop(t + seconds + 0.02);
    return () => {
      const now = context.currentTime;
      if (now >= t + seconds) return;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0.0001, now, 0.05);
      source.stop(now + 0.3);
    };
  };
  // Where whoever brings sounds of her own (voices.js) may let them be heard.
  // Nowhere while the sound is off or before somebody has touched the page.
  note.studio = () => (muted || !volume || document.hidden ? null : { context, volume });
  // Everything that sounds grows quieter together at nightfall, or comes back.
  note.fade = (goal, seconds) => {
    const from = loud;
    loud = goal;
    if (!volume) return;
    const t = context.currentTime,
      { gain } = volume;
    gain.cancelScheduledValues(t);
    gain.setValueAtTime(gain.value, t);
    // To the ear, the first half of a fade is the smaller one.
    gain.linearRampToValueAtTime(goal + (from - goal) * 0.3, t + seconds * 0.45);
    gain.linearRampToValueAtTime(goal, t + seconds);
  };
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
