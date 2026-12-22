// The two newcomers of the second chapter as pictures: Shaked's phoenix and
// Yuval's moon rabbit, from the egg to full splendour. Faces, colours and marks
// are the ones of the game (public/game/phoenix.js and rabbit.js), so a change
// here belongs there as well. Everything stands on (0, 0) and faces left.
// `item` marks the part of a drawing that belongs to one unlock of the catalog.
export function friends({ n1, C, E, P, L, G, flip, url, sparkle, lin, rad }, item) {
  const { PI, sin, cos, hypot, atan2 } = Math;
  const at = (x, y) => n1(x) + ' ' + n1(y);

  // ---- Shared strokes --------------------------------------------------------
  // A feather, or a lock of fur, from its root to its tip. `bow` bends it.
  function quill(x, y, u, v, w, bow = 0) {
    const dx = u - x,
      dy = v - y,
      l = hypot(dx, dy) || 1,
      p = (f, o) => at(x + dx * f - (dy / l) * (o + bow * 4 * f * (1 - f)), y + dy * f + (dx / l) * (o + bow * 4 * f * (1 - f)));
    return 'M' + at(x, y) + 'C' + p(0.3, w) + ' ' + p(0.8, w * 1.2) + ' ' + at(u, v) + 'C' + p(0.8, -w * 1.2) + ' ' + p(0.3, -w) + ' ' + at(x, y) + 'Z';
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
  const teal = { ring: '#0e5763', pupil: '#0b2c40', lash: '#7a2e27' };
  const sunrise = (id) =>
    '<defs>' +
    rad('down', id, ['#fff4d6', ['#ffcf97', 0.5], '#ee9762'], 0.4, 0.26, 0.86) +
    rad('ember', id, ['#ffe2a6', ['#ff9f5c', 0.5], '#d2553a'], 0.36, 0.2, 0.92) +
    lin('iris', id, ['#127f8c', ['#2fbfb8', 0.55], '#b4ffe6']) +
    lin('flame', id, ['#ffe08c', ['#ffa552', 0.45], '#ee6b3e']) +
    lin('blaze', id, ['#f0683f', ['#ff9d55', 0.5], '#ffdc8e'], 0, 0.9, 1, 0.1) +
    lin('silk', id, ['#ffb763', ['#f8743f', 0.38], ['#e8545c', 0.74], '#c84f8c'], 0, 0, 1, 0.7) +
    lin('beak', id, ['#ffd873', '#ee8a2b']) +
    rad('belly', id, [['#fffbf2', 0, 1], ['#fffaf0', 0.6, 0.85], ['#fffaf0', 1, 0]]) +
    '</defs>';
  const foot = (x, y, s = 1) =>
    G(n1(x), n1(y), s, L('M0 -9V-2M0 -2L-6.4 .8M0 -2L-.4 2.4M0 -2L5.6 1', '#e8882b', 3.2) + L('M-.5 -9V-3M-.6 -2.4L-5.8 0M-.6 -2L-.8 1.4', '#ffd070', 1.1));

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

  // The face of the chick, around the middle of a head of radius 27.
  function chickFace(id) {
    const cheek = P(quill(-25, 4, -35, 1, 3.6) + quill(-26, 10, -35.4, 10, 3.6) + quill(-23, 16, -31.6, 19, 3.4), '#ffd9a2', 'stroke="#eba05f" stroke-width=".5"');
    return (
      cheek + flip(cheek) +
      P('M0 -26C-17 -26 -28 -14 -28 2C-28 17 -17 26 0 26S28 17 28 2C28 -14 17 -26 0 -26Z', url('down', id)) +
      E(-9, -16, 11, 5.4, '#ffffff', 'transform="rotate(-20 -9 -16)" opacity=".42"') +
      P('M0 -2C-8 -13 -23 -9 -23.4 4C-23.4 16 -12 22 0 22S23.4 16 23.4 4C23 -9 8 -13 0 -2Z', '#fffaf0', 'opacity=".72"') +
      E(-19.4, 12, 5.4, 3.4, '#ff9686', 'opacity=".5"') + E(19.4, 12, 5.4, 3.4, '#ff9686', 'opacity=".5"') +
      eye(id, -12.2, 1.4, 8, 9.4, -1, teal, 0.5) + eye(id, 12.2, 1.4, 8, 9.4, 1, teal, -0.5) +
      L('M-19 -12.4Q-13.4 -16.6 -7 -13.6M19 -12.4Q13.4 -16.6 7 -13.6', '#d5733f', 1.5) +
      L('M-7.4 14.4Q-4.4 17.4 -1.4 15.6M7.4 14.4Q4.4 17.4 1.4 15.6', '#c76a3e', 1.3) +
      P('M0 5.4C3.6 5.4 5.4 8 5.2 10.4C4.8 13.6 2 17 0 17.4C-2 17 -4.8 13.6 -5.2 10.4C-5.4 8 -3.6 5.4 0 5.4Z', url('beak', id)) + E(-1.4, 8.6, 1.7, 1.3, '#fff4c6', 'opacity=".9"') + L('M-4.4 11.6Q0 13.4 4.4 11.6', '#d2742a', 0.8, 'opacity=".7"') +
      P('M0 -14.6L2.6 -10.8L0 -6.6L-2.6 -10.8Z', '#f5b13e') + P('M0 -14.6L-2.6 -10.8L0 -10Z', '#fff0b0')
    );
  }
  function chick(stage, id) {
    const down = stage > 12,
      big = stage > 13,
      head = big ? -74 : down ? -66 : -58,
      hip = big ? -13 : down ? -9 : -7;
    let q = sunrise(id) + shade(id, 0, 44, 9);
    if (stage === 12)
      q += item('secondShell', [[-37, 1], [37, -1]].map(([x, d]) => G(x, 0, 1, E(0, 2, 15, 3, '#2a2052', 'opacity=".2"') + P('M-13 0L-12 -11L-7 -6L-2 -14L3 -6L9 -12L12 0Q0 6 -13 0Z', '#ef7d57') + P('M-13 0L-12.4 -4Q0 1 11.6 -4L12 0Q0 6 -13 0Z', '#c9504a') + L('M-12.4 -4Q0 1 11.6 -4', '#ffd98a', 1.3) + P('M' + d * 4 + ' -5L' + d * 9 + ' -11L' + d * 11 + ' -4Z', '#ffffff', 'opacity=".45"'))).join(''));
    // Tail feathers peep out from the fourteenth stage.
    if (big)
      for (const [x, y, c] of [[31, -30, '#ff9c58'], [35, -21, '#ffb56e'], [32, -12, '#ff9c58']])
        q += P(quill(12, -20, x, y, 4.2, -1), c, 'stroke="#e2773f" stroke-width=".5"') + P(quill(x - 8, y + (y + 20) * -0.3, x - 1, y, 1.9), '#3fc0b4');
    q += foot(-9, hip + 9, big ? 1.1 : 0.95) + foot(9, hip + 9, big ? 1.1 : 0.95);
    if (big) q += L('M-9 -12V-6M9 -12V-6', '#e8882b', 3.4);
    // A soft pear for a body, with a pale belly.
    const top = head + 18;
    q += P('M0 ' + (top - 6) + 'C-14 ' + (top - 6) + ' -21 ' + n1(hip - 20) + ' -20.6 ' + n1(hip - 11) + 'C-20 ' + n1(hip - 1) + ' -10 ' + (hip + 3) + ' 0 ' + (hip + 3) + 'S20 ' + n1(hip - 1) + ' 20.6 ' + n1(hip - 11) + 'C21 ' + n1(hip - 20) + ' 14 ' + (top - 6) + ' 0 ' + (top - 6) + 'Z', url('down', id));
    q += E(0, hip - 11, 16, 16, url('belly', id));
    const fluff = P(quill(-18, hip - 12, -25, hip - 7, 2.6) + quill(-17, hip - 6, -23, hip - 1, 2.4), '#ffc98c');
    q += fluff + flip(fluff);
    // Small wings that already carry the teal row.
    const y = top + 5,
      w = P(quill(-14, y, -33, y + 3, 5, -1) + quill(-15, y + 3, -32, y + 11, 4.6, -1) + quill(-15, y + 6, -27, y + 17, 4.2, -1), '#ffc182', 'stroke="#e98f52" stroke-width=".6"') +
        (down ? P(quill(-17, y + 1.4, -26, y + 3, 2.4) + quill(-17.4, y + 4.6, -25, y + 9.4, 2.2) + quill(-17, y + 7.6, -23, y + 13, 1.8), '#5fd0c0') : '') +
        P(quill(-12, y - 1, -21, y + 2, 4) + quill(-12, y + 3, -20, y + 8, 3.4), '#ffe2b0');
    q += w + flip(w);
    if (down) {
      // The first real down: two rows of white locks under the chin.
      let a = '',
        b = '';
      for (let i = -4; i <= 4; i++) a += quill(i * 3.8, top - 2, i * 5, top + (big ? 22 : 18) - Math.abs(i) * 2.2, 3.5);
      for (let i = -3; i <= 3; i++) b += quill(i * 4.2, top - 2, i * 5.3, top + (big ? 15 : 13) - Math.abs(i) * 1.6, 3.4);
      q += item('chickDown', P(a, '#fff3df', 'stroke="#f2cfa4" stroke-width=".5"') + P(b, '#ffffff', 'stroke="#f5dcbc" stroke-width=".5"'));
    }
    // Crest: three wisps, a brush, then three flames with a golden heart.
    let crest = '';
    if (stage === 12) crest = P(quill(-6, -20, -14, -37, 3) + quill(6, -20, 14, -37, 3), '#ffb56e') + P(quill(0, -21, 0, -43, 3.4), '#ffca86') + L('M0 -26V-37', '#fff0c2', 1.2);
    else if (stage === 13) crest = P([-14, -7, 7, 14].map((x) => quill(x * 0.5, -21, x, -38 - (7 - Math.abs(x) / 2), 3.4)).join(''), '#ffbe78', 'stroke="#ef9a55" stroke-width=".5"') + P(quill(0, -22, 0, -48, 3.8), '#ffd899') + P(quill(-3, -20, -7, -35, 2.4) + quill(3, -20, 7, -35, 2.4), '#ffeabb');
    else crest = item('chickCrest', P(quill(-6, -20, -23, -47, 6, 2) + quill(6, -20, 23, -47, 6, -2), '#ff9f52', 'stroke="#e8763c" stroke-width=".5"') + P(quill(0, -20, 0, -58, 7), url('flame', id), 'stroke="#e8763c" stroke-width=".5"') + P(quill(-5, -20, -14, -37, 2.2, 1) + quill(5, -20, 14, -37, 2.2, -1) + quill(0, -20, 0, -43, 2.6), '#ffe89c'));
    q += '<g transform="translate(0 ' + head + ')">' + crest + chickFace(id) + '</g>';
    if (big) q += sparkle(-36, -100, 0.7, '#fff0b5') + sparkle(37, -92, 0.5, '#fff0b5');
    return q;
  }

  // One raised wing: gold-tipped flight feathers, the teal row, soft coverts.
  // It opens to the left; `size` is its reach.
  function sail(id, x, y, size, lift) {
    const arm = (t) => [x - size * (0.16 * t + 0.3 * t * t), y - size * lift * (0.12 * t + 0.42 * t * t)];
    const row = (n, long, w, from, to) => {
      let d = '';
      for (let i = 0; i < n; i++) {
        const f = i / (n - 1),
          [u, v] = arm(f * 0.96),
          a = (-26 + 92 * f ** 1.1) * (PI / 180) * lift,
          l = size * long * (from + (to - from) * f);
        d += quill(u, v, u - cos(a) * l, v - sin(a) * l, size * w, size * 0.02);
      }
      return d;
    };
    return (
      P(row(10, 0.6, 0.052, 0.62, 1), url('blaze', id), 'stroke="#d9572f" stroke-width=".6"') +
      item('goldTips', P(row(10, 0.6, 0.02, 0.6, 0.97), '#ffd27a', 'opacity=".55"')) +
      P(row(9, 0.36, 0.05, 0.8, 0.9), '#2fae9f', 'stroke="#1d8c86" stroke-width=".5"') + P(row(9, 0.33, 0.03, 0.8, 0.9), '#8be6d4', 'opacity=".75"') +
      P(row(8, 0.27, 0.05, 0.8, 0.86), '#ffa866', 'stroke="#e47a45" stroke-width=".5"') +
      P(row(7, 0.17, 0.045, 0.9, 0.9), '#ffe0ab', 'stroke="#f0b277" stroke-width=".5"') +
      P(ribbon((t) => arm(t * 0.94), (t) => size * (0.045 - 0.028 * t), 6), '#ff9f5c') + L('M' + at(...arm(0.08)) + 'Q' + at(...arm(0.46)) + ' ' + at(...arm(0.88)), '#ffe9b8', n1(size * 0.018))
    );
  }
  // A plume of the train: silk with a golden rib and an eye near its tip.
  function plume(id, path, w, eyed) {
    const [x, y] = path(1),
      [u, v] = path(0.8),
      a = atan2(y - v, x - u),
      tip = (k, back, s) => quill(x - cos(a) * back, y - sin(a) * back, x + cos(a) * k, y + sin(a) * k, s);
    return (
      P(ribbon(path, (t) => w * (0.25 + 0.75 * t) * (t > 0.86 ? 1 - (t - 0.86) * 2.4 : 1)), url('silk', id), 'stroke="#b8405f" stroke-width=".5" stroke-opacity=".6"') +
      L(trace(path, 0.05, 0.84), '#ffd98a', n1(w * 0.24), 'opacity=".9"') +
      P(tip(w * 2.1, w * 2.6, w * 1.5), '#ffe08c', 'stroke="#eaa24c" stroke-width=".5"') +
      (eyed ? P(tip(w * 1.5, w * 2.1, w * 1.12), '#8c5cc6') : '') +
      P(tip(w * 1.1, w * 1.7, w * 0.78), '#2fb8ac') + P(tip(w * 0.5, w * 1.2, w * 0.4), '#c6fff0')
    );
  }
  function phoenixFace(id, stage) {
    const cheek = P(quill(-14, 1, -23, -3, 2.6) + quill(-14.6, 5.4, -24, 4.4, 2.6) + quill(-13, 9.6, -21, 11.6, 2.4), '#ffc283', 'stroke="#e27c44" stroke-width=".5"');
    return (
      cheek + flip(cheek) +
      P('M0 -16.6C-10.6 -16.6 -16.6 -9.6 -16.4 0C-16.2 7 -11.4 11 -7 14C-4.4 16 -2 16.6 0 16.6S4.4 16 7 14C11.4 11 16.2 7 16.4 0C16.6 -9.6 10.6 -16.6 0 -16.6Z', url('ember', id)) +
      E(-5, -10.6, 6.4, 3, '#ffffff', 'transform="rotate(-18 -5 -10.6)" opacity=".34"') +
      P('M0 -3C-5 -9 -13.6 -6.4 -13.8 1.6C-13.6 8 -7 12.6 0 14.4C7 12.6 13.6 8 13.8 1.6C13.6 -6.4 5 -9 0 -3Z', '#fff6e2', 'opacity=".78"') +
      E(-11.4, 6.6, 3.4, 2.1, '#ff806a', 'opacity=".5"') + E(11.4, 6.6, 3.4, 2.1, '#ff806a', 'opacity=".5"') +
      eye(id, -7.4, 0, 5, 5.8, -1, teal, 0.3) + eye(id, 7.4, 0, 5, 5.8, 1, teal, -0.3) +
      L('M-11.6 -8.4Q-8 -11.2 -4 -9.2M11.6 -8.4Q8 -11.2 4 -9.2', '#a9432a', 1.1) +
      P('M0 2.4C2.6 2.4 3.6 4.4 3.4 6.2C3 9 1.2 11.6 0 12.4C-1.2 11.6 -3 9 -3.4 6.2C-3.6 4.4 -2.6 2.4 0 2.4Z', url('beak', id)) + E(-0.9, 4.8, 1.1, 0.9, '#fff4c6', 'opacity=".9"') + L('M-5.4 8.6Q-3.6 10.4 -2 9.4M5.4 8.6Q3.6 10.4 2 9.4', '#a9432a', 0.9) +
      P('M0 -12.6L2 -9.6L0 -6.4L-2 -9.6Z', '#f5b13e') + P('M0 -12.6L-2 -9.6L0 -9Z', '#fff0b0') +
      (stage > 19 ? item('phoenixCrown', L('M-13.6 -9.6Q0 -18.6 13.6 -9.6', '#ffd98a', 1.9) + [-9, -4.6, 0, 4.6, 9].map((x, i) => C(x, n1(-15.6 + Math.abs(x) * 0.32), i === 2 ? 1.9 : 1.3, i % 2 ? '#5fd6c6' : '#fff6c9')).join('')) : '')
    );
  }
  function crest(id, stage) {
    const n = { 15: 3, 16: 5, 17: 5, 18: 7, 19: 7, 20: 9 }[stage],
      tall = { 15: 27, 16: 34, 17: 36, 18: 38, 19: 40, 20: 47 }[stage],
      open = stage > 15 ? 0.98 : 0.8;
    let back = '',
      heart = '',
      wisps = '';
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2));
    for (const i of order) {
      const a = ((i / (n - 1)) * 2 - 1) * open,
        l = tall * (1 - 0.3 * Math.abs(a));
      back += P(quill(sin(a) * 6, -11 - cos(a) * 3, sin(a) * l * 1.06, -12 - cos(a) * l, 4.4 + tall * 0.035), url('flame', id), 'stroke="#e2662f" stroke-width=".55"');
      heart += quill(sin(a) * 6, -12 - cos(a) * 3, sin(a) * l * 0.66, -12 - cos(a) * l * 0.62, 1.5);
    }
    const count = { 17: 2, 18: 2, 19: 3, 20: 4 }[stage] ?? 0;
    for (let i = 0; i < count; i++) {
      const a = count > 1 ? (i / (count - 1)) * 2 - 1 : 0,
        x = a * (stage > 19 ? 40 : 34),
        y = -tall - 19 + Math.abs(a) * 9;
      wisps += L('M' + at(a * 6, -18) + 'Q' + at(a * 9, y + 1) + ' ' + at(x, y), '#ffe9a6', 1.1) + C(x, y, 6, url('lamp', id)) + E(x, y, 2.3, 2.8, '#ffd76e') + C(x - 0.6, y - 0.8, 1, '#fffdf0');
    }
    return wisps + back + P(heart, '#fff0a8', 'opacity=".9"') + (stage > 15 ? P(quill(-3, -12, -6, -23, 1.9) + quill(3, -12, 6, -23, 1.9) + quill(0, -12, 0, -26, 2.2), '#5fd6c6', 'opacity=".9"') : '');
  }
  function firebird(stage, id) {
    const grown = stage > 16,
      hip = grown ? -35 : -27,
      chest = grown ? -84 : -62,
      head = { 15: -82, 16: -85, 17: -108, 18: -113, 19: -115, 20: -118 }[stage];
    let q = sunrise(id) + shade(id, 6, grown ? 62 : 44, grown ? 12 : 9);
    if (stage > 17) q += C(4, head + 12, stage > 19 ? 104 : 78, url('halo', id), 'opacity="' + (stage > 19 ? 0.95 : 0.6) + '"');
    // The train: every stage adds plumes, length and, at the end, jewels.
    const plumes = { 15: 3, 16: 4, 17: 5, 18: 6, 19: 7, 20: 9 }[stage],
      reach = { 15: 44, 16: 55, 17: 74, 18: 86, 19: 98, 20: 112 }[stage],
      base = [8, hip - 13];
    let train = '';
    for (let i = plumes - 1; i >= 0; i--) {
      // They leave the body together, sweep over the ground and open like a fan.
      const f = i / (plumes - 1),
        a = (-13 + 72 * f) * (PI / 180),
        far = reach * (1 - 0.1 * f),
        x = base[0] + cos(a) * far,
        y = base[1] - sin(a) * far;
      train += plume(id, curve(base, [base[0] + far * 0.3, hip + 20 - f * 15], [base[0] + far * (0.8 - f * 0.1), hip + 30 - f * 27], [x, y]), grown ? 4.1 : 3.5, stage > 18);
    }
    q += stage > 18 ? item('sunTrain', train) : train;
    // The far wing first, then the body, then the near one.
    if (grown) q += sail(id, -5, chest + 8, { 17: 74, 18: 80, 19: 84, 20: 92 }[stage], 1.02);
    for (const [x, k] of [[8, 0], [-5, 1]]) {
      const y = hip + 8;
      q += L('M' + x + ' ' + y + 'V-8', '#d9782a', 3.6) + L('M' + (x - 0.6) + ' ' + y + 'V-8', '#ffc65c', 1.5) + foot(x, 0, grown ? 1.05 : 0.9);
      let cuff = '';
      for (let i = -2; i <= 2; i++) cuff += quill(x + i * 1.6, hip - 6, x + i * 2.5, hip + (grown ? 12 : 9) - Math.abs(i) * 2, 2.6);
      q += P(cuff, k ? '#ff9f5c' : '#ef7f45', 'stroke="#d9612f" stroke-width=".5"');
    }
    const w = grown ? 17 : 15;
    q += P('M-7 ' + (chest - 4) + 'C-12 ' + (chest + 8) + ' ' + -w + ' ' + (chest + 20) + ' ' + n1(-w * 0.92) + ' ' + (hip - 15) + 'C' + n1(-w * 0.8) + ' ' + (hip - 3) + ' -5 ' + (hip + 2) + ' 3 ' + (hip + 2) + 'C13 ' + (hip + 2) + ' ' + (w + 3) + ' ' + (hip - 6) + ' ' + (w + 2) + ' ' + (hip - 17) + 'C' + (w + 1) + ' ' + (chest + 18) + ' 10 ' + (chest + 8) + ' 8 ' + (chest - 4) + 'Z', url('ember', id));
    // The neck joins the head; from the eighteenth stage it carries a mane.
    if (stage > 17) {
      let mane = '';
      for (let i = 0; i < 5; i++) mane += quill(4, head + 10 + i * 5, 17 - i * 0.6, head + 18 + i * 6, 3, -1);
      q += item('phoenixMane', P(mane, '#ff8c52', 'stroke="#d9572f" stroke-width=".5"'));
    }
    q += P('M-7.6 ' + (chest + 2) + 'C-7.6 ' + (chest - 8) + ' -6.4 ' + (head + 18) + ' -8 ' + (head + 8) + 'H8C6.4 ' + (head + 18) + ' 7.6 ' + (chest - 8) + ' 8.6 ' + (chest + 2) + 'Z', url('ember', id));
    // Breast feathers in rows, almost white in the middle.
    const rows = stage > 17 ? 5 : stage > 15 ? 4 : 3;
    for (let r = rows - 1; r >= 0; r--) {
      let d = '';
      const y = chest + 2 + r * 7.4,
        n = [3, 4, 5, 4, 3][r];
      for (let i = 0; i < n; i++) {
        const f = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
        d += quill(f * (5 + r * 0.9), y - 3, f * (7 + r * 1.2), y + 9 - Math.abs(f) * 2, 3.2);
      }
      q += P(d, r < 2 ? '#ffffff' : '#fff1d2', 'stroke="#f1c48f" stroke-width=".5"');
    }
    if (stage > 18) q += L('M-7.4 ' + (chest - 6) + 'Q0 ' + (chest + 1) + ' 8 ' + (chest - 6), '#ffd98a', 1.8) + P('M0 ' + (chest - 5) + 'l2.6 3.8l-2.6 4.4l-2.6 -4.4Z', '#38c0b2') + P('M0 ' + (chest - 5) + 'l-2.6 3.8l2.6 -.6Z', '#d3fff4');
    if (grown) q += '<g transform="translate(2 0) scale(-1 1)">' + sail(id, -9, chest + 9, { 17: 84, 18: 92, 19: 96, 20: 106 }[stage], 0.84) + '</g>';
    else {
      // Folded: a slim wing at the side with the teal row across it.
      const y = chest + 14;
      q += P([0, 1, 2, 3].map((i) => quill(7, y + i * 3.4, 33 - i * 3.4, y + 9 + i * 4, 3.8, -2)).join(''), '#ff9d58', 'stroke="#dd6a37" stroke-width=".6"') + P([0, 1, 2].map((i) => quill(8, y + 1 + i * 3.8, 21 - i * 2, y + 6 + i * 4, 2.8, -1)).join(''), '#5fd0c0', 'stroke="#2c9c93" stroke-width=".4"') + P([0, 1, 2].map((i) => quill(4, y - 2 + i * 4, 14, y + 3 + i * 4, 3.4)).join(''), '#ffd29a', 'stroke="#eb9a5c" stroke-width=".5"') + (stage > 15 ? item('goldTips', L('M31 ' + (y + 8) + 'h.1M28 ' + (y + 12) + 'h.1M24 ' + (y + 16) + 'h.1', '#fff3b8', 2.4)) : '');
    }
    const k = grown ? 1.12 : 1.16;
    q += '<g transform="translate(0 ' + head + ') scale(' + k + ')">' + crest(id, stage) + phoenixFace(id, stage) + '</g>';
    if (stage > 15) q += sparkle(-46, head - 26, 1, '#fff0b5') + sparkle(40, head - 44, 0.7, '#fff0b5');
    if (stage > 18) q += sparkle(-70, hip - 4, 0.6, '#ffe08c') + sparkle(66, head - 10, 0.55, '#ffffff');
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
