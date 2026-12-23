import {englishWords, vocabulary, REVIEW_GAPS} from './vocabulary.mjs';

// At most one small refreshed-set snapshot per child. It keeps the exact
// selection stable even if a submission changes the review queue.
// A stored selection is used only if every card is a known vocabulary index.
// Otherwise the regular queue is shown and the stored row is left untouched.
function readWords(text) {
  try {
    const words=JSON.parse(text);
    if(Array.isArray(words) && words.every(w=>w && Number.isInteger(w.index) && vocabulary[w.index]
      && typeof w.word==='string'))return words;
  } catch {}
  return null;
}
const statesFor=async(db,student)=>{
  const {results}=await db.prepare('SELECT word_index,repetitions,last_seen,next_due FROM english_progress WHERE student=?').bind(student).all();
  return results;
};
export async function savedEnglishSet(db,student,day,version=0) {
  if(!version)return null;
  const row=await db.prepare('SELECT words FROM refreshed_english WHERE student=? AND day=? AND version=?').bind(student,day,version).first();
  if(!row)return null;
  const words=readWords(row.words);
  if(!words)console.warn('Unreadable refreshed English set kept unchanged',student,day,version);
  return words;
}
export async function dailyEnglish(db,student,day,count,version=0) {
  if(!count)return [];
  return await savedEnglishSet(db,student,day,version) ?? englishWords(day,count,await statesFor(db,student),[],student);
}
export async function refreshedEnglish(db,student,day,count,previous) {
  if(!count)return [];
  return englishWords(day,count,await statesFor(db,student),previous.map(w=>w.index),student);
}

// A single small row per word per child. Reopening the page, changing math
// sets or retrying a submission on the same date never counts another review.
// Early extra practice is allowed but does not advance the due schedule.
export async function recordEnglish(db,student,day,words) {
  const indices=[...new Set((words??[]).map(w=>w.index).filter(i=>Number.isInteger(i)&&i>=0&&i<vocabulary.length))];
  if(!indices.length)return;
  const gapCases=REVIEW_GAPS.slice(1).map((gap,i)=>"WHEN "+(i+1)+" THEN '+"+gap+" days'").join(' ');
  const sql=`INSERT INTO english_progress(student,word_index,repetitions,last_seen,next_due)
      VALUES(?,?,1,?,date(?,'+${REVIEW_GAPS[0]} day'))
      ON CONFLICT(student,word_index) DO UPDATE SET
      repetitions=CASE WHEN english_progress.next_due<=excluded.last_seen
        THEN english_progress.repetitions+1 ELSE english_progress.repetitions END,
      next_due=CASE WHEN english_progress.next_due<=excluded.last_seen
        THEN date(excluded.last_seen,CASE english_progress.repetitions ${gapCases} ELSE '+${REVIEW_GAPS.at(-1)} days' END)
        ELSE english_progress.next_due END,
      last_seen=excluded.last_seen
      WHERE english_progress.last_seen<excluded.last_seen`;
  const statements=indices.map(index=>db.prepare(sql).bind(student,index,day,day));
  if(typeof db.batch==='function')await db.batch(statements);
  else for(const statement of statements)await statement.run();
}
