import test from 'node:test';
import assert from 'node:assert/strict';
import {READING_BANK} from './reading-bank.mjs';
import {MEDIUM_READING_BANK} from './reading-bank-medium.mjs';
import {MEDIUM_READING_START_DAY,ADVENTURE_START_DAY,readingFor} from './reading.mjs';
import {readingAudio} from './public/reading-audio-adventure-medium.js';

test('all 20 revised medium stories preserve IDs, order and recorded questions',()=>{
  assert.equal(MEDIUM_READING_BANK.length,20);
  assert.deepEqual(MEDIUM_READING_BANK.map(x=>x.id),READING_BANK.medium.map(x=>x.id));
  assert.deepEqual(MEDIUM_READING_BANK.map(x=>x.question),READING_BANK.medium.map(x=>x.question));
  for(const [i,item] of MEDIUM_READING_BANK.entries()){
    assert.notEqual(item.passage,READING_BANK.medium[i].passage);
    assert(item.title && item.answer && item.question.endsWith('?'));
    assert(item.passage.split(/\s+/).length>=25 && item.passage.split(/\s+/).length<=36,item.id);
    assert(/\p{M}/u.test(item.passage),item.id);
    assert(readingAudio[item.id],item.id);
  }
  assert.equal(new Set(MEDIUM_READING_BANK.map(x=>x.passage)).size,20);
});

test('medium-only Israel-day cutover preserves rotation, old passages and sibling separation',()=>{
  const cycle=20;
  const dayAt=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
  const epoch=day=>Math.floor((Date.parse(day+'T00:00:00Z')-Date.parse(ADVENTURE_START_DAY+'T00:00:00Z'))/86400000);
  for(let d=-3;d<cycle;d++){
    const day=dayAt(MEDIUM_READING_START_DAY,d);
    const medium=d<0?READING_BANK.medium:MEDIUM_READING_BANK;
    for(const level of ['easy','medium','hard']){
      const bank=level==='medium'?medium:READING_BANK[level];
      for(const student of ['beginner','advanced']){
        for(let version=0;version<cycle;version++){
          const split=cycle/2;
          const selected=bank[(epoch(day)+(student==='beginner'?0:split)+version%split)%cycle];
          assert.deepEqual(readingFor(day,level,version,student),{...selected,level});
        }
      }
    }
    for(let a=0;a<cycle;a++)for(let b=0;b<cycle;b++){
      assert.notEqual(readingFor(day,'medium',a,'beginner').id,readingFor(day,'medium',b,'advanced').id);
    }
  }
});
