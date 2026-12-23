import * as T from './three.js';
import { clamp, clock, dice, dusk, glow, group, picture, rgb, share, sheet, tau, today } from './shape.js';

// Painted backdrops. Skies, planets, ridges and clouds are drawn once per page
// into small canvases with soft brushes, then shown on a few flat quads.
// Nothing is downloaded and nothing is repainted while playing.
const ink = (c, a) => {
  const [r, g, b] = rgb(c).map((v) => Math.round(v * 255));
  return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
};
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d');
}
function texture(ctx, smooth = false) {
  const map = new T.CanvasTexture(ctx.canvas);
  map.generateMipmaps = smooth;
  if (!smooth) map.minFilter = T.LinearFilter;
  return map;
}
// One soft round brush per colour. Stamping it is quicker than a fresh gradient
// each time, and hundreds of layered stamps never build up a dither pattern.
const brushes = new Map();
function brush(c) {
  const key = String(c);
  if (!brushes.has(key)) {
    const ctx = canvas(128, 128),
      g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, ink(c, 1));
    g.addColorStop(0.5, ink(c, 0.42));
    g.addColorStop(1, ink(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    brushes.set(key, ctx.canvas);
  }
  return brushes.get(key);
}
export function puff(ctx, x, y, r, c, a, squash = 1, turn = 0) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(1, squash);
  ctx.drawImage(brush(c), -r, -r, 2 * r, 2 * r);
  ctx.restore();
}
// Haze and cloud banks hold no detail, so they are painted at a quarter of the
// size and stretched: a sixteenth of the pixels for the same soft picture.
export function haze(ctx, paint, k = 4) {
  const { width: w, height: h } = ctx.canvas,
    small = canvas(Math.ceil(w / k), Math.ceil(h / k));
  small.scale(small.canvas.width / w, small.canvas.height / h);
  paint(small);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(small.canvas, 0, 0, w, h);
}
function star(ctx, x, y, r, c) {
  ctx.fillStyle = c;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8,
      d = i % 2 ? r * 0.2 : r;
    ctx.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d);
  }
  ctx.fill();
}

