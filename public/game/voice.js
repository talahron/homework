import { bitrate, kind, longest, spoken } from './voice-rules.js';

// The real voice of a child: taking it, sending it and hearing it. Nothing here
// runs by itself. The microphone is opened for one recording and closed with
// it, and what was said stays in the memory of this page only until the server
// has it. Whatever goes wrong is told as one word, and bubbles.js knows what to
// say about it.

export const able = () => !!navigator.mediaDevices?.getUserMedia && !!window.MediaRecorder?.isTypeSupported?.(kind);

// Whether the browser is going to ask her for the microphone first.
export const asks = async () => {
  try {
    return (await navigator.permissions.query({ name: 'microphone' })).state === 'prompt';
  } catch {
    return false;
  }
};

const denied = { NotAllowedError: 'denied', SecurityError: 'denied', NotFoundError: 'missing', OverconstrainedError: 'missing', NotReadableError: 'busy', AbortError: 'busy' };
const problem = (word) => Object.assign(Error(word), { word });

// How loud it is right now, from 0 to 1, the way an ear would say it. `most`
// is the strongest sound so far.
function meter(context, source) {
  const analyser = context.createAnalyser(),
    wave = new Float32Array((analyser.fftSize = 1024));
  source.connect(analyser);
  const look = () => {
    analyser.getFloatTimeDomainData(wave);
    const strength = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length);
    look.most = Math.max(look.most, strength);
    return Math.min(1, Math.max(0, (20 * Math.log10(strength + 1e-7) + 50) / 36));
  };
  look.most = 0;
  return Object.assign(look, { analyser });
}
// Both a recording and a voice that is heard end at once when nobody looks at
// the page any more.
function watch(left) {
  const look = (event) => (document.hidden || event.type === 'pagehide') && left();
  document.addEventListener('visibilitychange', look);
  window.addEventListener('pagehide', look);
  return () => {
    document.removeEventListener('visibilitychange', look);
    window.removeEventListener('pagehide', look);
  };
}

// Asks for the microphone and records for five seconds. `started` is called
// when it really begins. The answer has the sound, how loud it is now, and how
// many seconds are left; stop('…') ends it without a sound.
export function record(started) {
  let stream,
    context,
    level,
    media,
    timer,
    ends = Infinity,
    unwatch = () => {},
    done = false,
    finish;
  const sound = new Promise((resolve, reject) => {
    finish = (word, data) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      unwatch();
      if (media?.state === 'recording') media.stop();
      for (const track of stream?.getTracks() ?? []) {
        track.onended = null;
        track.stop();
      }
      context?.close().catch(() => {});
      if (word) reject(problem(word));
      else resolve(data);
    };
  });
  const stop = (word = 'stopped') => finish(word);
  (async () => {
    if (!able()) return stop('unable');
    try {
      // Wishes, not conditions: whatever a phone cannot do, it leaves out. An
      // echo cannot arise, because nothing sounds while she speaks, and without
      // that filter a phone does not change over to the mode of a call.
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true, autoGainControl: true, echoCancellation: false } });
    } catch (error) {
      return stop(denied[error.name] ?? 'broken');
    }
    // She has gone on while the browser was still asking.
    if (done) return stream.getTracks().forEach((track) => track.stop());
    // The question itself may cover the page for a moment, so only now it
    // matters whether anybody is there.
    if (document.hidden) return stop('broken');
    unwatch = watch(() => stop('broken'));
    try {
      for (const track of stream.getTracks()) track.onended = () => stop('broken');
      try {
        context = new AudioContext();
        level = meter(context, context.createMediaStreamSource(stream));
        if (context.state !== 'running') context.resume().catch(() => {});
      } catch {
        // Without it the bubble does not tremble, but her voice is recorded.
        level = null;
      }
      const parts = [];
      media = new MediaRecorder(stream, { mimeType: kind, audioBitsPerSecond: bitrate });
      media.ondataavailable = (e) => e.data.size && parts.push(e.data);
      media.onerror = () => stop('broken');
      media.onstart = () => {
        if (done) return;
        ends = performance.now() + spoken * 1000;
        timer = setTimeout(() => media.state === 'recording' && media.stop(), spoken * 1000);
        started();
      };
      media.onstop = async () => {
        if (done) return;
        // Not a word and not even a rustle: this microphone is switched off.
        if (level?.most < 0.0004 && context.state === 'running') return stop('silent');
        if (performance.now() < ends - 400 || !parts.length) return stop('broken');
        finish('', await new Blob(parts, { type: kind }).arrayBuffer());
      };
      media.start();
    } catch {
      stop('broken');
    }
  })();
  return { sound, stop, level: () => (level && !done ? level() : 0), left: () => Math.max(0, ends - performance.now()) / 1000 };
}

