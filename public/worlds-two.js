// The storybook pictures of the second chapter, stages 11-20 of any subject.
// They are drawn from a little further away than the first chapter: the island
// has more land behind and in front, a second friend, a taller home and the
// adventure garden. Whatever an earlier stage unlocked is drawn by the same
// calls at the same places, so nothing is ever lost.
//
// Every unlock is wrapped in <g data-item="id"> with the id of the game's
// catalog; the tests compare these ids with the inventory of the game.
import { renderWorld as firstChapter } from './worlds.js?v=5';
import { CHAPTER_ONE_STAGES, visualStages } from './progression.js?v=3';
import { friends } from './worlds-two-friends.js?v=1';
import { grove } from './worlds-two-garden.js?v=1';
import { house } from './worlds-two-home.js?v=1';

const item = (id, art) => (art ? '<g data-item="' + id + '">' + art + '</g>' : '');
let tools;
const ready = (kit) => (tools ??= { ...friends(kit, item), garden: grove(kit), home: house(kit, grove(kit), item).home });

// Boulders with moss or crystals, on ground that nothing else will ever need.
function boulders(kit, space) {
  const { G, P, E, prism, tones } = kit,
    k = tones[space ? 'u' : 's'],
    [a, b] = k.stone;
  const rock = (x, y, s, turn) =>
    G(x, y, turn < 0 ? '-' + s + ' ' + s : s, E(0, 3, 30, 7, '#2a2052', 'opacity=".2"') + P('M-24 4L-20 -12L-6 -20L8 -17L16 4Z', b) + P('M8 -17L16 4H-2L-4 -8Z', a, 'opacity=".75"') + P('M12 4L15 -7L25 -9L31 4Z', b) + P('M25 -9L31 4H22Z', a, 'opacity=".75"') + (space ? prism(-14, 5, 3.4, 18, -5, '#8fdcf5') + prism(20, 5, 3, 14, 4, '#ffb1ec') : E(-9, -17, 11, 4.6, '#5cb088') + E(-11, -18.6, 8, 3, '#a5e39a') + E(-24, 1, 7, 5.6, '#5cb088') + E(-25.4, -0.6, 5, 3.6, '#a5e39a')));
  return rock(72, 346, 0.62, -1) + rock(332, 390, 0.5, 1);
}

// The land grows by half when the second egg has hatched. Both pictures use the
// higher viewpoint, so the two depths keep the true proportion.
const depths = { narrow: [68, 72], wide: [104, 108] };
const land = {};
function ground(kit, space, wide) {
  const { dice, backdrop, island } = kit,
    key = (space ? 'u' : 's') + wide;
  return (land[key] ??= {
    sky: backdrop(space, dice(space ? 41 : 23), [392, 66]),
    turf: island(space, dice(space ? 17 : 29), depths[wide ? 'wide' : 'narrow']),
  });
}

