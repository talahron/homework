import { $ } from './controls.js';
import { bedtime, evening, nightfall } from './daylight.js';
import { daytime } from './shape.js';

// The small sun above the world. It needs the whole visit for its way from the
// left to the right, whether that is five minutes or fifteen, and it has no
// numbers. Each world has a sun of its own; both are drawn in index.html.
const [from, over, to] = [[13, 36], [66, -2], [119, 36]];
// So many steps have the whole way, each less than half a pixel. In a visit of
// five minutes that is about one small change of the page a second.
const steps = 380;
function sundial() {
  const root = $('sun'),
    body = $('sunBody'),
    gone = $('sunGone');
  let shown, land, hour;
  // `k` is the way from 0 to 1.
  return (k, area, late) => {
    const step = Math.round(k * steps);
    if (step !== shown) {
      shown = step;
      const f = step / steps,
        [x, y] = [0, 1].map((i) => (1 - f) ** 2 * from[i] + 2 * f * (1 - f) * over[i] + f * f * to[i]);
      body.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')');
      gone.setAttribute('stroke-dasharray', (f * 100).toFixed(1) + ' 200');
      const percent = String(Math.round(f * 20) * 5);
      if (root.getAttribute('aria-valuenow') !== percent) root.setAttribute('aria-valuenow', percent);
    }
    if (area !== land) root.dataset.land = land = area;
    // In the evening it is tired.
    if (late !== hour) root.dataset.late = hour = late;
  };
}

// One visit as she sees it: the small sun, the evening over the last minute
// and the night after it. `day` is its clock (daylight.js), and `acts` is what
// happens in the game: begin, sunset, lie, sunrise, dark and hour.
export function visit(day, acts) {
  const turn = sundial(),
    night = $('night');
  let begun = false,
    asleep = false,
    over = false,
    // How far the evening has come, and how many seconds of the night.
    late = 0,
    seconds = 0,
    before = 0,
    hour;
  // One moment, in real seconds: unlike the game, the sun does not wait for a
  // slow phone. Says whether there is still something to see.
  return (passed, area) => {
    const left = day.left();
    if (!begun) {
      if (!left) return true;
      begun = true;
      // Whoever comes in the evening finds the evening.
      late = evening((before = left));
      if (late) daytime(late, 0);
      acts.begin();
    }
    if (!left !== asleep) {
      asleep = !left;
      over = false;
      if (asleep) acts.sunset();
      else acts.sunrise();
    }
    // The sun is glad about more time.
    if (before && left > before + 30000) {
      $('sun').classList.remove('more');
      void $('sun').getBoundingClientRect();
      $('sun').classList.add('more');
    }
    before = left;
    const was = seconds,
      goal = evening(left);
    seconds = asleep ? was + passed : Math.max(0, was - passed * 2.5);
    if (was < 1 && seconds >= 1) acts.lie();
    if (late || goal || was || seconds) {
      const { dark, veil } = nightfall(seconds);
      // It never jumps, not even when time is added in the middle of a sunset.
      late = Math.abs(goal - late) < 0.002 ? goal : late + (goal - late) * (1 - Math.exp(-passed * 1.2));
      daytime(late, dark);
      night.hidden = !veil;
      night.style.setProperty('--veil', veil);
    }
    const tired = late > 0.45,
      now = asleep ? 'night' : tired ? 'evening' : 'day';
    turn(day.sun(), area, tired);
    if (now !== hour) acts.hour((hour = now));
    if (!over && seconds >= bedtime) {
      over = true;
      acts.dark();
    }
    return !over;
  };
}
