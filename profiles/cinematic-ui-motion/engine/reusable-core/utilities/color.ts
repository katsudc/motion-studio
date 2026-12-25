/**
 * Colour in linear light. Every colour the engine mixes has been through hex() first.
 *
 * Origin: src/feel-every-beat-v2/engine/draw.ts
 * Extraction: verbatim
 */
export type RGB = readonly [number, number, number];
/** sRGB hex to linear light. */
export const hex = (h: string): RGB => {
  const c = (i: number) => {
    const v = parseInt(h.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return [c(1), c(3), c(5)];
};
export const mul = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
export const mixc = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
