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
  if (kind === 'phoenix') return n < 15 ? [0, [-63, -72, -84][n - 12], [36, 37, 39][n - 12]] : [0, [-82, -85, -108, -113, -115, -118][n - 15] - 10 - 4 * grown, 33 + 5 * grown];
  return n < 15 ? [0, [-60, -70, -78][n - 12], [44, 45, 46][n - 12]] : [0, (n > 16 ? -91 : -76) - 9 - 3 * grown, 32 + 4 * grown];
}

/** One face as a picture of its own: `dragon`, `cat`, `phoenix-12` … `rabbit-20`. */
export function face(name) {
  const { n1, rad, R, defs, creature } = kit,
    [kind, stage] = name.split('-'),
    n = Number(stage),
    space = kind === 'cat' || kind === 'rabbit',
    [x, y, r] = frame(kind, n),
    // The great glow behind a grown companion would only dull the background.
    art = ({ phoenix, rabbit }[kind]?.(n, '') ?? creature(space, CHAPTER_ONE_STAGES, '')).replace(/<circle [^>]*url\(#halo\)[^>]*>/g, ''),
    // Of the colours that the whole world shares, only those she wears.
    worn = defs('', space).match(/<(linear|radial)Gradient .*?<\/\1Gradient>/g).filter((g) => art.includes('url(#' + /id="(.*?)"/.exec(g)[1] + ')')),
    paper = rad('paper', '', space ? ['#8f83e0', '#3d3387'] : ['#a9cdf0', '#4a76ba'], 0.5, 0.42, 0.62),
    box = [x - r, y - r, 2 * r, 2 * r].map(n1);
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + box.join(' ') + '" stroke-linecap="round" stroke-linejoin="round"><defs>' +
    paper + worn.join('') + '</defs>' + R(...box, 'url(#paper)') + art + '</svg>\n'
  );
}

if (import.meta.main) {
  const { mkdirSync, writeFileSync } = await import('node:fs'),
    folder = new URL('../../public/game/faces/', import.meta.url);
  mkdirSync(folder, { recursive: true });
  for (const name of names) writeFileSync(new URL(name + '.svg', folder), face(name));
}
