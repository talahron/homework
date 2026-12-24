// Reads the recording of a voice bubble: WebM with one Opus track, the way the
// recorders of the browsers write it (docs/voice-bubbles.md).
//
// Whatever is accepted takes the only place that waits for her, until she has
// heard it. So nothing may get in that a browser could not play, or that would
// take longer than a bubble when it is played. That the packets add up is not
// enough: this follows the file as a player does, with the limits of every
// element, its clock, the head of the sound and the inside of each packet. And
// what is kept is written anew, so that nothing of the file that came is left
// but the packets of her voice.
import { heaviest, longest } from './public/game/voice-rules.js';

// What matters for playing, each inside of what it has to stand in. The rest,
// like who wrote the file, is skipped. All the large elements are named: a
// second file or an attachment is no part of a voice.
const file = {
  0x1a45dfa3: ['head', { 0x42f7: ['version'], 0x42f2: ['names'], 0x42f3: ['sizes'], 0x4282: ['type'], 0x4285: ['needs'] }],
  0x18538067: ['segment', {
    0x114d9b74: ['index'],
    0x1c53bb6b: ['cues'],
    0x1254c367: ['tags'],
    0x1549a966: ['info', { 0x2ad7b1: ['tick'], 0x4489: ['lasts'] }],
    0x1654ae6b: ['tracks', { 0xae: ['track', { 0xd7: ['number'], 0x83: ['kind'], 0x86: ['codec'], 0x63a2: ['opus'], 0x56aa: ['delay'], 0x23314f: ['stretch'], 0x6d80: ['packed'], 0xe1: ['audio', { 0x9f: ['channels'] }] }] }],
    0x1f43b675: ['cluster', { 0xe7: ['time'], 0xa3: ['block'], 0xa0: ['group', { 0xa1: ['block'], 0x9b: ['lasts'], 0x75a2: ['cut'] }] }],
  }],
};
const broken = Symbol('no voice');
// By how many milliseconds the clock of a busy phone and the sound itself may
// differ, and how much may be dropped where the sound begins. Less than one
// second is no bubble, but a recorder that did not work.
const loose = 500,
  shortest = 1000;

const whole = (part) => part.reduce((sum, byte) => sum * 256 + byte, 0),
  text = (part) => String.fromCharCode(...part.subarray(0, 16)),
  real = (part) => {
    const view = new DataView(part.buffer, part.byteOffset, part.length);
    return part.length === 8 ? view.getFloat64(0) : part.length === 4 ? view.getFloat32(0) : NaN;
  },
  itself = (part) => part;
// The one element with this name. Without `missing` it has to be there.
function only(list, name, as = itself, missing) {
  const [one, second] = list.filter(([is]) => is === name);
  if (second || (!one && missing === undefined)) throw broken;
  return one ? as(one[1]) : missing;
}

// How many milliseconds a packet of Opus plays, or 0 if it breaks one of the
// rules of RFC 6716, 3.4. A decoder refuses such a packet; what follows them is
// always a sound.
function packet(part) {
  const kind = part[0] >> 3,
    code = part[0] & 3,
    each = kind < 12 ? [10, 20, 40, 60][kind & 3] : kind < 16 ? [10, 20][kind & 1] : [2.5, 5, 10, 20][kind & 3],
    frames = code === 3 ? part[1] & 63 : [1, 2, 2][code];
  let at = code === 3 ? 2 : 1,
    left = part.length;
  // Filled up at the end: 255 stands for 254 bytes and says that more follow.
  if (code === 3 && part[1] & 64)
    for (let more = 255; more === 255; left -= Math.min(more, 254)) more = part[at++];
  // Either all frames are of the same size, or all but the last tell theirs.
  const own = code === 2 || (code === 3 && part[1] > 127);
  for (let i = 1; own && i < frames; i++) {
    const size = part[at++];
    left -= size < 252 ? size : size + 4 * part[at++];
  }
  const size = (left - at) / (own ? 1 : frames);
  return frames && frames * each <= 120 && size >= 0 && size <= 1275 && Number.isInteger(size) ? frames * each : 0;
}

