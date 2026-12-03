const root = document.querySelector('#screen');
const params = new URLSearchParams(location.search);
const profile = params.get('child');
const now = new Intl.DateTimeFormat('he-IL', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Jerusalem' });

function add(tag, text, parent = root) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function link(text, href) {
  const node = add('a', text);
  node.href = href;
  node.className = 'choice';
}
async function api(path, body) {
  const response = await fetch('/api/' + path, body === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error('לא הצלחנו להשלים את הפעולה. אפשר לנסות שוב.');
  return response.json();
}
async function home() {
  add('h1', 'בוחרות מסלול ומתרגלות');
  for (const { id, label } of await api('profiles')) link(label, '/?child=' + encodeURIComponent(id));
  link('תוצאות להורים', '/?view=results');
}
async function work(id) {
  const path = 'work/' + encodeURIComponent(id);
  const { label, exercises } = await api(path);
  add('h1', label);
  add('p', 'מקלידות תשובה, מקבלות ✓ או ✕, ובסוף מגישות.');
  const form = add('form', '');
  const inputs = exercises.map((question, index) => {
    const row = add('label', '', form);
    const expression = add('bdi', question + ' =', row);
    expression.dir = 'ltr';
    const input = add('input', '', row);
    input.type = 'number';
    input.inputMode = 'numeric';
    input.required = true;
    input.min = '-999999';
    input.max = '999999';
    input.setAttribute('aria-label', 'תשובה לתרגיל ' + (index + 1));
    const mark = add('output', '', row);
    mark.setAttribute('aria-live', 'polite');
    let version = 0;
    let timer;
    input.addEventListener('input', () => {
      const current = ++version;
      clearTimeout(timer);
      mark.textContent = '';
      if (!input.validity.valid) return;
      const answer = input.valueAsNumber;
      timer = setTimeout(async () => {
        try {
          const result = await api(path + '/check', { index, answer });
          if (current === version) {
            mark.textContent = result.correct ? '✓' : '✕';
            mark.setAttribute('aria-label', result.correct ? 'נכון' : 'לא נכון');
          }
        } catch {
          if (current === version) mark.textContent = '…';
        }
      }, 250);
    });
    return input;
  });
  const button = add('button', 'שליחת תוצאות', form);
  const status = add('p', '', form);
  status.className = 'status';
  status.setAttribute('role', 'status');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    button.disabled = true;
    status.textContent = 'שומר את התוצאות…';
    try {
      const result = await api(path + '/submit', { answers: inputs.map(input => input.valueAsNumber) });
      status.textContent = 'התוצאות נשמרו: ' + result.score + ' מתוך ' + result.total + ' נכונות.';
      inputs.forEach(input => { input.disabled = true; });
    } catch (error) {
      status.textContent = error.message;
      button.disabled = false;
    }
  });
}
async function parentView() {
  add('h1', 'תוצאות להורים');
  add('p', 'גרסת דמה: אין להזין מידע אישי.');
  const refresh = add('button', 'רענון תוצאות');
  const rows = add('div', '');
  async function reload() {
    refresh.disabled = true;
    try {
      const items = await api('results');
      rows.replaceChildren();
      if (!items.length) add('p', 'עדיין אין הגשות.', rows);
      for (const item of items) {
        const card = add('article', '', rows);
        add('h2', item.label + ': ' + item.score + ' מתוך ' + item.total, card);
        add('time', now.format(new Date(item.at)), card).dateTime = item.at;
        const list = add('ul', '', card);
        for (const line of item.exercises) {
          const row = add('li', '', list);
          add('bdi', line.question, row).dir = 'ltr';
          row.append(' · נענה: ' + line.answer + ' · נכון: ' + line.expected + (line.correct ? ' ✓' : ' ✕'));
        }
      }
    } catch (error) {
      rows.textContent = error.message;
    } finally { refresh.disabled = false; }
  }
  refresh.addEventListener('click', reload);
  await reload();
}

try {
  if (profile) await work(profile);
  else if (params.get('view') === 'results') await parentView();
  else await home();
} catch (error) { add('p', error.message); }
