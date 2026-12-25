/**
 * The headline that is written by a light, one word a beat.
 * The pen waits at the left, crosses a word in under a quarter of a second, creeps, and crosses the next. Each letter opens behind it,
 * hot for a moment, with its edge catching the pen's light. At the end the pen becomes the full stop.
 *
 * Origin: LETTERS, headAt, PASS, writtenAt in src/feel-every-beat-v2/world.ts; headline, leftAt, STROKES, STEMS in src/feel-every-beat-v2/scenes/title.ts;
 *         headAt with the toss in src/music-first/kit/show.ts; makeHeadline in src/music-first/kit/title.ts
 * Extraction: parametrised for any line and any number of words; timing offsets and shaping numbers unchanged
 */
import { E, ease, type Ease } from "../animation/curves";
import { type Key, track } from "../animation/keyframes";
import type { DrawList } from "../compositing/drawlist";
import { halo, type Theme } from "../configuration/theme";
import { mixc, type RGB } from "../utilities/color";
import { clamp, lerp, smooth } from "../utilities/math";

export type Letter = { ch: string; i: number; word: number; x: number; w: number };
/** Letter positions from a table of advances in em. pair: optical corrections, by the two characters. Spacing by eye beats any table: tune it. */
export const layoutLetters = (text: string, o: { size: number; left: number; advance: (ch: string) => number; pair?: Readonly<Record<string, number>>; track?: number }): Letter[] => {
  let [x, word] = [0, 0];
  return [...text].map((ch, i) => {
    const l = { ch, i, word, x: o.left + x * o.size, w: o.advance(ch) * o.size };
    if (ch === " ") word++;
    x += o.advance(ch) + (o.track ?? 0) + (o.pair?.[ch + (text[i + 1] ?? "")] ?? 0);
    return l;
  });
};
/** New helper: advances straight from the atlas, for a face that has no hand-made table. */
export const advanceFrom = (d: { atlas: DrawList["atlas"] }, w: number) => (ch: string) => {
  const c = d.atlas.cells.get(`${w}${ch}`);
  if (!c) throw new Error(`"${ch}" is not in the ${w} face`);
  return c.adv;
};
/** x a breath past the last letter of every word. */
export const wordEnds = (letters: readonly Letter[], breath = 8) => {
  const out: number[] = [];
  letters.forEach((l) => { if (l.ch !== " " && l.ch !== ".") out[l.word] = l.x + l.w + breath; });
  return out;
};

export type PenOptions = {
  /** Where the light comes from before it starts to write, and when it leaves that path. */
  lead: (t: number) => number; before: number; y: number;
  /** One moment for each word, and where each word ends. */
  words: readonly number[]; ends: readonly number[]; left: number;
  /** Seconds to cross a word, and the last one. */
  hop?: number; lastHop?: number;
  stop: { x: number; y: number; at: number };
  /** fall: the last hop runs straight on into the stop. toss: thrown up a little, then it falls into place; lift is the top of that throw. */
  finish: { kind: "fall" } | { kind: "toss"; lift: number; seconds?: number };
  /** Optional: it runs back through the line to another place. */
  home?: { leave: number; arrive: number; x: number; y: number };
};
/** Position of the light at any time. */
export const makePen = (o: PenOptions) => {
  const { words, ends, stop, home } = o;
  const [n, last] = [words.length - 1, words[words.length - 1]];
  const toss = o.finish.kind === "toss" ? stop.at - (o.finish.seconds ?? 0.3) : stop.at - 0.07;
  const x0 = o.lead(o.before);
  const L: Ease = E.linear;
  const xs: Key[] = [[o.before, x0]];
  words.forEach((w, i) => {
    xs.push([w - 0.02, i ? ends[i - 1] + 14 : o.left - 34, L]);
    if (i < n) xs.push([w + (o.hop ?? 0.23), ends[i], E.hop]);
  });
  const ys: Key[] = [];
  if (o.finish.kind === "toss") {
    xs.push([last + (o.lastHop ?? 0.25), ends[n], E.hop], [toss, ends[n] + 4, L], [stop.at, stop.x, E.inOutSoft]);
    ys.push([last + 0.2, o.y], [toss, o.y + 26, E.inOut], [toss + 0.12, o.finish.lift, E.out], [stop.at, stop.y, E.in]);
  } else {
    xs.push([toss, ends[n], E.hop], [stop.at, stop.x, L]);
    ys.push([last + 0.1, o.y], [stop.at, stop.y, E.in]);
  }
  if (home) {
    xs.push([home.leave - 0.1, stop.x, L], [home.leave, stop.x + 15, E.inOutSoft], [home.arrive, home.x, E.whip]);
    ys.push([home.leave, stop.y, L], [home.arrive, home.y, E.inOut]);
  }
  return { toss, headAt: (t: number): readonly [number, number] => (t < o.before ? [o.lead(t), o.y] : [track(t, xs), track(t, ys)]) };
};
/** The first moment the light has passed x. */
export const passTimes = (headAt: (t: number) => readonly [number, number], from: number, to: number) => {
  const pass: (readonly [number, number])[] = [];
  let far = -Infinity;
  for (let t = from; t <= to; t += 1 / 480) {
    const x = headAt(t)[0];
    if (x > far) pass.push([x, t]);
    far = Math.max(far, x);
  }
  return (x: number) => {
    let i = 1;
    while (i < pass.length - 1 && pass[i][0] < x) i++;
    const [p, q] = [pass[i - 1], pass[i]];
    return lerp(p[1], q[1], clamp((x - p[0]) / Math.max(1e-6, q[0] - p[0])));
  };
};
/** When the light, running back, reaches x. Beyond the place where it stops, the line keeps letting go at the same pace. */
export const leaveTimes = (headAt: (t: number) => readonly [number, number], leave: number, arrive: number, edge: number, pace = 6400) => {
  const back: [number, number][] = [];
  for (let t = leave; t <= arrive; t += 1 / 480) back.push([headAt(t)[0], t]);
  return (x: number) => (back.find(([p]) => p <= Math.max(x, edge))?.[1] ?? arrive) + Math.max(0, edge - x) / pace;
};

