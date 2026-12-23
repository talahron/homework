import * as T from './three.js';
import { batch, flat, glow, group, halo, oval, shades, shadow, solid } from './shape.js';
import { clouds } from './scenery.js';
import { current } from './garden.js';
import { comets, jets, lights, radiance, spray, wake } from './effects.js';

// The graphics driver compiles shaders on threads of its own, as long as it is
// asked early and nobody stands waiting for the answer. So the game asks before
// it knows whose world it will show: the programs are ready by the time the
// first island has been modelled. Each piece below is the smallest thing that
// is drawn with a program; nothing of it is ever shown.
const disc = () => new T.CircleGeometry(1, 3);
function world(scene) {
  const g = group(scene);
  oval(g, '#ffffff', 0, 0, 0, 1, 1, 1, 3);
  halo(g, '#ffffff', 0, 0, 0, 1);
  shades(g, 0, 0, 1, 1);
  batch(g, 'actor');
  shadow(scene, 0, 0, 1, 1);
  glow(scene, '#ffffff', 0, 0, 0, 1);
  clouds(scene, [[0, 0, 0, 1]], ['#ffffff']);
  solid(scene, disc(), current(false, false));
  solid(scene, disc(), current(false, true));
}
// What only the later chapters or a first use bring along.
function play(scene) {
  const g = group(scene);
  oval(g, '#ffffff', 0, 0, 0, 1, 1, 1, 3);
  batch(g, 'actor', { own: true }).transparent = true;
  oval(scene, flat('#ffffff'), 0, 0, 0, 1, 1, 1, 3);
  oval(scene, flat('#ffffff', 0.5), 0, 0, 0, 1, 1, 1, 3);
  solid(scene, disc(), current(false, 'lagoon'));
  lights(scene, [{}]);
  jets(scene, [{ n: 1, per: 1 }]);
  spray(scene, 1);
  comets(scene, ['#ffffff'], { count: 1, train: 1 });
  radiance(scene, '#ffffff', '#ffffff', 1, false);
  wake(scene, ['#ffffff'], 1);
}
export function primer(renderer, camera) {
  const ask = (make) => {
    const scene = new T.Scene();
    make(scene);
    renderer.compile(scene, camera);
  };
  ask(world);
  // The others follow on request, once.
  let asked = false;
  return () => {
    if (!asked) ask(play);
    asked = true;
  };
}
