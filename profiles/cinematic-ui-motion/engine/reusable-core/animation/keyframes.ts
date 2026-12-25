/**
 * Value tracks, and progress made from a speed curve.
 *
 * Origin: src/feel-every-beat-v2/engine/math.ts (track), src/music-first/kit/rig.ts (travel, push)
 * Extraction: verbatim (Key exported)
 */
import { clamp, lerp } from "../utilities/math";
import { E, type Ease } from "./curves";

export type Key = readonly [time: number, value: number, ease?: Ease];
/** Value track. Each key carries the curve used to reach it. */
export const track = (t: number, keys: readonly Key[]) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [b, vb, e = E.inOut] = keys[i];
    if (t < b) {
      const [a, va] = keys[i - 1];
      return lerp(va, vb, e((t - a) / (b - a)));
    }
  }
  return keys[keys.length - 1][1];
};

/** Progress 0..1 from a speed curve: how movement is given a rhythm without ever stopping. */
export const travel = (a: number, b: number, speed: (t: number) => number) => {
  const N = 800;
  const sum = [0];
  for (let i = 0; i < N; i++)
    sum.push(sum[i] + Math.max(0, speed(a + ((i + 0.5) / N) * (b - a))));
  return (t: number) => {
    const x = clamp((t - a) / (b - a)) * N;
    const i = Math.min(N - 1, Math.floor(x));
    return lerp(sum[i], sum[i + 1], x - i) / sum[N];
  };
};
/** A soft push that begins on the drum and is spent in about a fifth of a second. */
export const push = (t: number, at: number, len = 0.11) => {
  const x = (t - at) / len;
  return x <= 0 ? 0 : x * Math.exp(1 - x);
};
