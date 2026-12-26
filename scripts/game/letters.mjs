// A synthetic family and an actual worksheet, after the letter-card cutover.
import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {chromium} from 'playwright-core';
import {createLocalServer} from '../../local.mjs';
import {LETTERS_START_DAY} from '../../vocabulary.mjs';
import {isEnglishLetter,letterNames} from '../../public/english-letters.js';
import {letterClips} from '../../public/english-letter-audio.js';

const roles=['beginner','advanced','parent'];
const tokens=Object.fromEntries(roles.map(role=>[role,randomBytes(32).toString('hex')]));
const hashes=Object.fromEntries(roles.map(role=>[createHash('sha256').update(tokens[role]).digest('hex'),role]));
const db=new DatabaseSync(':memory:');
const when=new Date(LETTERS_START_DAY+'T12:00:00Z');
const server=createLocalServer(db,hashes,()=>when);
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'chromium'});
const errors=[];
try{
  const page=await browser.newPage({viewport:{width:320,height:640}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    // Force the real bundled audio path even on machines with installed voices.
    Object.defineProperty(speechSynthesis,'getVoices',{value:()=>[],configurable:true});
    window.playedClips=[];
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      const source=this.src;
      return play.call(this).then(()=>window.playedClips.push(source));
    };
  });
  await page.goto(origin+'/#key='+tokens.beginner);
  await page.waitForSelector('.english-letter');
  assert(await page.locator('.english-picture').count()>0);
  assert.equal(await page.locator('.english-card').count(),5);
  const card=page.locator('.english-card').filter({has:page.locator('.english-letter')}).first();
  const letter=await card.locator('.english-letter').textContent();
  assert(isEnglishLetter(letter));
  assert.equal(await card.locator('strong').textContent(),letter);
  assert(await card.locator('button').getAttribute('aria-label').then(x=>x.includes('האות')));
  assert(await card.locator('.english-letter').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=50 && el.clientWidth>=70));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await card.locator('button').click();
  await page.waitForFunction(clip=>window.playedClips.includes('data:audio/mpeg;base64,'+clip),letterClips[letter]);
  // The actual MP3 fallback decodes, including each other letter's asset.
  const decoded=await page.evaluate(async clips=>{
    const context=new OfflineAudioContext(1,1,16000);
    return Promise.all(Object.values(clips).map(async clip=>{
      const bytes=Uint8Array.from(atob(clip),c=>c.charCodeAt(0));
      return (await context.decodeAudioData(bytes.buffer)).duration;
    }));
  },letterClips);
  assert.equal(decoded.length,26);assert(decoded.every(seconds=>seconds>0.15&&seconds<3));
  const out=resolve(process.argv[2]||'review');
  mkdirSync(out,{recursive:true});
  await card.scrollIntoViewIfNeeded();
  await page.screenshot({path:resolve(out,'english-letter-card.png')});
  // The same clicked index is submitted through the ordinary English path.
  const work=await(await fetch(origin+'/api/today',{headers:{Authorization:'Bearer '+tokens.beginner}})).json();
  const assigned=work.english.find(x=>x.word===letter);
  const sent=page.waitForResponse(r=>r.url().endsWith('/api/submit'));
  await page.getByRole('button',{name:'סיימתי, הגשת שיעורי הבית'}).click();
  const result=await(await sent).json();
  assert(result.englishPracticed.includes(assigned.index));
  // Installed local voices pronounce the name, not the article "a" or "I".
  const spoken=await browser.newPage({viewport:{width:390,height:844}});
  spoken.on('pageerror',e=>errors.push(e.message));
  await spoken.addInitScript(()=>{
    window.spoken=[];
    Object.defineProperty(speechSynthesis,'getVoices',{value:()=>[{lang:'en-US',localService:true}],configurable:true});
    Object.defineProperty(speechSynthesis,'speak',{value:utterance=>window.spoken.push(utterance.text),configurable:true});
    window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
  });
  await spoken.goto(origin+'/#key='+tokens.advanced);
  await spoken.waitForSelector('.english-letter');
  const second=spoken.locator('.english-card').filter({has:spoken.locator('.english-letter')}).first();
  const name=await second.locator('.english-letter').textContent();
  await second.locator('button').click();
  assert.deepEqual(await spoken.evaluate(()=>window.spoken),[letterNames[name]]);
  assert.deepEqual(errors,[]);
  console.log('Uppercase mixed cards, mobile layout, 26 offline voices and real worksheet submission passed');
}finally{
  await browser.close();server.closeAllConnections();server.close();db.close();
}