// ---- Sky ----------------------------------------------------------------
// Alpine dawn with a pale aurora, or a violet nebula with a star river. The
// 48 named stars keep their places from the worksheet picture.
export const skies = {
  advanced: ['#223a7a', '#4a63ad', '#9a90cf', '#eeb3c4', '#ffdcb4'],
  beginner: ['#0f1038', '#2a1f66', '#5b3a97', '#a95aa8', '#f09bb5'],
};
export function skyTexture(space, aspect) {
  const h = 720,
    w = Math.round(Math.min(1400, Math.max(340, h * aspect))),
    ctx = canvas(w, h),
    random = dice(space ? 9 : 4);
  haze(ctx, (ctx) => {
    const g = ctx.createLinearGradient(w * 0.32, 0, w * 0.62, h * 0.78);
    skies[space ? 'beginner' : 'advanced'].forEach((c, i) => g.addColorStop([0, 0.3, 0.56, 0.8, 1][i], c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'screen';
    const m = Math.max(w, h * 0.7);
    if (space) {
      // A river of light crossing the sky, with rose and teal clouds.
      for (let i = 0; i < 46; i++) {
        const f = i / 45,
          x = w * (-0.05 + 1.1 * f),
          y = h * (0.52 - 0.4 * f + 0.05 * Math.sin(f * 9)) + (random() - 0.5) * h * 0.09;
        const c = ['#7a3fc0', '#c14f9f', '#3f6fd0', '#4fb7c9'][i % 4];
        puff(ctx, x, y, m * (0.1 + random() * 0.12), c, 0.17, 0.62, -0.5);
      }
      for (let i = 0; i < 9; i++)
        puff(ctx, random() * w, h * random() * 0.6, m * 0.24, i % 2 ? '#5a2f9d' : '#23508f', 0.16);
    } else {
      // Aurora curtains above the peaks.
      for (let band = 0; band < 3; band++)
        for (let i = 0; i < 40; i++) {
          const f = i / 39,
            x = w * f,
            y = h * (0.1 + band * 0.075 + 0.05 * Math.sin(f * 6 + band * 1.7) + 0.025 * Math.sin(f * 15 + band));
          puff(ctx, x, y, h * (0.09 + 0.03 * Math.sin(i * 1.7)), ['#58d9b8', '#8fb4ff', '#e59be0'][band], 0.085, 1.9, 0.12);
        }
      puff(ctx, w * 0.82, h * 0.34, m * 0.5, '#ffc48a', 0.36);
    }
  });
  for (let i = 0; i < 130; i++) {
    const y = random() ** 1.5 * h * 0.62;
    ctx.fillStyle = ink('#ffffff', (space ? 0.62 : 0.34) * (0.3 + random() * 0.7) * (1 - y / (h * 0.75)));
    const r = 0.45 + random() * 0.6;
    ctx.fillRect(random() * w, y, r * 1.6, r * 1.6);
  }
  for (let i = 0; i < 48; i++) {
    const x = ((12 + ((i * 97) % 618)) * w) / 640,
      y = (9 + ((i * 53) % 158)) * 1.8,
      honey = i % 4 === 0,
      c = honey ? '#ffe2a6' : '#ffffff';
    if (i % 7 === 0) {
      puff(ctx, x, y, 13, c, 0.5);
      star(ctx, x, y, 6.2, ink(c, 0.95));
    } else {
      ctx.fillStyle = ink(c, honey ? 0.95 : 0.75);
      ctx.beginPath();
      ctx.arc(x, y, honey ? 1.35 : 1, 0, tau);
      ctx.fill();
    }
  }
  return texture(ctx);
}

// ---- Sun, moon and planets ----------------------------------------------
function celestial(kind) {
  const ctx = canvas(kind === 'rose' ? 660 : 512, 512);
  if (kind === 'sun') {
    puff(ctx, 256, 256, 256, '#ffca8f', 0.75);
    puff(ctx, 256, 256, 170, '#fff0c4', 0.7);
    ctx.strokeStyle = ink('#fff3d0', 0.35);
    ctx.lineWidth = 2;
    for (const r of [132, 158]) {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, tau);
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(232, 226, 10, 256, 256, 104);
    g.addColorStop(0, '#fffbe6');
    g.addColorStop(0.6, '#ffeab4');
    g.addColorStop(1, '#ffcf8c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(256, 256, 104, 0, tau);
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (const [x, y, r] of [[222, 214, 20], [296, 250, 14], [246, 300, 24], [304, 304, 9], [200, 270, 10], [282, 200, 8]]) {
      puff(ctx, x, y, r * 1.5, '#f2b97a', 0.5);
      puff(ctx, x - r * 0.2, y + r * 0.35, r, '#fff7d8', 0.45);
    }
    ctx.restore();
    return texture(ctx);
  }
  const planet = (x, y, r, tones, draw) => {
    puff(ctx, x, y, r * 1.75, tones[1], 0.5);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.clip();
    const g = ctx.createLinearGradient(x - r * 0.7, y - r * 0.8, x + r * 0.6, y + r);
    tones.forEach((c, i) => g.addColorStop(i / (tones.length - 1), c));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    draw();
    const s = ctx.createRadialGradient(x - r * 0.42, y - r * 0.46, r * 0.35, x - r * 0.1, y - r * 0.1, r * 1.18);
    s.addColorStop(0, 'rgba(48,18,84,0)');
    s.addColorStop(0.62, 'rgba(48,18,84,0.12)');
    s.addColorStop(1, 'rgba(38,12,76,0.72)');
    ctx.fillStyle = s;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.restore();
  };
  const rings = (from, to) => {
    ctx.save();
    ctx.translate(330, 256);
    ctx.rotate(-0.27);
    ctx.scale(1, 0.27);
    for (const [r, w, c, a] of [
      [262, 16, '#ffd9bd', 0.75],
      [238, 26, '#ffe7cf', 0.95],
      [210, 14, '#f5b9b0', 0.8],
      [190, 8, '#ffe1c4', 0.55],
      [286, 5, '#ffd9ef', 0.6],
    ]) {
      ctx.strokeStyle = ink(c, a);
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(0, 0, r, from, to);
      ctx.stroke();
    }
    ctx.restore();
  };
  if (kind === 'aqua') {
    planet(256, 256, 140, ['#e8fff8', '#9fe0e4', '#4e86bd'], () => {
      for (const [x, y, r] of [[212, 210, 30], [292, 252, 21], [234, 308, 24], [304, 184, 13], [180, 266, 12], [274, 332, 13]]) {
        puff(ctx, x, y, r * 1.35, '#3f86b0', 0.62);
        puff(ctx, x + r * 0.25, y + r * 0.4, r * 0.9, '#f2ffff', 0.55);
      }
    });
    return texture(ctx);
  }
  rings(Math.PI, tau);
  planet(330, 256, 138, ['#ffd3dc', '#f29cc0', '#b767ab'], () => {
    ctx.save();
    ctx.translate(330, 256);
    ctx.rotate(-0.27);
    for (const [y, h, c, a] of [[-104, 18, '#fff0ea', 0.5], [-66, 28, '#e07fb0', 0.45], [-30, 14, '#ffe3dc', 0.55], [4, 34, '#d8709f', 0.38], [50, 16, '#ffd0d8', 0.5], [78, 30, '#a85aa8', 0.45]]) {
      ctx.fillStyle = ink(c, a);
      ctx.beginPath();
      ctx.moveTo(-150, y);
      for (let x = -150; x <= 150; x += 20) ctx.lineTo(x, y + 4 * Math.sin(x * 0.035 + y));
      for (let x = 150; x >= -150; x -= 20) ctx.lineTo(x, y + h + 5 * Math.sin(x * 0.03 + y + 2));
      ctx.fill();
    }
    ctx.fillStyle = ink('#fff2e4', 0.6);
    ctx.beginPath();
    ctx.ellipse(-36, 20, 26, 11, 0, 0, tau);
    ctx.fill();
    ctx.restore();
  });
  rings(0, Math.PI);
  return texture(ctx);
}

// ---- Ridges and cloud sea -----------------------------------------------
export const panorama = { width: 1536, height: 768, horizon: 236 };
function ridge(ctx, random, x, y, w, base, tones, snow) {
  // One mountain: a jagged outline, a lit western face, a shaded eastern face
  // with folds, and a broken snow line.
  const left = [],
    right = [],
    n = 7;
  for (let i = 0; i <= n; i++) {
    const f = i / n,
      j = i && i < n ? 0.09 : 0;
    left.push([x - w * (f + (random() - 0.5) * j), y + (base - y) * (f ** 1.08 + (random() - 0.5) * j * 0.7)]);
    right.push([x + w * (f + (random() - 0.5) * j), y + (base - y) * (f ** 1.08 + (random() - 0.5) * j * 0.7)]);
  }
  const spine = left.map(([, ly], i) => [x + w * 0.13 * Math.sin(i * 1.9 + x) * (i / n + 0.2), ly]);
  const fill = (points, from, to) => {
    const g = ctx.createLinearGradient(0, y, 0, base);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    ctx.fillStyle = g;
    ctx.beginPath();
    points.forEach((p) => ctx.lineTo(...p));
    ctx.fill();
  };
  fill([...left, ...[...right].reverse()], tones[0], tones[2]);
  fill([...spine, ...[...right].reverse()], tones[1], tones[2]);
  for (let i = 1; i < n; i++) {
    const [sx, sy] = spine[i],
      [lx, ly] = left[i];
    fill([[sx, sy], [lx + (sx - lx) * 0.25, ly + (base - y) * 0.12], [sx - (sx - lx) * 0.2, sy + (base - y) * 0.2]], ink('#ffffff', 0.1), ink('#ffffff', 0));
    const [rx, ry] = right[i];
    fill([[sx, sy], [rx - (rx - sx) * 0.35, ry + (base - y) * 0.1], [sx + (rx - sx) * 0.1, sy + (base - y) * 0.22]], ink('#2b3270', 0.16), ink('#2b3270', 0));
  }
  if (!snow) return;
  const cap = (side, c) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const at = (f) => {
      const i = Math.min(n - 1, Math.floor(f * n)),
        q = f * n - i;
      return [side[i][0] + (side[i + 1][0] - side[i][0]) * q, side[i][1] + (side[i + 1][1] - side[i][1]) * q];
    };
    for (let f = 0.05; f <= snow; f += 0.05) ctx.lineTo(...at(f));
    // An irregular melt line: long tongues in the folds, short ones between.
    const [ex, ey] = at(snow),
      drop = base - y;
    for (let i = 1; i <= 6; i++) {
      const f = i / 7,
        sx = ex + (x - ex) * f;
      ctx.lineTo(sx, ey + drop * (i % 2 ? 0.05 + random() * 0.07 : -0.05 + random() * 0.05));
    }
    ctx.lineTo(x + w * 0.02, ey + drop * 0.02);
    ctx.fill();
  };
  cap(right, '#c3c9ee');
  cap(left, '#fffaf6');
}
function bank(ctx, random, y, count, r, top, low, a) {
  for (let i = 0; i < count; i++) {
    const x = ((i + random() * 0.8) / count) * ctx.canvas.width,
      s = r * (0.6 + random() * 0.8),
      dy = (random() - 0.5) * r * 0.5;
    puff(ctx, x, y + dy + s * 0.32, s * 1.25, low, a, 0.55);
    puff(ctx, x, y + dy, s, top, a, 0.5);
  }
}
function panoramaTexture(space) {
  const { width: w, height: h, horizon } = panorama,
    ctx = canvas(w, h),
    random = dice(space ? 21 : 12);
  if (space) {
    // Rolling violet dunes, then a sea of nebula mist and drifting stars.
    const dune = (y, tall, c1, c2, seed) => {
      const line = (x) => y + tall * Math.sin(x * 0.0061 + seed) + tall * 0.45 * Math.sin(x * 0.0147 + seed * 2.1);
      const g = ctx.createLinearGradient(0, y - tall, 0, y + 190);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 12) ctx.lineTo(x, line(x));
      ctx.lineTo(w, h);
      ctx.fill();
      ctx.strokeStyle = ink('#ffd9f4', 0.5);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) ctx.lineTo(x, line(x) + 1);
      ctx.stroke();
      return line;
    };
    puff(ctx, w * 0.5, horizon, w * 0.5, '#ff9fc4', 0.4, 0.29);
    const far = dune(horizon - 4, 17, '#a17fd6', '#6a4aa8', 0.7);
    for (const [fx, s] of [[0.09, 1], [0.31, 0.7], [0.47, 1.15], [0.68, 0.8], [0.86, 1.05]]) {
      const x = w * fx,
        y = far(x) + 26 * s;
      ctx.fillStyle = ink('#5a3f9a', 0.75);
      ctx.beginPath();
      ctx.ellipse(x, y, 46 * s, 11 * s, 0, 0, tau);
      ctx.fill();
      ctx.strokeStyle = ink('#e9c4ff', 0.7);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y, 46 * s, 11 * s, 0, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }
    // Crystal spires catching the light of the small planet.
    for (const fx of [0.2, 0.225, 0.58, 0.61, 0.635, 0.93, 0.955]) {
      const x = w * fx,
        y = far(x) + 18,
        s = 26 + random() * 34;
      const g = ctx.createLinearGradient(0, y - s, 0, y);
      g.addColorStop(0, '#d5fbff');
      g.addColorStop(1, '#7f74d6');
      ctx.fillStyle = g;
      ctx.beginPath();
      [[-9, 0], [-11, -s * 0.62], [-2, -s], [9, -s * 0.66], [10, 0]].forEach(([dx, dy]) => ctx.lineTo(x + dx, y + dy));
      ctx.fill();
      ctx.fillStyle = ink('#5546ad', 0.4);
      ctx.beginPath();
      [[-2, -s], [9, -s * 0.66], [10, 0], [2, 0]].forEach(([dx, dy]) => ctx.lineTo(x + dx, y + dy));
      ctx.fill();
      puff(ctx, x, y - s * 0.5, s, '#8ff2ff', 0.28);
    }
    dune(horizon + 62, 15, '#7d5fc0', '#46308a', 2.6);
    haze(ctx, (ctx) => {
      const deep = ctx.createLinearGradient(0, horizon + 60, 0, h);
      deep.addColorStop(0, ink('#6b46ab', 0));
      deep.addColorStop(0.35, ink('#4c328f', 0.95));
      deep.addColorStop(1, ink('#241a5e', 1));
      ctx.fillStyle = deep;
      ctx.fillRect(0, horizon + 40, w, h);
      bank(ctx, random, horizon + 118, 17, 105, '#d78fd0', '#7a4fb4', 0.36);
      bank(ctx, random, horizon + 215, 15, 120, '#8f7ce0', '#4a3596', 0.4);
      bank(ctx, random, horizon + 330, 13, 130, '#5b7fcf', '#3a2a86', 0.32);
    });
    for (let i = 0; i < 90; i++) {
      const y = horizon + 150 + random() * 280,
        x = random() * w;
      if (i % 9) {
        ctx.fillStyle = ink('#ffffff', 0.25 + random() * 0.5);
        ctx.fillRect(x, y, 2, 2);
      } else star(ctx, x, y, 7, ink(i % 2 ? '#ffe7b0' : '#c9f6ff', 0.85));
    }
  } else {
    puff(ctx, w * 0.62, horizon - 20, w * 0.45, '#ffd2a8', 0.55, 0.3);
    // Far range in haze, then the two familiar snow peaks and a near range.
    for (const [x, y, s] of [[70, 128, 150], [300, 104, 165], [560, 132, 140], [905, 112, 160], [1120, 90, 170], [1410, 122, 160]])
      ridge(ctx, random, x, y, s, horizon + 60, ['#c0b6e6', '#a29dd6', '#e2c6de'], 0.2);
    puff(ctx, w * 0.5, horizon + 10, w * 0.6, '#f8d2d2', 0.6, 0.12);
    for (const [x, y, s, snow] of [[180, 108, 170, 0.28], [700, 54, 176, 0.31], [1275, 70, 172, 0.3], [470, 142, 150, 0.2], [990, 138, 150, 0.2]])
      ridge(ctx, random, x, y, s, horizon + 100, ['#93a0d8', '#6d78bd', '#b4b6e0'], snow);
    puff(ctx, w * 0.4, horizon + 62, w * 0.6, '#ecd3e4', 0.62, 0.11);
    // Wooded foothills.
    const g = ctx.createLinearGradient(0, horizon + 20, 0, horizon + 150);
    g.addColorStop(0, '#5f86a8');
    g.addColorStop(1, '#9fb6d6');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 7) {
      const hill = horizon + 58 + 16 * Math.sin(x * 0.0075) + 9 * Math.sin(x * 0.021 + 1);
      ctx.lineTo(x, hill);
      ctx.lineTo(x + 3.5, hill - 9 - random() * 11);
    }
    ctx.lineTo(w, h);
    ctx.fill();
    // The sea of clouds under the island, rose above and blue below.
    haze(ctx, (ctx) => {
      const sea = ctx.createLinearGradient(0, horizon + 80, 0, h);
      sea.addColorStop(0, ink('#f3d6e2', 0));
      sea.addColorStop(0.22, ink('#e6cfe6', 0.96));
      sea.addColorStop(0.6, ink('#a9b6e2', 1));
      sea.addColorStop(1, ink('#7f93d0', 1));
      ctx.fillStyle = sea;
      ctx.fillRect(0, horizon + 60, w, h);
      bank(ctx, random, horizon + 118, 19, 92, '#fff3ee', '#d5b6da', 0.62);
      bank(ctx, random, horizon + 200, 16, 118, '#fbe9f2', '#a7aee0', 0.6);
      bank(ctx, random, horizon + 310, 13, 145, '#dbe3fb', '#8498d6', 0.55);
    });
  }
  return texture(ctx);
}

