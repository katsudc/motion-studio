/**
 * A recording that stands up out of a rail, is read by a light, answers the drum, and turns into the strokes of a headline.
 * Bars stand exactly where the light will be on each step of the song, so the picture cannot drift from the music.
 *
 * Origin: makeLight in src/music-first/kit/light.ts (the approved waveform of src/feel-every-beat-v2/scenes/light.ts, with the drum's ripple); makeRun in src/music-first/kit/show.ts
 * Extraction: parametrised (song, axis, cues, theme); numbers unchanged
 */
import { E, ease } from "../animation/curves";
import { spring } from "../animation/springs";
import type { Camera } from "../camera/view";
import type { DrawList } from "../compositing/drawlist";
import { glow, type Theme } from "../configuration/theme";
import type { Stem } from "../typography/writeOn";
import { hex, mixc, type RGB } from "../utilities/color";
import { clamp, lerp, smooth } from "../utilities/math";

/** The light on the rail: lands at v, brakes with time constant tau, creeps, then picks up reading speed (0.34 s ramp) when the recording wakes. */
export const makeCoast = (o: { x: number; land: number; wake: number; v: number; tau: number; creep: number; speed: number }) => {
  const wake = { a: o.wake - 0.04, d: 0.34 };
  const coast = (t: number) => {
    const x = t - o.land;
    const u = clamp((t - wake.a) / wake.d);
    const ramp = wake.d * (u ** 3 - u ** 4 / 2) + Math.max(0, t - wake.a - wake.d);
    return o.x + o.v * o.tau * (1 - Math.exp(-x / o.tau)) + o.creep * x + (o.speed - o.creep) * ramp;
  };
  const linear = wake.a + wake.d;
  /** When the light reads the bar standing at x. */
  return { coast, readAt: (x: number) => linear + (x - coast(linear)) / o.speed };
};
/** Offset that puts a bar exactly under the light on every step. */
export const barPhase = (downbeat: number, every: number, step: number, readAtStart: number) => (((downbeat - readAtStart) / every) % 1) * step;

