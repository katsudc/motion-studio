/**
 * Curves through points: even spacing, and a smoothed path whose curvature changes gradually.
 *
 * Origin: src/feel-every-beat-v2/world.ts
 * Extraction: verbatim (P2 exported)
 */
import { clamp, lerp } from "./math";

const cr = (a: number, b: number, c: number, d: number, u: number) =>
  0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3);
export type P2 = readonly [number, number];
/** Even spacing along a polyline. */
export const even = (line: readonly P2[], n: number): P2[] => {
  const c = [0];
  for (let i = 1; i < line.length; i++) c.push(c[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const out: P2[] = [];
  let j = 1;
  for (let i = 0; i < n; i++) {
    const s = (c[c.length - 1] * i) / (n - 1);
    while (j < line.length - 1 && c[j] < s) j++;
    const k = clamp((s - c[j - 1]) / Math.max(1e-9, c[j] - c[j - 1]));
    out.push([lerp(line[j - 1][0], line[j][0], k), lerp(line[j - 1][1], line[j][1], k)]);
  }
  return out;
};
/** A curve through the points whose curvature changes gradually. Both ends keep their place and heading. */
export const flowing = (P: readonly P2[], before: P2, beyond: P2, n = 600, width = 20, rounds = 3): P2[] => {
  const g = (i: number) => (i < 0 ? before : i >= P.length ? beyond : P[i]);
  const raw: P2[] = [];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 60; k++) raw.push([0, 1].map((a) => cr(g(i - 1)[a], g(i)[a], g(i + 1)[a], g(i + 2)[a], k / 60)) as unknown as P2);
  raw.push(P[P.length - 1]);
  let path = even(raw, n);
  for (let round = 0; round < rounds; round++) {
    const from = path;
    const [a, z] = [from[0], from[n - 1]];
    const p = (i: number): P2 => (i < 0 ? [2 * a[0] - from[-i][0], 2 * a[1] - from[-i][1]] : i >= n ? [2 * z[0] - from[2 * n - 2 - i][0], 2 * z[1] - from[2 * n - 2 - i][1]] : from[i]);
    path = from.map((_, i) => {
      let [x, y] = [0, 0];
      for (let k = -width; k <= width; k++) {
        x += p(i + k)[0];
        y += p(i + k)[1];
      }
      return [x / (2 * width + 1), y / (2 * width + 1)] as const;
    });
  }
  return even(path, n);
};

/** Running length along a polyline, and the place at a given length. (Repeated inline as RISE/CLIMB/flight in the original scenes; collected here.) */
export const measured = (p: readonly P2[]) => {
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const total = s[s.length - 1];
  const at = (length: number): P2 => {
    let i = 1;
    while (i < p.length - 1 && s[i] < length) i++;
    const k = clamp((length - s[i - 1]) / Math.max(1e-6, s[i] - s[i - 1]));
    return [lerp(p[i - 1][0], p[i][0], k), lerp(p[i - 1][1], p[i][1], k)];
  };
  return { p, s, total, at };
};
