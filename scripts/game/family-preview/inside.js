// The first script of every real page in the family preview. The page around it
// is its server, its clock and the one that answers its questions.
{
  const { answer, now, confirm, enter } = parent.preview;
  const files = window.fetch.bind(window);
  window.fetch = (path, init) => (String(path).includes('/api/') ? answer(path, init) : files(path, init));
  window.confirm = confirm;
  enter?.(window);
  Date.now = now;
  // The parent's light counts with this clock. In the game it moves every step
  // and wing, and those keep their speed when a day goes by faster.
  if (!location.pathname.includes('/game/')) performance.now = now;
}
