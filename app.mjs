import { access } from './access.mjs';
import { defaultPlan, exercises, levels, MAX_QUESTIONS, topics, validatePlan } from './curriculum.mjs';
import {DEFAULT_ENGLISH_WORDS, MAX_ENGLISH_WORDS} from './vocabulary.mjs';
import {dailyEnglish, savedEnglishSet, refreshedEnglish, recordEnglish, englishProgressSchema, englishSetSchema} from './english-progress.mjs';
import {readingFor, publicReading, MAX_READING_ANSWER, READING_LEVELS, defaultReadingLevel} from './reading.mjs';
import {SUBJECTS, MAX_WORLD_LEVEL, initWorld, prunePast, allProgress, blankProgress, studentProgress, approvedFor, latestSubmitted, decodeSubmission, eligibleSubjects, finishReview, pendingReviews} from './world.mjs';
export { exercises };

const plansSchema = 'CREATE TABLE IF NOT EXISTS practice_plans (student TEXT NOT NULL, starts TEXT NOT NULL, plan TEXT NOT NULL, PRIMARY KEY(student, starts))';

export const schema = 'CREATE TABLE IF NOT EXISTS daily (student TEXT NOT NULL, day TEXT NOT NULL, version INTEGER NOT NULL, submitted TEXT, score INTEGER, details TEXT, PRIMARY KEY(student, day, version))';
const ready = new WeakSet();
const tracks = { beginner: 'יובל', advanced: 'שקד' };
const dateFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
});
export const israelDay = (date = new Date()) => dateFormat.format(date);
// Shift the Israel calendar date, not the local clock (which can change for DST).
const followingDay = day => new Date(Date.parse(day+'T00:00:00Z')+86400000).toISOString().slice(0,10);
const isStudent = id => Object.hasOwn(tracks, id);
const isAnswer = n => Number.isSafeInteger(n) && Math.abs(n) <= 9999;
const asJSON = (value, status = 200) => Response.json(value, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' },
});

async function identify(request, keys) {
  const token = request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!token) return null;
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))), b => b.toString(16).padStart(2, '0')).join('');
  return Object.hasOwn(keys, hash) ? keys[hash] : null;
}

async function ensure(db,day) {
  if (!ready.has(db)) {
    await db.prepare(schema).run();
    await db.prepare(plansSchema).run();
    await db.prepare(englishProgressSchema).run();
    await db.prepare(englishSetSchema).run();
    await initWorld(db,day);
    ready.add(db);
  }
  await prunePast(db,day);
}
const latest = (db, student, day) => db.prepare(
  'SELECT version, submitted, score, details FROM daily WHERE student = ? AND day = ? ORDER BY version DESC LIMIT 1'
).bind(student, day).first();

async function planFor(db, student, day) {
  const row = await db.prepare(
    'SELECT plan FROM practice_plans WHERE student = ? AND starts <= ? ORDER BY starts DESC LIMIT 1'
  ).bind(student,day).first();
  return row ? JSON.parse(row.plan) : null;
}

// Older snapshots have math only, or math and English. Never add new sections retroactively.
const submission = decodeSubmission;
function safeRow(student, day, row, list, english = [], reading = null) {
  const reviewed=Boolean(row?.submitted && !row.details);
  const saved = submission(row);
  const details = saved?.math ?? [];
  const questions = details.length ? details.map(d => d.question) : list.map(([q]) => q);
  return { student, day, version: row?.version ?? 0, label: tracks[student], questions,
    submitted: row?.submitted ?? null, score: row?.score ?? null, total: questions.length, reviewed,
    answers: details.map(d => d.answer), marks: details.map(d => d.correct), english:saved ? (saved.english ?? []) : english,
    reading:publicReading(saved ? saved.reading : reading) };
}

async function activeFor(db, student, day) {
  const [row,plan] = await Promise.all([latest(db,student,day),planFor(db,student,day)]);
  // Once submitted, grade retries against the original questions and answers.
  const list = row?.details ? submission(row).math.map(d => [d.question,d.expected])
    : exercises(student,day,row?.version ?? 0,plan);
  // Older math-only refresh versions remain unchanged until the next
  // deliberate parent reset, so the answer a child is typing stays valid.
  const refreshed = row?.details ? null : await savedEnglishSet(db,student,day,row?.version ?? 0);
  const reading = row?.details ? submission(row).reading ?? null : readingFor(day,plan?.readingLevel ?? defaultReadingLevel(student),refreshed!==null ? row.version : 0);
  const english = row?.details ? submission(row).english??[] : row?.submitted ? [] : refreshed ?? await dailyEnglish(db,student,day,plan?.englishCount ?? DEFAULT_ENGLISH_WORDS);
  return {active:safeRow(student,day,row,list,english,reading),list,reading};
}

