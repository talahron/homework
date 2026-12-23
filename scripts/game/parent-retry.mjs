// Parent command retries through the real parent page in Chromium: the server
// commits but the reply is lost, then the page is reloaded and the button is
// pressed again. Synthetic keys, in-memory database, loopback only.
//
//   CHROMIUM=/path/to/chromium node scripts/game/parent-retry.mjs [outDir]
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
import { chromium } from 'playwright-core';
import { createLocalServer } from '../../local.mjs';

const out = resolve(process.argv[2] || 'review');
mkdirSync(out, { recursive: true });
const roles = ['beginner', 'advanced', 'parent'];
const tokens = Object.fromEntries(roles.map((r) => [r, randomBytes(32).toString('hex')]));
const keys = Object.fromEntries(roles.map((r) => [createHash('sha256').update(tokens[r]).digest('hex'), r]));
const db = new DatabaseSync(':memory:');
const server = createLocalServer(db, keys);
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || 'chromium',
  args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
});
const errors = [];
const manual = (student, subject) =>
  db.prepare('SELECT COALESCE(SUM(count),0) n FROM world_manual_progress WHERE student=? AND subject=?').get(student, subject).n;
const versions = (student) =>
  db.prepare('SELECT COUNT(*) n, COALESCE(MAX(version),0) v FROM daily WHERE student=?').get(student);
const pending = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('parent-commands') || '{}'));
// Stored commands that would still be sent again (not yet known to be saved).
const unsent = async (page) => Object.values(await pending(page)).filter((e) => !e.saved);
const plus = (page, student, subject) =>
  page.locator(`button.manual-progress[data-student=${student}][data-subject=${subject}]`);
const message = (page) => page.locator('[role=status]').first().textContent();
// The request reaches the server and commits; the browser never sees the reply.
const loseReply = (page, path) =>
  page.route(
    '**/api/' + path,
    async (route) => {
      await route.fetch();
      await route.abort('connectionreset');
    },
    { times: 1 },
  );