export type WaveSource = { heard: (t: number) => { amp: number; low: number; mid: number; high: number }; loud: (t: number) => number; kicks: readonly number[] };
export type WaveColors = { quiet: RGB; airy: RGB; past: RGB; far: RGB; farFoot: RGB; stroke: RGB; strokeFoot: RGB };
/** Neutral greys, brand-independent. */
export const WAVE_COLORS: WaveColors = { quiet: hex("#3C4043"), airy: hex("#73787B"), past: hex("#4A4E50"), far: hex("#1C1E20"), farFoot: hex("#0C0D0E"), stroke: hex("#474B4E"), strokeFoot: hex("#2A2D2F") };
export type WaveformOptions = {
  song: WaveSource; theme: Theme; colors?: Partial<WaveColors>; camera: (t: number) => Camera;
  /** x of bar 0 (without phase), axis height, spacing, phase; bars before 0 and the x where the row ends. */
  axis: { x: number; y: number; step: number; phase?: number; before?: number; until: number };
  readAt: (x: number) => number; headAt: (t: number) => readonly [number, number];
  /** The moment it stands up, and when it is no longer drawn. */
  wave: number; end: number;
  /** Optional: the bars nearest to these strokes become them between the two times; the others go. */
  gather?: { span: readonly [number, number]; stems: readonly Stem[]; left: number; right: number; base: number; writtenAt: (x: number) => number };
};
export const makeWaveform = (o: WaveformOptions) => {
  const { song, theme: C, axis, readAt, headAt, gather: G } = o;
  const N = { ...WAVE_COLORS, ...o.colors };
  const FIRST = -(axis.before ?? 14);
  const LAST = Math.ceil((axis.until - axis.x) / axis.step);
  /** Loudness sets a bar's size; the mids and highs push it up, the bass pushes it down and makes it wider. */
  const BARS = Array.from({ length: LAST - FIRST + 1 }, (_, k) => {
    const x = axis.x + (FIRST + k) * axis.step + (axis.phase ?? 0);
    const at = readAt(x);
    const f = song.heard(at);
    const e = clamp((f.amp - 0.12) / 0.88) ** 1.9;
    let stem = -1;
    if (G && x > G.left - 40 && x < G.right + 30) G.stems.forEach((s, i) => (stem < 0 || Math.abs(s.mid - x) < Math.abs(G.stems[stem].mid - x) ? (stem = i) : 0));
    return { x, at, stem, up: 8 + 285 * e * (0.3 + 0.45 * f.mid + 0.35 * f.high), down: 8 + 265 * e * (0.26 + 0.74 * f.low), w: 6 + 7.5 * f.low * e + 2 * f.mid, air: f.high };
  });
  const gathering = (t: number, lag = 0) => (G ? ease(t, G.span[0] + lag, G.span[1] - 0.24 + lag, E.inOut) : 0);
  /** The drum runs out through the part that has not been played yet, away from the light. */
  const RIPPLES = song.kicks.filter((k) => k > o.wave - 0.01 && k < (G ? G.span[0] : o.end) - 0.05).map((k) => [k, headAt(k)[0]] as const);
  const ripple = (t: number, x: number) => {
    let sum = 0;
    for (const [k, from] of RIPPLES) {
      const far = x - from;
      const u = t - k - far / 5200;
      if (u > 0 && u < 0.6 && far > -20) sum += (1 - Math.exp(-u / 0.018)) * Math.exp(-u / 0.13) * Math.exp(-far / 1500);
    }
    return sum;
  };
  const draw = (d: DrawList, t: number) => {
    if (t < o.wave - 0.04 || t > o.end) return;
    const x0 = headAt(o.wave)[0];
    const c = o.camera(t);
    const quiet = G ? 1 - ease(t, G.span[0] - 0.1, G.span[0] + 0.4, E.inOut) : 1;
    // A second, distant reading of the low end, far behind the focal plane.
    if (quiet > 0) for (let i = 0; i < BARS.length; i += 2) {
      const b = BARS[i];
      const up = smooth(0, 1, spring(t, o.wave + 0.12 + Math.abs(b.x - x0) / 4200, 2.6, 0.9));
      if (up > 0.01) d.rect(b.x + 13, axis.y, 17, (b.down * 2.1 + 20) * up, { z: -430, r: 7, fill: N.far, fill2: N.farFoot, alpha: 0.75 * quiet });
    }
    for (const b of BARS) {
      const up = spring(t, o.wave + Math.abs(b.x - x0) / 5600, 4.6, 0.78);
      if (up <= 0) continue;
      const since = t - b.at;
      const past = smooth(-0.012, 0.012, since);
      const near = past * Math.exp(-Math.max(0, since) / 0.15);
      const warm = past * Math.exp(-Math.max(0, since) / 0.19);
      // Once heard, it settles: lower, neutral, out of the way.
      const heard = past * (1 - Math.exp(-Math.max(0, since) / 0.3));
      // The bar under the light answers the level that is actually sounding.
      const kick = 1 + near * (0.1 + 0.3 * song.loud(t)) + 0.42 * ripple(t, b.x) * (1 - past);
      let hUp = b.up * up * kick * (1 - 0.4 * heard);
      let hDn = b.down * up * kick * (1 - 0.4 * heard);
      const s = G && b.stem >= 0 ? G.stems[b.stem] : null;
      // Gathering: strokes find their place from the left, the way they will be read.
      const lag = s && G ? 0.24 * clamp((s.mid - G.left) / (G.right - G.left)) : 0;
      const k = gathering(t, lag);
      const far = clamp((b.x - c.x) / 2600);
      let color = mixc(mixc(N.quiet, N.airy, b.air), N.past, past);
      color = mixc(mixc(mixc(color, C.silver, 0.5 * ripple(t, b.x) * (1 - past)), C.accent, warm), C.hot, near * 0.85);
      let a = lerp(1, 0.5, far) * lerp(0.72, 1, clamp(b.w / 13)) * (1 - 0.55 * heard);
      if (!s || !G) {
        a *= 1 - k;
        if (a > 0.003) d.rect(b.x, axis.y + (hUp - hDn) / 2, b.w, Math.max(b.w, (hUp + hDn) * (1 - 0.8 * k)), { r: b.w / 2, fill: color, fill2: mixc(color, C.black, 0.42), alpha: a, lit: 0.25, glow: glow(C, 0.34 * near) });
        continue;
      }
      if (t > G.writtenAt(s.mid) + 0.03) continue;
      hUp = lerp(hUp, G.base + s.y1 - axis.y, k);
      hDn = lerp(hDn, axis.y - G.base - s.y0, k);
      const w = lerp(b.w, s.w, k ** 1.6);
      const y = axis.y + (hUp - hDn) / 2;
      d.rect(lerp(b.x, s.x + s.skew * (y - G.base), k), y, w, hUp + hDn, { r: lerp(b.w / 2, 0.5, k), skew: s.skew * k, fill: mixc(color, N.stroke, k), fill2: mixc(mixc(color, C.black, 0.42), N.strokeFoot, k), alpha: lerp(a, 1, k), lit: 0.25 + 0.4 * k, glow: glow(C, 0.34 * near * (1 - k)) });
    }
  };
  return { bars: BARS, ripple, draw };
};

/** The rail the light lands on. It runs out just in time to catch it. head: x of the light. done: 0..1 while the recording takes over. */
export const rail = (d: DrawList, t: number, o: { x: number; y: number; w: number; land: number; head: number; done: number; from?: number; to?: number; theme: Theme }) => {
  const C = o.theme;
  const run = ease(t, o.from ?? o.land - 0.2, o.to ?? o.land + 0.16, E.out);
  if (run <= 0 || o.done >= 1) return;
  const w = o.w * run;
  d.rect(o.x + w / 2, o.y, w, 7, { r: 3.5, fill: C.faint, alpha: 1 - o.done });
  if (t <= o.land) return;
  const len = o.head - o.x;
  d.line(40, (u) => {
    const near = Math.exp(-(len * (1 - u)) / 90);
    return { p: [o.x + len * u, o.y, 0.5], w: 3.5, c: mixc(mixc(C.silver, C.accent, clamp(u * 1.4)), C.hot, near * 0.7), a: 1 - o.done, g: glow(C, 0.03 + 0.3 * near) };
  });
};
