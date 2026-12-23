import assert from 'node:assert/strict';
import test from 'node:test';
import {exercises, ARITHMETIC_RANGE_START_DAY} from './curriculum.mjs';

test('easy arithmetic expands to 30, missing numbers stay at 20; deterministic and correct', () => {
  const maxima = {};
  for (const topic of ['addition','subtraction','missing']) {
    let largest = 0;
    for (let version=0;version<100;version++) {
      const plan={count:20,level:'easy',topics:[topic]};
      const result=exercises('beginner',ARITHMETIC_RANGE_START_DAY,version,plan);
      assert.deepEqual(result,exercises('beginner',ARITHMETIC_RANGE_START_DAY,version,plan));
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
    const next=exercises('beginner',ARITHMETIC_RANGE_START_DAY,version);
    const past=exercises('beginner','2026-12-23',version);
    assert.equal(next.length,3);
    assert(next.some(([q])=>q.includes('□')));
    assert(past.every(([q,a])=>Math.max(a,...q.match(/\d+/g).map(Number))<=15));
    seenHigher ||= next.some(([q,a])=>Math.max(a,...q.match(/\d+/g).map(Number))>20);
  }
  assert(seenHigher);
});


test('medium addition and subtraction reach 1000; missing remains within 100',()=>{
  const largest={};
  for (const topic of ['addition','subtraction','missing']) {
    largest[topic]=0;
    for (let version=0;version<300;version++) {
      const plan={count:20,level:'medium',topics:[topic]};
      const result=exercises('advanced',ARITHMETIC_RANGE_START_DAY,version,plan);
      for(const [question,expected] of result){
        const [a,b]=question.match(/\d+/g).map(Number);
        assert.equal(expected,topic==='addition'?a+b:topic==='subtraction'?a-b:b-a);
        largest[topic]=Math.max(largest[topic],a,b,expected);
        assert(Math.max(a,b,expected)<=(topic==='missing'?100:1000));
      }
    }
  }
  assert.deepEqual(largest,{addition:1000,subtraction:1000,missing:100});
});


test('medium multiplication accepts factors 1 through 100 and division keeps its previous bounds',()=>{
  let low=Infinity, high=0, product=0;
  for (let version=0;version<2500;version++) {
    const plan={count:20,level:'medium',topics:['multiplication']};
    for(const [question,expected] of exercises('advanced',ARITHMETIC_RANGE_START_DAY,version,plan)){
      const [a,b]=question.match(/\d+/g).map(Number);
      assert(a>=1&&a<=100&&b>=1&&b<=100);
      assert.equal(expected,a*b);
      low=Math.min(low,a,b);high=Math.max(high,a,b);product=Math.max(product,expected);
    }
    for(const [question,expected] of exercises('advanced',ARITHMETIC_RANGE_START_DAY,version,{...plan,topics:['division']})){
      const [a,b]=question.match(/\d+/g).map(Number);
      assert(b>=2&&b<=12&&expected>=2&&expected<=12);
      assert.equal(a/b,expected);
    }
  }
  assert.deepEqual([low,high,product],[1,100,10000]);
});


test('easy multiplication uses both factors from 1 to 12',()=>{
  let min=Infinity,max=0,product=0;
  for(let version=0;version<150;version++) for(const [q,a] of exercises('beginner',ARITHMETIC_RANGE_START_DAY,version,{count:20,level:'easy',topics:['multiplication']})){
    const [x,y]=q.match(/\d+/g).map(Number);
    assert(x>=1&&y<=12);
    assert.equal(a,x*y);
    min=Math.min(min,x);max=Math.max(max,y);product=Math.max(product,a);
  }
  assert.deepEqual([min,max,product],[1,12,144]);
});


test('hard arithmetic reaches 10000, missing stays at 999, first multiplication factor is up to 1000 and second is up to 100',()=>{
  for(const topic of ['addition','subtraction','missing','multiplication','division']){
    let largest=0;
    for(let version=0;version<3000;version++) for(const [q,a] of exercises('advanced',ARITHMETIC_RANGE_START_DAY,version,{count:20,level:'hard',topics:[topic]})){
      const [x,y]=q.match(/\d+/g).map(Number);
      if(topic==='multiplication'){assert(x>=1&&x<=1000&&y>=1&&y<=100);assert.equal(a,x*y);}
      else if(topic==='division'){assert(y>=12&&y<=99&&a>=12&&a<=99);assert.equal(x/y,a);}
      else {assert.equal(a,topic==='addition'?x+y:topic==='subtraction'?x-y:y-x);assert(Math.max(x,y,a)<=(topic==='missing'?999:10000));}
      largest=Math.max(largest,x,y,a);
    }
    if(topic==='addition'||topic==='subtraction')assert(largest>=9900);
    if(topic==='missing')assert(largest<=999);
    if(topic==='multiplication')assert(largest>10000);
  }
});
