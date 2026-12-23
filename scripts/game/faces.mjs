// The small pictures on the two buttons that switch companions. They are the
// drawings of the homework page (public/worlds*.js), cut out around the face and
// saved once for every stage, so the game shows a ready picture and makes none.
//   node scripts/game/faces.mjs      writes public/game/faces/*.svg
// companions.test.mjs fails when a drawing was changed and this was not run.
import { renderWorld } from '../../public/worlds.js';
import { friends } from '../../public/worlds-two-friends.js';
import { CHAPTER_ONE_STAGES, VISUAL_STAGE_CAP } from '../../public/progression.js';

let kit;
renderWorld('advanced', {}, (tools) => void (kit = tools));
const { phoenix, rabbit } = friends(kit, (id, art) => art);

// Two companions can be played from the day the second one hatches. By then the
// first one is grown up, so she needs one picture only.
const first = CHAPTER_ONE_STAGES + 2,
  stages = Array.from({ length: VISUAL_STAGE_CAP - first + 1 }, (_, i) => first + i);
export const names = ['dragon', 'cat', ...['phoenix', 'rabbit'].flatMap((kind) => stages.map((n) => kind + '-' + n))];

// The middle of the circle and its radius, in the units of each drawing. Crest
// and ears get more room as they grow.
function frame(kind, n) {
  if (kind === 'dragon') return [372, 145, 51];
  if (kind === 'cat') return [404, 183, 42];
  const grown = (n - 15) / 5;
  if (kind === 'phoenix') return n < 15 ? [0, [-67, -78, -92][n - 12], [38, 40, 42][n - 12]] : [0, [-85, -94, -108, -114, -117, -121][n - 15] - 10 - 3 * grown, 33 + 3 * grown];
  return n < 15 ? [0, [-60, -70, -78][n - 12], [44, 45, 46][n - 12]] : [0, (n > 16 ? -91 : -76) - 9 - 3 * grown, 32 + 4 * grown];
}

// Wings, train and feet lie outside the circle. Every shape that cannot be seen
// is left out, so that a button loads a few kilobytes and not a whole drawing.
const numbers = (text) => (text.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number),
  multiply = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