function read(bytes) {
  let at = 0;
  // A number whose first byte tells how long it is. A name keeps that mark, a
  // size does not, and one of nothing but ones says that it is not known.
  function number(most, end) {
    const n = Math.clz32(bytes[at]) - 23,
      name = most === 4;
    if (n > most || at + n > end) throw broken;
    let value = name ? bytes[at] : bytes[at] & (0xff >> n),
      ones = !name && value === 0xff >> n;
    for (let i = 1; i < n; i++) {
      value = value * 256 + bytes[at + i];
      ones &&= bytes[at + i] === 0xff;
    }
    at += n;
    return ones ? Infinity : value;
  }
  // The elements up to `end`, as [name, what is in it]. None may reach over the
  // end of the one that it stands in. Only the segment and its clusters may be
  // without a size, because they are written while she speaks: the segment ends
  // with the file then, and a cluster where the next large element begins.
  return (function inside(rules, end, open) {
    const found = [];
    while (at < end) {
      const begins = at,
        id = number(4, end);
      if (open && id > 0xffffff) {
        at = begins;
        break;
      }
      const size = number(8, end),
        [name, holds] = rules[id] ?? [],
        endless = size === Infinity,
        stop = endless ? end : at + size;
      if (stop > end || (!name && id > 0xffffff) || (endless && name !== 'segment' && name !== 'cluster')) throw broken;
      if (holds) found.push([name, inside(holds, stop, endless && name === 'cluster')]);
      else {
        if (name) found.push([name, bytes.subarray(at, stop)]);
        at = stop;
      }
    }
    return found;
  })(file, bytes.length, false);
}

function open(bytes) {
  const all = read(bytes),
    order = (list) => list.map(([name]) => name).join(' ');
  if (order(all) !== 'head segment') throw broken;
  const [[, head], [, segment]] = all;
  if (only(head, 'type', text) !== 'webm' || only(head, 'version', whole, 1) !== 1 || only(head, 'names', whole, 4) > 4 || only(head, 'sizes', whole, 8) > 8 || only(head, 'needs', whole, 1) > 3) throw broken;
  // A player needs to know what it plays before the sound begins.
  if (!/^(info tracks|tracks info)( cluster)+$/.test(order(segment.filter(([name]) => ['info', 'tracks', 'cluster'].includes(name))))) throw broken;
  const info = only(segment, 'info'),
    // One step of the clock, in milliseconds.
    tick = only(info, 'tick', whole, 1e6) / 1e6,
    track = only(only(segment, 'tracks'), 'track'),
    number = only(track, 'number', whole),
    opus = only(track, 'opus'),
    channels = opus[9];
  if (!(number > 0 && number < 127) || only(track, 'kind', whole) !== 2 || only(track, 'codec', text) !== 'A_OPUS' || only(track, 'stretch', real, 1) !== 1 || only(track, 'packed', itself, null)) throw broken;
  // The head of the sound (RFC 7845, 5.1): one or two channels in the plain
  // order. Every other order needs a table, and no recorder of a voice has one.
  if (opus.length !== 19 || text(opus.subarray(0, 8)) !== 'OpusHead' || opus[8] > 15 || channels < 1 || channels > 2 || opus[18] || only(only(track, 'audio'), 'channels', whole, 1) !== channels) throw broken;
  const skip = opus[10] + 256 * opus[11],
    skipped = Math.max(skip / 48, only(track, 'delay', whole, 0) / 1e6),
    packets = [];
  // The clock runs forward, together with the sound: a pause is possible, but
  // no packet comes before the one in front of it is over.
  let sound = 0,
    last = 0,
    ends = 0,
    cut = 0;
  for (const [name, cluster] of segment) {
    if (name !== 'cluster') continue;
    if (cluster[0]?.[0] !== 'time') throw broken;
    const time = only(cluster, 'time', whole);
    for (const [is, what] of cluster.slice(1)) {
      const group = is === 'group' ? what : [[is, what]],
        block = only(group, 'block'),
        // The number of its track, two bytes of time, flags (none that would
        // hide it or put several packets into one block), then one packet.
        [of, high, low, flags] = block,
        starts = (time + ((high << 24) >> 16) + low) * tick,
        inside = block.subarray(4),
        plays = inside.length && packet(inside);
      if (of !== (0x80 | number) || flags & 0x0e || !plays || cut || starts < last || starts < sound - loose) throw broken;
      last = starts;
      packets.push([Math.round(sound), inside]);
      sound += plays;
      ends = Math.max(ends, starts + Math.max(plays, only(group, 'lasts', whole, 0) * tick));
      // The last packet may be longer than what was said.
      cut = only(group, 'cut', whole, 0) / 1e6;
      if (cut > plays) throw broken;
    }
  }
  if (!(Math.abs(only(info, 'lasts', real, ends / tick) * tick - ends) <= loose) || skipped > loose || sound - cut <= skipped) throw broken;
  // By its packets or by its clock, whichever is more.
  return { packets, channels, skip, sound, length: Math.max(sound, ends) };
}

