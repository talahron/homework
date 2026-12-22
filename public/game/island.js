import * as T from './three.js';
import { inventory } from './catalog.js';
import { buildHome } from './home.js';
import { buildGarden } from './garden.js';
import { batch, cone, flat, glow, group, oval, ring, share, solid, tau } from './shape.js';

import { rx, rz, origin } from './route.js';

// Paint faint bands and speckling into the ground itself. The zero level
// remains an empty platform with no paths, plants or other rewards.
// The painted ground is deterministic per island style. Draw it once per page
// and share it, so rebuilding an island after an unlock repaints nothing.
const meadows = new Map();
function meadow(world, space) {
  const map = meadows.get(space) ?? meadowTexture(space);
  meadows.set(space, map);
  const mesh = solid(
    world,
    new T.CircleGeometry(1, 96),
    new T.MeshBasicMaterial({ map }),
    0,
    0.004,
    0,
    rx - 0.45,
    ((rx - 0.45) * rz) / rx,
    1,
  );
  mesh.rotation.x = -Math.PI / 2;
  return map;
}
function meadowTexture(space) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 576;
  const ctx = canvas.getContext('2d');
  ctx.scale(1024 / 2, 576 / 2);
  ctx.translate(1, 1);
  const g = ctx.createRadialGradient(-0.116, -0.087, 0.105, 0, 0, 1);
  g.addColorStop(0, space ? '#c9bada' : '#c6d6b7');
  g.addColorStop(0.72, space ? '#b6a7cf' : '#b4c9b1');
  g.addColorStop(1, space ? '#a69ac6' : '#9ab7a3');
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  let seed = 77;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 99; i++) {
    ctx.fillStyle = i % 2 ? '#fff6da15' : space ? '#796ba30d' : '#6792820f';
    ctx.beginPath();
    ctx.ellipse(
      random() * 2 - 1,
      random() * 2 - 1,
      0.04 + random() * 0.19,
      0.03 + random() * 0.073,
      random() * 0.7 - 0.35,
      0,
      tau,
    );
    ctx.fill();
  }
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = i % 3 ? '#fffbd233' : space ? '#6f649e26' : '#4b826635';
    const x = random() * 2 - 1,
      y = random() * 2 - 1;
    ctx.beginPath();
    ctx.ellipse(x, y, 0.001 + random() * 0.005, 0.001 + random() * 0.003, random() - 0.5, 0, tau);
    ctx.fill();
  }
  const map = share(new T.CanvasTexture(canvas));
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function platform(world, space) {
  // Rounded shelf and three tapered stone bands. The top is a flat walkable oval.
  function layer(c, y, h, top, bottom, n = 64) {
    const m = cone(world, c, 0, y, 0, top, bottom, h, n);
    m.scale.z = rz / rx;
    return m;
  }
  layer(space ? '#49416e' : '#38495d', -2.054, 1.342, rx - 2.345, rx - 6.052, 32);
  layer(space ? '#786aa6' : '#657c92', -1.008, 0.802, rx - 0.86, rx - 2.345, 32);
  layer(space ? '#9f87c5' : '#788fa2', -0.472, 0.294, rx - 0.082, rx - 0.86);
  layer(space ? '#c7b9dd' : '#849ea4', -0.262, 0.153, rx, rx - 0.082);
  layer(space ? '#a293c3' : '#a3bdb0', -0.141, 0.187, rx - 0.061, rx);
  layer(space ? '#b6a7cf' : '#b4c9b1', -0.062, 0.124, rx - 0.449, rx - 0.018);
  ring(world, space ? '#c7b9dd' : '#ccd5b6', 0, -0.033, 0, rx - 0.363, 0.028, rz / rx, true);
  oval(world, flat('#363652', 0.19), 0, -3.38, 0, 17.449, 0.051, 8.289, 36);
  return meadow(world, space);
}

