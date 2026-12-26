import { sqliteD1 } from './sqlite-d1.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {exercises,handleApi,israelDay,schema} from './app.mjs';
import {renderWorld} from './public/worlds.js';
import {READING_BANK} from './reading-bank.mjs';
import {ADVENTURE_START_DAY,DISTINCT_WORKSHEETS_START_DAY,MEDIUM_READING_START_DAY,readingFor} from './reading.mjs';

const tokens={beginner:'a'.repeat(64),advanced:'b'.repeat(64),parent:'c'.repeat(64)};
const hashes=Object.fromEntries(Object.entries(tokens).map(([role,token])=>[createHash('sha256').update(token).digest('hex'),role]));
const before=new Date('2026-12-03T21:59:20Z');
const after=new Date('2026-12-03T22:01:20Z');

function fixture(){
  const sqlite=new DatabaseSync(':memory:');
  const db=sqliteD1(sqlite);
  const send=(role,path,body,now=before)=>handleApi(new Request('https://example.test/api/'+path,{
    method:body===undefined?'GET':'POST',headers:role?{Authorization:'Bearer '+tokens[role]}:{},
    body:body===undefined?undefined:JSON.stringify(body),
  }),db,now,hashes);
  return {send,sqlite,db};
}

test('stable daily sets, access separation, grading and parent refresh',async()=>{
  const {send,sqlite}=fixture();
  assert.equal((await send(null,'today')).status,401);
  assert.equal((await send('beginner','parent')).status,403);
  assert.equal((await send('parent','today')).status,403);
  const child=await (await send('beginner','today')).json();
  assert.equal(child.day,'2026-12-03');
  assert.equal(child.questions.length,3);
  assert.deepEqual(child,(await (await send('beginner','today')).json()));
  const other=await (await send('advanced','today')).json();
  assert.equal(other.questions.length,4);
  const {day,version}=child;
  const answers=exercises('beginner',day,version).map(q=>q[1]);
  assert.deepEqual(await (await send('beginner','check',{day,version,index:0,answer:answers[0]})).json(),{correct:true});
  let result=await (await send('beginner','submit',{day,version,answers:[-99,...answers.slice(1)],readingAnswer:'תשובה לדוגמה'})).json();
  assert.equal(result.score,2);
  result=await (await send('beginner','submit',{day,version,answers,readingAnswer:'תשובה לדוגמה'})).json();
  assert.equal(result.score,3);
  result=await (await send('beginner','submit',{day,version,answers:[-99,-99,-99],readingAnswer:'תשובה לדוגמה'})).json();
  assert.equal(result.score,3);
  const dashboard=await (await send('parent','parent')).json();
  assert.equal(dashboard.reviews[0].math[0].expected,answers[0]);
  assert.equal(dashboard.today.find(e=>e.student==='beginner').score,3);
  assert.equal(dashboard.today.find(e=>e.student==='advanced').score,null);
  await send('parent','new-set',{student:'beginner'});
  const refreshed=await (await send('beginner','today')).json();
  assert.equal(refreshed.version,1);
  assert.notDeepEqual(refreshed.questions,child.questions);
  assert.equal((await send('beginner','submit',{day,version,answers,readingAnswer:'תשובה לדוגמה'})).status,409);
  assert.equal(israelDay(after),'2026-12-04');
  const tomorrow=await (await send('beginner','today',undefined,after)).json();
  assert.notDeepEqual(tomorrow.questions,child.questions);
  assert.equal(tomorrow.score,null);
  assert.equal((await (await send('parent','parent',undefined,after)).json()).reviews.length,1);
  sqlite.close();
});

test('parent practice plans apply at the next new set or midnight, only for the selected child',async()=>{
  const {send,sqlite}=fixture();
  const json=async (...args)=>{
    const res=await send(...args);
    assert.equal(res.status,200);
    return res.json();
  };
  const child=await json('beginner','today');
  const initial=await json('parent','parent');
  assert.equal(initial.practice.from,'2026-12-04');
  assert.equal(initial.practice.plans[0].count,3);
  assert.equal(initial.practice.plans[1].count,4);
  const chosen={student:'beginner', count:6,level:'hard',topics:['multiplication','division']};
  assert.equal((await send('beginner','parent/practice',chosen)).status,403);
  for(const bad of [
    {count:1}, {count:21}, {student:'other'}, {level:'expert'}, {topics:[]},
    {topics:['constructor']}, {topics:['addition','addition']},
  ]) assert.equal((await send('parent','parent/practice',{...chosen,...bad})).status,400);
  await json('parent','parent/practice',{...chosen,count:7});
  assert.equal((await json('parent','parent/practice',chosen)).from,'2026-12-04');
  assert.deepEqual(await json('beginner','today'),child);
  assert.equal((await json('parent','parent')).practice.plans[0].count,6);
  const next=await json('beginner','today',undefined,after);
  assert.equal(next.total,6);
  assert.equal(new Set(next.questions).size,6);
  assert.equal(next.questions.filter(q=>q.includes('×')).length,3);
  assert.equal(next.questions.filter(q=>q.includes('÷')).length,3);
  assert.equal((await json('advanced','today',undefined,after)).total,4);
  assert.deepEqual(await json('beginner','today',undefined,after),next);
  const answers=exercises('beginner',next.day,next.version,chosen).map(q=>q[1]);
  const result=await json('beginner','submit',{day:next.day,version:next.version,answers,readingAnswer:'תשובה לדוגמה'},after);
  assert.equal(result.score,6);
  const replaced=await json('parent','parent/practice',{...chosen,count:2,level:'easy',topics:['addition']},after);
  assert.equal(replaced.from,'2026-12-05');
  assert.deepEqual((await json('beginner','today',undefined,after)).questions,next.questions);
  await json('parent','new-set',{student:'beginner'},after);
  const refreshed=await json('beginner','today',undefined,after);
  assert.equal(refreshed.total,2);
  assert(refreshed.questions.every(q=>q.includes('+')));
  assert.equal((await json('advanced','today',undefined,after)).total,4);
  assert.deepEqual((await json('parent','parent',undefined,after)).reviews[0].math.map(q=>q.question),next.questions);
  const future=new Date('2026-12-05T22:01:00Z');
  const futureChild=await json('beginner','today',undefined,future);
  assert.equal(futureChild.total,2);
  assert(futureChild.questions.every(q=>q.includes('+')));
  const hist=(await json('parent','parent',undefined,future)).reviews[0];
  assert.equal(hist.score,6);
  assert.equal(hist.total,6);
  assert.deepEqual(hist.math.map(q=>q.question),next.questions);
  sqlite.close();
});

test('all supported topic and level combinations produce bounded integer answers',()=>{
  for(const topic of ['addition','subtraction','multiplication','division','missing']) {
    for(const level of ['easy','medium','hard']) {
      for(let version=0;version<10;version++) {
        const list=exercises('beginner','2026-12-04',version,{count:20,level,topics:[topic]});
        assert.equal(new Set(list.map(([q])=>q)).size,20);
        assert(list.every(([,answer])=>Number.isSafeInteger(answer)&&answer>=0&&answer<=9999));
      }
    }
  }
});

