/**
 * Lines that come into focus letter by letter.
 *
 * Origin: focusIn in src/feel-every-beat-v2/scenes/parts.ts; fit in src/feel-every-beat-definitive/catalog.ts
 * Extraction: verbatim
 */
import { E, ease } from "../animation/curves";
import type { DrawList, TextOpts } from "../compositing/drawlist";
import { clamp } from "../utilities/math";

/** Letters come into focus one after another: a short drift, sharp quickly. Give the result to text({ each }). */
export const focusIn =
  (t: number, at: number, step = 0.02, dur = 0.34, drift = 0.1, size = 40, from: "below" | "left" = "below"): NonNullable<TextOpts["each"]> =>
  (i) => {
    const k = ease(t, at + i * step, at + i * step + dur, E.out);
    const d = -(1 - k) * drift * size;
    return { alpha: clamp(k * 1.35), dy: from === "below" ? d : 0, dx: from === "left" ? d * 2.2 : 0, blur: (1 - k) ** 1.5 * 9 };
  };
/** The wanted size, unless the line is too long for its place. */
export const fit = (d: DrawList, s: string, size: number, w: number, max: number, track = 0) => size * Math.min(1, max / Math.max(1, d.measure(s, size, w, track)));
