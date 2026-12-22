import { change, spacing } from './public/game/gift-rules.js';
import { tables } from './schema.mjs';

const schema = tables.game_gifts;
export async function readGifts(db) {
  const { results } = await db
    .prepare('SELECT id,creator,source,version,holder,island,x,z FROM game_gifts ORDER BY id')
    .all();
  return results;
}
export async function updateGift(db, student, world, command) {
  const { gift: g, status, error } = change(world.gifts, student, world.progress, command);
  if (!g) return { status, body: { error, gifts: world.gifts } };
  let result;
  if (command.op === 'make') {
    // Only a valid explicit first gift can initialize this isolated table.
    if (!world.gifts.length) await db.prepare(schema).run();
    result = await db
      .prepare(
        `INSERT OR IGNORE INTO game_gifts(id,creator,source,version,holder)
      VALUES(?,?,?,1,?)`,
      )
      .bind(g.id, student, g.source, student)
      .run();
  } else if (command.op === 'take') {
    result = await db
      .prepare(
        `UPDATE OR IGNORE game_gifts SET holder=?,island=NULL,x=NULL,z=NULL,version=version+1
      WHERE id=? AND version=? AND island=? AND holder IS NULL`,
      )
      .bind(student, g.id, command.version, student)
      .run();
  } else {
    // Also protect the target patch of grass if both children place gifts
    // in the same spot at the same time.
    result = await db
      .prepare(
        `UPDATE game_gifts SET holder=NULL,island=?,x=?,z=?,version=version+1
      WHERE id=? AND version=? AND holder=?
      AND NOT EXISTS (SELECT 1 FROM game_gifts WHERE island=? AND
        ((x-?)*(x-?) + (z-?)*(z-?)) < ?)`,
      )
      .bind(g.island, g.x, g.z, g.id, command.version, student, g.island, g.x, g.x, g.z, g.z, spacing * spacing)
      .run();
  }
  const ok = (result.meta?.changes ?? result.changes) === 1;
  const gifts = await readGifts(db);
  return ok ? { status: 200, body: { gifts } } : { status: 409, body: { error: 'changed', gifts } };
}
