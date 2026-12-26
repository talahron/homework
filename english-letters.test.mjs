import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {handleApi} from './app.mjs';
import {sqliteD1} from './sqlite-d1.mjs';
import {englishWords,vocabulary,LETTERS_START_DAY} from './vocabulary.mjs';
import {englishLetters,isEnglishLetter,letterNames} from './public/english-letters.js';
import {letterClips} from './public/english-letter-audio.js';
import {audioClips} from './public/english-audio.js';

const capitals='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const day=LETTERS_START_DAY;
const tomorrow='2026-12-28';
const yesterday='2026-12-26';

test('26 distinct uppercase characters have Hebrew labels and their own offline English speech clips',()=>{
  assert.deepEqual(englishLetters.map(([letter])=>letter),capitals);
  assert.deepEqual(Object.keys(letterNames),capitals);
  assert.deepEqual(Object.keys(letterClips),capitals);
  assert.equal(audioClips.length,120);
  assert.equal(vocabulary.length,146);
  assert(vocabulary.slice(0,120).every(([word])=>!isEnglishLetter(word)));
  assert.deepEqual(vocabulary.slice(120).map(([word])=>word),capitals);
  assert.equal(new Set(Object.values(letterClips)).size,26);
  for(const [letter,hebrew,speech] of englishLetters){
    assert(hebrew && speech && isEnglishLetter(letter));
    const bytes=Buffer.from(letterClips[letter],'base64');
    assert(bytes.length>1000 && bytes.subarray(0,3).toString()==='ID3',letter);
  }
});

test('letters join mixed daily selections only at cutover, with stable shuffle and disjoint new cards',()=>{
  for(const student of ['beginner','advanced']){
    const prior=englishWords(yesterday,10,[],[],student);
    assert(prior.every(card=>card.index<120),student);
    assert.deepEqual(englishWords(yesterday,10,[],[],student),prior);
    const picked=englishWords(day,5,[],[],student);
    assert.equal(picked.length,5);
    assert(picked.some(card=>isEnglishLetter(card.word)));
    assert(picked.some(card=>!isEnglishLetter(card.word)));
    assert.deepEqual(englishWords(day,5,[],[],student),picked);
    assert.equal(new Set(picked.map(card=>card.index)).size,5);
    assert.equal(englishWords(day,0,[],[],student).length,0);
    assert(englishWords(day,10,[],picked.map(x=>x.index),student).every(x=>!picked.some(old=>old.index===x.index)));
  }
  const a=englishWords(day,10,[],[],'beginner'),b=englishWords(day,10,[],[],'advanced');
  assert(a.every(x=>!b.some(y=>y.index===x.index)));
  // Once the 120 word pictures have been seen, all 26 letters can still appear.
  const states=vocabulary.slice(0,120).map((_,word_index)=>({word_index,repetitions:3,last_seen:yesterday,next_due:'2027-01-15'}));
  const introduced=new Set();
  for(let n=0;n<4;n++){
    const set=englishWords(day,10,states,[],'beginner');
    for(const item of set.filter(x=>isEnglishLetter(x.word))) {
      introduced.add(item.word);
      if(!states.some(s=>s.word_index===item.index))states.push({word_index:item.index,repetitions:1,last_seen:yesterday,next_due:'2027-01-10'});
    }
  }
  assert.deepEqual([...introduced].sort(),capitals);
});

test('letter reviews follow the existing spaced queue and submission/approval is idempotent',async t=>{
  const sqlite=new DatabaseSync(':memory:');
  t.after(()=>sqlite.close());
  const db=sqliteD1(sqlite);
  const tokens={beginner:'a'.repeat(64),advanced:'b'.repeat(64),parent:'c'.repeat(64)};
  const hashes=Object.fromEntries(Object.entries(tokens).map(([role,token])=>[createHash('sha256').update(token).digest('hex'),role]));
  const json=async(role,path,body,date=day)=>{
    const result=await handleApi(new Request('https://example.test/api/'+path,{
      method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+tokens[role]},
      body:body===undefined?undefined:JSON.stringify(body),
    }),db,new Date(date+'T12:00:00Z'),hashes);
    assert.equal(result.status,200,path);return result.json();
  };
  const previous=await json('beginner','today',undefined,yesterday);
  assert(previous.english.every(c=>c.index<120));
  assert.deepEqual((await json('beginner','today',undefined,yesterday)).english,previous.english);
  const first=await json('beginner','today');
  const letter=first.english.find(x=>isEnglishLetter(x.word));
  assert(letter && letter.index>=120);
  const snapshot=await json('beginner','submit',{day:first.day,version:first.version,
    answers:first.questions.map(()=>null),englishPracticed:[letter.index],readingAnswer:''});
  assert(snapshot.englishPracticed.includes(letter.index));
  assert.deepEqual((await json('beginner','today')).english,first.english);
  const state=()=>sqlite.prepare('SELECT repetitions,last_seen,next_due FROM english_progress WHERE student=? AND word_index=?').get('beginner',letter.index);
  assert.equal(state().repetitions,1);assert.equal(state().next_due,tomorrow);
  await json('beginner','submit',{day:first.day,version:first.version,answers:first.questions.map(()=>null),englishPracticed:[letter.index],readingAnswer:''});
  assert.equal(state().repetitions,1);
  const p=await json('parent','parent');
  const pending=p.reviews.find(r=>r.student==='beginner');
  assert.equal(pending.english[0].word,letter.word);
  await json('parent','parent/approve',{student:'beginner',subject:'english',day:pending.day,version:pending.version,submitted:pending.submitted});
  assert.equal(state().repetitions,1);
  const next=await json('beginner','today',undefined,tomorrow);
  assert(next.english.some(x=>x.index===letter.index&&x.review));
  await json('beginner','submit',{day:next.day,version:next.version,answers:next.questions.map(()=>null),englishPracticed:[letter.index],readingAnswer:''},tomorrow);
  assert.equal(state().repetitions,2);
  assert.equal(state().next_due,'2026-12-31');
});
