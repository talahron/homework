// All positions use the original model units. The walkable ellipses are
// slightly smaller than the stone rims to keep the actor on the grass.
export const rx = 21.6,
  rz = 12.2;
export const walkX = 21.1,
  walkZ = 11.9;
// Math 12 adds ground at the back and at the front only: exactly 1.5 times the
// walkable area, with both docks, the bridge and every old coordinate in place.
export const wideZ = walkZ * 1.5;
// `shelves` are small round terraces [x, z, r] beside the old rim. They carry
// garden features that unlock before the ground itself grows (see places.js).
export const narrow = { wide: false, z: walkZ, shelves: [] };
export const origin = { advanced: 0, beginner: 60 };
export const west = 20.5,
  east = origin.beginner - west,
  lane = 1.55;
export const walkingSpeed = 3.987;
export const span = east - west;
export const midpoint = (west + east) / 2;
export const crossing = (x) => x > west && x < east;
export const onBridge = (p) => crossing(p.x) && Math.abs(p.z) <= lane;
export const deck = (x) => (crossing(x) ? 1.16 * Math.sin((Math.PI * (x - west)) / span) ** 2 : 0);
export const side = (x) => (x < midpoint ? 'advanced' : 'beginner');
export const arrival = (x, previous) => (x <= west ? 'advanced' : x >= east ? 'beginner' : previous);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function onIsland(x, z, area, shape = narrow) {
  if (Math.hypot((x - origin[area]) / walkX, z / shape.z) <= 1 + 1e-8) return true;
  return shape.shelves.some(([u, v, r]) => Math.hypot(x - origin[area] - u, z - v) <= r + 1e-8);
}
// The nearest walkable point: the ellipse, or a terrace that is closer.
function edge(x, z, area, shape = narrow) {
  const c = origin[area],
    m = Math.max(1, Math.hypot((x - c) / walkX, z / shape.z)),
    best = { x: c + (x - c) / m, z: z / m };
  if (m === 1 || !shape.shelves.length) return best;
  let gap = Math.hypot(best.x - x, best.z - z);
  for (const [u, v, r] of shape.shelves) {
    const dx = x - c - u,
      dz = z - v,
      d = Math.hypot(dx, dz);
    if (d <= r) return { x, z };
    if (d - r >= gap) continue;
    gap = d - r;
    best.x = c + u + (dx * r) / d;
    best.z = v + (dz * r) / d;
  }
  return best;
}

// The landings overlap the ellipses. Only the strip between them is walkable
// across the gap, even during flight. Sliding along a rail never changes x.
// `shapes` holds the current ground of each island, by its child.
export function advance(p, x, z, area, open, shapes) {
  if (open && crossing(x) && (Math.abs(z) <= lane || (crossing(p.x) && Math.abs(p.z) <= lane)))
    return { x, z: clamp(z, -lane, lane) };
  if (open && onBridge(p)) return edge(x, z, side(x), shapes?.[side(x)]);
  return edge(x, z, area, shapes?.[area]);
}

// A tap on the far shore is a walking request. Route around the void via
// the two ends, and stop wherever the player taps on the deck itself.
export function route(p, point, area, open, shapes) {
  if (!open) return [edge(point.x, point.z, area, shapes?.[area])];
  const onDeck = crossing(point.x) && Math.abs(point.z) <= lane + 0.79;
  const end = onDeck ? { x: point.x, z: clamp(point.z, -lane, lane) } : edge(point.x, point.z, side(point.x), shapes?.[side(point.x)]);
  const points = [];
  if (onBridge(p) || onBridge(end) || side(p.x) !== side(end.x)) {
    const docks = p.x < end.x ? [west, east] : [east, west];
    for (const x of docks) if ((x - p.x) * (x - end.x) < 0) points.push({ x, z: 0 });
  }
  points.push(end);
  return points;
}

// ---- Inside the house -----------------------------------------------------
// `room` is one storey of `house.plan`: its left edge and width and, on the top
// one, the wall between the bathroom and the private bedroom. Whoever stands in
// front of `wall.z` may pass it, once there is a room behind it.
const skirting = 0.34,
  threshold = 0.12;
export function roomStep({ left, width, wall }, from, to, back, front) {
  let x = clamp(to.x, left + 0.366, left + width - 0.346),
    z = clamp(to.z, back + 0.233, front - 0.141);
  if (!wall || (wall.open && z >= wall.z + threshold)) return { x, z };
  const d = from.x < wall.x ? -1 : 1;
  if ((x - wall.x) * d >= skirting) return { x, z };
  // Already in the doorway: she slides along it instead of into the wall.
  if (wall.open && Math.abs(from.x - wall.x) < skirting - 1e-6) z = wall.z + threshold;
  else x = wall.x + d * skirting;
  return { x, z };
}
// From one room to the other the way leads through the doorway.
export function roomPath({ wall }, from, to) {
  if (!wall?.open || from.x < wall.x === to.x < wall.x) return [to];
  const d = to.x > wall.x ? 1 : -1,
    z = wall.z + 0.5;
  return [{ x: wall.x - d * 0.45, z }, { x: wall.x + d * 0.45, z }, to];
}
