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

export function englishWords(day, count = DEFAULT_ENGLISH_WORDS) {
  const date = Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
  const start = ((date*count)%vocabulary.length+vocabulary.length)%vocabulary.length;
  return Array.from({length:count},(_,i)=>{
    const index=(start+i)%vocabulary.length;
    const [word,hebrew]=vocabulary[index];
    return {word,hebrew,index};
  });
}
