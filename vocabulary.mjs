// Ordered, concrete beginner vocabulary. The media asset uses the same indices.
// Append new words rather than reordering existing ones.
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
export const MAX_ENGLISH_WORDS = 10;
export const DEFAULT_ENGLISH_WORDS = 5;

// Review gaps are measured from the last completed scheduled encounter.
// The schedule records exposure, not mastery (there is no graded recall test).
export const REVIEW_GAPS = [1, 3, 7, 14, 30];
export function englishWords(day, count = DEFAULT_ENGLISH_WORDS, states = [], avoid = []) {
  const wanted=Math.max(0, Math.min(MAX_ENGLISH_WORDS, Math.floor(count)));
  const state=new Map(states.filter(s=>Number.isInteger(s.word_index) && vocabulary[s.word_index]).map(s=>[s.word_index,s]));
  const byDate=(a,b)=>a.next_due.localeCompare(b.next_due) || a.repetitions-b.repetitions || a.word_index-b.word_index;
  const seenToday=states.filter(s=>state.has(s.word_index) && s.last_seen===day).sort((a,b)=>a.word_index-b.word_index);
  const due=states.filter(s=>state.has(s.word_index) && s.last_seen<day && s.next_due<=day).sort(byDate);
  const unseen=vocabulary.map((_,word_index)=>({word_index})).filter(s=>!state.has(s.word_index));
  const upcoming=states.filter(s=>state.has(s.word_index) && s.last_seen<day && s.next_due>day).sort(byDate);
  // Oldest overdue words have priority, regardless of how many cards the
  // parent wants today. Any extra slots introduce previously unseen words.
  // If the complete bank is known, use the nearest upcoming reviews.
  // A deliberate parent refresh is different from reopening the same page:
  // prefer the remaining due words, then new words, avoiding the prior set.
  // Unpracticed words that were skipped remain due in the regular queue.
  const excluded=new Set(avoid);
  const queue=excluded.size ? [...due,...unseen,...upcoming,...seenToday]
    : [...seenToday,...due,...unseen,...upcoming];
  const selected=[...queue.filter(s=>!excluded.has(s.word_index)),
    ...queue.filter(s=>excluded.has(s.word_index))].slice(0,wanted)
    .sort((a,b)=>a.word_index-b.word_index);
  return selected.map(({word_index:index})=>{
    const [word,hebrew]=vocabulary[index];
    const previous=state.get(index);
    return {word,hebrew,index,review:Boolean(previous && (previous.last_seen!==day || previous.repetitions>1))};
  });
}
