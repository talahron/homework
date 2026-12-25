import * as T from './three.js';
import { clamp, dusk, share } from './shape.js';

// A soap bubble as it is: two thin walls, the far one seen through the near
// one. Everything is worked out for each point of the picture instead of being
// modelled, so one square with four corners is round at any size, and the wall
// is cut off cleanly where it still hangs in the ring of the blower.
//
// The colours are those of a real film of water. Light comes back from both of
// its sides, and how thick it is decides which colour the two add up to. The
// film sinks and streams, so it is thinner above and never the same twice.

// How far the picture reaches, in radii: the faint light around it needs room.
// The two shaders below say the same number.
const reach = 1.62;
let square;
function paper() {
  if (square) return square;
  square = share(new T.BufferGeometry());
  square.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  square.setIndex([0, 1, 2, 0, 2, 3]);
  square.computeBoundingSphere();
  square.boundingSphere.radius = reach * 1.1;
  return square;
}

// The numbers of the countdown in their own round hand, and the small heart of
// light that carries a voice. Each is painted from a broad dark stroke to a
// narrow bright one, so a point of the picture tells how far it is from the
// middle of the stroke: that gives a clean edge, a glow and a way to melt, all
// from one small picture with six places.
const signs = [
  'M-13-25 5-39V39',
  'M-23-19C-23-49 23-49 22-18 21 3-14 17-25 39H25',
  'M-21-32C-6-48 25-41 21-20 19-7 5-3-5-3 9-3 27 2 25 20 23 45-13 48-25 29',
  'M7-39-27 15H27M11-9V39',
  'M21-39H-16L-20-5C-4-16 27-12 25 14 23 45-14 47-25 28',
  'M0 21C-31 0-26-25-12-25-4-25-1-19 0-14 1-19 4-25 12-25 26-25 31 0 0 21Z',
],
  heart = 5;
let script;
function numbers() {
  if (script) return script;
  const wide = 104,
    canvas = Object.assign(document.createElement('canvas'), { width: wide * signs.length, height: 128 }),
    ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, 128);
  ctx.lineCap = ctx.lineJoin = 'round';
  signs.forEach((d, i) => {
    const path = new Path2D(d);
    ctx.save();
    ctx.beginPath();
    ctx.rect(i * wide, 0, wide, 128);
    ctx.clip();
    ctx.translate((i + 0.5) * wide, 64);
    for (let k = 0; k < 20; k++) {
      const v = Math.round((255 * (k + 1)) / 20);
      ctx.fillStyle = ctx.strokeStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      ctx.lineWidth = 2 + 46 * (1 - k / 19);
      ctx.stroke(path);
      if (i === heart) ctx.fill(path);
    }
    ctx.restore();
  });
  script = share(new T.CanvasTexture(canvas));
  script.generateMipmaps = false;
  script.minFilter = T.LinearFilter;
  return script;
}