test('English is part of the same daily submission, with independent parent counts and pending review',async()=>{
  const {send,sqlite}=fixture();
  const json=async(...args)=>{ const r=await send(...args); assert.equal(r.status,200); return r.json(); };
  const child=await json('beginner','today');
  assert.equal(child.english.length,5);
  assert.equal(new Set(child.english.map(w=>w.word)).size,5);
  assert(child.english.every(w=>w.hebrew && Number.isInteger(w.index)));
  assert.deepEqual((await json('beginner','today')).english,child.english);
  const {day,version}=child;
  const answers=exercises('beginner',day,version).map(q=>q[1]);
  await json('beginner','submit',{day,version,answers,readingAnswer:'תשובה לדוגמה'});
  let dashboard=await json('parent','parent');
  assert.deepEqual(dashboard.reviews[0].english,child.english);
  const plan={student:'beginner', count:3,level:'easy',topics:['addition'],englishCount:8};
  assert.equal((await send('parent','parent/practice',{...plan,englishCount:11})).status,400);
  assert.equal((await send('parent','parent/practice',{...plan,englishCount:-1})).status,400);
  await json('parent','parent/practice',plan);
  assert.deepEqual((await json('beginner','today')).english,child.english);
  let next=await json('beginner','today',undefined,after);
  assert.equal(next.english.length,8);
  assert.equal((await json('advanced','today',undefined,after)).english.length,5);
  await json('parent','new-set',{student:'beginner'},after);
  const refreshed=await json('beginner','today',undefined,after);
  assert.equal(refreshed.english.length,8);
  assert(refreshed.english.every(w=>!next.english.some(old=>old.index===w.index)));
  assert.deepEqual((await json('beginner','today',undefined,after)).english,refreshed.english);
  await json('parent','parent/practice',{...plan,englishCount:0},after);
  assert.equal((await json('beginner','today',undefined,new Date('2026-12-05T22:01:00Z'))).english.length,0);
  assert.deepEqual((await json('parent','parent')).reviews[0].english,child.english);
  // A unapproved old math-only row is still readable.
  const old=exercises('advanced',day,0).map(([question,expected])=>({question,expected,answer:expected,correct:true}));
  sqlite.prepare('INSERT INTO daily VALUES (?,?,?,?,?,?)').run('advanced',day,0,before.toISOString(),old.length,JSON.stringify(old));
  dashboard=await json('parent','parent');
  assert.deepEqual(dashboard.reviews.find(r=>r.student==='advanced').english,[]);
  assert.deepEqual(dashboard.reviews.find(r=>r.student==='advanced').math,old);
  sqlite.close();
});

test('reading: independent level, new daily passage, written answer and unchanged pending review', async()=>{
  const {send,sqlite}=fixture();
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  const child=await json('beginner','today');
  assert.equal(child.reading.level,'easy');
  assert.equal((await json('advanced','today')).reading.level,'medium');
  assert(!Object.hasOwn(child.reading,'answer'));
  assert.deepEqual((await json('beginner','today')).reading,child.reading);
  const {day,version}=child;
  const answers=exercises('beginner',day,version).map(q=>q[1]);
  for(const bad of ['א'.repeat(501)]) {
    assert.equal((await send('beginner','submit',{day,version,answers,readingAnswer:bad})).status,400);
  }
  const response='זאת תשובה שהילדה הקלידה בעצמה.';
  const result=await json('beginner','submit',{day,version,answers,readingAnswer:response});
  assert.equal(result.reading.response,response);
  assert(!Object.hasOwn(result.reading,'answer'));
  let dashboard=await json('parent','parent');
  assert.equal(dashboard.today[0].reading.response,response);
  assert.equal(dashboard.reviews[0].reading.response,response);
  assert.equal(dashboard.reviews[0].reading.answer,readingFor(day,'easy').answer);
  assert.equal(dashboard.reviews[0].reading.passage,child.reading.passage);
  const plan={student:'beginner',count:3,level:'easy',topics:['addition'],englishCount:5,readingLevel:'hard'};
  assert.equal((await send('parent','parent/practice',{...plan,readingLevel:'expert'})).status,400);
  await json('parent','parent/practice',plan);
  assert.equal((await json('beginner','today')).reading.level,'easy');
  const next=await json('beginner','today',undefined,after);
  assert.equal(next.reading.level,'hard');
  assert.notEqual(next.reading.id,child.reading.id);
  await json('parent','new-set',{student:'beginner'},after);
  const refreshed=await json('beginner','today',undefined,after);
  assert.notEqual(refreshed.reading.id,next.reading.id);
  assert.equal(refreshed.reading.level,'hard');
  assert.deepEqual((await json('beginner','today',undefined,after)).reading,refreshed.reading);
  dashboard=await json('parent','parent',undefined,after);
  assert.equal(dashboard.reviews[0].reading.response,response);
  assert.equal(dashboard.reviews[0].reading.level,'easy');
  // A math+English submission from before the rollout remains as it was.
  const old=exercises('advanced',day,0).map(([question,expected])=>({question,expected,answer:expected,correct:true}));
  sqlite.prepare('INSERT INTO daily VALUES (?,?,?,?,?,?)').run('advanced',day,0,before.toISOString(),old.length,JSON.stringify({math:old,english:[]}));
  assert.equal((await json('advanced','today')).reading,null);
  assert.equal((await json('parent','parent')).reviews.find(r=>r.student==='advanced').reading,null);
  sqlite.close();
});

test('reading bank: unique IDs, complete content, distinct day-to-day within each cycle',()=>{
  const ids=new Set();
  for(const [level,bank] of Object.entries(READING_BANK)) {
    assert(bank.length>=20);
    const seen=new Set();
    for(let offset=0;offset<bank.length;offset++) {
      const d=new Date(Date.parse(ADVENTURE_START_DAY+'T00:00:00Z')+offset*86400000).toISOString().slice(0,10);
      const item=readingFor(d,level);
      assert(item.id===bank[offset].id && item.title && item.passage && item.question.endsWith('?') && item.answer);
      assert(!ids.has(item.id));ids.add(item.id);
      assert(!seen.has(item.passage));seen.add(item.passage);
    }
    assert.equal(seen.size,bank.length);
  }
});

test('adventure rollout leaves an existing worksheet and pending reading answer unchanged',async t=>{
  const {send,sqlite}=fixture();
  t.after(()=>sqlite.close());
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  const start=new Date(ADVENTURE_START_DAY+'T08:00:00Z');
  const oldDate=new Date(start.getTime()-86400000);
  const previous=await json('beginner','today',undefined,oldDate);
  assert(!previous.reading.id.startsWith('adventure-'));
  await json('beginner','submit',{day:previous.day,version:previous.version,answers:[null,null,null],
    englishPracticed:[],readingAnswer:'היא מצאה את החפץ בתיק.'},oldDate);
  assert.equal((await json('beginner','today',undefined,oldDate)).reading.id,previous.reading.id);
  const next=await json('beginner','today',undefined,start);
  assert(next.reading.id.startsWith('adventure-'));
  assert.notEqual(next.reading.passage,previous.reading.passage);
  const review=(await json('parent','parent',undefined,start)).reviews.find(x=>x.day===previous.day);
  assert.equal(review.reading.id,previous.reading.id);
  assert.equal(review.reading.question,previous.reading.question);
  assert.equal(review.reading.response,'היא מצאה את החפץ בתיק.');
});

test('medium reading cutover keeps open worksheets and submitted snapshots intact',async t=>{
  const {send,sqlite}=fixture();
  t.after(()=>sqlite.close());
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  const oldDate=new Date('2026-12-26T21:59:59Z');
  const start=new Date('2026-12-26T22:00:00Z');
  const previous=await json('advanced','today',undefined,oldDate);
  assert.equal(previous.day,'2026-12-26');
  assert.equal(previous.reading.level,'medium');
  assert.equal(previous.reading.passage,READING_BANK.medium.find(x=>x.id===previous.reading.id).passage);
  assert.deepEqual((await json('advanced','today',undefined,oldDate)).reading,previous.reading);
  await json('advanced','submit',{day:previous.day,version:previous.version,
    answers:previous.questions.map(()=>null),englishPracticed:[],readingAnswer:'תשובה קודמת'},oldDate);
  const next=await json('advanced','today',undefined,start);
  assert.equal(next.day,MEDIUM_READING_START_DAY);
  assert.equal(next.reading.passage,readingFor(next.day,'medium',next.version,'advanced').passage);
  assert.notEqual(next.reading.passage,READING_BANK.medium.find(x=>x.id===next.reading.id).passage);
  const review=(await json('parent','parent',undefined,start)).reviews.find(x=>x.day===previous.day);
  assert.equal(review.reading.passage,previous.reading.passage);
  assert.equal(review.reading.question,previous.reading.question);
  assert.equal(review.reading.response,'תשובה קודמת');
});

