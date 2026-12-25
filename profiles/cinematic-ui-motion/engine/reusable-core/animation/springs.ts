/**
 * Closed-form spring and impact decay: no state, exact at any time.
 *
 * Origin: src/feel-every-beat-v2/engine/math.ts
 * Extraction: verbatim
 */
/** Critically damped by default; lower damping gives the small, controlled overshoot. */
export const spring = (t: number, start: number, freq = 5.5, damp = 0.72) => {
  const x = t - start;
  if (x <= 0) return 0;
  const w = freq * Math.PI * 2 * 0.5;
  const k = Math.exp(-damp * w * x);
  if (damp >= 0.999) return 1 - k * (1 + w * x);
  const wd = w * Math.sqrt(1 - damp * damp);
  return 1 - k * (Math.cos(wd * x) + ((damp * w) / wd) * Math.sin(wd * x));
};
/** 1 at the hit, then an exponential fall. */
export const hit = (t: number, at: number, tail = 0.18) =>
  t < at ? 0 : Math.exp(-(t - at) / tail);
