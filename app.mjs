import { access } from './access.mjs';

export const schema = 'CREATE TABLE IF NOT EXISTS daily (student TEXT NOT NULL, day TEXT NOT NULL, version INTEGER NOT NULL, submitted TEXT, score INTEGER, details TEXT, PRIMARY KEY(student, day, version))';
const ready = new WeakSet();
const tracks = { beginner: 'מסלול א׳', advanced: 'מסלול ב׳' };
const dateFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
});
export const israelDay = (date = new Date()) => dateFormat.format(date);
const isStudent = id => Object.hasOwn(tracks, id);
const isAnswer = n => Number.isSafeInteger(n) && Math.abs(n) <= 9999;
const asJSON = (value, status = 200) => Response.json(value, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' },
});

export function exercises(student, day, version) {
  let seed = 2166136261;
  for (const c of [student, day, version].join(':')) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  const random = (min, max) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return min + Math.floor((seed / 4294967296) * (max - min + 1));
  };
  if (student === 'beginner') {
    const a = random(2, 8), b = random(2, Math.min(8, 15 - a));
    const c = random(6, 15), d = random(2, c - 1);
    const e = random(2, 7), f = random(2, 7);
    return [[a + ' + ' + b, a + b], [c + ' − ' + d, c - d], ['□ + ' + e + ' = ' + (e + f), f]];
  }
  const a = random(3, 10), b = random(3, 10), c = random(2, 10), d = random(2, 10);
  const e = random(105, 499), f = random(105, 499), g = random(401, 999), h = random(101, 399);
  return [[a + ' × ' + b, a * b], [(c * d) + ' ÷ ' + d, c], [e + ' + ' + f, e + f], [g + ' − ' + h, g - h]];
}

async function identify(request, keys) {
  const token = request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!token) return null;
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))), b => b.toString(16).padStart(2, '0')).join('');
  return Object.hasOwn(keys, hash) ? keys[hash] : null;
}

async function ensure(db) {
  if (!ready.has(db)) {
    await db.prepare(schema).run();
    ready.add(db);
  }
}
const latest = (db, student, day) => db.prepare(
  'SELECT version, submitted, score, details FROM daily WHERE student = ? AND day = ? ORDER BY version DESC LIMIT 1'
).bind(student, day).first();

function safeRow(student, day, row) {
  const version = row?.version ?? 0, list = exercises(student, day, version);
  const details = row?.details ? JSON.parse(row.details) : [];
  return { student, day, version, label: tracks[student], questions: list.map(([q]) => q),
    submitted: row?.submitted ?? null, score: row?.score ?? null, total: list.length,
    answers: details.map(d => d.answer), marks: details.map(d => d.correct) };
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
      if (n > 2048) { await reader.cancel(); return null; }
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
  const day = israelDay(now);
  await ensure(db);

  if (id === 'parent') {
    if (pathname === '/api/parent' && method === 'GET') {
      const {results} = await db.prepare(
        'SELECT student, day, version, submitted, score, details FROM daily WHERE submitted IS NOT NULL ORDER BY day DESC, submitted DESC LIMIT 60'
      ).all();
      const today = await Promise.all(Object.keys(tracks).map(async s => safeRow(s, day, await latest(db,s,day))));
      const history = results.filter(r => isStudent(r.student)).map(r => ({
        ...safeRow(r.student,r.day,r), details:JSON.parse(r.details),
      }));
      return asJSON({day, today, history});
    }
    if (pathname === '/api/new-set' && method === 'POST') {
      const body = await payload(request);
      if (!body || !isStudent(body.student)) return asJSON({error:'מסלול לא תקין.'},400);
      await db.prepare(
        'INSERT INTO daily (student,day,version) SELECT ?, ?, COALESCE(MAX(version),0)+1 FROM daily WHERE student=? AND day=?'
      ).bind(body.student,day,body.student,day).run();
      return asJSON({ok:true});
    }
    return asJSON({error:'הפעולה לא זמינה לקישור הזה.'},403);
  }

  if (pathname.startsWith('/api/parent') || pathname === '/api/new-set') {
    return asJSON({error:'זה מסך להורים בלבד.'},403);
  }
  const row = await latest(db,id,day);
  const active = safeRow(id, day, row);
  if (pathname === '/api/today' && method === 'GET') return asJSON(active);
  if (!['/api/check','/api/submit'].includes(pathname) || method !== 'POST') {
    return asJSON({error:'הפעולה לא זמינה.'},404);
  }
  const body = await payload(request);
  if (!body || body.day !== day || body.version !== active.version) {
    return asJSON({error:'יש סט חדש. פתחו מחדש את הקישור כדי לקבל אותו.'},409);
  }
  const list = exercises(id,day,active.version);
  if (pathname === '/api/check') {
    if (!Number.isInteger(body.index) || !list[body.index] || !isAnswer(body.answer)) {
      return asJSON({error:'תשובה לא תקינה.'},400);
    }
    return asJSON({correct:body.answer === list[body.index][1]});
  }
  if (!Array.isArray(body.answers) || body.answers.length !== list.length || !body.answers.every(isAnswer)) {
    return asJSON({error:'יש למלא מספר שלם בכל תרגיל.'},400);
  }
  if (active.score === list.length) return asJSON(active);
  const details = list.map(([question,expected],index) => ({
    question, expected, answer:body.answers[index], correct:body.answers[index] === expected,
  }));
  const score = details.filter(d => d.correct).length;
  await db.prepare(
    `INSERT INTO daily (student,day,version,submitted,score,details)
     SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM daily WHERE student=? AND day=? AND version>?)
     ON CONFLICT(student,day,version) DO UPDATE SET submitted=excluded.submitted, score=excluded.score, details=excluded.details
     WHERE daily.score IS NULL OR daily.score < ?`
  ).bind(id,day,active.version,now.toISOString(),score,JSON.stringify(details),id,day,active.version,list.length).run();
  const saved = safeRow(id,day,await latest(db,id,day));
  if (saved.version !== active.version) return asJSON({error:'יש סט חדש. פתחו מחדש את הקישור.'},409);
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
