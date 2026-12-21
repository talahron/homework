// Original 16-bar miniatures for the two islands. Each line of melody is a
// bar: [beat, MIDI note, length in beats]. The slow notes extend over the
// next bar. No samples, external audio, timers per note or network calls.
const hills = {
  bpm: 74,
  beats: 3,
  harmony: [
    [41, 57, 60, 65],
    [36, 55, 60, 64],
    [38, 57, 62, 65],
    [34, 53, 58, 62],
    [41, 57, 60, 65],
    [45, 57, 60, 64],
    [43, 55, 58, 62],
    [36, 55, 60, 64],
    [38, 53, 57, 62],
    [33, 52, 57, 60],
    [34, 53, 58, 62],
    [41, 57, 60, 65],
    [43, 55, 58, 62],
    [38, 53, 57, 62],
    [36, 55, 60, 65],
    [36, 55, 58, 64],
  ],
  melody: [
    [
      [0, 69, 1.1],
      [1.5, 72, 0.65],
      [2, 77, 1.35],
    ],
    [
      [0.5, 76, 1.1],
      [1.75, 72, 1.25],
    ],
    [
      [0, 74, 1.9],
      [2, 69, 0.87],
    ],
    [
      [0, 70, 1.5],
      [1.5, 65, 1.35],
    ],
    [
      [0, 69, 0.91],
      [1, 72, 0.74],
      [2, 77, 1.21],
    ],
    [
      [0.5, 76, 0.91],
      [1.5, 72, 1.09],
    ],
    [
      [0, 70, 1.08],
      [1, 74, 1.38],
      [2.5, 69, 0.58],
    ],
    [[0, 67, 2.18]],
    [
      [0.5, 69, 0.7],
      [1, 74, 0.86],
      [2, 77, 1.16],
    ],
    [
      [0.5, 76, 1.75],
      [2.5, 72, 0.5],
    ],
    [
      [0, 74, 0.78],
      [1, 77, 1.2],
      [2.5, 79, 0.64],
    ],
    [
      [0, 81, 1.78],
      [2, 77, 1.1],
    ],
    [
      [0, 74, 1.18],
      [1.5, 70, 1.42],
    ],
    [
      [0, 69, 1.3],
      [1.5, 65, 0.59],
      [2, 69, 1],
    ],
    [
      [0, 67, 1.26],
      [1.5, 72, 1.82],
    ],
    [
      [0.75, 70, 0.78],
      [1.5, 67, 1.12],
    ],
  ],
};
const orbit = {
  bpm: 64,
  beats: 4,
  harmony: [
    [38, 54, 57, 64],
    [38, 52, 57, 61],
    [35, 54, 57, 62],
    [31, 50, 54, 59],
    [33, 52, 59, 61],
    [35, 54, 57, 62],
    [40, 56, 59, 66],
    [33, 52, 57, 62],
    [38, 54, 61, 64],
    [42, 57, 61, 64],
    [31, 50, 57, 59],
    [33, 52, 57, 61],
    [35, 54, 59, 62],
    [40, 56, 59, 62],
    [33, 52, 57, 62],
    [33, 52, 59, 61],
  ],
  melody: [
    [
      [0.5, 76, 2.2],
      [3, 73, 1.4],
    ],
    [[1.5, 69, 2.5]],
    [
      [0, 71, 1.86],
      [2.5, 78, 2.2],
    ],
    [
      [1.5, 74, 1.7],
      [3.25, 69, 0.97],
    ],
    [
      [0.75, 73, 2.2],
      [3, 76, 1.41],
    ],
    [[1.5, 78, 2.81]],
    [
      [0.75, 80, 1.78],
      [2.5, 83, 2],
    ],
    [[1, 81, 2.32]],
    [
      [0, 78, 1.61],
      [2, 76, 1.9],
    ],
    [
      [0.5, 73, 1.87],
      [3, 69, 1.5],
    ],
    [[1.25, 71, 2.68]],
    [
      [0.5, 76, 1.32],
      [2.25, 73, 2.2],
    ],
    [
      [0.75, 74, 2.4],
      [3.5, 78, 0.9],
    ],
    [
      [0.75, 76, 1.29],
      [2.5, 71, 2.33],
    ],
    [[1.75, 69, 2.21]],
    [
      [0, 71, 1.53],
      [2.5, 73, 1.23],
    ],
  ],
};
export function score(island) {
  const space = island === 'beginner',
    piece = space ? orbit : hills;
  const beat = 60 / piece.bpm,
    notes = [];
  piece.harmony.forEach(([bass, ...chord], i) => {
    const bar = i * piece.beats;
    function add(offset, key, length, peak, attack, voice) {
      notes.push({
        start: beat * (bar + offset),
        hz: 440 * 2 ** ((key - 69) / 12),
        length: beat * length,
        peak,
        attack,
        voice,
      });
    }
    add(0, bass, piece.beats + 1.41, 0.016, space ? 0.95 : 0.23, 'felt');
    chord.forEach((key, j) => {
      add(j * 0.075, key, piece.beats + 1.5, space ? 0.009 : 0.005, space ? 1.47 : 0.71, 'veil');
    });
    if (!space) {
      // Broken harp chords with a breath at the end of each four-bar phrase.
      const pattern = i % 2 ? [0, 2, 1, 2, 0] : [0, 1, 2, 1, 2];
      pattern.forEach((j, k) => {
        if (i % 4 !== 3 || k < 3)
          add(0.055 + k * 0.5, chord[j] + (k === 4 ? 12 : 0), 1.97, k === 0 ? 0.014 : 0.009, 0.021, 'harp');
      });
    } else {
      add(1.06, chord[0] + 12, 2.55, 0.006, 0.09, 'star');
      add(2.78, chord[2] + 12, 2.25, 0.005, 0.16, 'star');
    }
    for (const [offset, key, length] of piece.melody[i]) {
      add(offset, key, length + 0.93, space ? 0.022 : 0.024, space ? 0.26 : 0.105, space ? 'star' : 'felt');
      add(offset + 0.43, key, length + 0.69, 0.005, 0.137, space ? 'veil' : 'harp');
    }
  });
  return { seconds: beat * piece.beats * piece.harmony.length, notes };
}

