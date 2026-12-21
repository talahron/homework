// Legacy daily rewards remain intact. New rewards are keyed by child, day,
// set version and subject, so multiple approved sets may grow on one day.
// Only tiny keys are retained, never answer text.
export const SUBJECTS = {math:'חשבון',english:'אנגלית',reading:'שפה'};
export const MAX_WORLD_LEVEL = 10;
export const approvalSchema = "CREATE TABLE IF NOT EXISTS world_approvals (student TEXT NOT NULL, day TEXT NOT NULL, subject TEXT NOT NULL CHECK(subject IN ('math','english','reading')), PRIMARY KEY(student,day,subject))";
export const setApprovalSchema = "CREATE TABLE IF NOT EXISTS world_set_approvals (student TEXT NOT NULL, day TEXT NOT NULL, version INTEGER NOT NULL, subject TEXT NOT NULL CHECK(subject IN ('math','english','reading')), credited INTEGER NOT NULL CHECK(credited IN (0,1)), PRIMARY KEY(student,day,version,subject))";
// Manual practice awards are independent of submissions: just six possible counters.
const manualSchema = "CREATE TABLE IF NOT EXISTS world_manual_progress (student TEXT NOT NULL, subject TEXT NOT NULL CHECK(subject IN ('math','english','reading')), count INTEGER NOT NULL CHECK(count>0), PRIMARY KEY(student,subject))";
const launchSchema = 'CREATE TABLE IF NOT EXISTS world_launch (id INTEGER PRIMARY KEY CHECK(id=1), starts TEXT NOT NULL)';
const pruned = new WeakMap();

export async function initWorld(db, day) {
  await db.prepare(approvalSchema).run();
  await db.prepare(setApprovalSchema).run();
  await db.prepare(manualSchema).run();
  await db.prepare(launchSchema).run();
  // A previously reviewed, still-open subject already earned its legacy
  // reward. Reserve that exact set key without counting the reward twice.
  // New approvals write the set key atomically with their review flag, so
  // this is idempotent on every Worker instance and never changes a key.
  await db.prepare(`INSERT OR IGNORE INTO world_set_approvals(student,day,version,subject,credited)
    SELECT d.student,d.day,d.version,a.subject,0 FROM daily d JOIN world_approvals a
      ON a.student=d.student AND a.day=d.day
    WHERE d.details IS NOT NULL AND d.submitted IS NOT NULL
      AND (json_type(d.details,'$.reviewedSubjects') IS NULL OR EXISTS
        (SELECT 1 FROM json_each(d.details,'$.reviewedSubjects') WHERE value=a.subject))`).run();
  await db.prepare('INSERT OR IGNORE INTO world_launch (id,starts) VALUES (1,?)').bind(day).run();
  // The owner requested removal of the previous submission history. Begin
  // approval tracking at first live use; don't award retroactive progress.
  await db.prepare('DELETE FROM daily WHERE day < (SELECT starts FROM world_launch WHERE id=1)').run();
}

export async function prunePast(db, day) {
  if (pruned.get(db) === day) return;
  await db.prepare('DELETE FROM daily WHERE day < ? AND (submitted IS NULL OR details IS NULL)').bind(day).run();
  // Reviewed partial work can remain open during its day; remove it once
  // the day has passed. Never discard a separate unreviewed submission.
  const {results}=await db.prepare('SELECT student,day,version,submitted,score,details FROM daily WHERE day < ? AND details IS NOT NULL').bind(day).all();
  for(const row of results)await finishReview(db,row.student,row.day,day,row.version,true);
  pruned.set(db,day);
}

export const mathAnswered = saved => (saved?.math ?? []).filter(q=>Number.isSafeInteger(q.answer)).length;
export function practicedWords(saved) {
  const words=saved?.english ?? [];
  if(!Array.isArray(saved?.englishPracticed))return words; // legacy full submission
  const practiced=new Set(saved.englishPracticed);
  return words.filter(w=>practiced.has(w.index));
}
export function eligibleSubjects(saved) {
  if (!saved) return [];
  return [...(mathAnswered(saved)>0 ? ['math'] : []),
    ...(practicedWords(saved).length ? ['english'] : []),
    ...(saved.reading?.response?.trim() ? ['reading'] : [])];
}
export function completeSubmission(saved) {
  return !!saved && saved.math.length>0 && mathAnswered(saved)===saved.math.length &&
    practicedWords(saved).length===(saved.english??[]).length &&
    (!saved.reading || Boolean(saved.reading.response?.trim()));
}

