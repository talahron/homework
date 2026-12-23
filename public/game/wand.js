import { $ } from './controls.js';
import { abilityStages } from '../progression.js';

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
  // What the companion in the lead can do. Everybody is grown by then.
  const learned = () => (stage.pet && !stage.pet.egg ? abilityStages(shared, stage.lead) : []);
  function call() {
    const now = (coming ??= import('./spells.js').then(
      ({ createSpells }) => coming === now && (book = createSpells(stage, learned)),
      () => coming === now && (coming = null),
    ));
    return now;
  }
  const leave = () => book?.close();
  return {
    // The shared stage, as often as the server tells it. Something new while
    // she plays lets the wand shine until she looks.
    set(next) {
      if (known !== null && next > known && abilityStages(next, 0).length + abilityStages(next, 1).length) {
        wand.classList.add('new');
        stage.note(7);
        stage.say('קסם חדש מחכה במטה');
      }
      known = shared = next;
    },
    update() {
      const shown = String(stage.awake() && learned().length > 0 && stage.free());
      if (shown !== told) wand.hidden = (told = shown) === 'false';
    },
    tap() {
      if (wand.hidden) return;
      wand.classList.remove('new');
      if (book) return book.toggle();
      wand.classList.add('busy');
      call().then(() => {
        wand.classList.remove('busy');
        if (!book) stage.say('אין חיבור כרגע. אפשר לנסות שוב');
        else if (!wand.hidden) book.toggle();
      });
    },
    // She does something else, or the sun has set.
    leave,
    sunset() {
      leave();
      stage.stop();
    },
    view: (aspect) => book?.view(aspect),
    // The world is gone.
    drop() {
      leave();
      book?.drop();
      known = null;
    },
  };
}
