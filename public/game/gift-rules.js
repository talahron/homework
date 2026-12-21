import { children, inventory } from './catalog.js';
import { walkX, walkZ } from './route.js';
import { clearGround } from './places.js';

// One cosmetic copy per source per child, no destructive operation. The
// source and its creator never change. Custody follows the landing island.
export const sources = Object.freeze({
  bloom: 'flower',
  rose: 'flower',
  violet: 'flower',
  tall: 'flower',
  ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => ['border' + i, 'flower'])),
  mushrooms: 'mushroom',
  crystals: 'crystal',
  geodes: 'crystal',
});
export const giftId = (creator, source) => creator + '.' + source;
export const spacing = 1.27;
const child = (v) => typeof v === 'string' && Object.hasOwn(children, v);
export function validPoint(x, z) {
  return (
    Number.isFinite(x) &&
    Number.isFinite(z) &&
    (x / (walkX - 1.35)) ** 2 + (z / (walkZ - 0.8)) ** 2 <= 1 &&
    clearGround(x, z)
  );
}
export function freePoint(rows, island, x, z) {
  return (
    validPoint(x, z) &&
    !rows.some((g) => g.island === island && (g.x - x) ** 2 + (g.z - z) ** 2 < spacing * spacing)
  );
}
export function validGift(g) {
  if (
    !child(g?.creator) ||
    typeof g.source !== 'string' ||
    !Object.hasOwn(sources, g.source) ||
    g.id !== giftId(g.creator, g.source) ||
    !Number.isSafeInteger(g.version) ||
    g.version < 1
  )
    return false;
  if (g.holder !== null) return child(g.holder) && g.island === null && g.x === null && g.z === null;
  return child(g.island) && Number.isFinite(g.x) && Number.isFinite(g.z);
}
export function validateGifts(rows) {
  if (!Array.isArray(rows) || rows.length > Object.keys(sources).length * 2 || !rows.every(validGift))
    throw Error('invalid gifts');
  const hands = rows.map((g) => g.holder).filter(Boolean);
  if (new Set(rows.map((g) => g.id)).size !== rows.length || new Set(hands).size !== hands.length)
    throw Error('conflicting gifts');
  return rows;
}
const hand = (holder) => ({ holder, island: null, x: null, z: null });
const fail = (status, error) => ({ status, error });
const busy = () => fail(409, 'changed');
const forbidden = () => fail(403, 'locked');
const invalid = () => fail(400, 'invalid');

// Used by the Worker and by the synthetic demo. The Worker also enforces
// races inside the write itself, independently of this snapshot.
export function change(rows, student, progress, cmd) {
  if (!child(student) || !cmd || typeof cmd !== 'object' || Array.isArray(cmd)) return invalid();
  const fields = (...keys) => Object.keys(cmd).every((k) => k === 'op' || keys.includes(k));
  const carrying = rows.some((g) => g.holder === student);
  if (cmd.op === 'make') {
    const { source } = cmd;
    if (!fields('source') || typeof source !== 'string' || !Object.hasOwn(sources, source)) return invalid();
    if (!inventory(student, progress).has(source)) return forbidden();
    const id = giftId(student, source);
    if (carrying || rows.some((g) => g.id === id)) return busy();
    return { gift: { id, creator: student, source, version: 1, ...hand(student) } };
  }
  if (!['take', 'put'].includes(cmd.op) || typeof cmd.id !== 'string' || !Number.isSafeInteger(cmd.version))
    return invalid();
  const g = rows.find((g) => g.id === cmd.id);
  if (!g || g.version !== cmd.version) return busy();
  const version = g.version + 1;
  if (cmd.op === 'take') {
    if (!fields('id', 'version')) return invalid();
    if (g.island !== student || g.holder !== null) return forbidden();
    if (carrying) return busy();
    return { gift: { ...g, version, ...hand(student) } };
  }
  const { island, x, z } = cmd;
  if (!fields('id', 'version', 'island', 'x', 'z') || !child(island) || !validPoint(x, z)) return invalid();
  if (g.holder !== student) return forbidden();
  if (!freePoint(rows, island, x, z)) return fail(409, 'occupied');
  return { gift: { ...g, version, island, x, z, holder: null } };
}