export const blankProgress = () => ({math:0,english:0,reading:0});
// All three renderers use the same total. A pre-migration game-only read can
// safely omit the manual table until the first normal worksheet/parent request.
const progressRows = (includeManual=true) => `SELECT student,subject,1 AS amount FROM world_approvals
    UNION ALL SELECT student,subject,1 AS amount FROM world_set_approvals WHERE credited=1
    ${includeManual ? 'UNION ALL SELECT student,subject,count AS amount FROM world_manual_progress' : ''}`;
export async function allProgress(db,includeManual=true) {
  const {results} = await db.prepare(`SELECT student,subject,SUM(amount) AS count FROM (
    ${progressRows(includeManual)}
  ) GROUP BY student,subject`).all();
  const progress={beginner:blankProgress(),advanced:blankProgress()};
  for (const row of results) if(Object.hasOwn(progress,row.student) && Object.hasOwn(SUBJECTS,row.subject)) progress[row.student][row.subject] = row.count;
  return progress;
}

export async function studentProgress(db,student) {
  const {results} = await db.prepare(`SELECT subject,SUM(amount) AS count FROM (
    ${progressRows()}
  ) WHERE student=? GROUP BY subject`).bind(student).all();
  const result=blankProgress();
  for(const row of results) if(Object.hasOwn(SUBJECTS,row.subject)) result[row.subject]=row.count;
  return result;
}

export async function awardManualProgress(db,student,subject) {
  // An atomic upsert also counts simultaneous explicit awards from both parents.
  await db.prepare(`INSERT INTO world_manual_progress(student,subject,count) VALUES (?,?,1)
    ON CONFLICT(student,subject) DO UPDATE SET count=count+1`).bind(student,subject).run();
  return studentProgress(db,student);
}

export async function approvedFor(db,student,day) {
  const {results}=await db.prepare('SELECT subject FROM world_approvals WHERE student=? AND day=?').bind(student,day).all();
  return new Set(results.map(r=>r.subject));
}

export const submittedFor = (db,student,day,version) => db.prepare(
  'SELECT student,day,version,submitted,score,details FROM daily WHERE student=? AND day=? AND version=? AND submitted IS NOT NULL'
).bind(student,day,version).first();

export function decodeSubmission(row) {
  const saved=row?.details ? JSON.parse(row.details):null;
  return Array.isArray(saved)?{math:saved,english:[]}:saved;
}

// Legacy snapshots used the daily reward as their review flag. New snapshots
// keep approval state per submission, independent of the once-a-day reward.
export async function submissionApprovals(db,row,saved=decodeSubmission(row)) {
  if(Array.isArray(saved?.reviewedSubjects))return new Set(saved.reviewedSubjects);
  return approvedFor(db,row.student,row.day);
}

export async function finishReview(db,student,reviewDay,today,version,pruning=false) {
  const row=await submittedFor(db,student,reviewDay,version);
  if(!row?.details)return;
  const saved=decodeSubmission(row), subjects=eligibleSubjects(saved);
  const approved=await submissionApprovals(db,row,saved);
  // A rejection never authorizes discarding an active worksheet. Only
  // the existing past-day pruning pass may retire a closed rejected set.
  const rejected=saved.rejectedSubjects??[];
  if(!subjects.length || !subjects.every(s=>approved.has(s) ||
    (pruning && reviewDay<today && rejected.includes(s))))return;
  const newer=await db.prepare('SELECT version FROM daily WHERE student=? AND day=? AND version>? LIMIT 1').bind(student,reviewDay,version).first();
  if(reviewDay<today || newer) {
    await db.prepare('DELETE FROM daily WHERE student=? AND day=? AND version=? AND details=?').bind(student,reviewDay,version,row.details).run();
  } else if(completeSubmission(saved)) {
    // Keep the minimal current-day receipt, but allow approved *partial* work
    // to remain editable until the missing sections are submitted.
    await db.prepare('UPDATE daily SET details=NULL WHERE student=? AND day=? AND version=? AND details=?').bind(student,reviewDay,version,row.details).run();
  }
}

export async function pendingReviews(db) {
  const {results}=await db.prepare(`SELECT student,day,version,submitted,score,details FROM daily
    WHERE submitted IS NOT NULL AND details IS NOT NULL ORDER BY day ASC,student ASC,version ASC`).all();
  const pending=[];
  for(const row of results) {
    const saved=decodeSubmission(row);
    const approved=await submissionApprovals(db,row,saved);
    const subjects=eligibleSubjects(saved).filter(s=>!saved.rejectedSubjects?.includes(s));
    const status=Object.fromEntries(subjects.map(s=>[s,approved.has(s)]));
    if(subjects.some(s=>!status[s]))pending.push({row,saved,status});
  }
  return pending;
}
