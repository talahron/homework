import { READING_BANK } from './reading-bank.mjs';
import { LEGACY_READING_BANK } from './reading-bank-legacy.mjs';
import { MEDIUM_READING_BANK } from './reading-bank-medium.mjs';

export const READING_LEVELS = {easy:'קל', medium:'בינוני', hard:'קשה'};
export const MAX_READING_ANSWER = 500;
export const defaultReadingLevel = student => student === 'advanced' ? 'medium' : 'easy';

// A one-time calendar cutover keeps worksheets and drafts that were already
// open on rollout day unchanged. Saved submissions keep their own full
// passage/question/answer snapshots, independent of the current bank.
export const ADVENTURE_START_DAY = '2026-12-23';
export const DISTINCT_WORKSHEETS_START_DAY = '2026-12-24';
export const MEDIUM_READING_START_DAY = '2026-12-27';
// Stable daily rotation: no repeat until a level's bank cycles. Keep bank order
// stable and append new passages; persisted submissions are independent snapshots.
export function readingFor(day, level, version=0, student) {
  if (level==='off') return null;
  const adventure = day >= ADVENTURE_START_DAY;
  // Keep the exact old medium passages for existing worksheets and drafts.
  const bank = level==='medium' && day>=MEDIUM_READING_START_DAY
    ? MEDIUM_READING_BANK : (adventure ? READING_BANK : LEGACY_READING_BANK)[level];
  if (!bank?.length) throw new Error('Reading level has no content');
  const epoch = Math.floor((Date.parse(day+'T00:00:00Z') - (adventure ? Date.parse(ADVENTURE_START_DAY+'T00:00:00Z') : Date.UTC(2026,11,19)))/86400000);
  // Jump within the bank on a manual reset; ordinary days keep rotating by date.
  let offset=epoch+7*version;
  // Each child gets a separate rotating half of today's bank, even when
  // their refresh counts differ. Tomorrow the halves rotate; neither child
  // is permanently restricted to half the stories. Preserve older drafts.
  if(day>=DISTINCT_WORKSHEETS_START_DAY && (student==='beginner'||student==='advanced') && bank.length>=2) {
    const split=Math.floor(bank.length/2);
    const start=student==='beginner'?0:split;
    const size=student==='beginner'?split:bank.length-split;
    offset=epoch+start+(version%size);
  }
  return {...bank[((offset % bank.length)+bank.length)%bank.length],level};
}

// The reference answer stays server-side until shown to the parent.
export function publicReading(reading) {
  if (!reading) return null;
  const {id,level,title,passage,question,response} = reading;
  return {id,level,title,passage,question,response:response ?? ''};
}