// ---- Drifting clouds near the island ------------------------------------
function cloudTexture() {
  const ctx = canvas(512, 512),
    random = dice(5);
  for (let k = 0; k < 4; k++) {
    const cx = 128 + (k % 2) * 256,
      cy = 128 + (k >> 1) * 256;
    // Cumulus: a level base, a few round towers, blue shade underneath.
    const lumps = Array.from({ length: 13 }, (_, i) => {
      const low = i < 7,
        f = low ? i / 6 - 0.5 : ((i - 6.5) / 6 - 0.5) * 0.62,
        r = low ? 30 + (0.25 - f * f) * 60 + random() * 10 : 36 + (0.1 - f * f) * 120 + random() * 16;
      return [cx + f * 164, cy + 52 - r * (low ? 0.8 : 1.5) - (low ? 0 : random() * 12), r];
    });
    for (const [x, y, r] of lumps) puff(ctx, x, y + r * 0.3, r * 1.1, '#8f8fce', 0.5, 0.8);
    for (const [x, y, r] of lumps) puff(ctx, x - r * 0.12, y - r * 0.12, r * 0.95, '#ffffff', 0.85, 0.88);
  }
  return texture(ctx);
}
const cloudVertex = `
attribute vec3 centre;
attribute vec4 tone;
uniform float time;
varying vec2 vUv;
varying vec4 vTone;
void main() {
  vec4 w = modelMatrix * vec4(centre, 1.0);
  w.x += 1.3 * sin(time * 0.07 + centre.x * 0.4 + centre.z);
  w.y += 0.22 * sin(time * 0.21 + centre.x);
  vec4 p = viewMatrix * w;
  p.xy += position.xy;
  vUv = uv;
  vTone = tone;
  gl_Position = projectionMatrix * p;
}`;
const cloudFragment = `
uniform sampler2D map;
uniform vec3 dusk;
varying vec2 vUv;
varying vec4 vTone;
void main() {
  vec4 c = texture2D(map, vUv);
  gl_FragColor = vec4(c.rgb * vTone.rgb * dusk, c.a * vTone.a);
}`;
const cache = new Map();
function kept(key, make) {
  if (!cache.has(key)) cache.set(key, share(make()));
  return cache.get(key);
}
export function clouds(g, rows, tones) {
  const pos = [],
    uv = [],
    centre = [],
    tone = [],
    index = [];
  rows.forEach(([x, y, z, size, k = 0, a = 1], i) => {
    const c = rgb(tones[i % tones.length]);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      pos.push((u - 0.5) * size, (v - 0.5) * size * 0.8, 0);
      uv.push(((k % 2) + u) / 2, ((k >> 1) + v) / 2);
      centre.push(x, y, z);
      tone.push(...c, a);
    }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const geo = new T.BufferGeometry();
  geo.setIndex(index);
  for (const [name, data, n] of [['position', pos, 3], ['uv', uv, 2], ['centre', centre, 3], ['tone', tone, 4]])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, n));
  const mesh = new T.Mesh(
    geo,
    kept(
      'cloud',
      () =>
        new T.ShaderMaterial({
          vertexShader: cloudVertex,
          fragmentShader: cloudFragment,
          uniforms: { time: clock, dusk, map: { value: kept('cloudMap', cloudTexture) } },
          transparent: true,
          depthWrite: false,
        }),
    ),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  g.add(mesh);
  return mesh;
}

