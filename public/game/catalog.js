// Inclusive ranges, transcribed from the live branches in ../worlds.js (stages
// 0–10) and ../worlds-two.js (stages 11–20).
// Each row describes a model or an individually gated part of a model.
// The same rows generate docs/matrix.md. Pair colours are Yuval / Shaked.
// Chapter One rows stay within 0–10 and are evaluated against the base stage
// from ../progression.js, so raw totals past 10 keep the stage-10 inventory.
// Chapter Two rows (`chapter: 2`, 11–20) only ever add to it. They are
// evaluated against the visual stage of their own subject.
import { baseStages, subjects, visualStage, visualStages } from '../progression.js';
export { subjects };
export const children = { beginner: 'יובל', advanced: 'שקד' };
export const other = (child) => (child === 'beginner' ? 'advanced' : 'beginner');
export const stage = visualStage;
export const levels = visualStages;

const items = [];
function add(subject, child, rows, chapter = 1) {
  for (const [id, from, through, detail, action] of rows)
    items.push({ subject, child, id, from, through, detail, action, chapter });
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
// Chapter Two, stages 11–20: a second friend, one larger home and a garden
// that becomes an adventure. Nothing here replaces a Chapter One row.
const two = (subject, child, rows) => add(subject, child, rows, 2);
two('math', 'both', [
  [
    'secondEgg',
    11,
    11,
    'A second egg on its own reserved ground left of the first friend. Moon egg with craters and a constellation in a crescent cradle of cloud / sunrise egg with feather lace and a sun emblem in a golden nest. It glows, leans towards a friend who comes near and rocks when touched.',
    'touch',
  ],
  ['wideLand', 12, 20, 'The ground grows towards the back and the front to 1.5 times its walkable area. Both bridge docks, every old coordinate and every present stay where they were.', 'walk'],
  ['secondShell', 12, 12, 'Two halves of the second shell beside the hatchling while she stands outside.'],
  ['petPlay', 19, 20, 'When the two friends stand together they give a high-five, nuzzle or dance a short duet.', 'play together'],
]);
two('math', 'beginner', [
  ['bunny', 12, 14, 'Moon bunny, round and silver blue #eef3ff–a9b8f2, violet and aqua eyes with a star glint, soft drooping ears, crescent on the brow and a small star tail. Two portraits switch between her and the cat.', 'hop'],
  ['bunnyTufts', 13, 14, 'Cheek and brow tufts, a springy hop and one playful ear that flops and wiggles.'],
  ['firstStars', 14, 20, 'Delicate constellations on the flanks, brighter star tail with its first ribbon of light.'],
  ['leveret', 15, 16, 'Young hare: long slim forelegs, arched back, smaller head and tall ears held upright.'],
  ['starGlow', 16, 20, 'The constellations, ear veins and brow crescent glow softly.', 'flourish'],
  ['moonRabbit', 17, 20, 'The ears spread sideways into translucent blue and violet sails with a constellation in each. On the ground they are natural ears again.', 'fly'],
  ['moonRuff', 18, 20, 'Layered silver ruff, finer legs, longer ears and comet ribbons.', 'dance'],
  ['cometTail', 19, 20, 'Longer comet ribbons with drifting stars and a collar with a moon pendant.'],
  ['moonCrown', 20, 20, 'Moon and star diadem and the fullest luminous comet tail.', 'celebrate'],
]);
two('math', 'advanced', [
  ['chick', 12, 14, 'Phoenix chick, an egg of peach and gold down #fff2cc–f39a62 with rosy cheeks, calm teal eyes, a small bent beak, a tuft, small wings and a sun drop on the brow. Two portraits switch between her and the dragon.', 'hop'],
  ['chickDown', 13, 14, 'Layered down on chest and cheeks, a teal row in the wings and a fluttering hop.'],
  ['chickCrest', 14, 14, 'First soft crest feathers and three short tail plumes.'],
  ['fledgling', 15, 16, 'Young phoenix: long legs, a neck like a swan, a fine head with long calm eyes and a slender beak, wings that fold into a smooth drop and a first real train.'],
  ['goldTips', 16, 20, 'Luminous golden tips on wings and train and a fuller, finer crest.', 'flourish'],
  ['phoenix', 17, 20, 'Broad wings in five rows of feathers and a long draped train. She hovers upright, stretches out in level flight and draws ribbons of golden light.', 'fly'],
  ['phoenixMane', 18, 20, 'Silken mane down the nape, longer neck and seven train plumes.', 'dance'],
  ['sunTrain', 19, 20, 'Teal and violet jewels in the upturned train and a golden torc.'],
  ['phoenixCrown', 20, 20, 'Regal crest of nine plumes, the long ones with an eye of teal, and a golden diadem of five flames, nine flowing sunset plumes.', 'celebrate'],
]);
two('english', 'both', [
  ['smallBed', 11, 20, 'Moon basket with a cloud pillow / woven nest bed with a feather quilt. In the shared bedroom at 11–15, in the private room from 16.', 'sleep'],
  ['kitchen', 12, 20, 'Ground floor, between sofa and armchair. Counter, sink with a curved tap, cup and a shelf of dishes.', 'wash paws, then fill and drink a cup'],
  ['stove', 13, 20, 'Stove with an oven door and two hobs, a pan and a pot on them.', 'cook a pancake or a soup'],
  ['fridge', 14, 20, 'Tall rounded fridge with colourful food on three shelves.', 'choose a snack, carry it to the table and eat'],
  ['bathroom', 15, 20, 'New top storey, slightly wider than the house below. Tiled bathroom on the left with a round window.', 'change floor'],
  ['basin', 15, 20, 'Washbasin with mirror, toothbrush, toothpaste and glass.', 'brush teeth'],
  ['soap', 15, 20, 'Pedestal bowl with a bar of soap and a small towel.', 'wash paws'],
  ['ownRoom', 16, 20, 'The second friend has a private bedroom behind its own wall and doorway, right half of the top storey. Moonlit cabin with a crescent window / warm sanctuary with a sun window.', 'enter'],
  ['ownLamp', 16, 20, 'Personal lamp: moon globe / sun lantern.', 'switch'],
  ['ownTable', 16, 20, 'Small bedside table with a music box.', 'wind the music box'],
  ['ownRug', 16, 20, 'Crescent and star rug / feathered sun rug.', 'rest'],
  ['ownDecor', 16, 20, 'Mobile of planets and stars / canopy of feathers and golden suns.', 'touch'],
  ['vanity', 17, 20, 'Dressing table with an oval mirror, comb, brush and accessories.', 'comb, then try a bow, a hat or a flower'],
  ['bath', 18, 20, 'Claw-foot tub with a shower, bubbles and a towel rail.', 'wash, shake dry and use the towel'],
  ['toilet', 19, 20, 'Toilet with a lid.', 'open, flush and close'],
  ['washer', 19, 20, 'Round-door washing machine and a laundry basket.', 'spin'],
  ['gallery', 20, 20, 'Upper floor: large frame with four illustrations to choose from, two small ones beside it.', 'change the picture'],
  ['instrument', 20, 20, 'Upper floor, front right. Star chimes / golden harp.', 'play a tune'],
  ['plants', 20, 20, 'Potted plants and hanging baskets on every floor.', 'water'],
  ['homeGlow', 20, 20, 'Chandelier and strings of small lights through the house.', 'switch'],
]);
two('reading', 'both', [
  ['trail', 11, 20, 'Round stepping stones with inlaid stars / flowers along the trail, with small lights that wake as someone walks by. It does not need the English path.', 'walk'],
  ['raisedBed', 12, 20, 'Raised bed at the front left with five new flowers. Moon lilies and star tulips / poppies and camellias.', 'water, and the petals open'],
  ['seasons', 13, 20, 'The three firs become richer trees: blossom, golden autumn and frost.', 'the same actions as before'],
  ['wonderTree', 13, 20, 'Crystal tree with star fruit / golden tree with heart fruit, back right.', 'shake, then catch the fruit'],
  ['lagoon', 14, 20, 'The pond opens into a wide lagoon with lily pads, reeds and a shimmering reflection of the moon / sun.', 'swim'],
  ['raft', 14, 20, 'Floating crescent boat / leaf raft.', 'ride, then jump into the water'],
  ['grotto', 15, 20, 'Rock alcove beside the falls with crystals, mist and a mural of a moon hare / sun bird.', 'touch the symbol'],
  ['gate', 16, 20, 'Patterned rails and lanterns on this side of the bridge and two lantern posts at its entrance.', 'light the lanterns'],
  ['swing', 17, 20, 'Crescent swing under a star frame / flower swing under a carved beam.', 'swing'],
  ['lookout', 18, 20, 'Wooden deck with a constellation viewer / telescope.', 'look through it'],
  ['fireflies', 19, 20, 'Ring of glowing flowers around a glass lily, with floating lights that follow a visitor.', 'release the lights'],
  ['pavilion', 20, 20, 'Star pavilion / blossom pavilion at the back, raised on two steps.'],
  ['fountain', 20, 20, 'Floating starlight fountain / enchanted spring in the pavilion.', 'start the show of light, water and sound'],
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
  const chapters = { 1: baseStages(progress), 2: visualStages(progress) };
  return items.filter((item) => {
    const level = chapters[item.chapter][item.subject] ?? 0;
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