test('parent approval grows each set once, then erases raw answers',async()=>{
  const {send,sqlite}=fixture();
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  // Seed previous history before launch: authorized one-time purge.
  sqlite.exec(schema);
  sqlite.prepare('INSERT INTO daily VALUES (?,?,?,?,?,?)').run('beginner','2026-12-02',0,before.toISOString(),1,JSON.stringify([{question:'1+1',expected:2,answer:2,correct:true}]));
  let child=await json('beginner','today');
  assert.deepEqual(child.progress,{math:0,english:0,reading:0});
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS n FROM daily WHERE day='2026-12-02'").get().n,0);
  const {day,version}=child;
  const answers=exercises('beginner',day,version).map(q=>q[1]);
  await json('beginner','submit',{day,version,answers,readingAnswer:'טקסט זמני לבדיקה'});
  let parent=await json('parent','parent');
  assert.equal(parent.reviews.length,1);
  assert(!Object.hasOwn(parent,'history'));
  const row=parent.reviews[0];
  const approve={student:'beginner',day,version,submitted:row.submitted,subject:'math'};
  assert.equal((await send('beginner','parent/approve',approve)).status,403);
  assert.equal((await send('parent','parent/approve',{...approve,subject:'unknown'})).status,400);
  assert.equal((await send('parent','parent/approve',{...approve,submitted:'stale'})).status,409);
  await json('parent','parent/approve',approve);
  await json('parent','parent/approve',approve); // idempotent even on repeated click
  assert.deepEqual((await json('beginner','world')).progress,{math:1,english:0,reading:0});
  assert.deepEqual((await json('advanced','world')).progress,{math:0,english:0,reading:0});
  parent=await json('parent','parent');
  assert.equal(parent.reviews[0].approved.math,true);
  assert.equal(parent.reviews[0].approved.english,false);
  assert(parent.reviews[0].reading.response);
  await json('parent','parent/approve',{...approve,subject:'english'});
  assert.deepEqual((await json('beginner','world')).progress,{math:1,english:1,reading:0});
  await json('parent','parent/approve',{...approve,subject:'reading'});
  assert.deepEqual((await json('beginner','world')).progress,{math:1,english:1,reading:1});
  parent=await json('parent','parent');
  assert.equal(parent.reviews.length,0);
  assert.equal(parent.today[0].reviewed,true);
  assert.equal(sqlite.prepare('SELECT details FROM daily WHERE student=? AND day=?').get('beginner',day).details,null);
  assert.equal((await json('beginner','today')).reviewed,true);
  // A new set earns another reward for each independently approved subject.
  await json('parent','new-set',{student:'beginner'});
  child=await json('beginner','today');
  const secondAnswers=exercises('beginner',day,child.version).map(q=>q[1]);
  await json('beginner','submit',{day,version:child.version,answers:secondAnswers,readingAnswer:'תרגול חוזר'});
  assert.deepEqual((await json('beginner','world')).progress,{math:1,english:1,reading:1});
  const second=(await json('parent','parent')).reviews[0];
  assert.equal(second.version,child.version);
  assert.deepEqual(second.approved,{math:false,english:false,reading:false});
  for(const subject of ['math','english','reading']){
    const approved=await json('parent','parent/approve',{student:'beginner',subject,day,version:second.version,submitted:second.submitted});
    assert.equal(approved.grew,true);
  }
  assert.equal((await json('parent','parent')).reviews.length,0);
  await json('beginner','today',undefined,after);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM daily WHERE day=?').get(day).n,0);
  assert.deepEqual((await json('beginner','world',undefined,after)).progress,{math:2,english:2,reading:2});
  sqlite.close();
});

test('late unreviewed work remains available only until approved; independent next day and disabled subject',async()=>{
  const {send,sqlite}=fixture();
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  const first=await json('advanced','today');
  await json('advanced','submit',{day:first.day,version:first.version,answers:exercises('advanced',first.day,first.version).map(q=>q[1]),readingAnswer:'תשובה'});
  await json('parent','parent/practice',{student:'advanced',count:1,level:'easy',topics:['addition'],englishCount:0});
  const next=await json('advanced','today',undefined,after);
  assert.equal(next.english.length,0);
  await json('advanced','submit',{day:next.day,version:next.version,answers:exercises('advanced',next.day,next.version,{count:1,level:'easy',topics:['addition']}).map(q=>q[1]),readingAnswer:'מחר'},after);
  let p=await json('parent','parent',undefined,after);
  assert.equal(p.reviews.length,2);
  const old=p.reviews[0],current=p.reviews[1];
  const body=(r,subject)=>({student:r.student,day:r.day,version:r.version,submitted:r.submitted,subject});
  assert.equal((await send('parent','parent/approve',body(current,'english'),after)).status,400);
  for(const subject of ['math','english','reading'])await json('parent','parent/approve',body(old,subject),after);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM daily WHERE day=?').get(first.day).n,0);
  for(const subject of ['math','reading'])await json('parent','parent/approve',body(current,subject),after);
  p=await json('parent','parent',undefined,after);
  assert.equal(p.reviews.length,0);
  assert.deepEqual(p.progress.advanced,{math:2,english:1,reading:2});
  assert.deepEqual(p.progress.beginner,{math:0,english:0,reading:0});
  sqlite.close();
});

test('both vector worlds have distinct independent stages, blank egg at launch',()=>{
  for(const student of ['beginner','advanced']){
    const start=renderWorld(student,{math:0,english:0,reading:0});
    assert(start.includes('data-world-part="character"'));
    assert(!start.includes('data-world-part="home"'));
    assert(!start.includes('data-world-part="garden"'));
    for(const subject of ['math','english','reading']){
      const stages=new Set();
      for(let level=0;level<=10;level++)stages.add(renderWorld(student,{math:0,english:0,reading:0,[subject]:level}));
      assert.equal(stages.size,11);
    }
  }
});

test('spaced English review follows elapsed dates and changing parent counts without a backlog reset',async()=>{
  const {send,sqlite}=fixture();
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  const dayAt=n=>new Date(Date.UTC(2026,11,3+n,12));
  const plan={student:'beginner',count:1,level:'easy',topics:['addition'],readingLevel:'easy'};
  const setCount=(n,now)=>json('parent','parent/practice',{...plan,englishCount:n},now);
  const complete=async(c,now)=>json('beginner','submit',{day:c.day,version:c.version,
    answers:exercises('beginner',c.day,c.version,c.total===3?undefined:plan).map(q=>q[1]),readingAnswer:'תשובה'},now);
  let c=await json('beginner','today',undefined,dayAt(0));
  const first=c.english.map(w=>w.index);
  assert.equal(first.length,5);
  assert(c.english.every(w=>!w.review));
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM english_progress').get().n,0); // opening isn't practicing
  await setCount(1,dayAt(0));
  await complete(c,dayAt(0));await complete(c,dayAt(0));
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM english_progress').get().n,5);
  assert.equal(sqlite.prepare('SELECT MAX(repetitions) AS n FROM english_progress').get().n,1);
  c=await json('beginner','today',undefined,dayAt(1));
  assert.equal(c.english.length,1);assert.equal(c.english[0].review,true);
  assert.equal(c.english[0].index,first[0]);
  await setCount(10,dayAt(1));await complete(c,dayAt(1));
  assert.equal(sqlite.prepare('SELECT next_due FROM english_progress WHERE student=? AND word_index=?').get('beginner',first[0]).next_due,'2026-12-07');
  const tomorrow=await json('beginner','today',undefined,dayAt(2));
  assert.equal(tomorrow.english.length,10);
  assert.deepEqual(tomorrow.english.filter(w=>w.review).map(w=>w.index),first.slice(1));
  assert.equal(tomorrow.english.filter(w=>!w.review).length,6);
  assert.deepEqual(tomorrow.english,(await json('beginner','today',undefined,dayAt(2))).english);
  await setCount(0,dayAt(2));await complete(tomorrow,dayAt(2));
  const statesBefore=sqlite.prepare('SELECT * FROM english_progress ORDER BY student,word_index').all();
  c=await json('beginner','today',undefined,dayAt(3));assert.equal(c.english.length,0);
  await complete(c,dayAt(3));assert.deepEqual(sqlite.prepare('SELECT * FROM english_progress ORDER BY student,word_index').all(),statesBefore);
  await setCount(1,dayAt(3));
  c=await json('beginner','today',undefined,dayAt(6)); // missed 2 days: overdue words remain
  assert.equal(c.english.length,1);assert(c.english[0].review);
  assert(c.english[0].index>=0&&c.english[0].index<11);
  assert((await json('advanced','today',undefined,dayAt(6))).english.every(w=>!w.review));
  await complete(c,dayAt(6));
  await json('parent','new-set',{student:'beginner'},dayAt(6));
  const refreshed=await json('beginner','today',undefined,dayAt(6));
  assert.equal(refreshed.english.length,1);
  assert.notEqual(refreshed.english[0].index,c.english[0].index);
  assert.deepEqual((await json('beginner','today',undefined,dayAt(6))).english,refreshed.english);
  sqlite.close();
});

