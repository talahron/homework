import { children, other } from './catalog.js';
import { crescent, heart, starShape } from './grove.js';
import { glide } from './effects.js';
import { bring } from './parts.js';
import { bubbleSite } from './places.js';
import { blend, clamp, diamond, group, halo, lathe, leaf, lit, oval, pi, picture, prism, relief, ring, rock, shades, share, slab, solid, sweep, tau, tube } from './shape.js';
import { CanvasTexture, CircleGeometry } from './three.js';

// The bubble blower: a basin of soap and a ring to blow through, one in each
// world, on the side of the bridge. Whoever speaks into the ring blows a bubble
// that carries her voice to her sister (bubbles.js does that, and arrives only
// when somebody comes near). What stands here all the time is part of the
// island's own mesh, and only the thin film of soap in the ring moves.

// The ring from the foot of the station: how high its middle is, how wide it
// is, how far it is turned from the viewer towards the other world, and how far
// it leans back. `through` is the way that a breath takes through it.
export const hoop = { y: 2.16, r: 0.5, turn: 0.8, lean: 0.3 };
export const through = (d) => [Math.sin(hoop.turn) * Math.cos(hoop.lean) * d, Math.sin(hoop.lean), Math.cos(hoop.turn) * Math.cos(hoop.lean)];
const gold = { c: ['#d9944a', '#ffeaa0'], shine: 0.6 };

// A film of soap as a picture: bands of colour that follow its thickness, the
// same three waves of light as in the real bubble (soap.js).
let film;
export function filmMap() {
  if (film) return film;
  const n = 96,
    ctx = Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d'),
    data = ctx.createImageData?.(n, n);
  if (data) {
    for (let j = 0, at = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * 2 - 1,
          y = (j / (n - 1)) * 2 - 1,
          r = Math.hypot(x, y),
          swirl = Math.sin(3.1 * x + 1.7 * Math.sin(2.3 * y + 1)) + Math.sin(3.7 * y + 1.9 * Math.sin(2.9 * x)),
          thick = 330 + 90 * y + 75 * swirl;
        for (const wave of [650, 532, 450]) data.data[at++] = 70 + 185 * Math.sin((tau * 1.33 * thick) / wave) ** 2;
        data.data[at++] = 255 * clamp((1 - r) * 14, 0, 1) * (0.34 + 0.5 * r ** 3);
      }
    ctx.putImageData(data, 0, 0);
  }
  return (film = share(new CanvasTexture(ctx.canvas)));
}

// Five petals and a golden heart.
function blossom(g, [x, y, z], s, c, a = 0) {
  for (let i = 0; i < 5; i++) {
    const b = a + (i / 5) * tau;
    leaf(g, { c, glow: 0.18 }, [x, y, z], [x + Math.cos(b) * s, y + Math.sin(b) * s, z + s * 0.3], s * 0.42, { steps: 2, single: true, blunt: 0.35, shape: 1.3 });
  }
  oval(g, lit('#ffd873', 0.6), x, y, z + s * 0.2, s * 0.26, s * 0.26, s * 0.18, 6);
}
// The soap and its foam: a handful of pearls at the edge of the basin.
function soap(g, y, r, water, c) {
  slab(g, lit(water, 0.55), 0, y - 0.03, 0, r * 1.05, 0.03, r * 1.05, 14);
  for (const [a, s, up] of [[0.35, 0.085, 0], [0.85, 0.06, 0.02], [1.25, 0.075, 0], [2.3, 0.066, 0], [2.75, 0.085, 0.01]])
    oval(g, { c, glow: 0.2, shine: 0.8 }, Math.cos(a) * r * 0.82, y + s * 0.3 + up, Math.sin(a) * r * 0.82, s, s, s, 7);
}

