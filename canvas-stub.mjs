// The pages paint a few soft textures on small canvases. Tests that build the
// real 3D models need none of those pixels, only something to draw on.
const pen = new Proxy(function () {}, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : pen),
  apply: () => pen,
  set: () => true,
});
globalThis.document = {
  createElement() {
    const el = { width: 1, height: 1 };
    el.getContext = () => new Proxy({}, { get: (_, key) => (key === 'canvas' ? el : pen), set: () => true });
    return el;
  },
};
globalThis.Path2D = class {
  moveTo() {}
  quadraticCurveTo() {}
};