test('review intervals advance only on a completed due review, including an idempotent retry',async()=>{
  const {send,sqlite}=fixture();
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  const now=n=>new Date(Date.UTC(2026,11,3+n,12));
  const start=await json('beginner','today',undefined,now(0));
  const word=start.english[0].index;
  const row=()=>sqlite.prepare('SELECT repetitions,last_seen,next_due FROM english_progress WHERE student=? AND word_index=?').get('beginner',word);
  await json('beginner','submit',{day:start.day,version:start.version,answers:exercises('beginner',start.day,start.version).map(q=>q[1]),englishPracticed:[word],readingAnswer:'תשובה'},now(0));
  assert.equal(row().next_due,'2026-12-04');
  // Parent approval is an idempotent consistency check, not a second exposure.
  const p=await json('parent','parent',undefined,now(0));const pending=p.reviews[0];
  await json('parent','parent/approve',{student:'beginner',subject:'english',day:pending.day,version:pending.version,submitted:pending.submitted},now(0));
  assert.equal(row().repetitions,1);
  for(const [offset,expectedReps,due] of [[1,2,'2026-12-07'],[4,3,'2026-12-14'],[11,4,'2026-12-28'],[25,5,'2027-01-27']]){
    const c=await json('beginner','today',undefined,now(offset));
    assert(c.english.some(w=>w.index===word&&w.review));
    await json('beginner','submit',{day:c.day,version:c.version,answers:exercises('beginner',c.day,c.version).map(q=>q[1]),englishPracticed:[word],readingAnswer:'תשובה'},now(offset));
    assert.equal(row().repetitions,expectedReps);assert.equal(row().next_due,due);
  }
  sqlite.close();
});

test('word queue is capacity-limited, deterministic and balances new words with oldest due reviews',async()=>{
  const {englishWords,vocabulary}=await import('./vocabulary.mjs');
  const states=[
    {word_index:3,repetitions:2,last_seen:'2026-12-01',next_due:'2026-12-04'},
    {word_index:8,repetitions:1,last_seen:'2026-12-01',next_due:'2026-12-02'},
    {word_index:4,repetitions:2,last_seen:'2026-12-03',next_due:'2026-12-06'}
  ];
  assert.deepEqual(englishWords('2026-12-05',1,states).map(w=>w.index),[0]); // most recent exposure was a review
  const justIntroduced=[...states,{word_index:5,repetitions:1,last_seen:'2026-12-04',next_due:'2026-12-05'}];
  assert.deepEqual(englishWords('2026-12-05',1,justIntroduced).map(w=>w.index),[8]); // alternate back to oldest due
  const ten=englishWords('2026-12-05',10,states);
  assert.equal(ten.length,10);assert.equal(new Set(ten.map(w=>w.index)).size,10);
  assert.deepEqual(ten.filter(w=>w.review).map(w=>w.index),[3,8]);
  assert.deepEqual(englishWords('2026-12-05',10,states),ten);
  assert.deepEqual(englishWords('2026-12-05',0,states),[]);
  const known=vocabulary.map((_,word_index)=>({word_index,repetitions:6,last_seen:'2026-12-04',next_due:'2027-01-04'}));
  const full=englishWords('2026-12-05',10,known);assert.equal(full.length,10);assert(full.every(w=>w.review));
});

test('a due backlog cannot crowd new words out of 2–10 slots; one-slot days alternate',async()=>{
  const {englishWords}=await import('./vocabulary.mjs');
  const old=Array.from({length:25},(_,word_index)=>({word_index,repetitions:2,last_seen:'2026-12-01',next_due:'2026-12-04'}));
  for(let count=2;count<=10;count++){
    const words=englishWords('2026-12-05',count,old);
    assert.equal(words.length,count);
    assert.equal(words.filter(w=>w.review).length,Math.floor(count/2));
    assert.equal(words.filter(w=>!w.review).length,Math.ceil(count/2));
    assert.deepEqual(words.filter(w=>w.review).map(w=>w.index),Array.from({length:Math.floor(count/2)},(_,i)=>i));
  }
  let states=old;
  const first=englishWords('2026-12-05',1,states)[0];
  assert.equal(first.review,false);
  states=[...states,{word_index:first.index,repetitions:1,last_seen:'2026-12-05',next_due:'2026-12-06'}];
  const second=englishWords('2026-12-06',1,states)[0];
  assert.equal(second.review,true);
  states=states.map(s=>s.word_index===second.index?{...s,repetitions:3,last_seen:'2026-12-06',next_due:'2026-12-13'}:s);
  assert.equal(englishWords('2026-12-07',1,states)[0].review,false);
  const previous=englishWords('2026-12-05',5,old);
  const refreshed=englishWords('2026-12-05',5,old,previous.map(w=>w.index));
  assert.equal(refreshed.filter(w=>w.review).length,2);
  assert(refreshed.every(w=>!previous.some(p=>p.index===w.index)));
});

test('new set adopts math, English and reading settings atomically and retains the prior submission',async t=>{
  const {send,sqlite}=fixture();
  t.after(()=>sqlite.close());
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  const child=await json('beginner','today');
  const sibling=await json('advanced','today');
  const submitted=await json('beginner','submit',{day:child.day,version:child.version,answers:[1,null,null],englishPracticed:[child.english[0].index]});
  const original=sqlite.prepare('SELECT details FROM daily WHERE student=? AND day=? AND version=?').get('beginner',child.day,child.version).details;
  const plan={student:'beginner',count:7,level:'hard',topics:['multiplication'],englishCount:10,readingLevel:'hard'};
  await json('parent','parent/practice',plan);
  assert.deepEqual((await json('beginner','today')).questions,child.questions);
  const command={student:'beginner',commandId:'new-set-settings-test-1',expectedVersion:child.version};
  const issued=await json('parent','new-set',command);
  assert.equal(issued.applied,true);
  const refreshed=await json('beginner','today');
  assert.equal(refreshed.total,7);
  assert(refreshed.questions.every(q=>q.includes('×')));
  assert.equal(refreshed.english.length,10);
  assert.equal(refreshed.reading.level,'hard');
  assert.deepEqual(await json('beginner','today'),refreshed);
  assert.deepEqual(await json('advanced','today'),sibling);
  assert.equal(sqlite.prepare('SELECT details FROM daily WHERE student=? AND day=? AND version=?').get('beginner',child.day,child.version).details,original);
  const review=(await json('parent','parent')).reviews.find(r=>r.submitted===submitted.submitted);
  assert.equal(review.answered,1);
  // Saving again and retrying the original request cannot activate another plan.
  await json('parent','parent/practice',{...plan,count:2,englishCount:0,readingLevel:'easy',topics:['addition']});
  assert.equal((await json('parent','new-set',command)).applied,false);
  assert.deepEqual(await json('beginner','today'),refreshed);
  assert.equal((await send('parent','new-set',{student:'beginner',commandId:'stale-settings-command',expectedVersion:child.version})).status,409);
  assert.deepEqual(await json('beginner','today'),refreshed);
  await json('parent','new-set',{student:'beginner',commandId:'new-set-settings-test-2',expectedVersion:refreshed.version});
  const latest=await json('beginner','today');
  assert.equal(latest.total,2);
  assert.equal(latest.english.length,0);
  assert.equal(latest.reading.level,'easy');
});