// An alpine bell grows from an old mossy stone, and its tendril curls into the
// ring. Dew hangs from the lowest leaf. `loop` is where the ring belongs, and
// `foot` its lowest point.
function mountains(g, loop, foot, d) {
  const stone = ['#9693b4', '#f4ebe6'],
    green = ['#3f9a7c', '#b4ea9c'],
    vine = ['#5a9a6c', '#cfeea0'];
  rock(g, stone, 0, 0.09, 0, 0.52, 0.2, 0.44, 2);
  for (const [x, z, s, seed] of [[-0.46, 0.22, 0.17, 4], [0.42, 0.28, 0.2, 5], [0.34, -0.3, 0.16, 1]]) rock(g, stone, x, s * 0.35, z, s * 1.25, s * 0.8, s, seed);
  for (const [x, y, z, w] of [[-0.12, 0.23, 0.1, 0.27], [0.3, 0.13, 0.36, 0.17], [-0.42, 0.13, 0.3, 0.12]]) oval(g, { c: green }, x, y, z, w, w * 0.34, w * 0.74, 9);
  lathe(g, stone, [[0.27, 0.16], [0.29, 0.24], [0.19, 0.36], [0.125, 0.56], [0.12, 0.72], [0.19, 0.88], [0.24, 0.95]], 12);
  for (const [y, r] of [[0.37, 0.185], [0.82, 0.165]]) ring(g, gold, 0, y, 0, r, 0.026, 1, true, 5, 16);
  // The bell opens like a lily: its petals rise and then lean out.
  lathe(g, { c: ['#e58fa0', '#fff1e2'], glow: 0.2 }, [[0.05, 0.92], [0.17, 0.97], [0.26, 1.08], [0.35, 1.2]], 14);
  for (const [n, far, high, w, off, c] of [[6, 0.68, 1.27, 0.19, 0, ['#d9577f', '#ffc7b8']], [6, 0.56, 1.42, 0.16, 0.5, ['#e8718f', '#ffe6cf']]])
    for (let i = 0; i < n; i++) {
      const a = ((i + off) / n) * tau + 0.26,
        x = Math.cos(a),
        z = Math.sin(a);
      leaf(g, { c, glow: 0.14 }, [x * 0.1, 0.93, z * 0.1], [x * far, high, z * far], w, { bow: [-x * 0.12, 0.07, -z * 0.12], face: [-x * 0.7, 1, -z * 0.7], steps: 5, shape: 1.15, cup: 0.16 });
    }
  soap(g, 1.17, 0.32, ['#bfeeff', '#ffe9f6'], ['#c9ecff', '#ffffff']);
  // The tendril rises out of the soap and closes to a ring.
  const { r } = hoop;
  sweep(g, { c: ['#4f8f66', '#a8d98a'] }, [[-0.05 * d, 1.1, -0.1], [0.12 * d, 1.27, -0.12], [0.1 * d, 1.46, -0.04], foot], [0.05, 0.046, 0.042, 0.05], 6, 3);
  // Two curls spring from it, below the ring.
  for (const k of [-1, 1]) {
    const curl = [[0.08 * d, 1.42, -0.09]];
    for (let i = 0; i <= 7; i++) {
      const f = i / 7,
        a = -pi * 0.5 + f * tau * 0.95,
        w = 0.115 * (1 - 0.68 * f);
      curl.push([k * (0.22 + Math.cos(a) * w), 1.52 + Math.sin(a) * w + 0.02, -0.06 + 0.05 * f]);
    }
    sweep(g, { c: vine }, curl, [0.03, 0.026, 0.024, 0.021, 0.019, 0.017, 0.015, 0.012, 0.008], 5, 2);
  }
  ring(loop, gold, 0, 0, 0, r, 0.042, 1, false, 6, 32);
  // A green shoot winds around the gold.
  const shoot = Array.from({ length: 29 }, (_, i) => {
    const a = -pi / 2 + (i / 28) * tau * 0.97,
      w = a * 7;
    return [Math.cos(a) * (r + 0.05 * Math.cos(w)), Math.sin(a) * (r + 0.05 * Math.cos(w)), 0.052 * Math.sin(w)];
  });
  tube(loop, { c: vine }, 0.016, shoot, 56, 3);
  for (let i = 0; i < 11; i++) {
    const a = -pi / 2 + ((i + 0.6) / 11) * tau,
      out = i % 2 ? 1 : 0.8,
      b = a + (i % 2 ? 0.75 : 0.5);
    leaf(loop, { c: i % 3 ? green : ['#58ad84', '#e2f7b8'], sway: 0.02 }, [Math.cos(a) * (r + 0.03), Math.sin(a) * (r + 0.03), 0.03], [Math.cos(a) * (r + 0.03) + Math.cos(b) * 0.2 * out, Math.sin(a) * (r + 0.03) + Math.sin(b) * 0.2 * out, 0.07], 0.062, { steps: 3, face: [0, 0, 1], shape: 0.8 });
  }
  blossom(loop, [0, r + 0.05, 0.05], 0.17, ['#ff9cc4', '#fff0f4'], 0.3);
  blossom(loop, [-0.36, 0.42, 0.05], 0.105, ['#ffd873', '#fff8dc'], 0.1);
  blossom(loop, [0.4, -0.36, 0.05], 0.12, ['#ff8f7a', '#ffe0cf'], 0.6);
  for (const [x, h, s] of [[0.05, 0.1, 0.034], [-0.09, 0.07, 0.024]]) {
    oval(loop, { c: ['#9fe6ff', '#ffffff'], glow: 0.55, shine: 0.8 }, x, -r - h, 0.04, s, s * 1.5, s, 7);
  }
  relief(loop, { c: ['#ef7f9c', '#ffd0b8'], glow: 0.35, shine: 0.4 }, 0, -r + 0.02, 0.06, heart(0.06), 0.04, 0.01, 3);
}