function turned(tag) {
  let m = [1, 0, 0, 1, 0, 0];
  for (const [, name, list] of (/ transform="([^"]*)"/.exec(tag)?.[1] ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [x, y, z = 0] = numbers(list),
      a = (x * Math.PI) / 180;
    if (name === 'translate') m = multiply(m, [1, 0, 0, 1, x, y ?? 0]);
    else if (name === 'scale') m = multiply(m, [x, 0, 0, y ?? x, 0, 0]);
    else if (name === 'rotate') m = [[1, 0, 0, 1, y ?? 0, z], [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0], [1, 0, 0, 1, -(y ?? 0), -z]].reduce(multiply, m);
    else throw new Error('unknown turn ' + name);
  }
  return m;
}
// The corners of a box round every point and handle of a shape.
function corners(tag) {
  const value = (name) => Number(new RegExp(' ' + name + '="([^"]*)"').exec(tag)?.[1] ?? 0),
    path = / d="([^"]*)"/.exec(tag)?.[1],
    xs = [],
    ys = [];
  let x = 0,
    y = 0;
  if (path)
    for (const [, command, list] of path.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
      const v = numbers(list),
        kind = command.toLowerCase(),
        near = command === kind;
      if (!'mlcqstzhva'.includes(kind)) throw new Error('unknown stroke ' + command);
      const step = { c: 3, q: 2, s: 2 }[kind] ?? 1;
      if (kind === 'h' || kind === 'v')
        for (const k of v) {
          if (kind === 'h') x = near ? x + k : k;
          else y = near ? y + k : k;
          xs.push(x), ys.push(y);
        }
      else if (kind === 'a')
        // No point of an arc is farther from its end than two radii.
        for (let i = 0; i < v.length; i += 7) {
          const far = 2 * Math.max(v[i], v[i + 1]);
          x = v[i + 5] + (near ? x : 0);
          y = v[i + 6] + (near ? y : 0);
          xs.push(x - far, x + far), ys.push(y - far, y + far);
        }
      else
        for (let i = 0; i < v.length; i += 2 * step) {
          const from = near ? [x, y] : [0, 0];
          for (let k = 0; k < step; k++) {
            x = from[0] + v[i + 2 * k];
            y = from[1] + v[i + 2 * k + 1];
            xs.push(x), ys.push(y);
          }
        }
    }
  else if (tag.startsWith('<rect')) xs.push(value('x'), value('x') + value('width')), ys.push(value('y'), value('y') + value('height'));
  else {
    const [rx, ry] = [value('rx') || value('r'), value('ry') || value('r')];
    xs.push(value('cx') - rx, value('cx') + rx), ys.push(value('cy') - ry, value('cy') + ry);
  }
  const rim = value('stroke-width') || 1;
  return [Math.min(...xs) - rim, Math.max(...xs) + rim].flatMap((a) => [Math.min(...ys) - rim, Math.max(...ys) + rim].map((b) => [a, b]));
}
function trim(art, [cx, cy, r]) {
  const out = [],
    turns = [[1, 0, 0, 1, 0, 0]],
    open = [];
  for (const tag of art.split(/(?=<)/)) {
    if (/^<g[ >]/.test(tag)) {
      turns.push(multiply(turns.at(-1), turned(tag)));
      open.push(out.push(tag));
    } else if (tag.startsWith('</g')) {
      turns.pop();
      if (open.pop() === out.length) out.pop();
      else out.push(tag);
    } else if (/^<(path|circle|ellipse|rect)/.test(tag)) {
      const [a, b, c, d, e, f] = multiply(turns.at(-1), turned(tag)),
        box = corners(tag).map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]),
        // How far the nearest point of the box is from the middle.
        away = [cx, cy].map((middle, k) => Math.max(Math.min(...box.map((p) => p[k])) - middle, middle - Math.max(...box.map((p) => p[k])), 0));
      if (Math.hypot(...away) < r) out.push(tag);
    } else out.push(tag);
  }
  return out.join('');
}

/** One face as a picture of its own: `dragon`, `cat`, `phoenix-12` … `rabbit-20`. */
export function face(name) {
  const { n1, rad, R, defs, creature } = kit,
    [kind, stage] = name.split('-'),
    n = Number(stage),
    space = kind === 'cat' || kind === 'rabbit',
    [x, y, r] = frame(kind, n),
    // The great glow behind a grown companion would only dull the background.
    whole = ({ phoenix, rabbit }[kind]?.(n, '') ?? creature(space, CHAPTER_ONE_STAGES, '')).replace(/<circle [^>]*url\(#halo\)[^>]*>/g, ''),
    shades = /<(linear|radial)Gradient .*?<\/\1Gradient>/g,
    seen = trim(whole.replace(/<defs>.*?<\/defs>/g, ''), [x, y, r]),
    // Of all the colours, her own and the shared ones, only those she wears.
    worn = [...defs('', space).matchAll(shades), ...whole.matchAll(shades)].map(([g]) => g).filter((g) => seen.includes('url(#' + /id="(.*?)"/.exec(g)[1] + ')')),
    paper = rad('paper', '', space ? ['#8f83e0', '#3d3387'] : ['#a9cdf0', '#4a76ba'], 0.5, 0.42, 0.62),
    box = [x - r, y - r, 2 * r, 2 * r].map(n1);
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + box.join(' ') + '" stroke-linecap="round" stroke-linejoin="round"><defs>' +
    paper + worn.join('') + '</defs>' + R(...box, 'url(#paper)') + seen + '</svg>\n'
  );
}

if (import.meta.main) {
  const { mkdirSync, writeFileSync } = await import('node:fs'),
    folder = new URL('../../public/game/faces/', import.meta.url);
  mkdirSync(folder, { recursive: true });
  for (const name of names) writeFileSync(new URL(name + '.svg', folder), face(name));
}
