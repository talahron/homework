// All positions use the original model units. The walkable ellipses are
// slightly smaller than the stone rims to keep the actor on the grass.
export const rx = 21.6,
  rz = 12.2;
export const walkX = 21.1,
  walkZ = 11.9;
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

export function onIsland(x, z, area) {
  return Math.hypot((x - origin[area]) / walkX, z / walkZ) <= 1 + 1e-8;
}
function edge(x, z, area) {
  const c = origin[area],
    m = Math.max(1, Math.hypot((x - c) / walkX, z / walkZ));
  return { x: c + (x - c) / m, z: z / m };
}

// The landings overlap the ellipses. Only the strip between them is walkable
// across the gap, even during flight. Sliding along a rail never changes x.
export function advance(p, x, z, area, open) {
  if (open && crossing(x) && (Math.abs(z) <= lane || (crossing(p.x) && Math.abs(p.z) <= lane)))
    return { x, z: clamp(z, -lane, lane) };
  if (open && onBridge(p)) return edge(x, z, side(x));
  return edge(x, z, area);
}

// A tap on the far shore is a walking request. Route around the void via
// the two ends, and stop wherever the player taps on the deck itself.
export function route(p, point, area, open) {
  if (!open) return [edge(point.x, point.z, area)];
  const onDeck = crossing(point.x) && Math.abs(point.z) <= lane + 0.79;
  const end = onDeck ? { x: point.x, z: clamp(point.z, -lane, lane) } : edge(point.x, point.z, side(point.x));
  const points = [];
  if (onBridge(p) || onBridge(end) || side(p.x) !== side(end.x)) {
    const docks = p.x < end.x ? [west, east] : [east, west];
    for (const x of docks) if ((x - p.x) * (x - end.x) < 0) points.push({ x, z: 0 });
  }
  points.push(end);
  return points;
}
