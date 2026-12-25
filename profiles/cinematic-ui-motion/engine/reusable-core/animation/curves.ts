/**
 * Bezier curves and the named easing set.
 *
 * Origin: src/feel-every-beat-v2/engine/math.ts
 * Extraction: verbatim (one comment reworded)
 */
import { clamp, prog } from "../utilities/math";

/** cubic-bezier(x1, y1, x2, y2), solved by bisection so it is exact at any sub-frame time. */
export const bezier = (x1: number, y1: number, x2: number, y2: number) => {
  const f = (a: number, b: number, u: number) =>
    3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 26; i++) {
      const m = (lo + hi) / 2;
      if (f(x1, x2, m) < x) lo = m;
      else hi = m;
    }
    return f(y1, y2, (lo + hi) / 2);
  };
};
/** The approved curves. No single one is used for everything: arrivals, departures, camera and light each have their own. */
export const E = {
  /** Camera moves: leaves with intent, lands long. */
  fly: bezier(0.62, 0.02, 0.1, 1),
  /** Things arriving. */
  out: bezier(0.12, 0.9, 0.18, 1),
  /** Things leaving, or being pulled in. */
  in: bezier(0.72, 0, 0.92, 0.36),
  inOut: bezier(0.76, 0, 0.2, 1),
  inOutSoft: bezier(0.5, 0, 0.12, 1),
  /** The shelf: quick to speed, long to settle. The cover ticks are timed from it. */
  glide: bezier(0.3, 0.12, 0.2, 1),
  /** The bar filling: hesitates, then commits. */
  fill: bezier(0.5, 0.05, 0.35, 1),
  /** The big pullback: already moving when you notice it. */
  pull: bezier(0.42, 0, 0.12, 1),
  /** The full stop crossing the headline: arrives at speed, stops on the beat. */
  run: bezier(0.6, 0.05, 0.6, 0.98),
  wire: bezier(0.5, 0.1, 0.3, 1),
  /** Camera: a hard launch, then a long, exact landing. */
  whip: bezier(0.66, 0, 0.06, 1),
  /** Camera: heavier, for pullbacks. */
  heavy: bezier(0.5, 0, 0.1, 1),
  /** The light, jumping from word to word. */
  hop: bezier(0.36, 0, 0.22, 1),
  /** A door swinging open: free at first, then damped. */
  door: bezier(0.22, 0.3, 0.12, 1),
  linear: (x: number) => clamp(x),
  /** Digits. The sound design uses the same curve for its ticks. */
  quart: (x: number) => 1 - (1 - clamp(x)) ** 4,
};
export type Ease = (x: number) => number;
export const ease = (t: number, a: number, b: number, e: Ease = E.out) =>
  e(prog(t, a, b));
