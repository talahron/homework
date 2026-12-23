import * as T from './three.js';
import { rig } from './rig.js';
import { batch, flat, group, halo, oval, shades, solid } from './shape.js';
import { clouds } from './scenery.js';
import { current } from './garden.js';
import { comets, jets, lights, radiance, spray, wake } from './effects.js';

// The graphics driver compiles shaders on threads of its own, as long as it is
// asked early and nobody stands waiting for the answer. So the game asks before
// it knows whose world it will show: the programs are ready by the time the
// first island has been modelled. Each piece below is the smallest thing that
// is drawn with a program; nothing of it is ever shown.
const dot = (g, c = '#ffffff') => oval(g, c, 0, 0, 0, 1, 1, 1, 3);
const pieces = {
  // Every world: land, moving parts that share a draw call, pictures, water.
  world(scene) {
    dot(scene);
    batch(scene, 'actor');
    const g = group(scene);
    for (let i = 0; i < 2; i++) {
      const part = group(g, 0, 0, 0, true);
      dot(part);
      halo(part, '#ffffff', 0, 0, 0, 1);
      shades(part, 0, 0, 1, 1);
    }
    batch(g, 'actor');
    rig(g);
    dot(scene, flat('#ffffff'));
    clouds(scene, [[0, 0, 0, 1]], ['#ffffff']);
    solid(scene, new T.CircleGeometry(1, 3), current(false, false));
  },
  // What the later stages bring along.
  family(scene) {
    lights(scene, [{}]);
    jets(scene, [{ n: 1, per: 1 }]);
  },
  // What appears with an activity or a flight.
  play(scene) {
    const alone = group(scene);
    halo(alone, '#ffffff', 0, 0, 0, 1);
    shades(alone, 0, 0, 1, 1);
    batch(alone, 'actor');
    spray(scene, 1);
    comets(scene, ['#ffffff'], { count: 1, train: 1 });
    radiance(scene, '#ffffff', '#ffffff', 1, false);
    wake(scene, ['#ffffff'], 1);
  },
};
// Returns ask(name), which asks for each group once.
export function primer(renderer, camera) {
  const asked = new Set();
  return (name) => {
    if (asked.has(name)) return;
    asked.add(name);
    const scene = new T.Scene();
    pieces[name](scene);
    renderer.compile(scene, camera);
    // Send the request off now, not together with the first picture.
    renderer.getContext().flush();
  };
}
