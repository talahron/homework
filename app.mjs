import { access } from './access.mjs';
import { defaultPlan, exercises, levels, MAX_QUESTIONS, topics, validatePlan } from './curriculum.mjs';
import {DEFAULT_ENGLISH_WORDS, MAX_ENGLISH_WORDS} from './vocabulary.mjs';
import {dailyEnglish, savedEnglishSet, refreshedEnglish, recordEnglish} from './english-progress.mjs';
import {readingFor, publicReading, MAX_READING_ANSWER, READING_LEVELS, defaultReadingLevel} from './reading.mjs';
import {SUBJECTS, MAX_WORLD_LEVEL, prunePast, allProgress, studentProgress, awardManualProgress, approvedFor, submittedFor, submissionApprovals, decodeSubmission, eligibleSubjects, finishReview, pendingReviews, practicedWords, mathAnswered, completeSubmission} from './world.mjs';
import {gameTables, gameWorld} from './game-world.mjs';
import {extendVisit, grantBonus, timeLeft, timeRows} from './game-time.mjs';
import {updateGift} from './game-gifts.mjs';
import {forgetVoice, readVoice, releaseVoice, sendVoice, voiceSigns} from './game-voice.mjs';
import {asVoice} from './voice-sound.mjs';
import {heaviest} from './public/game/voice-rules.js';
import {migrate, runBatch, changes, tables} from './schema.mjs';
export { exercises };

// Kept for tests that build legacy databases. The schema lives in schema.mjs.
export const schema = tables.daily;
const ready = new WeakSet();
const tracks = { beginner: 'יובל', advanced: 'שקד' };
const dateFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
});
export const israelDay = (date = new Date()) => dateFormat.format(date);
// Shift the Israel calendar date, not the local clock (which can change for DST).
const followingDay = day => new Date(Date.parse(day+'T00:00:00Z')+86400000).toISOString().slice(0,10);
const isStudent = id => Object.hasOwn(tracks, id);
const isAnswer = n => Number.isSafeInteger(n) && Math.abs(n) <= 100000;
const personal = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff' };
const asJSON = (value, status = 200) => Response.json(value, { status, headers: personal });
// Client-generated idempotency key for a parent command (UUID or hex).
const isCommand = id => typeof id === 'string' && /^[A-Za-z0-9-]{16,64}$/.test(id);
const commandFor = body => isCommand(body?.commandId) ? body.commandId : crypto.randomUUID();
const changed = 'ההגשה השתנתה. רעננו את המסך.';
const unreadable = 'לא הצלחנו לקרוא את ההגשה הזאת. היא נשמרה כמו שהיא.';

async function identify(request, keys) {
  const token = request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!token) return null;
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))), b => b.toString(16).padStart(2, '0')).join('');
  return Object.hasOwn(keys, hash) ? keys[hash] : null;
}

// One version read per Worker isolate. Pending migrations from schema.mjs
// are applied in order, each atomically with its version bump.
async function ensure(db,day) {
  if (!ready.has(db)) {
    await migrate(db,{day});
    ready.add(db);
  }
  await prunePast(db,day);
}
async function childTime(db,student,now) {
  const [progress,played]=await Promise.all([studentProgress(db,student),timeRows(db)]);
  return timeLeft(played[student],progress,now);
}
const latest = (db, student, day) => db.prepare(
  'SELECT version, submitted, score, details FROM daily WHERE student = ? AND day = ? ORDER BY version DESC LIMIT 1'
).bind(student, day).first();

async function planFor(db, student, day) {
  const row = await db.prepare(
    'SELECT plan FROM practice_plans WHERE student = ? AND starts <= ? ORDER BY starts DESC LIMIT 1'
  ).bind(student,day).first();
  if (!row) return null;
  // Validate on read too: an older or damaged plan falls back to defaults
  // for missing fields, or to the default plan, without being rewritten.
  let plan = null;
  try { plan = validatePlan({...JSON.parse(row.plan), student}); } catch {}
  if (!plan) console.warn('Unreadable practice plan kept unchanged', student);
  return plan;
}

