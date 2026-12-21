import { createGame } from './play.js';
import { watchWorld, sendGift } from './progress.js';
import { $ } from './controls.js';

const state = $('state'),
  message = state.querySelector('p'),
  retry = $('retry');
let game,
  failed = false;
const refresh = watchWorld(
  (next, changed) => {
    if (failed) return;
    if (changed) {
      try {
        game ??= createGame((command) => sendGift(command, refresh));
        game.set(next);
      } catch {
        failed = true;
        state.hidden = false;
        state.classList.remove('soft');
        message.textContent = 'התצוגה התלת־ממדית לא עלתה. נסי לפתוח בדפדפן שתומך ב־WebGL.';
        retry.hidden = false;
        retry.onclick = () => location.reload();
        return;
      }
    } else game.setGifts(next.gifts);
    state.hidden = true;
  },
  (link, loaded) => {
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