async function ask(method, id, { body, wait = 12000 } = {}) {
  const key = new URLSearchParams(location.hash.slice(1)).get('key'),
    controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), wait);
  try {
    const response = await fetch('/api/game/voice?id=' + id, {
      method,
      headers: { Authorization: 'Bearer ' + key, ...(body && { 'Content-Type': kind }) },
      body,
      signal: controller.signal,
      // What she has said or heard still arrives when she closes the page.
      keepalive: method !== 'GET',
      cache: 'no-store',
      mode: 'same-origin',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
    });
    if (response.ok && method === 'GET') return { sound: await response.arrayBuffer() };
    const answer = await response.json();
    // The Worker knows its own words. Anything else came from the way there.
    if (!response.ok && !answer.error) throw problem('offline');
    if (response.status >= 500 || response.status === 429) throw problem('offline');
    return answer;
  } catch (error) {
    throw error.word ? error : problem('offline');
  } finally {
    clearTimeout(timer);
  }
}
// Sending the same one again is safe: the Worker keeps it once. The answer has
// either `voice`, what waits now, or `error`, why it was not accepted. Without
// an answer this fails, and nobody knows whether it has arrived.
export const send = (id, sound) => ask('POST', id, { body: sound });
// She has heard it to the end, and it is deleted.
export const forget = (id) => ask('DELETE', id);

// A moment of silence in the same kind of file as every bubble: whoever can
// play this one can play a bubble.
const silence = () =>
  Uint8Array.from(
    atob('GkXfo49CgoR3ZWJtQoeBBEKFgQIYU4BnAf////////8VSalmhyrXsYMPQkAWVK5rta6z14EBc8WBAYOBAoaGQV9PUFVTY6KTT3B1c0hlYWQBAQAAgLsAAAAAAOGJtYRHO4AAn4EBH0O2da3ngQCjjIEAAID7A//+//7//qOMgQA8gPsD//7//v/+o4yBAHiA+wP//v/+//4='),
    (c) => c.charCodeAt(0),
  ).buffer;
// The sound in a file, or null when this browser finds none in it. Any other
// trouble, like a page that is just being left, says nothing about the file.
async function understood(context, file) {
  try {
    const buffer = await context.decodeAudioData(file);
    return buffer.duration > 0.1 && buffer.duration < longest + 1 ? buffer : null;
  } catch (error) {
    if (error?.name === 'EncodingError') return null;
    throw problem('broken');
  }
}
// What makes a file this one and no other, in 64 letters.
const print = async (file) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', file)), (byte) => byte.toString(16).padStart(2, '0')).join('');
// She lets go of a bubble in which this browser finds no sound. Nothing but her
// own wish does that, because another device may well play it. The Worker keeps
// it all the same if it is not exactly what has arrived here.
export const discard = (id, print) => ask('DELETE', id + '&unplayable=' + print);

// Fetches one bubble and lets her hear it. `heard` answers when the last sound
// has been played, and fails when that did not happen, for whatever reason.
// Listening deletes nothing, however it ends.
export function listen(id, started) {
  let context,
    source,
    level,
    done = false,
    finish;
  const heard = new Promise((resolve, reject) => {
    finish = (word, print) => {
      if (done) return;
      done = true;
      unwatch();
      if (source) source.onended = null;
      // The last sound is still on its way to her ear.
      setTimeout(() => context?.close().catch(() => {}), word ? 0 : 500);
      if (word) reject(Object.assign(problem(word), { print }));
      else resolve();
    };
  });
  const stop = (word = 'stopped', print) => finish(word, print),
    unwatch = watch(() => stop()),
    // She may have gone on while something was awaited. Then it ends right
    // there, whatever has come.
    going = (got) => {
      if (done) throw problem('stopped');
      return got;
    };
  // Her bubble from the Worker: its sound, and the file as it has arrived.
  async function arrives() {
    const { sound: file, error } = going(await ask('GET', id));
    if (!file) throw problem(error);
    // Whoever reads the sound takes the file away, so that is a copy.
    return { buffer: going(await understood(context, file.slice(0))), file };
  }
  (async () => {
    try {
      // Made at once, while her touch still counts as the wish to hear it.
      context = new AudioContext();
      let { buffer, file } = going(await arrives());
      // It may have been damaged on its way only, so it is fetched once more.
      if (!buffer) ({ buffer, file } = going(await arrives()));
      if (!buffer) {
        // No sound could be made of it, twice. A device that does not even play
        // the silence above says nothing about the bubble. Otherwise she is
        // told, and it is hers to decide (discard).
        if (!going(await understood(context, silence()))) return stop('deaf');
        return stop('spoiled', going(await print(file)));
      }
      if (context.state !== 'running') going(await Promise.race([context.resume(), new Promise((resolve) => setTimeout(resolve, 2500))]));
      if (context.state !== 'running') return stop('broken');
      // A shy voice is made a little louder, a loud one stays as it is.
      const wave = buffer.getChannelData(0);
      let peak = 0.05;
      for (let i = 0; i < wave.length; i += 7) peak = Math.max(peak, Math.abs(wave[i]));
      const gain = context.createGain();
      gain.gain.value = Math.min(3, Math.max(1, 0.85 / peak));
      source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(gain);
      level = meter(context, gain);
      gain.connect(context.destination);
      const begins = context.currentTime;
      source.onended = () => stop(context.currentTime - begins < buffer.duration - 0.06 ? 'broken' : '');
      source.start();
      started(buffer.duration);
    } catch (error) {
      stop(error.word ?? 'broken');
    }
  })();
  return { heard, stop, level: () => (level && !done ? level() : 0) };
}
