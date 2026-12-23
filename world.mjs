// Legacy daily rewards remain intact. New rewards are keyed by child, day,
// set version and subject, so multiple approved sets may grow on one day.
// Only tiny keys are retained, never answer text.
import { tables, runBatch, COMMAND_RETENTION_DAYS } from './schema.mjs';
import { extendVisit } from './game-time.mjs';
import { VISUAL_STAGE_CAP } from './public/progression.js';
export const SUBJECTS = {math:'חשבון',english:'אנגלית',reading:'שפה'};
// The parent table's visual maximum. Raw totals are never capped.
export const MAX_WORLD_LEVEL = VISUAL_STAGE_CAP;
// Kept as named exports for tests that build legacy snapshots.
export const approvalSchema = tables.world_approvals;
export const setApprovalSchema = tables.world_set_approvals;
const pruned = new WeakMap();

export async function prunePast(db, day) {
  if (pruned.get(db) === day) return;
  await db.prepare('DELETE FROM daily WHERE day < ? AND (submitted IS NULL OR details IS NULL)').bind(day).run();
  // Reviewed partial work can remain open during its day; remove it once
  // the day has passed. Never discard a separate unreviewed submission.
  const {results}=await db.prepare('SELECT student,day,version,submitted,score,details FROM daily WHERE day < ? AND details IS NOT NULL').bind(day).all();
  for(const row of results)await finishReview(db,row.student,row.day,day,row.version,true);
  // Idempotency keys only need to outlive a retry, not the family history.
  for(const keys of ['parent_commands','game_bonus','voice_receipts'])
    await db.prepare('DELETE FROM '+keys+' WHERE day < date(?, ?)').bind(day,'-'+COMMAND_RETENTION_DAYS+' days').run();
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
  return !!saved && eligibleSubjects(saved).length>0 && mathAnswered(saved)===saved.math.length &&
    practicedWords(saved).length===(saved.english??[]).length &&
    (!saved.reading || Boolean(saved.reading.response?.trim()));
}

export const blankProgress = () => ({math:0,english:0,reading:0});
function collect(results, student) {
  const progress={beginner:blankProgress(),advanced:blankProgress()};
  for (const row of results) {
    if(Object.hasOwn(progress,row.student) && Object.hasOwn(SUBJECTS,row.subject)) progress[row.student][row.subject]+=Number(row.count);
  }
  return student ? progress[student] : progress;
}
// Authoritative totals on a migrated database: at most six counter rows and
// six manual rows, independent of how long the family has used the app.
const counterRows = `SELECT student,subject,earned AS count FROM world_progress
    UNION ALL SELECT student,subject,count FROM world_manual_progress`;
export async function allProgress(db) {
  const {results}=await db.prepare(counterRows).all();
  return collect(results);
}
export async function studentProgress(db,student) {
  const {results}=await db.prepare(`SELECT student,subject,earned AS count FROM world_progress WHERE student=?
    UNION ALL SELECT student,subject,count FROM world_manual_progress WHERE student=?`).bind(student,student).all();
  return collect(results,student);
}
// The original ledger computation, to audit the counters and to rehearse a
// migration.
export async function ledgerProgress(db, {manual=true, sets=true}={}) {
  const {results} = await db.prepare(`SELECT student,subject,COUNT(*) AS count FROM (
    SELECT student,subject FROM world_approvals
    ${sets ? 'UNION ALL SELECT student,subject FROM world_set_approvals WHERE credited=1' : ''}
  ) GROUP BY student,subject
  ${manual ? 'UNION ALL SELECT student,subject,count FROM world_manual_progress' : ''}`).all();
  return collect(results);
}
// Returns every (student, subject) whose counter differs from its ledgers.
export async function auditProgress(db) {
  const [counted,ledger]=await Promise.all([allProgress(db),ledgerProgress(db)]);
  const mismatches=[];
  for(const student of Object.keys(ledger)) for(const subject of Object.keys(SUBJECTS)) {
    if(counted[student][subject]!==ledger[student][subject])
      mismatches.push({student,subject,counter:counted[student][subject],ledger:ledger[student][subject]});
  }
  return mismatches;
}

