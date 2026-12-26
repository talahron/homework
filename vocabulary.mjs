import {DISTINCT_WORKSHEETS_START_DAY} from './reading.mjs';
import {englishLetters, isEnglishLetter} from './public/english-letters.js';
// Ordered, concrete beginner vocabulary. The media asset uses the same indices.
// Append cards rather than reordering existing ones: persisted indices are IDs.
export const vocabulary = [
 ['apple','תפוח','🍎'],['dog','כלב','🐕'],['sun','שמש','☀️'],['ball','כדור','⚽'],['book','ספר','📕'],
 ['cat','חתול','🐈'],['banana','בננה','🍌'],['moon','ירח','🌙'],['car','מכונית','🚗'],['fish','דג','🐟'],
 ['bird','ציפור','🐦'],['tree','עץ','🌳'],['house','בית','🏠'],['milk','חלב','🥛'],['shoe','נעל','👟'],
 ['rabbit','ארנב','🐇'],['orange','תפוז','🍊'],['flower','פרח','🌷'],['bus','אוטובוס','🚌'],['chair','כיסא','🪑'],
 ['duck','ברווז','🦆'],['bread','לחם','🍞'],['star','כוכב','⭐'],['train','רכבת','🚆'],['hat','כובע','🧢'],
 ['lion','אריה','🦁'],['grapes','ענבים','🍇'],['cloud','ענן','☁️'],['bike','אופניים','🚲'],['pencil','עיפרון','✏️'],
 ['bear','דוב','🐻'],['pear','אגס','🍐'],['rain','גשם','🌧️'],['boat','סירה','⛵'],['door','דלת','🚪'],
 ['horse','סוס','🐎'],['carrot','גזר','🥕'],['snow','שלג','❄️'],['plane','מטוס','✈️'],['bed','מיטה','🛏️'],
 ['cow','פרה','🐄'],['egg','ביצה','🥚'],['leaf','עלה','🍃'],['truck','משאית','🚚'],['clock','שעון','🕒'],
 ['sheep','כבשה','🐑'],['cheese','גבינה','🧀'],['rainbow','קשת בענן','🌈'],['key','מפתח','🔑'],['bag','תיק','🎒'],
 ['monkey','קוף','🐒'],['strawberry','תות','🍓'],['mountain','הר','⛰️'],['phone','טלפון','📱'],['cup','ספל','☕'],
 ['elephant','פיל','🐘'],['watermelon','אבטיח','🍉'],['beach','חוף','🏖️'],['spoon','כף','🥄'],['umbrella','מטרייה','☂️'],
 ['tiger','טיגריס','🐅'],['lemon','לימון','🍋'],['fire','אש','🔥'],['knife','סכין','🔪'],['shirt','חולצה','👕'],
 ['frog','צפרדע','🐸'],['cherry','דובדבן','🍒'],['rock','סלע','🪨'],['bottle','בקבוק','🍼'],['sock','גרב','🧦'],
 ['turtle','צב','🐢'],['corn','תירס','🌽'],['sea','ים','🌊'],['plate','צלחת','🍽️'],['dress','שמלה','👗'],
 ['butterfly','פרפר','🦋'],['tomato','עגבנייה','🍅'],['bee','דבורה','🐝'],['balloon','בלון','🎈'],['scissors','מספריים','✂️'],
 ['zebra','זברה','🦓'],['potato','תפוח אדמה','🥔'],['snail','חילזון','🐌'],['gift','מתנה','🎁'],['toothbrush','מברשת שיניים','🪥'],
 ['giraffe','ג׳ירפה','🦒'],['peach','אפרסק','🍑'],['ant','נמלה','🐜'],['drum','תוף','🥁'],['bell','פעמון','🔔'],
 ['penguin','פינגווין','🐧'],['cake','עוגה','🎂'],['owl','ינשוף','🦉'],['guitar','גיטרה','🎸'],['candle','נר','🕯️'],
 ['dolphin','דולפין','🐬'],['cookie','עוגייה','🍪'],['crab','סרטן','🦀'],['kite','עפיפון','🪁'],['soap','סבון','🧼'],
 ['panda','פנדה','🐼'],['pizza','פיצה','🍕'],['whale','לווייתן','🐋'],['basket','סל','🧺'],['mirror','מראה','🪞'],
 ['fox','שועל','🦊'],['rice','אורז','🍚'],['octopus','תמנון','🐙'],['camera','מצלמה','📷'],['comb','מסרק','🪮'],
 ['goat','עז','🐐'],['soup','מרק','🥣'],['shark','כריש','🦈'],['watch','שעון יד','⌚'],['glasses','משקפיים','👓'],
 ['chicken','תרנגולת','🐔'],['onion','בצל','🧅'],['swan','ברבור','🦢'],['light','אור','💡'],['ring','טבעת','💍'],
];
// Keep all original indices stable for existing progress and audio. Letters
// join the same bank; their third field is their visual glyph.
const PICTURE_COUNT = vocabulary.length;
vocabulary.push(...englishLetters.map(([letter,hebrew])=>[letter,hebrew,letter]));
export const LETTERS_START_DAY = '2026-12-27';
export const MAX_ENGLISH_WORDS = 10;
export const DEFAULT_ENGLISH_WORDS = 5;