test('explicit parent refresh changes all three sections without advancing review or world progress',async()=>{
  const {send,sqlite}=fixture();
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  const state=()=>sqlite.prepare('SELECT * FROM english_progress ORDER BY student,word_index').all();
  const original=await json('beginner','today');
  const other=await json('advanced','today');
  let last=original;
  for(let n=1;n<=4;n++){
    await json('parent','new-set',{student:'beginner'});
    const current=await json('beginner','today');
    assert.equal(current.version,n);
    assert.notDeepEqual(current.questions,last.questions);
    assert.notEqual(current.reading.id,last.reading.id);
    assert.equal(current.reading.level,last.reading.level);
    assert.equal(current.english.length,last.english.length);
    assert(current.english.every(w=>!last.english.some(old=>old.index===w.index)));
    assert.deepEqual(current,await json('beginner','today'));
    assert.deepEqual(await json('advanced','today'),other);
    assert.deepEqual(state(),[]);
    last=current;
  }
  await json('beginner','submit',{day:last.day,version:last.version,
    answers:exercises('beginner',last.day,last.version).map(q=>q[1]),readingAnswer:'תשובה'});
  assert.equal(state().length,last.english.length);
  const review=(await json('parent','parent')).reviews[0];
  for(const subject of ['math','english','reading']){
    await json('parent','parent/approve',{student:'beginner',day:review.day,version:review.version,submitted:review.submitted,subject});
  }
  const recorded=state();
  await json('parent','new-set',{student:'beginner'});
  const current=await json('beginner','today');
  assert(current.english.every(w=>!last.english.some(old=>old.index===w.index)));
  assert.notEqual(current.reading.id,last.reading.id);
  assert.deepEqual(state(),recorded);
  assert.deepEqual(current.progress,{math:1,english:1,reading:1});
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM refreshed_english').get().n,1);
  sqlite.close();
});

test('previously issued math-only set is unchanged until explicit parent refresh',async()=>{
  const {send,sqlite}=fixture();
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  const initial=await json('beginner','today');
  sqlite.prepare('INSERT INTO daily(student,day,version) VALUES (?,?,?)').run('beginner',initial.day,1);
  const legacy=await json('beginner','today');
  assert.equal(legacy.version,1);
  assert.deepEqual(legacy.english,initial.english);
  assert.deepEqual(legacy.reading,initial.reading);
  await json('parent','new-set',{student:'beginner'});
  const refreshed=await json('beginner','today');
  assert.equal(refreshed.version,2);
  assert.notEqual(refreshed.reading.id,legacy.reading.id);
  assert(refreshed.english.every(w=>!legacy.english.some(old=>old.index===w.index)));
  sqlite.close();
});

test('lightweight world polling exposes the active version and completed approval',async()=>{
  const {send,sqlite}=fixture();
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  const original=await json('advanced','today');
  let state=await json('advanced','world');
  assert.deepEqual([state.day,state.version,state.reviewed],[original.day,0,false]);
  await json('advanced','submit',{day:original.day,version:original.version,
    answers:exercises('advanced',original.day,original.version).map(q=>q[1]),readingAnswer:'תשובה'});
  assert.equal((await json('advanced','world')).reviewed,false);
  const review=(await json('parent','parent')).reviews[0];
  for(const subject of ['math','english','reading'])await json('parent','parent/approve',{student:'advanced',day:review.day,version:review.version,submitted:review.submitted,subject});
  state=await json('advanced','world');
  assert.equal(state.reviewed,true);
  assert.deepEqual(state.progress,{math:1,english:1,reading:1});
  await json('parent','new-set',{student:'advanced'});
  state=await json('advanced','world');
  assert.deepEqual([state.version,state.reviewed],[1,false]);
  assert.deepEqual(state.progress,{math:1,english:1,reading:1});
  assert.equal((await json('beginner','world')).version,0);
  assert.equal((await json('advanced','world',undefined,after)).day,'2026-12-04');
  sqlite.close();
});

test('partial work only records answered subjects and can be extended after its first review',async()=>{
  const {send,sqlite}=fixture();
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  const c=await json('advanced','today');
  const answers=exercises('advanced',c.day,c.version).map(q=>q[1]);
  const blank=answers.map(()=>null);
  assert.equal((await send('advanced','submit',{day:c.day,version:c.version,answers:blank,englishPracticed:[],readingAnswer:''})).status,400);
  const first=await json('advanced','submit',{day:c.day,version:c.version,answers:[answers[0],...blank.slice(1)],englishPracticed:[],readingAnswer:''});
  assert.equal(first.complete,false);assert.equal(first.answered,1);
  assert.deepEqual(first.marks,[true,...blank.slice(1)]);
  let r=(await json('parent','parent')).reviews[0];
  assert.deepEqual(r.approved,{math:false});assert.equal(r.english.length,0);assert.equal(r.reading,null);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM english_progress').get().n,0);
  const approve=async(row,subject)=>json('parent','parent/approve',{student:'advanced',day:row.day,version:row.version,submitted:row.submitted,subject});
  assert.equal((await approve(r,'math')).grew,true);
  assert.equal((await json('advanced','today')).reviewed,false);
  assert.equal((await json('parent','parent')).reviews.length,0);
  const extra=await json('advanced','submit',{day:c.day,version:c.version,answers:blank,englishPracticed:[c.english[0].index],readingAnswer:'תשובה'});
  assert.equal(extra.answered,1);assert.equal(extra.englishPracticed.length,1);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM english_progress').get().n,1);
  r=(await json('parent','parent')).reviews[0];
  assert.deepEqual(r.approved,{math:true,english:false,reading:false});
  assert.equal(r.english.length,1);assert.equal(r.reading.response,'תשובה');
  await approve(r,'english');await approve(r,'reading');
  const final=await json('advanced','submit',{day:c.day,version:c.version,answers,englishPracticed:c.english.map(w=>w.index),readingAnswer:''});
  assert.equal(final.complete,true);assert.equal(final.score,c.total);
  assert.equal(final.reading.response,'תשובה');
  r=(await json('parent','parent')).reviews[0];
  assert.deepEqual(r.approved,{math:false,english:false,reading:true});
  assert.equal((await approve(r,'math')).grew,false);
  assert.equal((await approve(r,'english')).grew,false);
  assert.equal((await json('advanced','today')).reviewed,true);
  assert.equal((await json('parent','parent')).reviews.length,0);
  assert.deepEqual((await json('advanced','world')).progress,{math:1,english:1,reading:1});
  sqlite.close();
});

