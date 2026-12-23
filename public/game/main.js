import { watchWorld, sendGift } from './progress.js';
import { daylight } from './daylight.js';

const $ = (id) => document.getElementById(id);
const state = $('state'),
  message = state.querySelector('p'),
  retry = $('retry');
// How long the world stays open is decided by the server. The first look is
// free: her time begins when the world stands ready before her, and until then
// nobody in it moves.
const day = daylight();
let game,
  first,
  failed = false,
  barred = false,
  asked = false,
  // She is in: a visit runs, or one has run out on this page.
  inside = false,
  // The last question was answered. After dark she waits here for an answer
  // before she is sent home, or the browser would show a page of its own.
  heard = false,
  over = false,
  leaving = false;
// Home is her own homework page, the same child's. After a night the morning
// has the colour of that page, so nothing flashes in her eyes.
function home() {
  if (leaving) return;
  leaving = true;
  const key = new URLSearchParams(location.hash.slice(1)).get('key');
  $('night').classList.toggle('morning', over);
  setTimeout(() => location.replace('/#' + new URLSearchParams({ key })), over ? 700 : 0);
}
function show(next, changed, when) {
  if (changed) {
    try {
      game.set(next);
    } catch {
      return give('התצוגה התלת־ממדית לא עלתה. נסי לפתוח בדפדפן שתומך ב־WebGL.');
    }
  } else game.setGifts(next.gifts);
  game.setVoice(next.voice, when);
  game.setShared(next.shared);
  if (inside || day.left()) {
    inside = true;
    state.hidden = true;
  } else if (!asked && !document.hidden) {
    // A page that nobody looks at does not begin. The next look asks again.
    // She sees the world at once and can move as soon as the server has
    // answered. Only when that takes long, the page says that it is waiting.
    asked = true;
    state.hidden = true;
    setTimeout(() => inside || (state.hidden = false), 3000);
    refresh({ enter: true });
  }
}
function give(text) {
  failed = true;
  state.hidden = false;
  state.classList.remove('soft');
  message.textContent = text;
  retry.hidden = false;
  retry.onclick = () => location.reload();
}
const refresh = watchWorld(
  (next, changed, when) => {
    heard = true;
    if (failed) return;
    day.take(next.time, when);
    if (over) {
      if (!day.left()) return home();
      // More time was earned in the last moment: the night draws back.
      over = false;
      wait(false);
    }
    if (inside && !day.left()) return;
    if (!next.islands || (next.time.running && !day.left())) {
      message.textContent = 'העולם ישן עכשיו';
      state.hidden = false;
      return home();
    }
    if (game) show(next, changed, when);
    else first = next;
  },
  (link, loaded) => {
    // A wrong link is what she can do something about, so it goes first.
    barred = link;
    if (failed && !link) return;
    // The night needs no news. When it is over, it says what it waits for.
    if (inside && !link && !day.left()) {
      if (over) wait(true);
      return;
    }
    state.hidden = false;
    if (link) {
      $('ui').hidden = true;
      document.querySelector('canvas').hidden = true;
    }
    state.classList.toggle('soft', inside && !link);
    message.textContent = link
      ? 'פתחי את הקישור האישי שלך למשחק'
      : inside
        ? 'אין עדכון כרגע. אפשר להמשיך לשחק'
        : 'לא הצלחנו לטעון את העולם';
    retry.hidden = link;
    asked = false;
    retry.onclick = () => refresh({ enter: loaded && !inside });
  },
  day.now,
);
function wait(on) {
  $('night').querySelector('p').textContent = on ? 'כשיהיה חיבור נחזור לשיעורי הבית' : '';
  $('again').hidden = !on;
}
$('again').onclick = () => refresh();
const visit = {
  day,
  // The sun has set. Whoever was approved in the last minute plays on; so ask
  // once, but do not begin a new visit when she only comes back much later.
  ended() {
    heard = false;
    refresh({ enter: day.since() < 5000 });
  },
  // The night has come, and nothing more is to be seen.
  dark() {
    over = true;
    if (heard) home();
    else wait(true);
  },
};
// The first look at the world is on its way while the game itself, by far the
// larger part, still arrives. Whichever comes last shows the world.
import('./play.js').then(
  ({ createGame }) => {
    if (barred) return;
    try {
      game = createGame((command) => sendGift(command, refresh), undefined, visit);
    } catch {
      return give('התצוגה התלת־ממדית לא עלתה. נסי לפתוח בדפדפן שתומך ב־WebGL.');
    }
    if (first) show(first, true);
  },
  () => barred || give('לא הצלחנו לטעון את העולם'),
);