// A crescent moon cradles the soap of the stars. Above it stands a planet's
// ring with small stars on their way around it.
function space(g, loop, foot, d) {
  const pearl = ['#7f8ede', '#f3f7ff'],
    moon = { c: ['#d5b45c', '#fff8d8'], glow: 0.32, shine: 0.4 },
    violet = ['#7a63cf', '#e6dcff'];
  slab(g, { c: ['#8f77d6', '#f0e2ff'] }, 0, 0, 0, 0.5, 0.1, 0.42, 14);
  slab(g, { c: ['#a58be4', '#fbf4ff'] }, 0, 0.1, 0, 0.34, 0.08, 0.29, 12);
  ring(g, lit('#9ff6ff', 0.85), 0, 0.105, 0, 0.42, 0.016, 0.84, true, 4, 26);
  for (const [x, z, h, r, c] of [[-0.42, -0.12, 0.5, 0.09, '#ff9ede'], [-0.52, 0.08, 0.3, 0.07, '#6fe3f7'], [0.45, -0.16, 0.38, 0.08, '#6fe3f7'], [0.36, 0.26, 0.2, 0.06, '#b9a2ff']])
    prism(g, { c: [blend(c, '#5b3fae', 0.45), blend(c, '#ffffff', 0.45)], glow: 0.5, shine: 0.4 }, [x, 0, z], [x * 1.25, h, z + 0.03], r, 5);
  lathe(g, { c: violet, shine: 0.35 }, [[0.22, 0.17], [0.13, 0.27], [0.075, 0.46], [0.07, 0.6], [0.12, 0.74], [0.2, 0.8]], 12);
  // A small planet circles the stem.
  ring(g, { c: ['#8fe8f7', '#ffffff'], glow: 0.5 }, 0, 0.52, 0, 0.21, 0.011, 1, true, 4, 26).rotation.set(pi / 2 - 0.35, 0.3 * d, 0);
  oval(g, { c: ['#ff9fd8', '#fff0c8'], glow: 0.35 }, 0.2 * d, 0.59, 0.05, 0.062, 0.062, 0.062, 9);
  relief(g, moon, 0, 1.28, 0, crescent(0.55, 0.42), 0.2, 0.04, 1);
  for (const k of [-1, 1]) relief(g, lit('#fff6cf', 0.85), k * 0.55, 1.34, 0, starShape(0.075), 0.05, 0.012, 1);
  // The bowl of crystal and what it holds.
  lathe(g, { c: ['#6f58c0', '#d9ccff'], glow: 0.3, shine: 0.6 }, [[0.1, 0.94], [0.27, 0.99], [0.39, 1.1], [0.42, 1.24]], 14);
  ring(g, { c: pearl, shine: 0.6 }, 0, 1.24, 0, 0.42, 0.022, 1, true, 5, 28);
  soap(g, 1.2, 0.38, ['#a48dff', '#ffd9f6'], ['#d3c4ff', '#ffffff']);
  const { r } = hoop;
  // The tail of a comet carries the ring.
  sweep(g, { c: ['#6f8ae6', '#e8fbff'], shine: 0.5, glow: 0.15 }, [[-0.04 * d, 1.12, -0.1], [-0.18 * d, 1.32, -0.1], [-0.12 * d, 1.5, -0.03], foot], [0.03, 0.045, 0.05, 0.06], 7, 4);
  ring(loop, { c: pearl, shine: 0.7 }, 0, 0, 0, r, 0.046, 1, false, 6, 32);
  ring(loop, lit('#8ff2ff', 0.8), 0, 0, 0.044, r, 0.012, 1, false, 3, 32);
  // Its path is tilted like the rings of a planet.
  ring(loop, { c: ['#b9a2ff', '#ffd9f6'], glow: 0.55 }, 0, 0, 0, r + 0.17, 0.012, 1, false, 3, 36).rotation.set(1.18, 0.34, 0);
  for (const [a, s, c] of [[2.45, 0.1, '#ffb3e6'], [0.62, 0.085, '#8ff2ff'], [-0.5, 0.07, '#fff0b8'], [3.75, 0.075, '#cdb4ff']])
    relief(loop, lit([c, '#ffffff'], 0.75), Math.cos(a) * (r + 0.03), Math.sin(a) * (r + 0.03), 0.06, starShape(s), 0.05, 0.012, 1);
  relief(loop, { c: ['#ffcf6a', '#fffbe0'], glow: 0.6, shine: 0.4 }, 0, r + 0.12, 0.03, starShape(0.19, 5, 0.5), 0.09, 0.025, 1);
  diamond(loop, lit(['#8ff2ff', '#ffffff'], 0.8), 0, -r - 0.02, 0.05, 0.05, 0.09, 0.04);
}

