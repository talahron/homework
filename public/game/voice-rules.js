// Voice bubbles: what the page that records one and the Worker that keeps it
// agree on. A child speaks for five seconds, and her sister hears it once.
export const spoken = 5;
// The Worker takes a second more: a busy phone stops its recorder a bit late.
export const longest = 6;
// Five seconds are about 15 KB. More than this is no bubble.
export const heaviest = 48 * 1024;
export const bitrate = 24000;
export const kind = 'audio/webm;codecs=opus';

// Both worlds receive their bubble blower at the same moment: when one of the
// two children has come to this stage, in any subject. So whatever is sent has
// a place to wait in, it can be answered, and nobody has to catch up first.
export const opens = 11;
export const blowers = (one, other) => Math.max(...Object.values(one), ...Object.values(other)) >= opens;
