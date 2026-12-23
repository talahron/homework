import test from 'node:test';
import assert from 'node:assert/strict';
import {WORD_PROBLEMS} from './word-problems.mjs';
import {exercises,topics,validatePlan} from './curriculum.mjs';
const levels=['easy','medium','hard'],newTopics=['word_problem','order_of_operations','fraction_of_quantity'];
test('180 short original problems, with unique text and nonnegative whole-number answers',()=>{
  const seen=new Set();
  for(const level of levels) {
    const bank=WORD_PROBLEMS[level];
    assert.equal(bank.length,60);
    for(const [q,a] of bank){
      assert(/[\u0590-\u05ff]/.test(q)&&q.endsWith('?'));
      assert(q.split(/\s+/).length<= (level==='easy'?22:35));
      assert(!seen.has(q));
      seen.add(q);
      assert(Number.isSafeInteger(a)&&a>=0&&a<=100000);
    }
  }
  assert.equal(seen.size,180);
});
// Independent recursive-descent arithmetic parser for test-only validation.
function solve(q){
  const tokens=q.match(/\d+|[+−×÷()/]/g);let i=0;
  function atom(){if(tokens[i]==='('){i++;const value=sum();assert.equal(tokens[i++],')');return value;}return Number(tokens[i++]);}
  function product(){let value=atom();while(['×','÷','/'].includes(tokens[i])){let op=tokens[i++],rhs=atom();value=op==='×'?value*rhs:value/rhs;}return value;}
  function sum(){let value=product();while(['+','−'].includes(tokens[i])){const op=tokens[i++],rhs=product();value=op==='+'?value+rhs:value-rhs;}return value;}
  const result=sum();assert.equal(i,tokens.length);return result;
}
test('new topic generation is deterministic, varied, and yields correct whole-number answers',()=>{
  for(const level of levels)for(const topic of newTopics){
    assert(Object.hasOwn(topics,topic));
    const plan={count:20,level,topics:[topic]};
    assert(validatePlan({...plan,student:'beginner'}));
    const seen=new Set();
    for(let v=0;v<120;v++){
      const list=exercises('beginner','2026-12-24',v,plan);
      assert.deepEqual(list,exercises('beginner','2026-12-24',v,plan));
      assert.equal(new Set(list.map(([q])=>q)).size,20);
      for(const [q,a] of list){
        assert(Number.isSafeInteger(a)&&a>=0&&a<=100000);
        if(topic==='word_problem') assert(WORD_PROBLEMS[level].some(([s,x])=>s===q&&a===x));
        else {
          assert(Math.abs(solve(q)-a)<1e-8);
          if(topic==='fraction_of_quantity'){
            const [n,d,total]=q.match(/\d+/g).map(Number);
            assert(n>0&&n<d&&total%d===0);
            if(level==='easy')assert(n===1&&[2,4].includes(d));
          }
        }
        seen.add(q);
      }
    }
    assert(seen.size>=(level==='easy'&&topic==='fraction_of_quantity'?24:60),level+' '+topic);
  }
});
test('each new topic appears in a mixed selected plan',()=>{
  const all=[...Object.keys(topics)];
  for(const level of levels){
    const plan={count:all.length,level,topics:all};
    const list=exercises('beginner','2026-12-24',1,plan);
    assert.equal(list.length,all.length);
    assert(list.some(([q])=>q.includes('(')||q.split(' ').length>=5&&!/[\u0590-\u05ff]/.test(q)));
    assert(list.some(([q])=>/[\u0590-\u05ff]/.test(q)));
    assert(list.some(([q])=>q.includes('/')));
  }
});

test('sequences present exactly one blank and recognisable rules for all levels',()=>{
  for(const level of levels) {
    let middle=0,end=0;
    const seen=new Set();
    for(let version=0;version<120;version++) {
      const plan={count:20,level,topics:['sequence']};
      const rows=exercises('advanced','2026-12-24',version,plan);
      assert.equal(new Set(rows.map(([q])=>q)).size,20);
      for(const [q,a] of rows){
        const terms=q.split(', '),blank=terms.indexOf('□');
        assert.equal(terms.filter(t=>t==='□').length,1);
        assert(blank>=1);
        blank===terms.length-1 ? end++:middle++;
        const values=terms.map(t=>t==='□'?a:Number(t));
        assert(values.every(x=>Number.isSafeInteger(x)&&x>=0&&x<=100000));
        const diffs=values.slice(1).map((x,i)=>x-values[i]), ratios=values.slice(1).map((x,i)=>x/values[i]);
        const constant=diffs.every(x=>x===diffs[0]);
        const geometric=ratios.every(x=>x===ratios[0]);
        const changing=diffs.slice(1).every((x,i)=>x-diffs[i]===diffs[1]-diffs[0]);
        const alternating=diffs.every((x,i)=>x===diffs[i%2])||ratios.every((x,i)=>x===ratios[i%2]);
        assert(level==='easy'?constant:level==='medium'?constant||geometric:changing||alternating);
        seen.add(q);
      }
    }
    assert(seen.size>=50&&end>0);
    assert(level==='easy'?middle===0:middle>0);
  }
});

test('same-level siblings with identical plans have distinct questions when the pool permits',()=>{
  for(const level of ['easy','medium','hard']) for(const topic of ['addition','subtraction','multiplication','division','missing','word_problem','order_of_operations','fraction_of_quantity','sequence']) {
    const plan={count:5,level,topics:[topic]};
    for(let v=0;v<20;v++){
      const a=exercises('beginner','2026-12-25',v,plan),b=exercises('advanced','2026-12-25',v,plan);
      assert(a.every(([q])=>!b.some(([q2])=>q===q2)),level+' '+topic+' '+v);
    }
  }
  const plan={count:20,level:'easy',topics:['fraction_of_quantity']};
  assert.equal(new Set(exercises('advanced','2026-12-25',0,plan).map(([q])=>q)).size,20);
});
