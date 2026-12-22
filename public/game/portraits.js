import { OrthographicCamera, Scene } from './three.js';
import { vec } from './shape.js';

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
    stage.add(root);
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0.08, 0);
    root.scale.set(1, 1, 1);
    root.visible = true;
    root.updateMatrixWorld(true);
    head.localToWorld(at.set(crown[0], crown[1], crown[2]));
    const e = head.matrixWorld.elements,
      r = crown[3] * Math.hypot(e[0], e[1], e[2]) * (pet.egg ? 2.6 : pet.long ? 2.5 : 2.15);
    camera.left = camera.bottom = -r;
    camera.right = camera.top = r;
    camera.position.set(at.x, at.y + r * (pet.egg ? 0 : 0.3) + 3, at.z + 20);
    camera.lookAt(at.x, at.y + r * (pet.egg ? 0 : 0.3), at.z);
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
    return true;
  };
}
