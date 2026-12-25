import { calm } from './anatomy.js';
import { clamp, pi, tau } from './shape.js';

// Every performance is a function of f (0–1) that answers in the body-neutral
// channels of `calm`. The same dance therefore looks like a bow of the neck on
// a phoenix, a twirl of long ears on a rabbit and a wave of a paw on a cat.
export const ease = (x) => {
  x = clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};
// Rises over [a, b], stays, and falls over [c, d].
export const span = (f, a, b, c, d) => ease((f - a) / (b - a || 1)) * (1 - ease((f - c) / (d - c || 1)));
const arc = (f, a, b) => Math.sin(clamp((f - a) / (b - a), 0, 1) * pi);

const moves = {
  // A happy hop with a shake of feathers or ears: the first signature move.
  hello: { seconds: 1.5, act: (f) => ({ lift: 0.24 * Math.abs(Math.sin(f * pi * 3)) * (1 - f * 0.4), flutter: span(f, 0, 0.1, 0.8, 1), spread: 0.75 * span(f, 0, 0.12, 0.75, 1), tilt: 0.16 * Math.sin(f * tau * 1.5), joy: span(f, 0.12, 0.2, 0.75, 0.85), wag: span(f, 0, 0.12, 0.6, 1), squash: 0.06 * Math.sin(f * pi * 6) }) },
  // Head cocked to each side, one paw or wing up: "who, me?"
  curious: { seconds: 2, act: (f) => ({ tilt: 0.32 * Math.sin(f * tau), look: 0.25 * Math.sin(f * tau), raise: span(f, 0.3, 0.42, 0.75, 0.9), nod: -0.1 * arc(f, 0, 1), wag: arc(f, 0, 1), flutter: 0.3 * span(f, 0.55, 0.62, 0.72, 0.8) }) },
  // Looks up after something that flies away, and waves.
  farewell: { seconds: 3.6, act: (f) => ({ nod: -0.36 * span(f, 0.04, 0.2, 0.84, 1), raise: span(f, 0.1, 0.2, 0.74, 0.88) * (0.78 + 0.22 * Math.sin(f * tau * 5)), tilt: 0.12 * Math.sin(f * tau * 2.5) * span(f, 0.1, 0.2, 0.74, 0.88), lift: 0.12 * Math.abs(Math.sin(f * tau * 1.25)) * span(f, 0.1, 0.2, 0.5, 0.7), wag: span(f, 0.05, 0.2, 0.8, 1), joy: span(f, 0.5, 0.54, 0.84, 0.9) }) },
  // One slow turn in a ring of light.
  flourish: { seconds: 2.3, act: (f) => ({ turn: tau * ease((f - 0.08) / 0.46), spread: span(f, 0.05, 0.3, 0.78, 0.96), lift: 0.32 * arc(f, 0.1, 0.85), shine: arc(f, 0, 1), joy: span(f, 0.5, 0.55, 0.8, 0.86), both: 0.7 * span(f, 0.2, 0.4, 0.62, 0.8), nod: 0.12 * arc(f, 0, 0.2) }) },
  // A bow, a sweep to each side, a spin and a curtsey.
  dance: {
    seconds: 4.4,
    act: (f) => ({
      nod: 0.75 * arc(f, 0, 0.17) + 0.75 * arc(f, 0.84, 1),
      lean: 0.22 * arc(f, 0, 0.17) + 0.22 * arc(f, 0.84, 1),
      roll: 0.2 * Math.sin(clamp((f - 0.17) / 0.4, 0, 1) * tau),
      turn: 0.45 * Math.sin(clamp((f - 0.17) / 0.4, 0, 1) * tau) + tau * ease((f - 0.57) / 0.26),
      spread: 0.35 * arc(f, 0, 0.17) + span(f, 0.17, 0.26, 0.76, 0.92),
      lift: 0.14 * Math.abs(Math.sin(clamp((f - 0.17) / 0.4, 0, 1) * tau)) + 0.4 * arc(f, 0.57, 0.83),
      raise: arc(f, 0.17, 0.37),
      both: span(f, 0.56, 0.63, 0.76, 0.84),
      wag: span(f, 0.17, 0.25, 0.75, 0.9),
      tilt: 0.2 * Math.sin(clamp((f - 0.17) / 0.4, 0, 1) * tau),
      shine: arc(f, 0.5, 0.9),
      joy: span(f, 0.6, 0.64, 0.8, 0.84),
    }),
  },
  // The finale: she spirals up into the air, opens everything to the viewer in
  // a blaze of light, and comes down to a bow.
  celebrate: {
    seconds: 5.2,
    act: (f) => ({
      squash: 0.14 * arc(f, 0.02, 0.13) + 0.1 * arc(f, 0.86, 0.98),
      lift: 1.15 * Math.sin(clamp((f - 0.1) / 0.78, 0, 1) * pi) ** 0.7,
      turn: 2 * tau * ease((f - 0.12) / 0.32),
      spread: span(f, 0.08, 0.2, 0.8, 0.95),
      both: span(f, 0.12, 0.24, 0.72, 0.84),
      flutter: 0.2 * span(f, 0.1, 0.2, 0.36, 0.44) + 0.12 * span(f, 0.44, 0.5, 0.78, 0.9),
      nod: -0.2 * arc(f, 0.4, 0.85) + 0.5 * arc(f, 0.88, 1),
      shine: span(f, 0.1, 0.25, 0.8, 1),
      wag: span(f, 0.1, 0.2, 0.8, 0.95),
      joy: span(f, 0.46, 0.5, 0.74, 0.8),
    }),
  },
  // Three things two friends do together. `side` is where the friend stands and
  // `to` how far to turn her way: the long-bodied first pets already look there,
  // so they turn a little towards the viewer instead.
  highfive: { seconds: 2.6, act: (f, side, to) => ({ turn: to * 0.62 * span(f, 0, 0.18, 0.8, 1), raise: span(f, 0.16, 0.34, 0.56, 0.72), lean: 0.12 * arc(f, 0.25, 0.6), lift: 0.3 * arc(f, 0.3, 0.55), joy: span(f, 0.44, 0.47, 0.86, 0.92), wag: span(f, 0.4, 0.5, 0.85, 1), spread: 0.6 * span(f, 0.3, 0.44, 0.6, 0.8), shine: arc(f, 0.36, 0.62) }) },
  nuzzle: { seconds: 3.2, act: (f, side, to) => ({ turn: to * 0.85 * span(f, 0, 0.2, 0.84, 1), nod: 0.3 * span(f, 0.12, 0.3, 0.76, 0.92), tilt: -side * 0.34 * span(f, 0.16, 0.34, 0.7, 0.88) + 0.07 * Math.sin(f * tau * 3) * span(f, 0.3, 0.4, 0.66, 0.76), lean: 0.16 * span(f, 0.12, 0.3, 0.74, 0.9), joy: span(f, 0.3, 0.34, 0.76, 0.82), wag: span(f, 0.25, 0.4, 0.8, 1), shine: 0.7 * arc(f, 0.3, 0.8) }) },
  duet: { seconds: 5, act: (f, side) => ({ turn: side * (0.4 * Math.sin(clamp(f / 0.5, 0, 1) * tau * 2) + tau * ease((f - 0.52) / 0.3)), roll: 0.17 * Math.sin(clamp(f / 0.5, 0, 1) * tau * 2), lift: 0.24 * Math.abs(Math.sin(clamp(f / 0.5, 0, 1) * tau * 2)) + 0.5 * arc(f, 0.52, 0.84), spread: span(f, 0.44, 0.56, 0.8, 0.94), both: span(f, 0.5, 0.58, 0.76, 0.86), wag: arc(f, 0, 1), nod: 0.6 * arc(f, 0.86, 1), joy: span(f, 0.54, 0.57, 0.84, 0.88), shine: arc(f, 0.45, 0.9) }) },
};
export const together = ['highfive', 'nuzzle', 'duet'];
export const lasts = (name) => moves[name]?.seconds ?? 0;
export const gesture = (name, f, side = 1, long = 0) => ({ ...calm, ...moves[name]?.act(clamp(f, 0, 1), side, long ? -0.4 * side : side) });
// How far apart they stand for it, before the length of a grown body is added.
export const apart = { highfive: 2.35, nuzzle: 1.9, duet: 3.3 };

// What a tap on a second companion does at each stage, and the word for it.
export function signature(stage) {
  if (stage >= 20) return { moves: ['celebrate', 'dance'], icon: 'star', label: 'לחגוג' };
  if (stage >= 18) return { moves: ['dance'], icon: 'dance', label: 'לרקוד' };
  if (stage >= 16) return { moves: ['flourish'], icon: 'star', label: 'קסם' };
  if (stage >= 14) return { moves: ['curious', 'hello'], icon: 'greet', label: 'שלום' };
  return { moves: ['hello'], icon: 'greet', label: 'שלום' };
}