// Older snapshots have math only, or math and English. Never add new sections retroactively.
const submission = decodeSubmission;
function safeRow(student, day, row, list, english = [], reading = null) {
  const reviewed=Boolean(row?.submitted && !row.details);
  const decoded = submission(row), saved = decoded?.damaged ? null : decoded;
  const details = saved?.math ?? [];
  const questions = details.length ? details.map(d => d.question) : list.map(([q]) => q);
  return { student, day, version: row?.version ?? 0, label: tracks[student], questions,
    submitted: row?.submitted ?? null, score: row?.score ?? null, total: questions.length, reviewed,
    ...(decoded?.damaged ? {damaged:true} : {}),
    needsRevision:Boolean(saved?.rejectedSubjects?.length),
    answers: details.map(d => d.answer), marks: details.map(d => d.answer===null ? null : d.correct),
    answered: saved ? mathAnswered(saved) : null, complete: reviewed || completeSubmission(saved),
    english:saved ? (saved.english ?? []) : english,
    englishPracticed:saved ? practicedWords(saved).map(w=>w.index) : [],
    reading:publicReading(saved ? saved.reading : reading) };
}

async function activeFor(db, student, day) {
  const [row,plan] = await Promise.all([latest(db,student,day),planFor(db,student,day)]);
  // Once submitted, grade retries against the original questions and answers.
  // A damaged snapshot shows the generated set read-only; it is never replaced.
  const saved = submission(row);
  const stored = saved && !saved.damaged;
  const list = stored ? saved.math.map(d => [d.question,d.expected])
    : exercises(student,day,row?.version ?? 0,plan);
  // Older math-only refresh versions remain unchanged until the next
  // deliberate parent reset, so the answer a child is typing stays valid.
  const refreshed = stored ? null : await savedEnglishSet(db,student,day,row?.version ?? 0);
  const reading = stored ? saved.reading ?? null : readingFor(day,plan?.readingLevel ?? defaultReadingLevel(student),refreshed!==null ? row.version : 0,student);
  const english = stored ? saved.english??[] : row?.submitted && !saved?.damaged ? [] : refreshed ?? await dailyEnglish(db,student,day,plan?.englishCount ?? DEFAULT_ENGLISH_WORDS);
  return {active:safeRow(student,day,row,list,english,reading),list,reading,row,plan};
}

// What was sent, if it is no more than so many bytes.
async function content(request, most) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const parts = [];
  let n = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      n += value.byteLength;
      if (n > most) { await reader.cancel(); return null; }
      parts.push(value);
    }
  } catch { return null; }
  const bytes = new Uint8Array(n);
  for (const part of parts.reverse()) bytes.set(part,n -= part.byteLength);
  return bytes;
}
async function payload(request) {
  const bytes = await content(request,4096);
  try { return bytes && JSON.parse(new TextDecoder().decode(bytes)); }
  catch { return null; }
}
// Voice bubbles: POST sends one, GET listens to one, DELETE lets it go once it
// was heard to the end, or with `unplayable` when her device finds no sound in
// it and she does not want to keep it.
// Whose sister this is follows from the link alone. All of it belongs to a
// visit, except letting go, which gives her nothing.
async function voice(request, db, student, now) {
  const {method} = request, {searchParams} = new URL(request.url), bubble = searchParams.get('id'), print = searchParams.get('unplayable');
  if (!['GET','POST','DELETE'].includes(method)) return asJSON({error:'method'},405);
  if (!isCommand(bubble)) return asJSON({error:'invalid'},400);
  if (method === 'DELETE') {
    if (print !== null && !/^[0-9a-f]{64}$/.test(print)) return asJSON({error:'invalid'},400);
    if (!(await gameTables(db)).voice) return asJSON({ok:true});
    if (print === null) await forgetVoice(db,student,bubble);
    else if (!await releaseVoice(db,student,bubble,print)) return asJSON({error:'kept'},409);
    return asJSON({ok:true});
  }
  const world=await gameWorld(db,student,now);
  if (!world.time.running) return asJSON({error:'asleep',time:world.time},403);
  if (!world.voice) return asJSON({error:'locked'},403);
  if (method === 'GET') {
    const sound=await readVoice(db,student,bubble);
    return sound ? new Response(sound,{headers:{...personal,'Content-Type':'audio/webm'}}) : asJSON({error:'gone',voice:world.voice},404);
  }
  const sound=await content(request,heaviest);
  if (!sound) return asJSON({error:'large'},413);
  const clean=asVoice(request.headers.get('Content-Type'),sound);
  if (!clean) return asJSON({error:'invalid'},400);
  const sent=await sendVoice(db,student,bubble,clean,israelDay(now));
  return asJSON({...(sent ? {} : {error:'waiting'}),voice:await voiceSigns(db,student)},sent ? 200 : 409);
}

