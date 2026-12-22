// Inclusive ranges, transcribed from the live branches in ../worlds.js.
// Each row describes a model or an individually gated part of a model.
// The same rows generate docs/matrix.md. Pair colours are Yuval / Shaked.
// Chapter One rows only: every range is within 0–10 and is evaluated against
// the base stage from ../progression.js, so raw totals past 10 keep the
// stage-10 inventory. Chapter Two adds rows keyed by the extension stage.
import { baseStage, baseStages, subjects } from '../progression.js';
export { subjects };
export const children = { beginner: 'יובל', advanced: 'שקד' };
export const other = (child) => (child === 'beginner' ? 'advanced' : 'beginner');
export const stage = baseStage;
export const levels = baseStages;

const items = [];
function add(subject, child, rows) {
  for (const [id, from, through, detail, action] of rows)
    items.push({ subject, child, id, from, through, detail, action });
}
add('base', 'both', [
  [
    'sky',
    0,
    10,
    '48 white and honey stars, diagonal twilight #11172d–383268–ca8ba9 / #26345c–6675a2–f0b9a7. No late starfield.',
  ],
  [
    'island',
    0,
    10,
    'Shadow, tapered floating rock, oval rim #a293c3 / #a3bdb0, centre #b6a7cf / #b4c9b1.',
    'walk, hop',
  ],
]);
add('base', 'beginner', [
  ['orbit', 0, 10, 'Rose planet #d7a1bd with peach ring, small cyan planet #add3d9, violet rolling horizon.'],
]);
add('base', 'advanced', [['peaks', 0, 10, 'Warm moon #efd7a5, two ridges #64779c / #8297ad, two white snowcaps.']]);
add('math', 'both', [
  [
    'egg',
    0,
    1,
    'Centre at 0, right of centre at 1. Lilac #c4b9e3 / mauve #d4b6d8, highlight, wavy #b2dbe0 / #94bcb4 sash, golden diamond, two pearl spots.',
    'rock, hop',
  ],
  ['crack', 1, 1, 'Zigzag #786f9a and two golden sparks. No face.'],
  ['shell', 2, 2, 'Two jagged shell fragments #e7d9f2 / #ead7ee beside hatchling.'],
]);
add('math', 'beginner', [
  [
    'kitten',
    2,
    3,
    'Slim seated kitten with long front legs, toe lines, folded ears #efb9d3, pale tuft, rounded tapered cheeks, arched brows, gold #e7be76 eyes with two white glints, blush, whiskers, smile, bib #f6e8f2, curl tipped #eed9ef and paired three-lobe wings with light veins. Body #f1e2ec–aab5dc–717eb2, wings #e6e4ff–9da6da–645994 throughout.',
    'hop',
  ],
  ['kittenGem', 3, 3, 'Gold brow diamond #f0d4a2 and one spark.'],
  [
    'cat',
    4,
    5,
    'Seated tapered face, almond gold eyes with slit and glint, whiskers, pale bib, two paws, pink-tipped curled tail. Baby diamond disappears.',
  ],
  ['shortFeathers', 4, 4, 'Two veined feather fans at .61 scale.'],
  [
    'catFinery',
    5,
    5,
    'Full fans, gold halo, brow gem #f4ce8e, purple #7d6eaf collar, gold pendant, three sparks. All finery resets at 6.',
  ],
  [
    'lynx',
    6,
    10,
    'Standing, arched neck, long ivory-bellied body, four legs, angular ears and almond eyes, whiskers, curled pink-tipped tail. .88 scale.',
  ],
  ['foldedFans', 6, 6, 'Two mature feathered wings scaled .72.'],
  ['fans', 7, 10, 'Two full pointed three-lobe feather wings with pearl veins.', 'fly'],
  ['stripes', 8, 10, 'Three curved flank stripes #e4d5f3.'],
  ['collar', 9, 10, 'Violet collar #8173b5 and gold pendant #f6d692.'],
  ['catStar', 10, 10, 'Golden brow diamond #f8d58d, halo and two sparks by ear and tail.'],
]);
add('math', 'advanced', [
  [
    'hatchling',
    2,
    5,
    'Slim seated pink #ffe4ef–ec94c2–b469a2, tapered neck and cheeks, tiny forepaws, paired feet with toe lines, slim curl with veined leaf #efb9db, two-vein wings and ear fins #ffe5f0–d99acb, soft horns #f4daa8, gold diamond, two sparks, brows, double-glint amber eyes #e2b77c, blush, nostrils, smile, belly #fce0ed and muzzle #ffe4f0.',
    'hop',
  ],
  ['tuft', 3, 5, 'Central pink tuft #f1b7d8 between horns.'],
  ['bellyLines', 4, 5, 'Three belly arcs #edb5d5. Whole baby now 1.10 scale.'],
  ['earLines', 5, 5, 'Two cream ear highlights #fff2e1, third spark at tail.'],
  [
    'dragon',
    6,
    10,
    'Replaces baby including gem. Pink #f3c3df–d67fb7–995581, curved neck and snout, ivory pink belly, gold almond eyes, lashes, swept champagne horns, pink petal ears, four slim clawed legs, curled tail with veined leaf plume.',
  ],
  ['budWing', 6, 6, 'One small rose scalloped membrane with a rounded mauve edge and visible wing ribs. Body .77 scale.'],
  ['sails', 7, 10, 'Two balanced scalloped rose sails with raised mauve edges, three curved ribs and pale pink membranes. Body .88 scale.', 'fly'],
  ['mane', 8, 10, 'Scalloped neck crest #e8a4cd.'],
  ['scales', 9, 10, 'Six curved scales #ffe1f0 in two rows.'],
  ['dragonStar', 10, 10, 'Golden forehead diamond #edc98d, halo and three sparks near snout, wing and tail.'],
]);
add('english', 'both', [
  [
    'room',
    1,
    10,
    'Open front, back wall #b8c2df / #d9c7b3, left return #7b8db7 / #9d94a1, five floor seams, floor #8e9ac5 / #b59980, top and skirting trims.',
    'enter',
  ],
  ['rug', 1, 10, 'Ground centre, oval #c3b4da / #d9c79c, two pale borders, diamond.', 'rest'],
  [
    'bed',
    2,
    10,
    'Left, x43 → upstairs x55 at 7. Blue / wood frame and headboard, ivory mattress and pillow, blanket #a9b2db / #bda6ca with two stripes, feet.',
    'sleep',
  ],
  ['lamp', 3, 10, 'By bed x92 → upstairs x115 at 7. Mauve base, stem, gold shade #f3d799 and glow.', 'switch'],
  ['path', 4, 10, 'Curved cream #dfd5c9 path in front, unlocked by English.', 'walk'],
  [
    'sofa',
    4,
    10,
    'Ground x153 → x52 at 7. #a5a9d0 / #93b5a6, arms, two seat pads, feet, peach and yellow cushions.',
    'sit',
  ],
  [
    'table',
    5,
    10,
    'Ground x116 → x117 at 7. Low oval #a3b6d3 / #c3a68a top, legs, cream and rose books.',
    'sip juice or stir with egg, then read',
  ],
  ['chair', 6, 10, 'Ground x63 → x173 at 7. Armchair #ba9bc8 / #c69882 with back, arms, seat and feet.', 'sit'],
  [
    'upper',
    7,
    10,
    'Second matching room. Roof rises. Ground floor rearranged, bed and lamp move up.',
    'change floor',
  ],
  [
    'dresser',
    7,
    10,
    'Upstairs x158 blue / wood #8495bc / #b99980 chest, top, feet, three drawers and knobs.',
    'open',
  ],
  ['shelf', 8, 10, 'Upstairs x188, #788bb4 / #aa8f83. Three pale bays, five coloured books in each.', 'read'],
  [
    'windowLow',
    9,
    10,
    'Ground x155, round / square corners, blue glass, pink / gold moon, hills, crossbars, sill.',
    'look',
  ],
  ['windowHigh', 9, 10, 'Upper x153 same view at .72 instead of .75.', 'look'],
  ['pictureLow', 10, 10, 'Ground x46 cream framed picture with gold sun and lilac / mint mountains.', 'look'],
  ['pictureHigh', 10, 10, 'Upper x65 same picture at .72 instead of .75.', 'look'],
  ['lampLow', 10, 10, 'Second gold lamp at ground x15.', 'switch'],
]);
add('english', 'beginner', [
  [
    'saucer',
    1,
    10,
    'Blue domed spaceship roof #879abc, silver arc, base #687ea7 with one turquoise strip #a7ede8.',
  ],
  ['beacon', 10, 10, 'Second turquoise strip, silver antenna with gold orb #f6da97.'],
]);
add('english', 'advanced', [
  [
    'castle',
    1,
    10,
    'Three peaked roofs #53678c, central peak tallest, two grey columns #8191a5 all the way to base.',
  ],
  ['flags', 10, 10, 'Two lilac #b38bc3 pennants on gold poles at centre and right.'],
]);
const border = ['#e9b1c8', '#f2d49e', '#c2b0e9', '#c3e0d2'];
add('reading', 'both', [
  ['sprout', 1, 1, 'Two leaves #acb3d6 + #d7a9d3 / #78b79b + #a0c8a1 on a mound.', 'water, sway'],
  [
    'bloom',
    2,
    10,
    'Replaces sprout. Flower #e9acd4 / #efd187, two leaves and honey centre, .75.',
    'chime, pick a temporary bouquet, water',
  ],
  ['rose', 3, 10, 'Second flower #e8a9c2 .73.', 'chime, pick a temporary bouquet, water'],
  ['violet', 3, 10, 'Third flower #b6a0dd .54.', 'chime, pick a temporary bouquet, water'],
  ['mushrooms', 4, 10, 'Two pale stems, lilac + cyan / rose + gold caps with one and two spots.', 'bounce'],
  [
    'firEast',
    5,
    10,
    'Right three-tier fir #8e87c1 / #648b85 with trunk, two honey and one pearl ornaments, .58.',
    'water and shake',
  ],
  ['crystals', 6, 10, 'Two faceted gems #91dcd6 / #9abbdc, white facets and one sparkle, .60.', 'chime'],
  [
    'pond',
    7,
    10,
    'Violet / mint bank, blue water, reflection, two ripples, lily pad with pink #ecc7d1 flower.',
    'swim or float with egg, splash',
  ],
  ['arch', 8, 10, 'Aqua / green arch, seven pink, yellow and violet flowers with cream centres.', 'pass through'],
  ['butterfly', 9, 10, 'Four lavender / peach wings with two cream dots, body and antennae.', 'follow'],
  ['firWest', 9, 10, 'Second fir beside home, .51.', 'shake'],
  ['firBack', 10, 10, 'Third fir behind arch, .66.', 'shake'],
  ['falls', 10, 10, 'Waterfall over right edge #b4a1ef / #83c8d4 with pale current.', 'splash'],
  ['tall', 10, 10, 'Tall flower #dda2fa / #ffd5a8, 1.01.', 'chime, pick a temporary bouquet, water'],
  ['glints', 10, 10, 'Two high and two low four-point golden sparks.'],
  ['geodes', 10, 10, 'Smaller pair of lavender crystals #d0b9df with spark, .42.', 'chime'],
  ...Array.from({ length: 7 }, (_, i) => [
    'border' + i,
    10,
    10,
    'Front flower x' + (35 + 48 * i) + ', ' + border[i % 4] + ', .67, alternating depth.',
    'play note and hold bouquet',
  ]),
]);
export const catalog = items;
// Item capabilities. Each giftable item makes one portable cosmetic copy per
// child, with this model kind. The gift rules and the 3D gift layer read it.
const flowers = ['bloom', 'rose', 'violet', 'tall', ...Array.from({ length: 7 }, (_, i) => 'border' + i)];
export const giftKinds = Object.freeze({
  ...Object.fromEntries(flowers.map((id) => [id, 'flower'])),
  mushrooms: 'mushroom',
  crystals: 'crystal',
  geodes: 'crystal',
});
export function visible(student, progress) {
  const s = levels(progress);
  return items.filter((item) => {
    const level = s[item.subject] ?? 0;
    return (item.child === 'both' || item.child === student) && item.from <= level && level <= item.through;
  });
}
export function inventory(student, progress) {
  return new Set(visible(student, progress).map((item) => item.id));
}
export function flowerColor(id, space) {
  if (id.startsWith('border')) return border[Number(id.slice(6)) % 4];
  return {
    bloom: space ? '#e9acd4' : '#efd187',
    rose: '#e8a9c2',
    violet: '#b6a0dd',
    tall: space ? '#dda2fa' : '#ffd5a8',
  }[id];
}
