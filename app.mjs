const profiles = {
  beginner: { label: 'מסלול א׳', exercises: [['3 + 4', 7], ['11 − 5', 6], ['6 + 3', 9]] },
  advanced: { label: 'מסלול ב׳', exercises: [['7 × 8', 56], ['72 ÷ 9', 8], ['245 + 138', 383], ['506 − 237', 269]] },
};

const json = (value, status = 200) => Response.json(value, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
});
const validAnswer = n => Number.isSafeInteger(n) && Math.abs(n) <= 999999;

export async function handleApi(request, db) {
  const path = new URL(request.url).pathname;
  if (path === '/api/profiles' && request.method === 'GET') {
    return json(Object.entries(profiles).map(([id, p]) => ({ id, label: p.label })));
  }
  if (path === '/api/results' && request.method === 'GET') {
    const { results } = await db.prepare(
      'SELECT profile, submitted_at, answers, score, total FROM submissions ORDER BY id DESC LIMIT 30'
    ).all();
    return json(results.map(row => ({
      label: profiles[row.profile].label, at: row.submitted_at, score: row.score, total: row.total,
      exercises: JSON.parse(row.answers),
    })));
  }
  const match = /^\/api\/work\/([a-z]+)(?:\/(check|submit))?$/.exec(path);
  if (!match || !Object.hasOwn(profiles, match[1])) return json({ error: 'לא נמצא' }, 404);
  const [, id, action] = match;
  const { label, exercises } = profiles[id];
  if (!action && request.method === 'GET') return json({ label, exercises: exercises.map(([q]) => q) });
  if (!action || request.method !== 'POST') return json({ error: 'פעולה לא נתמכת' }, 405);
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json') return json({ error: 'נדרש JSON' }, 415);
  let body;
  try {
    const raw = await request.text();
    if (raw.length > 2048) return json({ error: 'בקשה גדולה מדי' }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'בקשה לא תקינה' }, 400);
  }
  if (action === 'check') {
    const { index, answer } = body ?? {};
    if (!Number.isInteger(index) || index < 0 || index >= exercises.length || !validAnswer(answer)) {
      return json({ error: 'תשובה לא תקינה' }, 400);
    }
    return json({ correct: answer === exercises[index][1] });
  }
  const answers = body?.answers;
  if (!Array.isArray(answers) || answers.length !== exercises.length || !answers.every(validAnswer)) {
    return json({ error: 'יש להזין מספר שלם בכל תרגיל' }, 400);
  }
  const detail = exercises.map(([question, expected], index) => ({
    question, expected, answer: answers[index], correct: answers[index] === expected,
  }));
  const score = detail.filter(row => row.correct).length;
  await db.prepare(
    'INSERT INTO submissions(profile, submitted_at, answers, score, total) VALUES (?, ?, ?, ?, ?)'
  ).bind(id, new Date().toISOString(), JSON.stringify(detail), score, detail.length).run();
  return json({ score, total: detail.length }, 201);
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname.startsWith('/api/')) return handleApi(request, env.DB);
    return env.ASSETS.fetch(request);
  },
};