// The same sound as a browser would write it down in one go: the plain head,
// one track, and one packet after the other from the beginning on.
function write({ packets, channels, skip, sound }) {
  const bytes = (n, of) => Array.from({ length: of }, (_, i) => Math.floor(n / 256 ** (of - 1 - i)) & 255),
    letters = (word) => [...word].map((c) => c.charCodeAt(0)),
    real = (value) => [...new Uint8Array(new Float64Array([value]).buffer)].reverse(),
    // A name keeps its mark, so its length is the number of its bytes.
    element = (id, ...content) => {
      const inside = content.flat(),
        size = inside.length;
      return [...bytes(id, id > 0xffffff ? 4 : id > 0xffff ? 3 : id > 0xff ? 2 : 1), ...(size < 127 ? [0x80 | size] : size < 0x3fff ? bytes(0x4000 | size, 2) : bytes(0x200000 | size, 3)), ...inside];
    };
  return Uint8Array.from([
    ...element(0x1a45dfa3, element(0x4286, 1), element(0x42f7, 1), element(0x42f2, 4), element(0x42f3, 8), element(0x4282, letters('webm')), element(0x4287, 4), element(0x4285, 2)),
    ...element(
      0x18538067,
      element(0x1549a966, element(0x2ad7b1, bytes(1e6, 3)), element(0x4489, real(sound)), element(0x4d80, letters('bubble')), element(0x5741, letters('bubble'))),
      element(
        0x1654ae6b,
        element(
          0xae,
          element(0xd7, 1),
          element(0x73c5, 1),
          element(0x83, 2),
          element(0x86, letters('A_OPUS')),
          element(0x63a2, letters('OpusHead'), 1, channels, skip & 255, skip >> 8, 0x80, 0xbb, 0, 0, 0, 0, 0),
          element(0x56aa, bytes(Math.round(skip / 48e-6), 4)),
          element(0x56bb, bytes(8e7, 4)),
          element(0xe1, element(0xb5, real(48000)), element(0x9f, channels)),
        ),
      ),
      element(0x1f43b675, element(0xe7, 0), ...packets.map(([at, packet]) => element(0xa3, 0x81, at >> 8, at & 255, 0x80, ...packet))),
    ),
  ]);
}

const unless = (act) => {
  try {
    return act();
  } catch (error) {
    if (error === broken) return null;
    throw error;
  }
};
// How many milliseconds it plays. 0 for everything that is no voice.
export const soundLength = (bytes) => unless(() => open(bytes).length) ?? 0;
// The recording as it is kept, or null for everything that is no bubble.
export const asVoice = (type, bytes) =>
  unless(() => {
    if (!/^audio\/webm *(; *codecs="?opus"?)? *$/i.test(type ?? '') || bytes.length > heaviest) return null;
    const voice = open(bytes);
    if (voice.sound < shortest || voice.length > longest * 1000) return null;
    const kept = write(voice);
    return kept.length > heaviest ? null : kept;
  });