// ---- The backdrop rig ---------------------------------------------------
export function backdrop(camera, space) {
  const rig = group(camera, 0, 0, -222);
  const quad = (key, make, order, floor = 0) => {
    const m = new T.Mesh(sheet(floor), kept(key, () => picture(make())));
    // Both landscapes hang at the same depth. Each keeps a fixed place in the
    // order, or rounding decides anew every frame which one covers the other.
    m.renderOrder = order + (space ? 0.5 : 0);
    m.frustumCulled = false;
    rig.add(m);
    return m;
  };
  const large = space && quad('rose', () => celestial('rose'), -8),
    small = quad(space ? 'aqua' : 'sun', () => celestial(space ? 'aqua' : 'sun'), -8),
    land = quad(space ? 'dunes' : 'peaks', () => panoramaTexture(space), -7, 0.5),
    pictures = [...rig.children];
  // The last light behind the ridges. It is there only while the sun sets.
  let ember = null;
  // `shown` runs from 0 to 1 as this world comes into view.
  const place = (width, height, yaw, shown, pitch) => {
    // The arriving landscape is solid well before the leaving one has gone, so
    // the crossfade never thins out to bare sky and nothing pops at the ends.
    const f = clamp(shown / 0.7, 0, 1),
      opacity = f * f * (3 - 2 * f);
    rig.visible = opacity > 0;
    if (!rig.visible) return;
    for (const m of pictures) m.material.opacity = opacity;
    const aspect = width / height,
      u = height / 10,
      near = Math.min(1, aspect * 1.16) * u;
    // Low views see more sky, high views more of the cloud sea.
    const tilt = (pitch - 0.504) * 3.4 * u;
    // The rose planet keeps its place on the left, the sun and the small
    // planet on the right, at any window shape.
    if (large) {
      large.scale.set(4.9 * near, 3.8 * near, 1);
      large.position.set(-(aspect < 1 ? 2.75 : 3.7) * aspect * u - yaw * 0.34 * u, 3.32 * u + tilt * 0.2, -4);
    }
    const s = (space ? 2.55 : 6.1) * near;
    small.scale.set(s, s, 1);
    // In the evening the sun goes down behind the peaks. The planet stays.
    const { evening, night } = today;
    small.position.set((3.16 * aspect - yaw * 0.27) * u, (space ? 3.1 : 3.3 - 2.9 * evening) * u + tilt * 0.2, -4);
    if (evening && !ember) {
      ember = glow(rig, space ? '#ff5d94' : '#ff7437', 0, 0, -6, 1);
      ember.renderOrder = land.renderOrder - 1.6;
      ember.frustumCulled = false;
    }
    if (ember) {
      ember.visible = evening > 0 && night < 1;
      ember.material.opacity = opacity * evening * (1 - night) * (space ? 0.62 : 0.8);
      ember.scale.set(Math.max(width * 1.5, 13 * u), 8.6 * u, 1);
      ember.position.set(space ? -0.6 * u : small.position.x * 0.8, 1.5 * u + tilt, -6);
    }
    const tall = 10 * u,
      wide = Math.max((tall * panorama.width) / panorama.height, width * 1.16 + 1.7 * u);
    land.scale.set(wide, tall, 1);
    land.position.set(-yaw * 0.83 * u, 1.35 * u - tall * (0.5 - panorama.horizon / panorama.height) + tilt, 0);
  };
  return { place, maps: pictures.map((m) => m.material.uniforms.map.value) };
}