test('two different unreviewed sets on the same day remain separately visible',async()=>{
  const {send,sqlite}=fixture();
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  let c=await json('beginner','today');
  const submit=async(work)=>json('beginner','submit',{day:work.day,version:work.version,answers:exercises('beginner',work.day,work.version).map(q=>q[1]),englishPracticed:[],readingAnswer:''});
  await submit(c);
  await json('parent','new-set',{student:'beginner'});
  c=await json('beginner','today');
  await submit(c);
  const r=(await json('parent','parent')).reviews;
  assert.equal(r.length,2);
  assert.deepEqual(r.map(x=>x.version),[0,1]);
  const approve=async(row)=>json('parent','parent/approve',{student:'beginner',day:row.day,version:row.version,submitted:row.submitted,subject:'math'});
  assert.equal((await approve(r[0])).grew,true);
  assert.deepEqual((await json('parent','parent')).reviews.map(x=>x.version),[1]);
  assert.equal((await approve(r[1])).grew,true);
  assert.equal((await json('beginner','world')).progress.math,2);
  assert.equal((await json('parent','parent')).reviews.length,0);
  assert.equal((await json('beginner','today')).reviewed,false);
  await json('beginner','today',undefined,after);
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM daily WHERE day=?').get(c.day).n,0);
  sqlite.close();
});

test('legacy rewards survive migration and an explicitly approved omitted receipt earns exactly once',async()=>{
  const {send,sqlite}=fixture();
  const {approvalSchema}=await import('./world.mjs');
  sqlite.exec(schema);sqlite.exec(approvalSchema);
  const day='2026-12-03',submitted=before.toISOString();
  for(const subject of ['math','english','reading'])sqlite.prepare('INSERT INTO world_approvals VALUES (?,?,?)').run('advanced',day,subject);
  sqlite.prepare('INSERT INTO daily VALUES (?,?,?,?,?,?)').run('advanced',day,2,submitted,4,null);
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  assert.deepEqual((await json('advanced','world')).progress,{math:1,english:1,reading:1});
  const approve={student:'advanced',day,version:2,submitted,subject:'math'};
  assert.equal((await json('parent','parent/approve',approve)).grew,false);
  assert.equal((await send('advanced','parent/approve',{...approve,restoreLegacyCredit:true})).status,403);
  for(const subject of ['math','english','reading']){
    const body={...approve,subject,restoreLegacyCredit:true};
    assert.equal((await json('parent','parent/approve',body)).grew,true);
    assert.equal((await json('parent','parent/approve',body)).grew,false);
  }
  assert.deepEqual((await json('advanced','world')).progress,{math:2,english:2,reading:2});
  assert.deepEqual((await json('beginner','world')).progress,{math:0,english:0,reading:0});
  sqlite.close();
});

test('already rewarded legacy partial set cannot double-grow when its math is extended',async()=>{
  const {send,sqlite}=fixture();
  const {approvalSchema}=await import('./world.mjs');
  sqlite.exec(schema);sqlite.exec(approvalSchema);
  const day='2026-12-03',submitted=before.toISOString(),version=0;
  const list=exercises('beginner',day,version);
  const partial=list.map(([question,expected],i)=>({question,expected,answer:i===0?expected:null,correct:i===0}));
  sqlite.prepare('INSERT INTO world_approvals VALUES (?,?,?)').run('beginner',day,'math');
  sqlite.prepare('INSERT INTO daily VALUES (?,?,?,?,?,?)').run('beginner',day,version,submitted,1,JSON.stringify({math:partial,english:[],englishPracticed:[],reading:null,reviewedSubjects:['math']}));
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  assert.equal((await json('beginner','world')).progress.math,1);
  await json('beginner','submit',{day,version,answers:list.map(q=>q[1]),englishPracticed:[]});
  const p=(await json('parent','parent')).reviews[0];
  assert.equal((await json('parent','parent/approve',{student:'beginner',day,version,submitted:p.submitted,subject:'math'})).grew,false);
  assert.equal((await json('beginner','world')).progress.math,1);
  sqlite.close();
});

