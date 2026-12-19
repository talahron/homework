import {audioClips} from './english-audio.js';
const readingAudioModules = {
  easy:()=>import('./reading-audio-easy.js'),
  medium:()=>import('./reading-audio-medium.js'),
  hard:()=>import('./reading-audio-hard.js'),
};
const root = document.querySelector('#screen');
const token = new URLSearchParams(location.hash.slice(1)).get('key');
const params = new URLSearchParams(location.search);
const parent = params.get('view') === 'results';
const formatDay = day => day.split('-').reverse().join('.');
const todayInIsrael = new Intl.DateTimeFormat('sv-SE', {year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Jerusalem'});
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
let playingAudio;
let utterance;
let speechSerial=0;
const RECORDING_RATE=0.75;
const DEVICE_VOICE_RATE=0.65;
function slowRecording(clip) {
  const audio=new Audio('data:audio/mpeg;base64,'+clip);
  audio.playbackRate=RECORDING_RATE;
  audio.preservesPitch=true;
  return audio;
}
function speakWord(word, index, status) {
  const serial=++speechSerial;
  if (playingAudio) { playingAudio.pause(); playingAudio=null; }
  const synth=window.speechSynthesis;
  if (synth) synth.cancel();
  const fallback=()=>{
    if (serial!==speechSerial) return;
    const clip=audioClips[index];
    if (!clip) { status.textContent='לא הצלחנו להשמיע. נסו שוב.'; return; }
    playingAudio=slowRecording(clip);
    playingAudio.play().catch(()=>{ if(serial===speechSerial) status.textContent='לא הצלחנו להשמיע. נסו שוב.'; });
  };
  // Prefer an installed English voice; the bundled offline recording is reliable
  // even when speech synthesis is unavailable on this phone.
  const voice=synth?.getVoices().find(v=>v.lang.toLowerCase().startsWith('en') && v.localService);
  status.textContent='';
  if (!voice || !window.SpeechSynthesisUtterance) { fallback(); return; }
  utterance=new SpeechSynthesisUtterance(word);
  utterance.voice=voice;
  utterance.lang=voice.lang;
  utterance.rate=DEVICE_VOICE_RATE;
  utterance.onerror=fallback;
  synth.speak(utterance);
}
function englishSection(form, words) {
  add('h2','אנגלית',form);
  add('p','לחצו על כל תמונה כדי לשמוע את המילה באנגלית. אפשר לשמוע שוב ושוב עד שאתם מוכנים.',form);
  const grid=add('div','',form);
  grid.className='english-grid';
  const status=add('p','',form);
  status.setAttribute('role','status');
  for (const {word,hebrew,index} of words) {
    const card=add('div','',grid);
    card.className='english-card';
    const button=add('button','',card);
    button.type='button';
    button.className='english-picture-button';
    button.setAttribute('aria-label','השמעת המילה '+word+' — '+hebrew);
    const picture=add('span','',button);
    picture.className='english-picture';
    picture.style.backgroundPosition=(index%10)*100/9+'% '+Math.floor(index/10)*100/11+'%';
    picture.setAttribute('aria-hidden','true');
    add('span','🔊',button).className='english-speaker';
    button.onclick=()=>speakWord(word,index,status);
    const en=add('strong',word,card); en.dir='ltr'; en.lang='en';
    add('span',hebrew,card);
  }
}
// Prefer a pre-rendered Hebrew question, with device voice as fallback.
// Never access the microphone.
function speakQuestion(reading, status, clip) {
  const serial=++speechSerial;
  if (playingAudio) { playingAudio.pause(); playingAudio=null; }
  const synth=window.speechSynthesis;
  if (synth) synth.cancel();
  status.textContent='';
  const fallback=()=>{
    if (serial!==speechSerial) return;
    const voice=synth?.getVoices().filter(v=>/^(he|iw)(-|$)/i.test(v.lang))
      .sort((a,b)=>Number(b.localService)-Number(a.localService))[0];
    const fail=()=>{if(serial===speechSerial) status.textContent='לא הצלחנו להקריא. אפשר לקרוא את השאלה שמופיעה על המסך.';};
    if (!synth || !window.SpeechSynthesisUtterance || !voice) { fail(); return; }
    utterance=new SpeechSynthesisUtterance(reading.question);
    utterance.voice=voice;
    utterance.lang=voice.lang;
    utterance.rate=DEVICE_VOICE_RATE;
    utterance.onerror=fail;
    synth.speak(utterance);
  };
  // Prefer a bundled clip: no external request, no device language setup.
  if (!clip) { fallback(); return; }
  playingAudio=slowRecording(clip);
  playingAudio.play().catch(fallback);
}
function readingSection(form, reading, draftKey) {
  add('h2','קריאה והבנת הנקרא',form);
  add('p','קראו לאט את הקטע. כשתהיו מוכנים, לחצו כדי לשמוע את השאלה וכתבו את התשובה.',form);
  const card=add('div','',form);
  card.className='reading-card';
  add('h3',reading.title,card);
  add('p',reading.passage,card).className='reading-passage';
  const speak=add('button','🔊 סיימתי לקרוא, השמע את השאלה',form);
  speak.type='button';
  const question=add('p',reading.question,form);
  question.className='reading-question';
  const status=add('p','',form);
  status.setAttribute('role','status');
  const row=add('div','',form);
  const label=add('label','התשובה שלי',row);
  label.className='reading-label';
  const input=add('textarea','',label);
  Object.assign(input,{rows:3,maxLength:500,required:true,inputMode:'text'});
  input.lang='he';
  input.autocomplete='off';
  const draft=readDraft(draftKey);
  input.value=typeof draft==='string' ? draft : (reading.response ?? '');
  const reveal=()=>{
    question.hidden=false;
    row.hidden=false;
    speak.textContent='🔊 השמע את השאלה שוב';
  };
  if (input.value) reveal();
  else { question.hidden=true; row.hidden=true; }
  // A hidden required textarea cannot be focused by native form validation.
  // Reveal it on an early submit attempt, while leaving the answer mandatory.
  input.addEventListener('invalid',()=>{reveal();});
  input.addEventListener('input',()=>{input.setCustomValidity('');writeDraft(draftKey,input.value);});
  let clip;
  readingAudioModules[reading.level]?.().then(module=>{clip=module.readingAudio[reading.id];}).catch(()=>{});
  speak.onclick=()=>{reveal();speakQuestion(reading,status,clip);};
  return {input,reveal};
}
async function studentView() {
  const work = await api('today');
  const stamp = {day:work.day,version:work.version};
  const key = [work.student,work.day,work.version].join(':');
  const savedDraft = readDraft(key);
  heading(work.label,work.day);
  add('p','מקלידים תשובה, מקבלים ✓ או ✕, ובסיום שולחים להורים.');
  const form = add('form','');
  add('h2','חשבון',form);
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
  if (work.english?.length) englishSection(form,work.english);
  const reading = work.reading ? readingSection(form,work.reading,key+':reading') : null;
  const button = add('button','סיימתי! הגשת שיעורי הבית',form);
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
    status.textContent = done ? 'כל התשובות בחשבון נכונות! שיעורי הבית נשמרו בלוח ההורים.' :
      'נשמר: '+result.score+' מתוך '+result.total+' נכונות. אפשר לתקן ולשלוח שוב.';
    if (done) {
      for (const [i,{input,show}] of controls.entries()) {
        input.value = result.answers[i];
        input.disabled = true;
        show(result.marks[i]);
      }
      if (reading) { reading.input.value=result.reading?.response ?? ''; reading.input.disabled=true; reading.reveal(); }
      button.disabled = true;
    }
  }
  renderResult(work);
  const homeHelp = add('details','');
  add('summary','איך מוסיפים אייקון למסך הבית?',homeHelp);
  add('p','באנדרואיד: פתחו את הדף הזה ב-Chrome. בתפריט ⋮ בחרו ״הוספה למסך הבית״ ואז ״יצירת קיצור דרך״.', homeHelp);
  add('p','באייפון: פתחו את הדף הזה ב-Safari. בחרו ״שיתוף״ ואז ״הוספה למסך הבית״. אם מופיעה ״פתיחה כיישום אינטרנט״, השאירו אותה כבויה כדי ליצור קיצור לקישור הזה.', homeHelp);
  const reloadOnNewDay = () => {
    if (!document.hidden && todayInIsrael.format(new Date()) !== work.day) location.reload();
  };
  document.addEventListener('visibilitychange', reloadOnNewDay);
  window.addEventListener('pageshow', event => { if (event.persisted) reloadOnNewDay(); });
  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (outOfDate) return;
    if (reading && !reading.input.value.trim()) {
      reading.reveal();
      reading.input.setCustomValidity('יש להקליד תשובה לשאלה.');
      reading.input.reportValidity();
      return;
    }
    if (reading) reading.input.disabled=true;
    controls.forEach(c=>{c.stopCheck(); c.input.disabled=true;});
    button.disabled = true;
    status.textContent = 'שומר את התוצאות…';
    try {
      const result = await api('submit',{...stamp,answers:controls.map(c=>c.input.valueAsNumber),readingAnswer:reading?.input.value});
      result.marks.forEach((correct,i)=>controls[i].show(correct));
      renderResult(result);
      if (result.score !== result.total) {
        controls.forEach(c=>{c.input.disabled=false;});
        if (reading) reading.input.disabled=false;
        button.disabled = outOfDate;
      }
    } catch (err) {
      if (err.status === 409) stale();
      else { status.textContent=err.message; controls.forEach(c=>{c.input.disabled=false;}); if (reading) reading.input.disabled=false; button.disabled=false; }
    }
  });
}
function practiceForm(container, catalog, initial) {
  const card = add('details','',container);
  add('summary','הגדרות תרגול: '+initial.label,card);
  const from = add('p','',card);
  const form = add('form','',card);
  form.className = 'practice-form';
  const amountRow = add('label','מספר תרגילים',form);
  const count = add('input','',amountRow);
  Object.assign(count,{type:'number',min:1,max:catalog.max,step:1,required:true,inputMode:'numeric'});
  const englishRow = add('label','מספר תמונות באנגלית',form);
  const englishCount = add('input','',englishRow);
  Object.assign(englishCount,{type:'number',min:0,max:catalog.englishMax,step:1,required:true,inputMode:'numeric'});
  const readingRow = add('label','רמת הבנת הנקרא',form);
  const readingLevel = add('select','',readingRow);
  for (const [value,label] of Object.entries(catalog.readingLevels)) add('option',label,readingLevel).value=value;
  const levelRow = add('label','רמת חשבון',form);
  const level = add('select','',levelRow);
  for (const [value,label] of Object.entries(catalog.levels)) add('option',label,level).value=value;
  const topicGroup = add('fieldset','',form);
  add('legend','נושאים',topicGroup);
  const checks = Object.entries(catalog.topics).map(([key,label])=>{
    const row=add('label','',topicGroup);
    const checkbox=add('input','',row);
    checkbox.type='checkbox';
    row.append(' ',label);
    return [key,checkbox];
  });
  const save = add('button','שמירת הגדרות',form);
  const status = add('p','',form);
  status.setAttribute('role','status');
  let dirty=false;
  const update = (date, current) => {
    from.textContent = 'השינויים יחולו מהסט של '+formatDay(date)+'. הסט של היום לא משתנה.';
    if (dirty || form.contains(document.activeElement)) return;
    count.value=current.count;
    englishCount.value=current.englishCount ?? 5;
    level.value=current.level;
    readingLevel.value=current.readingLevel;
    for (const [key,checkbox] of checks) checkbox.checked=current.topics.includes(key);
  };
  update(catalog.from,initial);
  form.addEventListener('input',()=>{dirty=true; status.textContent='';});
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const topics = checks.filter(([,checkbox])=>checkbox.checked).map(([key])=>key);
    if (!topics.length || count.valueAsNumber < topics.length) {
      status.textContent='בחרו לפחות נושא אחד. מספר התרגילים צריך להספיק לכל הנושאים שנבחרו.';
      return;
    }
    const controls=[count,englishCount,readingLevel,level,...checks.map(([,checkbox])=>checkbox),save];
    controls.forEach(control=>{control.disabled=true;});
    status.textContent='שומר…';
    try {
      const result=await api('parent/practice',{student:initial.student,count:count.valueAsNumber,englishCount:englishCount.valueAsNumber,level:level.value,readingLevel:readingLevel.value,topics});
      dirty=false;
      update(result.from,result.plan);
      status.textContent='נשמר. ההגדרות ייכנסו לתוקף ב-'+formatDay(result.from)+'.';
    } catch(err) { status.textContent=err.message; }
    finally { controls.forEach(control=>{control.disabled=false;}); }
  });
  return update;
}