// Render into a small mono buffer once, off the game clock. Fold tails
// over the loop boundary at the exact sample, including long chords.
export async function renderScore(island, Offline = window.OfflineAudioContext) {
  const { seconds, notes } = score(island),
    rate = 22050,
    n = Math.round(seconds * rate);
  const ctx = new Offline(1, n + rate * 8, rate);
  const waves = {};
  for (const [name, partials] of Object.entries({
    harp: [0, 1, 0.28, 0.18, 0.047],
    felt: [0, 1, 0.16, 0.059],
    veil: [0, 1, 0.058],
    star: [0, 1, 0.034, 0.093, 0, 0.046],
  })) {
    waves[name] = ctx.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials));
  }
  for (const { start, hz, voice, length, peak, attack } of notes) {
    const osc = ctx.createOscillator(),
      env = ctx.createGain(),
      end = start + length;
    osc.setPeriodicWave(waves[voice]);
    osc.frequency.value = hz;
    const g = env.gain;
    g.setValueAtTime(0, start);
    g.linearRampToValueAtTime(peak, start + attack);
    if (voice === 'veil' || voice === 'felt') g.linearRampToValueAtTime(peak * 0.68, start + length * 0.62);
    g.exponentialRampToValueAtTime(0.000012, end - 0.023);
    g.linearRampToValueAtTime(0, end);
    osc.connect(env).connect(ctx.destination);
    osc.start(start);
    osc.stop(end);
  }
  const raw = (await ctx.startRendering()).getChannelData(0);
  const loop = ctx.createBuffer(1, n, rate),
    samples = loop.getChannelData(0);
  samples.set(raw.subarray(0, n));
  for (let k = n; k < raw.length; k++) samples[k - n] += raw[k];
  return loop;
}

// At most one source per island. Reversing during a fade reuses that
// source, cancels its scheduled retirement, and ramps from its current level.
export function mixer(context, output, render = renderScore) {
  const cache = new Map(),
    playing = new Map();
  let wanted;
  async function arrive(area) {
    if (area === wanted) return;
    wanted = area;
    if (!cache.has(area)) cache.set(area, render(area));
    let buffer;
    try {
      buffer = await cache.get(area);
    } catch {
      cache.delete(area);
      if (wanted === area) wanted = null;
      return;
    }
    if (area !== wanted) return;
    const now = context.currentTime;
    if (!playing.has(area)) {
      const source = context.createBufferSource(),
        bus = context.createGain();
      source.buffer = buffer;
      source.loop = true;
      bus.gain.value = 0;
      source.connect(bus).connect(output);
      source.start(now);
      playing.set(area, { source, bus, level: 0, goal: 0, since: now });
    }
    const fade = 2.05;
    for (const [key, voice] of playing) {
      clearTimeout(voice.timer);
      const g = voice.bus.gain;
      const level = voice.level + (voice.goal - voice.level) * Math.min(1, (now - voice.since) / fade);
      const goal = key === area ? 1 : 0;
      g.cancelScheduledValues(now);
      g.setValueAtTime(level, now);
      g.linearRampToValueAtTime(goal, now + fade);
      Object.assign(voice, { level, goal, since: now });
      if (!goal)
        voice.timer = setTimeout(
          () => {
            if (voice.goal || playing.get(key) !== voice) return;
            voice.source.stop();
            voice.source.disconnect();
            voice.bus.disconnect();
            playing.delete(key);
          },
          (fade + 0.1) * 1000,
        );
    }
  }
  return { arrive };
}