function skyTexture(space, aspect = innerWidth / innerHeight) {
  const c = document.createElement('canvas');
  c.width = Math.min(1536, Math.max(366, Math.round(768 * aspect)));
  c.height = 768;
  const ctx = c.getContext('2d'),
    grad = ctx.createLinearGradient(c.width * 0.252, -17, c.width * 0.62, 633);
  const palette = space ? ['#11172d', '#383268', '#ca8ba9'] : ['#26345c', '#6675a2', '#f0b9a7'];
  for (const [i, k] of [0, 0.52, 1].entries()) grad.addColorStop(k, palette[i]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);
  // A fine dither keeps the twilight gradients soft on low bit-depth displays.
  const img = ctx.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < img.data.length; i += 4) {
    const noise = 1.54 * Math.sin(i * i * 1.5143);
    for (let k = 0; k < 3; k++) img.data[i + k] += noise;
  }
  ctx.putImageData(img, 0, 0);
  for (let i = 0; i < 48; i++) {
    const x = ((12 + ((i * 97) % 618)) * c.width) / 640,
      y = (9 + ((i * 53) % 158)) * 1.92;
    const color = i % 4 === 0 ? '#f9dca8' : '#ffffff';
    if (i % 7 === 0) {
      const halo = ctx.createRadialGradient(x, y, 0, x, y, 7);
      halo.addColorStop(0, color + '8a');
      halo.addColorStop(1, color + '00');
      ctx.fillStyle = halo;
      ctx.fillRect(x - 8, y - 8, 16, 16);
    }
    ctx.beginPath();
    ctx.ellipse(x, y, i % 7 === 0 ? 1.92 : 0.87, i % 7 === 0 ? 1.92 : 0.87, 0, 0, tau);
    ctx.fillStyle = color + (i % 4 === 0 ? 'ec' : 'ae');
    ctx.fill();
  }
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
const clampAspect = (aspect) => Math.min(1, aspect * 1.16);
function backdrop(camera, space) {
  const sky = group(camera, 0, 0, -222);
  const large = group(sky, 0, 3.296, 1);
  const small = group(sky, 0, 3.162, 1);
  if (space) {
    oval(large, '#d7a1bd', 0, 0, 0, 0.819, 0.819, 0.817, 28);
    const orbit = ring(large, flat('#f4d0bc', 0.84), 0, 0, 0, 1.391, 0.083, 1);
    orbit.rotation.set(1.301, -0.24, 0.343, 'ZXY');
    glow(large, '#fbd1e2', 0, 0, -0.864, 4, 0.39);
    oval(small, '#add3d9', 0, 0, 0, 0.483, 0.483, 0.483, 20);
    glow(small, '#add3d9', 0, 0, -0.541, 2.238, 0.47);
  } else {
    oval(small, flat('#ffe2ad'), 0, 0, 0, 0.874, 0.874, 0.874, 36);
    glow(small, '#ffd5a4', 0, 0, -0.991, 5.663, 0.63);
  }
  const horizon = group(sky, 0, 0, 3);
  if (space) {
    for (const [x, y, w] of [
      [-8, -3.186, 6.523],
      [-0.53, -2.794, 5.14],
      [7.434, -3.08, 5.66],
    ]) {
      oval(horizon, '#706998', x, y, 0, w, 3.374, 1.461, 24);
    }
  } else {
    for (const [x, y, w, snow] of [
      [-9, 0.32, 3.91],
      [-6.79, 1.38, 3.375],
      [0.011, 2.492, 3.363, true],
      [3.769, 1.472, 4.224],
      [7.361, 2.169, 3.062, true],
    ]) {
      const h = 5.01 + y;
      const mountain = cone(horizon, '#64779c', x, y - h / 2, 0, 0, w, h, 7);
      mountain.rotation.y = 0.312;
      if (snow) cone(horizon, '#e0e3ed', x, y - 0.507, 0, 0, (w * 1.09) / h, 1.031, 7).rotation.y = 0.312;
    }
    for (const x of [-10, -4.481, 1.793, 8.436]) cone(horizon, '#8297ad', x, -2.754, 1.646, 0, 5.194, 6.21, 8);
  }
  return (width, height, yaw, offset) => {
    sky.visible = Math.abs(offset) < 1;
    sky.scale.setScalar(height / 10);
    sky.position.x = offset * width * 1.2;
    const aspect = width / height;
    small.scale.setScalar(clampAspect(aspect));
    large.scale.setScalar(clampAspect(aspect));
    large.position.x = -(aspect < 1 ? 3.096 : 3.886) * aspect - yaw * 0.34;
    small.position.x = 3.16 * aspect - yaw * 0.267;
    horizon.scale.x = Math.max(0.76, aspect / 1.81);
    // Portrait horizons extend well beyond the narrow viewport. Move them
    // independently so the mountains clear the alien sky at the far shore.
    horizon.position.x = -yaw * 0.831 + offset * Math.max(0, 13.1 - 6.4 * aspect);
  };
}
// Blend the two skies as the player crosses. Both landscapes are tied to a
// single orthographic camera. No scene reconstruction at either landing.
export function buildSky(scene, camera) {
  let ratio = innerWidth / innerHeight;
  const mountains = backdrop(camera, false),
    orbit = backdrop(camera, true);
  scene.background = skyTexture(false, ratio);
  const stars = new T.Sprite(
    new T.SpriteMaterial({ map: skyTexture(true, ratio), depthWrite: false, transparent: true }),
  );
  stars.renderOrder = -10;
  stars.position.z = -366;
  camera.add(stars);
  return {
    resize(width, height, yaw, blend) {
      const aspect = width / height;
      if (Math.abs(aspect - ratio) > 0.17) {
        scene.background.dispose();
        stars.material.map.dispose();
        ratio = aspect;
        scene.background = skyTexture(false, ratio);
        stars.material.map = skyTexture(true, ratio);
      }
      stars.visible = blend > 0;
      stars.material.opacity = blend;
      stars.scale.set(width * 1.01, height * 1.01, 1);
      orbit(width, height, yaw, 1 - blend);
      mountains(width, height, yaw, -blend);
    },
    dispose() {
      scene.background.dispose();
      stars.material.map.dispose();
    },
  };
}

export function buildIsland(scene, student, progress) {
  const space = student === 'beginner',
    ids = inventory(student, progress);
  const world = group(scene),
    spots = [],
    animations = [];
  const ctx = { world, space, has: (id) => ids.has(id), spots, animations };
  const grass = platform(world, space);
  const house = buildHome(ctx);
  buildGarden(ctx);
  batch(world);
  world.position.x = origin[student];
  return { world, house, spots, animations, grass, ids, x: origin[student] };
}