/** The look of a letter as it is written. Seconds, world units, and shares of light. */
export const WRITE_ON = { open: 0.5, heatTail: 0.085, blurIn: 5, blurOut: 10, zIn: 34, zOut: 60, slide: 10, glow: 0.34, rimWriting: 0.95, rimResting: 0.8, letGo: 0.13 } as const;
export type WriteOnOptions = {
  letters: readonly Letter[]; size: number; w: number; base: number;
  first: number; stop: number; leave: number; until: number;
  headAt: (t: number) => readonly [number, number]; writtenAt: (x: number) => number; leftAt: (x: number) => number;
  theme: Theme; rim?: RGB; look?: Partial<typeof WRITE_ON>;
};
export const makeWriteOn = (o: WriteOnOptions) => {
  const { theme: C, letters, writtenAt, leftAt } = o;
  const k0 = { ...WRITE_ON, ...o.look };
  const rim = o.rim ?? mixc(C.soft, C.hot, 0.45);
  return (d: DrawList, t: number) => {
    if (t < o.first - 0.03 || t > o.until) return;
    const x = o.headAt(t)[0];
    const writing = t < o.stop;
    const calm = 1 - smooth(o.stop - 0.05, o.stop + 0.32, t);
    for (const l of letters) {
      if (l.ch === " " || l.ch === ".") continue;
      const at = writtenAt(l.x + 10);
      if (t < at - 0.02) continue;
      const since = Math.max(0, t - writtenAt(l.x + l.w * 0.6));
      const k = ease(t, at, at + k0.open, E.out);
      const heat = Math.exp(-since / k0.heatTail);
      // Leaving: the light runs back through the line and each letter lets go as it is passed.
      const go = leftAt(l.x + l.w / 2);
      const gone = ease(t, go, go + k0.letGo, E.inOut);
      d.text(l.ch, l.x, o.base, {
        size: o.size, w: o.w, color: mixc(C.ink, C.hot, heat), alpha: 1 - gone, blur: k0.blurIn * (1 - k) + k0.blurOut * gone, z: k0.zIn * (1 - k) - k0.zOut * gone,
        clipX: writing ? [-1e5, x + 1, 3] : undefined, glow: halo(C, k0.glow * heat + 0.12 * gone * (1 - gone) * 4),
        rim: { x, amount: writing ? k0.rimWriting : k0.rimResting * calm + 0.9 * smooth(o.leave, o.leave + 0.1, t), color: rim }, each: () => ({ dx: -k0.slide * (1 - k) }),
      });
    }
  };
};

export type Stroke = readonly [x: number, w: number, skew?: number, y0?: number, y1?: number];
export type Stem = { x: number; mid: number; w: number; skew: number; y0: number; y1: number };
const POST: Stroke = [0.1345, 0.137];
/**
 * Where the main strokes of some capitals stand, in em, measured from the outlines of Mona Sans at weight 590 and 112.5 % width.
 * ONLY these nine letters, only that face. For anything else measure your own table, or gather bars into rows instead of strokes.
 */
export const STROKES_MONA_590: Readonly<Record<string, readonly Stroke[]>> = {
  F: [POST], E: [POST], L: [POST], R: [POST], B: [POST], T: [[0.3225, 0.137]],
  V: [[0.37, 0.14, -0.387], [0.425, 0.14, 0.387]],
  A: [[0.0845, 0.138, 0.383], [0.699, 0.138, -0.383]],
  Y: [[0.542, 0.146, -0.623, 0.31], [0.368, 0.138, 0, 0, 0.32], [0.191, 0.146, 0.634, 0.31]],
};
/** Upright bars that stand where the letters' strokes will be: this is what a waveform can turn into. x is the stroke's centre on the baseline. */
export const makeStems = (letters: readonly Letter[], size: number, table: Readonly<Record<string, readonly Stroke[]>>, cap = 0.729): Stem[] =>
  letters.flatMap((l) => (table[l.ch] ?? []).map(([x, w, skew = 0, y0 = 0, y1 = cap]) => {
    const [a, b, X] = [y0 * size, y1 * size, l.x + x * size];
    return { x: X, mid: X + skew * ((a + b) / 2), w: w * size, skew, y0: a, y1: b };
  }));