const vertexShader = `
uniform vec4 cut, pull;
uniform vec3 source;
varying vec2 vP;
varying vec4 vCut, vPull;
varying vec3 vUp, vSource;
void main() {
  mat3 to = mat3(viewMatrix);
  vP = position.xy * 1.62;
  vUp = to[1];
  vCut = vec4(to * cut.xyz, cut.w);
  vPull = vec4(to * pull.xyz, pull.w);
  vSource = to * source;
  vec4 p = viewMatrix * vec4(modelMatrix[3].xyz, 1.0);
  p.xy += vP * length(modelMatrix[0].xyz);
  gl_Position = projectionMatrix * p;
}`;
const fragmentShader = `
uniform sampler2D map;
uniform vec3 dusk, warm, cool, halo;
uniform vec4 wob, loud, later, number;
uniform float time, seed, fine, gone, power, shine, shade, moment, voice, day;
varying vec2 vP;
varying vec4 vCut, vPull;
varying vec3 vUp, vSource;

// Out of round: three slow ways to swing and a quicker one with three lobes.
float swing(vec3 u) {
  return wob.x * (1.5 * u.y * u.y - 0.5) + wob.y * 0.87 * (u.x * u.x - u.z * u.z) + wob.z * 1.73 * u.x * u.y + wob.w * 0.79 * u.x * (u.x * u.x - 3.0 * u.z * u.z);
}
vec3 slope(vec3 u) {
  return wob.x * vec3(0.0, 3.0 * u.y, 0.0) + wob.y * 1.74 * vec3(u.x, 0.0, -u.z) + wob.z * 1.73 * vec3(u.y, u.x, 0.0) + wob.w * 2.37 * vec3(u.x * u.x - u.z * u.z, 0.0, -2.0 * u.x * u.z);
}
// Longer one way, thinner across.
vec3 squeeze(vec3 p) {
  float a = sqrt(vPull.w);
  return p * a + vPull.xyz * dot(vPull.xyz, p) * (1.0 / vPull.w - a);
}
float streams(vec3 u) {
  vec3 q = u * 1.9 + seed + vec3(0.11, -0.05, 0.07) * time;
  q += 0.75 * sin(q.yzx * 1.6 + time * vec3(0.23, 0.19, 0.27));
  q += 0.42 * sin(q.zxy * 2.7 - time * vec3(0.31, 0.17, 0.22));
  return 0.5 * (sin(q.x * 1.3) + sin(q.y + q.z));
}
// What was said a moment ago, at the angle where its wave has arrived by now.
float heard(float a) {
  vec4 near = vec4(0.0, 1.0, 2.0, 3.0) + moment - a * 2.4;
  return dot(max(1.0 - abs(near), 0.0), loud) + dot(max(1.0 - abs(near + 4.0), 0.0), later);
}
// One wall. u is the place on the round bubble, n the direction of the wall
// there, turned to the viewer. Returns light, and how much is hidden behind.
vec4 wall(vec3 u, vec3 n, float near) {
  float c = clamp(n.z, 0.0, 1.0), edge = 1.0 - c, side = length(n.xy);
  float rim = edge * edge, sharp = rim * rim * edge;
  float a = acos(clamp(dot(u, vSource), -1.0, 1.0)), wave = heard(a), ripple = wave * sin(a * 10.0 - time * 15.0);
  float thick = 455.0 - 170.0 * dot(u, vUp) + 120.0 * streams(u) + 30.0 * ripple;
  vec3 turn = 8.357 * thick * sqrt(1.0 - (1.0 - c * c) * 0.565) / vec3(650.0, 532.0, 450.0);
  vec3 bow = sin(turn);
  bow *= bow;
  // The sky and the land that it mirrors. The far wall is hollow, so there
  // all of that stands on its head.
  float high = dot(vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0), vUp);
  vec3 around = mix(warm, cool, smoothstep(-0.75, 0.8, high));
  vec3 light = around * mix(vec3(0.5), bow, 0.8) * (0.06 + 0.24 * rim + 0.7 * sharp);
  float veil = 0.02 + (0.06 + 0.1 * day) * rim + (0.36 + 0.24 * day) * sharp;
  // A tall window of light, and the same once more in the far wall.
  vec2 at = n.xy, way = at / max(side, 0.001);
  float across = dot(way, vec2(-0.71, 0.704));
  float window = smoothstep(0.78, 0.96, across) * smoothstep(0.62, 0.70, side) * smoothstep(0.86, 0.80, side);
  window *= 0.55 + 0.45 * smoothstep(0.01, 0.028, abs(dot(at, vec2(0.704, 0.71)) + 0.03));
  float spot = smoothstep(0.062, 0.02, length(at - vec2(-0.33, 0.44)));
  float glint = near > 0.0 ? 0.6 * window + 0.85 * spot : 0.42 * window + 0.5 * spot;
  light += glint * mix(vec3(1.0), 0.5 + 0.6 * bow, 0.35);
  // Her voice runs over the film in rings of light.
  float ring = max(ripple, 0.0);
  light += (0.32 * ring * ring + 0.06 * wave) * (0.45 + 0.75 * bow) * (0.3 + 0.7 * c);
  veil += 0.55 * glint + 0.05 * ring;
  return vec4(light, clamp(veil, 0.0, 1.0)) * (near > 0.0 ? 1.0 : 0.7);
}
void main() {
  vec2 p = vP;
  float far = length(p);
  vec3 u = vec3(p, sqrt(max(0.0, 1.0 - far * far)));
  if (u.z == 0.0) u /= far;
  // Where the line of sight meets the near wall and the far one.
  vec3 q = squeeze(vec3(p, 0.0)), along = squeeze(vec3(0.0, 0.0, 1.0));
  float a = dot(along, along), b = dot(q, along), r = 1.0 + swing(u), d = b * b - a * (dot(q, q) - r * r);
  float round = sqrt(max(0.0, 1.0 - d / a / (r * r)));
  // The light around it.
  float beyond = max(0.0, far - 0.94) / 0.68;
  float soft = (1.0 - beyond) * (1.0 - beyond) * smoothstep(1.0, 0.9, beyond);
  soft *= soft * (far > 0.94 ? 1.0 : smoothstep(0.35, 0.94, far)) * (1.0 - gone);
  vec4 all = vec4(halo * shine, 0.42 * shade) * soft;
  if (d > 0.0) {
    float root = sqrt(d);
    vec3 p0 = vec3(p, (root - b) / a), p1 = vec3(p, (-root - b) / a);
    vec3 u0 = normalize(squeeze(p0)), u1 = normalize(squeeze(p1));
    vec3 n0 = squeeze(u0) - slope(u0) + u0 * dot(slope(u0), u0), n1 = squeeze(u1) - slope(u1) + u1 * dot(slope(u1), u1);
    n0 = normalize(n0);
    n1 = normalize(n1);
    // Where it still hangs in the ring there is no wall.
    float open0 = smoothstep(-0.012, 0.012, dot(p0, vCut.xyz) - vCut.w), open1 = smoothstep(-0.012, 0.012, dot(p1, vCut.xyz) - vCut.w);
    vec4 back = wall(u1, vec3(-n1.xy, abs(n1.z)), -1.0) * open1, front = wall(u0, vec3(n0.xy, abs(n0.z)), 1.0) * open0;
    // The number floats just behind the near wall and bends with it.
    if (number.y > 0.004) {
      vec2 at = (u0.xy + (n0.xy - u0.xy) * 1.4) * (1.0 + 0.22 * far * far) / number.z;
      at += 0.02 * voice * sin(at.yx * 9.0 + time * 13.0);
      vec2 cell = at * vec2(1.0, -1.0) * vec2(0.62, 0.62);
      if (abs(cell.x) < 0.38 && abs(cell.y) < 0.5) {
        float ink = texture2D(map, vec2((number.x + 0.5 + cell.x * 1.23) / 6.0, 0.5 - cell.y)).r;
        ink -= number.w * (0.5 + 0.5 * streams(vec3(at * 2.0, 1.0)));
        float heart = step(4.5, number.x), rim = 0.78 - 0.13 * heart;
        float body = smoothstep(rim, rim + 0.06, ink), glowing = smoothstep(0.15, rim, ink), core = smoothstep(0.80, 1.0, ink);
        vec3 tint = mix(warm, cool, smoothstep(-0.55, 0.55, at.y + 0.3 * streams(vec3(at, 0.4))));
        vec3 pearl = mix(0.42 + 0.55 * tint, vec3(1.0), 0.35 + 0.65 * core);
        // A number is of pearl. The heart is a rose light with a white rim.
        float flesh = heart * smoothstep(0.80, 0.90, ink), full = mix(1.0, 0.8 + 0.25 * voice, flesh);
        pearl = mix(pearl, mix(vec3(0.99, 0.36, 0.60), vec3(1.0, 0.66, 0.80), smoothstep(-0.4, 0.4, at.y) + 0.3 * voice), flesh);
        vec4 sign = vec4(pearl * body * full * 0.92 + halo * glowing * glowing * 0.7 * (1.0 - body), body * full * 0.86 + 0.13 * glowing * (1.0 - body)) * number.y;
        back = sign + back * (1.0 - sign.a);
      }
    }
    vec4 film = front + back * (1.0 - front.a);
    // Where it is a sign it has to be seen before anything: deeper colours in it.
    film += vec4(mix(vec3(0.72, 0.33, 0.66), vec3(0.33, 0.42, 0.86), smoothstep(-0.7, 0.6, dot(u0, vUp))), 1.0) * 0.36 * shade * (1.0 - film.a);
    // The clear line at the very edge of a bubble.
    float line = smoothstep(0.945, 0.992, round) * open0;
    film.rgb += line * 0.34 * mix(warm, cool, 0.5 + 0.5 * dot(u0, vUp));
    film.a = min(1.0, film.a + (0.1 + 0.22 * day) * line);
    // It ends as it began, from the top, and the edge of the hole glows.
    float melt = 0.5 - 0.5 * dot(u0, vUp) + 0.13 * streams(u0 * 2.4), hole = gone * 1.35 - 0.16;
    float left = smoothstep(hole - 0.02, hole + 0.05, melt), seam = left * smoothstep(hole + 0.16, hole + 0.03, melt) * step(0.001, gone);
    film = film * left + vec4(halo * 1.2 + 0.35, 0.3) * seam * (0.35 + 0.65 * line);
    all = mix(all, all * (1.0 - film.a) * 0.5 + film, smoothstep(0.0, fine * 1.5, 1.0 - round));
  }
  gl_FragColor = vec4(all.rgb * mix(vec3(1.0), dusk, 0.55), all.a) * power;
}`;

