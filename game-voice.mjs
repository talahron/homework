// Voice bubbles. A child speaks for five seconds into the bubble blower of her
// world. Her real voice then waits in the world of her sister until she has
// heard it to the end, and is deleted.
//
// Nothing here is an inbox. Who receives a bubble follows from who sends it,
// and at most one waits for each child, so `voice_bubbles` never has more than
// two rows. `voice_receipts` is the memory that a repeated request needs, and
// it knows nothing of the voice: what was delivered once is not delivered
// again, even when her sister has already heard it.
import { heaviest, longest } from './public/game/voice-rules.js';
import { changes, runBatch } from './schema.mjs';

const sister = { beginner: 'advanced', advanced: 'beginner' };

// The sound of a bubble as browsers record it: WebM with a single Opus track.
// Returns how many milliseconds it plays, or 0 for anything else. Only what is
// checked is read; the elements of a file follow each other as id, size and
// content, and those that hold others are simply entered.
const ids = { start: 0x1a45dfa3, type: 0x4282, segment: 0x18538067, tracks: 0x1654ae6b, track: 0xae, number: 0xd7, codec: 0x86, cluster: 0x1f43b675, group: 0xa0, block: 0xa1, simple: 0xa3 },
  enter = new Set([ids.start, ids.segment, ids.tracks, ids.track, ids.cluster, ids.group]);
export function soundLength(bytes) {
  const text = (part) => String.fromCharCode(...part);
  let at = 0,
    length = 0,
    webm = false,
    opus = false,
    tracks = 0,
    track = 0;
  // A number whose first byte tells how long it is. An id keeps that mark, a
  // size does not; all ones say "until the end", which only a holder may.
  function number(id) {
    const lead = Math.clz32(bytes[at]) - 24,
      n = lead + 1;
    if (n > (id ? 4 : 8) || at + n > bytes.length) return NaN;
    let value = id ? bytes[at] : bytes[at] & (0xff >> n),
      open = !id && value === 0xff >> n;
    for (let i = 1; i < n; i++) {
      value = value * 256 + bytes[at + i];
      open &&= bytes[at + i] === 0xff;
    }
    at += n;
    return open ? Infinity : value;
  }
  while (at < bytes.length) {
    const first = !at,
      id = number(true),
      size = number(false);
    if (Number.isNaN(id + size) || first !== (id === ids.start)) return 0;
    if (id === ids.track) tracks++;
    if (enter.has(id)) continue;
    const part = bytes.subarray(at, at + size);
    if (part.length !== size) return 0;
    at += size;
    if (id === ids.type) webm = text(part) === 'webm';
    if (id === ids.number) track = 0x80 | part[0];
    if (id === ids.codec) opus = text(part) === 'A_OPUS';
    if (id !== ids.block && id !== ids.simple) continue;
    // One packet: the number of its track, two bytes of time, flags (none that
    // would put several packets into one block), then the sound itself.
    const [of, , , flags, head, frames] = part;
    if (head === undefined || of !== track || flags & 6) return 0;
    const kind = head >> 3,
      each = kind < 12 ? [10, 20, 40, 60][kind & 3] : kind < 16 ? [10, 20][kind & 1] : [2.5, 5, 10, 20][kind & 3],
      n = [1, 2, 2, frames & 63][head & 3];
    if (!n || n * each > 120) return 0;
    length += n * each;
  }
  return webm && opus && tracks === 1 ? length : 0;
}
export function isVoice(type, bytes) {
  if (!/^audio\/webm *(; *codecs="?opus"?)? *$/i.test(type ?? '') || bytes.length > heaviest) return false;
  const length = soundLength(bytes);
  return length > 0 && length <= longest * 1000;
}

// Which bubble waits for a child, and which of her own her sister has not
// heard yet. An index answers this: the recordings themselves are not touched.
export async function voiceSigns(db, student) {
  const { results } = await db.prepare('SELECT recipient,id FROM voice_bubbles').all(),
    of = (child) => results.find((row) => row.recipient === child)?.id ?? null;
  return { waiting: of(student), sent: of(sister[student]) };
}

// Sends a bubble. `id` was made by the page that recorded it. Asking again with
// the same one, because the answer was lost or from a second tab, is answered
// like the first time and sends nothing. A bubble that is still unheard stays:
// then nothing is saved, and the answer is false.
export async function sendVoice(db, student, id, bytes, day) {
  const to = sister[student];
  const [, , receipt] = await runBatch(db, [
    db
      .prepare('INSERT INTO voice_bubbles(recipient,id,audio) SELECT ?,?,? WHERE NOT EXISTS (SELECT 1 FROM voice_receipts WHERE id=?) ON CONFLICT(recipient) DO NOTHING')
      .bind(to, id, bytes, id),
    db
      .prepare('INSERT INTO voice_receipts(id,student,day) SELECT ?,?,? WHERE EXISTS (SELECT 1 FROM voice_bubbles WHERE recipient=? AND id=?) ON CONFLICT(id) DO NOTHING')
      .bind(id, student, day, to, id),
    db.prepare('SELECT student FROM voice_receipts WHERE id=?').bind(id),
  ]);
  return receipt.results[0]?.student === student;
}
// The recording, for the child it was sent to and nobody else.
export async function readVoice(db, student, id) {
  const row = await db.prepare('SELECT audio FROM voice_bubbles WHERE recipient=? AND id=?').bind(student, id).first();
  return row ? new Uint8Array(row.audio) : null;
}
// She has heard it to the end. Exactly this one is deleted, never a newer one.
export const forgetVoice = async (db, student, id) =>
  changes(await db.prepare('DELETE FROM voice_bubbles WHERE recipient=? AND id=?').bind(student, id).run()) > 0;