export async function handleApi(request, db, now = new Date(), keys = access) {
  const { pathname } = new URL(request.url);
  const method = request.method;
  const id = await identify(request, keys);
  if (!id) return asJSON({error:'צריך לפתוח את הקישור האישי שקיבלתם.'}, 401);
  // Game requests bypass worksheet initialization and pruning. A child can
  // write three things here: that her earned time begins, and, while it runs,
  // explicit gift actions in the separate cosmetics table and a voice bubble.
  if (['/api/game/enter','/api/game/gift','/api/game/voice'].includes(pathname)) {
    if (!isStudent(id)) return asJSON({error:'link'},403);
    if (pathname === '/api/game/voice') return voice(request,db,id,now);
    if (method !== 'POST') return asJSON({error:'method'},405);
    if (pathname === '/api/game/enter') return asJSON(await gameWorld(db,id,now,true));
    const body=await payload(request);
    if (!body) return asJSON({error:'invalid'},400);
    const world=await gameWorld(db,id,now);
    if (!world.time.running) return asJSON({error:'asleep',time:world.time},403);
    const result=await updateGift(db,id,world,body);
    return asJSON(result.body,result.status);
  }
  if (pathname === '/api/world' && method === 'GET' && new URL(request.url).searchParams.get('game') === '1') {
    if (!isStudent(id)) return asJSON({error:'נדרש קישור אישי של ילדה.'},403);
    return asJSON(await gameWorld(db,id,now));
  }
  const day = israelDay(now);
  await ensure(db,day);

  if (id === 'parent') {
    if (pathname === '/api/parent' && method === 'GET') {
      const [pending,progress,played,{results:commands}]=await Promise.all([pendingReviews(db),allProgress(db),timeRows(db),
        // Recent command keys (at most a week's worth) let an open or reloaded
        // parent page tell whether its unanswered command was saved.
        db.prepare('SELECT id FROM parent_commands UNION ALL SELECT id FROM game_bonus').all()]);
      const from = followingDay(day);
      const students = Object.keys(tracks);
      const today = await Promise.all(students.map(async s => ({...(await activeFor(db,s,day)).active,
        time:timeLeft(played[s],progress[s],now)})));
      const plans = await Promise.all(students.map(async student => ({
        student, label:tracks[student], ...defaultPlan(student), ...(await planFor(db,student,from) ?? {}),
      })));
      const reviews = pending.filter(({row})=>isStudent(row.student)).map(({row,saved,status})=>saved.damaged ? {
        student:row.student,label:tracks[row.student],day:row.day,version:row.version,submitted:row.submitted,damaged:true,approved:{}
      } : ({
        student:row.student,label:tracks[row.student],day:row.day,version:row.version,submitted:row.submitted,
        score:row.score,total:saved.math.length,answered:mathAnswered(saved),math:saved.math,
        english:practicedWords(saved),englishTotal:(saved.english??[]).length,
        reading:saved.reading?.response?.trim() ? saved.reading : null,approved:status,complete:completeSubmission(saved)
      }));
      return asJSON({day, today, reviews, progress, commands:commands.map(c=>c.id), worldMax:MAX_WORLD_LEVEL, practice:{from,plans,levels,topics,max:MAX_QUESTIONS,englishMax:MAX_ENGLISH_WORDS,readingLevels:{off:'ללא',...READING_LEVELS}}});
    }
    if (pathname === '/api/parent/manual-progress' && method === 'POST') {
      const body=await payload(request);
      if(!body || !isStudent(body.student) || !Object.hasOwn(SUBJECTS,body.subject)) {
        return asJSON({error:'בחרו ילדה ומקצוע תקינים.'},400);
      }
      const result=await awardManualProgress(db,body.student,body.subject,commandFor(body),day,now);
      if(result.conflict)return asJSON({error:'הפעולה כבר נרשמה עבור בקשה אחרת. רעננו את המסך.'},409);
      return asJSON({ok:true,applied:result.applied,progress:result.progress});
    }
    if (pathname === '/api/parent/game-time' && method === 'POST') {
      // Always five minutes. The key is required, so that a retry is safe.
      const body=await payload(request);
      if(!isStudent(body?.student) || !isCommand(body.commandId))return asJSON({error:'בחרו ילדה.'},400);
      const {student,commandId}=body, result=await grantBonus(db,student,commandId,day,now);
      if(result.conflict)return asJSON({error:'הפעולה כבר נרשמה עבור בקשה אחרת. רעננו את המסך.'},409);
      return asJSON({ok:true,applied:result.applied,time:await childTime(db,student,now)});
    }
    const rejecting=pathname==='/api/parent/reject';
    if ((rejecting || pathname === '/api/parent/approve') && method === 'POST') {
      const body=await payload(request);
      const validSubject=typeof body?.subject==='string' &&
        (Object.hasOwn(SUBJECTS,body.subject) || (rejecting && body.subject==='all'));
      if (!validSubject || !isStudent(body.student)
        || typeof body.day!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.day) || body.day>day || !Number.isInteger(body.version)) {
        return asJSON({error:'בקשת בדיקה לא תקינה.'},400);
      }
      const {student,subject,day:reviewDay,version}=body;
      const row=await submittedFor(db,student,reviewDay,version);
      if(!row || row.submitted!==body.submitted)return asJSON({error:changed},409);
      if(row.details && submission(row).damaged)return asJSON({error:unreadable},409);
      if(rejecting){
        if(!row.details)return asJSON({error:'ההגשה כבר נבדקה.'},409);
        const saved=submission(row), approved=await submissionApprovals(db,row,saved);
        const rejected=saved.rejectedSubjects??[];
        const eligible=eligibleSubjects(saved);
        const pending=eligible.filter(s=>!approved.has(s) && !rejected.includes(s));
        if(subject!=='all' && !eligible.includes(subject))
          return asJSON({error:'אין הגשה במקצוע הזה.'},400);
        if(subject!=='all' && approved.has(subject))return asJSON({error:'המקצוע כבר אושר.'},409);
        const targets=subject==='all' ? pending : pending.filter(s=>s===subject);
        if(!targets.length)return asJSON({ok:true}); // retry after lost response
        const updated=JSON.stringify({...saved,rejectedSubjects:[...rejected,...targets]});
        const result=await db.prepare('UPDATE daily SET details=? WHERE student=? AND day=? AND version=? AND submitted=? AND details=?')
          .bind(updated,student,reviewDay,version,row.submitted,row.details).run();
        if(!changes(result))return asJSON({error:changed},409);
        return asJSON({ok:true});
      }
      if(!row.details){
        // The old daily cap could erase a later completed set's details as
        // already reviewed. Allow the parent to explicitly restore the
        // missing reward for that verified receipt, never silently or twice.
        if(body.restoreLegacyCredit===true && reviewDay===day && version>0) {
          const legacy=await approvedFor(db,student,reviewDay);
          const plan=await planFor(db,student,reviewDay);
          const assigned=subject==='math' ? (plan?.count??defaultPlan(student).count)>0 : subject==='english' ? (plan?.englishCount??DEFAULT_ENGLISH_WORDS)>0 : plan?.readingLevel!=='off';
          if(!legacy.has(subject) || !assigned)return asJSON({error:'אין זיכוי קודם המתאים להגשה הזאת.'},400);
          const [result]=await runBatch(db,[db.prepare('INSERT OR IGNORE INTO world_set_approvals(student,day,version,subject,credited) VALUES (?,?,?,?,1)')
            .bind(student,reviewDay,version,subject),extendVisit(db,student,now)]);
          return asJSON({ok:true,grew:changes(result)>0,progress:await studentProgress(db,student)});
        }
        return asJSON({ok:true,grew:false,progress:await studentProgress(db,student)});
      }
      const saved=submission(row), already=await submissionApprovals(db,row,saved);
      if(!eligibleSubjects(saved).includes(subject))return asJSON({error:'אין הגשה במקצוע הזה.'},400);
      if(saved.rejectedSubjects?.includes(subject))return asJSON({error:'המקצוע כבר נדחה. רעננו את המסך.'},409);
      if(already.has(subject))return asJSON({ok:true,grew:false,progress:await studentProgress(db,student)});
      const reviewed=JSON.stringify({...saved,reviewedSubjects:[...already,subject]});
      const statements=[
        db.prepare('UPDATE daily SET details=? WHERE student=? AND day=? AND version=? AND submitted=? AND details=?')
          .bind(reviewed,student,reviewDay,version,row.submitted,row.details),
        db.prepare(`INSERT OR IGNORE INTO world_set_approvals(student,day,version,subject,credited)
          SELECT ?,?,?,?,1 WHERE EXISTS (SELECT 1 FROM daily WHERE student=? AND day=? AND version=? AND submitted=? AND details=?)`)
          .bind(student,reviewDay,version,subject,student,reviewDay,version,row.submitted,reviewed),
        // A series completed while she is playing lengthens that same visit.
        extendVisit(db,student,now)
      ];
      // Review and growth are per set and subject. Editing the same partial
      // set and re-approving it cannot grant another reward.
      // D1 reports trigger changes too, so only zero versus non-zero matters.
      const results=await runBatch(db,statements);
      if(!changes(results[0]))return asJSON({error:changed},409);
      if(subject==='english')await recordEnglish(db,student,reviewDay,practicedWords(saved));
      await finishReview(db,student,reviewDay,day,version);
      return asJSON({ok:true,grew:changes(results[1])>0,progress:await studentProgress(db,student)});
    }
    if (pathname === '/api/parent/practice' && method === 'POST') {
      const body = await payload(request);
      const plan = validatePlan(body);
      if (!plan || !isStudent(body.student)) {
        return asJSON({error:'בחרו רמה, כמות של 1 עד '+MAX_QUESTIONS+' ולפחות נושא אחד. מספר התמונות באנגלית בין 0 ל-10. בחרו גם רמת קריאה תקינה. הכמות צריכה להספיק לכל הנושאים שנבחרו.'},400);
      }
      const from = followingDay(day);
      await db.prepare(
        'INSERT INTO practice_plans (student,starts,plan) VALUES (?,?,?) ON CONFLICT(student,starts) DO UPDATE SET plan=excluded.plan'
      ).bind(body.student,from,JSON.stringify(plan)).run();
      return asJSON({ok:true,from,plan});
    }
    if (pathname === '/api/new-set' && method === 'POST') {
      const body = await payload(request);
      if (!body || !isStudent(body.student)) return asJSON({error:'מסלול לא תקין.'},400);
      const expected=body.expectedVersion;
      if (expected!==undefined && !Number.isSafeInteger(expected)) return asJSON({error:'מסלול לא תקין.'},400);
      const student=body.student, command=commandFor(body);
      // Saving settings leaves the already issued set intact. A deliberate new
      // set activates the latest saved plan, even before its next-day start.
      const [{active,plan:currentPlan},plan]=await Promise.all([
        activeFor(db,student,day),planFor(db,student,followingDay(day))
      ]);
      const count=plan?.englishCount ?? DEFAULT_ENGLISH_WORDS;
      // Reviewed receipts intentionally omit answers. Recover their exact
      // current-day word selection (or regular queue for a pre-refresh set).
      const previous=active.english.length ? active.english : await dailyEnglish(db,student,day,currentPlan?.englishCount ?? DEFAULT_ENGLISH_WORDS,active.version);
      const words=await refreshedEnglish(db,student,day,count,previous);
      // The command row is the idempotency key. Every later statement runs
      // only while that row is unclaimed, so a retried command creates no
      // second set and a lost reply can be repeated safely. With an expected
      // version (sent by current clients) a stale parent screen cannot add an
      // unintended set on top of one another parent just issued.
      const latestVersion='(SELECT COALESCE(MAX(version),0) FROM daily WHERE student=? AND day=?)';
      const claimed='EXISTS (SELECT 1 FROM parent_commands WHERE id=? AND kind=\'new-set\' AND student=? AND day=? AND version IS NULL)';
      const statements=[
        db.prepare(`INSERT INTO parent_commands(id,kind,student,day) SELECT ?,'new-set',?,?
          WHERE ? IS NULL OR ${latestVersion}=? ON CONFLICT(id) DO NOTHING`)
          .bind(command,student,day,expected??null,student,day,expected??null),
        db.prepare(`INSERT INTO daily (student,day,version) SELECT ?,?,next FROM
          (SELECT COALESCE(MAX(version),0)+1 AS next FROM daily WHERE student=? AND day=?) WHERE ${claimed}`)
          .bind(student,day,student,day,command,student,day),
        db.prepare(`INSERT INTO refreshed_english(student,day,version,words)
          SELECT ?,?,current,? FROM (SELECT MAX(version) AS current FROM daily WHERE student=? AND day=?) WHERE ${claimed}
          ON CONFLICT(student) DO UPDATE SET day=excluded.day,version=excluded.version,words=excluded.words`)
          .bind(student,day,JSON.stringify(words),student,day,command,student,day),
        // Adopt the selected plan only if this command won the version check.
        // Keep the tomorrow row as well; a later save still waits for a refresh.
        ...(plan && JSON.stringify(plan)!==JSON.stringify(currentPlan) ? [
          db.prepare(`INSERT INTO practice_plans(student,starts,plan)
            SELECT ?,?,? WHERE ${claimed}
            ON CONFLICT(student,starts) DO UPDATE SET plan=excluded.plan`)
            .bind(student,day,JSON.stringify(plan),command,student,day)
        ] : []),
        db.prepare(`UPDATE parent_commands SET version=(SELECT MAX(version) FROM daily WHERE student=? AND day=?)
          WHERE id=? AND kind='new-set' AND student=? AND day=? AND version IS NULL`)
          .bind(student,day,command,student,day),
      ];
      // D1 and the local SQLite adapter batch the set, its plan, words and command atomically.
      // No progress record is modified by reset.
      const results=await runBatch(db,statements);
      const issued=await db.prepare('SELECT kind,student,day,version FROM parent_commands WHERE id=?').bind(command).first();
      if(!issued)return asJSON({error:'הסט כבר התחלף. רעננו את המסך.'},409);
      if(issued.kind!=='new-set' || issued.student!==student || issued.day!==day)
        return asJSON({error:'הפעולה כבר נרשמה עבור בקשה אחרת. רעננו את המסך.'},409);
      if(changes(results[1])) {
        // A partial submission that was already reviewed can now be retired.
        // Pending submissions from previous versions remain visible.
        await finishReview(db,student,day,day,active.version);
      }
      return asJSON({ok:true,version:issued.version,applied:changes(results[1])>0});
    }
    return asJSON({error:'הפעולה לא זמינה לקישור הזה.'},403);
  }

  if (pathname.startsWith('/api/parent') || pathname === '/api/new-set') {
    return asJSON({error:'זה מסך להורים בלבד.'},403);
  }
  if (pathname === '/api/world' && method === 'GET') {
    const [progress,played,row]=await Promise.all([studentProgress(db,id),timeRows(db),db.prepare(
      `SELECT version, submitted, submitted IS NOT NULL AND details IS NULL AS reviewed,
        CASE WHEN json_valid(details) THEN json_array_length(details,'$.rejectedSubjects') END AS rejected FROM daily
        WHERE student=? AND day=? ORDER BY version DESC LIMIT 1`
    ).bind(id,day).first()]);
    // The lightweight world poll also tells an open child page whether the
    // parent issued a new set or finished approving the current one.
    return asJSON({progress,time:timeLeft(played[id],progress,now),day,version:row?.version ?? 0,reviewed:Boolean(row?.reviewed),
      ...(row?.rejected ? {needsRevision:true,submitted:row.submitted} : {})});
  }
  const {active,list,reading,row} = await activeFor(db,id,day);
  if (pathname === '/api/today' && method === 'GET') {
    const [progress,played]=await Promise.all([studentProgress(db,id),timeRows(db)]);
    return asJSON({...active,progress,time:timeLeft(played[id],progress,now)});
  }
  if (!['/api/check','/api/submit'].includes(pathname) || method !== 'POST') {
    return asJSON({error:'הפעולה לא זמינה.'},404);
  }
  const body = await payload(request);
  if (!body || body.day !== day || body.version !== active.version) {
    return asJSON({error:'יש סט חדש. פתחו מחדש את הקישור כדי לקבל אותו.'},409);
  }
  if (active.reviewed) return asJSON(active);
  if (active.damaged) return asJSON({error:unreadable},409);
  if (pathname === '/api/check') {
    if (!Number.isInteger(body.index) || !list[body.index] || !isAnswer(body.answer)) {
      return asJSON({error:'תשובה לא תקינה.'},400);
    }
    return asJSON({correct:body.answer === list[body.index][1]});
  }
  if (!Array.isArray(body.answers) || body.answers.length !== list.length || !body.answers.every(n=>n===null || isAnswer(n))) {
    return asJSON({error:'יש למלא רק מספרים שלמים בחשבון.'},400);
  }
  const response = typeof body.readingAnswer === 'string' ? body.readingAnswer.trim() : '';
  if (response.length > MAX_READING_ANSWER)return asJSON({error:'התשובה לשפה ארוכה מדי.'},400);
  const allowed=new Set(active.english.map(w=>w.index));
  // Compatibility with an already-open older client, which submitted all
  // English cards as a unit. The new client sends only pressed cards.
  const clicked=body.englishPracticed===undefined ? [...allowed] : body.englishPracticed;
  if(!Array.isArray(clicked) || clicked.some(i=>!allowed.has(i)))return asJSON({error:'תרגול אנגלית לא תקין.'},400);
  const previous=submission(row);
  const details=list.map(([question,expected],index)=>{
    const old=previous?.math?.[index];
    const answer=old?.correct ? old.answer : body.answers[index] ?? old?.answer ?? null;
    return {question,expected,answer,correct:answer!==null && answer===expected};
  });
  const score=details.filter(q=>q.correct).length;
  const englishPracticed=[...new Set([...active.englishPracticed,...clicked])].sort((a,b)=>a-b);
  const snapshot={math:details,english:active.english,englishPracticed,
    reading:reading ? {...reading,response:response || previous?.reading?.response || ''} : null,
    reviewedSubjects:[]};
  if(!eligibleSubjects(snapshot).length)return asJSON({error:'יש לבצע לפחות תרגיל אחד.'},400);
  // Keep prior approvals for unchanged work in this set, not for a different
  // version or for a subject that was subsequently extended or corrected.
  if(previous){
    const approved=await submissionApprovals(db,row,previous);
    const same={
      math:JSON.stringify(previous.math)===JSON.stringify(snapshot.math),
      english:JSON.stringify(practicedWords(previous).map(w=>w.index).sort((a,b)=>a-b))===JSON.stringify(englishPracticed),
      reading:(previous.reading?.response??'')===(snapshot.reading?.response??'')
    };
    snapshot.reviewedSubjects=[...approved].filter(subject=>same[subject]);
    // An explicit finish can resubmit unchanged rejected work. Replaying
    // the previous request after a lost response must not reopen it.
    const unchanged=Object.values(same).every(Boolean);
    const stale=Object.hasOwn(body,'submitted') && body.submitted!==row.submitted;
    if(unchanged && (!active.needsRevision || stale))return asJSON(active);
    if(stale)return asJSON({error:'ההגשה השתנתה. פתחו מחדש את הקישור.'},409);
  }
  // The submitted timestamp also identifies this revision to parents.
  const submitted=new Date(Math.max(now.getTime(),(Date.parse(row?.submitted)||0)+1)).toISOString();
  const result=await db.prepare(
    `INSERT INTO daily (student,day,version,submitted,score,details)
     SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM daily WHERE student=? AND day=? AND version>?)
     ON CONFLICT(student,day,version) DO UPDATE SET submitted=excluded.submitted, score=excluded.score, details=excluded.details
     WHERE daily.submitted IS NULL OR (daily.details IS NOT NULL AND daily.details=? AND daily.submitted=?)`
  ).bind(id,day,active.version,submitted,score,JSON.stringify(snapshot),id,day,active.version,row?.details??null,row?.submitted??null).run();
  if(!changes(result))return asJSON({error:'ההגשה השתנתה. פתחו מחדש את הקישור.'},409);
  const saved=safeRow(id,day,await latest(db,id,day),list);
  if(saved.version!==active.version)return asJSON({error:'יש סט חדש. פתחו מחדש את הקישור.'},409);
  await recordEnglish(db,id,day,practicedWords(snapshot));
  // Only delete empty or fully-reviewed superseded receipts, never pending
  // separate submissions. Parent reviews the individual version.
  await db.prepare('DELETE FROM daily WHERE student=? AND day=? AND version<? AND (submitted IS NULL OR details IS NULL)').bind(id,day,active.version).run();
  await finishReview(db,id,day,day,active.version);
  const finalRow=await latest(db,id,day);
  if(finalRow?.version!==active.version)return asJSON({error:'יש סט חדש. פתחו מחדש את הקישור.'},409);
  return asJSON(safeRow(id,day,finalRow,list));
}

export default { async fetch(request, env) {
  if (new URL(request.url).pathname.startsWith('/api/')) {
    try { return await handleApi(request,env.DB); }
    catch (error) {
      console.error('Homework request failed', error?.message);
      return asJSON({error:'לא הצלחנו לשמור או לטעון את הנתונים. אפשר לנסות שוב.'},500);
    }
  }
  return env.ASSETS.fetch(request);
} };
