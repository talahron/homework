// Standalone, synthetic review only. Neither live progress nor credentials are imported.
import { change, validateGifts } from '../../public/game/gift-rules.js';
import { renderWorld } from '../../public/worlds-two.js';
import { VISUAL_STAGE_CAP } from '../../public/progression.js';
import { children, subjects } from '../../public/game/catalog.js';
import { createGame } from '../../public/game/play.js';
import { $ } from '../../public/game/controls.js';
import { face } from './faces.mjs';

// Only this synthetic file uses a local gift collection. The real game
// reads both children from the authenticated Worker and stores gifts in D1.
const demoKey = 'two-islands.demo.gifts.v1';
let demoGifts = [];
function loadGifts() {
  try {
    const saved = localStorage.getItem(demoKey);
    if (saved) demoGifts = validateGifts(JSON.parse(saved));
  } catch {}
  return demoGifts;
}
async function demoGift(cmd) {
  const rows = loadGifts();
  const { gift, error } = change(rows, data.player, data.islands[data.player], cmd);
  if (!gift) return { error, gifts: rows };
  demoGifts = [...rows.filter((g) => g.id !== gift.id), gift];
  try {
    localStorage.setItem(demoKey, JSON.stringify(demoGifts));
  } catch {}
  return { gifts: demoGifts };
}
// Opens with everything unlocked. ?stage=10 opens the first chapter's last stage.
const start = Number(new URLSearchParams(location.search).get('stage') ?? VISUAL_STAGE_CAP);
const full = () => ({ math: start, english: start, reading: start });
const data = { player: 'advanced', islands: { beginner: full(), advanced: full() } };
const titles = ['חשבון', 'אנגלית', 'שפה'];
const drawer = document.createElement('aside');
drawer.className = 'panel';
drawer.hidden = true;
drawer.innerHTML = `
  <div class="reviewLine"><b>הדגמה בלבד</b><button id="close" aria-label="סגירה">×</button></div>
  <div class="reviewLine">${Object.keys(children)
    .map((k) => '<button id="' + k + '">' + children[k] + '</button>')
    .join('')}</div>
  ${subjects.map((k, i) => '<label>' + titles[i] + '<input type="range" min="0" max="' + VISUAL_STAGE_CAP + '" step="1" id="' + k + '"><output for="' + k + '"></output></label>').join('')}
  <div class="reviewLine">
    <button id="zero">התחלה</button><button id="mixed" dir="ltr">2 / 7 / 0</button><button id="ten">10</button>
  </div>
  <div class="reviewLine">
    <button id="eleven">11</button><button id="twelve">12</button><button id="sixteen">16</button><button id="twenty">20</button>
  </div>
  <button id="compare" aria-pressed="false">השוואה למקור</button>
  <div id="source" hidden></div>`;
const toggle = document.createElement('button');
toggle.id = 'review';
toggle.textContent = 'הדגמה · שלבים';
toggle.setAttribute('aria-expanded', 'false');
$('ui').append(drawer, toggle);

let game;
function sync() {
  const levels = data.islands[data.player];
  for (const key of Object.keys(children)) $(key).setAttribute('aria-pressed', String(key === data.player));
  for (const key of subjects) {
    $(key).value = levels[key];
    $(key).nextElementSibling.textContent = levels[key];
  }
  $('source').innerHTML = renderWorld(data.player, levels);
}
function redraw() {
  game.reset({ ...data, gifts: loadGifts() });
  sync();
}
function panel(open) {
  toggle.setAttribute('aria-expanded', String(open));
  drawer.hidden = !open;
  if (open) sync();
}
$('review').onclick = () => panel(drawer.hidden);
$('close').onclick = () => panel(false);
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') panel(false);
});
$('travel').addEventListener('click', () => panel(false));
for (const key of subjects) {
  $(key).oninput = () => {
    $(key).nextElementSibling.textContent = $(key).value;
  };
  $(key).onchange = () => {
    data.islands[data.player] = Object.fromEntries(subjects.map((s) => [s, Number($(s).value)]));
    redraw();
  };
}
for (const child of Object.keys(children))
  $(child).onclick = () => {
    data.player = child;
    redraw();
  };
for (const [id, value] of [
  ['zero', [0, 0, 0]],
  ['mixed', [2, 7, 0]],
  ['ten', [10, 10, 10]],
  ['eleven', [11, 11, 11]],
  ['twelve', [12, 12, 12]],
  ['sixteen', [16, 16, 16]],
  ['twenty', [20, 20, 20]],
]) {
  $(id).onclick = () => {
    data.islands[data.player] = Object.fromEntries(subjects.map((s, i) => [s, value[i]]));
    redraw();
  };
}
$('compare').onclick = () => {
  $('source').hidden = !$('source').hidden;
  $('compare').setAttribute('aria-pressed', String(!$('source').hidden));
};
try {
  // The one file has no pictures beside it, but it holds the drawings.
  game = createGame(demoGift, (name) => 'data:image/svg+xml,' + encodeURIComponent(face(name)));
  game.set({ ...data, gifts: loadGifts() });
  window.addEventListener('storage', (event) => {
    if (event.key === demoKey) game.setGifts(loadGifts());
  });
  sync();
  $('state').hidden = true;
} catch {
  $('state').querySelector('p').textContent = 'פתחי את קובץ ההדגמה בדפדפן עם תמיכה ב־WebGL';
}
