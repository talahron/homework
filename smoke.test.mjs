import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {exercises,handleApi,israelDay} from './app.mjs';
import {READING_BANK} from './reading-bank.mjs';
import {readingFor} from './reading.mjs';

const tokens={beginner:'a'.repeat(64),advanced:'b'.repeat(64),parent:'c'.repeat(64)};
const hashes=Object.fromEntries(Object.entries(tokens).map(([role,token])=>[createHash('sha256').update(token).digest('hex'),role]));
const before=new Date('2026-12-03T21:59:20Z');
const after=new Date('2026-12-03T22:01:20Z');

function fixture(){
  const sqlite=new DatabaseSync(':memory:');
  const db={prepare(sql){
    const stmt=sqlite.prepare(sql);
    return {run:async()=>stmt.run(),all:async()=>({results:stmt.all()}),
      bind:(...a)=>({run:async()=>stmt.run(...a),first:async()=>stmt.get(...a)??null})};
  }};
  const send=(role,path,body,now=before)=>handleApi(new Request('https://example.test/api/'+path,{
    method:body===undefined?'GET':'POST',headers:role?{Authorization:'Bearer '+tokens[role]}:{},
    body:body===undefined?undefined:JSON.stringify(body),
  }),db,now,hashes);
  return {send,sqlite};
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
  assert.equal(dashboard.history[0].details[0].expected,answers[0]);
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
  assert.equal((await (await send('parent','parent',undefined,after)).json()).history.length,1);
  sqlite.close();
});

test('parent practice plans change only the selected child, starting at midnight Israel time',async()=>{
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
  assert.equal((await json('beginner','today',undefined,after)).total,6);
  const future=new Date('2026-12-05T22:01:00Z');
  const futureChild=await json('beginner','today',undefined,future);
  assert.equal(futureChild.total,2);
  assert(futureChild.questions.every(q=>q.includes('+')));
  const hist=(await json('parent','parent',undefined,future)).history[0];
  assert.equal(hist.score,6);
  assert.equal(hist.total,6);
  assert.deepEqual(hist.questions,next.questions);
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

test('English is part of the same daily submission, with independent parent counts and stable history',async()=>{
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
  assert.deepEqual(dashboard.history[0].english,child.english);
  const plan={student:'beginner', count:3,level:'easy',topics:['addition'],englishCount:8};
  assert.equal((await send('parent','parent/practice',{...plan,englishCount:11})).status,400);
  assert.equal((await send('parent','parent/practice',{...plan,englishCount:-1})).status,400);
  await json('parent','parent/practice',plan);
  assert.deepEqual((await json('beginner','today')).english,child.english);
  let next=await json('beginner','today',undefined,after);
  assert.equal(next.english.length,8);
  assert.equal((await json('advanced','today',undefined,after)).english.length,5);
  await json('parent','new-set',{student:'beginner'},after);
  assert.deepEqual((await json('beginner','today',undefined,after)).english,next.english);
  await json('parent','parent/practice',{...plan,englishCount:0},after);
  assert.equal((await json('beginner','today',undefined,new Date('2026-12-05T22:01:00Z'))).english.length,0);
  assert.deepEqual((await json('parent','parent')).history[0].english,child.english);
  // A historic math-only row is still readable.
  const old=exercises('advanced',day,0).map(([question,expected])=>({question,expected,answer:expected,correct:true}));
  sqlite.prepare('INSERT INTO daily VALUES (?,?,?,?,?,?)').run('advanced',day,0,before.toISOString(),old.length,JSON.stringify(old));
  dashboard=await json('parent','parent');
  assert.deepEqual(dashboard.history.find(r=>r.student==='advanced').english,[]);
  assert.deepEqual(dashboard.history.find(r=>r.student==='advanced').details,old);
  sqlite.close();
});

test('reading: independent level, new daily passage, written answer and unchanged history', async()=>{
  const {send,sqlite}=fixture();
  const json=async(...args)=>{const r=await send(...args);assert.equal(r.status,200);return r.json();};
  const child=await json('beginner','today');
  assert.equal(child.reading.level,'easy');
  assert.equal((await json('advanced','today')).reading.level,'medium');
  assert(!Object.hasOwn(child.reading,'answer'));
  assert.deepEqual((await json('beginner','today')).reading,child.reading);
  const {day,version}=child;
  const answers=exercises('beginner',day,version).map(q=>q[1]);
  for(const bad of [undefined,' ','א'.repeat(501),123]) {
    assert.equal((await send('beginner','submit',{day,version,answers,readingAnswer:bad})).status,400);
  }
  const response='זאת תשובה שהילדה הקלידה בעצמה.';
  const result=await json('beginner','submit',{day,version,answers,readingAnswer:response});
  assert.equal(result.reading.response,response);
  assert(!Object.hasOwn(result.reading,'answer'));
  let dashboard=await json('parent','parent');
  assert.equal(dashboard.today[0].reading.response,response);
  assert.equal(dashboard.history[0].reading.response,response);
  assert.equal(dashboard.history[0].reading.answer,readingFor(day,'easy').answer);
  assert.equal(dashboard.history[0].reading.passage,child.reading.passage);
  const plan={student:'beginner',count:3,level:'easy',topics:['addition'],englishCount:5,readingLevel:'hard'};
  assert.equal((await send('parent','parent/practice',{...plan,readingLevel:'expert'})).status,400);
  await json('parent','parent/practice',plan);
  assert.equal((await json('beginner','today')).reading.level,'easy');
  const next=await json('beginner','today',undefined,after);
  assert.equal(next.reading.level,'hard');
  assert.notEqual(next.reading.id,child.reading.id);
  await json('parent','new-set',{student:'beginner'},after);
  assert.deepEqual((await json('beginner','today',undefined,after)).reading,next.reading);
  dashboard=await json('parent','parent',undefined,after);
  assert.equal(dashboard.history[0].reading.response,response);
  assert.equal(dashboard.history[0].reading.level,'easy');
  // A math+English submission from before the rollout remains as it was.
  const old=exercises('advanced',day,0).map(([question,expected])=>({question,expected,answer:expected,correct:true}));
  sqlite.prepare('INSERT INTO daily VALUES (?,?,?,?,?,?)').run('advanced',day,0,before.toISOString(),old.length,JSON.stringify({math:old,english:[]}));
  assert.equal((await json('advanced','today')).reading,null);
  assert.equal((await json('parent','parent')).history.find(r=>r.student==='advanced').reading,null);
  sqlite.close();
});

test('reading bank: unique IDs, complete content, distinct day-to-day within each cycle',()=>{
  const ids=new Set();
  for(const [level,bank] of Object.entries(READING_BANK)) {
    assert(bank.length>=20);
    const seen=new Set();
    for(let offset=0;offset<bank.length;offset++) {
      const d=new Date(Date.UTC(2026,11,19+offset)).toISOString().slice(0,10);
      const item=readingFor(d,level);
      assert(item.id && item.title && item.passage && item.question.endsWith('?') && item.answer);
      assert(!ids.has(item.id));ids.add(item.id);
      assert(!seen.has(item.passage));seen.add(item.passage);
    }
    assert.equal(seen.size,bank.length);
  }
});
