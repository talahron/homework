// The page around both worlds at once: what one sister speaks into her bubble,
// the other one hears. On a phone one world is open at a time, as if each girl
// came when it suits her. server.js stands in for the server.
import { links, names, now, openHouse } from './server.js';

const $ = (id) => document.getElementById(id);
const girls = Object.keys(names),
  sister = { advanced: 'beginner', beginner: 'advanced' },
  narrow = matchMedia('(max-width: 899px)');
let house,
  stage = 12,
  connected = true,
  // Her own voice only when somebody has asked for it, else a small tune.
  voice = 'tune';

// A page that looks again hears at once what the other one has done.
function look(girl) {
  try {
    $(girl + 'Page').contentDocument.dispatchEvent(new Event('visibilitychange'));
  } catch {}
}
function open() {
  for (const girl of girls) {
    const frame = $(girl + 'Page'),
      here = !narrow.matches || girl === document.body.dataset.seen;
    if (here === !!frame.dataset.open) continue;
    if (here) frame.dataset.open = 'yes';
    else delete frame.dataset.open;
    frame.src = here ? './pages/game/index.html#key=' + links[girl] : 'about:blank';
  }
}
function tell(text) {
  const waiting = house.store.prepare('SELECT recipient FROM voice_bubbles').all().map((row) => row.recipient);
  for (const button of document.querySelectorAll('[data-group=seen]')) button.classList.toggle('waits', waiting.includes(button.value));
  $('hint').textContent =
    text ??
    (waiting.length > 1
      ? 'בועה מחכה לכל אחת מהן, ומראה לה את הדרך לתחנה.'
      : waiting.length
        ? 'בועה מחכה ל' + names[waiting[0]] + ', ומראה לה את הדרך לתחנה. אפשר לגעת בבועה.'
        : 'התחנה עומדת ליד הגשר, בשני העולמות. לידה לוחצים ״להפריח״' + (voice === 'own' ? ' ומדברים חמש שניות.' : '. במקום קול מוקלט כאן צליל לדוגמה.'));
}

// A tune that is hummed for five seconds, in place of a voice. It ends with the
// track, as a microphone does.
const tunes = { advanced: [0, 4, 7, 12, 11, 7, 9, 7, 4, 0], beginner: [12, 9, 7, 4, 7, 9, 12, 14, 12, 7] };
function hum({ AudioContext }, girl) {
  const context = new AudioContext(),
    out = context.createMediaStreamDestination(),
    mouth = context.createBiquadFilter(),
    [track] = out.stream.getTracks(),
    stop = track.stop.bind(track);
  mouth.type = 'lowpass';
  mouth.frequency.value = 1500;
  mouth.connect(out);
  tunes[girl].forEach((step, i) => {
    const at = context.currentTime + 0.2 + i * 0.48,
      tone = context.createOscillator(),
      breath = context.createGain();
    tone.type = 'triangle';
    tone.frequency.value = 392 * 2 ** (step / 12);
    breath.gain.setValueAtTime(0, at);
    breath.gain.linearRampToValueAtTime(0.5, at + 0.06);
    breath.gain.linearRampToValueAtTime(0.3, at + 0.3);
    breath.gain.linearRampToValueAtTime(0, at + 0.45);
    tone.connect(breath).connect(mouth);
    tone.start(at);
    tone.stop(at + 0.5);
  });
  track.stop = () => {
    stop();
    context.close();
  };
  return out.stream;
}
// Some places that show this page have no microphone at all, so it is asked for
// here, once, and not in the middle of a bubble.
async function ownVoice() {
  try {
    for (const track of (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks()) track.stop();
    return true;
  } catch {
    return false;
  }
}

window.preview = {
  now,
  confirm: () => true,
  async answer(path, init) {
    await new Promise((ready) => setTimeout(ready, 80));
    if (!connected) throw TypeError('no connection');
    const response = await house.ask(path, init);
    if (response.ok && path.includes('/voice')) {
      const girl = girls.find((name) => init.headers.Authorization === 'Bearer ' + links[name]);
      // An ordinary look at the world would tell the other one too, within
      // twenty seconds. Here it comes when the bubble has crossed the bridge.
      if (init.method === 'POST') setTimeout(look, 8000, sister[girl]);
      if (init.method === 'DELETE') setTimeout(look, 500, sister[girl]);
      tell();
    }
    return response;
  },
  // Before the first script of a page.
  enter(page) {
    const girl = girls.find((name) => page.location.hash.includes(links[name])),
      ears = { getUserMedia: async (wish) => (voice === 'tune' ? hum(page, girl) : navigator.mediaDevices.getUserMedia(wish)) };
    Object.defineProperty(page.navigator, 'mediaDevices', { value: ears });
    Object.defineProperty(page.navigator, 'permissions', { value: { query: async () => ({ state: 'granted' }) } });
  },
};

const choose = (group, chosen) => {
  for (const button of document.querySelectorAll('[data-group=' + group + ']')) button.setAttribute('aria-pressed', String(button.value === chosen));
};
const act = {
  seen(value) {
    document.body.dataset.seen = value;
    open();
  },
  stage(value) {
    stage = +value;
    house.store.prepare('UPDATE world_manual_progress SET count=?').run(stage);
    house.store.prepare('UPDATE game_time SET baseline=?').run(stage);
    for (const girl of girls) if ($(girl + 'Page').dataset.open) $(girl + 'Page').contentWindow.location.reload();
  },
  async voice(value) {
    voice = value;
    // Where the question is answered with yes, the whole page may load again.
    try {
      sessionStorage.voice = value;
    } catch {}
    if (value === 'tune' || (await ownVoice())) return tell();
    voice = 'tune';
    choose('voice', voice);
    tell('בתצוגה הזאת אין גישה למיקרופון, ולכן נשלח צליל לדוגמה.');
  },
  net(value) {
    connected = value === 'on';
    if (connected) girls.forEach(look);
  },
};
for (const button of document.querySelectorAll('[data-group]'))
  button.onclick = () => {
    if (!house) return;
    choose(button.dataset.group, button.value);
    act[button.dataset.group](button.value);
  };
// As if she had left and come back: a bubble that waits greets her.
for (const button of document.querySelectorAll('[data-enter]')) button.onclick = () => $(button.dataset.enter + 'Page').contentWindow.location.reload();
$('more').onclick = () => $('more').setAttribute('aria-expanded', String(document.body.classList.toggle('more')));
narrow.onchange = open;

let kept;
try {
  kept = sessionStorage.voice;
} catch {}
// Three hours for both of them, and everything of the second chapter's start.
house = await openHouse({ advanced: stage, beginner: stage }, 36);
tell();
open();
if (kept === 'own' && (await navigator.permissions?.query({ name: 'microphone' }).catch(() => null))?.state === 'granted') {
  voice = 'own';
  choose('voice', voice);
}
