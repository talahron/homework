// One reward per child, subject and Israel calendar date. No answer text is
// stored in this table; the graph of approvals is also the durable counter.
export const SUBJECTS = {math:'חשבון',english:'אנגלית',reading:'שפה'};
export const MAX_WORLD_LEVEL = 10;
export const approvalSchema = "CREATE TABLE IF NOT EXISTS world_approvals (student TEXT NOT NULL, day TEXT NOT NULL, subject TEXT NOT NULL CHECK(subject IN ('math','english','reading')), PRIMARY KEY(student,day,subject))";
const launchSchema = 'CREATE TABLE IF NOT EXISTS world_launch (id INTEGER PRIMARY KEY CHECK(id=1), starts TEXT NOT NULL)';
const pruned = new WeakMap();

export async function initWorld(db, day) {
  await db.prepare(approvalSchema).run();
  await db.prepare(launchSchema).run();
  await db.prepare('INSERT OR IGNORE INTO world_launch (id,starts) VALUES (1,?)').bind(day).run();
  // The owner requested removal of the previous submission history. Begin
  // approval tracking at first live use; don't award retroactive progress.
  await db.prepare('DELETE FROM daily WHERE day < (SELECT starts FROM world_launch WHERE id=1)').run();
}

export async function prunePast(db, day) {
  if (pruned.get(db) === day) return;
  // Already reviewed and unsubmitted past work is not history. Older versions
  // of the same day's submission are superseded, not retained.
  await db.prepare('DELETE FROM daily WHERE day < ? AND (submitted IS NULL OR details IS NULL)').bind(day).run();
  await db.prepare('DELETE FROM daily WHERE day < ? AND EXISTS (SELECT 1 FROM daily d2 WHERE d2.student=daily.student AND d2.day=daily.day AND d2.version>daily.version AND d2.submitted IS NOT NULL)').bind(day).run();
  pruned.set(db,day);
}

export function eligibleSubjects(saved) {
  if (!saved) return [];
  return ['math', ...(saved.english?.length ? ['english'] : []), ...(saved.reading ? ['reading'] : [])];
}

export const blankProgress = () => ({math:0,english:0,reading:0});
export async function allProgress(db) {
  const {results} = await db.prepare('SELECT student,subject,COUNT(*) AS count FROM world_approvals GROUP BY student,subject').all();
  const progress={beginner:blankProgress(),advanced:blankProgress()};
  for (const row of results) if(Object.hasOwn(progress,row.student) && Object.hasOwn(SUBJECTS,row.subject)) progress[row.student][row.subject] = row.count;
  return progress;
}

export async function studentProgress(db,student) {
  const {results} = await db.prepare('SELECT subject, COUNT(*) AS count FROM world_approvals WHERE student=? GROUP BY subject').bind(student).all();
  const result=blankProgress();
  for(const row of results) if(Object.hasOwn(SUBJECTS,row.subject)) result[row.subject]=row.count;
  return result;
}

export async function approvedFor(db,student,day) {
  const {results}=await db.prepare('SELECT subject FROM world_approvals WHERE student=? AND day=?').bind(student,day).all();
  return new Set(results.map(r=>r.subject));
}

export const latestSubmitted = (db,student,day) => db.prepare(
  'SELECT student,day,version,submitted,score,details FROM daily WHERE student=? AND day=? AND submitted IS NOT NULL ORDER BY version DESC LIMIT 1'
).bind(student,day).first();

export function decodeSubmission(row) {
  const saved=row?.details ? JSON.parse(row.details):null;
  return Array.isArray(saved)?{math:saved,english:[]}:saved;
}

// Strip the exercise text and answers only after all available subjects have
// been approved. A minimal current-day receipt prevents reopening completed
// work. Past receipts are deleted immediately; only approval keys remain.
export async function finishReview(db,student,reviewDay,today) {
  const row=await latestSubmitted(db,student,reviewDay);
  if(!row?.details) return;
  const subjects=eligibleSubjects(decodeSubmission(row));
  const approved=await approvedFor(db,student,reviewDay);
  if(subjects.length && subjects.every(s=>approved.has(s))) {
    if(reviewDay<today) {
      // Match the reviewed version to avoid removing a concurrent newer entry.
      await db.prepare('DELETE FROM daily WHERE student=? AND day=? AND version<=?').bind(student,reviewDay,row.version).run();
    } else {
      await db.prepare('UPDATE daily SET details=NULL WHERE student=? AND day=? AND version<=? AND submitted IS NOT NULL').bind(student,reviewDay,row.version).run();
    }
  }
}

export async function pendingReviews(db) {
  // Show only latest, not-yet-fully-approved submissions, never history.
  const {results}=await db.prepare(`SELECT student,day,version,submitted,score,details FROM daily d
    WHERE d.submitted IS NOT NULL AND d.details IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM daily newer WHERE newer.student=d.student AND newer.day=d.day AND newer.version>d.version AND newer.submitted IS NOT NULL)
    ORDER BY day ASC,student ASC`).all();
  const {results:approvalRows}=await db.prepare(`SELECT a.student,a.day,a.subject FROM world_approvals a
    WHERE EXISTS (SELECT 1 FROM daily d WHERE d.student=a.student AND d.day=a.day AND d.details IS NOT NULL)`).all();
  const approved=new Set(approvalRows.map(a=>[a.student,a.day,a.subject].join(':')));
  return results.flatMap(row => {
    const saved=decodeSubmission(row);
    const subjects=eligibleSubjects(saved);
    const status=Object.fromEntries(subjects.map(s=>[s,approved.has([row.student,row.day,s].join(':'))]));
    return subjects.some(s=>!status[s]) ? [{row,saved,status}] : [];
  });
}