test('manual parent awards grow the same counters without creating or reviewing a submission',async()=>{
  const {send,sqlite}=fixture();
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  // Five minutes for each, so that the world itself can be read as well.
  for(const student of ['beginner','advanced'])await json('parent','parent/game-time',{student,commandId:'five-minutes-'+student});
  const child=await json('beginner','today');
  const body={student:'beginner',subject:'math'};
  assert.equal((await send(null,'parent/manual-progress',body)).status,401);
  assert.equal((await send('beginner','parent/manual-progress',body)).status,403);
  assert.equal((await send('parent','parent/manual-progress',{...body,subject:'constructor'})).status,400);
  assert.equal((await send('parent','parent/manual-progress',{...body,student:'other'})).status,400);
  assert.deepEqual((await json('parent','parent/manual-progress',body)).progress,{math:1,english:0,reading:0});
  await Promise.all([json('parent','parent/manual-progress',body),json('parent','parent/manual-progress',body)]);
  await json('parent','parent/manual-progress',{student:'advanced',subject:'english'});
  await json('parent','parent/manual-progress',{student:'beginner',subject:'reading'});
  const expected={math:3,english:0,reading:1};
  assert.deepEqual(await json('beginner','today'),{...child,progress:expected});
  assert.deepEqual((await json('beginner','world')).progress,expected);
  assert.deepEqual((await json('beginner','world?game=1')).progress,expected);
  assert.deepEqual((await json('advanced','world?game=1')).visit,expected);
  const parent=await json('parent','parent');
  assert.deepEqual(parent.progress,{beginner:expected,advanced:{math:0,english:1,reading:0}});
  assert.equal(parent.reviews.length,0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM daily').get().n,0);
  const row=await json('beginner','submit',{day:child.day,version:child.version,answers:[1,...child.questions.slice(1).map(()=>null)],englishPracticed:[],readingAnswer:''});
  await json('parent','parent/manual-progress',body);
  assert.equal((await json('parent','parent')).reviews[0].approved.math,false);
  const approved=await json('parent','parent/approve',{...body,day:row.day,version:row.version,submitted:row.submitted});
  assert.equal(approved.grew,true);
  assert.equal(approved.progress.math,5);
  const repeated=await json('parent','parent/approve',{...body,day:row.day,version:row.version,submitted:row.submitted});
  assert.equal(repeated.grew,false);
  for(let i=0;i<7;i++)await json('parent','parent/manual-progress',body);
  assert.equal((await json('beginner','world?game=1')).progress.math,12);
  assert.equal((await json('advanced','world?game=1')).visit.math,12);
  // Raw awards are never capped. Only what the sister sees is.
  for(let i=0;i<9;i++)await json('parent','parent/manual-progress',body);
  assert.equal((await json('beginner','world?game=1')).progress.math,21);
  assert.equal((await json('advanced','world?game=1')).visit.math,20);
  assert.equal((await json('parent','parent',undefined,after)).progress.beginner.math,21);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM world_manual_progress').get().n,3);
  sqlite.close();
});

test('game stays closed and read-only before the upgrade, and shows old rewards after it',async()=>{
  const {send,sqlite}=fixture();
  sqlite.exec("CREATE TABLE world_approvals (student TEXT, day TEXT, subject TEXT, PRIMARY KEY(student,day,subject)); CREATE TABLE world_set_approvals (student TEXT, day TEXT, version INTEGER, subject TEXT, credited INTEGER, PRIMARY KEY(student,day,version,subject)); INSERT INTO world_approvals VALUES ('advanced','2026-12-01','math'); INSERT INTO world_set_approvals VALUES ('advanced','2026-12-02',1,'math',1)");
  const world=async()=>(await send('advanced','world?game=1')).json();
  assert.deepEqual(await world(),{student:'advanced',time:{left:0,running:false,sun:0}});
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM sqlite_master WHERE type=?').get('table').n,2);
  const res=await send('parent','parent/manual-progress',{student:'advanced',subject:'math'});
  assert.equal(res.status,200);
  assert.equal((await res.json()).progress.math,3);
  assert.equal('progress' in await world(),false);
  await send('parent','parent/game-time',{student:'advanced',commandId:'five-minutes-advanced'});
  assert.deepEqual((await world()).progress,{math:3,english:0,reading:0});
  sqlite.close();
});

test('new-set rolls back its daily version when the English snapshot write fails',async t=>{
  const {send,sqlite}=fixture();
  t.after(()=>sqlite.close());
  const today=async()=> (await send('beginner','today')).json();
  const beforeSet=await today();
  sqlite.exec(`CREATE TRIGGER fail_snapshot BEFORE INSERT ON refreshed_english
    BEGIN SELECT RAISE(ABORT, 'snapshot failed'); END`);
  await assert.rejects(send('parent','new-set',{student:'beginner'}),/snapshot failed/);
  assert.deepEqual(await today(),beforeSet);
  sqlite.exec('DROP TRIGGER fail_snapshot');
  assert.equal((await send('parent','new-set',{student:'beginner'})).status,200);
  assert.equal((await today()).version,beforeSet.version+1);
});

test('API uses D1 batches for English, approval and set refresh, including zero changes',async t=>{
  const {db,send,sqlite}=fixture();
  t.after(()=>sqlite.close());
  const json=async(...args)=>{
    const response=await send(...args);
    assert.equal(response.status,200);
    return response.json();
  };
  const student='advanced';
  // The first request applies the schema migrations (one batch each).
  const {day,version,questions,english}=await json(student,'today');
  const batch=t.mock.method(db,'batch');
  await json(student,'submit',{day,version,answers:questions.map(()=>null),
    englishPracticed:[english[0].index],readingAnswer:''});
  const [{submitted}]=(await json('parent','parent')).reviews;
  await json('parent','parent/approve',{student,day,version,submitted,subject:'english'});
  await json('parent','new-set',{student});
  const changes=await Promise.all(batch.mock.calls.map(async call=>
    (await call.result).map(result=>result.meta.changes)));
  // Same-day English review is a successful no-op, not a SQL error.
  // Approval: review flag + set reward (+1 counter row written by its trigger,
  // which D1 includes in meta.changes) + the visit it might have lengthened.
  // New set: command, version, English snapshot and command result, all in one
  // transaction.
  assert.deepEqual(changes,[[1],[1,2,0],[0],[1,1,1,1]]);
});

function reviewFixture(t){
  const {send,sqlite}=fixture();
  t.after(()=>sqlite.close());
  const student='beginner';
  const json=async(...args)=>{
    const r=await send(...args);
    assert.equal(r.status,200);
    return r.json();
  };
  const decide=(row,subject,action='reject',role='parent')=>send(role,'parent/'+action,{
    student,day:row.day,version:row.version,submitted:row.submitted,subject
  });
  return {student,sqlite,json,decide,send,today:()=>json(student,'today'),
    reviews:async()=> (await json('parent','parent')).reviews};
}

test('partial rejection preserves answers, other pending work and retry safety',async t=>{
  const {student,sqlite,json,decide,today,reviews,send}=reviewFixture(t);
  const {day,version,questions}=await today();
  const request={day,version,submitted:null,answers:questions.map((_,i)=>i?null:-999),englishPracticed:[],readingAnswer:'תשובה'};
  await json(student,'submit',request);
  const original=await today(),[row]=await reviews();
  assert.equal((await decide(row,'math','reject',student)).status,403);
  assert.equal((await decide(row,'english')).status,400);
  assert.equal((await decide(row,'math')).status,200);
  assert.deepEqual((await reviews())[0].approved,{reading:false});
  assert.equal((await decide(row,'math','approve')).status,409);
  assert.equal((await decide(row,'all')).status,200);
  assert.equal((await decide(row,'all')).status,200);
  assert.deepEqual(await reviews(),[]);
  assert.deepEqual(await today(),{...original,needsRevision:true});
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM world_set_approvals').get().n,0);
  await json(student,'submit',request); // old request replayed after a lost response
  assert.deepEqual(await reviews(),[]);
  const sent=await json(student,'submit',{...request,submitted:row.submitted});
  assert.equal((await send(student,'submit',{...request,submitted:row.submitted,readingAnswer:'ישן'})).status,409);
  assert.notEqual(sent.submitted,row.submitted); // fixed clock, same answers
  assert.equal((await decide(row,'all')).status,409);
  assert.deepEqual((await reviews())[0].approved,{math:false,reading:false});
  assert.equal((await (await decide(sent,'math','approve')).json()).grew,true);
  assert.equal((await decide(sent,'math')).status,409);
  await decide(sent,'all');
  assert.deepEqual(await reviews(),[]);
  const corrected=await json(student,'submit',{...request,submitted:sent.submitted,answers:exercises(student,day,version).map(q=>q[1])});
  assert.equal(corrected.score,questions.length);
  assert.equal((await (await decide(corrected,'math','approve')).json()).grew,false);
  assert.deepEqual((await today()).progress,{math:1,english:0,reading:0});
});

test('complete rejected work stays editable through other approvals and can finish normally',async t=>{
  const {student,json,decide,today,reviews}=reviewFixture(t);
  const {day,version}=await today();
  const answers=exercises(student,day,version).map(q=>q[1]);
  const request={day,version,answers,readingAnswer:'ראשונה'};
  const sent=await json(student,'submit',request);
  assert.equal(sent.complete,true);
  await decide(sent,'english','approve');
  await decide(sent,'reading');
  await decide(sent,'math','approve');
  assert.deepEqual(await reviews(),[]);
  const work=await today();
  assert.equal(work.reviewed,false);
  assert.equal((await json(student,'world')).needsRevision,true);
  assert.deepEqual(work.answers,answers);
  assert.equal(work.reading.response,'ראשונה');
  assert.deepEqual(work.progress,{math:1,english:1,reading:0});
  const updated=await json(student,'submit',{...request,submitted:work.submitted,readingAnswer:'שנייה'});
  assert.deepEqual((await reviews())[0].approved,{math:true,english:true,reading:false});
  assert.equal((await decide(sent,'all')).status,409);
  assert.equal((await (await decide(updated,'reading','approve')).json()).grew,true);
  assert.equal((await (await decide(updated,'reading','approve')).json()).grew,false);
  assert.equal((await today()).reviewed,true);
  assert.deepEqual((await today()).progress,{math:1,english:1,reading:1});
});

test('closing an old set affects only that card and pruning waits for the next day',async t=>{
  const {student,sqlite,json,decide,today,reviews}=reviewFixture(t);
  async function submit(){
    const {day,version,questions}=await today();
    return json(student,'submit',{day,version,answers:questions.map(()=>1),englishPracticed:[]});
  }
  const old=await submit();
  await json('parent','new-set',{student});
  await submit();
  const current=await today();
  assert.equal((await decide(old,'all')).status,200);
  assert.deepEqual(await today(),current);
  assert.deepEqual((await reviews()).map(r=>r.version),[current.version]);
  const count=()=>sqlite.prepare('SELECT COUNT(*) n FROM daily WHERE details IS NOT NULL').get().n;
  assert.equal(count(),2);
  await json('parent','parent',undefined,after);
  assert.equal(count(),1);
});

test('concurrent approval and rejection compare the exact snapshot',async t=>{
  const {student,json,decide,today,reviews}=reviewFixture(t);
  const {day,version,questions}=await today();
  const row=await json(student,'submit',{day,version,answers:questions.map(()=>2),englishPracticed:[]});
  const [approve,reject]=await Promise.all([decide(row,'math','approve'),decide(row,'math')]);
  assert.deepEqual([approve.status,reject.status].sort(),[200,409]);
  const work=await today();
  assert.equal(work.needsRevision,reject.ok);
  assert.equal(work.progress.math,Number(approve.ok));
  assert.deepEqual(await reviews(),[]);
});

test('five-digit multiplication answer passes checking, submission and parent review',async()=>{
  const {send,sqlite}=fixture();
  const when=new Date('2026-12-24T08:00:00Z'),day=israelDay(when);
  const plan={student:'advanced',count:20,level:'medium',topics:['multiplication']};
  assert.equal((await send('parent','parent/practice',plan,new Date('2026-12-23T08:00:00Z'))).status,200);
  let version=0,list;
  for(;version<10000;version++){
    list=exercises('advanced',day,version,plan);
    if(list.some(([,answer])=>answer===10000))break;
  }
  assert(version<10000);
  sqlite.prepare('INSERT INTO daily(student,day,version) VALUES(?,?,?)').run('advanced',day,version);
  const work=await (await send('advanced','today',undefined,when)).json();
  assert.deepEqual(work.questions,list.map(([q])=>q));
  const index=list.findIndex(([,a])=>a===10000);
  assert.deepEqual(await (await send('advanced','check',{day,version,index,answer:10000},when)).json(),{correct:true});
  assert.equal((await send('advanced','check',{day,version,index,answer:100001},when)).status,400);
  const sent=await (await send('advanced','submit',{day,version,answers:list.map(([,a])=>a)},when)).json();
  assert.equal(sent.score,20);
  const parent=await (await send('parent','parent',undefined,when)).json();
  assert.equal(parent.reviews[0].math[index].expected,10000);
  sqlite.close();
});


test('six-digit hard multiplication answer passes checking and submission',async()=>{
  const {send,sqlite}=fixture();
  const when=new Date('2026-12-24T08:00:00Z'),day=israelDay(when);
  const plan={student:'advanced',count:20,level:'hard',topics:['multiplication']};
  assert.equal((await send('parent','parent/practice',plan,new Date('2026-12-23T08:00:00Z'))).status,200);
  let version=0,list;
  for(;version<100000;version++){
    list=exercises('advanced',day,version,plan);
    if(list.some(([,answer])=>answer===100000))break;
  }
  assert(version<100000);
  sqlite.prepare('INSERT INTO daily(student,day,version) VALUES(?,?,?)').run('advanced',day,version);
  const work=await (await send('advanced','today',undefined,when)).json();
  assert.deepEqual(work.questions,list.map(([q])=>q));
  const index=list.findIndex(([,a])=>a===100000);
  assert.deepEqual(await (await send('advanced','check',{day,version,index,answer:100000},when)).json(),{correct:true});
  assert.equal((await send('advanced','check',{day,version,index,answer:100001},when)).status,400);
  const sent=await (await send('advanced','submit',{day,version,answers:list.map(([,a])=>a)},when)).json();
  assert.equal(sent.score,20);
  const parent=await (await send('parent','parent',undefined,when)).json();
  assert.equal(parent.reviews[0].math[index].expected,100000);
  sqlite.close();
});

test('parent selects three new math topics; child checks and submits integer answers, parent sees the original questions',async()=>{
  const {send,sqlite}=fixture();
  const when=new Date('2026-12-24T08:00:00Z'),day=israelDay(when);
  const plan={student:'beginner',count:6,level:'medium',topics:['word_problem','order_of_operations','fraction_of_quantity']};
  const settings=await (await send('parent','parent',undefined,when)).json();
  for(const topic of plan.topics)assert(Object.hasOwn(settings.practice.topics,topic));
  assert.equal((await send('parent','parent/practice',plan,new Date('2026-12-23T08:00:00Z'))).status,200);
  const work=await (await send('beginner','today',undefined,when)).json();
  const list=exercises('beginner',day,work.version,plan);
  assert.deepEqual(work.questions,list.map(([q])=>q));
  assert(!Object.hasOwn(work,'expected'));
  assert.equal(work.questions.filter(q=>/[\u0590-\u05ff]/.test(q)).length,2);
  assert.equal(work.questions.filter(q=>q.includes('/')).length,2);
  for(const [index,[,answer]] of list.entries())
    assert.deepEqual(await(await send('beginner','check',{day,version:work.version,index,answer},when)).json(),{correct:true});
  const result=await(await send('beginner','submit',{day,version:work.version,answers:list.map(([,a])=>a)},when)).json();
  assert.equal(result.score,6);
  const parent=await(await send('parent','parent',undefined,when)).json();
  assert.deepEqual(parent.reviews[0].math.map(q=>[q.question,q.expected]),list);
  sqlite.close();
});

test('parent can assign any single subject independently, without credit for disabled subjects',async()=>{
  for(const subject of ['math','english','reading']){
    const {send,sqlite}=fixture();
    const before=new Date('2026-12-23T08:00:00Z'),when=new Date('2026-12-24T08:00:00Z'),day=israelDay(when);
    const plan={student:'beginner',count:subject==='math'?2:0,level:'easy',topics:['addition'],
      englishCount:subject==='english'?2:0,readingLevel:subject==='reading'?'easy':'off'};
    assert.equal((await send('parent','parent/practice',{...plan,count:0,englishCount:0,readingLevel:'off'},before)).status,400);
    assert.equal((await send('parent','parent/practice',plan,before)).status,200);
    const w=await(await send('beginner','today',undefined,when)).json();
    assert.equal(w.questions.length,plan.count);
    assert.equal(w.english.length,plan.englishCount);
    assert.equal(Boolean(w.reading),subject==='reading');
    const answers=exercises('beginner',day,w.version,plan).map(([,a])=>a);
    const result=await(await send('beginner','submit',{day,version:w.version,answers,englishPracticed:w.english.map(w=>w.index),readingAnswer:w.reading?'תשובה לדוגמה':''},when)).json();
    assert.equal(result.complete,true);
    const dashboard=await(await send('parent','parent',undefined,when)).json();
    const review=dashboard.reviews[0];
    assert.deepEqual(Object.keys(review.approved),[subject]);
    assert.equal((await send('parent','parent/approve',{student:'beginner',day,version:w.version,subject,submitted:review.submitted},when)).status,200);
    const updated=await(await send('beginner','today',undefined,when)).json();
    assert.equal(updated.reviewed,true);
    const world=await(await send('beginner','world',undefined,when)).json();
    for(const s of ['math','english','reading'])assert.equal(world.progress[s],Number(s===subject));
    sqlite.close();
  }
});

test('reading rotation keeps siblings separate even after different refresh counts',()=>{
  for(const [level,bank] of Object.entries(READING_BANK)) {
    const seen={beginner:new Set(),advanced:new Set()};
    for(let d=0;d<bank.length;d++){
      const day=new Date(Date.parse(DISTINCT_WORKSHEETS_START_DAY+'T00:00:00Z')+d*86400000).toISOString().slice(0,10);
      const a=new Set(),b=new Set();
      for(let v=0;v<bank.length*2;v++){
        a.add(readingFor(day,level,v,'beginner').id);
        b.add(readingFor(day,level,v,'advanced').id);
      }
      assert.equal(a.size+b.size,bank.length);
      assert([...a].every(id=>!b.has(id)));
      for(const student of ['beginner','advanced'])seen[student].add(readingFor(day,level,0,student).id);
    }
    assert.equal(seen.beginner.size,bank.length);
    assert.equal(seen.advanced.size,bank.length);
    assert.equal(readingFor('2026-12-23',level,3,'advanced').id,readingFor('2026-12-23',level,3).id);
  }
});

test('same-level siblings get different reading and new English words through the API',async t=>{
  const {send,sqlite}=fixture();
  t.after(()=>sqlite.close());
  const now=new Date(DISTINCT_WORKSHEETS_START_DAY+'T08:00:00Z');
  const json=async(role,path,body)=>{const r=await send(role,path,body,now);assert.equal(r.status,200);return r.json();};
  for(const student of ['beginner','advanced']){
    await json('parent','parent/practice',{student,count:3,level:'medium',topics:['addition','subtraction','division'],englishCount:5,readingLevel:'medium'});
    await json('parent','new-set',{student});
  }
  const a=await json('beginner','today'),b=await json('advanced','today');
  assert.notEqual(a.reading.id,b.reading.id);
  assert(a.english.every(w=>!b.english.some(x=>x.index===w.index)));
  assert.notDeepEqual(a.questions,b.questions);
  await json('parent','new-set',{student:'beginner'});
  const next=await json('beginner','today');
  assert.notEqual(next.reading.id,b.reading.id);
  assert.notEqual(next.reading.id,a.reading.id);
  assert.deepEqual(await json('advanced','today'),b);
});
