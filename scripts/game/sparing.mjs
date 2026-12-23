// Without a graphics card every frame is slow: the suites would wait for
// pictures that nobody looks at, and the game would run in slow motion. A page
// with this script draws only the frames that are photographed, and always the
// small portraits (the one thing that is drawn into a cut-out), because they
// are kept. The game, its clock, its models and its page are untouched.
export const sparing = () => {
  window.paint = true;
  for (const { prototype } of [WebGLRenderingContext, WebGL2RenderingContext])
    for (const name of ['drawElements', 'drawArrays']) {
      const draw = prototype[name];
      prototype[name] = function (...args) {
        if (window.paint || this.isEnabled(this.SCISSOR_TEST)) draw.apply(this, args);
      };
    }
};
export const painting = (page, on) => page.evaluate((on) => (window.paint = on), on);
export const frames = (page, n) =>
  page.evaluate(
    (n) =>
      new Promise((done) => {
        const next = () => (n-- > 0 ? requestAnimationFrame(next) : done());
        next();
      }),
    n,
  );
// `after` is what the page does between photos: draw everything or nothing.
export async function photograph(page, options, after = false) {
  await painting(page, true);
  await frames(page, 3);
  const picture = await page.screenshot(options);
  await painting(page, after);
  return picture;
}
