// The two newcomers of the second chapter as pictures: Shaked's phoenix and
// Yuval's moon rabbit, from the egg to full splendour. Faces, colours and marks
// are the ones of the game (public/game/phoenix.js and rabbit.js), so a change
// here belongs there as well. Everything stands on (0, 0) and faces left.
// `item` marks the part of a drawing that belongs to one unlock of the catalog.
export function friends({ n1, C, E, P, L, G, flip, url, sparkle, lin, rad }, item) {
  const { PI, sin, cos, hypot, atan2 } = Math;
  const at = (x, y) => n1(x) + ' ' + n1(y);

  // ---- Shared strokes --------------------------------------------------------
  // A feather, or a lock of fur, from its root to its tip. `bow` bends it, and an
  // `end` near 1 rounds the tip.
  function quill(x, y, u, v, w, bow = 0, end = 0.8) {
    const dx = u - x,
      dy = v - y,
      l = hypot(dx, dy) || 1,
      p = (f, o) => at(x + dx * f - (dy / l) * (o + bow * 4 * f * (1 - f)), y + dy * f + (dx / l) * (o + bow * 4 * f * (1 - f)));
    return 'M' + at(x, y) + 'C' + p(0.3, w) + ' ' + p(end, w * 1.2) + ' ' + at(u, v) + 'C' + p(end, -w * 1.2) + ' ' + p(0.3, -w) + ' ' + at(x, y) + 'Z';
  }
  // A long shape along a curve, with its own width at every point.
  function ribbon(path, width, steps = 9) {
    const a = [],
      b = [];
    for (let i = 0; i <= steps; i++) {
      const f = i / steps,
        [x, y] = path(f),
        [u, v] = path(f + 0.01),
        l = hypot(u - x, v - y) || 1,
        w = width(f);
      a.push([x - ((v - y) / l) * w, y + ((u - x) / l) * w]);
      b.push([x + ((v - y) / l) * w, y - ((u - x) / l) * w]);
    }
    const run = (list) => list.slice(1).map(([x, y], i) => 'Q' + at(...list[i]) + ' ' + at((list[i][0] + x) / 2, (list[i][1] + y) / 2)).join('');
    const back = b.reverse();
    return 'M' + at(...a[0]) + run(a) + 'L' + at(...a.at(-1)) + 'L' + at(...back[0]) + run(back) + 'L' + at(...back.at(-1)) + 'Z';
  }
  // A line that follows such a curve from one point of it to another.
  function trace(path, from, to, steps = 5) {
    const pts = Array.from({ length: steps + 1 }, (_, i) => path(from + ((to - from) * i) / steps));
    return 'M' + at(...pts[0]) + pts.slice(1).map(([x, y], i) => 'Q' + at(...pts[i]) + ' ' + at((pts[i][0] + x) / 2, (pts[i][1] + y) / 2)).join('') + 'L' + at(...pts.at(-1));
  }
  const curve = (a, b, c, d) => (t) => {
    const s = 1 - t;
    return [0, 1].map((i) => s * s * s * a[i] + 3 * s * s * t * b[i] + 3 * s * t * t * c[i] + t * t * t * d[i]);
  };
  // Round, open eyes: both newcomers look at the world in wonder. `d` points to
  // the outer corner.
  function eye(id, x, y, w, h, d, { ring, pupil, lash, star }, look = 0) {
    const X = (k) => n1(x + d * w * k),
      Y = (k) => n1(y + h * k),
      lid = 'M' + X(-0.98) + ' ' + Y(-0.12) + 'C' + X(-0.72) + ' ' + Y(-1.12) + ' ' + X(0.5) + ' ' + Y(-1.32) + ' ' + X(1.02) + ' ' + Y(-0.26);
    const c = x + look;
    return (
      E(x, y, n1(w), n1(h), ring) +
      E(c, y + h * 0.05, n1(w * 0.86), n1(h * 0.88), url('iris', id)) +
      E(c, y - h * 0.02, n1(w * 0.47), n1(h * 0.55), pupil) +
      C(c - w * 0.34, y - h * 0.4, n1(w * 0.29), '#ffffff') +
      C(c + w * 0.36, y + h * 0.42, n1(w * 0.13), '#ffffff', 'opacity=".95"') +
      (star ? sparkle(n1(c + w * 0.42), n1(y + h * 0.3), n1(w * 0.05 * 10) / 10, star) : '') +
      L(lid + 'L' + X(1.42) + ' ' + Y(-0.74), lash, n1(w * 0.24)) +
      L('M' + X(0.7) + ' ' + Y(-0.92) + 'L' + X(1.08) + ' ' + Y(-1.42) + 'M' + X(0.24) + ' ' + Y(-1.12) + 'L' + X(0.42) + ' ' + Y(-1.56), lash, n1(w * 0.16)) +
      L('M' + X(-0.66) + ' ' + Y(0.84) + 'Q' + X(0.1) + ' ' + Y(1.22) + ' ' + X(0.8) + ' ' + Y(0.66), ring, n1(w * 0.09), 'opacity=".5"')
    );
  }
  const shade = (id, x, w, h) => E(x, 1, w, h, url('shade', id));

  // ---- The phoenix -------------------------------------------------------------
  const teal = { ring: '#0a3b49', pupil: '#06202c', lash: '#5e2036' };
  const sunrise = (id, grown) =>
    '<defs>' +
    lin('iris', id, ['#12808f', ['#2dbdb8', 0.55], '#b8ffea']) +
    lin('beak', id, ['#ffe6a6', ['#ffc862', 0.4], '#e0842f'], 0.3, 0, 0.5, 1) +
    lin('brow', id, grown ? ['#f0805f', ['#ffa873', 0.22], ['#ffe6c8', 0.4], ['#fff8ec', 0.58], '#fff3e2'] : ['#ffc98f', ['#ffd9ac', 0.26], ['#fff1da', 0.46], ['#fffaf0', 0.7], '#ffeccf']) +
    lin('silk', id, ['#ffbe74', ['#ff8c55', 0.3], ['#f56a5a', 0.68], '#e25d78'], 0, 0, 1, 0.3) +
    (grown
      ? rad('ember', id, ['#ffe6b4', ['#ffb97e', 0.5], '#f28a62'], 0.36, 0.24, 0.9) +
        lin('neck', id, ['#fff6e2', ['#ffe3b8', 0.34], ['#ffb277', 0.68], '#ee8259'], 0, 0, 1, 0.1) +
        lin('flame', id, ['#ffd695', ['#ffa663', 0.45], '#f1744a']) +
        lin('sail', id, ['#e4546c', ['#f56f5b', 0.36], ['#ff9f5e', 0.74], '#ffcf83'], 1, 0.4, 0, 0.6)
      : rad('down', id, ['#fff5da', ['#ffdcab', 0.55], '#f7b079'], 0.42, 0.3, 0.8) + rad('belly', id, [['#fffdf7', 0, 0.95], ['#fffaf0', 0.45, 0.75], ['#fffaf0', 1, 0]]) + lin('flame', id, ['#ffe3ae', ['#ffb36f', 0.5], '#f58a55'])) +
    '</defs>';
  const foot = (x, y, s = 1) =>
    G(n1(x), n1(y), s, L('M0 -9V-2M0 -2L-6.4 .8M0 -2L-.4 2.4M0 -2L5.6 1', '#ea9238', 3) + L('M-.5 -9V-3M-.6 -2.4L-5.8 0M-.6 -2L-.8 1.4', '#ffd985', 1.1));

  function sunEgg(id) {
    // Gold lace scales at the foot, a small sun over them, a nest of straw.
    let scales = '',
      rims = '';
    for (let row = 0; row < 3; row++)
      for (let i = -3; i <= 3; i++) {
        const x = i * 13 + (row % 2 ? 6.5 : 0),
          y = -34 + row * 11,
          edge = 44 * Math.sqrt(Math.max(0, 1 - ((y + 40) / 46) ** 2));
        if (Math.abs(x) > edge - 4) continue;
        const k = 1 - 0.28 * Math.abs(x / edge);
        scales += 'M' + at(x - 6 * k, y - 5) + 'Q' + at(x - 6.6 * k, y + 4) + ' ' + at(x, y + 9) + 'Q' + at(x + 6.6 * k, y + 4) + ' ' + at(x + 6 * k, y - 5) + 'Q' + at(x, y - 9) + ' ' + at(x - 6 * k, y - 5) + 'Z';
        rims += 'M' + at(x - 6 * k, y - 5) + 'Q' + at(x - 6.6 * k, y + 4) + ' ' + at(x, y + 9) + 'Q' + at(x + 6.6 * k, y + 4) + ' ' + at(x + 6 * k, y - 5);
      }
    let rays = '';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * PI,
        l = i % 2 ? 13 : 18;
      rays += quill(sin(a) * 6, -57 - cos(a) * 6, sin(a) * l, -57 - cos(a) * l, 1.5);
    }
    const vine = (d) => L('M' + d * 13 + ' -48C' + d * 26 + ' -53 ' + d * 29 + ' -67 ' + d * 19 + ' -75Q' + d * 12 + ' -80 ' + d * 9 + ' -86', '#f3b657', 1.5) + P(quill(d * 23, -57, d * 30, -60, 1.7) + quill(d * 24.6, -64, d * 18, -67, 1.6) + quill(d * 20, -74, d * 25, -78, 1.6) + quill(d * 12, -80, d * 7, -78, 1.4), '#ffd98a');
    // Woven straw: the bowl of a nest seen from a little above.
    let straw = '';
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 9; i++) {
        const a = (0.02 + (i + (row % 2) / 2) * 0.115) * PI,
          b = a + 0.2 * PI,
          r = 54 - row * 4,
          y = -9 + row * 5;
        if (b > 1.04 * PI) continue;
        straw += 'M' + at(-cos(a) * r, y + sin(a) * 9) + 'Q' + at(-cos((a + b) / 2) * r * 1.03, y + sin((a + b) / 2) * 11 + (i % 2 ? 2 : -3)) + ' ' + at(-cos(b) * r, y + sin(b) * 9);
      }
    return (
      sunrise(id) +
      '<defs>' + rad('dawnegg', id, ['#fffbe0', ['#ffd296', 0.34], ['#ff8f5c', 0.68], '#cf4f45'], 0.42, 0.14, 0.92) + '</defs>' +
      E(0, 9, 68, 11, url('shade', id)) + C(0, -44, 74, url('halo', id), 'opacity=".8"') +
      P(quill(-34, -6, -62, -30, 6, 4), '#2fae9f') + P(quill(-36, -8, -58, -27, 2.4, 3), '#c9fbe6') + P(quill(32, -6, 60, -26, 5.4, -4), '#ff9a5a') + P(quill(35, -8, 56, -23, 2.2, -3), '#fff0c0') +
      P('M0 -92C-22 -92 -44 -62 -44 -36C-44 -10 -24 2 0 2S44 -10 44 -36C44 -62 22 -92 0 -92Z', url('dawnegg', id)) +
      P(scales, '#ef6d49', 'opacity=".82"') + L(rims, '#ffd98a', 1.3) +
      vine(-1) + vine(1) + P(rays, '#ffd98a', 'stroke="#e6a04a" stroke-width=".5"') + C(0, -57, 7.6, '#f3b04e') + C(0, -57, 6, '#ffd978') + C(-1.6, -58.8, 2.4, '#fff8d2') +
      '<g transform="rotate(19 -20 -70)">' + E(-20, -70, 5.2, 11.5, '#ffffff', 'opacity=".9"') + '</g>' +
      [[-31, -50], [31, -50], [-27, -62], [28, -63], [-9, -82], [10, -80]].map(([x, y]) => C(x, y, 1.8, '#fff3cd')).join('') +
      P('M36 -56C42 -42 42 -26 34 -13Q46 -32 36 -56Z', '#ffffff', 'opacity=".35"') +
      P('M-54 -10Q-52 12 0 14T54 -10Q40 3 0 4T-54 -10Z', '#c4803e') + L(straw, '#b8703a', 3.6) + L(straw, '#ffdd96', 1.9) + sparkle(-52, -74, 0.9, '#fff0b5') + sparkle(54, -60, 0.7, '#fff0b5') + sparkle(38, -94, 0.5, '#ffffff')
    );
  }

  // Her eyes are long and calm, with a lifted outer corner. The upper lid rests
  // on the iris, a fine dark line runs out into a small wing, and one of gold, as
  // fine as a hair, lies over it. `d` points to the outer corner, `look` moves the
  // glance, `iris` is the share of it and `wing` how far the line runs out.
  function almond(id, x, y, w, h, d, look, { iris, tilt = 0.1, wing = 1 }) {
    const p = (...list) => list.map(([a, b]) => at(x + d * w * a, y + h * b - w * tilt * a)).join(' '),
      c = x + look,
      m = y - h * 0.12,
      r = w * iris,
      v = Math.min(r, h * 0.76);
    return (
      P('M' + p([-0.98, 0.04]) + 'C' + p([-0.7, -1.4], [0.42, -1.84], [1.04, -0.24]) + 'C' + p([0.42, -1.2], [-0.6, -0.92], [-0.98, 0.04]) + 'Z', '#f7a184', 'opacity=".6"') +
      P('M' + p([-1, 0.1]) + 'C' + p([-0.64, -0.98], [0.36, -1.3], [1, -0.12]) + 'C' + p([0.66, 0.58], [-0.34, 0.88], [-1, 0.1]) + 'Z', '#fffdf9') +
      E(n1(c), n1(m), n1(r), n1(v), teal.ring) +
      E(n1(c), n1(m + v * 0.06), n1(r * 0.88), n1(v * 0.88), url('iris', id)) +
      E(n1(c), n1(m), n1(r * 0.46), n1(v * 0.52), teal.pupil) +
      C(n1(c - r * 0.36), n1(m - v * 0.34), n1(r * 0.27), '#ffffff') +
      C(n1(c + r * 0.36), n1(m + v * 0.44), n1(r * 0.14), '#ffffff', 'opacity=".95"') +
      P('M' + p([-0.93, -0.12]) + 'C' + p([-0.6, -1.12], [0.36, -1.42], [1.02, -0.26]) + 'Q' + p([1.16, -0.3], [1.12 + 0.3 * wing, -0.46 - 0.2 * wing]) + 'Q' + p([1.2, -0.02], [0.98, 0]) + 'C' + p([0.42, -1.1], [-0.52, -1], [-0.93, -0.12]) + 'Z', teal.lash) +
      P('M' + p([0.6, -0.86]) + 'Q' + p([0.86, -0.98], [0.92 + 0.08 * wing, -1.24]) + 'Q' + p([0.92, -0.86], [0.76, -0.7]) + 'Z', teal.lash) +
      L('M' + p([-0.6, 0.48]) + 'Q' + p([0.1, 0.84], [0.94, 0.06]), '#a8566a', n1(Math.max(0.3, w * 0.05)), 'opacity=".6"') +
      L('M' + p([-0.72, -0.74]) + 'C' + p([-0.3, -1.6], [0.5, -1.74], [1.16, -0.74]), '#ffdc98', n1(Math.max(0.35, w * 0.07)))
    );
  }
  // The sun drop between the brows.
  const drop = (x, y, s, rays) =>
    G(x, y, s, P((rays ? quill(-1, 1.4, -4.4, -2.4, 1.1) + quill(1, 1.4, 4.4, -2.4, 1.1) : '') + quill(0, 2.4, 0, -5.6, 1.9), '#ffe08a', 'stroke="#f0ae4a" stroke-width=".4"') + P('M0 -.4L1.5 1.8L0 4.2L-1.5 1.8Z', '#ff9f45'));

  // Feathers that lie on each other like roof tiles: one path each.
  const pile = (list, c, rim, w) => '<g fill="' + c + '" stroke="' + rim + '" stroke-width="' + w + '">' + list.map((d) => '<path d="' + d + '"/>').join('') + '</g>';
  // A slender beak that bends down a little, with a highlight on its ridge.
  const beak = (id, x, y, s) =>
    G(x, y, s, P('M.2 -.6C1.8 0 2.5 1.7 2.1 3.4C1.5 5.8 -.3 7.8 -1.8 8.8C-2 7 -2.5 5.2 -2.4 3.2C-2.3 1 -1.2 -.8 .2 -.6Z', url('beak', id)) + P('M.1 .3C.8 2 .2 4.9 -1.2 6.8C-1 4.6 -1 2.1 .1 .3Z', '#fff4c8', 'opacity=".85"') + L('M1.9 3.8Q.2 5.2 -2.2 4.5', '#c8602c', 0.35, 'opacity=".5"'));
  // The chick: a small egg of down with a fine face, round its middle.
  function chickFace(id, stage) {
    const soft = stage > 12 ? 1 : 0,
      // Short down lies round the root of her tuft.
      cap = (n, far, low, w) => Array.from({ length: n }, (_, i) => {
        const f = (i / (n - 1)) * 2 - 1;
        return quill(f * 4.4, -20.8 + 0.8 * f * f, f * far, low + 3.4 * f * f, w, f * 0.6, 0.8);
      }).join('');
    return (
      P('M0 -22C-12.2 -22 -20.4 -13 -20.6 -1.8C-20.8 9.2 -12.4 18.4 -.4 18.4S20.8 9.2 20.6 -1.8C20.4 -13 12.2 -22 0 -22Z', url('brow', id)) +
      P('M-20.4 2C-19 11.4 -11.4 18.4 -.4 18.4S19.4 11.4 20.4 2C18 9.8 10.4 15.6 -.4 15.6S-18 9.8 -20.4 2Z', '#f7b98a', 'opacity=".4"') +
      P(cap(7, 12 + soft, -14.8, 2.1), '#ffdcae', 'stroke="#f6bf8d" stroke-width=".3"') + P(cap(4, 6.4, -15.4, 1.9), '#ffeed0', 'stroke="#f8cfa0" stroke-width=".3"') +
      E(-13.4, 8, 3.8, 2.4, '#ff9a90', 'opacity=".42"') + E(12.8, 8.2, 4.2, 2.4, '#ff9a90', 'opacity=".42"') +
      almond(id, -10, -0.4, 6, 7, -1, 0.6, { iris: 0.78, tilt: 0.06, wing: 0.4 }) + almond(id, 8.4, -0.4, 6.6, 7.2, 1, -0.6, { iris: 0.75, tilt: 0.06, wing: 0.4 }) +
      L('M-6.2 9.6Q-4.8 11.4 -3 10.6M1.6 10.6Q3.6 11.8 5.6 9.6', '#cf7350', 0.7) +
      beak(id, -0.9, 4.4, 0.86) +
      drop(-0.9, -10, 0.56, stage > 13)
    );
  }
  // A plume of a crest: it rises, bends to its own side and curls at the end,
  // slender at the root and broad near the tip. `f` runs from -1 to 1.
  const flame = (f, l, wide, y, open) => {
    const g = f * open + 0.07,
      x = f * 3.4,
      path = curve([x, y], [x + f * l * 0.05, y - l * 0.46], [x + g * l * 0.4, y - l * (1 - 0.1 * g * g)], [x + g * l * 0.96, y - l * (0.98 - 0.5 * g * g)]);
    return { path, d: ribbon(path, (q) => wide * (q < 0.56 ? 0.14 + (0.86 * q) / 0.56 : 1 - ((q - 0.56) / 0.44) ** 1.7) + 0.06, 8) };
  };
  function crest(id, { n, tall, wide, open, top = -14, drops }) {
    const list = Array.from({ length: n }, (_, i) => (i / (n - 1)) * 2 - 1)
      .map((f, i) => ({ f, short: n > 3 && Math.abs(i - (n - 1) / 2) % 2 > 0 }))
      .sort((a, b) => b.short - a.short || Math.abs(b.f) - Math.abs(a.f));
    let out = '';
    for (const { f, short } of list) {
      const { path, d } = flame(f, tall * (1 - 0.08 * f * f) * (short ? 0.72 : 1), wide, top, open),
        eye = drops && !short;
      out += P(d, url('flame', id), 'stroke="' + (top < -16 ? '#f3a970' : '#ee8350') + '" stroke-width=".45"') + L(trace(path, 0.12, eye ? 0.6 : 0.78, 3), '#fff0bd', n1(wide * 0.26));
      // The long ones carry an eye of teal at the end, as her train does.
      if (eye) out += P(ribbon((q) => path(0.58 + 0.37 * q), (q) => wide * 0.62 * Math.sin(Math.PI * Math.min(1, q) ** 0.8) ** 0.7 + 0.02, 6), '#3dbfb3');
    }
    return out;
  }
  function chick(stage, id) {
    const soft = stage > 12,
      big = stage > 13,
      head = big ? -77 : soft ? -66 : -57,
      hip = big ? -15 : soft ? -10 : -7,
      top = head + 17;
    let q = sunrise(id) + shade(id, 0, 44, 9);
    if (stage === 12)
      q += item('secondShell', [[-38, 1], [38, -1]].map(([x, d]) => {
        let back = '',
          front = '';
        for (let i = -3; i <= 3; i++) {
          back += quill(i * 3.6, 0, i * 4.5, -12 - (i % 2 ? 0 : 3.4), 3.4);
          front += quill(i * 3.5, 3 - i * i * 0.2, i * 4.2, -5.6 - (i % 2 ? 2.8 : 0), 3.4);
        }
        return G(x, 0, 1, E(0, 2, 15, 3, '#2a2052', 'opacity=".2"') + '<g transform="rotate(' + d * 5 + ')">' + P(back, '#dd6652') + P(front + 'M-12.4 -3Q-12 4 0 4.6T12.4 -3Z', '#ff9d72') + L('M-12.2 -.6Q0 5.6 12.2 -.6', '#ffe0a0', 1.4) + '</g>');
      }).join(''));
    // Three short plumes peep out behind her from the fourteenth stage.
    if (big) for (const [x, y, c] of [[33, -33, -6], [39, -23, -5], [36, -12, -3]]) q += plume(id, curve([12, -20], [22, -14], [x - 4, y + 12], [x, y + c]), 3.4, false);
    for (const x of [-9, 9]) q += L('M' + x + ' ' + n1(hip + 1) + 'V-6', '#ea9238', 3.2) + foot(x, 0, big ? 1.1 : 0.98);
    // A soft pear for a body, with a pale belly.
    q += P('M0 ' + (top - 8) + 'C-11 ' + (top - 8) + ' -18.4 ' + n1(hip - 21) + ' -18.4 ' + n1(hip - 11) + 'C-18 ' + hip + ' -10 ' + (hip + 4) + ' 0 ' + (hip + 4) + 'S18 ' + hip + ' 18.4 ' + n1(hip - 11) + 'C18.4 ' + n1(hip - 21) + ' 11 ' + (top - 8) + ' 0 ' + (top - 8) + 'Z', url('down', id));
    q += E(-1, hip - 12, 16, 18, url('belly', id));
    // Small round wings that already carry the teal row.
    const y = top + 2,
      long = big ? 25 : soft ? 23 : 20,
      wing = (n, l, w, from, to) => Array.from({ length: n }, (_, i) => {
        const f = i / (n - 1),
          a = from + (to - from) * f;
        return quill(-12.4, y + f * 3, -12.4 - cos(a) * l * (1 - 0.12 * f), y + f * 3 + sin(a) * l * (1 - 0.12 * f), w, 0, 1);
      }).reverse(),
      w = pile(wing(5, long, 5, 0.12, 1.22), '#ffbd84', '#ffe9bf', 0.7) + (soft ? pile(wing(4, long * 0.68, 4.4, 0.12, 1.2), '#62d2c3', '#eafff4', 0.6) : '') + pile(wing(3, long * (soft ? 0.46 : 0.58), 4.8, 0.1, 1.15), '#ffedca', '#fffaf0', 0.6);
    q += w + flip(w);
    // Real down under the chin: rows of soft locks.
    const bib = (n, wide, from, to, c) => P(Array.from({ length: n }, (_, i) => {
      const f = (i / (n - 1)) * 2 - 1;
      return quill(f * wide * 0.8, from, f * wide, to - 3.4 * f * f, 4.4, 0, 0.9);
    }).join(''), c, 'stroke="#f6d3a8" stroke-width=".5"');
    q += soft ? item('chickDown', bib(8, 15.4, top - 6, top + (big ? 17 : 13), '#fff1da') + bib(7, 13.6, top - 8, top + (big ? 9.6 : 7), '#fffaf0')) : bib(7, 12.6, top - 7, top + 4, '#fff1da');
    // Her tuft: three curls, a whole brush, and then the first real feathers.
    const tuft =
      stage === 12
        ? crest(id, { n: 3, tall: 25, wide: 3.1, open: 1.02, top: -19.6 })
        : stage === 13
          ? crest(id, { n: 5, tall: 31, wide: 3.7, open: 0.94, top: -19 })
          : item('chickCrest', crest(id, { n: 3, tall: 42, wide: 3.5, open: 0.66, top: -19 }));
    q += '<g transform="translate(0 ' + head + ')">' + tuft + chickFace(id, stage) + '</g>';
    if (big) q += sparkle(-47, -116, 0.7, '#fff0b5') + sparkle(47, -108, 0.5, '#fff0b5');
    return q;
  }

  // An open wing with the rows of the game: long sunset feathers, their covers,
  // the teal row, and pale ones along the arm. It opens to the left.
  const bone = [[0, 0], [0.3, 0.17], [0.62, 0.35], [0.92, 0.43], [1.1, 0.4]];
  function sail(id, x, y, size, lift) {
    const on = (u, v) => [x - size * (u * cos(lift) - v * sin(lift)), y - size * (u * sin(lift) + v * cos(lift))],
      ends = [],
      row = (n, place) =>
        Array.from({ length: n }, (_, i) => {
          const [t, a, l, w, bow = 0] = place(1 - i / (n - 1)),
            k = Math.min(3, Math.floor(t * 4)),
            [u, v] = [0, 1].map((j) => bone[k][j] + (bone[k + 1][j] - bone[k][j]) * (t * 4 - k));
          if (n > 12) ends.push(quill(...on(u + cos(a) * l * 0.62, v + sin(a) * l * 0.62), ...on(u + cos(a) * l * 0.96, v + sin(a) * l * 0.96), size * 0.034));
          return quill(...on(u, v), ...on(u + cos(a) * l, v + sin(a) * l), size * w, size * bow, 1);
        }),
      mix = (a, b, f) => a + (b - a) * f,
      long = (f) => (f < 0.5 ? [mix(1, 0.67, f * 2), mix(0.42, -0.7, f * 2), mix(1.24, 1.02, f * 2), 0.088, -0.04] : [mix(0.63, 0.04, f * 2 - 1), mix(-0.78, -1.54, f * 2 - 1), mix(1, 0.68, f * 2 - 1), 0.1, -0.03]);
    return (
      pile(row(13, long), url('sail', id), '#ffe4ab', n1(size * 0.013)) +
      item('goldTips', P(ends.join(''), '#fff0b0', 'opacity=".8"')) +
      pile(row(10, (f) => [mix(0.98, 0.05, f), mix(0.36, -1.5, f), mix(0.62, 0.42, f), 0.082]), '#ff9d63', '#ffe3ac', n1(size * 0.012)) +
      pile(row(9, (f) => [mix(0.97, 0.05, f), mix(0.26, -1.48, f), mix(0.43, 0.33, f), 0.072]), '#47c3b5', '#e6fff5', n1(size * 0.013)) +
      pile(row(9, (f) => [mix(0.98, 0.04, f), mix(0.3, -1.42, f), mix(0.29, 0.25, f), 0.064]), '#ffd09a', '#fff8e2', n1(size * 0.012)) +
      pile(row(8, (f) => [mix(0.99, 0, f), mix(-0.12, 0.3, f), mix(0.22, 0.24, f), 0.06]), '#fff0d6', '#f7d3a4', n1(size * 0.008))
    );
  }
  // A folded wing is a smooth drop: rings of small feathers round the shoulder,
  // and the long ones laid over the root of the train.
  function closed(id, x, y, s, golden) {
    const ring = (n, far, from, to, w, lie = 0) =>
      Array.from({ length: n }, (_, i) => {
        const a = to + ((from - to) * i) / (n - 1),
          b = a * (1 - lie);
        return quill(x + cos(a) * far * 0.2, y + sin(a) * far * 0.2, x + cos(a) * far * 0.2 + cos(b) * far * 0.8, y + sin(a) * far * 0.2 + sin(b) * far * 0.8, w * s, 0, 1);
      });
    return (
      pile(ring(5, 43 * s, 0.14, 0.62, 4.2), url('flame', id), '#ffe9b4', 0.6) +
      (golden ? item('goldTips', P([0.14, 0.26, 0.38, 0.5, 0.62].map((a) => quill(x + cos(a) * 29 * s, y + sin(a) * 29 * s, x + cos(a) * 41.6 * s, y + sin(a) * 41.6 * s, 1.7)).join(''), '#fff0b0', 'opacity=".85"')) : '') +
      pile(ring(6, 28 * s, 0.02, 1, 4.6), '#ffb884', '#ffe9c2', 0.6) +
      pile(ring(6, 20 * s, -0.42, 1.36, 4.4), '#4fc6b8', '#e6fff5', 0.6) +
      pile(ring(6, 15.4 * s, -0.7, 1.62, 3.8), '#ffd8a8', '#fff8e2', 0.6) +
      pile(ring(6, 10.4 * s, -1, 1.9, 3.4), '#fff1da', '#ffffff', 0.5)
    );
  }
  // A plume of the train: silk with a golden rib and a bright eye at its end.
  function plume(id, path, w, eyed) {
    const [x, y] = path(1),
      [u, v] = path(0.86),
      a = atan2(y - v, x - u),
      tip = (front, back, s) => quill(x - cos(a) * w * back, y - sin(a) * w * back, x + cos(a) * w * front, y + sin(a) * w * front, w * s, 0, 0.74);
    return (
      P(ribbon(path, (t) => w * (0.3 + 0.7 * Math.min(1, t * 1.4)), 6), url('silk', id), 'stroke="#c8485f" stroke-width=".4" stroke-opacity=".5"') +
      L(trace(path, 0.04, 0.84, 4), '#ffe09a', n1(w * 0.2), 'opacity=".9"') +
      P(tip(2.7, 2.9, 1.25), '#ffe49c', 'stroke="#efab54" stroke-width=".5"') +
      P(tip(1.8, 2.2, 0.95), eyed ? '#8a55c8' : '#ffb45e') + P(tip(1.25, 1.6, 0.7), '#35bdb0') + P(tip(0.6, 1.1, 0.42), '#c9fff2')
    );
  }
  // The slender face, turned a little to the left: a coral cap of small feathers
  // over pearl.
  function phoenixFace(id, stage) {
    const cap = (n, far, low, w) => Array.from({ length: n }, (_, i) => {
      const f = (i / (n - 1)) * 2 - 1;
      return quill(f * 3.4, -16.4 + 0.6 * f * f, f * far, low + 2.6 * f * f, w, f * 0.5, 0.8);
    }).join('');
    return (
      P('M.2 -17.4C8.8 -17 13.3 -11.4 13.1 -4.2C12.9 1.6 9.6 5.8 5.6 8.8C3.2 10.6 1 11.4 -1.2 11.4C-3.4 11.4 -5.6 10.5 -7.6 8.8C-11 5.7 -13 1.6 -13 -4C-13 -11.4 -8.4 -17.6 .2 -17.4Z', url('brow', id)) +
      P('M13.1 -4.4C12.9 1.6 9.6 5.8 5.6 8.8C3.2 10.6 1 11.4 -1.2 11.4C2.8 9.4 7.8 6.4 9.9 .8C10.9 -1.9 11.8 -3.4 13.1 -4.4Z', '#f2a378', 'opacity=".5"') +
      P(cap(5, 8.2, -11.6, 1.9), '#f98f68', 'stroke="#ffbd8a" stroke-width=".3"') + P(cap(4, 4.4, -12.4, 1.7), '#ffa273', 'stroke="#ffcf9c" stroke-width=".3"') +
      E(-8.9, 2.8, 2.2, 1.3, '#ff8886', 'opacity=".36"') + E(8.2, 3, 2.7, 1.5, '#ff8886', 'opacity=".36"') +
      almond(id, -6.9, -3.2, 4.4, 4.5, -1, 0.35, { iris: 0.7 }) + almond(id, 5.6, -3.2, 5.4, 4.7, 1, -0.45, { iris: 0.62 }) +
      L('M-4.9 5.5Q-3.9 6.5 -2.7 6M.7 6Q2.4 6.9 4.1 5.4', '#cf7350', 0.5) +
      beak(id, -1.1, 0.5, 0.74) +
      drop(-1.2, -9.4, 0.48, true) +
      (stage > 19
        ? item('phoenixCrown', L('M-10.9 -10Q-1 -16.2 11 -10.2', '#f0ae4a', 1.4) + L('M-10.9 -10.2Q-1 -16.4 11 -10.4', '#ffe9a6', 0.7) + [-2, 2, -1, 1, 0].map((i) => {
            const x = i * 4.3 - 0.2,
              y = -13.2 + i * i * 0.72;
            return P(quill(x, y + 1.4, x + i * 0.9, y - 6.6 + Math.abs(i), 1.7, 0, 0.7), '#ffdc82', 'stroke="#e9a645" stroke-width=".4"') + E(n1(x + i * 0.2), n1(y - 0.6), 0.8, 1.2, i % 2 ? '#52d3c0' : '#ff9f45');
          }).join(''))
        : '')
    );
  }
  // One set of measures per stage, as in the game: every step changes the build.
  const builds = {
    15: { hip: -24, chest: -53, head: -85, wide: 13.6, face: 1.22, crest: { n: 3, tall: 34, wide: 3.3, open: 0.72 }, plumes: 3, reach: 48, spread: 0.84 },
    16: { hip: -26, chest: -58, head: -94, wide: 14.6, face: 1.18, crest: { n: 5, tall: 39, wide: 3.3, open: 0.74 }, plumes: 5, reach: 60, spread: 0.94 },
    17: { hip: -31, chest: -68, head: -108, wide: 14.8, face: 1.16, crest: { n: 5, tall: 41, wide: 3.5, open: 0.76 }, plumes: 5, reach: 74, spread: 1.06, wing: 41 },
    18: { hip: -33, chest: -71, head: -114, wide: 15, face: 1.14, crest: { n: 7, tall: 42, wide: 3.3, open: 0.82 }, plumes: 7, reach: 86, spread: 1.1, wing: 44 },
    19: { hip: -33, chest: -72, head: -117, wide: 15.2, face: 1.14, crest: { n: 7, tall: 45, wide: 3.5, open: 0.84 }, plumes: 7, reach: 98, spread: 1.16, wing: 46 },
    20: { hip: -34, chest: -74, head: -121, wide: 15.6, face: 1.16, crest: { n: 9, tall: 49, wide: 3.5, open: 0.9, drops: true }, plumes: 9, reach: 112, spread: 1.22, wing: 50 },
  };
  function firebird(stage, id) {
    const { hip, chest, head, wide: w, face, crest: tuft, plumes, reach, spread, wing } = builds[stage];
    let q = sunrise(id, true) + shade(id, 6, wing ? 62 : 44, wing ? 12 : 9);
    if (stage > 17) q += C(4, head + 12, stage > 19 ? 104 : 78, url('halo', id), 'opacity="' + (stage > 19 ? 0.95 : 0.6) + '"');
    // The train leaves the body as one band of silk, sweeps over the grass and
    // opens like a fan.
    const root = [w * 0.5, hip - 13];
    let train = '';
    for (let i = plumes - 1; i >= 0; i--) {
      const f = i / (plumes - 1),
        a = -0.2 + spread * f,
        far = reach * (1 - 0.14 * f);
      train += plume(id, curve(root, [root[0] + far * 0.34, hip + 17 - f * 12], [root[0] + far * (0.82 - f * 0.2), hip + 29 - f * 24], [root[0] + cos(a) * far, root[1] - sin(a) * far]), wing ? 4.4 : 3.8, stage > 18);
    }
    q += stage > 18 ? item('sunTrain', train) : train;
    if (wing) q += sail(id, -w * 0.45, chest + 11, wing * 0.94, 0.62);
    for (const x of [w * 0.52, -w * 0.36]) {
      const y = hip + 8;
      q += L('M' + n1(x) + ' ' + y + 'V-8', '#ea9238', 2.7) + L('M' + n1(x - 0.5) + ' ' + y + 'V-8', '#ffd985', 1.1) + foot(x, 0, wing ? 1.02 : 0.9);
      // A feathered thigh.
      q += P([-1, 1, 0].map((i) => quill(x + i * 2, hip - 8, x + i * 3.4, hip + 11 - Math.abs(i) * 2.4, 3.6, 0, 0.9)).join(''), '#ffa871', 'stroke="#ffdcae" stroke-width=".6"');
    }
    q += P('M-5 ' + (chest + 1) + 'C-12 ' + (chest + 6) + ' ' + n1(-w - 1) + ' ' + (chest + 15) + ' ' + n1(-w) + ' ' + n1(chest + 25) + 'C' + n1(-w * 0.94) + ' ' + (hip - 1) + ' -6 ' + (hip + 4) + ' 2 ' + (hip + 4) + 'C11 ' + (hip + 4) + ' ' + n1(w + 2) + ' ' + (hip - 4) + ' ' + n1(w + 2) + ' ' + (hip - 14) + 'C' + n1(w + 1.6) + ' ' + (chest + 18) + ' 8 ' + (chest + 13) + ' 2 ' + (chest + 7) + 'Z', url('ember', id));
    // The mane flows from the nape of a neck like a swan's.
    const throat = curve([-1.5, chest + 13], [-13, chest - 3], [9, head + 30], [0, head + 5]);
    if (stage > 17) {
      let mane = '';
      for (let i = 4; i >= 0; i--) {
        const [x, y] = throat(0.96 - i * 0.13),
          l = 25 - i * 1.2;
        mane += ribbon(curve([x + 1, y - 2], [x + l * 0.46, y - 1], [x + l * 0.62, y + l * 0.62], [x + l, y + l * 0.5]), (t) => 2.5 * sin(PI * Math.min(1, 0.14 + t * 0.86)) + 0.1, 5);
      }
      q += item('phoenixMane', P(mane, '#ffc487', 'stroke="#f09660" stroke-width=".5"'));
    }
    q += P(ribbon(throat, (t) => 10.4 - 5 * Math.min(1, t * 1.5) ** 0.8 + 1.6 * t * t, 7), url('neck', id));
    // Rows of cream feathers on her breast.
    const rows = wing ? 4 : 3;
    for (let r = rows - 1; r >= 0; r--) {
      const n = 4 + r,
        wide = w * [0.5, 0.74, 0.9, 0.94][r],
        y = chest + 8 + r * 5.4;
      q += pile(Array.from({ length: n }, (_, i) => {
        const f = (i / (n - 1)) * 2 - 1;
        return quill(f * wide * 0.9 - 1.6, y - 4, f * wide * 1.04 - 1.6, y + 9.4 - 3.6 * f * f, 4, 0, 0.94);
      }), r < 2 ? '#fffdf6' : '#fff3dd', '#f6cfa0', 0.5);
    }
    if (stage > 18) {
      // A golden torc with a teal drop.
      const [x, y] = throat(0.36);
      q += L('M' + at(x - 6.6, y - 2.6) + 'Q' + at(x - 0.6, y + 4.4) + ' ' + at(x + 6.8, y - 1), '#ffd98a', 1.7) + P('M' + at(x - 1, y - 0.4) + 'l2.7 4.2l-2.7 4.8l-2.7 -4.8Z', '#ffd98a') + P('M' + at(x - 1, y + 1.2) + 'l1.8 2.8l-1.8 3.2l-1.8 -3.2Z', '#2fbcae') + C(x - 1.5, y + 3.4, 0.6, '#d9fff6');
    }
    q += wing ? flip(sail(id, -w * 0.5, chest + 11, wing, 0.52)) : closed(id, 3, chest + (stage > 15 ? 17 : 16), stage > 15 ? 0.96 : 0.86, stage > 15);
    q += '<g transform="translate(0 ' + head + ') scale(' + face + ')">' + crest(id, tuft) + phoenixFace(id, stage) + '</g>';
    if (stage > 15) q += sparkle(-54, head - 36, 0.9, '#fff0b5') + sparkle(wing ? 56 : 44, head - 46, 0.66, '#fff0b5');
    if (stage > 18) q += sparkle(-70, hip - 4, 0.6, '#ffe08c') + sparkle(94, head - 4, 0.55, '#ffffff');
    if (stage > 19) q += [[-58, -40], [-30, -20], [88, -66], [30, -14], [104, -20]].map(([x, y]) => C(x, y, 5, url('lamp', id)) + C(x, y, 1.5, '#fff6cc')).join('');
    return q;
  }
  const phoenix = (stage, id) => (stage < 12 ? item('secondEgg', sunEgg(id)) : stage < 15 ? item('chick', chick(stage, id)) : item(stage < 17 ? 'fledgling' : 'phoenix', firebird(stage, id)));

  // ---- The moon rabbit ---------------------------------------------------------
  const violet = { ring: '#2c2580', pupil: '#150f4a', lash: '#3b3a8c' };
  const moonlight = (id) =>
    '<defs>' +
    rad('coat', id, ['#ffffff', ['#dfeafd', 0.45], ['#b3c8f3', 0.8], '#8fa6e4'], 0.4, 0.24, 0.88) +
    rad('coatB', id, ['#fbfdff', ['#c9dcf8', 0.45], ['#9db6ee', 0.82], '#7791dc'], 0.36, 0.2, 0.92) +
    lin('iris', id, ['#3c26a8', ['#6a5ae0', 0.5], '#a5ecff']) +
    lin('inner', id, ['#a9d6ff', ['#b09af6', 0.4], '#f0bfe9'], 0, 0, 0, 1) +
    lin('vane', id, [['#e9b9ef', 0, 0.95], ['#a48cf5', 0.42, 0.86], ['#86b8ff', 0.78, 0.8], ['#c9f6ff', 1, 0.92]], 1, 0.9, 0, 0.1) +
    lin('comet', id, [['#fff6d8', 0, 0.98], ['#bfe6ff', 0.3, 0.88], ['#a99aff', 0.72, 0.6], ['#c6b4ff', 1, 0.12]], 0, 0.9, 1, 0) +
    lin('starry', id, ['#fff4c4', '#f3b75e']) +
    lin('foreleg', id, [['#dbe8fc', 0, 0], ['#d3e2fb', 0.3, 1], ['#a9bff2', 1, 1]]) +
    '</defs>';
  // A crescent that opens to the right, as on her brow.
  const crescent = (x, y, r, c) => P('M' + at(x + r * 0.45, y - r * 0.95) + 'A' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + at(x + r * 0.45, y + r * 0.95) + 'A' + n1(r * 1.02) + ' ' + n1(r * 1.02) + ' 0 0 1 ' + at(x + r * 0.45, y - r * 0.95) + 'Z', c);
  const puff = (x, y, s) => G(x, y, s, E(0, 3, 15, 5, '#8f86dc') + C(-8, 0, 6, '#d5cffa') + C(8, 0, 6.4, '#d5cffa') + C(0, -3.4, 8, '#e8e4ff') + E(0, 2, 14, 4.6, '#e8e4ff') + E(-3, -6, 4.4, 2.6, '#ffffff'));
  const constellation = (pts, w = 1.1, stars = 0.32) => L('M' + pts.map((p) => at(...p)).join('L'), '#dff6ff', w, 'opacity=".9"') + pts.map(([x, y], i) => sparkle(n1(x), n1(y), n1(stars * 10 * (i % 2 ? 1 : 1.3)) / 10, i % 2 ? '#ffffff' : '#fff0b4')).join('');

  function moonEgg(id) {
    const crater = (x, y, r, k = 1) => E(x, y, n1(r * k), r, '#8fa2e4') + E(x + 0.7, y + 0.9, n1(r * 0.82 * k), n1(r * 0.8), '#c3d1f8') + L('M' + at(x - r * k, y) + 'A' + n1(r * k) + ' ' + r + ' 0 0 0 ' + at(x + r * k * 0.7, y + r * 0.72), '#ffffff', 1, 'opacity=".85"');
    let phases = '';
    for (let i = -3; i <= 3; i++) {
      const x = i * 11.4,
        y = -15.4 + 4.6 * cos(i * 0.36),
        r = 3.3 * (1 - Math.abs(i) * 0.07);
      phases += C(x, y, n1(r), '#4b57b4') + (i ? P('M' + at(x, y - r) + 'A' + n1(r) + ' ' + n1(r) + ' 0 0 ' + (i < 0 ? 0 : 1) + ' ' + at(x, y + r) + 'Q' + at(x + Math.sign(i) * r * (Math.abs(i) - 2) * -0.6, y) + ' ' + at(x, y - r) + 'Z', '#fff4c8') : C(x, y, n1(r), '#fff8dc'));
    }
    const cradle = (t) => [-66 * cos(PI * t), -48 + 60 * sin(PI * t)];
    return (
      moonlight(id) +
      '<defs>' + rad('moonegg', id, ['#ffffff', ['#eceaff', 0.32], ['#a9bdf2', 0.68], '#6675d2'], 0.4, 0.14, 0.94) + '</defs>' +
      E(0, 9, 74, 11, url('shade', id)) + C(0, -44, 78, url('halo', id), 'opacity=".75"') +
      P(ribbon(cradle, (t) => 0.8 + 10.5 * sin(PI * t) ** 0.9, 14), '#8f94e4') + P(ribbon(cradle, (t) => 0.4 + 7 * sin(PI * t) ** 0.9, 14), '#f6eeff') +
      P('M0 -92C-22 -92 -44 -62 -44 -36C-44 -10 -24 2 0 2S44 -10 44 -36C44 -62 22 -92 0 -92Z', url('moonegg', id)) +
      crater(-29, -53, 6, 0.8) + crater(12, -76, 4.4) + crater(33, -33, 6.4, 0.72) + crater(-11, -33, 3.6) + crater(-37, -31, 3, 0.7) +
      constellation([[-18, -30], [-8, -44], [6, -40], [13, -54], [5, -66]], 1.1, 0.3) + constellation([[13, -54], [21, -46], [18, -33]], 1.1, 0.26) +
      P('M-41.6 -22Q0 -4 41.6 -22Q40.4 -14.6 36.4 -10Q0 3.4 -36.4 -10Q-40.4 -14.6 -41.6 -22Z', '#4452ad') + L('M-41.6 -22Q0 -4 41.6 -22M-36.4 -10Q0 3.4 36.4 -10', '#fff3cc', 1.6) + phases +
      '<g transform="rotate(19 -21 -68)">' + E(-21, -68, 5, 11.5, '#ffffff', 'opacity=".95"') + '</g>' + P('M36 -58C42 -44 42 -30 35 -18Q46 -36 36 -58Z', '#ffffff', 'opacity=".4"') +
      P(ribbon((t) => cradle(0.3 + t * 0.4), (t) => 2 + 6.4 * sin(PI * t) ** 0.7, 8), '#f6eeff') + L(trace(cradle, 0.26, 0.74, 7), '#ffffff', 1.6, 'opacity=".8"') +
      puff(-46, 8, 1.05) + puff(46, 8, 1.1) + puff(-20, 13, 0.85) + puff(21, 13, 0.9) + puff(0, 14, 0.62) +
      sparkle(-66, -54, 1, '#fff0b5') + sparkle(66, -54, 1, '#fff0b5') + sparkle(-38, -88, 0.6, '#ffffff') + sparkle(40, -84, 0.7, '#ffffff')
    );
  }

  // A long ear along a curve: fur outside, dawn colours inside.
  function ear(path, w, lines) {
    const wide = (k) => (t) => w * k * (0.5 + 0.56 * sin(PI * (0.1 + 0.78 * t))) * (t > 0.74 ? Math.sqrt(Math.max(0, 1 - ((t - 0.74) / 0.27) ** 2)) : 1);
    let q = P(ribbon(path, wide(1), 14), '#9fb6ea') + P(ribbon((t) => path(t * 0.985), wide(0.88), 14), '#eef4ff') + P(ribbon((t) => path(0.1 + t * 0.82), wide(0.58), 12), 'url(#inner)');
    if (lines) {
      const pts = [0.24, 0.42, 0.6, 0.8].map((t, i) => {
        const [x, y] = path(t);
        return [x + (i % 2 ? w * 0.26 : -w * 0.22), y];
      });
      q += constellation(pts, 0.9, 0.2);
    }
    return q;
  }
  const star = (x, y, r, turn = 0.2) => {
    // Five soft points: a tail to hold on to.
    let d = '';
    for (let i = 0; i < 5; i++) {
      const a = turn + (i / 5) * 2 * PI,
        b = a + PI / 5,
        p = (ang, k) => at(x + sin(ang) * r * k, y - cos(ang) * r * k);
      d += (i ? '' : 'M' + p(a - 0.16, 0.92)) + 'Q' + p(a, 1.12) + ' ' + p(a + 0.16, 0.92) + 'Q' + p(b, 0.42) + ' ' + p(a + (2 * PI) / 5 - 0.16, 0.92);
    }
    return d + 'Z';
  };
  function starTail(id, x, y, r, streaks) {
    let q = '';
    for (const [path, w] of streaks) q += P(ribbon(path, (t) => w * (0.35 + 0.85 * sin(PI * Math.min(1, t * 1.15 + 0.08)) ** 0.8) * (1 - t * 0.55), 9), url('comet', id));
    return q + C(x, y, n1(r * 2), url('lamp', id), 'opacity=".8"') + P(star(x, y, r), '#d59a4a') + P(star(x - 0.4, y - 0.5, r * 0.9), url('starry', id)) + E(x - r * 0.24, y - r * 0.24, n1(r * 0.3), n1(r * 0.24), '#ffffff', 'opacity=".9"');
  }
  // Her face around (0, 0). The young one is wider and rounder.
  function rabbitFace(id, young, stage) {
    const coat = url(young ? 'coat' : 'coatB', id),
      tuft = P(quill(-23, 5, -37, 1, 3.6, -1) + quill(-24, 10, -38, 11, 3.6) + quill(-21, 15, -33, 20, 3.4, 1), '#f3f7ff', 'stroke="#a9bdf0" stroke-width=".6"'),
      whisker = L('M-10 12.6Q-24 8 -37 9.4M-10 14.4Q-23 13.4 -36 17.4', '#ffffff', 0.9, 'opacity=".9"');
    return (
      tuft + flip(tuft) +
      P(young ? 'M0 -24C-18 -24 -29 -13 -29 2C-29 15 -18 23 0 23S29 15 29 2C29 -13 18 -24 0 -24Z' : 'M0 -24C-16 -24 -26.6 -14 -26.6 0C-26.6 9 -20 15 -13 19C-9 22.6 -4 24.6 0 24.6S9 22.6 13 19C20 15 26.6 9 26.6 0C26.6 -14 16 -24 0 -24Z', coat) +
      E(-9, -16, 10, 4.6, '#ffffff', 'transform="rotate(-18 -9 -16)" opacity=".7"') +
      // The forelock between the ears.
      P(quill(0, -20, -9, -28, 3.4, 1) + quill(2, -20, 9, -28, 3.4, -1), '#dfe9ff', 'stroke="#a9bdf0" stroke-width=".5"') + P(quill(0, -17, 0, -31, 3.8), '#ffffff', 'stroke="#b9caf3" stroke-width=".5"') +
      E(0, 13.4, 13, 8.4, '#ffffff', 'opacity=".85"') + E(-20, 11.6, 5.4, 3.3, '#ff9cc6', 'opacity=".5"') + E(20, 11.6, 5.4, 3.3, '#ff9cc6', 'opacity=".5"') +
      eye(id, -12.6, 1.6, young ? 8.4 : 7.6, young ? 9.4 : 8.8, -1, { ...violet, star: stage > 13 && '#fff6c9' }, 0.5) + eye(id, 12.6, 1.6, young ? 8.4 : 7.6, young ? 9.4 : 8.8, 1, { ...violet, star: stage > 13 && '#fff6c9' }, -0.5) +
      L('M-19 -12Q-13.4 -16.6 -7 -13.4M19 -12Q13.4 -16.6 7 -13.4', '#8c9fe0', 1.5) +
      (stage > 15 ? item('starGlow', C(0, -13.4, 9, url('lamp', id), 'opacity=".9"')) : '') + crescent(-0.6, -13.2, 3.9, '#f6c860') + crescent(-1.1, -13.6, 2.7, '#fff4c6') +
      P('M-3.8 9.4Q-3.4 7.4 0 8.2Q3.4 7.4 3.8 9.4Q3 12.2 0 13.6Q-3 12.2 -3.8 9.4Z', '#f07fb4') + E(-1.2, 9.4, 1.3, 0.8, '#ffd9ec') + L('M0 13.6V15.8M0 15.8Q-2.6 19.4 -7.4 17M0 15.8Q2.6 19.4 7.4 17', '#6d6cc0', 1.3) + whisker + flip(whisker)
    );
  }
  function bunny(stage, id) {
    const big = stage > 13,
      head = { 12: -58, 13: -62, 14: -68 }[stage];
    let q = moonlight(id) + shade(id, 0, 46, 9);
    if (stage === 12)
      q += item('secondShell', [[-39, 1], [39, -1]].map(([x, d]) => G(x, 0, 1, E(0, 2, 15, 3, '#2a2052', 'opacity=".22"') + P('M-13 0L-12 -11L-7 -6L-2 -14L3 -6L9 -12L12 0Q0 6 -13 0Z', '#aebdf3') + P('M-13 0L-12.4 -4Q0 1 11.6 -4L12 0Q0 6 -13 0Z', '#4f5fbe') + L('M-12.4 -4Q0 1 11.6 -4', '#fff3cc', 1.3) + P('M' + d * 4 + ' -5L' + d * 9 + ' -11L' + d * 11 + ' -4Z', '#ffffff', 'opacity=".5"'))).join(''));
    // The star tail, and the first streaks of its comet.
    const streaks = stage < 13 ? [] : [[curve([27, -22], [38, -16], [48, -24], [stage > 13 ? 55 : 48, stage > 13 ? -54 : -42]), big ? 5.4 : 4.4], ...(big ? [[curve([27, -20], [42, -10], [56, -18], [66, -44]), 4.6]] : [])];
    q += starTail(id, big ? 29 : 25, big ? -23 : -21, stage < 13 ? 7 : big ? 11 : 9, streaks);
    // Ears first: they fold behind the head on the first day and learn to stand.
    const left = { 12: curve([-15, -13], [-31, -40], [-46, -18], [-37, 13]), 13: curve([-9, -17], [-14, -38], [-20, -54], [-33, -66]), 14: curve([-9, -17], [-12, -42], [-15, -60], [-31, -74]) }[stage],
      right = { 12: curve([15, -13], [31, -40], [46, -18], [37, 13]), 13: curve([9, -17], [14, -40], [22, -52], [27, -56]), 14: curve([9, -17], [12, -42], [15, -60], [31, -74]) }[stage];
    const ears = [ear(left, big ? 11.6 : 10.8), ear(right, big ? 11.6 : 10.8)].join('').split('url(#inner)').join(url('inner', id));
    const fold = stage === 13 ? P('M19 -58C25 -67 38 -64 41 -53C42.6 -45 39 -37 35.6 -38C31 -40 33 -47 28 -50Z', '#9fb6ea') + P('M21.4 -57C26 -64 36 -61.6 38.8 -52.6C40 -46.4 38 -41 36 -41.4C33.6 -43 35 -49 29.6 -52Z', '#f6f9ff') : '';
    // A soft pear, tucked paws and big soles.
    const hip = big ? -9 : -7,
      top = head + 14;
    q += P('M0 ' + top + 'C-13 ' + top + ' -22 ' + (hip - 20) + ' -22 ' + (hip - 11) + 'C-21.6 ' + (hip + 1) + ' -11 ' + (hip + 5) + ' 0 ' + (hip + 5) + 'S21.6 ' + (hip + 1) + ' 22 ' + (hip - 11) + 'C22 ' + (hip - 20) + ' 13 ' + top + ' 0 ' + top + 'Z', url('coat', id)) + E(0, hip - 9, 14, 13, '#ffffff', 'opacity=".75"');
    if (big) q += item('firstStars', constellation([[-17, hip - 14], [-13, hip - 7], [-17, hip - 1]], 0.9, 0.22) + constellation([[15, hip - 16], [18, hip - 8], [13, hip - 2]], 0.9, 0.22));
    const sole = E(-12.6, hip + 5, 8, 6.6, '#a9bdf0') + E(-12.8, hip + 4.4, 7.4, 6, '#ffffff') + E(-13, hip + 5.8, 3, 2.3, '#f5a9cf') + C(-16.6, hip + 2.4, 1.2, '#f5a9cf') + C(-13.2, hip + 1, 1.3, '#f5a9cf') + C(-9.8, hip + 2.2, 1.2, '#f5a9cf');
    q += sole + flip(sole);
    let bib = '';
    for (let i = -3; i <= 3; i++) bib += quill(i * 3.6, top + 6, i * 4.6, top + (big ? 25 : 19) - Math.abs(i) * 2.4, 3.6);
    if (stage > 12) q += item('bunnyTufts', P(bib, '#ffffff', 'stroke="#c3d2f7" stroke-width=".6"'));
    const arm = P('M-15 ' + (top + 13) + 'C-19 ' + (top + 19) + ' -17 ' + (top + 27) + ' -11.6 ' + (top + 28) + 'C-6.6 ' + (top + 28) + ' -5.6 ' + (top + 23) + ' -8 ' + (top + 18) + 'Z', '#dbe7fd', 'stroke="#a9bdf0" stroke-width=".7"') + E(-10.8, top + 25, 4.4, 3.6, '#ffffff');
    q += arm + flip(arm);
    q += '<g transform="translate(0 ' + head + ')">' + (stage === 12 ? rabbitFace(id, true, stage) + ears : ears + fold + rabbitFace(id, true, stage)) + '</g>';
    if (big) q += sparkle(-44, -96, 0.8, '#fff0b5') + sparkle(46, -88, 0.6, '#fff0b5');
    return q;
  }

  // The ear-wings, open for a glide: one long sail with ribs and star lines.
  function vane(id, span, stage) {
    const X = (k) => n1(k * span),
      lead = 'M4 -14C' + X(0.12) + ' -44 ' + X(0.5) + ' ' + n1(-20 - span * 0.44) + ' ' + X(1) + ' ' + n1(-14 - span * 0.44),
      trail = 'C' + X(0.95) + ' ' + n1(-10 - span * 0.36) + ' ' + X(0.88) + ' ' + n1(-9 - span * 0.27) + ' ' + X(0.78) + ' ' + n1(-9 - span * 0.24) + 'Q' + X(0.72) + ' ' + n1(-8 - span * 0.14) + ' ' + X(0.58) + ' ' + n1(-9 - span * 0.12) + 'Q' + X(0.5) + ' ' + n1(-5 - span * 0.03) + ' ' + X(0.36) + ' ' + n1(-8 - span * 0.03) + 'Q' + X(0.2) + ' -4 12 -6Z';
    const upper = [[0.14, -20 - span * 0.06], [0.3, -21 - span * 0.17], [0.42, -20 - span * 0.29], [0.62, -18 - span * 0.36], [0.84, -15 - span * 0.4]].map(([k, y]) => [k * span, y]),
      lower = [[0.3, -13 - span * 0.1], [0.5, -14 - span * 0.19], [0.68, -12 - span * 0.28], [0.84, -11 - span * 0.33]].map(([k, y]) => [k * span, y]);
    return (
      P(lead + trail, url('vane', id)) +
      L([0.36, 0.58, 0.78].map((k, i) => 'M10 -12Q' + X(k * 0.6) + ' ' + n1(-18 - span * (0.1 + i * 0.1)) + ' ' + X(k) + ' ' + n1(-9 - span * [0.03, 0.12, 0.24][i])).join(''), '#ffffff', 1.1, 'opacity=".42"') +
      L(lead, '#8d86ea', 3.4) + L(lead, '#f3eaff', 1.8) + L('M' + X(1) + ' ' + n1(-14 - span * 0.44) + trail.slice(0, -1), '#e4fbff', 1.3, 'opacity=".9"') +
      constellation(upper, 1.1, 0.34) + (stage > 17 ? constellation(lower, 1, 0.28) : '')
    );
  }
  function moonRabbit(stage, id) {
    const glide = stage > 16,
      lift = glide ? -11 : 0,
      head = glide ? -80 : -76;
    let q = moonlight(id) + shade(id, 6, glide ? 46 : 50, 9);
    // She floats: rings of moonlight spread where she left the ground.
    if (glide) q += L('M-34 1A40 7 0 0 0 46 1', '#e3dcff', 1.6, 'opacity=".75"') + L('M-20 0A26 4.4 0 0 0 32 0', '#ffffff', 1.3, 'opacity=".7"');
    if (stage > 17) q += C(2, head - 8, stage > 19 ? 106 : 80, url('halo', id), 'opacity="' + (stage > 19 ? 0.95 : 0.6) + '"');
    q += '<g transform="translate(0 ' + lift + ')">';
    const far = { 15: 24, 16: 36, 17: 44, 18: 56, 19: 66, 20: 84 }[stage],
      from = [36, -24],
      streaks = [[0, 1, 5.4], [0.2, 0.84, 5], [-0.22, 0.92, 4.6], [0.42, 0.66, 4]].slice(0, { 15: 2, 16: 2, 17: 3, 18: 3, 19: 4, 20: 4 }[stage]);
    q += starTail(id, 36, -24, stage > 16 ? 12.5 : 11.5, streaks.map(([o, k, w]) => [curve(from, [from[0] + far * 0.42, -18 + o * 14], [from[0] + far * (0.86 + o * 0.3), -26 + o * 26], [from[0] + far * (1 + o * 0.42), -30 - far * k * (0.98 - o * 0.5)]), w * (1 + far / 130)]));
    if (stage > 15) q += [0.34, 0.52, 0.7, 0.86].slice(0, stage - 14).map((t, i) => { const [x, y] = curve(from, [from[0] + far * 0.42, -18], [from[0] + far * 0.86, -26], [from[0] + far, -30 - far])(t); return C(x + (i % 2 ? 6 : -4), y + (i % 2 ? 4 : -2), 4, url('lamp', id)) + C(x + (i % 2 ? 6 : -4), y + (i % 2 ? 4 : -2), 1.5, '#ffffff'); }).join('');
    // Haunch and hind leg, then the slender body on two straight forelegs.
    if (glide) q += P('M20 -30C17 -20 21 -10 19 -2Q17 5 24 5Q31 4 29 -3C28 -12 33 -20 34 -30Z', '#9db6ee') + P('M19 -4Q17 5 24 5Q31 4 29 -4Q24 -7 19 -4Z', '#ffffff');
    else q += P('M12 -6C10 2 20 3 30 2Q38 1 35 -5Q28 -10 12 -6Z', '#a9bdf0') + P('M14 -5C13 1 21 1.6 30 1Q35 0 33 -4.4Q27 -8 14 -5Z', '#ffffff');
    q += P('M-9 -64C-13 -52 -14 -38 -10 -26C-6 -15 6 -11 18 -12C32 -13 38 -23 35 -34C32 -45 18 -47 11 -54C9 -57 9 -60 9 -64Z', url('coatB', id));
    q += E(22, -36, 9, 5, '#ffffff', 'transform="rotate(24 22 -36)" opacity=".4"');
    q += item('firstStars', constellation(stage > 15 ? [[16, -42], [24, -35], [21, -26], [29, -20]] : [[17, -38], [24, -30], [21, -22]], stage > 15 ? 1.2 : 0.8, stage > 15 ? 0.36 : 0.26));
    const legs = (x, c) => P('M' + (x - 5) + ' -44C' + (x - 6) + ' -24 ' + (x - 2.6) + ' -12 ' + (x - 3.8) + ' -5Q' + (x - 6) + ' 2 ' + x + ' 2.4Q' + (x + 6) + ' 2 ' + (x + 3.6) + ' -5C' + (x + 3.4) + ' -14 ' + (x + 6) + ' -26 ' + (x + 5) + ' -44Z', c) + P('M' + (x - 3.8) + ' -7Q' + x + ' -9.6 ' + (x + 3.6) + ' -7L' + (x + 3.6) + ' -5Q' + (x + 6) + ' 2 ' + x + ' 2.4Q' + (x - 6) + ' 2 ' + (x - 3.8) + ' -5Z', '#ffffff') + L('M' + (x - 1.4) + ' 1V-1.4M' + (x + 1.4) + ' 1V-1.4', '#a9bdf0', 0.9);
    q += legs(7, url('foreleg', id)) + L('M1.4 -30Q.4 -18 1.6 -7', '#8ea5e2', 1.2, 'opacity=".7"') + legs(-5, url('foreleg', id));
    // The ruff grows a row at a time.
    const rows = { 15: 2, 16: 3, 17: 3, 18: 4, 19: 4, 20: 5 }[stage];
    let locks = '';
    for (let r = rows - 1; r >= 0; r--) {
      let d = '';
      const n = r > 3 ? 4 : 5;
      for (let i = 0; i < n; i++) {
        const f = (i / (n - 1)) * 2 - 1;
        d += quill(f * (7 + r * 0.6), head + 14 + r * 6.4, f * (10.5 + r * 0.8), head + 27 + r * 6.6 - Math.abs(f) * 4, 3.7);
      }
      locks += P(d, r % 2 ? '#eef4ff' : '#ffffff', 'stroke="#bccdf5" stroke-width=".6"');
    }
    q += stage > 17 ? item('moonRuff', locks) : locks;
    if (stage > 18) q += item('cometTail', L('M-10 ' + (head + 21) + 'Q0 ' + (head + 29) + ' 10 ' + (head + 21), '#cdd8fb', 1.8) + crescent(-0.6, head + 28.6, 4.4, '#e8a94a') + crescent(-1, head + 28.2, 3.2, '#ffe9a6'));
    q += '<g transform="translate(0 ' + head + ') scale(' + (stage > 16 ? 0.72 : 0.7) + ')">';
    if (glide) {
      const span = { 17: 104, 18: 116, 19: 124, 20: 138 }[stage],
        v = '<g transform="translate(4 -8)">' + vane(id, span, stage) + '</g>';
      q += v + flip(v);
    } else {
      const up = (d) => curve([d * 9, -16], [d * 7, -46], [d * 14, -72], [d * (stage > 15 ? 21 : 19), stage > 15 ? -104 : -94]);
      q += (ear(up(-1), 11, stage > 15) + ear(up(1), 11, stage > 15)).split('url(#inner)').join(url('inner', id));
    }
    q += rabbitFace(id, false, stage);
    // At the last stage a diadem of small stars stands over the brow.
    if (stage > 19) q += item('moonCrown', L('M-19 -17Q0 -31 19 -17', '#cfdafc', 2.4) + [[-16, -20, 0.42], [-8.4, -26, 0.52], [0, -29, 0.74], [8.4, -26, 0.52], [16, -20, 0.42]].map(([x, y, k], i) => sparkle(x, y, k, i % 2 ? '#c9f3ff' : '#fff3b8')).join(''));
    q += '</g></g>';
    if (stage > 15) q += sparkle(-50, head - (glide ? -14 : 34), 0.9, '#fff0b5') + sparkle(glide ? 30 : 40, head - (glide ? 50 : 24), 0.7, '#fff0b5');
    if (stage > 18) q += sparkle(-66, -30, 0.6, '#ffffff') + sparkle(64, head + 6, 0.5, '#ffffff');
    if (stage > 19) q += [[-56, -52], [-36, -14], [50, -8], [-20, -4], [96, -60]].map(([x, y]) => C(x, y, 5, url('lamp', id)) + C(x, y, 1.5, '#ffffff')).join('');
    return q;
  }
  const rabbit = (stage, id) => (stage < 12 ? item('secondEgg', moonEgg(id)) : stage < 15 ? item('bunny', bunny(stage, id)) : item(stage < 17 ? 'leveret' : 'moonRabbit', moonRabbit(stage, id)));

  return { phoenix, rabbit };
}
