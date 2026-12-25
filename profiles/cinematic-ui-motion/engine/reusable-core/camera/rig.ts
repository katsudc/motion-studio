/**
 * One continuous camera built from overlapping moves.
 *
 * Origin: src/music-first/kit/rig.ts (makeRig); the same method as rough() and smoothed in src/feel-every-beat-v2/world.ts
 * Extraction: parametrised: the four constants became options, defaults unchanged
 */
import type { Camera } from "./view";
import { ease, type Ease } from "../animation/curves";
import { clamp, lerp } from "../utilities/math";

export type Span = readonly [number, number];
export type Move = readonly [
  from: number,
  to: number,
  ease: Ease,
  shot: Partial<Camera>,
];
/** The approved constants. hz: samples a second. lead: samples before zero. smoothing: half widths of the three box averages, in samples. tau: seconds to the peak of an impact nudge. */
export const RIG = { hz: 480, lead: 60, smoothing: [13, 11, 9], tau: 0.045 } as const;
export type RigOptions = { hz?: number; lead?: number; smoothing?: readonly number[]; tau?: number };

/** Impacts displace the camera a few units and let go within a fifth of a second. */
export const nudge = (t: number, at: number, size: number, tau: number = RIG.tau) => {
  const x = (t - at) / tau;
  return x <= 0 ? 0 : size * x * Math.exp(1 - x);
};

/**
 * One continuous camera. Every move blends the channels it names from wherever the last one has got to, and the result
 * passes through a short bell-shaped average, so nothing starts or stops with a jolt.
 */
export const makeRig = (
  start: Camera,
  moves: readonly Move[],
  seconds: number,
  follow: (t: number, c: Camera) => void,
  nudges: readonly (readonly [at: number, size: number])[],
  options: RigOptions = {},
) => {
  const { hz: HZ, lead: LEAD, smoothing, tau } = { ...RIG, ...options };
  const keys = Object.keys(start) as (keyof Camera)[];
  const n = Math.round(seconds * HZ) + LEAD * 2 + 1;
  let rows = Array.from({ length: n }, (_, i) => {
    const t = (i - LEAD) / HZ;
    const c = { ...start };
    for (const [a, b, e, shot] of moves) {
      if (t <= a) break;
      const k = ease(t, a, b, e);
      for (const key of keys) {
        const v = shot[key];
        if (v !== undefined) c[key] = lerp(c[key], v, k);
      }
    }
    follow(t, c);
    return keys.map((k) => c[k]);
  });
  for (const r of smoothing) {
    const sum = keys.map(() => 0);
    const pre = [
      sum.slice(),
      ...rows.map((row) => row.map((v, k) => (sum[k] += v))),
    ];
    rows = rows.map((_, i) => {
      const [a, b] = [Math.max(0, i - r), Math.min(n - 1, i + r)];
      return keys.map((_k, k) => (pre[b + 1][k] - pre[a][k]) / (b - a + 1));
    });
  }
  return (t: number): Camera => {
    const x = clamp(t * HZ + LEAD, 0, n - 1.001);
    const i = Math.floor(x);
    const c = {} as Camera;
    keys.forEach((k, j) => (c[k] = lerp(rows[i][j], rows[i + 1][j], x - i)));
    for (const [at, size] of nudges) c.dist += nudge(t, at, size, tau);
    return c;
  };
};
