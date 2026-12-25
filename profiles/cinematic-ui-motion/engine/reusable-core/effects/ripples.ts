/**
 * Rings that run out from a press: uneven around their circle and gone in under half a second.
 *
 * Origin: button() in src/feel-every-beat-v2/scenes/shelf.ts
 * Extraction: parametrised, numbers unchanged
 */
import { E } from "../animation/curves";
import type { DrawList } from "../compositing/drawlist";
import { glow, type Theme } from "../configuration/theme";
import { mixc } from "../utilities/color";
import { lerp, prog } from "../utilities/math";

/** delay after the press, reach in radii, brightness, the side that catches the light (radians). */
export type Ring = readonly [delay: number, reach: number, brightness: number, lean: number];
export const RINGS: readonly Ring[] = [[0, 1.5, 0.5, 0.7], [0.055, 0.95, 0.24, 2.6]];
export const ripples = (d: DrawList, t: number, o: { x: number; y: number; r: number; press: number; theme: Theme; rings?: readonly Ring[]; seconds?: number }) => {
  const C = o.theme;
  for (const [delay, reach, a0, lean] of o.rings ?? RINGS) {
    const at = o.press + delay;
    const u = prog(t, at, at + (o.seconds ?? 0.46));
    if (u <= 0 || u >= 1) continue;
    const r = o.r * (1 + reach * E.out(u) * 0.62);
    d.line(96, (v) => {
      const a = v * Math.PI * 2;
      const side = 0.5 + 0.5 * Math.cos(a - lean);
      const rr = r * (1 + 0.018 * (1 - u) * Math.sin(a * 3 + lean * 2));
      return { p: [o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr, 3], w: lerp(0.35, 1.15, side) * (1 - 0.6 * u), c: mixc(C.accent, C.soft, side * 0.6), a: a0 * (1 - u) ** 1.7 * (0.12 + 0.88 * side ** 2), g: glow(C, 0.1 * side * (1 - u)) };
    });
  }
};
