// Browser regression for the worksheet only. Fresh synthetic keys and DB.
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {DatabaseSync} from 'node:sqlite';
import {chromium} from 'playwright-core';
import {createLocalServer} from '../../local.mjs';
import {exercises} from '../../curriculum.mjs';

const roles=['beginner','advanced','parent'];
const tokens=Object.fromEntries(roles.map(role=>[role,randomBytes(32).toString('hex')]));
const keys=Object.fromEntries(roles.map(role=>[createHash('sha256').update(tokens[role]).digest('hex'),role]));
const db=new DatabaseSync(':memory:');
const server=createLocalServer(db,keys);
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const api=async(role,path,body)=>{
  const r=await fetch(origin+'/api/'+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+tokens[role]},body:body===undefined?undefined:JSON.stringify(body)});
  assert.equal(r.status,200,path);
  return r.json();
};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'chromium'});
const errors=[];
try{
  const parent=await browser.newPage({viewport:{width:390,height:844}});
  parent.on('pageerror',e=>errors.push(e.message));
  await parent.goto(origin+'/?view=results#key='+tokens.parent);
  await parent.waitForSelector('.progress-table');
  const details=parent.locator('details').filter({has:parent.getByText('הגדרות תרגול: יובל',{exact:true})});
  await details.locator('summary').click();
  const form=details.locator('form');
  const types=['בעיות מילוליות','סדר פעולות חשבון','שברים - חלק מכמות','סדרות'];
  await form.getByLabel('מספר תרגילים',{exact:true}).fill('4');
  await form.getByLabel('מספר תמונות באנגלית',{exact:true}).fill('0');
  await form.getByLabel('רמת הבנת הנקרא',{exact:true}).selectOption('off');
  await form.getByLabel('רמת חשבון',{exact:true}).selectOption('medium');
  for(const c of await form.locator('input[type=checkbox]').all())await c.uncheck();
  for(const t of types)await form.getByLabel(t,{exact:true}).check();
  const saved=parent.waitForResponse(r=>r.url().endsWith('/api/parent/practice'));
  await form.getByRole('button',{name:'שמירת הגדרות'}).click();
  assert.equal((await saved).status(),200);
  await api('parent','new-set',{student:'beginner'});
  const plan={count:4,level:'medium',topics:['word_problem','order_of_operations','fraction_of_quantity','sequence']};
  const child=await browser.newPage({viewport:{width:320,height:640}});
  child.on('pageerror',e=>errors.push(e.message));
  const url=origin+'/#key='+tokens.beginner;
  await child.goto(url);
  await child.waitForSelector('form label input[type=number]');
  assert.equal(await child.locator('form label input[type=number]').count(),4);
  assert.equal(await child.locator('form h2').count(),1);
  assert.equal(await child.locator('form h2').textContent(),'חשבון');
  assert.equal(await child.locator('label.word-problem').count(),1);
  assert.equal(await child.locator('label.word-problem>bdi').getAttribute('dir'),'rtl');
  assert(await child.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const work=await api('beginner','today');
  const list=exercises('beginner',work.day,work.version,plan);
  assert.deepEqual(work.questions,list.map(([q])=>q));
  for(const [i,[,a]] of list.entries())await child.locator('form label input[type=number]').nth(i).fill(String(a));
  const submit=child.waitForResponse(r=>r.url().endsWith('/api/submit'));
  await child.getByRole('button',{name:'סיימתי, הגשת שיעורי הבית'}).click();
  assert.equal((await (await submit).json()).score,4);
  // Reading only can be configured without selecting a math topic.
  await form.getByLabel('מספר תרגילים',{exact:true}).fill('0');
  await form.getByLabel('רמת הבנת הנקרא',{exact:true}).selectOption('easy');
  const saved2=parent.waitForResponse(r=>r.url().endsWith('/api/parent/practice'));
  await form.getByRole('button',{name:'שמירת הגדרות'}).click();
  assert.equal((await saved2).status(),200);
  await api('parent','new-set',{student:'beginner'});
  await child.reload();
  await child.waitForSelector('form .reading-card');
  assert.equal(await child.locator('form label input[type=number]').count(),0);
  assert.equal(await child.locator('form h2').filter({hasText:'חשבון'}).count(),0);
  assert.deepEqual(errors,[]);
  console.log('Worksheet curriculum browser passed');
}finally{
  await browser.close();
  server.closeAllConnections();server.close();db.close();
}