// `mine` is whether it belongs to the player: she can use this one only.
export function buildBlower({ world, space: far, spots, animations, theme }, mine) {
  const [x, z] = bubbleSite[theme],
    d = far ? -1 : 1,
    g = group(world, x, 0, z);
  shades(world, x, z, 0.95, 0.72, 0.012, 0.5);
  const place = (g) => g.rotation.set(-hoop.lean, hoop.turn * d, 0, 'YXZ'),
    loop = group(g, 0, hoop.y, 0),
    low = hoop.r * Math.sin(hoop.lean);
  place(loop);
  (far ? space : mountains)(g, loop, [low * Math.sin(hoop.turn) * d, hoop.y - hoop.r * Math.cos(hoop.lean), low * Math.cos(hoop.turn)], d);
  halo(g, far ? '#8fc4ff' : '#ffce8f', 0, hoop.y, -0.3, 2.9, 0.16);
  // The film in the ring: whenever it is there, a bubble can be blown.
  const skin = group(world, x, hoop.y, z, true),
    disc = solid(skin, new CircleGeometry(hoop.r - 0.02, 28), picture(filmMap(), { opacity: 0 })),
    shown = glide(5);
  place(skin);
  disc.renderOrder = 1;
  const blower = { film: true, skin, x, z, d, ...hoop };
  animations.push((t) => {
    const k = shown(blower.film ? 1 : 0, t);
    skin.visible = k > 0.02;
    disc.material.opacity = k * (0.86 + 0.14 * Math.sin(t * 1.7));
    disc.rotation.z = t * 0.13;
    skin.scale.setScalar(0.9 + 0.1 * k);
  });
  if (mine)
    spots.push(
      (blower.spot = { id: 'blower', kind: 'bubble', label: 'להפריח', x, z, y: 0, floor: 0, height: hoop.y, radius: 0.95, reach: 1.25, mirror: !far, stand: [-1.1 * d, -0.85], last: -20 }),
    );
  return blower;
}

