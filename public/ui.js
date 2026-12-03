const root = document.querySelector('#screen');
const token = new URLSearchParams(location.hash.slice(1)).get('key');
const params = new URLSearchParams(location.search);
const parent = params.get('view') === 'results';
const formatDay = day => day.split('-').reverse().join('.');
const time = new Intl.DateTimeFormat('he-IL', {hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jerusalem'});

function add(tag, text, parent = root) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function heading(title, day) {
  add('h1',title);
  add('p', formatDay(day));
}
async function api(path, body) {
  const headers = { Authorization: 'Bearer ' + token };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api/'+path,{method:body === undefined ? 'GET' : 'POST',headers,
    body:body === undefined ? undefined : JSON.stringify(body)});
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error ?? 'לא הצלחנו להשלים את הפעולה. אפשר לנסות שוב.');
    error.status = response.status;
    throw error;
  }
  return data;
}
function routeReload(container) {
  const retry = add('button','טעינה מחדש',container);
  retry.onclick = () => location.reload();
}
function readDraft(key) {
  try { return JSON.parse(localStorage.getItem(key)) ?? []; } catch { return []; }
}
function writeDraft(key, answers) {
  try { localStorage.setItem(key, JSON.stringify(answers)); } catch { /* storage may be disabled */ }
}
async function studentView() {
  const work = await api('today');
  const stamp = {day:work.day,version:work.version};
  const key = [work.student,work.day,work.version].join(':');
  const savedDraft = readDraft(key);
  heading(work.label,work.day);
  add('p','מקלידים תשובה, מקבלים ✓ או ✕, ובסיום שולחים להורים.');
  const form = add('form','');
  const controls = work.questions.map((question,index) => {
    const row = add('label','',form);
    add('bdi', question, row).dir = 'ltr';
    const input = add('input','',row);
    Object.assign(input,{type:'number',inputMode:'numeric',required:true,min:'-9999',max:'9999',step:'1'});
    input.setAttribute('aria-label','תשובה לתרגיל '+(index+1));
    input.value = savedDraft[index] ?? work.answers[index] ?? '';
    const mark = add('output','',row);
    let serial = 0, timer;
    const show = correct => {
      mark.textContent = correct ? '✓' : '✕';
      mark.setAttribute('aria-label',correct ? 'נכון' : 'לא נכון');
    };
    if (work.answers[index] !== undefined && Number(input.value) === work.answers[index]) show(work.marks[index]);
    input.addEventListener('input',() => {
      writeDraft(key,controls.map(c=>c.input.value));
      const current = ++serial;
      clearTimeout(timer);
      mark.textContent = '';
      mark.removeAttribute('aria-label');
      if (!input.validity.valid) return;
      const answer = input.valueAsNumber;
      timer = setTimeout(async () => {
        try {
          const result = await api('check',{...stamp,index,answer});
          if (current === serial) show(result.correct);
        } catch (err) {
          if (current === serial) mark.textContent = '…';
          if (err.status === 409) stale();
        }
      },275);
    });
    return {input,show,stopCheck() { ++serial; clearTimeout(timer); }};
  });
  const button = add('button','שליחת תוצאות',form);
  const status = add('p','',form);
  status.setAttribute('role','status');
  let outOfDate = false;
  function stale() {
    if (outOfDate) return;
    outOfDate = true;
    button.disabled = true;
    status.textContent = 'יש סט חדש.';
    routeReload(form);
  }
  function renderResult(result) {
    if (!result.submitted) return;
    const done = result.score === result.total;
    status.textContent = done ? 'כל התשובות נכונות! התוצאות נשמרו בלוח ההורים.' :
      'נשמר: '+result.score+' מתוך '+result.total+' נכונות. אפשר לתקן ולשלוח שוב.';
    if (done) {
      for (const [i,{input,show}] of controls.entries()) {
        input.value = result.answers[i];
        input.disabled = true;
        show(result.marks[i]);
      }
      button.disabled = true;
    }
  }
  renderResult(work);
  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (outOfDate) return;
    controls.forEach(c=>{c.stopCheck(); c.input.disabled=true;});
    button.disabled = true;
    status.textContent = 'שומר את התוצאות…';
    try {
      const result = await api('submit',{...stamp,answers:controls.map(c=>c.input.valueAsNumber)});
      result.marks.forEach((correct,i)=>controls[i].show(correct));
      renderResult(result);
      if (result.score !== result.total) {
        controls.forEach(c=>{c.input.disabled=false;});
        button.disabled = outOfDate;
      }
    } catch (err) {
      if (err.status === 409) stale();
      else { status.textContent=err.message; controls.forEach(c=>{c.input.disabled=false;}); button.disabled=false; }
    }
  });
}
async function parentView() {
  add('h1','לוח הורים');
  const date = add('p','');
  const refresh = add('button','רענון תוצאות');
  const message = add('p','');
  message.setAttribute('role','status');
  const today = add('div','');
  const history = add('div','');
  let busy = false;
  async function load() {
    if (busy) return;
    busy = true;
    refresh.disabled = true;
    try {
      const data=await api('parent');
      date.textContent = 'היום: '+formatDay(data.day);
      today.replaceChildren();
      for (const row of data.today) {
        const card=add('article','',today);
        add('h2',row.label,card);
        add('p',row.score === null ? 'טרם הוגש' : row.score===row.total ? 'הושלם ✓' : row.score+' מתוך '+row.total+' נכונות',card);
        const retry=add('button','סט חדש ל'+row.label,card);
        retry.onclick=async()=>{
          if (!window.confirm('להחליף את הסט של היום? הגשות קודמות יישארו בהיסטוריה.')) return;
          retry.disabled=true;
          try {
            await api('new-set',{student:row.student});
            message.textContent='הסט התחלף. אותו קישור יפתח את התרגילים החדשים.';
            await load();
          } catch (err) {message.textContent=err.message; retry.disabled=false;}
        };
      }
      history.replaceChildren();
      add('h2','הגשות אחרונות',history);
      if (!data.history.length) add('p','עדיין אין הגשות.',history);
      for (const row of data.history) {
        const details=add('details','',history);
        add('summary',row.label+' | '+formatDay(row.day)+' '+time.format(new Date(row.submitted))+' | '+row.score+' מתוך '+row.total,details);
        const list=add('ul','',details);
        for (const q of row.details) {
          const li=add('li','',list);
          add('bdi',q.question,li).dir='ltr';
          li.append(' · נענה: '+q.answer+' · נכון: '+q.expected+(q.correct?' ✓':' ✕'));
        }
      }
    } catch (err) { message.textContent=err.message; }
    finally { busy=false; refresh.disabled=false; }
  }
  refresh.onclick=load;
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) load();});
  await load();
  setInterval(()=>{if (!document.hidden && !history.querySelector('details[open]')) load();},30000);
}

try {
  if (!token) {
    add('h1','תרגול חשבון יומי');
    add('p','פתחו את הקישור האישי שקיבלתם כדי להגיע לתרגול או ללוח ההורים.');
  } else {
    document.querySelector('#home').href=location.pathname+location.search+location.hash;
    if (parent) await parentView();
    else await studentView();
  }
} catch (err) { add('p',err.message); }