function scene(kit, student, given) {
  const stages = visualStages(given),
    { math, english, reading } = stages;
  if (Math.max(math, english, reading) <= CHAPTER_ONE_STAGES) return '';
  const { n1, C, E, P, R, L, G, url, sparkle, tones, defs, cloud, edge, flower, mushrooms, gems, arch, treeNew, pondNew, sproutFirst, butterfly, road, creature, layer } = kit,
    { phoenix, rabbit, garden, home } = ready(kit),
    space = student !== 'advanced',
    id = (space ? 'u' : 's') + '-' + math + '-' + english + '-' + reading,
    wide = math >= 12,
    tall = english >= 15,
    k = tones[space ? 'u' : 's'],
    first = Math.min(CHAPTER_ONE_STAGES, math);
  // The frame: 684 wide, with more sky when the home has a third storey.
  const box = tall ? [-22, -112, 684, 556] : [-22, -14, 684, 458],
    { sky, turf } = ground(kit, space, wide),
    lift = tall ? 50 : 14;
  let q = defs(id, space) + R(...box, url('sky', id)) + R(-22, 330, 684, 114, [].concat(k.sea.at(-1))[0]);
  if (tall) for (let i = 0; i < 26; i++) q += i % 5 ? L('M' + n1(-14 + ((i * 131) % 668)) + ' ' + n1(-104 + ((i * 47) % 96)) + 'h.1', i % 3 ? '#ffffff' : '#ffe2a6', 1.5, 'opacity=".75"') : sparkle(n1(-10 + ((i * 131) % 660)), n1(-100 + ((i * 47) % 92)), 0.46, '#ffffff');
  q += '<g transform="translate(-32 ' + (-14 - lift) + ') scale(1.1)">' + item(space ? 'sky orbit' : 'sky peaks', sky.split('~').join(id)) + '</g>' + [[20, 398, 170], [150, 424, 230], [330, 436, 250], [520, 426, 240], [640, 392, 180]].map(([x, y, w]) => cloud(id, x, y, w, 0.75)).join('');
  q += item(wide ? 'island wideLand' : 'island', turf.split('~').join(id) + (wide ? boulders(kit, space) : ''));

  // ---- The garden, from the far shore to the near one -------------------------------
  const r = reading,
    g = garden;
  let back = '',
    front = '';
  // Before the island has grown, each new feature brings a small terrace of its own.
  const terrace = (x, y, w, h) => (wide ? '' : P('M' + (x - w) + ' ' + y + 'L' + n1(x - w * 0.7) + ' ' + (y + h * 0.9) + 'L' + n1(x - w * 0.2) + ' ' + n1(y + h * 1.5) + 'L' + n1(x + w * 0.3) + ' ' + n1(y + h * 1.25) + 'L' + n1(x + w * 0.8) + ' ' + n1(y + h * 0.8) + 'L' + (x + w) + ' ' + y + 'Z', k.cliff[1]) + P('M' + n1(x - w * 0.2) + ' ' + n1(y + h * 1.5) + 'L' + n1(x + w * 0.3) + ' ' + n1(y + h * 1.25) + 'L' + n1(x + w * 0.8) + ' ' + n1(y + h * 0.8) + 'L' + (x + w) + ' ' + y + 'H' + x + 'Z', k.cliff[2]) + E(x, y + 2, n1(w * 1.02), n1(w * 0.3), k.rim) + E(x, y - 1, w, n1(w * 0.28), k.cap) + E(x - w * 0.1, y - 2.4, n1(w * 0.8), n1(w * 0.19), k.ground[1][0], 'opacity=".75"'));
  if (r >= 17) back += item('swing', terrace(338, 214, 44, 20) + g.swing(338, 212, 0.86, space, id));
  if (r >= 20) back += item('pavilion', terrace(440, 208, 58, 24) + g.pavilionBack(440, 206, 0.86, space, id)) + item('fountain', g.fountain(440, 208, 0.86, space, id)) + item('pavilion', g.pavilionFront(440, 206, 0.86, space, id));
  if (r >= 18) back += item('lookout', terrace(552, 214, 50, 22) + g.lookout(552, 208, 0.86, space));
  if (r >= 13) back += item('wonderTree', terrace(611, 244, 40, 18) + g.wonderTree(608, 246, 0.74, space, id));
  // Three firs, or the trees of three seasons.
  if (r >= 10) back += item('firBack' + (r >= 13 ? ' seasons' : ''), r >= 13 ? g.frostTree(496, 246, 0.6, space) : treeNew(496, 246, 0.62, space));
  if (r >= 9) back += item('firWest' + (r >= 13 ? ' seasons' : ''), r >= 13 ? g.mapleTree(302, 262, 0.72, space) : treeNew(300, 266, 0.56, space));
  if (r >= 5) back += item('firEast' + (r >= 13 ? ' seasons' : ''), r >= 13 ? g.blossomTree(613, 282, 0.62, space) : treeNew(605, 278, 0.6, space));
  if (r >= 8) back += item('arch', arch(572, 287, 0.8, space));
  if (r >= 9) back += item('butterfly', G(560, 250, 0.8, butterfly(0, 0, space)));
  if (r >= 16) back += item('gate', g.gate(space ? 12 : 628, 286, 0.72, space, id));
  if (r >= 10) back += item('glints', sparkle(572, 160, 0.72) + sparkle(510, 145, 0.56));

  if (r === 1) front += item('sprout', sproutFirst(539, 307, space));
  if (r >= 2) front += item('bloom', flower(539, 303, 0.8, space ? '#e9acd4' : '#efd187'));
  if (r >= 3) front += item('rose', flower(486, 322, 0.78, '#e8a9c2')) + item('violet', flower(508, 313, 0.6, '#b6a0dd'));
  if (r >= 4) front += item('mushrooms', mushrooms(426, 328, space));
  if (r >= 6) front += item('crystals', gems(609, 305, 0.56, space ? '#91dcd6' : '#9abbdc'));
  if (r >= 10) {
    for (let i = 0; i < 7; i++) front += item('border' + i, flower(35 + i * 48, n1(edge(35 + i * 48) - 6 - (i % 2) * 5), 0.66, ['#e9b1c8', '#f2d49e', '#c2b0e9', '#c3e0d2'][i % 4], i % 2 ? 'tulip' : 'daisy'));
    front += item('geodes', gems(299, 331, 0.42, '#d0b9df'));
  }
  if (r >= 15) front += item('grotto', terrace(594, 362, 44, 20) + g.grotto(594, 356, 0.76, space, id));
  if (r >= 14) front += terrace(478, 366, 78, 24) + item('falls', g.falls(space, 500, 386, wide ? 44 : 40)) + item('pond lagoon', g.lagoon(478, 364, 0.86, space, id)) + item('raft', g.raft(462, 361, 0.6, space));
  else {
    if (r >= 10) front += item('falls', g.falls(space, 552, wide ? 366 : 345, wide ? 62 : 56));
    if (r >= 7) front += item('pond', pondNew(546, wide ? 346 : 330, 0.6, space));
  }
  if (r >= 10) front += item('tall', flower(r >= 14 ? 540 : 590, r >= 14 ? 334 : 326, 0.92, space ? '#dda2fa' : '#ffd5a8', 'star')) + item('glints', sparkle(609, 268, 0.9) + sparkle(622, 284, 0.6));
  if (r >= 12) front += item('raisedBed', terrace(146, 362, 56, 20) + g.raisedBed(146, 356, 0.8, space));
  if (r >= 19) front += item('fireflies', terrace(250, 376, 48, 20) + g.fireflies(250, 372, 0.86, space, id));

  // ---- The friends -------------------------------------------------------------------
  const place = (x, y, s, art) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + art + '</g>',
    one = creature(space, first, id),
    next = math >= 11 ? (space ? rabbit : phoenix)(math, id) : '';
  const character = math >= 11 ? place(n1(506 - 441 * 0.75), n1(312 - 290 * 0.75), 0.75, one) : math ? place(n1(480 - 441 * 0.8), n1(300 - 290 * 0.8), 0.8, one) : place(n1(400 - 320 * 0.9), n1(306 - 312 * 0.9), 0.9, kit.magicEgg(320, 274, space, false, id));
  const mirrored = math >= 15,
    companion = next && '<g transform="translate(' + (math < 12 ? '354 324' : '358 354') + ') scale(' + (mirrored ? '-.82 .82' : '.84') + ')">' + next + '</g>';
  const play = math >= 19 ? item('petPlay', G(426, 268, 1, C(0, 0, 20, url('halo', id)) + garden.heart(0, 0, 1.1, '#ff8fb4') + garden.heart(-13, 9, 0.6, '#ffc2d8') + garden.heart(12, 11, 0.5, '#ffc2d8'))) : '';

  q += (english >= 4 ? item('path', road(space)) : '') + (r >= 11 ? item('trail', g.trail(space, id, english >= 4)) : '');
  q += layer('garden-back', back) + layer('home', home(english, space, id)) + layer('character', character) + layer('garden', front) + layer('character-two', companion + play);
  return '<svg class="world-scene" viewBox="' + box.join(' ') + '" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="' + (space ? 'עולם החלל של החתול המכונף' : 'ממלכת ההרים של הדרקונית הסגולה') + (math >= 11 ? (space ? ' וארנבת הירח' : ' והפניקסית') : '') + '">' + q + '</svg>';
}

/** The picture of one world. Stages 0-10 come unchanged from worlds.js. */
export const renderWorld = (student, levels) => firstChapter(student, levels, scene);