async function parentView() {
  add('h1','לוח הורים');
  const date = add('p','');
  const refresh = add('button','רענון תוצאות');
  const message = add('p','');
  message.setAttribute('role','status');
  const today = add('div','');
  const settings = add('div','');
  add('h2','תרגול יומי',settings);
  const forms = new Map();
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
        if (row.english?.length) add('p','אנגלית: '+row.english.length+' מילים'+(row.submitted?' · הוגש ✓':' · טרם הוגש'),card);
        if (row.reading) {
          add('p','הבנת הנקרא: '+(row.submitted?'הוגש ✓':'טרם הוגש'),card);
          if (row.submitted) add('p','התשובה: '+row.reading.response,card).className='reading-response';
        }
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
      if (data.practice) {
        for (const plan of data.practice.plans) {
          if (!forms.has(plan.student)) forms.set(plan.student,practiceForm(settings,data.practice,plan));
          else forms.get(plan.student)(data.practice.from,plan);
        }
      }
      history.replaceChildren();
      add('h2','הגשות אחרונות',history);
      if (!data.history.length) add('p','עדיין אין הגשות.',history);
      for (const row of data.history) {
        const details=add('details','',history);
        add('summary',row.label+' | '+formatDay(row.day)+' '+time.format(new Date(row.submitted))+' | '+row.score+' מתוך '+row.total,details);
        if (row.english?.length) add('p','אנגלית הוגשה: '+row.english.map(w=>w.word+' ('+w.hebrew+')').join(', '),details);
        if (row.reading) {
          const passage=add('div','',details); passage.className='reading-card';
          add('h3','הבנת הנקרא: '+row.reading.title,passage);
          add('p',row.reading.passage,passage);
          add('p','השאלה: '+row.reading.question,passage);
          add('p','תשובת הילדה: '+row.reading.response,passage).className='reading-response';
          add('p','תשובה אפשרית: '+row.reading.answer,passage);
        }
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
    add('h1','שיעורי בית יומיים');
    add('p','פתחו את הקישור האישי שקיבלתם כדי להגיע לתרגול או ללוח ההורים.');
  } else {
    document.querySelector('#home').href=location.pathname+location.search+location.hash;
    if (parent) await parentView();
    else await studentView();
  }
} catch (err) { add('p',err.message); }
