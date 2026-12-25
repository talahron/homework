import { $ } from './controls.js';
import { bring } from './parts.js';
import { abilityStages, SHARED_STAGE_CAP } from '../progression.js';

// The shared stage at which she last looked into the fan of a companion, on
// this device. It only decides whether the wand shines when she comes back:
// nothing is lost where a browser forgets it or keeps nothing.
const memory = (player, who) => 'two-islands.wand.' + player + '.' + who;
function looked(player, who) {
  try {
    return Number(localStorage.getItem(memory(player, who)));
  } catch {
    return SHARED_STAGE_CAP;
  }
}
function remember(player, who, shared) {
  try {
    localStorage.setItem(memory(player, who), String(shared));
  } catch {}
}

// The magic wand of Chapter Three: one small button, and only for a companion
// who has learned something. Her menu, the light and the shows themselves are
// in spells.js and the files that it asks for, and none of that arrives before
// the wand is touched for the first time. `stage` is what the game lets it use.
export function enchanter(stage) {
  const wand = $('wand');
  let shared = 0,
    book = null,
    coming = null,
    known = null,
    told = '';
  // Who of her two companions has learned something that nobody has seen yet.
  const fresh = new Set();
  // What the companion in the lead can do. Everybody is grown by then.
  const learned = () => (stage.pet && !stage.pet.egg ? abilityStages(shared, stage.lead) : []);
  function call() {
    const now = (coming ??= bring(['spells.js', 'fan.js', 'fan.css', 'lightwork.js', 'voices.js', '../abilities.js'], () => import('./spells.js')).then(
      ({ createSpells }) => coming === now && (book = createSpells(stage, learned)),
      () => coming === now && (coming = null),
    ));
    return now;
  }
  function look() {
    remember(stage.player, stage.lead, shared);
    book.toggle();
  }
  const leave = () => book?.close();
  return {
    // The shared stage, as often as the server tells it. Something new, since
    // she was here last or while she plays, lets the wand shine until she looks,
    // for the one who has learned it.
    set(next) {
      const more = [0, 1].map((who) => abilityStages(next, who).length - abilityStages(known ?? looked(stage.player, who), who).length),
        mine = more[stage.lead];
      more.forEach((n, who) => n > 0 && fresh.add(who));
      if (more.some((n) => n > 0)) {
        stage.note(7);
        stage.say(mine > 1 ? 'קסמים חדשים מחכים במטה' : mine > 0 ? 'קסם חדש מחכה במטה' : 'קסם חדש ל' + stage.friend.slice(1) + '! נגעי בתמונה שלה');
      }
      known = shared = next;
    },
    update() {
      const shown = String(stage.awake() && learned().length > 0 && stage.free());
      if (shown !== told) wand.hidden = (told = shown) === 'false';
      if (wand.classList.contains('new') !== fresh.has(stage.lead)) wand.classList.toggle('new');
    },
    tap() {
      if (wand.hidden) return;
      fresh.delete(stage.lead);
      if (book) return look();
      wand.classList.add('busy');
      call().then(() => {
        wand.classList.remove('busy');
        if (!book) stage.say('אין חיבור כרגע. אפשר לנסות שוב');
        else if (!wand.hidden) look();
      });
    },
    // She does something else, or the sun has set.
    leave,
    sunset() {
      leave();
      stage.stop();
    },
    view: (aspect) => book?.view(aspect),
    // Her menu lies over the picture.
    get open() {
      return !!book?.open;
    },
    // The world is gone.
    drop() {
      leave();
      book?.drop();
      fresh.clear();
      known = null;
    },
  };
}
