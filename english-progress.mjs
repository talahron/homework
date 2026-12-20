import {englishWords, vocabulary, REVIEW_GAPS} from './vocabulary.mjs';

export const englishProgressSchema = 'CREATE TABLE IF NOT EXISTS english_progress (student TEXT NOT NULL, word_index INTEGER NOT NULL, repetitions INTEGER NOT NULL, last_seen TEXT NOT NULL, next_due TEXT NOT NULL, PRIMARY KEY(student,word_index))';
const statesFor=async(db,student)=>{
  const {results}=await db.prepare('SELECT word_index,repetitions,last_seen,next_due FROM english_progress WHERE student=?').bind(student).all();
  return results;
};
export async function dailyEnglish(db,student,day,count) {
  if(!count)return [];
  return englishWords(day,count,await statesFor(db,student));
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
