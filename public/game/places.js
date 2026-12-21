// Coordinates are local to an island. Reserve the future home and garden
// even at stage zero, so a later unlock never covers an existing present.
export const left = -13.84,
  width = 6.93,
  back = -5.42,
  front = -2.15;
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
export function clearGround(x, z) {
  if (x > left - 0.91 && x < left + width + 0.91 && z > back - 0.84 && z < front + 0.69) return false;
  return !obstacles.some(([u, v, r = 1.01]) => (x - u) ** 2 + (z - v) ** 2 < r * r);
}
