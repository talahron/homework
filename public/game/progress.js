import { giftId, validateGifts } from './gift-rules.js';
import { children, levels, other, subjects } from './catalog.js';
import { sharedStage } from '../progression.js';

// Cache only in memory. The server chooses the player and returns only the
// visual levels for the other island. The homework endpoint stays unchanged.
// Without game time left there is no world in the answer, only the time.
export function decode(data) {
  const valid = (p) => subjects.every((s) => Number.isSafeInteger(p?.[s]) && p[s] >= 0),
    { left, running, sun } = data?.time ?? {},
    time = { left, running, sun };
  if (!Object.hasOwn(children, data?.student) || !(Number.isFinite(left) && left >= 0) || typeof running !== 'boolean' || !(sun >= 0 && sun <= 1))
    throw Error('invalid world');
  if (!left) return { player: data.student, time };
  if (!valid(data.progress) || !valid(data.visit)) throw Error('invalid world');
  // Which voice bubbles wait, once both worlds have a place for them. The
  // voices themselves are never part of this answer.
  const { waiting, sent } = data.voice ?? {},
    signs = data.voice && { voice: { waiting, sent } };
  if (signs && ![waiting, sent].every((id) => id === null || (typeof id === 'string' && /^[A-Za-z0-9-]{16,64}$/.test(id)))) throw Error('invalid world');
  return {
    player: data.student,
    time,
    ...signs,
    // What all three subjects have reached together: it teaches her companions
    // their magic. It is worked out here from her own totals.
    shared: sharedStage(data.progress),
    gifts: validateGifts(data.gifts === undefined ? [] : data.gifts),
    islands: {
      [data.student]: levels(data.progress),
      [other(data.student)]: levels(data.visit),
    },
  };
}
// Looking is free. With `enter` her time begins to run, and the answer is the
// same snapshot; while it runs already, that changes nothing.
export async function readWorld(key, signal, request = fetch, enter = false) {
  if (!/^[a-f0-9]{64}$/.test(key)) throw Error('link');
  const response = await request(enter ? '/api/game/enter' : '/api/world?game=1', {
    method: enter ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + key },
    cache: 'no-store',
    mode: 'same-origin',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    signal,
  });
  if (!response.ok) throw Error([401, 403].includes(response.status) ? 'link' : 'retry');
  return decode(await response.json());
}
// Only a deliberate action posts. Do not retry a possibly committed write.
// Refresh the authoritative snapshot on an uncertain response.
export async function sendGift(command, refresh) {
  const key = new URLSearchParams(location.hash.slice(1)).get('key');
  if (!/^[a-f0-9]{64}$/.test(key)) throw Error('link');
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch('/api/game/gift', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
      signal: controller.signal,
      cache: 'no-store',
      mode: 'same-origin',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
    });
    const result = await response.json();
    // Her time was over when it arrived. Nothing has moved.
    if (result.error === 'asleep') {
      refresh({ reconcile: true });
      return { error: 'asleep' };
    }
    validateGifts(result.gifts);
    if (!response.ok && !result.error) throw Error('retry');
    return result;
  } catch (error) {
    const snapshot = await refresh({ reconcile: true });
    if (!snapshot) throw error;
    const { player, gifts } = snapshot;
    // Whether it has moved she will see on her next visit.
    if (!gifts) return { error: 'asleep' };
    const id = command.op === 'make' ? giftId(player, command.source) : command.id;
    const found = gifts.find((row) => row.id === id);
    const applied =
      found &&
      found.version === (command.version ?? 0) + 1 &&
      (command.op === 'put'
        ? found.island === command.island && found.x === command.x && found.z === command.z
        : found.holder === player);
    return applied ? { gifts } : { gifts, error: 'changed' };
  } finally {
    clearTimeout(timer);
  }
}
export function watchWorld(onWorld, onError, clock = () => 0) {
  const key = new URLSearchParams(location.hash.slice(1)).get('key');
  let inFlight,
    previous,
    stopped = false;
  function refresh({ reconcile = false, enter = false } = {}) {
    if (stopped || (document.hidden && !reconcile && !enter)) return;
    // A poll already in progress may predate the write. Queue one read
    // behind it even in a hidden tab. Ordinary events share the latest read.
    if (inFlight && !reconcile && !enter) return inFlight;
    const next = inFlight ? inFlight.then(() => stopped ? undefined : read(enter)) : read(enter);
    const current = next.finally(() => {
      if (inFlight === current) inFlight = undefined;
    });
    inFlight = current;
    return current;
  }
  async function read(enter) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      // How much time is left counts from the question, not from the answer.
      const asked = clock();
      const data = await readWorld(key, ctrl.signal, undefined, enter);
      // An item movement must never remount the world, even halfway across.
      const value = data.islands ? JSON.stringify([data.player, data.islands, !!data.voice]) : previous;
      onWorld(data, value !== previous, asked);
      previous = value;
      return data;
    } catch (error) {
      stopped = error.message === 'link';
      onError(stopped, !!previous);
    } finally {
      clearTimeout(timer);
    }
  }
  window.addEventListener('hashchange', () => location.reload());
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('online', refresh);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) refresh();
  });
  setInterval(refresh, 20000);
  refresh();
  return refresh;
}
