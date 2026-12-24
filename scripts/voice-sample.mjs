// A recording as a browser makes it, WebM with Opus, built byte by byte. It
// holds nothing but silence: no voice of anybody belongs in this repository.
// The options build the files that the Worker has to refuse.
const size = (n) => [0x10 | (n >>> 24), (n >>> 16) & 255, (n >>> 8) & 255, n & 255],
  open = [0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff],
  bytes = (id) => [...(id > 0xffffff ? [id >>> 24] : []), ...(id > 0xffff ? [(id >>> 16) & 255] : []), ...(id > 0xff ? [(id >>> 8) & 255] : []), id & 255],
  element = (id, content, unknown) => [...bytes(id), ...(unknown ? open : size(content.length)), ...content],
  text = (value) => [...value].map((c) => c.charCodeAt(0)),
  real = (value) => [...new Uint8Array(new Float64Array([value]).buffer)].reverse();
// The head of an Opus sound: how many channels, and in which order.
export const opusHead = ({ magic = 'OpusHead', version = 1, channels = 1, skip = 0, family = 0, table = [] } = {}) => [...text(magic), version, channels, skip & 255, skip >> 8, 0x80, 0xbb, 0, 0, 0, 0, family, ...table];
export { element, real };
//   tick     how long one step of its clock is, in nanoseconds
//   clock    what the clock shows after so many milliseconds
//   head, info, inTrack, inGroup, inCluster   more elements in these places
export function silence(
  seconds = 5,
  { type = 'webm', codec = 'A_OPUS', tracks = 1, number = 1, live = false, flags = 0x80, packet = [0xf8, 0xff, 0xfe], each = 20, grouped = false, tick = 1e6, clock = (ms) => ms, kind = 2, channels = 1, opus = opusHead({ channels }), head = [], info = [], inTrack = [], inGroup = [], inCluster = [] } = {},
) {
  const track = (n) =>
      element(0xae, [
        ...element(0xd7, [n]),
        ...element(0x73c5, [n]),
        ...element(0x83, [kind]),
        ...element(0x86, text(codec)),
        ...(opus ? element(0x63a2, opus) : []),
        ...element(0xe1, [...element(0xb5, [0x47, 0x3b, 0x80, 0]), ...element(0x9f, [channels])]),
        ...inTrack,
      ]),
    clusters = [];
  let sound = [];
  const close = () => sound.length && clusters.push(...element(0x1f43b675, sound, live));
  let begins = 0;
  for (let i = 0; i < (seconds * 1000) / each; i++) {
    const time = Math.round(clock(i * each));
    // A new part every second, so that both ways to end one are met.
    if (i % 50 === 0) {
      close();
      begins = time;
      sound = [...element(0xe7, [(time >>> 16) & 255, (time >>> 8) & 255, time & 255]), ...inCluster];
    }
    const ahead = time - begins,
      block = [0x80 | number, (ahead >>> 8) & 255, ahead & 255, flags, ...packet];
    sound.push(...(grouped ? element(0xa0, [...element(0xa1, block), ...inGroup]) : element(0xa3, block)));
  }
  close();
  return Uint8Array.from([
    ...element(0x1a45dfa3, [...element(0x4286, [1]), ...element(0x4282, text(type)), ...element(0x4287, [4]), ...head]),
    ...element(
      0x18538067,
      [
        ...element(0x1549a966, [...element(0x2ad7b1, [(tick >>> 24) & 255, (tick >>> 16) & 255, (tick >>> 8) & 255, tick & 255]), ...info]),
        ...element(0x1654ae6b, Array.from({ length: tracks }, (_, i) => track(number + i)).flat()),
        ...clusters,
      ],
      live,
    ),
  ]);
}
