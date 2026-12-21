import { giftId, validateGifts } from './gift-rules.js';
import { children, levels, other, subjects } from './catalog.js';

// Cache only in memory. The server chooses the player and returns only the
// visual levels for the other island. The homework endpoint stays unchanged.
export function decode(data) {
  const valid = (p) => subjects.every((s) => Number.isSafeInteger(p?.[s]) && p[s] >= 0);
  if (!Object.hasOwn(children, data?.student) || !valid(data.progress) || !valid(data.visit))
    throw Error('invalid world');
  return {
    player: data.student,
    gifts: validateGifts(data.gifts === undefined ? [] : data.gifts),
    islands: {
      [data.student]: levels(data.progress),
      [other(data.student)]: levels(data.visit),
    },
  };
}
export async function readWorld(key, signal, request = fetch) {
  if (!/^[a-f0-9]{64}$/.test(key)) throw Error('link');
  const response = await request('/api/world?game=1', {
    method: 'GET',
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
    validateGifts(result.gifts);
    if (!response.ok && !result.error) throw Error('retry');
    return result;
  } catch (error) {
    const snapshot = await refresh({ reconcile: true });
    if (!snapshot) throw error;
    const { player, gifts } = snapshot;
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
export function watchWorld(onWorld, onError) {
  const key = new URLSearchParams(location.hash.slice(1)).get('key');
  let inFlight,
    previous,
    stopped = false;
  function refresh({ reconcile = false } = {}) {
    if (stopped || (document.hidden && !reconcile)) return;
    // A poll already in progress may predate the write. Queue one read
    // behind it even in a hidden tab. Ordinary events share the latest read.
    if (inFlight && !reconcile) return inFlight;
    const next = inFlight ? inFlight.then(() => stopped ? undefined : read()) : read();
    const current = next.finally(() => {
      if (inFlight === current) inFlight = undefined;
    });
    inFlight = current;
    return current;
  }
  async function read() {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const data = await readWorld(key, ctrl.signal);
      // An item movement must never remount the world, even halfway across.
      const value = JSON.stringify([data.player, data.islands]);
      onWorld(data, value !== previous);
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