// What can be done at the station now, from what the server says waits where:
// `waiting` for her, and `sent` by her and still unheard. Everything lively
// about it, the microphone too, is in bubbles.js, which arrives when a bubble
// is to be seen or she comes near. `stage` is what the game lets it use.
export function attendant(stage) {
  const signs = { waiting: null, sent: null };
  let lively = null,
    coming = null,
    asked = false,
    pause = 0,
    // When this page itself changed something. A look at the server from before
    // that moment knows nothing of it yet.
    changed = 0;
  const sister = () => children[other(stage.player)],
    own = () => stage.land(stage.player)?.blower,
    near = () => {
      const site = own(),
        at = stage.here();
      return site ? Math.hypot(at.x - stage.land(stage.player).x - site.x, at.z - site.z) : Infinity;
    };
  function call() {
    if (coming) return coming;
    const now = (coming = bring(['bubbles.js', 'beckon.js', 'soap.js', 'voice.js', 'voice-rules.js'], () => import('./bubbles.js')).then(
      ({ createBubbles }) => {
        if (coming !== now) return;
        lively = createBubbles(stage);
        lively.set({ ...signs });
      },
      () => {
        if (coming === now) coming = null;
        pause = stage.now() + 6;
      },
    ));
    return now;
  }
  function take(next) {
    const { sent } = signs;
    Object.assign(signs, { waiting: next.waiting, sent: next.sent });
    lively?.set({ ...signs });
    if (sent && !signs.sent) stage.say(sister() + ' שמעה את הבועה שלך ♡');
  }
  Object.assign(stage, {
    near,
    told(next) {
      changed = performance.now();
      take(next);
    },
  });
  return {
    // `asked` is when the server was asked for this.
    set(next, asked = performance.now()) {
      if (!next || asked < changed) return;
      // What is there from the beginning did not arrive just now.
      if (stage.early === undefined) stage.early = next.waiting;
      take(next);
    },
    update(dt) {
      const { spot } = own() ?? {};
      if (!spot) return;
      if (!coming && stage.settled() && stage.now() > pause && (signs.waiting || (signs.sent && stage.land(other(stage.player))) || near() < 8)) call();
      lively?.update(dt);
      const waits = signs.waiting && !lively?.knows(signs.waiting),
        [icon, label] = lively?.offer() ?? (asked ? ['wait', 'רגע'] : waits ? ['listen', 'להקשיב'] : signs.sent ? ['wait', 'מחכה ל' + sister()] : ['bubble', 'להפריח']);
      // A bubble that waits above it can be touched as well.
      Object.assign(spot, { icon, label, height: waits ? 3 : hoop.y, radius: waits ? 1.7 : 0.95, choices: lively?.choices ?? [] });
    },
    // She stands before it and wants to.
    use() {
      if (lively) return lively.use();
      asked = true;
      call().then(() => {
        asked = false;
        if (!lively) stage.say('אין חיבור כרגע. אפשר לנסות שוב');
        else if (near() < 3.2 && stage.idle()) lively.use();
      });
    },
    // She chose to let go of a bubble without a sound.
    letGo: () => lively?.letGo(),
    // She does something else.
    leave: () => lively?.leave(),
    sunset: () => lively?.sunset(),
    view: (aspect) => lively?.view(aspect),
    // When the camera has its place for this picture.
    frame: (dt) => lively?.frame(dt),
    // Whether a touch there is one on the bubble that shows her the way.
    touched: (x, y) => !!lively?.touched(x, y),
    // While she speaks or listens a stray touch changes nothing.
    get busy() {
      return !!lively?.busy;
    },
    get young() {
      return !!lively?.young;
    },
    get watching() {
      return !!lively?.watching;
    },
    // Whether she looks to her right: after her bubble, as long as she sees it
    // off, and not only while she speaks.
    get facing() {
      return !!(lively?.turned && own()?.spot?.mirror);
    },
    // How the one button is called while she speaks or listens.
    get ending() {
      return lively?.ending;
    },
    get state() {
      return lively?.state ?? {};
    },
    // The world is gone, or the stations are.
    drop() {
      lively?.leave();
      lively?.remove();
      lively = coming = null;
      asked = false;
      delete stage.early;
      Object.assign(signs, { waiting: null, sent: null });
    },
  };
}
