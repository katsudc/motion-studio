/**
 * A bar that hesitates, then commits: it climbs to a line, leans on it, and goes through. And ordinary chart bars that flash as they stand up.
 *
 * Origin: filled in src/feel-every-beat-v2/scenes/parts.ts; the chosen bar and the week in src/feel-every-beat-v2/scenes/stats.ts
 * Extraction: parametrised, numbers unchanged
 */
import { bezier, E, ease } from "../animation/curves";
import { hit, spring } from "../animation/springs";
import type { DrawList } from "../compositing/drawlist";
import { glow, halo, type Theme } from "../configuration/theme";
import { mixc, mul } from "../utilities/color";
import { clamp, lerp, prog, smooth } from "../utilities/math";

const RISE = bezier(0.42, 0, 0.3, 1);
const SURGE = bezier(0.55, 0, 0.24, 1);
/** cues: starts, meets the line, full. line: where it hesitates, as a share of the height. */
export const hesitate = (t: number, [a, b, c]: readonly [number, number, number], line: number, surge = SURGE) => (line - 0.05) * ease(t, a, b + 0.02, RISE) + 0.05 * prog(t, b - 0.08, b + 0.1) + (1 - line) * ease(t, b + 0.06, c, surge);

/** Dark at the foot, saturated in the body, near white only where it is moving. */
export const meterBar = (d: DrawList, t: number, f: number, o: { x: number; base: number; w: number; h: number; z?: number; line: number; full: number; flow: readonly [number, number]; theme: Theme }) => {
  if (f <= 0) return;
  const C = o.theme;
  const h = Math.max(5, o.h * f);
  const over = smooth(o.line - 0.02, 1, f);
  const peak = hit(t, o.full - 0.01, 0.1);
  const z = o.z ?? 0;
  d.bar(o.x, o.base, o.w, h, { z: z + 2, r: 8, full: o.h, edge: lerp(9, 34, over), heat: 0.55 + 0.45 * over, flow: o.h * lerp(-0.4, 1.4, ease(t, o.flow[0], o.flow[1], E.inOutSoft)), foot: C.foot, body: C.accent, hot: C.hot, white: 0.02 * peak, glow: glow(C, 0.26 + 0.28 * over + 0.34 * peak) });
  d.rect(o.x, o.base + h - 1.6, o.w - 4, 3.2, { z: z + 3, r: 1.6, fill: C.hot, glow: glow(C, 0.7, C.soft), alpha: 0.95 });
};
/** One bar of a chart. It flashes just after its own moment. own: brighter when it is about to be chosen. */
export const chartBar = (d: DrawList, t: number, at: number, o: { x: number; base: number; w: number; h: number; z?: number; alpha?: number; own?: number; theme: Theme }) => {
  const C = o.theme;
  const flash = hit(t, at + 0.03, 0.11);
  const up = spring(t, at - 0.02, 5.4, 0.78);
  if (up <= 0.002) return;
  const h = o.h * up;
  const c = mixc(mul(C.bar, o.own ?? 1), C.silver, clamp(flash * 1.15));
  d.rect(o.x, o.base + h / 2, o.w, h, { alpha: o.alpha ?? 1, z: o.z ?? 0, r: 8, fill: mul(c, 1.25), fill2: mul(c, 0.72), lit: 0.8, stroke: C.ink, strokeA: 0.1, strokeW: 1.2, topLight: 1, glow: halo(C, flash * 0.12) });
};
