import { $ } from './controls.js';

// The menu of the magic wand: a fan of light at the foot of the picture, with
// a sign and a name for each ability that the companion in the lead has learned.
// Five fit on it with room for a finger; the rest are on a second fan.
const five = 5,
  ns = 'http://www.w3.org/2000/svg';

// A heart that sounds: the voice of each companion.
const voice = 'M12 20.5C5 16 3 12.6 3 9.2A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 2.2c0 3.4-2 6.8-9 11.3ZM8.5 10.5v3M12 9.3v5.4M15.5 10.5v3';
const signs = {
  21: voice,
  22: voice,
  advanced: {
    23: 'M14.5 9.5l6-6M14.5 9.5c-2.6-.6-4 .8-4 3-.1 1.6-1.2 2.4-3 2.6 2.6 1.9 7.4 1.5 8.2-2.4.2-1.4-.2-2.4-1.2-3.2ZM3 20.5c3-2.5 5 1.5 8 0s4-1.5 7 0',
    24: 'M19.5 4c-8-.5-13 4-13 10.5 0 1.2.2 2 .5 3 6.5 1 12-4 12.5-13.5ZM4 20.5 14.5 9.5M10 14h4.5M9.8 10.3V14',
    25: 'M3 8h10.5a2.7 2.7 0 1 0-2.7-2.7M3 12h15.3a2.7 2.7 0 1 1-2.7 2.7M3 16h7.2a2.5 2.5 0 1 1-2.5 2.5',
    26: 'M12 2.8c3 3 4.2 5 4.2 6.7H7.8c0-1.7 1.2-3.7 4.2-6.7ZM3 12.5h18M7.8 15.5h8.4M9.3 18.3h5.4M11 21h2',
    27: 'M2.5 20 8.5 10.5l3.8 6 2.7-3.5 6.5 7ZM13.5 6.5a4.5 4.5 0 0 1 4.5 4.5M13.5 2.5a8.5 8.5 0 0 1 8.5 8.5',
    28: 'M2.5 20h19M6.5 20a5.5 5.5 0 0 1 11 0M5 13.5 3.3 11.8M19 13.5l1.7-1.7M12 9.2V3.3l4 1.2M12 9.2a1.7 1.7 0 1 1-1.7-1.7A1.7 1.7 0 0 1 12 9.2Z',
    29: 'M3 18.5a9 9 0 0 1 18 0M6.5 18.5a5.5 5.5 0 0 1 11 0M10 18.5a2 2 0 0 1 4 0M12 3v3.5M10.3 4.8h3.5M19.5 5.5v.1M4.5 5.5v.1',
    30: 'M12 2.8a2.4 2.4 0 1 0 .01 0ZM9 7.5C6.5 11 4.5 16 4 20.5c3-1.5 5-1.5 8 0 3-1.5 5-1.5 8 0-.5-4.5-2.5-9.5-5-13ZM12 11v9.5',
    31: 'M12 2.5c3.5 2.3 5 4.8 5 7.6 0 2.9-2 5-5 5s-5-2.1-5-5c0-1.3.4-2.4 1-3.3.5.9 1.3 1.5 2.3 1.7C10 6.3 10.6 4.4 12 2.5ZM9 18h6M6.5 21h11',
    32: 'M12 9.2a2.8 2.8 0 1 0 .01 0ZM12 9.2c-1.7-2-1.7-4.5 0-6.2 1.7 1.7 1.7 4.2 0 6.2ZM12 14.8c-1.7 2-1.7 4.5 0 6.2 1.7-1.7 1.7-4.2 0-6.2ZM9.2 12c-2-1.7-4.5-1.7-6.2 0 1.7 1.7 4.2 1.7 6.2 0ZM14.8 12c2-1.7 4.5-1.7 6.2 0-1.7 1.7-4.2 1.7-6.2 0ZM6 6l2.5 2.5M18 6l-2.5 2.5M6 18l2.5-2.5M18 18l-2.5-2.5',
    33: 'M12 3l7.5 3v5.5c0 4.5-3 7.5-7.5 9.5-4.5-2-7.5-5-7.5-9.5V6ZM12 16.5V11M12 11.8c-2 0-3-1.2-3-3 2 0 3 1.2 3 3ZM12 11.8c2 0 3-1.2 3-3-2 0-3 1.2-3 3Z',
    34: 'M6 2.8c0 6.5 6 6.5 6 13M12 2.8c0 6.5-6 6.5-6 13M12 2.8c0 6.5 6 6.5 6 13M18 2.8c0 6.5-6 6.5-6 13M3 19.5c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0 3-1.5 4.5 0 3 1.5 4.5 0',
    35: 'M8 3.5h8L20 9l-8 11.5L4 9ZM4 9h16M8 3.5 9.5 9 12 20.5 14.5 9 16 3.5',
    36: 'M3 13h18c-.5 5-4 7.5-9 7.5S3.5 18 3 13ZM6 17l4.5-4M10.5 19.5 17 13M12 3c2.3 1.7 3.2 4 2.5 7h-5C8.8 7 9.7 4.7 12 3Z',
    37: 'M12 9.8a2.2 2.2 0 1 0 .01 0ZM12 9.8c-2.4-1.9-2.4-5.5 0-7 2.4 1.5 2.4 5.1 0 7ZM14.1 11.3c.9-2.9 4.4-4 6.5-2.2-.7 2.7-4 4-6.5 2.2ZM13.3 13.8c3 .2 4.9 3.3 3.9 5.9-2.8.2-5.1-2.9-3.9-5.9ZM10.7 13.8c-3 .2-4.9 3.3-3.9 5.9 2.8.2 5.1-2.9 3.9-5.9ZM9.9 11.3C9 8.4 5.5 7.3 3.4 9.1c.7 2.7 4 4 6.5 2.2Z',
    38: 'M16.5 3.5a3.7 3.7 0 1 0 .01 0ZM2.5 20.5c5 0 8-2.5 9.8-7.5M2.5 16c3.2 0 5.5-1.5 7-4.5M7.5 21.5c4.2-.6 7-3 8.5-7',
    39: 'M3.5 8.5 7.7 12 12 5l4.3 7 4.2-3.5-1.7 9.5H5.2ZM5.2 21h13.6M12 2v.1M3.5 5.5v.1M20.5 5.5v.1',
    40: 'M2.5 17.5h19M6 17.5a6 6 0 0 1 12 0M12 8.3V3M4.8 10.8 2.7 8.7M19.2 10.8l2.1-2.1M8.3 7.2 7.2 4.7M15.7 7.2l1.1-2.5M7 21h10',
  },
  beginner: {
    23: 'M12 5.5a7.5 7.5 0 1 0 .01 0ZM5.5 9.5c4.5-.5 9.5 2.5 11 9M7.8 6.8C13 7 18 10.5 19.4 14.5M4.8 15c3 .3 5.5 2 6.3 5.4M19 20.5h3M4 2v3.5M2.3 3.8h3.5',
    24: 'M3 20.5c5-1.7 13-1.7 18 0M12 16V5.5M8.3 9.2 12 5.5l3.7 3.7M5 13v.1M19 13v.1M6 5v.1M18 5v.1',
    25: 'M2.5 16.5h19M14.5 3.5a5 5 0 1 0 4.5 7 4.2 4.2 0 0 1-4.5-7ZM5 16.5v3.5M19 16.5v3.5',
    26: 'M5.5 3.5v14h14c0-2-.8-3.2-3-3.5-3.5-.5-5-1.5-5-4.5v-6ZM3.5 20.8h15c1.5 0 2.5-.8 2.5-2M8.5 17.5v3.3M15.5 17.5v3.3',
    27: 'M12 14.5 7.5 21h9ZM3.5 14.5h17M7 14.5a2 2 0 1 1 .01-4 2 2 0 0 1-.01 4ZM17 14.5a2.8 2.8 0 1 1 .01-5.6 2.8 2.8 0 0 1-.01 5.6ZM12 3v3.5M10.3 4.8h3.5',
    28: 'M12 20.5 5 12.3C2.8 9.3 4 5 7.2 4.3 10 3.8 11.6 6 12 9c.4-3 2-5.2 4.8-4.7C20 5 21.2 9.3 19 12.3ZM12 9v11.5M4.6 9.5 12 14.5M19.4 9.5 12 14.5',
    29: 'M14.2 8.2l1.7 3.5 3.9.5-2.8 2.7.7 3.9-3.5-1.9-3.5 1.9.7-3.9-2.8-2.7 3.9-.5ZM3 3l5 5M9 2.5 11.5 5M2.5 9 5 11.5',
    30: 'M16 4a4 4 0 1 0 .01 0ZM12.6 10.7 3 20.5M10.7 7.3 3 14M16 13.3l-6 7.2',
    31: 'M7 18.5a4 4 0 0 1-.6-8 5.7 5.7 0 0 1 10.9-1 4.5 4.5 0 0 1 .2 9ZM9 13.5c.9.9 2.1.9 3 0 .9.9 2.1.9 3 0',
    32: 'M9 18V6l10-2.2V16M9 9.8 19 7.6M9 18a2.5 2.5 0 1 1-2.5-2.5A2.5 2.5 0 0 1 9 18ZM19 16a2.5 2.5 0 1 1-2.5-2.5A2.5 2.5 0 0 1 19 16Z',
    33: 'M6 7c1.7 0 3 2.2 3 5s-1.3 5-3 5-3-2.2-3-5 1.3-5 3-5ZM12 4.5c2 0 3.5 3.3 3.5 7.5s-1.5 7.5-3.5 7.5-3.5-3.3-3.5-7.5S10 4.5 12 4.5ZM18 7c1.7 0 3 2.2 3 5s-1.3 5-3 5-3-2.2-3-5 1.3-5 3-5Z',
    34: 'M12 9.3a2.7 2.7 0 1 0 .01 0ZM12 5.5c5.2 0 9.5 2.9 9.5 6.5s-4.3 6.5-9.5 6.5S2.5 15.6 2.5 12 6.8 5.5 12 5.5ZM19 5.5a1.5 1.5 0 1 0 .01 0ZM5.5 15.7a1.5 1.5 0 1 0 .01 0Z',
    35: 'M12 12.3c2.7 0 4.7 2 4.7 4.3 0 1.8-1.3 2.9-2.8 2.9-.8 0-1.2-.4-1.9-.4s-1.1.4-1.9.4c-1.5 0-2.8-1.1-2.8-2.9 0-2.3 2-4.3 4.7-4.3ZM5.5 9.3v2.6M9.7 5.5v3M14.3 5.5v3M18.5 9.3v2.6',
    36: 'M12 2.5a9 9 0 1 0 .01 0ZM12.8 6.3a5.3 5.3 0 1 0 4.4 7.7 4.7 4.7 0 0 1-4.4-7.7ZM6 22h12',
    37: 'M12 14c5 0 9 1.2 9 2.8s-4 2.9-9 2.9-9-1.3-9-2.9S7 14 12 14ZM9.5 16.8h5M4.5 9c2-4.5 6-6 9.3-4.5 1.7-1.6 3.7-1.6 5.2-.5-.3 2-1.6 3-3.5 3.2C14.5 10 9.5 11 4.5 9Z',
    38: 'M12 6.5a5.5 5.5 0 1 0 .01 0ZM7.3 14.8c-3 1.9-5 3.2-4.6 4 .6 1.2 5.6-.3 11.1-3.4s9.3-6.6 8.6-7.9c-.5-.8-2.8-.2-5.7 1',
    39: 'M12 3.5 3.5 11h17ZM5 11v9.5h14V11M9.5 20.5V16a2.5 2.5 0 0 1 5 0v4.5M12 3.5V1.5M8.5 6.7 8 11M15.5 6.7l.5 4.3',
    40: 'M12 10.7a1.3 1.3 0 1 0 .01 0ZM12 7.5c3 0 4.8 2 4.8 4.5 0 4-3.8 6.5-8 6C5 17.5 3 15 3 12M12 16.5c-3 0-4.8-2-4.8-4.5 0-4 3.8-6.5 8-6C19 6.5 21 9 21 12M19.5 3.5v.1M4.5 20.5v.1',
  },
};
export const sign = (student, stage) => signs[stage] ?? signs[student][stage];
const cross = 'M6.500 6.500l11 11M17.500 6.500l-11 11',
  more = 'M9.500 5.500 16 12l-6.500 6.500';