async function payload(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  let n = 0, text = '';
  const decoder = new TextDecoder();
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      n += value.byteLength;
      if (n > 4096) { await reader.cancel(); return null; }
      text += decoder.decode(value,{stream:true});
    }
    return JSON.parse(text + decoder.decode());
  } catch { return null; }
}

export async function handleApi(request, db, now = new Date(), keys = access) {
  const { pathname } = new URL(request.url);
  const method = request.method;
  const id = await identify(request, keys);
  if (!id) return asJSON({error:'צריך לפתוח את הקישור האישי שקיבלתם.'}, 401);
  // The game is a read-only visitor. Skip worksheet initialization and
  // history maintenance. No personal links, assignments or review data leave
  // this route. A brand new database has no approvals yet.
  if (pathname === '/api/world' && method === 'GET' && new URL(request.url).searchParams.get('game') === '1') {
    if (!isStudent(id)) return asJSON({error:'נדרש קישור אישי של ילדה.'},403);
    const exists = await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").bind('world_approvals').first();
    const counts = exists ? await allProgress(db) : {beginner:blankProgress(),advanced:blankProgress()};
    const guest = counts[id === 'beginner' ? 'advanced' : 'beginner'];
    const visit = Object.fromEntries(Object.keys(SUBJECTS).map(k => [k, Math.min(MAX_WORLD_LEVEL,guest[k])]));
    return asJSON({student:id,progress:counts[id],visit});
  }
  const day = israelDay(now);
  await ensure(db,day);

  if (id === 'parent') {
    if (pathname === '/api/parent' && method === 'GET') {
      const [pending,progress]=await Promise.all([pendingReviews(db),allProgress(db)]);
      const from = followingDay(day);
      const students = Object.keys(tracks);
      const today = await Promise.all(students.map(async s => (await activeFor(db,s,day)).active));
      const plans = await Promise.all(students.map(async student => ({
        student, label:tracks[student], ...defaultPlan(student), ...(await planFor(db,student,from) ?? {}),
      })));
      const reviews = pending.filter(({row})=>isStudent(row.student)).map(({row,saved,status})=>({
        student:row.student,label:tracks[row.student],day:row.day,version:row.version,submitted:row.submitted,
        score:row.score,total:saved.math.length,math:saved.math,english:saved.english??[],reading:saved.reading??null,approved:status
      }));
      return asJSON({day, today, reviews, progress, worldMax:MAX_WORLD_LEVEL, practice:{from,plans,levels,topics,max:MAX_QUESTIONS,englishMax:MAX_ENGLISH_WORDS,readingLevels:READING_LEVELS}});
    }
    if (pathname === '/api/parent/approve' && method === 'POST') {
      const body=await payload(request);
      if (!body || !isStudent(body.student) || !Object.hasOwn(SUBJECTS,body.subject)
        || typeof body.day!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.day) || body.day>day || !Number.isInteger(body.version)) {
        return asJSON({error:'אישור לא תקין.'},400);
      }
      const {student,subject,day:reviewDay,version}=body;
      const already=await approvedFor(db,student,reviewDay);
      if(already.has(subject)) { await finishReview(db,student,reviewDay,day); return asJSON({ok:true,progress:await studentProgress(db,student)}); }
      const row=await latestSubmitted(db,student,reviewDay);
      if(!row?.details || row.version!==version || row.submitted!==body.submitted) return asJSON({error:'ההגשה השתנתה. רעננו את המסך.'},409);
      if(!eligibleSubjects(submission(row)).includes(subject)) return asJSON({error:'אין הגשה במקצוע הזה.'},400);
      // Primary key prevents double growth even with concurrent clicks.
      if(subject==='english') await recordEnglish(db,student,reviewDay,submission(row).english);
      await db.prepare('INSERT OR IGNORE INTO world_approvals (student,day,subject) VALUES (?,?,?)').bind(student,reviewDay,subject).run();
      await finishReview(db,student,reviewDay,day);
      return asJSON({ok:true,progress:await studentProgress(db,student)});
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
      const student=body.student;
      const [{active},plan]=await Promise.all([activeFor(db,student,day),planFor(db,student,day)]);
      const count=plan?.englishCount ?? DEFAULT_ENGLISH_WORDS;
      // Reviewed receipts intentionally omit answers. Recover their exact
      // current-day word selection (or regular queue for a pre-refresh set).
      const previous=active.english.length ? active.english : await dailyEnglish(db,student,day,count,active.version);
      const words=await refreshedEnglish(db,student,day,count,previous);
      const statements=[
        db.prepare('INSERT INTO daily (student,day,version) SELECT ?, ?, COALESCE(MAX(version),0)+1 FROM daily WHERE student=? AND day=?').bind(student,day,student,day),
        db.prepare(`INSERT INTO refreshed_english(student,day,version,words)
          SELECT ?,?,MAX(version),? FROM daily WHERE student=? AND day=?
          ON CONFLICT(student) DO UPDATE SET day=excluded.day,version=excluded.version,words=excluded.words`)
          .bind(student,day,JSON.stringify(words),student,day)
      ];
      // D1 executes both writes atomically. The local SQLite adapter supports
      // sequential writes for tests; no progress record is modified by reset.
      if(typeof db.batch==='function')await db.batch(statements);
      else for(const statement of statements)await statement.run();
      return asJSON({ok:true});
    }
    return asJSON({error:'הפעולה לא זמינה לקישור הזה.'},403);
  }

  if (pathname.startsWith('/api/parent') || pathname === '/api/new-set') {
    return asJSON({error:'זה מסך להורים בלבד.'},403);
  }
  if (pathname === '/api/world' && method === 'GET') {
    const [progress,row]=await Promise.all([studentProgress(db,id),db.prepare(
      'SELECT version, submitted IS NOT NULL AND details IS NULL AS reviewed FROM daily WHERE student=? AND day=? ORDER BY version DESC LIMIT 1'
    ).bind(id,day).first()]);
    // The lightweight world poll also tells an open child page whether the
    // parent issued a new set or finished approving the current one.
    return asJSON({progress,day,version:row?.version ?? 0,reviewed:Boolean(row?.reviewed)});
  }
  const {active,list,reading} = await activeFor(db,id,day);
  if (pathname === '/api/today' && method === 'GET') return asJSON({...active,progress:await studentProgress(db,id)});
  if (!['/api/check','/api/submit'].includes(pathname) || method !== 'POST') {
    return asJSON({error:'הפעולה לא זמינה.'},404);
  }
  const body = await payload(request);
  if (!body || body.day !== day || body.version !== active.version) {
    return asJSON({error:'יש סט חדש. פתחו מחדש את הקישור כדי לקבל אותו.'},409);
  }
  if (active.reviewed) return asJSON(active);
  if (pathname === '/api/check') {
    if (!Number.isInteger(body.index) || !list[body.index] || !isAnswer(body.answer)) {
      return asJSON({error:'תשובה לא תקינה.'},400);
    }
    return asJSON({correct:body.answer === list[body.index][1]});
  }
  if (!Array.isArray(body.answers) || body.answers.length !== list.length || !body.answers.every(isAnswer)) {
    return asJSON({error:'יש למלא מספר שלם בכל תרגיל.'},400);
  }
  if (active.score === list.length) {
    await recordEnglish(db,id,day,active.english);
    return asJSON(active);
  }
  const response = typeof body.readingAnswer === 'string' ? body.readingAnswer.trim() : '';
  if (reading && (!response || response.length > MAX_READING_ANSWER)) {
    return asJSON({error:'יש להקליד תשובה לשאלת הבנת הנקרא (עד ' + MAX_READING_ANSWER + ' תווים).'},400);
  }
  const details = list.map(([question,expected],index) => ({
    question, expected, answer:body.answers[index], correct:body.answers[index] === expected,
  }));
  const score = details.filter(d => d.correct).length;
  await db.prepare(
    `INSERT INTO daily (student,day,version,submitted,score,details)
     SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM daily WHERE student=? AND day=? AND version>?)
     ON CONFLICT(student,day,version) DO UPDATE SET submitted=excluded.submitted, score=excluded.score, details=excluded.details
     WHERE daily.submitted IS NULL OR (daily.details IS NOT NULL AND daily.score < ?)`
  ).bind(id,day,active.version,now.toISOString(),score,JSON.stringify({math:details,english:active.english,reading:reading ? {...reading,response} : null}),id,day,active.version,list.length).run();
  // Keep only the latest submission for review, rather than older attempts.
  const saved = safeRow(id,day,await latest(db,id,day),list);
  if (saved.version !== active.version) return asJSON({error:'יש סט חדש. פתחו מחדש את הקישור.'},409);
  if(saved.submitted) await recordEnglish(db,id,day,active.english);
  await db.prepare('DELETE FROM daily WHERE student=? AND day=? AND version<?').bind(id,day,active.version).run();
  await finishReview(db,id,day,day);
  return asJSON(saved);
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
