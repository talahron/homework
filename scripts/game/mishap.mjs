// Something goes wrong with the next request to `url`, and only with that one.
// This is not `page.route(url, handler, { times: 1 })`. When the last route of
// a page has been used, Playwright switches the interception in Chromium off.
// A request that starts in that moment is answered as usual, but the suite
// never hears of it and waits in vain, and a route that is set in that moment
// can be ignored. A route that stays, and lets all other requests pass, keeps
// the interception on.
export async function mishap(page, url, handler) {
  let used = false;
  await page.route(url, (route) => {
    if (used) return route.fallback();
    used = true;
    return handler(route);
  });
}
