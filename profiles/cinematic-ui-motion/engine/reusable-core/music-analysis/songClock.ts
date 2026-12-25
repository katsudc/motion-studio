/**
 * What the picture reads from a recording. The file it reads is written by music-analysis/song_json.py.
 *
 * Origin: src/music-first/kit/song.ts
 * Extraction: verbatim
 */
/** What the picture reads from the recording. Written by scripts/music-first/song.py. */
export type Measured = {
  /** Seconds in the song where the film begins. */
  start: number;
  seconds: number;
  /** First bar line in film time, and the length of a sixteenth. */
  downbeat: number;
  sixteenth: number;
  kicks: number[];
  level: number[];
  /** One waveform bar per thirty-second note, so every drum hit falls exactly on a bar. */
  bars: { amp: number[]; low: number[]; mid: number[]; high: number[] };
};
export const makeSong = (m: Measured) => {
  const every = m.sixteenth / 2;
  return {
    ...m,
    every,
    /** Film time of a sixteenth: bar 0 is the first full bar. */
    at: (bar: number, six = 0) => m.downbeat + (bar * 16 + six) * m.sixteenth,
    loud: (t: number) => {
      const x = Math.min(m.level.length - 1.001, Math.max(0, t * 60));
      const i = Math.floor(x);
      return m.level[i] + (m.level[i + 1] - m.level[i]) * (x - i);
    },
    heard: (t: number) => {
      const i = Math.min(
        m.bars.amp.length - 1,
        Math.max(0, Math.round((t - m.downbeat) / every + LEADIN)),
      );
      return {
        amp: m.bars.amp[i],
        low: m.bars.low[i],
        mid: m.bars.mid[i],
        high: m.bars.high[i],
      };
    },
  };
};
/** Waveform bars stored before the first bar line. */
export const LEADIN = 16;
export type Song = ReturnType<typeof makeSong>;
