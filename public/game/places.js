import { narrow, walkZ, wideZ } from './route.js';
// Coordinates are local to an island. Reserve the future home and garden
// even at stage zero, so a later unlock never covers an existing present.
export const left = -13.84,
  width = 6.93,
  back = -5.42,
  front = -2.15;
// The three walks, shared by the flagstone path (English 4) and by the lights
// and stepping stones of the garden trail (reading 11).
export const walks = {
  main: [[-20.6, 0], [-17.97, 0.34], [-14.29, -0.326], [-10.42, -1.469], [-7.1, 0.52], [-3.4, 2.438], [1.3, 2.866], [5.77, 1.69], [9.8, 1.407], [14.61, 0.11], [17.319, -0.381], [20.6, 0]],
  garden: [[-7.1, 0.52], [-5.1, 4.83], [-0.2, 7.115], [5.952, 7.784], [11.6, 6.79], [14.61, 4.933], [14.61, 0.11]],
  back: [[14.61, 0.11], [13.1, -2.22], [13, -3.5], [12.75, -5.338], [8.27, -6.08], [3.77, -3.46], [1.3, 2.866]],
};
export const gardenSites = {
  sprout: [12.233, 3.36],
  bloom: [12.233, 3.36],
  rose: [8.48, 4.87],
  violet: [10.071, 3.42],
  tall: [16.174, 4.548],
  ...Object.fromEntries(
    Array.from({ length: 7 }, (_, i) => [
      'border' + i,
      [-15.486 + i * 2.316, 5.031 + Math.sin(i * 0.318) * 3.655 - (i % 2) * 0.847],
    ]),
  ),
  mushrooms: [5.41, 6.505],
  firEast: [17.04, -3.64, 1.42],
  firWest: [-3.981, -5.644, 1.42],
  firBack: [10.51, -7.774, 1.42],
  crystals: [17.74, 2.105],
  geodes: [0.18, 8.636],
  pond: [14.197, 8.149, 1.68],
  arch: [13, -3.5, 1.5],
  butterfly: [13.331, -3.64],
  falls: [15.092, 8.375],
};
const obstacles = [...Object.values(gardenSites), [3.264, -0.984, 1.6], [0, -0.984, 1.3]];
// Chapter Two. Every site below keeps outside the ellipse where presents may
// stand (gift-rules.js) and off the plots above, so no unlock can ever cover,
// move or block a present. Radii describe the footprint, not a reservation.
export const groveSites = {
  raisedBed: [-9.5, 12.15, 1.75],
  wonderTree: [16.9, -8.7, 1.5],
  lagoon: [13.3, 11, 2.95],
  raft: [12.5, 10.95, 0.9],
  grotto: [18.05, 7.75, 1.5],
  swing: [-2.7, -13.4, 1.8],
  lookout: [12.3, -12, 1.8],
  fireflies: [0.2, 13.8, 2],
  pavilion: [4.9, -14.1, 2.5],
  fountain: [4.9, -14.1, 1.2],
};
// The lagoon is an ellipse; its other radius.
export const lagoonDepth = 1.75;
// The bridge meets each island on one side only. Its new entrance stands at
// the very end of the old ground, beyond every present.
export const gateSite = { advanced: [20.25, 0], beginner: [-20.25, 0] };
// The bubble blower stands behind the lamp of that bridge, at the rim: off the
// plots and beyond every present too, at any stage (bubbles.test.mjs).
export const bubbleSite = { advanced: [19.1, -5.2], beginner: [-19.1, -5.2] };
// The second friend's egg stands on ground that was reserved from the start.
// Once she can walk she waits a little further from her friend's wings.
export const secondRest = [0, -0.984],
  secondHome = [-0.75, -1.05];
// Garden features that arrive before math 12 float on small terraces that touch
// the old rim. Each has a neck, so it can be reached without a jump.
const terraces = {
  raisedBed: [[-9.5, 12.2, 2.35], [-7, 12.1, 1.5], [-8.8, 10.7, 1.7]],
  wonderTree: [[16.9, -8.7, 2.1], [15.6, -7.5, 1.6]],
  lagoon: [[12, 11, 2.6], [14.6, 11, 2.6], [11.7, 9.2, 1.7]],
  grotto: [[18, 7.8, 2.1], [17, 6.3, 1.5]],
  swing: [[-2.7, -13.4, 2.5], [-2.7, -11.6, 1.7]],
  lookout: [[12.3, -12, 2.2], [11.3, -10.2, 1.7]],
  fireflies: [[0.2, 13.8, 2.5], [0.2, 11.8, 1.8]],
  pavilion: [[4.9, -14.1, 3], [7.6, -11.4, 1.35], [4.6, -11.9, 1.9]],
};
export const terraced = Object.keys(terraces);
export function landShape(has) {
  if (has('wideLand')) return { wide: true, z: wideZ, shelves: [] };
  const shelves = terraced.filter(has).flatMap((id) => terraces[id]);
  return shelves.length ? { wide: false, z: walkZ, shelves } : narrow;
}
export function clearGround(x, z) {
  if (x > left - 0.91 && x < left + width + 0.91 && z > back - 0.84 && z < front + 0.69) return false;
  return !obstacles.some(([u, v, r = 1.01]) => (x - u) ** 2 + (z - v) ** 2 < r * r);
}