const make = (name, attributes = {}, ...children) => {
  const e = document.createElementNS(ns, name);
  for (const k in attributes) e.setAttribute(k, attributes[k]);
  e.append(...children);
  return e;
};
const at = (a, r) => [Math.cos(a) * r, -Math.sin(a) * r].map((v) => v.toFixed(1)).join(' ');
// One blade of the fan, between two angles and two distances from its hinge.
const blade = (a, b, r, R) => 'M' + at(a, r) + 'L' + at(a, R) + 'A' + R + ' ' + R + ' 0 0 0 ' + at(b, R) + 'L' + at(b, r) + 'A' + r + ' ' + r + ' 0 0 1 ' + at(a, r) + 'Z';
// From where to where a blade between the angles a and b is, `high` above its
// hinge.
function room(a, b, high) {
  const rim = Math.sqrt(176 ** 2 - high ** 2),
    hub = Math.sqrt(Math.max(0, 66 ** 2 - high ** 2)),
    from = Math.max(high / Math.tan(b), -rim),
    to = Math.min(high / Math.tan(a), rim);
  return a + b < Math.PI ? [Math.max(from, hub), to] : [from, a + b > Math.PI + 0.01 ? Math.min(to, -hub) : to];
}
// All ways to write a name in one to three lines.
function lines(name) {
  const words = name.split(' ');
  return Array.from({ length: 2 ** (words.length - 1) }, (_, cut) => words.reduce((rows, word, i) => (i && !((cut >> (i - 1)) & 1) ? [...rows.slice(0, -1), rows.at(-1) + ' ' + word] : [...rows, word]), [])).filter((rows) => rows.length < 4);
}
// The one that can be written largest where a blade is this wide: the size, the
// middle and the rows. Whatever letters a phone has, they stay inside.
const em = 12.5;
let pen = null;
function fit(name, a, b, top) {
  if (!pen) {
    pen = document.createElement('canvas').getContext('2d');
    pen.font = '700 ' + em + 'px ' + getComputedStyle($('ui')).fontFamily;
  }
  return lines(name)
    .map((rows) => {
      const rooms = rows.map((_, i) => room(a, b, top - i * em * 1.06)),
        [from, to] = [Math.max(...rooms.map((q) => q[0])) + 4, Math.min(...rooms.map((q) => q[1])) - 4],
        size = em * Math.min(1, (to - from) / Math.max(...rows.map((row) => pen.measureText(row).width)));
      return { rows, size, x: (from + to) / 2, rank: size - 0.7 * Math.abs(rows.length - 2) };
    })
    .sort((p, q) => q.rank - p.rank)[0];
}
const drawing = (d, x, y, k) => make('path', { d, class: 'sign', transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + k + ') translate(-12 -12)' });

