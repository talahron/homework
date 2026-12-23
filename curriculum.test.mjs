import assert from 'node:assert/strict';
import test from 'node:test';
import {exercises, EASY_RANGE_START_DAY} from './curriculum.mjs';

test('easy arithmetic expands to 30, missing numbers stay at 20; deterministic and correct', () => {
  const maxima = {};
  for (const topic of ['addition','subtraction','missing']) {
    let largest = 0;
    for (let version=0;version<100;version++) {
      const plan={count:20,level:'easy',topics:[topic]};
      const result=exercises('beginner',EASY_RANGE_START_DAY,version,plan);
      assert.deepEqual(result,exercises('beginner',EASY_RANGE_START_DAY,version,plan));
      assert.equal(new Set(result.map(([question])=>question)).size,result.length);
      for(const [question,expected] of result){
        const numbers=question.match(/\d+/g).map(Number);
        const top=Math.max(expected,...numbers);
        assert(top <= (topic==='missing'?20:30));
        assert.equal(expected,topic==='addition'?numbers[0]+numbers[1]:topic==='subtraction'?numbers[0]-numbers[1]:numbers[1]-numbers[0]);
        largest=Math.max(largest,top);
      }
    }
    maxima[topic]=largest;
  }
  assert.deepEqual(maxima,{addition:30,subtraction:30,missing:20});
});

test('default beginner exercises use updated easy ranges and old dates stay within original bounds',()=>{
  let seenHigher=false;
  for(let version=0;version<100;version++){
    const next=exercises('beginner',EASY_RANGE_START_DAY,version);
    const past=exercises('beginner','2026-12-23',version);
    assert.equal(next.length,3);
    assert(next.some(([q])=>q.includes('□')));
    assert(past.every(([q,a])=>Math.max(a,...q.match(/\d+/g).map(Number))<=15));
    seenHigher ||= next.some(([q,a])=>Math.max(a,...q.match(/\d+/g).map(Number))>20);
  }
  assert(seenHigher);
});
