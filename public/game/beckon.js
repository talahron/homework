import { ease } from './gestures.js';
import { clamp, vec } from './shape.js';

// A bubble that waits for her hangs over the station, and the station is seldom
// in the picture. So that she knows of it without a word, the bubble itself
// comes to her: it greets her in the middle of the picture, and then waits at
// its rim, on the side where the station is. As soon as the station is in the
// picture the bubble is simply there, in its own place. Over the whole island,
// seen from afar, it stands like a pin in a map.
//
// The camera has no perspective, so a place on the picture is a place in the
// world as well, and nothing here is an element of the page.

const mix = (a, b, k) => a + (b - a) * k;

/**
 * Where a bubble with its middle at `at` and the radius `r` is shown.
 *
 * `room` is the picture in pixels, and what its buttons leave free: `width`,
 * `height`, `side`, `above` and `below`. `greets` says how much it has come to
 * the middle, `beyond` how far outside it still is, and `own` how much it stays
 * in its own place whatever the picture shows.
 *
 * The answer is its middle `x`, `y` and radius `r` in pixels, `leads` from 0 (in
 * its own place) to 1, the way it points as `dx`, `dy` (upwards), and the same
 * place in the world: `at`, `size`.
 */
export function beckon(camera, room, at, r, { greets = 0, beyond = 0, own = 0 } = {}) {
  const { width, height, side, above, below } = room,
    unit = width / (camera.right - camera.left),
    from = vec(at.x, at.y, at.z).applyMatrix4(camera.matrixWorldInverse),
    small = Math.min(width, height),
    rim = clamp(small * 0.068, 23, 36),
    large = clamp(small * 0.15, 44, 84),
    // Whether it is too small there for anybody to notice.
    pin = ease((0.95 - (r * unit) / rim) / 0.35) * (1 - own),
    // From the middle of the picture, to the right and upwards.
    x = from.x * unit,
    y = from.y * unit + pin * Math.max(0, rim - r * unit),
    u = mix(clamp(x, side + rim - width / 2, width / 2 - side - rim), x, own),
    v = mix(clamp(y, below + rim - height / 2, height / 2 - above - rim), y, own),
    far = Math.hypot(x - u, y - v),
    [dx, dy] = far > 1 ? [(x - u) / far, (y - v) / far] : [0, 0],
    aside = Math.max(ease((far - 0.01) / 70), pin),
    hail = greets * (1 - own),
    leads = Math.max(aside, hail),
    out = beyond * (side + 3 * rim) * (1 - hail),
    // Below the line where the game says something, above her companion.
    top = height / 2 - (height > width ? 0.31 * height : above + large),
    seen = mix(mix(r * unit, rim, aside), large, hail),
    px = mix(u, 0, hail) + dx * out,
    // It leaves the middle sideways first, and sinks to its place then.
    py = mix(v, top, hail ** 0.6) + dy * out;
  return {
    x: width / 2 + px,
    y: height / 2 - py,
    r: seen,
    leads,
    dx,
    dy,
    // Nothing in the world stands before it while it leads the way.
    at: vec(px / unit, py / unit, mix(from.z, -24, leads)).applyMatrix4(camera.matrixWorld),
    size: seen / unit,
  };
}

// How a bubble comes to greet her, `age` seconds after it began. One that was
// here before her swells in the middle of the picture. One that arrives while
// she plays comes in from the side of the station. Then both go there and wait.
// `still` is for whoever wants no motion: it is there, and then it is there.
export function greeting(age, arrives, still) {
  if (still) return { greets: age < 3 ? 1 : 0, beyond: 0, swells: 1, clear: Math.max(ease(age / 0.4) * (1 - ease((age - 2.6) / 0.4)), ease((age - 3) / 0.4)) };
  if (arrives) return { greets: ease(age / 1.7) * (1 - ease((age - 3.4) / 1.4)), beyond: 1 - ease(age / 1.2), swells: 1, clear: 1 };
  const q = clamp(age / 0.7, 0, 1) - 1;
  return { greets: 1 - ease((age - 2.8) / 1.4), beyond: 0, swells: 1 + 2.9 * q ** 3 + 1.9 * q * q, clear: 1 };
}
// When it is over, and the bubble only waits.
export const greeted = 4.9;

// While it waits it calls her now and then: twice a little to the side of the
// station, and back.
export function nudge(t) {
  const q = t % 3.6,
    beat = (from) => (q > from && q < from + 0.55 ? Math.sin((Math.PI * (q - from)) / 0.55) ** 2 : 0);
  return beat(0) + 0.7 * beat(0.6);
}

// A finger lands where she saw the bubble, and that is a moment ago. While the
// camera still moves it is somewhere else by then, most of all where pictures
// come slowly. So a touch counts wherever the bubble was in the last half
// second of the game. Once it has gone, nothing of it can be touched.
export const recall = (places, place, t) => (place ? [...places.filter((q) => t - q.t < 0.5), { ...place, t }] : []);
export const touched = (places, x, y) => places.some((q) => Math.hypot(q.x - x, q.y - y) < Math.max(26, q.r * 1.2));
