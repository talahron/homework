// Standalone, synthetic review only. Neither live progress nor credentials are imported.
import { change, validateGifts } from '../../public/game/gift-rules.js';
import { renderWorld } from '../../public/worlds-two.js';
import { FIRST_ABILITY, SHARED_STAGE_CAP, sharedStage, visualStages } from '../../public/progression.js';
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
const start = Number(new URLSearchParams(location.search).get('stage') ?? SHARED_STAGE_CAP);
const full = () => ({ math: start, english: start, reading: start });
// What each of them has earned. A world grows up to 20, and from 21 on the
// lowest of the three teaches her companions an ability at every stage.
const earned = { beginner: full(), advanced: full() };
const data = {
  player: 'advanced',
  get islands() {
    return { beginner: visualStages(earned.beginner), advanced: visualStages(earned.advanced) };
  },
};
const titles = ['חשבון', 'אנגלית', 'שפה'];
const drawer = document.createElement('aside');
drawer.className = 'panel';
drawer.hidden = true;
drawer.innerHTML = `
  <div class="reviewLine"><b>הדגמה בלבד</b><button id="close" aria-label="סגירה">×</button></div>
  <div class="reviewLine">${Object.keys(children)
    .map((k) => '<button id="' + k + '">' + children[k] + '</button>')
    .join('')}</div>
  ${subjects.map((k, i) => '<label>' + titles[i] + '<input type="range" min="0" max="' + SHARED_STAGE_CAP + '" step="1" id="' + k + '"><output for="' + k + '"></output></label>').join('')}
  <div class="reviewLine">
    <button id="zero">התחלה</button><button id="mixed" dir="ltr">2 / 7 / 0</button><button id="ten">10</button>
  </div>
  <div class="reviewLine">
    <button id="eleven">11</button><button id="twelve">12</button><button id="sixteen">16</button><button id="twenty">20</button>
  </div>
  <div class="reviewLine">
    <button id="spell1">21</button><button id="spell2">22</button><button id="spell10">30</button><button id="spell20">40</button>
  </div>
  <p id="shared"></p>
  <button id="compare" aria-pressed="false">השוואה למקור</button>
  <div id="source" hidden></div>`;
const toggle = document.createElement('button');
toggle.id = 'review';
toggle.textContent = 'הדגמה · שלבים';
toggle.setAttribute('aria-expanded', 'false');
$('ui').append(drawer, toggle);

let game;
function sync() {
  const levels = earned[data.player],
    spells = Math.max(0, sharedStage(levels) - FIRST_ABILITY + 1);
  for (const key of Object.keys(children)) $(key).setAttribute('aria-pressed', String(key === data.player));
  for (const key of subjects) {
    $(key).value = levels[key];
    $(key).nextElementSibling.textContent = levels[key];
  }
  $('shared').textContent = 'קסמים: ' + spells + ' מתוך ' + (SHARED_STAGE_CAP - FIRST_ABILITY + 1) + ' (לפי המקצוע הנמוך: ' + sharedStage(levels) + ')';
  $('source').innerHTML = renderWorld(data.player, data.islands[data.player]);
}
function redraw() {
  game.reset({ ...data, gifts: loadGifts() });
  game.setShared(sharedStage(earned[data.player]));
  sync();
}
// Beyond the last picture nothing is built again: she only learns.
function earn(levels) {
  const before = JSON.stringify(data.islands[data.player]);
  earned[data.player] = levels;
  if (JSON.stringify(data.islands[data.player]) !== before) return redraw();
  game.setShared(sharedStage(levels));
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
  $(key).onchange = () => earn(Object.fromEntries(subjects.map((s) => [s, Number($(s).value)])));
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
  ['spell1', [21, 21, 21]],
  ['spell2', [22, 22, 22]],
  ['spell10', [30, 30, 30]],
  ['spell20', [40, 40, 40]],
])
  $(id).onclick = () => earn(Object.fromEntries(subjects.map((s, i) => [s, value[i]])));
$('compare').onclick = () => {
  $('source').hidden = !$('source').hidden;
  $('compare').setAttribute('aria-pressed', String(!$('source').hidden));
};
try {
  // The one file has no pictures beside it, but it holds the drawings.
  game = createGame(demoGift, (name) => 'data:image/svg+xml,' + encodeURIComponent(face(name)));
  game.set({ ...data, gifts: loadGifts() });
  game.setShared(sharedStage(earned[data.player]));
  window.addEventListener('storage', (event) => {
    if (event.key === demoKey) game.setGifts(loadGifts());
  });
  sync();
  $('state').hidden = true;
} catch {
  $('state').querySelector('p').textContent = 'פתחי את קובץ ההדגמה בדפדפן עם תמיכה ב־WebGL';
}
