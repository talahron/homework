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
    '48 white and honey stars. Alpine dawn #223a7a–4a63ad–9a90cf–eeb3c4–ffdcb4 with a pale aurora / nebula night #0f1038–2a1f66–5b3a97–a95aa8–f09bb5. No late starfield.',
  ],
  [
    'island',
    0,
    10,
    'Lush turf #97d59a / violet moss #a98ae2 rolling over a faceted floating cliff, grass blades, edge stones, small drifting blocks. Ivy curtains / glowing crystals and craters.',
    'walk, hop',
  ],
]);
add('base', 'beginner', [
  ['orbit', 0, 10, 'Rose planet #f29cc0 inside cream rings, small aqua planet #9fe0e4, violet dunes with craters and crystal spires, nebula clouds.'],
]);
add('base', 'advanced', [['peaks', 0, 10, 'Large honey moon #ffeab4 with two halo rings, faceted snow peaks #98a4da over lilac far peaks #c5bae8, fir foothills and a sea of clouds.']]);
add('math', 'both', [
  [
    'egg',
    0,
    1,
    'Centre at 0, right of centre at 1. Glossy lilac #b7a4f4 / rose #f39bd0, highlight, waved aqua / teal sash with gold lines, golden diamond, white sparks, pearl spots.',
    'rock, hop',
  ],
  ['crack', 1, 1, 'Zigzag #5a48a8 / #8f3f84 with a pale edge and golden sparks. No face.'],
  ['shell', 2, 2, 'Two jagged shell cups #e7d9f2 / #ead7ee with a sash band beside hatchling.'],
]);
add('math', 'beginner', [
  [
    'kitten',
    2,
    3,
    'Seated periwinkle kitten #dfe8ff–aab8f6–7a7ed8 with a small heart-shaped face, slim forelegs in white socks, toe lines, tall ears #efb9d3, white forelock, almond honey eyes #e7be76 with two white glints, lashes, brows, blush, fine whiskers, smile, chest #f6e8f2 under a white bib, raised tail with a rosy brush #eed9ef and two small feathered wings.',
    'hop',
  ],
  ['kittenGem', 3, 3, 'Gold brow diamond #ffc24f and one spark.'],
  [
    'cat',
    4,
    5,
    'Larger cat seated upright on slim forelegs, same face with silky cheek locks, longer neck, white bib and socks, raised tail with a rosy brush. Baby diamond disappears.',
  ],
  ['shortFeathers', 4, 4, 'Two layered feather fans at .61 scale.'],
  [
    'catFinery',
    5,
    5,
    'Full fans, halo, brow gem and pendant #ffc24f, purple #7d6eaf collar with gold beads, sparks. All finery resets at 6.',
  ],
  [
    'lynx',
    6,
    10,
    'Standing cat, same face turned to the player, slender body and neck, four long white-socked legs, white bib, raised tail with a rosy brush. .88 scale.',
  ],
  ['foldedFans', 6, 6, 'Two mature feather fans scaled .72.'],
  ['fans', 7, 10, 'Two full raised fans in three feather tiers with pearl quills.', 'fly'],
  ['stripes', 8, 10, 'Curved flank stripes #e4d5f3.'],
  ['collar', 9, 10, 'Violet collar #8173b5 with gold beads and pendant.'],
  ['catStar', 10, 10, 'Golden brow diamond #f8d58d, halo and sparks by wings and tail.'],
]);
add('math', 'advanced', [
  [
    'hatchling',
    2,
    5,
    'Seated candy pink #ffc0e2–ec94c2–cf5fab baby dragon, slim tapering head and muzzle, folded forepaws, paired feet with toe lines, curled tail with leafy fan #efb9db, scalloped rose and peach wings and fin ears, slim swept horns #f4daa8, gold diamond, two sparks, fine brows, winged lashes, almond amber eyes #e2b77c, blush, nostrils, smile, belly #fce0ed and muzzle #ffe4f0.',
    'hop',
  ],
  ['tuft', 3, 5, 'Crest of three pink petals #f1b7d8 between horns.'],
  ['bellyLines', 4, 5, 'Three belly arcs #edb5d5. Whole baby now 1.10 scale.'],
  ['earLines', 5, 5, 'Cream ear ribs #fff2e1, third spark at tail.'],
  [
    'dragon',
    6,
    10,
    'Replaces baby including gem, keeps the same face, now longer and finer. Slender pink #ffc6e4–fb93cb–c9559f body, long arched neck with ivory throat plates, almond honey eyes, winged lashes, long swept champagne horns, folded fin ears, four slim clawed legs, tail curling up into a ribbed fan.',
  ],
  ['budWing', 6, 6, 'One small rose and peach scalloped wing with visible ribs. Body .77 scale.'],
  ['sails', 7, 10, 'Two raised scalloped sails, rose at the shoulder and peach at the tips, with pale ribs. Body .88 scale.', 'fly'],
  ['mane', 8, 10, 'Scalloped neck crest #c9449a with light folds #e8a4cd.'],
  ['scales', 9, 10, 'Pearly scales #ffe1f0 along shoulder and haunch.'],
  ['dragonStar', 10, 10, 'Golden forehead diamond #edc98d, halo and sparks near horns, wing and tail.'],
]);
add('english', 'both', [
  [
    'room',
    1,
    10,
    'Open front, papered cream #ffeeda / lilac #cdc4ff wall with panelled dado, plank floor / tiled floor with light seams, pale mouldings.',
    'enter',
  ],
  ['rug', 1, 10, 'Ground centre, scalloped oval #f3a6d6 / #f2d08c, pale rings and dots.', 'rest'],
  [
    'bed',
    2,
    10,
    'Left, x43 → upstairs x55 at 7. Rounded pearl pod / carved wood frame, white mattress and pillow, sky / lavender striped blanket, feet.',
    'sleep',
  ],
  ['lamp', 3, 10, 'By bed x92 → upstairs x115 at 7. Turned gold stem, honey shade #ffc862 and warm pool of light.', 'switch'],
  ['path', 4, 10, 'Winding flagstone path, bed under #dfd5c9 in sand / lilac, shore to shore with a spur to the arch, unlocked by English.', 'walk'],
  [
    'sofa',
    4,
    10,
    'Ground x153 → x52 at 7. Three-shell back #a9a3f2 / #6fc4a8, rolled arms, two seat pads, feet, rose and honey cushions.',
    'sit',
  ],
  [
    'table',
    5,
    10,
    'Ground x116 → x117 at 7. Low oval #c9c4f6 / #d9a070 top, legs, rose book and honey cup.',
    'sip juice or stir with egg, then read',
  ],
  ['chair', 6, 10, 'Ground x63 → x173 at 7. Buttoned armchair #e09ae0 / #f0997c with rolled arms, seat and feet.', 'sit'],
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
    'Upstairs x158 pearl / wood #c3bcf6 / #d99a6c chest, top with book and globe, feet, three drawers with gold knobs.',
    'open',
  ],
  ['shelf', 8, 10, 'Upstairs x188, pearl / wood. Three dark bays, six coloured books in each.', 'read'],
  [
    'windowLow',
    9,
    10,
    'Ground x155, round porthole with a planet view / square window with moon, peaks and pink curtains.',
    'look',
  ],
  ['windowHigh', 9, 10, 'Upper x153 same view at .72 instead of .75.', 'look'],
  ['pictureLow', 10, 10, 'Ground x46 gold framed picture of the world outside: planet over dunes / sun over peaks.', 'look'],
  ['pictureHigh', 10, 10, 'Upper x65 same picture at .72 instead of .75.', 'look'],
  ['lampLow', 10, 10, 'Second gold lamp at ground x15.', 'switch'],
]);
add('english', 'beginner', [
  [
    'saucer',
    1,
    10,
    'Pearl flying saucer: wide brim with nine lamps, violet dome #8f86ea with gold rim, aqua glass cupola, light posts, base with one turquoise strip #8ff2ff.',
  ],
  ['beacon', 10, 10, 'Second turquoise strip, silver antenna with glowing orb #f6da97.'],
]);
add('english', 'advanced', [
  [
    'castle',
    1,
    10,
    'Tiled blue hip roof #5058b8–a79bf2 with gold ridge, three spired turrets with lit windows, centre tallest, two capped stone towers #dcd6ea–9b96be down to the base.',
  ],
  ['flags', 10, 10, 'Two waving pink #e56fae pennants on gold poles at centre and right.'],
]);
const border = ['#e9b1c8', '#f2d49e', '#c2b0e9', '#c3e0d2'];
add('reading', 'both', [
  ['sprout', 1, 1, 'Two leaves, aqua and pink / fresh green, on a mound.', 'water, sway'],
  [
    'bloom',
    2,
    10,
    'Replaces sprout. Daisy bed #e9acd4 / #efd187 with two young blooms, leafy base and honey centre, .8.',
    'chime, pick a temporary bouquet, water',
  ],
  ['rose', 3, 10, 'Rose bed #e8a9c2 .78.', 'chime, pick a temporary bouquet, water'],
  ['violet', 3, 10, 'Bell flower bed #b6a0dd .6.', 'chime, pick a temporary bouquet, water'],
  ['mushrooms', 4, 10, 'Two pale stems, lilac + cyan / rose + gold glossy caps with pearl spots.', 'bounce'],
  [
    'firEast',
    5,
    10,
    'Right four-tier fir with folded boughs, violet / green, honey and pearl ornaments, top spark, .6.',
    'water and shake',
  ],
  ['crystals', 6, 10, 'Cluster of five cut crystals #91dcd6 / #9abbdc with lit and shaded facets and one sparkle, .56.', 'chime'],
  [
    'pond',
    7,
    10,
    'Stone-ringed pool of blue water, ripples, reeds, lily pads with pink #ecc7d1 lily.',
    'swim or float with egg, splash',
  ],
  ['arch', 8, 10, 'Two woven aqua / green stems, leaves, seven pink, yellow and violet blooms.', 'pass through'],
  ['butterfly', 9, 10, 'Large violet / amber wings with pale panes and dots, body and antennae.', 'follow'],
  ['firWest', 9, 10, 'Second fir beside home, .56.', 'shake'],
  ['firBack', 10, 10, 'Third fir behind arch, .62.', 'shake'],
  ['falls', 10, 10, 'Waterfall from the pond over the lip, blue #7fa6f5 / aqua #58c4dc with pale currents and mist.', 'splash'],
  ['tall', 10, 10, 'Tall star flower bed #dda2fa / #ffd5a8, .92.', 'chime, pick a temporary bouquet, water'],
  ['glints', 10, 10, 'Two high and two low four-point golden sparks.'],
  ['geodes', 10, 10, 'Smaller lavender crystal cluster #d0b9df with spark, .42.', 'chime'],
  ...Array.from({ length: 7 }, (_, i) => [
    'border' + i,
    10,
    10,
    'Front ' + (i % 2 ? 'tulip' : 'daisy') + ' bed x' + (35 + 48 * i) + ', ' + border[i % 4] + ', .66, following the island edge.',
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