// `choose` is told the stage of an ability, `closed` that the menu is gone.
export function createFan({ choose, closed }) {
  const style = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('fan.css', import.meta.url).href }),
    ready = new Promise((done) => (style.onload = style.onerror = done)),
    root = document.createElement('div');
  root.id = 'fan';
  root.hidden = true;
  document.head.append(style);
  $('ui').append(root);
  let page = 0,
    list = [],
    before = null;
  function draw(turned) {
    const pages = Math.ceil(list.length / five),
      shown = list.slice(page * five, (page + 1) * five),
      wide = Math.min(0.9, Math.PI / shown.length),
      svg = make('svg', { viewBox: '-182 -180 364 184', role: 'menu', 'aria-label': 'הקסמים שלה' });
    // The first one is on the right, where reading begins.
    shown.forEach(({ stage, name, d }, i) => {
      const mid = Math.PI / 2 + (i - (shown.length - 1) / 2) * wide,
        [a, b] = [Math.max(mid - wide / 2, 0.02), Math.min(mid + wide / 2, Math.PI - 0.02)],
        // The lowest blades lie nearly flat: their names keep off the edge.
        low = Math.sin(mid) < 0.5,
        [x, high] = [Math.cos(mid) * (low ? 124 : 139), Math.sin(mid) * (low ? 124 : 139) + (low ? 14 : 0)],
        { rows, size, x: middle } = fit(name, a, b, high - 30),
        label = make('text', { y: (30 - high).toFixed(1), 'font-size': size.toFixed(2) });
      rows.forEach((row, k) => label.append(make('tspan', { x: middle.toFixed(1), dy: k ? '1.06em' : 0 }, row)));
      svg.append(make('g', { class: 'blade', role: 'menuitem', tabindex: -1, 'aria-label': name, 'data-stage': stage }, make('path', { d: blade(mid - wide / 2 + 0.014, mid + wide / 2 - 0.014, 66, 176), class: 'pane' }), drawing(d, x, -high, 1.42), label));
    });
    // The hinge closes the fan, and turns it over when there is a second one.
    const hinge = (from, to, name, act, icon, x) => make('g', { class: 'hinge', role: 'menuitem', tabindex: -1, 'aria-label': name, 'data-act': act }, make('path', { d: blade(from, to, 0.1, 58), class: 'pane' }), drawing(icon, x, -25, 1.1));
    if (pages > 1) svg.append(hinge(0.02, Math.PI / 2 - 0.02, 'עוד קסמים', 'more', more, 25), hinge(Math.PI / 2 + 0.02, Math.PI - 0.02, 'לסגור', 'close', cross, -25));
    else svg.append(hinge(0.02, Math.PI - 0.02, 'לסגור', 'close', cross, 0));
    root.replaceChildren(svg);
    root.classList.toggle('turned', !!turned);
    svg.querySelector('[tabindex]').focus({ preventScroll: true });
  }
  function press(g) {
    if (!g) return;
    const { act, stage } = g.dataset;
    if (act === 'more') {
      page = (page + 1) % Math.ceil(list.length / five);
      draw(true);
    } else {
      fan.close();
      if (stage) choose(+stage);
    }
  }
  root.onclick = (e) => {
    const g = e.target.closest?.('[role=menuitem]');
    if (g) press(g);
    else fan.close();
  };
  root.onkeydown = (e) => {
    if (e.key === 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return;
    // Nothing of this is meant for the game behind.
    e.stopPropagation();
    e.preventDefault();
    const all = [...root.querySelectorAll('[role=menuitem]')],
      i = all.indexOf(document.activeElement),
      step = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key];
    if (step) all[(i + step + all.length) % all.length].focus();
    else if (e.key === 'Escape' || e.code === 'KeyC') fan.close();
    else if (e.key === 'Enter' || e.key === ' ') press(all[i]);
  };
  const fan = {
    ready,
    get open() {
      return !root.hidden;
    },
    // `list` holds { stage, name, d } of all that she can do.
    show(next, theme) {
      if (next.length !== list.length || next[0].name !== list[0]?.name) page = 0;
      list = next;
      before = document.activeElement;
      root.dataset.theme = theme;
      root.hidden = false;
      $('ui').classList.add('fanned');
      $('wand').setAttribute('aria-expanded', 'true');
      draw();
    },
    close() {
      if (root.hidden) return;
      root.hidden = true;
      root.replaceChildren();
      $('ui').classList.remove('fanned');
      $('wand').setAttribute('aria-expanded', 'false');
      if (before?.isConnected && before !== document.body) before.focus({ preventScroll: true });
      closed?.();
    },
    drop() {
      fan.close();
      root.remove();
      style.remove();
    },
  };
  return fan;
}
