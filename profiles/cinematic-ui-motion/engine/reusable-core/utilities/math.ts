/**
 * Vectors, blending and progress. Pure functions.
 *
 * Origin: src/feel-every-beat-v2/engine/math.ts
 * Extraction: verbatim
 */
export type V3 = readonly [number, number, number];
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const smooth = (a: number, b: number, t: number) => {
  const x = prog(t, a, b);
  return x * x * (3 - 2 * x);
};
