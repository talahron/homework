// One catalogue for the displayed capitals and the spoken English letter names.
// Letter names (not phonics) are used by both device and offline TTS.
export const englishLetters = [
  ['A','אֵי','ay'], ['B','בִּי','bee'], ['C','סִי','see'], ['D','דִּי','dee'],
  ['E','אִי','ee'], ['F','אֶף','eff'], ['G','ג׳ִי','gee'], ['H','אֵיְץ׳','aitch'],
  ['I','אַי','eye'], ['J','ג׳ֵי','jay'], ['K','קֵי','kay'], ['L','אֶל','ell'],
  ['M','אֶם','em'], ['N','אֶן','en'], ['O','אוֹ','oh'], ['P','פִּי','pee'],
  ['Q','קְיוּ','cue'], ['R','אָר','are'], ['S','אֶס','ess'], ['T','טִי','tee'],
  ['U','יוּ','you'], ['V','וִי','vee'], ['W','דַּבְּל יוּ','double you'],
  ['X','אֶקְס','ex'], ['Y','וַואי','why'], ['Z','זִי','zee'],
];
export const letterNames = Object.fromEntries(englishLetters.map(([letter,,name])=>[letter,name]));
export const isEnglishLetter = word => /^[A-Z]$/.test(word);
