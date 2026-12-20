export const $ = (id) => document.getElementById(id);
const icons = {
  star: 'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2ZM4 2V6M2 4H6M20 18V22M18 20H22',
  bridge: 'M3 20V6m18 14V6M1 13h22M3 6q9 11 18 0M7 10v3m5-2v2m5-3v3M2 19h3m14 0h3',
  zoom: 'M10 5H5v5m9-5h5v5M5 14v5h5m9-5v5h-5M5 5l5 5m9-5-5 5m-4 4-5 5m9-5 5 5',
  music: 'M9 17V6l11-3v12M9 10l11-3M9 17a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0m11-2a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0',
  mute: 'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6M22 9l-6 6',
  stairs: 'M2 20h6v-5h5v-5h5V5h4M4 12l7-8M4 4h7v7',
  wing: 'M3 19q0-12 18-16-1 5-7 8l5-1q-2 6-9 6l3 1q-5 5-10 2ZM3 19l8-8',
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
      keys.add(e.code);
      e.preventDefault();
    }
    const action = {
      Space: 'action',
      KeyE: 'action',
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
  let context,
    muted = false;
  function note(index = 0) {
    if (muted || !window.AudioContext) return;
    context ??= new AudioContext();
    if (context.state === 'suspended') context.resume().catch(() => {});
    const osc = context.createOscillator(),
      gain = context.createGain(),
      t = context.currentTime;
    osc.frequency.value = 392 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][index % 8] / 12);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.093, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.74);
    osc.connect(gain).connect(context.destination);
    osc.start(t);
    osc.stop(t + 0.76);
  }
  $('audio').onclick = () => {
    muted = !muted;
    $('audio').setAttribute('aria-pressed', String(muted));
    button('audio', muted ? 'mute' : 'music');
    note(4);
  };
  return note;
}