// The request never reaches the server.
const dropRequest = (page, path) => page.route('**/api/' + path, (route) => route.abort('connectionreset'), { times: 1 });
// Press a +1 or +5 button and wait until its request ended (reply or failure)
// and the dashboard refresh that follows has been answered.
async function press(page, locator, path = '/manual-progress') {
  const ended = page.waitForEvent('requestfinished', { predicate: (r) => r.url().endsWith(path) })
    .then(() => 'ok');
  const failed = page.waitForEvent('requestfailed', { predicate: (r) => r.url().endsWith(path) })
    .then(() => 'lost');
  const refreshed = page.waitForResponse((r) => r.url().endsWith('/api/parent'));
  await locator.click();
  await Promise.race([ended, failed]);
  await refreshed;
  await page.waitForFunction(() => [...document.querySelectorAll('.manual-progress')].every((b) => !b.disabled));
}
async function open(page) {
  await page.goto(origin + '/?view=results#key=' + tokens.parent);
  await page.waitForSelector('.progress-table');
}
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', (e) => errors.push(e.message));
  const dialogs = [];
  let answer = false;
  page.on('dialog', async (d) => {
    dialogs.push(d.message());
    await (answer ? d.accept() : d.dismiss());
  });
  await open(page);

  // 1. Manual +1: committed, reply lost, page reloaded, pressed again.
  await loseReply(page, 'parent/manual-progress');
  await press(page, plus(page, 'beginner', 'math'));
  assert.equal(manual('beginner', 'math'), 1);
  await page.reload();
  await page.waitForSelector('.progress-table');
  assert.match(await message(page), /נשמרה/);
  assert.deepEqual(await unsent(page), [], 'reconciled with the server, nothing left to replay');
  answer = false;
  await plus(page, 'beginner', 'math').click();
  assert.equal(dialogs.length, 1, 'the next press asks before a second award');
  await page.waitForTimeout(300);
  assert.equal(manual('beginner', 'math'), 1, 'a dismissed retry awards nothing');
  // A deliberate second award after confirming.
  answer = true;
  await press(page, plus(page, 'beginner', 'math'));
  assert.equal(manual('beginner', 'math'), 2);
  console.log('Manual +1: lost reply → reload → retry stays 1, deliberate second press → 2: passed');

  // 2. Manual +1 retried without a reload reuses the same command ID.
  await loseReply(page, 'parent/manual-progress');
  const sent = [];
  const listen = (req) => req.url().endsWith('/manual-progress') && sent.push(req.postDataJSON().commandId);
  page.on('request', listen);
  await press(page, plus(page, 'advanced', 'english'));
  answer = false;
  // The dashboard reload after the failure already found the command saved.
  await plus(page, 'advanced', 'english').click();
  assert.equal(manual('advanced', 'english'), 1);
  page.off('request', listen);
  assert.equal(sent.length, 1);

  // 3. The request never arrived: the stored command is retried with the same
  // ID and original parameters after a reload, once.
  await dropRequest(page, 'parent/manual-progress');
  await press(page, plus(page, 'advanced', 'reading'));
  const stored = await unsent(page);
  assert.equal(stored.length, 1);
  await page.reload();
  await page.waitForSelector('.progress-table');
  assert.match(await message(page), /עדיין לא אושרה/);
  const retried = [];
  page.on('request', (req) => req.url().endsWith('/manual-progress') && retried.push(req.postDataJSON().commandId));
  await press(page, plus(page, 'advanced', 'reading'));
  assert.deepEqual(retried, [stored[0].id]);
  assert.equal(manual('advanced', 'reading'), 1);
  assert.deepEqual(await unsent(page), []);
  console.log('Manual +1: unsent command retried once with its original ID: passed');

  // 4. New set: committed, reply lost, page reloaded, pressed again.
  answer = true;
  await loseReply(page, 'new-set');
  const setRefresh = page.waitForResponse((r) => r.url().endsWith('/api/parent'));
  await page.getByRole('button', { name: 'סט חדש לשקד' }).click();
  await setRefresh;
  assert.deepEqual({ ...versions('advanced') }, { n: 1, v: 1 });
  await page.reload();
  await page.waitForSelector('.progress-table');
  assert.match(await message(page), /נשמרה/);
  answer = false;
  dialogs.length = 0;
  await page.getByRole('button', { name: 'סט חדש לשקד' }).click();
  assert.match(dialogs[0], /כבר נוצר/);
  await page.waitForTimeout(300);
  assert.deepEqual({ ...versions('advanced') }, { n: 1, v: 1 }, 'no second set');
  // A deliberate second set.
  answer = true;
  await page.getByRole('button', { name: 'סט חדש לשקד' }).click();
  await page.waitForFunction(() => /הסט התחלף/.test(document.querySelector('[role=status]').textContent));
  assert.equal(versions('advanced').v, 2);
  console.log('New set: lost reply → reload → retry stays version 1, deliberate second → 2: passed');

  // 5. An unanswered command from an earlier day is dropped, never replayed.
  await dropRequest(page, 'parent/manual-progress');
  await press(page, plus(page, 'beginner', 'english'));
  await page.evaluate(() => {
    const all = JSON.parse(localStorage.getItem('parent-commands'));
    for (const entry of Object.values(all)) if (!entry.saved) entry.day = '2020-01-01';
    localStorage.setItem('parent-commands', JSON.stringify(all));
  });
  const replays = [];
  page.on('request', (req) => req.url().endsWith('/manual-progress') && replays.push(req.url()));
  await page.reload();
  await page.waitForSelector('.progress-table');
  assert.match((await message(page)) + ' ' + (await page.evaluate(() => document.body.innerText)), /מיום אחר|נשמרה/);
  assert.deepEqual(await unsent(page), []);
  await page.waitForTimeout(500);
  assert.deepEqual(replays, []);
  assert.equal(manual('beginner', 'english'), 0);
  console.log('Expired command from another day dropped without replay: passed');

  // 6. Two deliberate presses are two awards.
  answer = true;
  for (let i = 0; i < 2; i++) {
    await press(page, plus(page, 'advanced', 'math'));
  }
  assert.equal(manual('advanced', 'math'), 2);
  console.log('Two deliberate awards: passed');

  // 7. Storage that reads but refuses writes (quota exceeded): the command
  // stays in memory, the retry asks first and nothing is awarded twice.
  // (Reproduced by Dot: before the fix the count went 1 → 2 with two IDs.)
  const full = await browser.newPage({ viewport: { width: 390, height: 844 } });
  full.on('pageerror', (e) => errors.push(e.message));
  const asked = [];
  full.on('dialog', async (d) => {
    asked.push(d.message());
    await d.dismiss();
  });
  await full.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'parent-commands') throw new DOMException('full', 'QuotaExceededError');
      return setItem.call(this, key, value);
    };
  });
  await open(full);
  const ids = [];
  full.on('request', (req) => req.url().endsWith('/manual-progress') && ids.push(req.postDataJSON().commandId));
  await loseReply(full, 'parent/manual-progress');
  await press(full, plus(full, 'beginner', 'reading'));
  assert.equal(manual('beginner', 'reading'), 1);
  assert.match(await message(full), /לא שומר/);
  await plus(full, 'beginner', 'reading').click();
  await full.waitForTimeout(300);
  assert.equal(asked.length, 1, 'the retry asks before a second award');
  assert.equal(manual('beginner', 'reading'), 1);
  assert.equal(ids.length, 1);
  await full.close();
  console.log('Storage refusing writes: command kept in memory, no second award: passed');
  // 8. Save settings in the real parent form and issue a new set on the
  // same date. The currently open child view adopts it on the next poll.
  const childPage = await browser.newPage({ viewport: { width: 360, height: 740 } });
  childPage.on('pageerror', (e) => errors.push(e.message));
  await childPage.goto(origin + '/#key=' + tokens.beginner);
  await childPage.waitForSelector('input[aria-label="תשובה לתרגיל 1"]');
  const originalCount = await childPage.locator('input[type=number]').count();
  const settings = page.locator('details').filter({ has: page.getByText('הגדרות תרגול: יובל', { exact: true }) });
  await settings.locator('summary').click();
  await settings.getByLabel('מספר תרגילים', { exact: true }).fill('7');
  await settings.getByLabel('מספר תמונות באנגלית', { exact: true }).fill('6');
  await settings.locator('label').filter({ hasText: /^רמת הבנת הנקרא/ }).locator('select').selectOption('hard');
  const saveSettings = page.waitForResponse((r) => r.url().endsWith('/api/parent/practice'));
  await settings.getByRole('button', { name: 'שמירת הגדרות' }).click();
  assert((await saveSettings).ok());
  await settings.getByText('נשמר. לחצו על סט חדש כדי להחיל עכשיו, או המתינו למחר.', { exact: true }).waitFor();
  assert.equal(await childPage.locator('input[type=number]').count(), originalCount);
  answer = true;
  const issueSet = page.waitForResponse((r) => r.url().endsWith('/api/new-set'));
  await page.getByRole('button', { name: 'סט חדש ליובל' }).click();
  assert((await issueSet).ok());
  await childPage.bringToFront();
  // The child stays open: a normal online/visibility refresh is not needed.
  await childPage.waitForFunction(() => document.querySelectorAll('input[type=number]').length === 7, undefined, { timeout: 35000 });
  assert.equal(await childPage.locator('.english-picture-button').count(), 6);
  await childPage.close();
  console.log('Saved parent settings take effect after issuing a new set on the same day: passed');

  // 9. Five minutes of game time are given once, whatever happens to the reply,
  // and they change no learning progress.
  const path = '/game-time',
    bonus = (student) => db.prepare('SELECT bonus n FROM game_time WHERE student=?').get(student).n,
    five = (student) => page.locator('.game-light[data-student=' + student + '] button'),
    shown = (student) => page.textContent('.game-light[data-student=' + student + '] b'),
    // Every table except the two of the game time.
    tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT IN ('game_time','game_bonus')").all(),
    learned = () => JSON.stringify(tables.map(({ name }) => db.prepare('SELECT * FROM ' + name).all())),
    before = learned();
  await page.bringToFront();
  await page.reload();
  await page.waitForSelector('.game-light');
  dialogs.length = 0;
  answer = false;
  await five('beginner').click();
  assert.equal(dialogs.length, 1, 'it asks first');
  assert.match(dialogs[0], /ליובל 5 דקות משחק/);
  await page.waitForTimeout(300);
  assert.deepEqual([bonus('beginner'), await shown('beginner')], [0, '0'], 'a dismissed question gives nothing');
  answer = true;
  await loseReply(page, 'parent/game-time');
  await press(page, five('beginner'), path);
  assert.deepEqual([bonus('beginner'), await shown('beginner')], [1, '5']);
  await page.reload();
  await page.waitForSelector('.game-light.lit');
  assert.deepEqual(await unsent(page), []);
  dialogs.length = 0;
  answer = false;
  await five('beginner').click();
  assert.match(dialogs[0], /כבר נשמרו/);
  await page.waitForTimeout(300);
  assert.equal(bonus('beginner'), 1);
  answer = true;
  await press(page, five('beginner'), path);
  assert.deepEqual([bonus('beginner'), await shown('beginner')], [2, '10']);
  // Never arrived: sent again once, as the same command. She has five minutes
  // already, from the credits in all three subjects above.
  await dropRequest(page, 'parent/game-time');
  await press(page, five('advanced'), path);
  assert.deepEqual([bonus('advanced'), await shown('advanced')], [0, '5']);
  const [waiting] = await unsent(page),
    again = [];
  await page.reload();
  await page.waitForSelector('.game-light');
  page.on('request', (req) => req.url().endsWith(path) && again.push(req.postDataJSON()));
  await press(page, five('advanced'), path);
  assert.deepEqual(again, [{ student: 'advanced', commandId: waiting.id }]);
  assert.deepEqual([bonus('advanced'), await shown('advanced')], [1, '10']);
  assert.equal(learned(), before);
  console.log('Five minutes more: lost reply, lost request and a second press passed, learning untouched');
  assert.deepEqual(errors, []);
  console.log('Parent retry checks passed');
} catch (error) {
  for (const page of browser.contexts().flatMap((c) => c.pages()))
    await page.screenshot({ path: out + '/parent-retry-failure.png' }).catch(() => {});
  throw error;
} finally {
  await browser.close();
  server.close();
}
