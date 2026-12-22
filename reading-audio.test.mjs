import test from 'node:test';
import assert from 'node:assert/strict';
import {READING_BANK} from './reading-bank.mjs';
import {LEGACY_READING_BANK} from './reading-bank-legacy.mjs';

test('exactly one offline Hebrew recording for each of the 60 active adventures and each legacy story',async()=>{
  for(const [prefix,bank] of [['adventure-',READING_BANK],['',LEGACY_READING_BANK]]) {
    for(const [level,items] of Object.entries(bank)) {
      assert.equal(items.length,20);
      const {readingAudio}=await import('./public/reading-audio-'+prefix+level+'.js');
      assert.deepEqual(Object.keys(readingAudio).sort(),items.map(x=>x.id).sort());
      for(const item of items){
        const bytes=Buffer.from(readingAudio[item.id],'base64');
        assert(bytes.length>1000 && bytes.subarray(0,3).toString()==='ID3',item.id);
      }
    }
  }
});
