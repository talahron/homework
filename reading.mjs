import { READING_BANK } from './reading-bank.mjs';
import { LEGACY_READING_BANK } from './reading-bank-legacy.mjs';

export const READING_LEVELS = {easy:'קל', medium:'בינוני', hard:'קשה'};
export const MAX_READING_ANSWER = 500;
export const defaultReadingLevel = student => student === 'advanced' ? 'medium' : 'easy';

// A one-time calendar cutover keeps worksheets and drafts that were already
// open on rollout day unchanged. Saved submissions keep their own full
// passage/question/answer snapshots, independent of either bank.
export const ADVENTURE_START_DAY = '2026-12-23';
// Stable daily rotation: no repeat until a level's bank cycles. Keep bank order
// stable and append new passages; persisted submissions are independent snapshots.
export function readingFor(day, level, version=0) {
  if (level==='off') return null;
  const adventure = day >= ADVENTURE_START_DAY;
  const bank = (adventure ? READING_BANK : LEGACY_READING_BANK)[level];
  if (!bank?.length) throw new Error('Reading level has no content');
  const epoch = Math.floor((Date.parse(day+'T00:00:00Z') - (adventure ? Date.parse(ADVENTURE_START_DAY+'T00:00:00Z') : Date.UTC(2026,11,19)))/86400000);
  // Jump within the bank on a manual reset; ordinary days keep rotating by date.
  const offset=epoch+7*version;
  return {...bank[((offset % bank.length)+bank.length)%bank.length],level};
}

// The reference answer stays server-side until shown to the parent.
export function publicReading(reading) {
  if (!reading) return null;
  const {id,level,title,passage,question,response} = reading;
  return {id,level,title,passage,question,response:response ?? ''};
}