const moods = {
  // The light of each world in the film: dawn over the mountains, stars.
  advanced: { warm: [1.08, 0.86, 0.86], cool: [0.9, 1.04, 1.14], halo: [0.4, 0.31, 0.22] },
  beginner: { warm: [1.04, 0.84, 1.14], cool: [0.82, 1.06, 1.2], halo: [0.2, 0.28, 0.5] },
};

// One bubble. It is placed and sized like any mesh; everything that happens to
// it is a number in `u`:
//   cut     [x, y, z, w]  no wall behind this plane: it still hangs in the ring
//   pull    [x, y, z, k]  k times as long in this direction, thinner across
//   source  where her voice comes from, as a direction from its middle
//   number  [which, how clear, how big, how far it has melted]
//   gone    0 to 1, dissolving from the top
//   power, shine          how visible it is, and the light around it
//   shade   0 to 1, how much it stands out from a bright picture
export function soap(parent, seed = 1) {
  const u = {
      map: { value: numbers() },
      dusk,
      warm: { value: [1, 1, 1] },
      cool: { value: [1, 1, 1] },
      halo: { value: [0, 0, 0] },
      cut: { value: [0, 0, 1, -3] },
      pull: { value: [0, 1, 0, 1] },
      source: { value: new T.Vector3(0, 0, 1) },
      wob: { value: [0, 0, 0, 0] },
      loud: { value: [0, 0, 0, 0] },
      later: { value: [0, 0, 0, 0] },
      number: { value: [0, 0, 1, 0] },
      time: { value: 0 },
      seed: { value: (seed * 3.71) % 6.28 },
      fine: { value: 0.01 },
      gone: { value: 0 },
      power: { value: 1 },
      shine: { value: 0.35 },
      shade: { value: 0 },
      day: { value: 1 },
      moment: { value: 0 },
      voice: { value: 0 },
    },
    mesh = new T.Mesh(
      paper(),
      new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, premultipliedAlpha: true, depthWrite: false }),
    );
  mesh.renderOrder = 5;
  parent.add(mesh);

  // Four springs keep it swinging for a while after every push.
  const swings = [0, 0, 0, 0],
    speeds = [0, 0, 0, 0],
    pace = [8.6, 8.1, 9.3, 15.5];
  // The last eight moments of the voice, a tenth of a second each.
  const moments = new Float32Array(9);
  let since = 0;
  const bubble = {
    mesh,
    u,
    // What shows inside: a number from 1 to 5, or with 0 the light of a voice.
    sign(n, clear, size = 1, melt = 0) {
      u.number.value = [n ? n - 1 : heart, clear, size, melt];
    },
    // The world it is in, blended while it crosses: 0 mountains, 1 space.
    world(k) {
      for (const name of ['warm', 'cool', 'halo']) u[name].value = moods.advanced[name].map((v, i) => v + (moods.beginner[name][i] - v) * k);
      u.day.value = 1 - k;
    },
    kick(...by) {
      by.forEach((v, i) => (speeds[i] += v ?? 0));
    },
    // Moves everything that swings by itself. `level` is the voice, 0 to 1, and
    // `pixel` the width of one point of the picture.
    update(t, dt, { level = 0, pixel = 0.03, still = false } = {}) {
      const r = mesh.scale.x || 1;
      for (let left = dt; left > 0; left -= 0.012) {
        const step = Math.min(0.012, left);
        for (let i = 0; i < 4; i++) {
          const w = pace[i] / Math.max(0.45, r) ** 1.1;
          speeds[i] += (-w * w * swings[i] - 1.5 * speeds[i]) * step;
          swings[i] += speeds[i] * step;
        }
      }
      // A little is always moving, as if by a breath of air.
      const air = still ? 0 : 0.013;
      u.wob.value = swings.map((v, i) => clamp(v, -0.12, 0.12) + air * Math.sin(t * [1.9, 1.3, 1.6, 2.7][i] + i * 2.1 + seed) * (i === 3 ? 0.7 : 1));
      since += dt;
      while (since >= 0.1) {
        since -= 0.1;
        moments.copyWithin(1, 0, 8);
        moments[0] = level;
      }
      moments[0] = Math.max(moments[0], level);
      u.loud.value = [...moments.subarray(0, 4)];
      u.later.value = [...moments.subarray(4, 8)];
      u.moment.value = since * 10;
      u.voice.value = level;
      u.time.value = still ? 1 : t;
      u.fine.value = pixel / r;
    },
  };
  bubble.world(0);
  return bubble;
}
