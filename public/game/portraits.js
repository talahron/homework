import { OrthographicCamera, Scene } from './three.js';
import { clamp, vec } from './shape.js';

// Small pictures of the companions for the switch. They are taken from the real
// models, so a portrait is always up to date with her stage and her hat, and no
// second drawing of anybody has to be kept in step.
export function portraits(renderer) {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 40),
    stage = new Scene(),
    at = vec(0, 0, 0);
  // Draws one companion into a corner of the game's own canvas and copies it
  // from there. The caller draws the game over it before anything is shown.
  return (pet, target, colour) => {
    const paper = target.getContext('2d'),
      n = target.width,
      ratio = renderer.getPixelRatio(),
      { root, head, crown } = pet,
      home = root.parent,
      was = { position: root.position.clone(), rotation: root.rotation.clone(), scale: root.scale.clone(), visible: root.visible };
    if (renderer.domElement.width < n || renderer.domElement.height < n) return false;
    const back = pet.wake();
    stage.add(root);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0.08, 0);
    root.scale.set(1, 1, 1);
    root.visible = true;
    root.updateMatrixWorld(true);
    head.localToWorld(at.set(crown[0], crown[1], crown[2]));
    // The face fills the circle. A second friend's crest or ears need more and
    // more room above it as she grows.
    const e = head.matrixWorld.elements,
      tall = clamp(((pet.stage ?? 12) - 11) / 5, 0, 1),
      r = crown[3] * Math.hypot(e[0], e[1], e[2]) * (pet.long ? 2 : 1.75 + 0.4 * tall),
      up = r * (pet.long ? -0.12 : 0.04 + 0.26 * tall);
    camera.left = camera.bottom = -r;
    camera.right = camera.top = r;
    camera.position.set(at.x, at.y + up + 3, at.z + 20);
    camera.lookAt(at.x, at.y + up, at.z);
    camera.updateProjectionMatrix();
    const size = n / ratio;
    renderer.setClearColor(colour, 1);
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, size, size);
    renderer.setViewport(0, 0, size, size);
    renderer.render(stage, camera);
    paper.drawImage(renderer.domElement, 0, renderer.domElement.height - n, n, n, 0, 0, n, n);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, innerWidth, innerHeight);
    home.add(root);
    root.position.copy(was.position);
    root.rotation.copy(was.rotation);
    root.scale.copy(was.scale);
    root.visible = was.visible;
    back();
    return true;
  };
}