// A parent +1 is recorded as an idempotent command. The parent_commands
// trigger increments the aggregate counter in the same statement, so a
// retried command ID never awards twice and an old Worker's direct upsert
// still lands in the same six counters during a rolling deploy.
// A +1 that completes a series also lengthens a visit that is running.
export async function awardManualProgress(db,student,subject,command,day,now) {
  const [result]=await runBatch(db,[db.prepare(`INSERT INTO parent_commands(id,kind,student,subject,day)
    VALUES (?,'manual',?,?,?) ON CONFLICT(id) DO NOTHING`).bind(command,student,subject,day),extendVisit(db,student,now)]);
  const row=await db.prepare('SELECT kind,student,subject FROM parent_commands WHERE id=?').bind(command).first();
  const same=row?.kind==='manual' && row.student===student && row.subject===subject;
  return {applied:same && Number(result?.meta?.changes ?? result?.changes ?? 0)>0, conflict:!same,
    progress:await studentProgress(db,student)};
}

export async function approvedFor(db,student,day) {
  const {results}=await db.prepare('SELECT subject FROM world_approvals WHERE student=? AND day=?').bind(student,day).all();
  return new Set(results.map(r=>r.subject));
}

export const submittedFor = (db,student,day,version) => db.prepare(
  'SELECT student,day,version,submitted,score,details FROM daily WHERE student=? AND day=? AND version=? AND submitted IS NOT NULL'
).bind(student,day,version).first();

const isSubject = s => Object.hasOwn(SUBJECTS,s);
const optionalArray = (value, valid) => value===undefined || (Array.isArray(value) && value.every(valid));
// Snapshots are validated on read, leniently enough for every historical
// shape (math-only array, math+English, +reading, +review/rejection state).
// A snapshot that cannot be read is reported as damaged and is never
// overwritten, pruned or silently replaced.
export function parseSubmission(details) {
  let saved;
  try { saved=JSON.parse(details); } catch { return null; }
  if(Array.isArray(saved)) saved={math:saved,english:[]};
  if(!saved || typeof saved!=='object') return null;
  const mathOk=Array.isArray(saved.math) && saved.math.every(q=>q && typeof q==='object' &&
    typeof q.question==='string' && Number.isSafeInteger(q.expected) &&
    (q.answer===null || q.answer===undefined || Number.isFinite(q.answer)));
  const englishOk=optionalArray(saved.english,w=>w && typeof w==='object' && Number.isInteger(w.index));
  const readingOk=saved.reading==null || (typeof saved.reading==='object' &&
    (saved.reading.response===undefined || typeof saved.reading.response==='string'));
  if(!mathOk || !englishOk || !readingOk || !optionalArray(saved.englishPracticed,Number.isInteger)
    || !optionalArray(saved.reviewedSubjects,isSubject) || !optionalArray(saved.rejectedSubjects,isSubject)) return null;
  return saved;
}
export const damaged = Object.freeze({damaged:true,math:[],english:[],englishPracticed:[],reading:null,reviewedSubjects:[]});
export function decodeSubmission(row) {
  if(!row?.details) return null;
  const saved=parseSubmission(row.details);
  if(saved) return saved;
  console.warn('Unreadable submission snapshot kept unchanged', row.student, row.day, row.version);
  return damaged;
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
  const saved=decodeSubmission(row);
  if(saved.damaged)return;
  const subjects=eligibleSubjects(saved);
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
    if(saved.damaged) { pending.push({row,saved,status:{}}); continue; }
    const approved=await submissionApprovals(db,row,saved);
    const subjects=eligibleSubjects(saved).filter(s=>!saved.rejectedSubjects?.includes(s));
    const status=Object.fromEntries(subjects.map(s=>[s,approved.has(s)]));
    if(subjects.some(s=>!status[s]))pending.push({row,saved,status});
  }
  return pending;
}
