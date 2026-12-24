// Voice bubbles. A child speaks for five seconds into the bubble blower of her
// world. Her real voice then waits in the world of her sister until she has
// heard it to the end, and is deleted.
//
// Nothing here is an inbox. Who receives a bubble follows from who sends it,
// and at most one waits for each child, so `voice_bubbles` never has more than
// two rows. `voice_receipts` is the memory that a repeated request needs, and
// it knows nothing of the voice: what was delivered once is not delivered
// again, even when her sister has already heard it.
import { changes, runBatch } from './schema.mjs';

const sister = { beginner: 'advanced', advanced: 'beginner' };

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
// Her browser can make no sound of it, although all of it arrived. It would keep
// the only place that waits for her for good, so it is let go. `print` is the
// SHA-256 of what arrived, and only the very same recording goes: one that was
// damaged on its way stays, and can be heard another time.
export async function releaseVoice(db, student, id, print) {
  const sound = await readVoice(db, student, id);
  if (!sound) return true;
  const own = new Uint8Array(await crypto.subtle.digest('SHA-256', sound));
  if (Array.from(own, (byte) => byte.toString(16).padStart(2, '0')).join('') !== print) return false;
  await forgetVoice(db, student, id);
  return true;
}
