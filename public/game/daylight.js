// The day of one visit to the world. How long it lasts is decided by the
// server alone: every answer says how much time is left and how far the sun has
// come. Between two answers this clock only counts down.
//
// It counts from the moment the question was asked, not from the answer, so it
// is never behind the server. And it looks at two clocks and believes the one
// that has moved more, because one of them stands still while a phone sleeps.
const clocks = [() => performance.now(), () => Date.now()];
// A second or so that is still left when the sun has set is not a new day.
const brink = 1500;
// An answer that was so long on its way tells less than a quick one before it.
const slow = 5000;

export function daylight(read = clocks) {
  const now = () => read.map((clock) => clock());
  let asked = now(),
    given = 0,
    from = 0,
    shown = 0;
  const passed = (since = asked) => Math.max(0, ...now().map((t, i) => t - since[i]));
  const left = () => Math.max(0, given - passed());
  return {
    now,
    // `time` as the server tells it, and when the question for it was asked.
    take({ left: rest, running, sun }, at = now()) {
      const known = left(),
        next = running && (known || rest >= brink) ? Math.max(0, rest - passed(at)) : 0;
      // Nothing new: a slow answer, or no time after the sun has set already.
      if (next ? known > next && known - next < slow : !known) return;
      given = next && rest;
      asked = at;
      from = sun;
      // Within a visit the sun goes on from where it is seen, slower when more
      // time was earned. Only a new visit begins in the east again.
      if (given && sun < shown - 0.05) shown = sun;
    },
    // Milliseconds until the sun sets, and how long ago it has set.
    left,
    since: () => Math.max(0, passed() - given),
    // The way of the sun, from 0 in the east to 1 in the west.
    sun() {
      shown = Math.max(shown, given ? from + (1 - from) * Math.min(1, passed() / given) : 1);
      return shown;
    },
  };
}
// The preview and other places without a server: it is always noon.
export const noon = { left: () => Infinity, since: () => 0, sun: () => 0.5 };

const smooth = (x) => {
  x = Math.min(1, Math.max(0, x));
  return x * x * (3 - 2 * x);
};
// How far the evening has come: 0 all day long, and 1 as the sun sets.
export const evening = (left) => 1 - smooth(left / 90000);
// The few seconds after sunset: first the world itself darkens, then the night
// sky with its stars covers it, and at last she is back at her homework.
export const bedtime = 5.4;
export const nightfall = (seconds) => ({ dark: smooth(seconds / 3.2), veil: smooth((seconds - 2.3) / 2.1) });
