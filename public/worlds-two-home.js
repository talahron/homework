// The shared home of the second chapter as a picture: a kitchenette, a third
// storey with a bathroom and a private bedroom, and everything that stands in
// them. The game builds the same rooms in public/game/rooms.js, so a change
// here belongs there as well.
export function house(kit, garden, item) {
  const { n1, C, E, P, R, L, G, url, mix, lin, petals, points, room, windowArt, wallArt, rug, bed, lamp, sofa, table, chair, dresser, shelf, pathFlag, towers, gables, pylons, saucer } = kit;
  const { sin, cos, PI, abs } = Math;
  const { heart, crescent, light } = garden;
  const looks = {
    s: { tile: ['#fffaf6', '#ffd5cd'], accent: '#f3a6ad', china: ['#dccbdc', '#ffffff'], cabinet: ['#d99a7e', '#f7c9a8', '#ffe6cf'], top: ['#ecd3c6', '#fffaf4'], wall: ['#ffdb9f', '#f6a873'], panel: ['#dd8a62', '#f7b27c'], floor: ['#a9583f', '#d18a5f'], trim: ['#c9824f', '#ffdf9f'], motif: '#fff0b4', bed: ['#9c6a50', '#cf9a6c', '#f2cf9c'], quilt: ['#e8705f', '#ffc78a'], stripe: '#fff3cf', soft: ['#ffd9c2', '#fffaf0'], glow: '#ffcf7a', cloth: ['#f48fa8', '#ffd86f', '#7fc9b0'], shell: ['#ec9a9a', '#ffcfc6', '#ffe6df'], pot: ['#c9604f', '#f2977c'] },
    u: { tile: ['#f7fcff', '#bfe9f8'], accent: '#8fdcf4', china: ['#bcc6f0', '#ffffff'], cabinet: ['#7f7ad8', '#aeb0f4', '#dcdfff'], top: ['#c3d0f8', '#ffffff'], wall: ['#7d73da', '#4a43ab'], panel: ['#3a3392', '#5b52bd'], floor: ['#453f94', '#6a62c4'], trim: ['#6d76c9', '#cfdcff'], motif: '#fff0b8', bed: ['#7a86dc', '#b9c4f8', '#eaf0ff'], quilt: ['#5566d4', '#a3b6fb'], stripe: '#fff4c8', soft: ['#cfd9ff', '#ffffff'], glow: '#b9e2ff', cloth: ['#ff9fdc', '#8fe8f7', '#ffe08a'], shell: ['#86a8ec', '#bcd6fb', '#e8f3ff'], pot: ['#5f56c0', '#a9a0f4'] },
  };
  const see = (space) => looks[space ? 'u' : 's'];
  const gold = '#d9974f',
    honey = '#ffe39a';
  const shadow = (x, y, w, h, o = 0.22) => E(x, y, w, h, '#2a2052', 'opacity="' + o + '"');
  // A cupboard front: a dark edge, the face and a lighter upper part.
  const face = (x, y, w, h, c, r = 2) => R(x, y, w, h, c[0], 'rx="' + r + '"') + R(n1(x + 0.8), n1(y + 0.8), n1(w - 1.6), n1(h - 1.6), c[1], 'rx="' + n1(r * 0.7) + '"') + R(n1(x + 0.8), n1(y + 0.8), n1(w - 1.6), n1((h - 1.6) * 0.4), c[2], 'rx="' + n1(r * 0.7) + '" opacity=".8"');
  const tap = (x, y, s = 1) => G(n1(x), n1(y), s, L('M0 0V-7Q0 -10.4 3 -10.4T6 -7V-6', gold, 2.2) + L('M-.4 -1V-7Q-.4 -10 3 -10', honey, 0.9) + L('M-3 -.6H3', gold, 1.8));

  // ---- Ground floor --------------------------------------------------------------
  function kitchen(x, y, space) {
    const k = see(space);
    let q = shadow(0, 1, 16, 2.6) + face(-13, -24, 26, 25, k.cabinet) + face(-11, -18.4, 10.4, 17, [k.cabinet[0], k.cabinet[1], k.cabinet[2]], 1.4) + face(0.6, -18.4, 10.4, 17, k.cabinet, 1.4) + C(-2.4, -11, 1, honey) + C(2.6, -11, 1, honey);
    q += R(-14.6, -26.6, 29.2, 3.4, k.top[0], 'rx="1.4"') + R(-14.6, -27.2, 29.2, 2.6, k.top[1], 'rx="1.2"') + E(-1, -26.4, 7.6, 1.8, k.china[0]) + E(-1, -26.2, 6, 1.1, mix(k.china[0], '#6f8fd0', 0.35)) + tap(-3, -26.6, 0.86) + P('M7.4 -31.6h4.6l-.6 4.8h-3.4Z', k.cloth[0]) + L('M12 -30.8q2.4 .4 0 2.8', k.cloth[0], 0.9);
    // A shelf with plates and cups for two.
    q += R(-15, -46, 30, 2.4, k.cabinet[0], 'rx="1"') + R(-15, -46, 30, 1.2, k.cabinet[2], 'rx=".6"') + k.cloth.map((c, i) => C(-10.4 + i * 7, -50, 3.8, c) + C(-10.4 + i * 7, -50, 2.3, mix(c, '#ffffff', 0.5))).join('') + R(9, -50, 3.4, 4, k.cloth[1], 'rx=".8"') + R(9, -50, 1.4, 4, '#ffffff', 'rx=".6" opacity=".5"');
    return G(x, y, 1, q);
  }
  function stove(x, y, space) {
    const k = see(space);
    let q = shadow(0, 1, 13, 2.4) + R(-10.4, -25, 20.8, 26, k.china[0], 'rx="2"') + R(-9.6, -24.4, 19.2, 24.6, '#fff8f4', 'rx="1.6"') + R(-10.8, -27, 21.6, 3, '#6d5f9c', 'rx="1.2"') + R(-10.8, -27, 21.6, 1.2, '#a396cc', 'rx=".6"');
    q += L('M-6 -21.4h.1M-2 -21.4h.1M2 -21.4h.1M6 -21.4h.1', k.accent, 2.4) + R(-8, -18, 16, 15, k.china[0], 'rx="2"') + R(-6.4, -14.6, 12.8, 9.4, '#e8743f', 'rx="1.6"') + R(-6.4, -10.4, 12.8, 5.2, '#ffcf86', 'rx="1.6"') + R(-6.4, -17, 12.8, 1.5, gold, 'rx=".7"');
    // Two pots, one of them steaming.
    q += R(0.4, -33, 9.4, 6.2, '#e07f70', 'rx="1.6"') + R(0.4, -33, 4, 6.2, '#ffc0a8', 'rx="1.6" opacity=".8"') + R(-0.6, -34, 11.4, 1.8, '#ffd0b8', 'rx=".9"') + C(5.1, -35, 1.1, gold) + E(-5, -28, 4.6, 1.2, '#4b3f78') + L('M-9 -28.2L-13.4 -29.4', '#8a5f4a', 1.4) + L('M3 -38q-2 -3 0 -5.4M7 -38q2 -3 0 -6', '#ffffff', 1.3, 'opacity=".75"');
    return G(x, y, 1, q);
  }
  function fridge(x, y, space) {
    const k = see(space);
    return G(x, y, 1, shadow(0, 1, 13, 2.4) + face(-10, -50, 20, 51, k.shell, 3) + L('M-9.4 -31.6H9.4', k.shell[0], 1.1) + R(5.4, -28, 1.6, 9, gold, 'rx=".8"') + R(5.4, -43, 1.6, 7, gold, 'rx=".8"') + R(-8.6, -48.4, 3, 47, '#ffffff', 'rx="1.5" opacity=".4"') + (space ? P(points(5, 4.4, 1.7, 0, -1.6, -40), '#fff0b0') : heart(-1.6, -40, 0.5, '#ff8fae')));
  }

  // ---- Beds and small things of her own ---------------------------------------------
  function smallBed(x, y, s, space) {
    const k = see(space);
    let q = shadow(0, 4, 38, 6, 0.26);
    if (space) q += P('M-36 -12C-46 -34 -36 -52 -20 -52C-30 -44 -30 -24 -22 -12Z', '#c9b06a') + P('M-35 -13C-44 -33 -35 -50 -22 -51C-34 -42 -33 -24 -26 -13Z', '#fff4c4') + P(points(5, 6, 2.2, 0, -15, -46), '#ffe08a');
    else q += P(petals(1, 34, 6.4, -0.5, -30, -12), '#ef7f6a') + P(petals(1, 38, 6.4, -0.16, -28, -12), '#f0a04f') + P(petals(1, 30, 5.6, 0.16, -25, -12), '#ef7f9a') + P(petals(1, 30, 2.6, -0.16, -28, -12), '#fff0b4') + P(petals(1, 26, 2.4, -0.5, -30, -12), '#ffd98a');
    // The basket and its mattress, a pillow and a folded quilt.
    q += E(0, -13, 35, 9, k.soft[0]) + E(0, -14.4, 33, 7.8, k.soft[1]) + (space ? C(-20, -20, 6, '#ffffff') + C(-13, -21, 5.4, '#ffffff') + C(-25, -17, 4.6, '#eaf0ff') + C(-17, -17, 5, '#ffffff') : E(-18, -19, 9.4, 5.4, k.soft[0]) + E(-18, -20, 9, 4.8, k.soft[1]));
    q += P('M2 -20Q18 -27 31 -17Q35 -12 30 -7Q14 -4 -1 -8Q2 -14 2 -20Z', k.quilt[0]) + P('M2 -20Q18 -27 31 -17Q32 -14 31 -12Q14 -16 0 -12Q2 -16 2 -20Z', k.quilt[1]) + L('M10 -22Q8 -14 8 -7M20 -22Q20 -14 19 -6.4', k.stripe, 1.8, 'opacity=".9"');
    q += P('M-37 -13Q-34 5 0 5T37 -13Q22 -4 0 -4T-37 -13Z', k.bed[0]) + P('M-37 -13Q-34 2 0 2T37 -13Q22 -5 0 -5T-37 -13Z', k.bed[1]);
    if (space) q += L('M-35 -11Q-20 -3 0 -3T35 -11', k.bed[2], 2) + [-24, -12, 0, 12, 24].map((u) => P(points(4, 2.8, 1, 0, u, n1(-1 - abs(u) * 0.16)), '#ffffff')).join('');
    else {
      let twigs = '';
      for (let i = 0; i < 11; i++) twigs += 'M' + (-33 + i * 6) + ' ' + n1(-9 + 8 * sin((i / 10) * PI)) + 'q4 ' + (i % 2 ? 5 : -5) + ' 10 ' + (i % 2 ? -1 : 2);
      q += L(twigs, k.bed[0], 2.4) + L(twigs, k.bed[2], 1.2);
    }
    return G(x, y, s, q);
  }
  function ownLamp(x, y, space, id) {
    const k = see(space);
    let q = light(0, -30, 32, id) + shadow(0, 1, 7, 1.8) + E(0, 0, 6.4, 1.8, k.trim[0]) + L('M0 -.6V-24', k.trim[1], 2);
    q += space ? C(0, -30, 7.4, '#e4e9ff') + C(-1.6, -31.6, 4.6, '#fffdf0') + C(3, -28, 1.5, '#c4cbf4') + C(-2, -26.4, 1.1, '#c4cbf4') + crescent(0, -30, 9.6, gold, 45, true) : P(points(8, 13, 2.6, 0.2, 0, -30), '#f0a94a') + C(0, -30, 7, '#ffc86a') + C(-1, -31, 5, '#fff3b8');
    return G(x, y, 1, q);
  }
  function ownTable(x, y, space) {
    const k = see(space);
    return G(x, y, 1, shadow(0, 1, 7, 1.8) + E(0, 0, 5.4, 1.5, k.bed[0]) + L('M0 0V-15', k.bed[1], 2.6) + E(0, -15, 8.6, 2.4, k.bed[0]) + E(0, -16, 8.6, 2.2, k.bed[2]) + R(-4, -21.6, 8, 5, space ? '#8f86ea' : '#e8806a', 'rx="1"') + R(-4.6, -22.4, 9.2, 1.4, honey, 'rx=".6"') + (space ? P(points(5, 4.4, 1.7, 0, 0, -26.6), '#fff3c0') : P('M0 -23Q-3 -26 0 -30Q3 -26 0 -23Z', '#ffd98a') + P(petals(1, 6, 2, -0.9, 0, -25) + petals(1, 6, 2, 0.9, 0, -25), '#ef7f6a')));
  }
  function ownRug(x, y, space) {
    const k = see(space);
    let q = E(0, 0, 32, 7.8, k.quilt[0]) + E(0, 0, 27.4, 6.4, k.stripe) + E(0, 0, 25, 5.8, space ? '#8493ee' : '#f7b27c');
    q += space ? '<g transform="scale(1 .42)">' + crescent(-2, 0, 11, '#fff3c0', 30) + '</g>' + P(points(5, 4, 1.6, 0, 13, -1.6, 0.5) + points(5, 3, 1.2, 0, 9, 3, 0.5) + points(5, 3, 1.2, 0, -17, -1, 0.5), '#ffffff') : P(petals(12, 20, 3.4, 0, 0, 0, 0.26), '#ffe7ae') + E(0, 0, 5, 1.6, '#ffc86a');
    return G(x, y, 1, q);
  }
  function ownDecor(x, y, space, id) {
    // It hangs from the ceiling: planets and stars, or feathers and suns.
    let q = light(0, 14, 24, id) + L('M0 -9V0', '#ffffff', 0.7, 'opacity=".7"') + E(0, 1, 12.6, 3, 'none', 'stroke="' + gold + '" stroke-width="1.6"') + E(0, 0.4, 12.6, 3, 'none', 'stroke="' + honey + '" stroke-width=".7"');
    [[-12, 9], [-6, 15], [0, 11], [6, 17], [12, 10]].forEach(([u, v], i) => {
      q += L('M' + u + ' 1V' + (v - 1), '#ffffff', 0.6, 'opacity=".7"');
      if (space) q += i % 2 ? P(points(5, 4.6, 1.8, 0, u, v + 3), '#fff0b0') : C(u, v + 2.6, 3.2, ['#ff9fdc', '#8fe8f7', '#ffc98f'][i / 2]) + C(u - 1, v + 1.6, 1.1, '#ffffff', 'opacity=".7"');
      else q += i % 2 ? P(points(8, 5, 1.4, 0, u, v + 3), '#ffd06a') + C(u, v + 3, 2, '#fff0b0') : P(petals(1, 12, 2.6, PI - 0.1, u, v - 1), ['#ef7f6a', '#f0a04f', '#ef7f9a'][i / 2]);
    });
    return G(x, y, 1, q);
  }
  function vanity(x, y, space) {
    const k = see(space);
    let q = shadow(0, 1, 18, 2.4) + L('M-13 -18Q-16 -9 -13 0M13 -18Q16 -9 13 0', k.bed[0], 2.8) + L('M-13.6 -18Q-16.6 -9 -13.6 -1M12.4 -18Q15.4 -9 12.4 -1', k.bed[2], 1.1) + face(-17, -23, 34, 6, k.bed, 1.8) + C(-8, -20, 0.9, honey) + C(8, -20, 0.9, honey) + L('M0 -22V-18', k.bed[0], 0.7);
    // The mirror and its frame of moons or petals.
    q += space ? crescent(0, -57, 4.4, '#fff0b0', 135) : P([-2, -1, 0, 1, 2].map((i) => petals(1, 9 - abs(i), 2.4, i * 0.42, i * 1.6, -51)).join(''), '#ef8a6a') + P([-1, 0, 1].map((i) => petals(1, 5, 1.2, i * 0.42, i * 1.6, -52)).join(''), '#ffe0a0');
    q += E(0, -39, 11.4, 14.8, gold) + E(0, -39, 10.2, 13.6, honey) + E(0, -39, 9, 12.3, space ? '#9fb4f8' : '#bcd0ea') + P('M-7 -34Q-7 -48 2 -50.6Q8 -49 8.4 -42Q0 -44 -7 -34Z', space ? '#e4f2ff' : '#fdf1e8', 'opacity=".9"') + C(-14, -38, 1.7, '#fff3cf') + C(14, -38, 1.7, '#fff3cf');
    // Comb, brush, a bow and a small hat to try on.
    q += R(-14, -25, 5, 1.6, k.cloth[2], 'rx=".6"') + L('M-13 -23.6v1M-11.6 -23.6v1M-10.2 -23.6v1', k.cloth[2], 0.6) + E(-5.6, -24.4, 2.4, 1.3, k.cloth[0]) + P('M4 -25.4L-.4 -28V-23ZM4 -25.4L8.4 -28V-23Z', '#f27f9f') + C(4, -25.4, 1.2, '#ffd3df') + E(12, -23.8, 3.8, 1, '#7a63cf') + R(10, -28, 4, 4.4, '#9c82e0', 'rx=".8"') + R(10, -25.6, 4, 1.1, honey);
    return G(x, y, 1, q);
  }

  // ---- Bathroom -------------------------------------------------------------------------
  function basin(x, y, space) {
    const k = see(space);
    let q = shadow(0, 1, 27, 2.6) + face(-25, -23, 50, 24, k.cabinet, 2) + [-16.6, 0, 16.6].map((u) => face(n1(u - 7), -18, 14, 16.6, k.cabinet, 1.4) + C(u + 4, -10, 0.9, honey)).join('') + R(-26.6, -25.6, 53.2, 3.2, k.top[0], 'rx="1.4"') + R(-26.6, -26.2, 53.2, 2.4, k.top[1], 'rx="1.2"');
    for (const u of [-13, 13]) q += E(u, -25.6, 7.6, 1.9, k.china[0]) + E(u, -25.4, 6, 1.2, mix(k.china[0], '#6f8fd0', 0.3)) + tap(u - 2.6, -26, 0.7);
    // A wide mirror with small lights, a cup with two brushes and the paste.
    q += E(0, -46, 24.6, 13, gold) + E(0, -46, 23.2, 11.8, honey) + E(0, -46, 21.8, 10.6, space ? '#b2c8fb' : '#c6dcf2') + P('M-19 -44Q-17 -54 -2 -56.4Q-12 -50 -12 -38Q-17 -40 -19 -44Z', '#ffffff', 'opacity=".75"') + L('M-6 -39L1 -52', '#ffffff', 1.6, 'opacity=".8"') + [-18, -9, 0, 9, 18].map((u) => C(u, n1(-59 + (u / 18) ** 2 * 4), 1.7, '#fff3cf')).join('');
    q += R(-24, -31.6, 4, 5.4, k.cloth[1], 'rx="1"') + L('M-23 -31.6L-24 -38', k.cloth[0], 1.2) + L('M-21 -31.6L-19.6 -37.4', k.cloth[2], 1.2) + L('M-24.2 -38.4v-1.6M-19.4 -37.8v-1.6', '#ffffff', 1.6) + P('M-3 -28.6h6l1.4 2h-7.4Z', '#8fd8e8');
    return G(x, y, 1, q);
  }
  function soap(x, y, space) {
    const k = see(space);
    return G(x, y, 1, E(-6, -26.4, 4, 1.4, k.china[1]) + E(-6, -27.6, 2.8, 1.5, '#f59fc4') + E(-6.6, -28.2, 1.3, 0.6, '#ffe3f0') + C(-8.6, -31, 1.3, '#ffffff', 'opacity=".8"') + C(-4, -32.4, 0.9, '#ffffff', 'opacity=".8"') + C(3, -40, 3.4, 'none', 'stroke="' + gold + '" stroke-width="1.1"') + R(-0.4, -38.4, 6.8, 16, k.cloth[0], 'rx="1.2"') + R(-0.4, -38.4, 2.8, 16, '#ffffff', 'rx="1.2" opacity=".45"') + R(-0.4, -26, 6.8, 1.4, '#ffffff', 'opacity=".8"'));
  }
  function bath(x, y, space) {
    const k = see(space);
    // Shower pipe, claw-foot tub, foam and the towel on its rail.
    let q = shadow(0, 3, 36, 4.4) + L('M-33 2V-48Q-33 -56 -26 -56T-19 -51', gold, 2.2) + L('M-33.4 1V-48Q-33.4 -55.6 -26 -55.6', honey, 0.9) + P('M-24 -48Q-19 -54 -14 -48Z', gold) + L('M-22 -45v2M-19 -45v3M-16 -45v2M-22.6 -39v2M-18.6 -38v2', '#a9e6ff', 1.2, 'opacity=".9"');
    q += L('M-21 -3Q-26 0 -23 3M21 -3Q26 0 23 3', gold, 3) + P('M-33 -21Q-31 -2 -18 -1H18Q31 -2 33 -21Z', k.china[0]) + P('M-33 -21Q-31 -4 -18 -3H18Q31 -4 33 -21Z', '#ffffff') + P('M-30 -19Q-28 -7 -18 -6H-6Q-20 -9 -22 -19Z', k.china[0], 'opacity=".4"') + E(0, -21, 34.6, 5.2, gold) + E(0, -21.6, 34, 5, '#ffffff') + E(0, -21, 30, 3.8, space ? '#a9dcff' : '#a9ecf2');
    q += [[-20, -23, 4.4], [-12, -25, 5], [-3, -24, 4.4], [6, -25.4, 4.8], [14, -23.6, 4], [21, -23, 3.2], [-7, -28, 3], [10, -29, 2.4]].map(([u, v, r]) => C(u, v, r, '#ffffff') + C(u - r * 0.3, v - r * 0.3, n1(r * 0.4), space ? '#d9e8ff' : '#e6f8ff')).join('') + C(-26, -32, 1.7, 'none', 'stroke="#ffffff" stroke-width=".8"') + C(16, -36, 2.2, 'none', 'stroke="#ffffff" stroke-width=".8"');
    q += L('M39 2V-30M35 -30H43', gold, 1.8) + R(35.6, -30, 7.4, 17, k.cloth[0], 'rx="1.4"') + R(35.6, -30, 3, 17, '#ffffff', 'rx="1.4" opacity=".45"') + R(35.6, -18, 7.4, 1.6, k.stripe);
    return G(x, y, 1, q);
  }
  function toilet(x, y, space) {
    const k = see(space);
    return G(x, y, 1, shadow(0, 1, 8, 1.8) + R(-7.4, -28, 14.8, 14, k.china[0], 'rx="2"') + R(-7.4, -28, 14.8, 11, '#ffffff', 'rx="2"') + R(-8.4, -29.6, 16.8, 2.8, k.top[0], 'rx="1.2"') + R(3, -24.4, 3.4, 1.4, gold, 'rx=".6"') + P('M-4 0Q-4 -5 -5 -8H5Q4 -5 4 0Z', k.china[0]) + P('M-8.4 -12Q-8 -5 -3 -4.4H3Q8 -5 8.4 -12Z', '#ffffff') + P('M2 -4.6Q8 -5 8.4 -12H4Q5 -7 2 -4.6Z', k.china[0], 'opacity=".7"') + E(0, -12.4, 8.8, 2.6, k.china[0]) + E(0, -13.2, 8.8, 2.6, mix(k.accent, '#ffffff', 0.45)) + (space ? P(points(5, 3, 1.2, 0, 0, -13.2, 0.5), '#fff0b0') : '<g transform="translate(0 -13.2) scale(.34 .18)">' + heart(0, 0, 1, '#ff8fae') + '</g>'));
  }
  function washer(x, y, space) {
    const k = see(space);
    return G(x, y, 1, shadow(0, 1, 13, 2.2) + R(-11, -26, 22, 27, k.china[0], 'rx="2.4"') + R(-10.2, -25.4, 20.4, 25.2, '#fffafc', 'rx="2"') + R(-9.4, -24.6, 18.8, 4.6, mix(k.accent, '#ffffff', 0.3), 'rx="1.4"') + C(-6.4, -22.3, 1.2, '#ffd86f') + C(-2.8, -22.3, 1.2, '#7fe0b8') + R(2, -23.2, 5.6, 1.8, '#ffffff', 'rx=".8"') + C(0, -10.6, 8.2, k.china[0]) + C(0, -10.6, 6.6, '#8fa6e0') + C(-2.6, -9, 2.8, k.cloth[0]) + C(2.4, -8.4, 2.7, k.cloth[1]) + C(0.4, -13, 2.6, k.cloth[2]) + C(-3, -14, 1, '#ffffff') + C(3.6, -13.4, 0.8, '#ffffff') + L('M-4.6 -14.6Q-2 -17 1 -16.6', '#ffffff', 1.1, 'opacity=".8"') + P('M-8 -32.6H8L6.6 -26H-6.6Z', '#b97a55') + L('M-7.6 -30.6H7.6M-7 -28.4H7', '#e8bb8c', 1.2) + C(-4, -33, 2.8, k.cloth[0]) + C(1, -34, 3, k.cloth[2]) + C(5, -32.8, 2.4, k.cloth[1]));
  }

  // ---- Finishing touches at the last stage --------------------------------------------------
  function gallery(x, y, space) {
    const k = see(space);
    // Two friends in the large frame, two flowers beside them.
    let q = R(-17, -13, 34, 26, gold, 'rx="2"') + R(-15.8, -11.8, 31.6, 23.6, honey, 'rx="1.4"') + R(-13.6, -9.6, 27.2, 19.2, space ? '#b9a4f4' : '#a9c6f2') + P('M-13.6 9.6V3Q0 -3 13.6 3V9.6Z', space ? '#ffd0ec' : '#ffe3c0');
    q += space ? E(-5.4, 5.4, 4, 4.4, '#a9a4f2') + C(-5.4, -0.6, 3.6, '#a9a4f2') + P('M-8.6 -2.4L-8.4 -7L-5.8 -4ZM-2.2 -2.4L-2.4 -7L-5 -4Z', '#8f88e8') + E(5.4, 5.4, 3.8, 4.4, '#e8efff') + C(5.4, -0.4, 3.5, '#e8efff') + E(3.8, -6.4, 1.2, 4, '#c3cffb') + E(7, -6.4, 1.2, 4, '#c3cffb') : E(-5.4, 5.4, 4, 4.4, '#f78fc4') + C(-5.4, -0.6, 3.6, '#f78fc4') + L('M-7.4 -4L-8.6 -7.4M-3.4 -4L-2.2 -7.4', '#fff0b4', 1.3) + E(5.4, 5.4, 3.8, 4.4, '#ffb76c') + C(5.4, -0.4, 3.5, '#ffb76c') + P(petals(3, 0, 0) + petals(1, 5.4, 1.2, -0.5, 5, -3) + petals(1, 6.6, 1.3, 0, 5.4, -3) + petals(1, 5.4, 1.2, 0.5, 5.8, -3), '#ef7f6a') + P('M4.6 .4L5.4 2L6.2 .4Z', '#ee8a2b');
    q += L('M-6.8 -.8h.1M-4 -.8h.1M4.2 -.8h.1M6.8 -.8h.1', '#3a2a68', 1.3) + heart(0, -6.4, 0.34, '#ff6f8f');
    for (const [v, c] of [[-6.6, k.cloth[0]], [6.6, k.cloth[2]]]) q += R(20, v - 5.6, 11.6, 11.2, gold, 'rx="1.2"') + R(21.4, v - 4.2, 8.8, 8.4, '#fff8ee') + P(petals(5, 3.6, 1.7, 0, 25.8, v), c) + C(25.8, v, 1.1, '#ffe08a');
    return G(x, y, 1, q);
  }
  function instrument(x, y, space, id) {
    const k = see(space);
    let q = E(0, 1, 23, 5, k.quilt[0]) + E(0, 1, 19.6, 4, k.stripe) + E(0, 1, 17.6, 3.5, mix(k.quilt[1], '#ffffff', 0.2)) + light(0, -18, 24, id);
    if (space) {
      q += L('M-13 0V-15M13 0V-15', k.trim[1], 2) + E(-13, 0, 4, 1.2, k.trim[0]) + E(13, 0, 4, 1.2, k.trim[0]) + P('M-15 -14C-13 -32 13 -32 15 -14C11 -26 -11 -26 -15 -14Z', '#e0b45e') + P('M-15 -14C-12 -30 12 -30 15 -14C11 -27.4 -11 -27.4 -15 -14Z', '#fff4c4');
      for (let i = 0; i < 6; i++) {
        const u = -9 + i * 3.6,
          top = -22.4 - 2.4 * Math.sqrt(1 - (u / 11) ** 2),
          h = 14 - i * 1.4;
        q += L('M' + n1(u) + ' ' + n1(top) + 'v' + n1(h), ['#8fe8f7', '#ff9fdc', '#ffe08a'][i % 3], 1.5) + P(points(5, 2.4, 0.9, 0, u, top + h + 1.6), '#fff0b0');
      }
    } else q += R(-9, -3, 15, 3.6, k.bed[1], 'rx="1.2"') + L('M-9 -2Q-13 -20 -11 -34Q-6 -40 0 -36T12 -35Q2 -14 -8 -3', '#b97838', 4.2) + L('M-9 -2Q-13 -20 -11 -34Q-6 -40 0 -36T12 -35Q2 -14 -8 -3', '#ffdb86', 2.4) + L('M-8 -6V-35M-5 -9V-36M-2 -13V-35M1 -17V-34M4 -21V-33.4M7 -26V-34', '#fffbe6', 0.8) + P(petals(1, 9, 2.4, -1.1, -11, -34) + petals(1, 8, 2.2, -1.6, -11, -33), '#ef8a6a');
    return G(x, y, 1, q);
  }
  function plant(x, y, s, space, bloomed) {
    const k = see(space);
    let leaves = '',
      veins = '';
    for (const [a, l] of [[-1.05, 17], [1.05, 17], [-0.66, 23], [0.66, 23], [-0.28, 27], [0.3, 27], [0, 29]]) {
      leaves += petals(1, l, 4, a, 0, -9);
      veins += 'M0 -9L' + n1(sin(a) * l * 0.8) + ' ' + n1(-9 - cos(a) * l * 0.8);
    }
    return G(x, y, s, shadow(0, 1, 9, 2.2) + P(leaves, '#4aa583') + P([[-0.66, 20], [0.3, 23], [0, 24]].map(([a, l]) => petals(1, l, 2, a, -0.6, -9.4)).join(''), '#9fe09a') + L(veins, '#d6f5b0', 0.7, 'opacity=".7"') + P('M-8 -10H8L5.6 0H-5.6Z', k.pot[0]) + P('M-8 -10H2L1 0H-5.6Z', k.pot[1]) + R(-9, -12, 18, 3.4, k.pot[1], 'rx="1.5"') + (bloomed ? P(petals(6, 6, 2.6, 0.2, 5, -30), space ? '#8fe8f7' : '#ff7fa8') + C(5, -30, 1.8, '#ffe08a') : ''));
  }
  const basket = (x, y, space) => G(x, y, 1, L('M-6 0L0 -9L6 0', '#ffffff', 0.7, 'opacity=".8"') + P([[-2.2, 11], [-1.7, 13], [1.7, 13], [2.2, 11], [-2.7, 9], [2.7, 9], [3.1, 10]].map(([a, l]) => petals(1, l, 2.4, a, 0, 2)).join(''), '#4aa583') + P([[-1.9, 10], [2, 10], [2.9, 8]].map(([a, l]) => petals(1, l, 1.4, a, 0, 2)).join(''), '#a5e39a') + P('M-7 0H7Q6 6 0 6T-7 0Z', see(space).pot[1]));
  function lights(x, y, w, id) {
    // A string of small lamps under the ceiling.
    const n = Math.round(w / 16);
    let wire = 'M' + x + ' ' + y,
      bulbs = '';
    for (let i = 0; i < n; i++) wire += 'q' + n1(w / n / 2) + ' 7 ' + n1(w / n) + ' 0';
    for (let i = 0; i < n; i++) {
      const u = x + (w * (i + 0.5)) / n;
      bulbs += (i % 2 ? '' : light(u, y + 5.6, 8, id)) + C(u, y + 5.4, 1.9, ['#fff0b0', '#ffc2d8', '#bdf1ff'][i % 3]);
    }
    return L(wire, '#d9974f', 0.7, 'opacity=".8"') + bulbs;
  }
  function chandelier(x, y, space, id) {
    let q = light(0, 9, 34, id) + L('M0 -10V4', gold, 1.2) + E(0, 6, 14, 3.4, 'none', 'stroke="' + gold + '" stroke-width="1.8"') + E(0, 5.4, 14, 3.4, 'none', 'stroke="' + honey + '" stroke-width=".8"') + L('M-14 6L0 -3L14 6', honey, 0.7);
    for (const u of [-14, -7, 0, 7, 14]) q += R(u - 1, n1(1 + 3 * sin(((u + 14) / 28) * PI)), 2, 4.6, space ? '#cfe4ff' : '#fff6e6', 'rx=".8"') + P('M' + u + ' ' + n1(1 + 3 * sin(((u + 14) / 28) * PI)) + 'q-2.2 -2.4 0 -5.6q2.2 3.2 0 5.6Z', '#ffe08a') + C(u, 11, 1.1, '#bdf1ff');
    return G(x, y, 1, q);
  }

  // ---- The storey on top ------------------------------------------------------------------------
  // Local to the storey: x runs from 0 to 258, the wall ends at 77, the floor at 107.
  const split = 118,
    top = -314;
  function topStorey(own, space, id) {
    const k = see(space),
      w = 258,
      h = 107;
    let q = '<defs>' + lin('den', id, k.wall) + lin('denfloor', id, k.floor) + '</defs>';
    // Tiles, one band of colour, a chequered floor.
    q += R(0, 0, split, 77, k.tile[0]) + R(0, 0, split, 30, mix(k.tile[1], k.tile[0], 0.55));
    let grid = '';
    for (let i = 1; i < 10; i++) grid += 'M' + n1((split * i) / 10) + ' 36V74';
    for (const v of [48, 61]) grid += 'M0 ' + v + 'H' + split;
    q += L(grid, k.tile[1], 0.9) + R(0, 31, split, 4.6, k.accent) + L([...Array(9)].map((_, i) => 'M' + (7 + i * 13) + ' 33.3h.1').join(''), '#ffffff', 2) + R(0, 73, split, 4, k.china[0], 'opacity=".7"') + R(0, 77, split, h - 77, k.tile[0]);
    let floor = '';
    for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) if ((r + c) % 2 === 0) floor += 'M' + n1(c * 13.11) + ' ' + (77 + r * 6) + 'h13.1v6h-13.1Z';
    q += P(floor, mix(k.accent, k.tile[0], 0.45)) + G(82, space ? 23 : 19, 0.44, C(0, 0, 22, k.china[0]) + C(0, 0, 18.4, space ? '#6d5bc4' : '#a9c6f2') + P('M-18 4Q0 -4 18 4A18.4 18.4 0 0 1 -18 4Z', space ? '#b48ae0' : '#ffe0c0') + L('M0 -18V18M-18 0H18', k.china[0], 3));
    // Her room, or the room that is being prepared.
    if (own) {
      let r = R(split, 0, w - split, 77, url('den', id)) + R(split, 77, w - split, h - 77, url('denfloor', id));
      let motif = '';
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 9; c++) {
          const u = split + 9 + c * 16 + (r % 2) * 8,
            v = 12 + r * 13;
          if (u > w - 5) continue;
          const z = 2.6 + ((r + c) % 2) * 1.1;
          motif += space ? points(5, z, n1(z * 0.42), 0, u, v + 5) : petals(1, 6, 1.6, 0.3, u, v + 3);
        }
      r += P(motif, k.motif, 'opacity="' + (space ? 0.85 : 0.7) + '"') + R(split, 50, w - split, 27, k.panel[0]) + [...Array(6)].map((_, i) => R(n1(split + 3 + i * 23), 54, 20, 18, k.panel[1], 'rx="1.6"')).join('') + R(split, 48.6, w - split, 2.6, k.trim[1]) + R(split, 73.6, w - split, 3.6, k.trim[0]) + R(split, 73.6, w - split, 1.2, k.trim[1], 'opacity=".8"');
      let planks = '';
      if (space) for (let i = 1; i < 9; i++) planks += 'M' + n1(split + i * 15.6) + ' 77L' + n1(split + 70 + (i * 15.6 - 70) * 1.12) + ' ' + h;
      else for (let r = 0; r < 5; r++) planks += 'M' + split + ' ' + n1(81 + r * 5.4) + 'H' + w + 'M' + (split + 24 + (r % 2) * 30) + ' ' + n1(81 + r * 5.4) + 'v5.4M' + (split + 84 + (r % 2) * 30) + ' ' + n1(81 + r * 5.4) + 'v5.4';
      r += L(planks, space ? '#9fd8f8' : '#8a4433', 0.9, 'opacity=".5"');
      // A crescent of moonlight or a rising sun in her window.
      r += space ? C(184, 29, 26, url('halo', id), 'opacity=".7"') + C(184, 29, 15, k.trim[1]) + C(184, 29, 12.4, '#2a2470') + crescent(183.4, 29.4, 7.4, '#fff6cf', 45) + L('M190 23h.1M191 35h.1M177 22h.1', '#ffffff', 1.7) : C(184, 28, 28, url('halo', id), 'opacity=".7"') + P('M168 42V26Q169 8 184 7Q199 8 200 26V42Z', k.trim[0]) + P('M170.4 41V26Q171 10 184 9.4Q197 10 197.6 26V41Z', '#ffd694') + P(points(12, 12, 2.4, 0, 184, 32), '#fffbe0') + C(184, 32, 6, '#fff6c8') + P('M170.4 41V37Q178 32 184 37T197.6 35V41Z', '#e58a5f');
      // A garland along the ceiling.
      for (let i = 0; i < 8; i++) r += space ? P(points(5, 3.8, 1.5, 0, split + 10 + i * 17.4, n1(20 - abs(i - 0.6) * 1.6 + (i % 3) * 1.6)), ['#fff0b0', '#bfeaff', '#ffc9f0'][i % 3]) : P(petals(1, 10, 2.6, PI, split + 10 + i * 17.4, 4 + (i % 3) * 1.4), ['#ef7f6a', '#f0a04f', '#ef7f9a'][i % 3]);
      q += item('ownRoom', r);
    } else {
      const t = kit.tones[space ? 'u' : 's'];
      q += R(split, 0, w - split, 77, url('wall', id)) + R(split, 54, w - split, 2.4, t.trim) + R(split, 73, w - split, 4, t.trim) + R(split, 77, w - split, h - 77, url('floor', id));
      // Rolled paper, a ladder, paint pots and a parcel promise what comes next.
      q += '<g transform="rotate(-5 136 60)">' + R(131, 40, 5, 42, k.panel[1], 'rx="2.4"') + '</g>' + '<g transform="rotate(6 146 60)">' + R(143, 42, 5, 40, k.wall[0], 'rx="2.4"') + '</g>' + L('M196 84L202 26M210 84L216 26M198 72h13M199 60h13M200.6 48h13M202 36h13', '#c98d62', 2.4) + [0, 1, 2].map((i) => R(158 + i * 11, 84 + (i % 2) * 5, 8, 8, '#e4deee', 'rx="1"') + E(162 + i * 11, 84 + (i % 2) * 5, 4, 1.3, k.cloth[i])).join('') + R(222, 74, 24, 19, '#dcb083') + P('M222 74L226 69H250L246 74ZM246 74L250 69V88L246 93Z', '#f0cda4') + R(232, 74, 4, 19, k.cloth[0], 'opacity=".8"');
    }
    q += R(0, 0, w, 5, mix(k.trim[1], '#ffffff', 0.4)) + R(0, 5, w, 3.4, '#6a4470', 'opacity=".13"');
    // The wall between them, with a doorway towards the viewer.
    q += R(split - 3, 0, 6, h - 2, k.trim[0]) + R(split - 3, 0, 2.4, h - 2, k.trim[1]);
    q += own ? P('M' + (split + 3) + ' 50H' + (split + 14) + 'Q' + (split + 12) + ' 64 ' + (split + 5) + ' 72Q' + (split + 9) + ' 80 ' + (split + 8) + ' 92H' + (split + 3) + 'Z', k.quilt[1]) + P('M' + (split + 3) + ' 50H' + (split + 7) + 'Q' + (split + 7) + ' 62 ' + (split + 4) + ' 72Q' + (split + 5) + ' 82 ' + (split + 4) + ' 92H' + (split + 3) + 'Z', k.quilt[0]) + L('M' + (split + 2) + ' 72h4.4', honey, 2) + L('M' + (split + 1) + ' 50H' + (split + 16), honey, 1.8) + (space ? crescent(split, 40, 4.6, '#fff0b0', 45) : P(points(8, 6, 1.6, 0, split, 41), '#ffcf6a') + C(split, 41, 2.6, '#fff0b0')) : '';
    return G(-24, top, 1, q + R(0, 9, 7, h - 9, '#6a4470', 'opacity=".08"') + R(w - 7, 9, 7, h - 9, '#6a4470', 'opacity=".1"'));
  }
  // The new storey rests on brackets and carries the old roof, a little wider.
  function crownTop(space, id) {
    const t = top;
    if (space) {
      let q = R(-28, -211, 266, 7, '#8f86ea', 'rx="3.5"') + R(-28, -211, 266, 3, '#e6e0ff', 'rx="1.5"') + R(-10, -206.6, 230, 2, '#8ff2ff', 'rx="1"');
      for (const x of [-31, 234]) q += R(x, t - 4, 7, 116, '#d5d3fa', 'rx="3"') + R(x + 1, t - 4, 2.4, 116, '#ffffff', 'rx="1.2" opacity=".8"');
      for (let i = 0; i < 8; i++) q += light(1 + i * 30, -202, 9, id) + C(1 + i * 30, -202, 2, i % 2 ? '#ffe39a' : '#c9fbff');
      return q + '<g transform="translate(105 ' + t + ') scale(1.2286 1.06) translate(-105 ' + -t + ')">' + saucer(t, id) + '</g>';
    }
    let q = R(-28, -211, 266, 6, '#dcd6ea', 'rx="2"') + R(-28, -207, 266, 2, '#9b96be');
    for (let i = 0; i < 9; i++) q += P('M' + (-8 + i * 26) + ' -205h12l-6 8Z', '#c3bdd8');
    for (const x of [-39, 233]) q += R(x, t + 1, 16, 116, url('frame', id)) + P('M' + (x - 1.4) + ' ' + (t + 114) + 'h18.8l-9.4 22Z', '#a9a3c8') + P('M' + (x - 1.4) + ' ' + (t + 114) + 'h9l.4 22Z', '#dcd6ea') + R(x + 6, t + 30, 4, 11, '#ffd06a', 'rx="2"') + R(x + 6, t + 74, 4, 11, '#ffd06a', 'rx="2"') + L([20, 34, 48, 62, 76, 90, 104].map((v) => 'M' + x + ' ' + (t + v) + 'h16').join(''), '#8a84b4', 0.8, 'opacity=".5"');
    return q + '<g transform="translate(105 ' + t + ') scale(1.2286 1.06) translate(-105 ' + -t + ')">' + gables(t, id) + '</g>';
  }

  // The whole home at (60, 281). Everything up to English 10 is drawn by the
  // same calls, at the same places and in the same order as in worlds.js.
  function home(level, space, id) {
    if (!level) return '';
    const upper = level >= 7,
      tall = level >= 15,
      own = level >= 16,
      done = level >= 20,
      roof = upper ? -207 : -101;
    let q = E(105, 15, 136, 9, '#2a2052', 'opacity=".26"') + item('room', room(0, -101, 210, 110, space, id));
    if (upper) q += item('upper', room(0, -208, 210, 107, space, id) + R(0, -102, 210, 5, space ? '#e6e0ff' : '#dcd6ea') + R(0, -98.4, 210, 1.6, '#6a4470', 'opacity=".25"'));
    if (level >= 9) q += item('windowLow', windowArt(155, -69, 0.75, space)) + item('windowHigh', windowArt(153, -176, 0.72, space));
    if (level >= 10) q += item('pictureLow', wallArt(46, -75, 0.75, space)) + item('pictureHigh', wallArt(65, -177, 0.72, space));
    if (level >= 12) q += item('kitchen', kitchen(114, -21, space));
    if (level >= 13) q += item('stove', stove(139, -21, space));
    if (level >= 14) q += item('fridge', fridge(90, -21, space));
    if (done) q += item('gallery', gallery(98, -181, space));
    q += item('rug', rug(108, -6, 0.74, space ? '#f3a6d6' : '#f2d08c'));
    if (level >= 2) q += item('bed', bed(upper ? 55 : 43, upper ? -118 : -14, 0.8, space));
    if (level >= 3) q += item('lamp', lamp(upper ? 115 : 92, upper ? -119 : -13, 0.61, id));
    if (level >= 4) q += item('sofa', sofa(upper ? 52 : 153, -18, 0.78, space ? '#a9a3f2' : '#6fc4a8'));
    if (level >= 5) q += item('table', table(upper ? 117 : 116, -2, 0.63, space ? '#c9c4f6' : '#d9a070'));
    if (level >= 6) q += item('chair', chair(upper ? 173 : 63, -14, 0.63, space ? '#e09ae0' : '#f0997c'));
    if (level >= 7) q += item('dresser', dresser(158, -116, 0.72, space));
    if (level >= 8) q += item('shelf', shelf(188, -116, 0.67, space));
    if (level >= 10) q += item('lampLow', lamp(15, -7, 0.63, id));
    if (level >= 11 && !own) q += item('smallBed', smallBed(140, -106, 0.72, space));
    if (done) q += item('instrument', instrument(146, -107, space, id)) + item('plants', plant(10, -106, 0.8, space, true) + basket(192, -192, space) + plant(199, -8, 0.8, space) + basket(18, -86, space)) + item('homeGlow', lights(5, -95, 200, id) + lights(5, -202, 200, id) + chandelier(108, -84, space, id));
    if (tall) {
      const at = (id_, u, v, art, ...more) => item(id_, art(n1(u - 24), top + v, ...more));
      q += item('bathroom', topStorey(own, space, id)) + at('basin', 38, 81, basin, space) + at('soap', 67, 81, soap, space);
      if (level >= 19) q += at('toilet', 84, 83, toilet, space) + at('washer', 104, 83, washer, space);
      if (own) {
        q += at('ownRug', 203, 95, ownRug, space) + item('smallBed', smallBed(136, top + 90, 0.68, space)) + at('ownDecor', 141, space ? 23 : 18, ownDecor, space, id) + at('ownTable', 199, 84, ownTable, space);
        if (level >= 17) q += at('vanity', 224, 82, vanity, space);
        q += at('ownLamp', 243, 98, ownLamp, space, id);
      }
      if (level >= 18) q += at('bath', 38, 99, bath, space);
      if (done) q += item('plants', plant(88, top + 103, 0.46, space)) + item('homeGlow', lights(-19, top + (space ? 12 : 8), 108, id));
    }
    if (space) {
      q += item('saucer', pylons(roof) + (tall ? crownTop(space, id) : saucer(roof, id)) + R(-20, 11, 250, 8, '#8f86ea', 'rx="4"') + R(-20, 11, 250, 3.4, '#e6e0ff', 'rx="1.7"') + R(58, 15, 49, 2.6, '#8ff2ff', 'rx="1.3"'));
      const r = tall ? top - 3 : roof;
      if (level >= 10) q += item('beacon', R(156, 15, 39, 2.6, '#8ff2ff', 'rx="1.3"') + L('M105 ' + (r - 54) + 'v-6', '#e6e0ff', 2.4) + C(105, r - 62, 15, url('lamp', id)) + C(105, r - 62, 3.8, '#f6da97') + C(104, r - 63, 1.5, '#fffbe6'));
    } else {
      q += item('castle', towers(roof, id) + (tall ? crownTop(space, id) : gables(roof, id)) + R(-8, 9, 226, 5, '#dcd6ea', 'rx="2"') + R(74, 12, 62, 5, '#ece6f6', 'rx="2"'));
      if (level >= 10) q += item('flags', tall ? pathFlag(105, top - 60) + pathFlag(180, top - 58) : pathFlag(105, roof - 56) + pathFlag(166, roof - 55));
    }
    return G(60, 281, 1, q);
  }
  return { home, kitchen, stove, fridge, smallBed, ownLamp, ownTable, ownRug, ownDecor, vanity, basin, soap, bath, toilet, washer, gallery, instrument, plant, basket, lights, chandelier };
}
