// The voices of the four companions, and the music of their shows.
//
// The four sounds are chosen and brought by the owner of the game. To install
// one, put the short file (.m4a or .mp3, 0.5 to 6 seconds, at most 100 KB) into
// this folder and write its name here, for example
//   dragon: 'voice-dragon.m4a',
// Nothing else has to be changed: her mouth follows how loud the file is, and
// her performance takes as long as the file does. Until then, and wherever a
// file cannot be played, she performs without a sound.
export const files = { dragon: null, phoenix: null, cat: null, rabbit: null };

// How she speaks as long as there is no file: syllables of [second, seconds,
// how far the mouth opens]. The length of the whole is where the last one ends.
const silent = {
  dragon: [[0, 0.34, 0.55], [0.42, 0.62, 1], [1.16, 0.36, 0.5]],
  cat: [[0, 0.3, 0.45], [0.26, 0.74, 1]],
  phoenix: [[0, 0.16, 0.7], [0.22, 0.16, 0.8], [0.5, 0.5, 1], [1.12, 0.14, 0.6], [1.32, 0.34, 0.9]],
  rabbit: [[0, 0.16, 0.8], [0.26, 0.16, 0.7], [0.6, 0.32, 1]],
};
const words = (list) => ({
  seconds: Math.max(...list.map(([at, long]) => at + long)),
  level: (t) => list.reduce((most, [at, long, k]) => (t <= at || t >= at + long ? most : Math.max(most, k * Math.sin(((t - at) / long) * Math.PI) ** 0.6)), 0),
});
// How loud a sound is, sixty times a second, from 0 to 1.
export function loudness(samples, rate) {
  const step = Math.floor(rate / 60),
    out = [];
  let most = 1e-4;
  for (let i = 0; i < samples.length; i += step) {
    let sum = 0;
    const end = Math.min(samples.length, i + step);
    for (let k = i; k < end; k++) sum += samples[k] * samples[k];
    out.push(Math.sqrt(sum / (end - i)));
    most = Math.max(most, out.at(-1));
  }
  return (t) => {
    const at = t * 60,
      i = Math.floor(at),
      a = out[i] ?? 0,
      b = out[i + 1] ?? 0;
    return t < 0 ? 0 : Math.min(1, ((a + (b - a) * (at - i)) / most) * 1.15) ** 0.7;
  };
}

// `note` is the sound of the game (controls.js): what is made here goes through
// its volume, so it is off, paused and faded together with everything else.
export function singer(note, shelf = files) {
  const known = new Map();
  let playing = null;
  async function fetchVoice(kind) {
    const file = shelf[kind];
    if (!file || !window.OfflineAudioContext) return null;
    try {
      const answer = await fetch(new URL(file, import.meta.url));
      if (!answer.ok) return null;
      const buffer = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await answer.arrayBuffer());
      return buffer.duration > 0.05 && buffer.duration < 8 ? { buffer, seconds: buffer.duration, level: loudness(buffer.getChannelData(0), buffer.sampleRate) } : null;
    } catch {
      return null;
    }
  }
  return {
    // Asked for once, and again only after it could not be had.
    async load(kind) {
      if (!known.get(kind)) known.set(kind, (await fetchVoice(kind)) ?? undefined);
      return !!known.get(kind);
    },
    // Her voice as it is now: { seconds, level(t) }, with or without a sound.
    voice: (kind) => known.get(kind) ?? words(silent[kind]),
    // Lets it be heard. `loud` is below 1 for an echo. Whoever performs with one
    // voice (`as`) is not interrupted by a file that has arrived since.
    sing(kind, loud = 1, as = known.get(kind)) {
      const room = note.studio(),
        { buffer } = known.get(kind) ?? {};
      if (!room || !buffer || as !== known.get(kind)) return false;
      const source = room.context.createBufferSource(),
        gain = room.context.createGain();
      source.buffer = buffer;
      gain.gain.value = 0.9 * loud;
      source.connect(gain).connect(room.volume);
      source.start();
      this.quiet();
      playing = { source, gain, room };
      source.onended = () => playing?.source === source && (playing = null);
      return true;
    },
    // One tone of a music box: `tone` counts half steps from the G that the
    // game's own notes begin with.
    chime(tone, seconds = 1.1, loud = 0.5) {
      const room = note.studio();
      if (!room) return;
      const { context, volume } = room,
        t = context.currentTime,
        gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.13 * loud, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
      gain.connect(volume);
      for (const [times, share, type] of [[1, 0.8, 'triangle'], [2, 0.25, 'sine'], [4, 0.07, 'sine']]) {
        const osc = context.createOscillator(),
          part = context.createGain();
        osc.type = type;
        osc.frequency.value = 392 * 2 ** (tone / 12) * times;
        part.gain.value = share;
        osc.connect(part).connect(gain);
        osc.start(t);
        osc.stop(t + seconds + 0.02);
      }
    },
    quiet() {
      if (!playing) return;
      const { source, gain, room } = playing,
        t = room.context.currentTime;
      playing = null;
      gain.gain.setTargetAtTime(0.0001, t, 0.04);
      source.stop(t + 0.25);
    },
  };
}
