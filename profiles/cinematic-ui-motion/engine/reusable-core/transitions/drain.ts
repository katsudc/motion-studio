/**
 * A disc that is drawn out into the stroke it throws: a drop that thins from the root while the light runs on ahead.
 *
 * Origin: button() in src/feel-every-beat-v2/scenes/shelf.ts
 * Extraction: parametrised, numbers unchanged
 */
import { E, ease } from "../animation/curves";
import type { DrawList } from "../compositing/drawlist";
import { glow, type Theme } from "../configuration/theme";
import { mixc, type RGB } from "../utilities/color";
import { clamp, lerp, smooth, type V3 } from "../utilities/math";

/** 0 before it leaves, 1 when the disc is spent. */
export const drained = (t: number, emerge: number) => ease(t, emerge - 0.045, emerge + 0.27, E.inOut);
/** r: radius of the disc now. tail(s): where the light was at time s. unit: world units per pixel. */
export const drainInto = (d: DrawList, t: number, o: { emerge: number; r: number; tail: (s: number) => V3; unit: number; body: RGB; foot: RGB; theme: Theme }) => {
  const { emerge, tail: at, body, foot, theme: C } = o;
  const drawn = drained(t, emerge);
  const now = Math.max(t, emerge);
  const left = o.r * (1 - drawn) ** 1.25;
  const seat = at(emerge);
  d.rect(seat[0], seat[1], 2 * left, 2 * left, { r: left, z: 0.2, fill: body, fill2: foot, glow: glow(C, 0.14) });
  d.line(72, (v) => {
    // Drawn to a point at first, like anything soft that is pulled; then the point runs away with it.
    const w = Math.max(0.985 * left * (1 - v) ** lerp(0.62, 1.7, clamp(drawn * 1.5)), 6.5 * o.unit * smooth(0, 0.12, drawn));
    return { p: at(lerp(emerge, now, v)), w, c: mixc(body, foot, 0.35), core: mixc(C.soft, C.hot, v), k: smooth(0.25, 0.75, drawn) * (0.35 + 0.6 * v), a: smooth(0.04, 0.3, drawn) * (1 - smooth(0.72, 1, drawn)), g: glow(C, 0.16) };
  });
};
