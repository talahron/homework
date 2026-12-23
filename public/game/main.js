import { watchWorld, sendGift } from './progress.js';

const $ = (id) => document.getElementById(id);
const state = $('state'),
  message = state.querySelector('p'),
  retry = $('retry');
let game,
  first,
  failed = false,
  barred = false;
function show(next, changed) {
  if (changed) {
    try {
      game.set(next);
    } catch {
      return give('התצוגה התלת־ממדית לא עלתה. נסי לפתוח בדפדפן שתומך ב־WebGL.');
    }
  } else game.setGifts(next.gifts);
  state.hidden = true;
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
  (next, changed) => {
    if (failed) return;
    if (game) show(next, changed);
    else first = next;
  },
  (link, loaded) => {
    // A wrong link is what she can do something about, so it goes first.
    barred = link;
    if (failed && !link) return;
    state.hidden = false;
    if (link) {
      $('ui').hidden = true;
      document.querySelector('canvas').hidden = true;
    }
    state.classList.toggle('soft', loaded && !link);
    message.textContent = link
      ? 'פתחי את הקישור האישי שלך למשחק'
      : loaded
        ? 'אין עדכון כרגע. אפשר להמשיך לשחק'
        : 'לא הצלחנו לטעון את העולם';
    retry.hidden = link;
    retry.onclick = refresh;
  },
);
// The first look at the world is on its way while the game itself, by far the
// larger part, still arrives. Whichever comes last shows the world.
import('./play.js').then(
  ({ createGame }) => {
    if (barred) return;
    try {
      game = createGame((command) => sendGift(command, refresh));
    } catch {
      return give('התצוגה התלת־ממדית לא עלתה. נסי לפתוח בדפדפן שתומך ב־WebGL.');
    }
    if (first) show(first, true);
  },
  () => barred || give('לא הצלחנו לטעון את העולם'),
);
