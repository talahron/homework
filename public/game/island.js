import * as T from './three.js';
import { inventory } from './catalog.js';
import { buildHome } from './home.js';
import { buildGarden } from './garden.js';
import { batch, cone, flat, glow, group, oval, pi, ring, tau, tube } from './shape.js';

export const rx = 9.36,
  rz = 5.03;
function platform(world, space) {
  // Rounded shelf and three tapered stone bands. The top is a flat walkable oval.
  function layer(c, y, h, top, bottom, n = 64) {
    const m = cone(world, c, 0, y, 0, top, bottom, h, n);
    m.scale.z = rz / rx;
    return m;
  }
  layer(space ? '#49416e' : '#38495d', -1.419, 0.643, 8.231, 6.512, 32);
  layer(space ? '#786aa6' : '#657c92', -0.881, 0.664, 8.973, 8.224, 32);
  layer(space ? '#9f87c5' : '#788fa2', -0.472, 0.294, 9.332, 8.976);
  layer(space ? '#c7b9dd' : '#849ea4', -0.262, 0.153, rx, 9.332);
  layer(space ? '#a293c3' : '#a3bdb0', -0.141, 0.187, rx - 0.061, rx);
  layer(space ? '#b6a7cf' : '#b4c9b1', -0.062, 0.124, rx - 0.449, rx - 0.018);
  ring(world, space ? '#c7b9dd' : '#ccd5b6', 0, -0.033, 0, rx - 0.363, 0.028, rz / rx, true);
  oval(world, flat('#363652', 0.19), 0, -2.237, 0, 7.59, 0.051, 3.408, 36);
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
function distantScene(scene, camera, space) {
  let ratio = innerWidth / innerHeight;
  scene.background = skyTexture(space, ratio);
  const sky = group(camera, 0, 0, -68);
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
  return (width, height, yaw) => {
    sky.scale.setScalar(height / 10);
    const aspect = width / height;
    if (Math.abs(aspect - ratio) > 0.17) {
      scene.background.dispose();
      ratio = aspect;
      scene.background = skyTexture(space, ratio);
    }
    small.scale.setScalar(clampAspect(aspect));
    large.scale.setScalar(clampAspect(aspect));
    large.position.x = -(aspect < 1 ? 3.096 : 3.886) * aspect - yaw * 0.34;
    small.position.x = 3.16 * aspect - yaw * 0.267;
    horizon.scale.x = Math.max(0.76, aspect / 1.81);
    horizon.position.x = -yaw * 0.831;
  };
}
export function buildIsland(scene, camera, student, progress) {
  const space = student === 'beginner',
    ids = inventory(student, progress);
  const world = group(scene),
    spots = [],
    animations = [];
  const ctx = { world, space, has: (id) => ids.has(id), spots, animations };
  const resizeSky = distantScene(scene, camera, space);
  platform(world, space);
  const house = buildHome(ctx);
  buildGarden(ctx);
  batch(world);
  return { world, house, spots, animations, resizeSky, ids };
}