// Review gaps are measured from the last completed scheduled encounter.
// The schedule records exposure, not mastery (there is no graded recall test).
export const REVIEW_GAPS = [1, 3, 7, 14, 30];
export function englishWords(day, count = DEFAULT_ENGLISH_WORDS, states = [], avoid = [], student) {
  const wanted=Math.max(0, Math.min(MAX_ENGLISH_WORDS, Math.floor(count)));
  const withLetters=day>=LETTERS_START_DAY;
  const available=withLetters ? vocabulary : vocabulary.slice(0,PICTURE_COUNT);
  const state=new Map(states.filter(s=>Number.isInteger(s.word_index) && available[s.word_index]).map(s=>[s.word_index,s]));
  const byDate=(a,b)=>a.next_due.localeCompare(b.next_due) || a.repetitions-b.repetitions || a.word_index-b.word_index;
  const seenToday=states.filter(s=>state.has(s.word_index) && s.last_seen===day).sort((a,b)=>a.word_index-b.word_index);
  const due=states.filter(s=>state.has(s.word_index) && s.last_seen<day && s.next_due<=day).sort(byDate);
  let unseen=available.map((_,word_index)=>({word_index})).filter(s=>!state.has(s.word_index));
  // Give new words a different stable order per child. Both keep access to
  // the whole vocabulary. Scheduled reviews still take priority.
  if(day>=DISTINCT_WORKSHEETS_START_DAY && (student==='beginner'||student==='advanced')) {
    const parity=student==='beginner'?0:1;
    unseen.sort((a,b)=>Number(a.word_index%2!==parity)-Number(b.word_index%2!==parity)||a.word_index-b.word_index);
  }
  // The shuffle is deterministic for a child and calendar day, so reopening
  // a worksheet does not change its order. New letters join the queue now,
  // rather than waiting until all 120 pictures have been learned.
  const daySeed=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
  const rank=index=>{
    let n=Math.imul(index+1,0x9e3779b1)^daySeed^(student==='advanced'?0x85ebca6b:0);
    n=Math.imul(n^(n>>>16),0x45d9f3b);
    return (n^(n>>>16))>>>0;
  };
  if(withLetters){
    const pictures=unseen.filter(s=>!isEnglishLetter(vocabulary[s.word_index][0]));
    const letters=unseen.filter(s=>isEnglishLetter(vocabulary[s.word_index][0]));
    const parity=student==='advanced'?1:0;
    letters.sort((a,b)=>Number(a.word_index%2!==parity)-Number(b.word_index%2!==parity)||rank(a.word_index)-rank(b.word_index));
    // Alternate the two kinds for new slots, without replacing due reviews.
    // If either pool is empty, the other can fill all remaining slots.
    unseen=[];
    for(let i=0;i<Math.max(pictures.length,letters.length);i++){
      const pair=daySeed%2?[letters[i],pictures[i]]:[pictures[i],letters[i]];
      unseen.push(...pair.filter(Boolean));
    }
  }
  const upcoming=states.filter(s=>state.has(s.word_index) && s.last_seen<day && s.next_due>day).sort(byDate);
  // Keep already practised cards on the ordinary daily set. A parent reset
  // may choose a different set; avoid every card from the previous set first.
  // Reserve roughly half the slots for new words, so a large review backlog
  // cannot completely block vocabulary growth.
  const excluded=new Set(avoid);
  const introducedOn=s=>s.repetitions===1;
  const lastDay=states.reduce((latest,s)=>s.last_seen>latest ? s.last_seen : latest,'');
  const lastIntroduced=states.some(s=>s.last_seen===lastDay && introducedOn(s));
  // One card cannot be split. After an introduction, prefer a due review;
  // after a review, prefer an introduction when the bank still has new words.
  const reviewTarget=wanted===1 ? Number(lastIntroduced) : Math.floor(wanted/2);
  const selected=[], used=new Set();
  const take=(pool,limit=Infinity)=>{
    for(const s of pool) {
      if(selected.length>=wanted || limit<=0)break;
      if(used.has(s.word_index))continue;
      selected.push(s);used.add(s.word_index);limit--;
    }
  };
  if(!excluded.size)take(seenToday);
  const seenReview=selected.filter(s=>!introducedOn(s)).length;
  const seenNew=selected.length-seenReview;
  const eligible=pool=>pool.filter(s=>!excluded.has(s.word_index));
  const dueFirst=eligible(due), newFirst=eligible(unseen);
  take(dueFirst,Math.max(0,reviewTarget-seenReview));
  take(newFirst,Math.max(0,wanted-reviewTarget-seenNew));
  // If either category is short, fill its unused slots from the other.
  // Not-yet-due items are a fallback only after new/due choices.
  take(dueFirst);take(newFirst);take(eligible(upcoming));take(eligible(seenToday));
  take(due);take(unseen);take(upcoming);take(seenToday);
  selected.sort((a,b)=>withLetters ? rank(a.word_index)-rank(b.word_index) : a.word_index-b.word_index);
  return selected.map(({word_index:index})=>{
    const [word,hebrew]=vocabulary[index];
    const previous=state.get(index);
    return {word,hebrew,index,review:Boolean(previous && (previous.last_seen!==day || previous.repetitions>1))};
  });
}
