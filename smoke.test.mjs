import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {exercises,handleApi,israelDay} from './app.mjs';

const tokens={beginner:'a'.repeat(64),advanced:'b'.repeat(64),parent:'c'.repeat(64)};
const hashes=Object.fromEntries(Object.entries(tokens).map(([role,token])=>[createHash('sha256').update(token).digest('hex'),role]));
const before=new Date('2026-12-03T21:59:20Z');
const after=new Date('2026-12-03T22:01:20Z');

test('stable daily sets, access separation, grading and parent refresh',async()=>{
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
  let result=await (await send('beginner','submit',{day,version,answers:[-99,...answers.slice(1)]})).json();
  assert.equal(result.score,2);
  result=await (await send('beginner','submit',{day,version,answers})).json();
  assert.equal(result.score,3);
  result=await (await send('beginner','submit',{day,version,answers:[-99,-99,-99]})).json();
  assert.equal(result.score,3);
  const dashboard=await (await send('parent','parent')).json();
  assert.equal(dashboard.history[0].details[0].expected,answers[0]);
  assert.equal(dashboard.today.find(e=>e.student==='beginner').score,3);
  assert.equal(dashboard.today.find(e=>e.student==='advanced').score,null);
  await send('parent','new-set',{student:'beginner'});
  const refreshed=await (await send('beginner','today')).json();
  assert.equal(refreshed.version,1);
  assert.notDeepEqual(refreshed.questions,child.questions);
  assert.equal((await send('beginner','submit',{day,version,answers})).status,409);
  assert.equal(israelDay(after),'2026-12-04');
  const tomorrow=await (await send('beginner','today',undefined,after)).json();
  assert.notDeepEqual(tomorrow.questions,child.questions);
  assert.equal(tomorrow.score,null);
  assert.equal((await (await send('parent','parent',undefined,after)).json()).history.length,1);
  sqlite.close();
});
