import {renderWorld} from './worlds.js?v=5';
import {isEnglishLetter, letterNames} from './english-letters.js';
import {CHAPTER_ONE_STAGES,FIRST_ABILITY,SHARED_STAGE_CAP,sharedStage,visualStages} from './progression.js?v=3';
// The offline English clips (~330 KB) are only needed on a child page with
// English cards, and only when no local English voice is available. Load them
// in the background after the page is drawn instead of before it.
let englishClips=null, englishLoad=null;
const loadEnglishAudio=()=>englishLoad??=import('./english-audio.js')
  .then(module=>{englishClips=module.audioClips;return englishClips;})
  .catch(()=>{englishLoad=null;return null;});
let letterClips=null, letterLoad=null;
const loadLetterAudio=()=>letterLoad??=import('./english-letter-audio.js')
  .then(module=>{letterClips=module.letterClips;return letterClips;})
  .catch(()=>{letterLoad=null;return null;});
const readingAudioModules = {
  legacy:{
    easy:()=>import('./reading-audio-easy.js'),
    medium:()=>import('./reading-audio-medium.js'),
    hard:()=>import('./reading-audio-hard.js'),
  },
  adventure:{
    easy:()=>import('./reading-audio-adventure-easy.js'),
    medium:()=>import('./reading-audio-adventure-medium.js'),
    hard:()=>import('./reading-audio-adventure-hard.js'),
  },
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
// Parent commands carry an idempotency key. The key and the original request
// (including the set version the parent saw) are stored in this browser
// until the server gives a definite answer, so pressing again after a lost
// reply, or after reloading the page, repeats the same command and can never
// award or issue twice. A definite answer releases the key, so the next press
// is a new, independent command. Each dashboard load reconciles stored
// commands with the server instead of replaying them: one the server already
// has was saved; one from an earlier day is dropped, never sent again.
const PENDING_KEY='parent-commands';
let memoryPending={}, durable=true;
const inFlight=new Set();
// Once a write to storage fails (disabled, full or private mode), the page
// keeps pending commands in memory only: still safe within this page view,
// but not across a reload, and the parent is told so.
function readPending() {
  if(!durable)return {...memoryPending};
  try {
    const stored=JSON.parse(localStorage.getItem(PENDING_KEY));
    return stored && typeof stored==='object' && !Array.isArray(stored) ? stored : {};
  } catch { durable=false; return {...memoryPending}; }
}
function writePending(all) {
  memoryPending={...all};
  if(!durable)return;
  try { localStorage.setItem(PENDING_KEY,JSON.stringify(all)); } catch { durable=false; }
}
const newCommandId=()=>crypto.randomUUID?.() ??
  Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
function settle(key,id) {
  const all=readPending();
  if(all[key]?.id!==id)return;
  delete all[key];
  writePending(all);
}
async function command(key, path, body, day) {
  const all=readPending();
  let entry=all[key];
  if(!entry || entry.saved || entry.path!==path || typeof entry.id!=='string') {
    entry={id:newCommandId(),path,body,day};
    all[key]=entry;
    writePending(all);
  }
  inFlight.add(key);
  try {
    // Always the stored request: a retry keeps the original parameters.
    const result=await api(path,{...entry.body,commandId:entry.id});
    settle(key,entry.id);
    return result;
  } catch(err) {
    if(err.status && err.status<500)settle(key,entry.id);
    throw err;
  } finally {
    inFlight.delete(key);
  }
}
// A command found saved stays marked for the rest of its day, so the next
// press of the same button asks before doing it a second time, even after a
// reload. Returns a note for the parent while such a command is unresolved.
const savedEarlier=key=>readPending()[key]?.saved===true;
const announced=new Set();
function forget(key) {
  const all=readPending();
  delete all[key];
  writePending(all);
}
function reconcile(data) {
  const all=readPending(), known=new Set(data.commands??[]);
  let saved=0, dropped=0, waiting=0;
  for(const [key,entry] of Object.entries(all)) {
    if(inFlight.has(key))continue;
    if(entry?.day!==data.day) { if(!entry?.saved && !known.has(entry?.id))dropped++; delete all[key]; }
    else if(entry.saved || known.has(entry.id)) {
      entry.saved=true;
      // Tell the parent once per page view, not on every refresh.
      if(!announced.has(entry.id)) { announced.add(entry.id); saved++; }
    }
    else waiting++;
  }
  writePending(all);
  if(!durable && Object.keys(all).length)
    return 'הדפדפן לא שומר פעולות שלא אושרו. אם טוענים את הדף מחדש, בדקו את הטבלה לפני לחיצה נוספת.';
  if(waiting)return 'פעולה קודמת עדיין לא אושרה. לחיצה נוספת תנסה שוב את אותה פעולה.';
  if(dropped)return 'פעולה קודמת מיום אחר לא אושרה ולא נשלחה שוב. בדקו את הטבלה ונסו שוב אם צריך.';
  if(saved)return 'פעולה קודמת נשמרה, גם אם לא התקבל עליה אישור. הטבלה מעודכנת.';
  return '';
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
function slowRecording(clip,rate=RECORDING_RATE) {
  const audio=new Audio('data:audio/mpeg;base64,'+clip);
  audio.playbackRate=rate;
  audio.preservesPitch=true;
  return audio;
}
function speakWord(word, index, status) {
  const serial=++speechSerial;
  if (playingAudio) { playingAudio.pause(); playingAudio=null; }
  const synth=window.speechSynthesis;
  if (synth) synth.cancel();
  const letter=isEnglishLetter(word);
  const play=clips=>{
    if (serial!==speechSerial) return;
    const clip=clips?.[letter?word:index];
    if (!clip) { status.textContent='לא הצלחנו להשמיע. נסו שוב.'; return; }
    playingAudio=slowRecording(clip);
    playingAudio.play().catch(()=>{ if(serial===speechSerial) status.textContent='לא הצלחנו להשמיע. נסו שוב.'; });
  };
  // Normally already loaded, so playback starts inside the same tap.
  const fallback=()=>letter
    ? (letterClips ? play(letterClips) : loadLetterAudio().then(play))
    : (englishClips ? play(englishClips) : loadEnglishAudio().then(play));
  // Prefer an installed English voice; the bundled offline recording is reliable
  // even when speech synthesis is unavailable on this phone.
  const voice=synth?.getVoices().find(v=>v.lang.toLowerCase().startsWith('en') && v.localService);
  status.textContent='';
  if (!voice || !window.SpeechSynthesisUtterance) { fallback(); return; }
  utterance=new SpeechSynthesisUtterance(letter ? letterNames[word] : word);
  utterance.voice=voice;
  utterance.lang=voice.lang;
  utterance.rate=DEVICE_VOICE_RATE;
  utterance.onerror=fallback;
  synth.speak(utterance);
}
function englishSection(form, words, practiced, onPractice) {
  add('h2','אנגלית',form);
  const grid=add('div','',form);
  grid.className='english-grid';
  const status=add('p','',form);
  status.setAttribute('role','status');
  for (const {word,hebrew,index,review} of words) {
    const card=add('div','',grid);
    card.className='english-card';
    const button=add('button','',card);
    button.type='button';
    button.className='english-picture-button';
    const letter=isEnglishLetter(word);
    const listenLabel=letter?'השמעת האות '+word:'השמעת המילה '+word+' — '+hebrew;
    button.setAttribute('aria-label',review?(letter?'ניסיון להיזכר בשם האות ואז השמעתה':'ניסיון להיזכר במילה ואז השמעתה'):listenLabel);
    const picture=add('span',letter?word:'',button);
    picture.className=letter?'english-letter':'english-picture';
    if(letter){
      picture.dir='ltr';picture.lang='en';
      picture.dataset.palette=String((word.charCodeAt(0)-65)%5);
    }else picture.style.backgroundPosition=(index%10)*100/9+'% '+Math.floor(index/10)*100/11+'%';
    picture.setAttribute('aria-hidden','true');
    add('span','🔊',button).className='english-speaker';
    const en=add('strong',word,card); en.dir='ltr'; en.lang='en';
    const he=add('span',hebrew,card);
    if(review && !practiced.has(index)){en.hidden=true;he.hidden=true;card.classList.add('english-review');}
    button.onclick=()=>{
      practiced.add(index);
      onPractice();
      en.hidden=false;he.hidden=false;
      button.setAttribute('aria-label',listenLabel);
      speakWord(word,index,status);
    };
  }
}
// Prefer a pre-rendered Hebrew question, with device voice as fallback.
// Never access the microphone.
function speakQuestion(reading, status, clip, clipReady) {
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
    utterance.rate=0.6;
    utterance.onerror=fail;
    synth.speak(utterance);
  };
  // Prefer the prepared recording even if the first tap occurs while its
  // static module is still loading, rather than immediately resorting to the
  // device voice. Ignore a result superseded by another speaking action.
  const play=recording=>{
    if(serial!==speechSerial) return;
    if(!recording) { fallback(); return; }
    playingAudio=slowRecording(recording,reading.id.startsWith('adventure-')?0.8:0.72);
    playingAudio.play().catch(fallback);
  };
  if(clip) play(clip); else clipReady.then(play);

}
function readingSection(form, reading, draftKey) {
  add('h2','שפה',form);
  const card=add('div','',form);
  card.className='reading-card';
  add('p',reading.passage,card).className='reading-passage';
  const speak=add('button','שאלה',form);
  speak.type='button';
  speak.className='question-button';
  speak.setAttribute('aria-label','השמעת השאלה');
  const question=add('p',reading.question,form);
  question.className='reading-question';
  const status=add('p','',form);
  status.setAttribute('role','status');
  const row=add('div','',form);
  const label=add('label','',row);
  label.className='reading-label';
  const input=add('textarea','',label);
  Object.assign(input,{rows:3,maxLength:500,inputMode:'text'});
  input.lang='he';
  input.setAttribute('aria-label','התשובה שלי');
  input.autocomplete='off';
  const draft=readDraft(draftKey);
  input.value=typeof draft==='string' ? draft : (reading.response ?? '');
  const reveal=()=>{
    question.hidden=false;
    row.hidden=false;
    speak.setAttribute('aria-label','השמעת השאלה שוב');
  };
  if (input.value) reveal();
  else { question.hidden=true; row.hidden=true; }
  input.addEventListener('input',()=>{input.setCustomValidity('');writeDraft(draftKey,input.value);});
  let clip;
  const audioBank=reading.id.startsWith('adventure-')?'adventure':'legacy';
  const clipReady=(readingAudioModules[audioBank][reading.level]?.() ?? Promise.resolve(null))
    .then(module=>clip=module?.readingAudio[reading.id]).catch(()=>null);
  speak.onclick=()=>{reveal();speakQuestion(reading,status,clip,clipReady);};
  return {input,reveal};
}
// Stages 11-20 have artwork of their own. Only a world that has grown into it
// downloads it, so the page of a younger world stays as light as before.
const grown=stages=>Math.max(...Object.values(stages))>CHAPTER_ONE_STAGES;
const drawGrownWorld=(student,stages)=>import('./worlds-two.js?v=2').then(art=>art.renderWorld(student,stages));
const subjectNames={math:'חשבון',english:'אנגלית',reading:'שפה'};
// Chapter Three: from 21 on, all three subjects together teach the companions one
// ability after another. Nothing is said about it before somebody comes near, and
// only then do the names arrive.
const abilityCount=SHARED_STAGE_CAP-FIRST_ABILITY+1;
function magicOf(progress) {
  const shared=sharedStage(progress);
  if(shared<FIRST_ABILITY-1&&!Object.values(progress??{}).some(n=>n>=FIRST_ABILITY))return null;
  return {shared,learned:Math.max(0,shared-FIRST_ABILITY+1),next:Math.max(shared+1,FIRST_ABILITY)};
}
const abilityNames=()=>import('./abilities.js?v=1').then(all=>all.abilityName,()=>()=>'');
const worldParts={math:'character',english:'home',reading:'garden'};
function worldSection(work,onRevision) {
  const container=add('div','');
  container.className='world-card';
  add('h2','העולם שלי',container);
  const art=add('a','',container);
  art.className='world-art';
  // The world is awake while she has game time. It sleeps otherwise: her picture
  // stays as it is, but there is no way in. The server keeps the time, and the
  // game asks it again.
  const caption=add('p','',container), how=add('p','',container);
  caption.className='world-time';
  how.className='world-how';
  const showTime=({left=0,running}={})=>{
    const minutes=Math.max(1,Math.round(left/60000)), many=minutes===1?'דקה אחת':minutes+' דקות';
    art.classList.toggle('asleep',!left);
    if(left) {
      art.href='/game/#'+new URLSearchParams({key:token});
      art.removeAttribute('role');
    } else {
      art.removeAttribute('href');
      art.setAttribute('role','img');
    }
    art.setAttribute('aria-label',left?'כניסה לעולם שלי':'העולם שלי');
    // It is written only when it changes, so it is not read out at every check.
    const say=(line,text)=>{if(line.textContent!==text)line.textContent=text;};
    say(caption,!left?'העולם ישן עכשיו':running?'העולם ער עוד '+many:'מחכות לך '+many+' משחק');
    say(how,left?'':'הוא יתעורר כשחשבון, אנגלית ושפה יאושרו');
  };
  showTime(work.time);
  // How many abilities her companions have, and the one they learned last.
  const spells=add('p','',container), learnedKey='magic-seen:'+work.student;
  spells.className='world-magic';
  let learned=-1;
  const showMagic=progress=>{
    const {shared,learned:now}=magicOf(progress)??{learned:0};
    if(now===learned) return;
    learned=now;
    if(!now) {spells.textContent='';return;}
    let seen=0;
    try {seen=Number(localStorage.getItem(learnedKey));localStorage.setItem(learnedKey,now);} catch {}
    const many=now===1?'קסם אחד':now+' קסמים';
    spells.textContent='✨ '+many;
    spells.classList.toggle('world-reward',now>seen);
    abilityNames().then(name=>{
      if(now===learned&&name(work.student,shared)) spells.textContent='✨ '+many+' · האחרון: '+name(work.student,shared);
    });
  };
  // The scene is composed only of trusted local, numeric-stage SVG artwork.
  let current=null;
  const seenKey='world-seen:'+work.student;
  let previous;
  try {previous=JSON.parse(localStorage.getItem(seenKey));} catch {}
  const show=(picture,stages,before)=>{
    art.innerHTML=picture;
    art.classList.toggle('grown',grown(stages));
    if(before) for(const key of Object.keys(stages)) {
      if(stages[key]>Number(before[key]??0)) {
        art.querySelectorAll('[data-world-part^="'+worldParts[key]+'"]').forEach(layer=>layer.classList.add('world-reward'));
      }
    }
    try {localStorage.setItem(seenKey,JSON.stringify(stages));} catch {}
  };
  const update=progress=>{
    showMagic(progress);
    const stages=visualStages(progress);
    if(current && Object.keys(stages).every(k=>current[k]===stages[k])) return;
    const before=current??previous;
    current=stages;
    if(!grown(stages)) {show(renderWorld(work.student,stages),stages,before);return;}
    // The frame of the picture (a third storey makes it taller) is kept free, so
    // that the page does not jump when it arrives.
    if(!art.firstChild) art.style.aspectRatio=stages.english>=15?'684/556':'684/458';
    drawGrownWorld(work.student,stages).then(picture=>{
      if(current!==stages) return;
      art.style.aspectRatio='';
      show(picture,stages,before);
    }).catch(()=>{
      // Without a connection: the first chapter's picture, and a new try at the next check.
      if(current!==stages) return;
      current=null;
      art.style.aspectRatio='';
      if(!art.firstChild) art.innerHTML=renderWorld(work.student,stages);
    });
  };
  update(work.progress);
  let checking=false;
  async function refreshWorld(){
    if(document.hidden||checking)return;
    checking=true;
    try {
      const state=await api('world');
      if(state.day && (state.day!==work.day || state.version!==work.version || state.reviewed!==work.reviewed)) {
        location.reload();
        return;
      }
      if(state.needsRevision)onRevision(state.submitted);
      showTime(state.time);
      update(state.progress);
    } catch {} finally {checking=false;}
  }
  document.addEventListener('visibilitychange',refreshWorld);
  window.addEventListener('pageshow',event=>{if(event.persisted)refreshWorld();});
  setInterval(refreshWorld,10000);
}
async function studentView() {
  const work = await api('today');
  const stamp = {day:work.day,version:work.version,submitted:work.submitted};
  const key = [work.student,work.day,work.version].join(':');
  const savedDraft = readDraft(key);
  document.title=work.label+' | שיעורי בית';
  let locked=false;
  worldSection(work,submitted=>{
    if(!locked || submitted!==stamp.submitted || outOfDate)return;
    locked=false;
    controls.forEach(c=>{c.input.disabled=false;});
    if(reading)reading.input.disabled=false;
    button.disabled=false;
    status.textContent='';
    status.removeAttribute('aria-label');
  });
  const reloadOnNewDay=()=>{if(!document.hidden && todayInIsrael.format(new Date())!==work.day) location.reload();};
  document.addEventListener('visibilitychange',reloadOnNewDay);
  window.addEventListener('pageshow',event=>{if(event.persisted)reloadOnNewDay();});
  if(work.reviewed) {
    const done=add('p','✓');done.className='world-done';done.setAttribute('aria-label','כל שיעורי הבית אושרו היום');
    return;
  }
  const form = add('form','');
  if(work.questions.length) add('h2','חשבון',form);
  const controls = work.questions.map((question,index) => {
    const row = add('label','',form);
    const prose=/[\u0590-\u05ff]/.test(question);
    if(prose) row.classList.add('word-problem');
    else if(question.includes(',') || question.length>19) row.classList.add('wide-math');
    add('bdi', question, row).dir = prose ? 'rtl' : 'ltr';
    const input = add('input','',row);
    Object.assign(input,{type:'number',inputMode:'numeric',min:'-100000',max:'100000',step:'1'});
    input.setAttribute('aria-label','תשובה לתרגיל '+(index+1));
    input.value = savedDraft[index] ?? work.answers[index] ?? '';
    const mark = add('output','',row);
    let serial = 0, timer;
    const show = correct => {
      mark.textContent = correct ? '✓' : '✕';
      mark.setAttribute('aria-label',correct ? 'נכון' : 'לא נכון');
    };
    if (work.answers[index] != null && input.value!=='' && Number(input.value) === work.answers[index]) show(work.marks[index]);
    input.addEventListener('input',() => {
      writeDraft(key,controls.map(c=>c.input.value));
      const current = ++serial;
      clearTimeout(timer);
      mark.textContent = '';
      mark.removeAttribute('aria-label');
      if (!input.value || !input.validity.valid) return;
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
  const practicedKey=key+':english';
  const allowedWords=new Set((work.english??[]).map(w=>w.index));
  const draftWords=readDraft(practicedKey);
  const practiced=new Set([...(work.englishPracticed??[]),...(Array.isArray(draftWords)?draftWords:[])].filter(i=>allowedWords.has(i)));
  if (work.english?.length) {
    englishSection(form,work.english,practiced,()=>writeDraft(practicedKey,[...practiced]));
    if(work.english.some(w=>!isEnglishLetter(w.word)))setTimeout(loadEnglishAudio,0);
    if(work.english.some(w=>isEnglishLetter(w.word)))setTimeout(loadLetterAudio,0);
  }
  const reading = work.reading ? readingSection(form,work.reading,key+':reading') : null;
  const submitArea=add('div','',form);
  submitArea.className='submit-area';
  const button = add('button','סיימתי',submitArea);
  button.className='finish-button';
  button.setAttribute('aria-label','סיימתי, הגשת שיעורי הבית');
  const status = add('p','',submitArea);
  status.className='submit-status';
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
    stamp.submitted=result.submitted;
    const done = result.complete && result.score === result.total && !result.needsRevision;
    locked=done;
    if(result.needsRevision){
      status.textContent='';
      status.removeAttribute('aria-label');
      return;
    }
    status.textContent = '✓';
    status.setAttribute('aria-label',done ? 'כל שיעורי הבית נשמרו בלוח ההורים.' : 'התרגול שבוצע נשמר. אפשר להמשיך ולהגיש שוב.');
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
  if (work.damaged) {
    // The saved work could not be read. Keep it untouched and wait for a new set.
    button.disabled = true;
    status.textContent = 'לא הצלחנו לקרוא את ההגשה. אפשר לבקש סט חדש מההורים.';
  }
  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (outOfDate) return;
    if(!controls.some(c=>c.input.value!=='') && !practiced.size && !reading?.input.value.trim()) {
      status.textContent='יש לבצע לפחות תרגיל אחד.';
      return;
    }
    if (reading) reading.input.disabled=true;
    controls.forEach(c=>{c.stopCheck(); c.input.disabled=true;});
    button.disabled = true;
    status.textContent = '…';
    status.setAttribute('aria-label','שומר את התוצאות');
    try {
      const result = await api('submit',{...stamp,answers:controls.map(c=>c.input.value==='' ? null : c.input.valueAsNumber),englishPracticed:[...practiced],readingAnswer:reading?.input.value});
      if(result.reviewed) {location.reload();return;}
      result.marks.forEach((correct,i)=>{
        controls[i].input.value=result.answers[i]??'';
        if(correct!==null)controls[i].show(correct);
      });
      writeDraft(key,controls.map(c=>c.input.value));
      renderResult(result);
      if (!locked) {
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
  Object.assign(count,{type:'number',min:0,max:catalog.max,step:1,required:true,inputMode:'numeric'});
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
    from.textContent = 'השינויים יחולו בסט חדש או החל מ־'+formatDay(date)+'. הסט הקיים נשמר.';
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
    if (count.valueAsNumber>0 && (!topics.length || count.valueAsNumber < topics.length)) {
      status.textContent='בחרו לפחות נושא אחד. מספר התרגילים צריך להספיק לכל הנושאים שנבחרו.';
      return;
    }
    if (count.valueAsNumber===0 && englishCount.valueAsNumber===0 && readingLevel.value==='off') {
      status.textContent='בחרו לפחות מקצוע אחד.';return;
    }
    const controls=[count,englishCount,readingLevel,level,...checks.map(([,checkbox])=>checkbox),save];
    controls.forEach(control=>{control.disabled=true;});
    status.textContent='שומר…';
    try {
      const result=await api('parent/practice',{student:initial.student,count:count.valueAsNumber,englishCount:englishCount.valueAsNumber,level:level.value,readingLevel:readingLevel.value,topics});
      dirty=false;
      update(result.from,result.plan);
      status.textContent='נשמר. לחצו על סט חדש כדי להחיל עכשיו, או המתינו למחר.';
    } catch(err) { status.textContent=err.message; }
    finally { controls.forEach(control=>{control.disabled=false;}); }
  });
  return update;
}

async function parentView() {
  add('h1','לוח הורים');
  const date = add('p','');
  const refresh = add('button','רענון');
  const message = add('p','');
  message.setAttribute('role','status');
  const playtime=gameTime();
  const progress=add('div','');
  const today = add('div','');
  const reviews=add('div','');
  const settings = add('div','');
  add('h2','תרגול יומי',settings);
  const forms = new Map();
  let busy = false, approving=false, currentDay=null;
  // A small light for each girl. It glows while she has game time left and shows
  // how much, to the second while she is playing. Going in needs no approval.
  // The +5 is for an exceptional day and changes no learning progress.
  function gameTime(){
    const area=add('div','');area.className='game-time';
    add('h2','זמן משחק',area);
    add('p','חשבון, אנגלית ושפה מאושרים = 5 דקות משחק.',area).className='manual-hint';
    const lights=new Map();
    let ticking;
    const paint=()=>{
      let running=false;
      for(const {row,state,playing,shown} of lights.values()){
        const left=Math.max(0,state.left-(state.running?performance.now()-state.at:0));
        const seconds=Math.ceil(left/1000), now=state.running&&left>0;
        running||=now;
        row.classList.toggle('lit',left>0);
        shown.textContent=now?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):Math.ceil(left/60000);
        playing.hidden=!now;
      }
      clearTimeout(ticking);
      if(running)ticking=setTimeout(paint,1000);
    };
    return data=>{
      for(const child of data.today){
        let light=lights.get(child.student);
        if(!light){
          const row=add('div','',area);row.className='game-light';row.dataset.student=child.student;
          add('i','',row).setAttribute('aria-hidden','true');
          const name=add('strong',child.label,row);
          const playing=add('small','במשחק עכשיו',name);
          const amount=add('span','',row);
          const shown=add('b','',amount);shown.dir='ltr';
          amount.append(' דקות');
          const button=add('button','+5',row);
          button.className='manual-progress';
          button.setAttribute('aria-label','תוספת של 5 דקות משחק ל'+child.label);
          button.onclick=()=>more(button,child);
          lights.set(child.student,light={row,playing,shown});
        }
        light.state={left:0,running:false,...child.time,at:performance.now()};
      }
      paint();
    };
  }
  async function more(button,{student,label}){
    if(busy||approving)return;
    const key='game-time:'+student;
    // An earlier press whose reply was lost turned out to be saved.
    const again=savedEarlier(key);
    if(!window.confirm(again?'5 הדקות הקודמות של '+label+' כבר נשמרו. להוסיף עוד 5?'
      :'להוסיף ל'+label+' 5 דקות משחק? ההתקדמות בלימודים לא תשתנה.'))return;
    if(again)forget(key);
    approving=true;button.disabled=true;
    try{
      await command(key,'parent/game-time',{student},currentDay);
      message.textContent='נוספו 5 דקות משחק ל'+label+'.';
      await load();
    } catch(err){message.textContent=err.message;await load();}
    finally{approving=false;button.disabled=false;}
  }
  const showProgress=data=>{
    progress.replaceChildren();
    add('h2','התקדמות',progress);
    add('p','תרגול בבית? לחצו על +1 במקצוע המתאים.',progress).className='manual-hint';
    const table=add('table','',progress);table.className='progress-table';
    const head=add('tr','',add('thead','',table));
    add('th','שם',head);
    for(const label of Object.values(subjectNames)) add('th',label,head);
    const rows=add('tbody','',table);
    for(const child of data.today){
      const row=add('tr','',rows);add('th',child.label,row);
      for(const subject of Object.keys(subjectNames)){
        const n=data.progress[child.student]?.[subject]??0;
        const cell=add('td','',row);
        const count=add('span',Math.min(data.worldMax,n)+'/'+data.worldMax+(n>data.worldMax?' (+'+(n-data.worldMax)+')':''),cell);
        count.dir='ltr';
        if(n>=data.worldMax) cell.className='progress-complete';
        const button=add('button','+1',cell);
        button.className='manual-progress';
        button.setAttribute('aria-label','קידום '+subjectNames[subject]+' ל'+child.label);
        button.dataset.student=child.student;
        button.dataset.subject=subject;
        button.onclick=async()=>{
          if(busy||approving)return;
          const key='manual:'+child.student+':'+subject;
          // An earlier press whose reply was lost turned out to be saved.
          if(savedEarlier(key)) {
            if(!window.confirm('הקידום הקודם ב'+subjectNames[subject]+' ל'+child.label+' כבר נשמר. להוסיף עוד שלב?'))return;
            forget(key);
          }
          approving=true;button.disabled=true;
          try{
            await command(key,'parent/manual-progress',{student:child.student,subject},currentDay);
            message.textContent=subjectNames[subject]+' · '+child.label+' התקדמה בשלב אחד.';
            await load();
          } catch(err){message.textContent=err.message;await load();}
          finally{approving=false;button.disabled=false;}
        };
      }
      // What the three of them have earned together, and what is still missing.
      const magic=magicOf(data.progress[child.student]);
      if(!magic)continue;
      const line=add('td','',add('tr','',rows));
      line.colSpan=4;line.className='progress-magic';line.dataset.student=child.student;
      line.append('✨ קסמים: ');
      add('span',magic.learned+'/'+abilityCount,line).dir='ltr';
      if(magic.learned>=abilityCount){line.append(' · כולם נפתחו');continue;}
      const next=add('span',' · הבא כשכל המקצועות יגיעו ל־'+magic.next,line);
      abilityNames().then(name=>{
        if(name(child.student,magic.next))next.textContent=' · הבא: '+name(child.student,magic.next)+', כשכל המקצועות יגיעו ל־'+magic.next;
      });
    }
  };
  function reviewCard(row,day,container){
    const card=add('article','',container);card.className='review-card';
    add('h3',row.label+(row.day===day?' · היום':' · '+formatDay(row.day))+' · '+time.format(new Date(row.submitted)),card);
    if(row.damaged){add('p','לא הצלחנו לקרוא את ההגשה הזאת. היא נשמרה כמו שהיא.',card);return;}
    if(!row.complete)add('p','הגשה חלקית',card);
    for(const [subject,label] of Object.entries(subjectNames)){
      if(!Object.hasOwn(row.approved,subject))continue;
      const section=add('div','',card);section.className='review-subject';
      const detail=add('details','',section);
      let title=label;
      if(subject==='math')title+=' · '+row.score+' נכונות, '+row.answered+'/'+row.total+' נענו';
      if(subject==='english')title+=' · '+row.english.length+'/'+row.englishTotal+' תורגלו';
      if(row.approved[subject])title+=' ✓';
      add('summary',title,detail);
      if(subject==='math'){
        const list=add('ul','',detail);
        for(const q of row.math){
          const li=add('li','',list);add('bdi',q.question,li).dir=/[\u0590-\u05ff]/.test(q.question)?'rtl':'ltr';
          li.append(q.answer===null?' · לא נענה':' · נענה: '+q.answer+' · נכון: '+q.expected+(q.correct?' ✓':' ✕'));
        }
      }else if(subject==='english'){
        add('p',row.english.map(w=>w.word+' ('+w.hebrew+')').join(', '),detail);
      }else if(row.reading){
        const passage=add('div','',detail);passage.className='reading-card';
        add('p',row.reading.passage,passage);
        add('p','השאלה: '+row.reading.question,passage);
        add('p','תשובת הילדה: '+row.reading.response,passage).className='reading-response';
        add('p','תשובה אפשרית: '+row.reading.answer,passage);
      }
      const actions=add('div','',section);
      actions.className='review-actions';
      const button=add('button',row.approved[subject]?'אושר ✓':'אישור '+label,actions);
      button.className='approve-button';button.disabled=row.approved[subject];
      if(row.approved[subject])continue;
      button.onclick=()=>decide(button,subject,label,false);
      const reject=add('button','דחייה',actions);
      reject.className='reject-button';
      reject.setAttribute('aria-label','דחייה · '+label);
      reject.onclick=()=>decide(reject,subject,label,true);
    }
    const close=add('button','סגירה ללא אישור',card);
    close.className='close-review';
    close.onclick=()=>decide(close,'all','',true);
    async function decide(button,subject,label,rejecting){
      if(busy||approving)return;
      if(subject==='all' && !confirm('לסגור את כל המקצועות הממתינים בהגשה של '+row.label+' ללא אישור? התשובות והאישורים הקיימים יישמרו.'))return;
      approving=true;button.disabled=true;
      try{
        const result=await api(rejecting?'parent/reject':'parent/approve',{
          student:row.student,day:row.day,version:row.version,submitted:row.submitted,subject
        });
        if(rejecting)message.textContent=subject==='all'?'ההגשה נסגרה ללא אישורים נוספים.':label+' נדחה.';
        else message.textContent=result.grew ? label+' אושר. העולם של '+row.label+' התקדם.' : label+' אושר. ההתקדמות כבר ניתנה לסט הזה.';
      } catch(err){
        message.textContent=err.status?err.message:'לא התקבל אישור מהשרת. מרעננים את הרשימה.';
      } finally {
        await load();
        approving=false;button.disabled=false;
      }
    }
  }
  async function load(lightsOnly=false) {
    if (busy) return;
    busy = true;
    refresh.disabled = true;
    try {
      const data=await api('parent');
      currentDay=data.day;
      const note=reconcile(data);
      if(note)message.textContent=note;
      date.textContent = 'היום: '+formatDay(data.day);
      playtime(data);
      if(lightsOnly)return;
      showProgress(data);
      today.replaceChildren();
      add('h2','היום',today);
      for (const row of data.today) {
        const card=add('article','',today);
        add('h3',row.label,card);
        add('p',row.reviewed ? 'הוגש ✓ · '+time.format(new Date(row.submitted))+' · '+row.score+' מתוך '+row.total+' בחשבון' : row.submitted ? (row.complete?'הוגש':'הוגש חלקית')+' · '+time.format(new Date(row.submitted)) : 'טרם הוגש',card);
        const retry=add('button','סט חדש ל'+row.label,card);
        retry.onclick=async()=>{
          const key='new-set:'+row.student;
          const question=savedEarlier(key)
            ? 'הסט החדש ל'+row.label+' כבר נוצר לפני רגע. ליצור עוד סט?'
            : 'להחליף את הסט? כל סט מאושר יקדם את העולם.';
          if (!window.confirm(question)) return;
          if (savedEarlier(key)) forget(key);
          retry.disabled=true;
          try {
            await command(key,'new-set',{student:row.student,expectedVersion:row.version},currentDay);
            message.textContent='הסט התחלף. אותו קישור יפתח את התרגילים החדשים.';
            await load();
          } catch (err) {message.textContent=err.message; retry.disabled=false; await load();}
        };
      }
      reviews.replaceChildren();
      add('h2','ממתינות לאישור',reviews);
      if(!data.reviews.length)add('p','אין הגשות שממתינות לאישור.',reviews);
      for(const row of data.reviews)reviewCard(row,data.day,reviews);
      if (data.practice) {
        for (const plan of data.practice.plans) {
          if (!forms.has(plan.student)) forms.set(plan.student,practiceForm(settings,data.practice,plan));
          else forms.get(plan.student)(data.practice.from,plan);
        }
      }
    } catch (err) { message.textContent=err.message; }
    finally { busy=false; refresh.disabled=false; }
  }
  refresh.onclick=()=>load();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!approving)load();});
  await load();
  // While a parent is reading an answer, only the lights are refreshed.
  setInterval(()=>{if(!document.hidden&&!approving)load(!!reviews.querySelector('details[open]'));},30000);
}

try {
  if (!token) {
    add('h1','שיעורי בית יומיים');
    add('p','פתחו את הקישור האישי שקיבלתם כדי להגיע לתרגול או ללוח ההורים.');
  } else {
    document.querySelector('#home').href=location.pathname+location.search+location.hash;
    if (parent) await parentView();
    else { document.body.classList.add('student-page'); await studentView(); }
  }
} catch (err) { add('p',err.message); }
