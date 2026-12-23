// The adventure garden of the second chapter as a picture: every feature of
// reading 11-20 in both worlds. The game builds the same things in
// public/game/grove.js and trees.js, so a change here belongs there as well.
export function grove(kit) {
  const { n1, C, E, P, R, L, G, flip, url, sparkle, dice, mix, petals, points, bloom, prism, lane, spur } = kit;
  const { PI, sin, cos, abs, max, min } = Math;
  const shadow = (x, y, w, h, o = 0.22) => E(x, y, w, h, '#2a2052', 'opacity="' + o + '"');
  const look = {
    s: { stone: ['#9693b4', '#cdbfd0', '#f4ebe6'], wood: ['#8a5548', '#b97f63', '#ecc095'], leaf: ['#3f9a7c', '#76c78c', '#b4ea9c'], petal: ['#ff9cc4', '#ffd873', '#ff8f7a'], glow: '#ffd98a', rope: '#f4dcb4', water: ['#3f97c4', '#66bfd8', '#8fe6ea'], metal: ['#d9974f', '#ffe39a'] },
    u: { stone: ['#8f77d6', '#c0abef', '#f0e2ff'], wood: ['#6472cc', '#9aa8ec', '#d5e2ff'], leaf: ['#4f72c4', '#7fb0e0', '#a9ecf0'], petal: ['#ffb1ec', '#8fe8f7', '#cdb4ff'], glow: '#9fefff', rope: '#e4ecff', water: ['#4d74d8', '#6ea2ec', '#8fd0ff'], metal: ['#d9974f', '#ffe39a'] },
  };
  const tone = (space) => look[space ? 'u' : 's'];
  const light = (x, y, r, id) => C(x, y, r, url('lamp', id));
  // A post seen from the front: a dark side, a lit side.
  const post = (x, y, h, w, c) => R(n1(x - w / 2), n1(y - h), w, h, c[1], 'rx="' + n1(w * 0.4) + '"') + R(n1(x - w / 2), n1(y - h), n1(w * 0.42), h, c[2], 'rx="' + n1(w * 0.2) + '"');
  // A ring of rounded stones around an oval bed or pool.
  function kerb(rx, ry, n, r, c, from = 0, to = 2 * PI) {
    let q = '';
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * i) / n,
        k = r * (1 + 0.2 * sin(i * 2.7)),
        x = rx * cos(a),
        y = ry * sin(a);
      q += E(x, y + k * 0.24, n1(k * 1.05), n1(k * 0.76), c[0]) + E(x - 0.5, y - 0.3, n1(k * 0.92), n1(k * 0.58), c[2]);
    }
    return q;
  }
  const heart = (x, y, s, c, light_ = '#ffffff') => G(n1(x), n1(y), s, P('M0 6.4C-9 0 -7.6 -7 -3.4 -7Q-.8 -7 0 -4Q.8 -7 3.4 -7C7.6 -7 9 0 0 6.4Z', c) + E(-3, -3.6, 1.8, 1.3, light_, 'opacity=".75"'));
  // A crescent opens to the upper right before it is turned; a slim one is only its rim.
  const crescent = (x, y, r, c, turn = 0, slim) => '<g transform="translate(' + n1(x) + ' ' + n1(y) + ') rotate(' + turn + ')">' + P('M0 ' + -r + 'A' + r + ' ' + r + ' 0 1 0 ' + r + ' 0A' + n1(r * (slim ? 0.92 : 0.82)) + ' ' + n1(r * (slim ? 0.92 : 0.82)) + ' 0 ' + (slim ? 1 : 0) + ' 1 0 ' + -r + 'Z', c) + '</g>';

  // ---- Reading 11: stepping stones and small lights ----------------------------
  const walk = {
    lane: [[31, 295], [54, 299], [110, 299.6], [172, 298.6], [236, 297.6], [300, 298.4], [340, 301.6], [380, 305.6], [440, 305.4], [500, 302], [560, 295.4], [609, 292.4]],
    spur: [[396, 300], [440, 290], [500, 283], [545, 283], [566, 288]],
  };
  function trail(space, id, paved) {
    const k = tone(space);
    let q = paved ? '' : L(lane, space ? '#6f55c4' : '#5aa988', 13, 'opacity=".22"') + L(spur, space ? '#6f55c4' : '#5aa988', 9, 'opacity=".22"');
    const spots = [];
    for (const [name, step] of [['lane', 29], ['spur', 27]]) {
      const pts = walk[name];
      let carry = 6;
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]],
          len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (let d = carry; d < len; d += step) spots.push([a[0] + ((b[0] - a[0]) * d) / len, a[1] + ((b[1] - a[1]) * d) / len, name === 'lane' ? 1 : 0.76]);
        carry = (carry + Math.ceil((len - carry) / step) * step - len + step * 4) % step;
      }
    }
    spots.forEach(([x, y, s], i) => {
      const c = k.petal[i % 3];
      q += G(n1(x), n1(y), s, E(0, 1.5, 12.4, 5, k.stone[0]) + E(0, 0, 12, 4.6, mix(k.stone[2], k.stone[1], 0.25)) + E(-0.8, -0.7, 9.6, 3.3, k.stone[2]) + (space ? P(points(5, 6.2, 2.2, i, 0, -0.3, 0.42), mix(c, '#ffffff', 0.12)) : P(petals(5, 5.6, 2.6, i, 0, -0.3, 0.42), mix(c, '#ffffff', 0.1)) + E(0, -0.3, 1.4, 0.7, '#fff1b0')));
    });
    // Lights stand in pairs beside the stones; buds in one world, orbs in the other.
    for (const [x, y] of [[44, 286], [92, 309], [168, 309], [330, 291], [352, 314], [420, 317], [470, 293], [532, 309], [590, 303], [452, 279], [520, 274]])
      q += light(x, y - 11, 11, id) + L('M' + x + ' ' + y + 'V' + (y - 8), space ? '#8f86ea' : '#4b9f82', 1.7) + (space ? C(x, y - 11, 3.4, '#bdf6ff') + C(x - 0.9, y - 12, 1.3, '#ffffff') : P('M' + x + ' ' + (y - 6.4) + 'q-5 -2 -3.6 -7l1.9 1.8l1.7 -3.6l1.7 3.6l1.9 -1.8q1.4 5 -3.6 7Z', '#ffc85e') + P('M' + x + ' ' + (y - 7) + 'q-2.4 -2.4 0 -7q2.4 4.6 0 7Z', '#fff3bd'));
    return q;
  }

  // ---- Reading 12: the raised flower bed ------------------------------------------
  function raisedBed(x, y, s, space) {
    const k = tone(space),
      side = space ? ['#6f62c8', '#b9b2f4', '#eceaff'] : ['#8e5145', '#c98363', '#f0c096'];
    let q = shadow(0, 8, 62, 13, 0.26) + P('M-54 -4V7Q-52 21 0 22T54 7V-4Z', side[0]) + P('M-54 -4V5Q-52 18 0 19T54 5V-4Z', side[1]);
    // Boards or crystal panels around the front, with a small emblem on each.
    for (let i = -3; i <= 3; i++) {
      const u = i * 14.6,
        v = 6 + 12.6 * Math.sqrt(1 - (u / 56) ** 2);
      q += space ? P(points(4, 4.4, 1.5, 0, u, v - 7), '#fff0b4') : heart(u, v - 7, 0.42, '#ffe2bd');
    }
    q += E(0, -4, 54, 15, side[2]) + E(0, -4, 48.6, 12.4, space ? '#4c3f9c' : '#6d4a45') + E(0, -2.6, 45, 10.4, space ? '#6454b8' : '#8a6152');
    const stem = space ? '#5f9ad8' : '#4b9f82',
      green = space ? '#a5e4f2' : '#97d98f';
    for (const [u, v, h, c, big] of [[-33, -6, 26, 0, 0.72], [-16, 1, 32, 1, 0.86], [2, -7, 36, 2, 0.9], [19, 1, 31, 0, 0.86], [35, -5, 26, 1, 0.74]]) {
      const hue = k.petal[c];
      q += L('M' + u + ' ' + v + 'q' + (c - 1) * 3 + ' ' + -h / 2 + ' 0 ' + -h, stem, 2.4) + P('M' + u + ' ' + v + 'q-10 -3 -11 -13q9 1 11 13q2 -12 11 -13q-1 10 -11 13Z', green) +
        G(u, v - h, big, c === 1 ? (space ? P(points(8, 13, 3.2, 0.2), '#79c6f2') + P(points(8, 11, 3, 0.6), '#d9fbff') + C(0, 0, 3.4, '#ffe59c') : P(petals(7, 12, 5, 0.2), '#e89b34') + P(petals(6, 9, 4, 0.5), '#ffd873') + P(petals(5, 5.4, 2.6, 0.1), '#fff2bd') + C(0, 0, 2.2, '#e08a35')) : space ? bloom('tulip', hue, true) + P(points(5, 5, 1.8, 0, 0, 1), '#fff4c4') : P(petals(5, 13, 7, 0.3), mix(hue, '#b33a5e', 0.22)) + P(petals(5, 11, 6, 0.3), hue) + P(petals(5, 6, 3, 0.9), mix(hue, '#ffffff', 0.45)) + C(0, 0, 3, '#5a3550') + L('M-2 -2h.1M2 -2h.1M0 2.4h.1', '#ffe59c', 1.6));
    }
    // Buds that are still closed lean over the rim.
    q += L('M-44 -4q-5 -6 -4 -12M44 -3q6 -5 5 -11', stem, 1.8) + P('M-48 -14q-5 -5 0 -10q5 5 0 10Z', k.petal[2]) + P('M49 -12q-5 -5 0 -10q5 5 0 10Z', k.petal[0]) + sparkle(-24, -44, 0.6, '#ffffff') + sparkle(28, -42, 0.5, '#ffffff');
    return G(x, y, s, q);
  }

  // ---- Reading 13: trees with seasons and one that gives fruit ----------------------
  function crown(blobs, c) {
    // Clouds of leaves: shade below, colour, light on the upper left.
    let q = '';
    for (const [x, y, r] of blobs) q += E(x, y + r * 0.2, r, n1(r * 0.82), c[0]);
    for (const [x, y, r] of blobs) q += E(x - r * 0.04, y - r * 0.02, n1(r * 0.93), n1(r * 0.74), c[1]);
    for (const [x, y, r] of blobs) q += E(x - r * 0.24, y - r * 0.24, n1(r * 0.56), n1(r * 0.36), c[2], 'opacity=".85"');
    return q;
  }
  const trunk = (c) => P('M-5 6C-3 -6 -5 -14 -13 -24L-10 -26Q-4 -20 -1 -16Q0 -26 -2 -36H3Q3 -24 5 -18Q9 -24 13 -28L15 -25C8 -16 5 -6 8 6Q2 9 -5 6Z', c[0]) + P('M-5 6C-3 -6 -5 -14 -13 -24L-10 -26Q-4 -20 -1 -16Q-1 -6 -1 7Z', c[1]);
  function mapleTree(x, y, s, space) {
    const c = space ? ['#c2607a', '#ee8f86', '#ffc3a4'] : ['#c9762c', '#f0a53c', '#ffd36e'];
    const falling = [[-20, -4], [16, 0], [28, -14], [-30, -20]].map(([u, v], i) => P(points(5, 3.6, 1.7, i, u, v), i % 2 ? c[1] : c[2])).join('');
    return G(x, y, s, shadow(0, 6, 32, 7) + trunk(space ? ['#6a4a94', '#8f6ab8'] : ['#7c4f42', '#a56e52']) + crown([[0, -64, 20], [-24, -52, 17], [23, -53, 17], [-12, -40, 16], [13, -39, 17], [32, -40, 11], [-33, -38, 11]], c) + falling);
  }
  function blossomTree(x, y, s, space) {
    const c = space ? ['#b45fc0', '#e49aea', '#ffd4f6'] : ['#d9638f', '#ff9fc2', '#ffd9e6'];
    let flowers = '';
    for (const [u, v] of [[-18, -52], [4, -66], [22, -50], [-4, -42], [14, -36], [-26, -38], [30, -36]]) flowers += P(petals(5, 4.4, 2.1, u, u, v), '#fff4fa') + C(u, v, 1.2, '#ffd36e');
    return G(x, y, s, shadow(0, 6, 32, 7) + trunk(space ? ['#5b4aa4', '#8574cc'] : ['#7a4a55', '#a56a6c']) + crown([[0, -66, 18], [-20, -52, 17], [20, -53, 17], [-28, -36, 12], [0, -44, 19], [27, -36, 13]], c) + flowers + P([[-22, 2], [-8, 6], [18, 4], [26, -4]].map(([u, v], i) => petals(1, 5, 2.2, i * 1.3, u, v, 0.7)).join(''), c[2]));
  }
  function frostTree(x, y, s, space) {
    const t = space ? ['#6f7fe0', '#a9b9fb', '#e6efff'] : ['#7fb4d4', '#bfe2f2', '#ffffff'];
    let q = shadow(0, 6, 38, 8) + P('M-6 6L-4 -14H4L6 6Z', space ? '#7a66b4' : '#a6776a');
    for (const [y0, h, w] of [[0, 40, 40], [-23, 38, 33], [-45, 36, 26], [-66, 36, 18]]) {
      let rim = '',
        snow = '';
      const n = 5;
      for (let i = 0; i <= n; i++) {
        const f = (i / n) * 2 - 1;
        rim += 'L' + n1(f * w) + ' ' + n1(y0 - 7 * f * f + 4) + (i < n ? 'L' + n1((f + 1 / n) * w * 0.9) + ' ' + n1(y0 - 4) : '');
        if (i < n) snow += 'M' + n1(f * w) + ' ' + n1(y0 - 7 * f * f + 3) + 'Q' + n1((f + 0.5 / n) * w * 0.8) + ' ' + n1(y0 - 13) + ' ' + n1((f + 1 / n) * w * 0.9) + ' ' + n1(y0 - 5) + 'L' + n1((f + 0.7 / n) * w * 0.5) + ' ' + n1(y0 - h * 0.62) + 'Z';
      }
      q += P('M0 ' + (y0 - h) + rim + 'Z', t[0]) + P('M0 ' + (y0 - h) + 'L' + n1(-w) + ' ' + (y0 - 3) + 'L' + n1(-w * 0.1) + ' ' + (y0 - 3) + 'Z', t[1]) + P(snow, t[2], 'opacity=".9"');
    }
    return G(x, y, s, q + C(-16, -20, 2.6, '#bdf1ff') + C(12, -38, 2.4, '#ffe7f5') + C(18, -10, 2.6, '#bdf1ff') + C(-7, -58, 2.2, '#ffe7f5') + sparkle(0, -104, 0.9, '#ffffff') + sparkle(-30, -52, 0.5, '#ffffff') + sparkle(28, -70, 0.42, '#ffffff'));
  }
  function wonderTree(x, y, s, space, id) {
    let q = shadow(0, 6, 40, 9, 0.26);
    if (space) {
      // Crystal boughs that carry star fruit.
      q += light(0, -62, 62, id) + P('M-7 7Q-3 -12 -8 -30L-26 -48L-22 -52L-4 -38L-2 -66H4L6 -40L24 -56L28 -52L9 -28Q4 -10 9 7Q1 11 -7 7Z', '#6f62cc') + P('M-7 7Q-3 -12 -8 -30L-26 -48L-22 -52L-4 -38L-2 -66H1Q0 -20 0 9Q-4 9 -7 7Z', '#b3a8f6');
      for (const [u, v, h, lean, c] of [[-24, -46, 26, -14, '#9fd8ff'], [-26, -50, 20, -22, '#c9b4ff'], [0, -62, 34, 0, '#d6f4ff'], [-3, -62, 26, -12, '#c9b4ff'], [3, -62, 25, 13, '#ffc9f0'], [25, -52, 26, 15, '#9fd8ff'], [26, -50, 19, 23, '#d6f4ff'], [-10, -40, 18, -9, '#ffc9f0'], [12, -40, 18, 10, '#c9b4ff']]) q += prism(u, v, 4.6, h, lean, c);
      for (const [u, v] of [[-30, -38], [-12, -30], [12, -30], [31, -42], [-14, -84], [16, -82]]) q += light(u, v, 9, id) + P(points(5, 7.4, 2.7, 0, u, v), '#ffd873') + P(points(5, 5, 1.8, 0, u - 0.6, v - 0.8), '#fff6cd');
    } else {
      // A broad old tree in layered clouds, with heart fruit and a chain of lights.
      q += P('M-10 7C-4 -4 -4 -16 -12 -26C-18 -32 -26 -36 -32 -38L-30 -42C-20 -40 -12 -36 -6 -30C-4 -38 -6 -46 -9 -52L-4 -54C1 -46 2 -40 2 -32C8 -38 16 -44 26 -46L28 -42C18 -36 10 -28 8 -16C7 -6 8 0 14 7Q2 11 -10 7Z', '#8a5548') + P('M-10 7C-4 -4 -4 -16 -12 -26C-18 -32 -26 -36 -32 -38L-30 -42C-20 -40 -12 -36 -6 -30C-4 -38 -6 -46 -9 -52L-6 -53C0 -42 -1 -20 -1 9Q-6 9 -10 7Z', '#bb8061') +
        crown([[0, -84, 24], [-24, -74, 19], [24, -76, 19], [-38, -56, 16], [38, -58, 16], [-14, -60, 17], [14, -62, 18]], ['#6aa84f', '#a9d65f', '#e4f59a']) + L('M-40 -52Q-22 -36 -2 -46T38 -52', '#ffe39a', 1.1) + [[-34, -47.4], [-22, -42.6], [-10, -43.6], [4, -48], [17, -50.6], [30, -51]].map(([u, v]) => light(u, v + 2, 6, id) + C(u, v + 2, 2, '#fff3bd')).join('');
      for (const [u, v] of [[-32, -66], [-16, -82], [8, -92], [26, -78], [36, -54], [6, -68], [-8, -52]]) q += heart(u, v, 0.86, '#ff6f91');
      q += L('M-9 3Q-2 6 10 3', '#ffd98a', 1.4) + light(2, 4, 13, id);
    }
    return G(x, y, s, q);
  }

  // ---- Reading 14: the lagoon and what floats on it -----------------------------------
  function falls(space, x, y, h) {
    // Water over the rim of the island, from the lagoon down into the clouds.
    const a = space ? '#7fa6f5' : '#58c4dc',
      b = space ? '#c4dcff' : '#b8f4f4';
    return G(x, y, 1, P('M-17 0Q0 -5 17 0Q21 9 19 26L23 ' + h + 'H-23L-18 26Q-19 10 -17 0Z', a, 'opacity=".95"') + P('M-11 -1Q-7 14 -11 ' + h + 'H-18Q-12 18 -15 0ZM5 -2Q10 14 8 ' + h + 'H1Q5 18 0 -2Z', b, 'opacity=".9"') + L('M-5 0Q-1 18 -4 ' + (h - 4) + 'M13 1Q16 18 14 ' + (h - 4), '#ffffff', 1.5, 'opacity=".85"') + [[-17, h - 1, 13], [0, h + 2, 16], [17, h - 1, 13]].map(([u, v, r]) => E(u, v, r, n1(r * 0.6), '#ffffff', 'opacity=".5"') + E(u, v + 2, n1(r * 0.7), n1(r * 0.4), '#ffffff', 'opacity=".75"')).join('') + L('M-22 ' + (h - 14) + 'h.1M24 ' + (h - 16) + 'h.1M-27 ' + (h - 5) + 'h.1M29 ' + (h - 7) + 'h.1', '#ffffff', 2.4, 'opacity=".9"'));
  }
  function lagoon(x, y, s, space, id) {
    const k = tone(space),
      w = k.water;
    let q = shadow(0, 5, 84, 27) + E(0, 0, 76, 24, mix(w[0], '#1c3f7a', 0.25)) + E(0, 2, 71, 20.4, w[0]) + E(-2, 4, 60, 15.4, mix(w[0], w[2], 0.45)) + E(-8, 6, 42, 9.6, w[2], 'opacity=".72"');
    // The moon and the sun leave a broken path of light on the water.
    q += [[-7, 12, 0.9], [-3.6, 17, 0.8], [0, 13, 0.7], [3.4, 18, 0.6], [6.8, 11, 0.5], [10, 14, 0.4], [13, 8, 0.3]].map(([v, r, o], i) => E(30 + (i % 2 ? 3 : -2), v, r, 1.2, space ? '#ffd9ef' : '#fff1b8', 'opacity="' + o + '"')).join('') + L('M-52 -6q7 -3 14 0M-28 12q8 -3 16 0M-8 -13q7 -2.6 14 0M46 8q6 -2.6 12 0', '#ffffff', 1.7, 'opacity=".75"');
    q += kerb(77, 25, 26, 6.6, k.stone);
    // Reeds, broad lily pads and open lilies.
    const reed = space ? '#5f9ad8' : '#4b9f82',
      cat = space ? '#d98bd8' : '#b9785c';
    q += L('M-66 -14Q-69 -32 -65 -46M-60 -17Q-60 -30 -55 -40M-71 -9Q-77 -22 -76 -32M66 -12Q70 -26 67 -38M60 -16Q60 -28 56 -34', reed, 2.2) + [[-65, -47], [-54.6, -41], [-76, -33], [67, -39]].map(([u, v]) => E(u, v, 2.5, 6.4, cat)).join('') +
      [[-40, 8, 12], [-20, -10, 9], [18, 15, 10], [52, -6, 9], [-54, -4, 7]].map(([u, v, r], i) => E(u, v + 1, r, n1(r * 0.42), mix(k.leaf[0], '#1f4f6a', 0.2)) + P('M' + u + ' ' + v + 'L' + n1(u + r * 0.94) + ' ' + n1(v - r * 0.12) + 'A' + r + ' ' + n1(r * 0.42) + ' 0 1 1 ' + n1(u + r * 0.7) + ' ' + n1(v - r * 0.29) + 'Z', i % 2 ? k.leaf[1] : k.leaf[2])).join('') +
      [[-40, 5, 0.86, k.petal[0]], [18, 12, 0.74, '#ffffff'], [52, -9, 0.62, k.petal[2]]].map(([u, v, z, c]) => G(u, v, z, P(points(8, 12, 3.2, 0.2, 0, 0, 0.55), mix(c, '#b0509a', 0.2)) + P(points(7, 9, 2.8, 0, 0, -2.6, 0.7), mix(c, '#ffffff', 0.4)) + E(0, -4, 2.6, 2.2, '#ffe08a'))).join('') + sparkle(38, -16, 0.6, '#ffffff') + sparkle(-14, 4, 0.45, '#ffffff');
    return G(x, y, s, q);
  }
  function raft(x, y, s, space) {
    const rings = E(0, 5, 40, 8, 'none', 'stroke="#ffffff" stroke-width="1.4" opacity=".55"') + E(0, 4, 33, 6.4, '#1f3f7a', 'opacity=".28"');
    if (space) return G(x, y, s, rings + P('M-36 -14C-30 8 26 10 38 -18C40 14 -30 24 -36 -14Z', '#d3a65a') + P('M-36 -14C-30 4 26 6 38 -18C34 -4 -24 -2 -36 -14Z', '#fff0b8') + P('M-33 -10C-24 10 24 12 36 -12C30 6 -20 8 -33 -10Z', '#ffdd8c') + E(1, -3.6, 20, 4, '#b79bf5') + E(0, -4.6, 18, 2.8, '#e2d4ff') + sparkle(38, -21, 0.66, '#fff6cd') + C(-36, -15, 2.4, '#fff6cd'));
    return G(x, y, s, rings + P('M-40 -6C-26 -18 18 -20 40 -8C34 8 -24 14 -40 -6Z', '#4f9a55') + P('M-38 -7C-24 -16 18 -18 37 -8C24 4 -22 6 -38 -7Z', '#b7e07c') + P('M-38 -7C-22 -1 18 0 37 -8C24 4 -22 6 -38 -7Z', '#8cc866') + L('M-38 -7Q0 -6 37 -8M-22 -8L-14 -13M-10 -7.4L0 -13.6M4 -7.4L14 -13M-18 -6L-10 -1M-4 -6.4L6 -.6M12 -7L20 -2.4', '#e9f8b4', 1.3) + L('M37 -8Q46 -12 47 -20', '#4f9a55', 2.6) + G(47, -21, 0.5, bloom('daisy', '#ff8fa8', true)));
  }

  // ---- Reading 15: a grotto with a glowing sign ------------------------------------------
  function grotto(x, y, s, space, id) {
    const k = tone(space),
      st = space ? ['#6550b4', '#8f77d6', '#c3aef2', '#efe2ff'] : ['#7f7ba6', '#a8a2c2', '#d8cbd6', '#f7ede6'];
    let q = shadow(0, 8, 58, 12, 0.28);
    q += P('M-46 8L-50 -20L-38 -46L-16 -62L10 -64L34 -50L48 -24L46 8Z', st[1]) + P('M-46 8L-50 -20L-38 -46L-26 -34L-30 -8L-26 9Z', st[2]) + P('M-38 -46L-16 -62L10 -64L4 -50L-14 -46L-26 -34Z', st[3]) + P('M10 -64L34 -50L22 -40L4 -50Z', st[2]) + P('M34 -50L48 -24L46 8L28 9L30 -14L22 -40Z', st[0]);
    // The mouth of the cave with its painted sign.
    q += P('M-25 9V-13Q-24 -38 0 -39Q24 -38 25 -13V9Z', space ? '#231a5c' : '#352e63') + C(0, -9, 31, url('halo', id), 'opacity=".9"') + P('M-20 9V-12Q-19 -33 0 -34Q19 -33 20 -12V9Z', space ? '#33288a' : '#4b3f80', 'opacity=".75"');
    q += space ? '<g transform="translate(0 -11) scale(.96)">' + P('M-13 6C-13 -2 -6 -5 1 -5Q4 -13 10 -17Q11 -10 7 -5Q12 -4 14 0Q11 4 6 4Q6 8 10 10H-9Q-7 8 -7 6Q-10 9 -13 6Z', '#a5f3ff') + C(9, -1, 1.1, '#2a2272') + crescent(-8, -12, 5, '#fff3b8', 20) + '</g>' : '<g transform="translate(0 -11)">' + P('M0 -13Q3 -9 2.6 -5C8 -9 13 -10 17 -8C14 -2 9 1 5 2Q6 8 3 13Q0 10 0 7Q0 10 -3 13Q-6 8 -5 2C-9 1 -14 -2 -17 -8C-13 -10 -8 -9 -2.6 -5Q-3 -9 0 -13Z', '#ffe28e') + P(points(8, 5.4, 1.2, 0, 0, -16.6), '#fff6cd') + '</g>';
    q += L('M-25 9V-13Q-24 -38 0 -39Q24 -38 25 -13V9', st[3], 2.4, 'opacity=".9"');
    // Crystals, a thread of water beside the mouth, moss and mist.
    const [a, b] = space ? ['#8ff2ff', '#ffb1ec'] : ['#8fe3e0', '#ffc2d8'];
    q += prism(-38, 10, 4, 22, -5, a) + prism(-46, 11, 3, 14, -5, b) + prism(38, 10, 4.2, 24, 5, b) + prism(46, 11, 3, 15, 5, a) + prism(18, -54, 3, 16, 4, a) + prism(-8, -60, 3, 14, -3, b);
    q += P('M-35 -39Q-31 -44 -27 -39Q-30 -18 -28 9H-39Q-37 -18 -35 -39Z', k.water[2], 'opacity=".95"') + L('M-33 -36Q-34 -14 -35 6M-30 -36Q-31 -14 -31 6', '#ffffff', 1.3, 'opacity=".85"') + E(-34, 10, 12, 4, '#ffffff', 'opacity=".7"');
    q += E(-22, -55, 12, 4.4, k.leaf[0]) + E(-24, -57, 9.6, 3, k.leaf[2]) + E(27, -46, 9, 3.4, k.leaf[0]) + E(26, -47.4, 7, 2.2, k.leaf[1]) + L('M-14 -52q-2 8 1 13M31 -42q3 8 1 14', k.leaf[1], 2.2) + E(-6, 12, 30, 5, '#ffffff', 'opacity=".34"') + E(20, 13, 22, 4, '#ffffff', 'opacity=".3"') + sparkle(-12, -26, 0.4, '#ffffff') + sparkle(13, -22, 0.36, '#ffffff') + sparkle(36, -62, 0.6, '#fff6cd');
    return G(x, y, s, q);
  }

  // ---- Reading 16: her own end of the bridge -----------------------------------------------
  // Boards leave the shore to the right; the other world is mirrored.
  function gate(x, y, s, space, id) {
    const k = tone(space),
      rail = space ? ['#8f86ea', '#e6e0ff'] : ['#b9774a', '#f0c096'];
    let q = '';
    // The first boards of the bridge fade into the mist.
    for (let i = 0; i < 6; i++) q += P('M' + n1(6 + i * 9) + ' ' + n1(4 + i * 0.7) + 'l8 .6l-3 9l-8.4 -.6Z', i % 2 ? mix(rail[1], rail[0], 0.25) : rail[1], 'opacity="' + n1((1 - i * 0.13) * 10) / 10 + '"');
    // Patterned rails: hearts and sprigs, or orbits and stars.
    for (const [v, o] of [[-3, 0.7], [15, 1]]) {
      q += L('M2 ' + (v - 15) + 'Q28 ' + (v - 20) + ' 60 ' + (v - 9) + 'M2 ' + (v - 4) + 'Q28 ' + (v - 9) + ' 60 ' + (v + 1), rail[0], 1.9, 'opacity="' + o + '"');
      for (let i = 0; i < 4; i++) q += space ? '<g opacity="' + o + '">' + E(10 + i * 13, v - 12.4 + i * 0.7, 4.4, 4, 'none', 'stroke="#ffe39a" stroke-width="1.1"') + P(points(5, 3.2, 1.2, 0, 10 + i * 13, v - 12.4 + i * 0.7), '#ffffff') + '</g>' : '<g opacity="' + o + '">' + heart(10 + i * 13, v - 12 + i * 0.7, 0.56, '#ff8fa8') + '</g>';
    }
    // The entrance: two posts, two lanterns and a garland between them.
    for (const [u, v] of [[0, 1], [-6, 21]]) {
      q += shadow(u, v, 7, 2.4) + post(u, v, 44, 5, [k.stone[0], rail[0], rail[1]]) + E(u, v, 6, 2.4, k.stone[2]) + E(u, v - 22, 4.2, 1.8, '#ffd98a') + light(u, v - 52, 19, id);
      q += space ? C(u, v - 52, 6.4, '#8f86ea') + C(u, v - 52, 5.2, '#c9fbff') + C(u - 1.4, v - 53.6, 1.8, '#ffffff') + P(points(4, 4.6, 1.2, 0, u, v - 62), '#fff0b4') : P('M' + (u - 6) + ' ' + (v - 47) + 'L' + (u - 4.6) + ' ' + (v - 58) + 'H' + (u + 4.6) + 'L' + (u + 6) + ' ' + (v - 47) + 'Z', '#d9974f') + P('M' + (u - 4.2) + ' ' + (v - 48.4) + 'L' + (u - 3.2) + ' ' + (v - 56.8) + 'H' + (u + 3.2) + 'L' + (u + 4.2) + ' ' + (v - 48.4) + 'Z', '#fff0b0') + P('M' + (u - 7) + ' ' + (v - 58) + 'L' + u + ' ' + (v - 65) + 'L' + (u + 7) + ' ' + (v - 58) + 'Z', '#8f8df0');
    }
    q += L('M0 -40Q-8 -22 -6 -20', '#58ad84', 1.6) + G(-4, -30, 0.36, bloom('daisy', k.petal[0], true)) + G(-6.4, -22, 0.36, bloom('daisy', k.petal[1], true));
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (space ? -s : s) + ' ' + s + ')">' + q + '</g>';
  }

  // ---- Reading 17: a swing for two -------------------------------------------------------------
  function swing(x, y, s, space, id) {
    let q = shadow(0, 5, 46, 9);
    if (space) {
      q += light(0, -30, 46, id) + L('M-42 3C-42 -54 -22 -88 0 -88S42 -54 42 3', '#6f62c8', 6.4) + L('M-42 3C-42 -54 -22 -88 0 -88S42 -54 42 3', '#a9b0f6', 4.4) + L('M-43 0C-43 -52 -23 -88.6 -2 -89', '#eef0ff', 1.6) + E(-42, 4, 9, 4, '#c0abef') + E(42, 4, 9, 4, '#c0abef') + E(-43, 2.6, 7, 2.6, '#f0e2ff') + E(41, 2.6, 7, 2.6, '#f0e2ff');
      for (let i = 0; i < 9; i++) {
        const a = PI * (0.1 + i * 0.1);
        q += P(points(5, 4.6, 1.7, i, -41 * cos(a), -4 - 82 * sin(a) ** 0.8), ['#ffe39a', '#bdf6ff', '#ffc9f0'][i % 3]);
      }
      q += L('M-9 -86L-21 -14M9 -86L21 -20', '#e4ecff', 1.5) + P('M-27 -22C-24 6 24 6 27 -24C24 -4 -20 -2 -27 -22Z', '#e0b45e') + P('M-27 -22C-22 2 22 2 27 -24C22 -8 -18 -6 -27 -22Z', '#fff0b8') + E(1, -8, 14, 3, '#cdb4ff') + sparkle(-27, -25, 0.5, '#fff6cd');
    } else {
      q += L('M-43 4L-31 -84M43 4L31 -84', '#8a5548', 6.4) + L('M-44 3L-32 -84M42 3L30 -84', '#c98d6c', 2.6) + R(-43, -89, 86, 7, '#8a5548', 'rx="3.5"') + R(-43, -89, 86, 3.4, '#d9a27c', 'rx="1.7"') + E(-43, 4, 8, 3.4, '#cdbfd0') + E(43, 4, 8, 3.4, '#cdbfd0') + E(-44, 3, 6.4, 2.2, '#f4ebe6') + E(42, 3, 6.4, 2.2, '#f4ebe6');
      q += P([...Array(11)].map((_, i) => petals(2, 7, 2.6, i, -38 + i * 7.6, -86 + (i % 2) * 3)).join(''), '#58ad84') + [-32, -16, 0, 16, 32].map((u, i) => G(u, -86, 0.5, bloom(i % 2 ? 'daisy' : 'rose', ['#ff9cc4', '#ffd873', '#ff8f7a'][i % 3], true))).join('');
      q += L('M-18 -82V-14M18 -82V-14', '#f4dcb4', 1.8) + L('M-18 -30h.1M18 -30h.1M-18 -52h.1M18 -52h.1', '#ff9cc4', 3.4) + P('M0 -14C-20 -24 -16 -42 -7 -42Q-1 -42 0 -35Q1 -42 7 -42C16 -42 20 -24 0 -14Z', '#a5674e') + P('M0 -17C-16 -25 -13 -39 -7 -39Q-2 -39 0 -32Q2 -39 7 -39C13 -39 16 -25 0 -17Z', '#e7ab82') + R(-23, -15, 46, 6, '#8a5548', 'rx="2.6"') + R(-23, -15.6, 46, 3.6, '#ecc095', 'rx="1.8"');
    }
    return G(x, y, s, q);
  }

  // ---- Reading 18: the lookout -------------------------------------------------------------------
  function lookout(x, y, s, space) {
    const deck = space ? ['#8377cc', '#c9c0f2', '#f4eeff'] : ['#8f5f4b', '#d39c74', '#f3cfa6'],
      rail = space ? '#f2cc80' : '#b97f63';
    let q = shadow(0, 8, 54, 12);
    // The rail behind, the round floor, then the instrument.
    q += [-38, -22, 0, 22, 38].map((u) => L('M' + u + ' ' + n1(-4 - 9 * Math.sqrt(1 - (u / 46) ** 2)) + 'v-17', rail, 2.6) + C(u, n1(-22 - 9 * Math.sqrt(1 - (u / 46) ** 2)), 2.6, space ? '#fff0b8' : '#ffd98a')).join('') + L('M-44 -18Q-36 -30 0 -31T44 -18', rail, 3) + L('M-42 -9Q-34 -19 0 -20T42 -9', mix(rail, '#ffffff', 0.3), 1.6);
    q += E(0, 5, 48, 13, deck[0]) + E(0, 0, 48, 13, deck[1]) + E(-1, -0.6, 44, 11.2, deck[2]);
    q += space ? E(0, -0.6, 34, 8.4, 'none', 'stroke="#b9a4f0" stroke-width="1.4"') + E(0, -0.6, 22, 5.4, 'none', 'stroke="#8fd8f0" stroke-width="1.3"') + [[-27, 4], [28, 3], [-8, 8], [14, -7], [-30, -5]].map(([u, v]) => P(points(4, 3.4, 1.1, 0, u, v), '#8f86ea')).join('') : L('M-41 -4H38M-44 0H42M-40 4H39M-24 -9H22M-28 8H26', '#c98d6c', 1, 'opacity=".75"');
    if (space) q += E(3, -2, 11, 3.4, '#8f86ea') + L('M3 -3V-22', '#d9974f', 3.6) + '<g transform="translate(3 -36)">' + E(0, 0, 15, 15, 'none', 'stroke="#d9974f" stroke-width="2.8"') + E(0, 0, 15, 15, 'none', 'stroke="#ffe39a" stroke-width="1.2"') + E(0, 0, 15, 5, 'none', 'stroke="#ffe39a" stroke-width="2" transform="rotate(-28)"') + E(0, 0, 5, 15, 'none', 'stroke="#ffe39a" stroke-width="1.6" transform="rotate(20)"') + C(0, 0, 4.4, '#9fefff') + C(-1.2, -1.4, 1.6, '#ffffff') + sparkle(13, -9, 0.6, '#ffffff') + '</g>';
    else q += L('M2 -22L-8 1M2 -22L13 2M2 -22L3 -5', '#8a5548', 3) + L('M1.4 -22L-8.6 0', '#c98d6c', 1.2) + '<g transform="translate(2 -26) rotate(-24)">' + R(-20, -5, 34, 10, '#c98a45', 'rx="4"') + R(-20, -5, 34, 4.4, '#ffdf98', 'rx="2.2"') + R(12, -6.6, 11, 13.2, '#a5673a', 'rx="3"') + R(12, -6.6, 11, 5.4, '#e7ab72', 'rx="2.6"') + R(-26, -3.4, 8, 7, '#a5673a', 'rx="2"') + E(23, 0, 2.2, 5.4, '#bdf1ff') + '</g>';
    // The front rail stays low so that the deck is easy to read.
    q += [-46, 46].map((u) => L('M' + u + ' 0v-17', rail, 2.8) + C(u, -18, 2.8, space ? '#fff0b8' : '#ffd98a')).join('');
    return G(x, y, s, q);
  }

  // ---- Reading 19: a ring of flowers that lights the evening ------------------------------------------
  function fireflies(x, y, s, space, id) {
    const k = tone(space),
      glass = space ? ['#8fd8ff', '#d9f8ff', '#ffffff'] : ['#ffb98f', '#ffe2b0', '#fffbe6'];
    let q = C(0, -18, 56, url('halo', id), 'opacity=".7"') + shadow(0, 6, 44, 9, 0.18);
    const ring = (from, to) => {
      let r = '';
      for (let i = from; i < to; i++) {
        const a = (i / 11) * 2 * PI + 0.2,
          u = 40 * cos(a),
          v = 4 + 11 * sin(a),
          h = 13 + (i % 3) * 3;
        r += L('M' + n1(u) + ' ' + n1(v) + 'q' + (i % 2 ? 2 : -2) + ' ' + -h / 2 + ' 0 ' + -h, space ? '#6fb4ec' : '#58ad84', 1.6) + light(u, v - h, 9, id) + P(petals(5, 5.6, 2.7, i, u, v - h, 0.8), i % 2 ? '#ffffff' : space ? '#cfeaff' : '#fff3c4') + C(u, v - h, 1.6, space ? '#8fe8f7' : '#ffc85e');
      }
      return r;
    };
    // The far half of the ring, the glass lily, then the near half.
    const back = [...Array(11).keys()].filter((i) => sin((i / 11) * 2 * PI + 0.2) < 0),
      front = [...Array(11).keys()].filter((i) => !back.includes(i));
    q += back.map((i) => ring(i, i + 1)).join('') + E(0, 4, 17, 5, k.leaf[0]) + E(0, 2.6, 15, 4, k.leaf[2]) + light(0, -12, 27, id) + P(petals(1, 25, 7, -0.95, 0, 3) + petals(1, 25, 7, 0.95, 0, 3), glass[0]) + P(petals(1, 28, 7.4, -0.5, 0, 3) + petals(1, 28, 7.4, 0.5, 0, 3), glass[1]) + P(petals(1, 31, 8, 0, 0, 3), glass[2]) + C(0, -8, 5, space ? '#c9fbff' : '#fff1a8') + front.map((i) => ring(i, i + 1)).join('');
    // Lights drift up and away.
    for (const [u, v, r] of [[-34, -34, 2], [-18, -50, 1.6], [6, -44, 2.2], [24, -56, 1.5], [38, -36, 2], [-46, -16, 1.5], [50, -20, 1.6], [-6, -64, 1.4], [16, -28, 1.5]]) q += light(u, v, r * 4, id) + C(u, v, r, space ? '#d9fbff' : '#fff6b8');
    return G(x, y, s, q);
  }

  // ---- Reading 20: the pavilion and its fountain ------------------------------------------------------
  function pavilionBack(x, y, s, space, id) {
    const st = space ? ['#8f86ea', '#d6cffb', '#ffffff'] : ['#c9b0b8', '#f3e2dc', '#ffffff'];
    let q = shadow(0, 10, 76, 17, 0.26) + light(0, -34, 80, id) + E(0, 9, 68, 18, st[0]) + E(0, 5, 68, 18, st[1]) + E(0, 3, 62, 15.6, st[0], 'opacity=".5"') + E(0, 0, 60, 15.4, st[2]);
    q += E(0, 0, 52, 12.8, 'none', 'stroke="' + (space ? '#b9d4ff' : '#ffc9b8') + '" stroke-width="1.6"');
    // Two posts stand behind the water.
    for (const u of [-27, 27]) q += post(u, -8, 62, 4.6, st);
    return G(x, y, s, q);
  }
  function fountain(x, y, s, space, id) {
    const k = tone(space),
      st = space ? ['#7d72d2', '#c9c0f8', '#ffffff'] : ['#c9b0b8', '#f0ddd8', '#ffffff'];
    let q = E(0, 6, 29, 8.6, st[0]) + E(0, 2, 29, 8.6, st[1]) + E(0, 0.8, 26, 7, k.water[0]) + E(0, 1.6, 22, 5.2, k.water[2]) + P('M-4 0L-3 -20H3L4 0Z', st[1]) + P('M-4 0L-3 -20H0V0Z', st[2]) + E(0, -20, 14, 4.4, st[0]) + E(0, -21.4, 14, 4.2, st[2]) + E(0, -21.6, 11, 3, k.water[2]);
    // Arcs of water, or threads of starlight, from the middle of the bowl.
    let jets = '';
    for (const [u, h] of [[7, 13], [15, 11], [24, 8]]) for (const d of [-1, 1]) jets += 'M0 -24Q' + n1(d * u * 0.5) + ' ' + n1(-34 - h) + ' ' + d * u + ' ' + n1(-8 + h * 0.6);
    q += C(0, -32, 26, url('halo', id), 'opacity=".8"') + L(jets, space ? '#d9f6ff' : '#c9f6fa', 2.2, 'opacity=".9"') + L('M0 -22V-46', '#ffffff', 2.6, 'opacity=".9"');
    q += space ? P(points(5, 9, 3.4, 0, 0, -50), '#ffd873') + P(points(5, 6, 2.2, 0, -0.8, -51), '#fff8d8') + [[-16, -36], [17, -38], [-25, -20], [26, -22], [-9, -56], [10, -60]].map(([u, v]) => P(points(4, 4.2, 1.2, 0, u, v), '#ffffff')).join('') : P(petals(5, 8, 3.4, 0.3, 0, -47, 0.7), '#ff9cc4') + C(0, -47.6, 2.2, '#fff0b0') + [[-14, -38], [15, -40], [-24, -22], [25, -24]].map(([u, v]) => C(u, v, 1.7, '#ffffff', 'opacity=".95"')).join('');
    return G(x, y, s, q);
  }
  function pavilionFront(x, y, s, space, id) {
    const st = space ? ['#8f86ea', '#c0b6f6', '#ffffff'] : ['#d9b8b8', '#f6e6e0', '#ffffff'];
    let q = '';
    for (const u of [-54, 54]) q += E(u, 1, 6, 2.6, st[0]) + post(u, 0, 72, 6, st) + E(u, -72, 5.4, 2.2, st[2]);
    for (const u of [-24, 24]) q += E(u, 11, 6, 2.6, st[0]) + post(u, 10, 74, 6, st) + E(u, -64, 5.4, 2.2, st[2]);
    if (space) {
      // An open cage of violet ribs under a great star.
      q += E(0, -72, 60, 14, 'none', 'stroke="#6f62c8" stroke-width="7"') + E(0, -73, 60, 14, 'none', 'stroke="#d9d2ff" stroke-width="4"');
      for (const [a, c] of [[-60, '#8f86ea'], [60, '#8f86ea'], [-42, '#b3a8f6'], [42, '#b3a8f6'], [-15, '#e2dbff'], [15, '#e2dbff']]) {
        const v = -73 + 14 * Math.sqrt(1 - (a / 60) ** 2);
        q += P('M' + n1(a * 0.99) + ' ' + n1(v) + 'C' + n1(a * 1.02) + ' ' + n1(v - 34) + ' ' + n1(a * 0.6) + ' -116 0 -120C' + n1(a * 0.4) + ' -110 ' + n1(a * 0.76) + ' ' + n1(v - 26) + ' ' + n1(a * 0.8) + ' ' + n1(v + 2) + 'Z', c);
      }
      for (let i = 0; i < 11; i++) {
        const a = PI * (i / 10);
        q += light(-60 * cos(a), -73 + 14 * sin(a), 6, id) + C(n1(-60 * cos(a)), n1(-73 + 14 * sin(a)), 2, i % 2 ? '#ffe39a' : '#bdf6ff');
      }
      q += light(0, -128, 30, id) + P(points(5, 13, 4.8, 0, 0, -127), '#f3b95a') + P(points(5, 10, 3.6, 0, -0.8, -128), '#fff0b0');
    } else {
      // Petals of a great blossom, one behind the other.
      const petal = (u, w, v, a, b) => P('M0 -122C' + n1(u * 0.5 - w * 0.6) + ' -116 ' + n1(u - w) + ' -92 ' + n1(u - w * 0.8) + ' ' + n1(v - 8) + 'Q' + n1(u - w * 0.3) + ' ' + n1(v + 7) + ' ' + u + ' ' + n1(v + 2) + 'Q' + n1(u + w * 0.3) + ' ' + n1(v + 7) + ' ' + n1(u + w * 0.8) + ' ' + n1(v - 8) + 'C' + n1(u + w) + ' -92 ' + n1(u * 0.5 + w * 0.6) + ' -116 0 -122Z', a) + P('M0 -119C' + n1(u * 0.5 - w * 0.5) + ' -113 ' + n1(u - w * 0.9) + ' -92 ' + n1(u - w * 0.72) + ' ' + n1(v - 10) + 'Q' + n1(u - w * 0.3) + ' ' + n1(v - 14) + ' ' + n1(u - w * 0.1) + ' ' + n1(v - 20) + 'Q' + n1(u * 0.7) + ' -104 0 -119Z', b, 'opacity=".75"');
      q += E(0, -70, 58, 11, '#b95a62', 'opacity=".55"') + petal(-52, 24, -69, '#ee8a86', '#ffb9a8') + petal(52, 24, -69, '#e67f80', '#ffa99c') + petal(-28, 25, -63, '#ff9f94', '#ffd0bd') + petal(28, 25, -63, '#fb958e', '#ffc4b2') + petal(0, 25, -60, '#ffb3a3', '#ffe3d2') + L('M0 -118Q-3 -90 0 -64M-6 -116Q-26 -96 -30 -70M6 -116Q26 -96 30 -70', '#fff0e4', 1.2, 'opacity=".7"');
      q += E(0, -121, 11, 5, '#e8a04a') + E(0, -122.6, 10, 4, '#ffe39a') + light(0, -130, 24, id) + P(petals(6, 9, 3.6, 0.3, 0, -129, 0.8), '#fff4d8') + C(0, -129, 3, '#ffc85e') + [-54, -27, 0, 27, 54].map((u, i) => light(u, [-62, -55, -52, -55, -62][i], 8, id) + C(u, [-62, -55, -52, -55, -62][i], 2.2, '#fff3bd')).join('');
    }
    return G(x, y, s, q);
  }

  return { trail, raisedBed, mapleTree, blossomTree, frostTree, wonderTree, falls, lagoon, raft, grotto, gate, swing, lookout, fireflies, pavilionBack, fountain, pavilionFront, heart, crescent, kerb, light, shadow, tone };
}
