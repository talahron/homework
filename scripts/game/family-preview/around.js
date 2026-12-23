// The page around the real pages of one girl and her parent: earning game time
// and the end of a visit. server.js stands in for the server.
import { links, names, now, openHouse, setClock } from './server.js';

const $ = (id) => document.getElementById(id);
const minute = 60000;

const frame = { child: $('childPage'), parent: $('parentPage') };
let house,
  child = 'advanced',
  time = { left: 0, running: false };
// A page that looks again hears at once what the other one has done.
function look(who) {
  try {
    frame[who].contentDocument.dispatchEvent(new Event('visibilitychange'));
  } catch {}
}
async function tell() {
  ({ time } = await house.as(child, '/api/world?game=1'));
  const name = names[child];
  $('hint').textContent = time.running
    ? time.left > 1.6 * minute
      ? 'העולם של ' + name + ' ער. השמש למעלה הולכת לאט עד סוף הזמן.'
      : 'עוד מעט שוקעת השמש, והעולם הולך לישון.'
    : time.left
      ? 'ל' + name + ' יש ' + Math.round(time.left / minute) + ' דקות. לחיצה על הציור פותחת את העולם.'
      : 'העולם של ' + name + ' ישן. אצל ההורה: ‎+1 בחשבון, באנגלית ובשפה יעירו אותו.';
  $('evening').disabled = !time.running || time.left <= 1.6 * minute;
}
window.preview = {
  now,
  async answer(path, init) {
    await new Promise((ready) => setTimeout(ready, 80));
    const response = await house.ask(path, init);
    if (init?.method === 'POST') {
      const parent = init.headers.Authorization === 'Bearer ' + links.parent;
      setTimeout(look, 60, parent ? 'child' : 'parent');
      tell();
    }
    return response;
  },
  // The frame of this preview shows no questions of the browser.
  confirm(question) {
    $('asked').textContent = 'ההורה נשאל ואישר: ' + question;
    clearTimeout(window.preview.quiet);
    window.preview.quiet = setTimeout(() => ($('asked').textContent = ''), 9000);
    return true;
  },
};

const choose = (group, chosen) => {
  for (const button of document.querySelectorAll('[data-group=' + group + ']')) button.setAttribute('aria-pressed', String(button.value === chosen));
};
const act = {
  // On a phone one page is seen at a time.
  page(value) {
    document.body.dataset.page = value;
    look(value);
  },
  child(value) {
    child = value;
    frame.child.src = './pages/index.html#key=' + links[child];
    // Only another place in the same page would not load it again.
    frame.child.contentWindow.location.reload?.();
    tell();
  },
  speed(value) {
    setClock(now(), +value);
    look('child');
    look('parent');
  },
};
for (const button of document.querySelectorAll('[data-group]'))
  button.onclick = () => {
    choose(button.dataset.group, button.value);
    act[button.dataset.group](button.value);
  };
// To the last minute and a half, in which the evening comes.
$('evening').onclick = async () => {
  await tell();
  if (!time.running) return;
  setClock(now() + Math.max(0, time.left - 1.55 * minute), 1);
  choose('speed', '1');
  look('child');
  look('parent');
  tell();
};

// Without game time, as on the day this version goes live.
house = await openHouse({ advanced: 15, beginner: 11 });
frame.parent.src = './pages/index.html?view=results#key=' + links.parent;
frame.child.src = './pages/index.html#key=' + links[child];
await tell();
setInterval(() => document.hidden || tell(), 2000);
