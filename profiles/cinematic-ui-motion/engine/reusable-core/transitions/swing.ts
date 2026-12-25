/**
 * Cards that arrive in depth: one swings open like a door along a line of light, its neighbours unfold from behind it.
 *
 * Origin: swing, hinge, lead, shelf in src/feel-every-beat-v2/scenes/shelf.ts
 * Extraction: parametrised, numbers unchanged
 */
import { E, ease } from "../animation/curves";
import type { DrawList } from "../compositing/drawlist";
import { clamp, lerp, prog, smooth, type V3 } from "../utilities/math";

/** A card hinged on its right edge. It starts just past edge-on (97 degrees): at first there is only a line. */
export const makeSwing = (o: { right: number; y: number; size: number; radius: number; begin: number; seconds?: number; from?: number }) => {
  const { right, y, size, radius, begin, seconds = 0.72, from = 97 } = o;
  const half = size / 2;
  const angle = (t: number) => from * (1 - ease(t, begin, begin + seconds, E.door));
  const hinge = (t: number) => { const a = (angle(t) * Math.PI) / 180; return { c: Math.cos(a), s: Math.sin(a) }; };
  return {
    angle, hinge,
    draw: (d: DrawList, tile: number, t: number, gone = 0) => {
      if (t < begin) return;
      const { c, s } = hinge(t);
      const lit = 1 - ease(t, begin, begin + 0.6, E.out);
      d.cover(tile, right - half * c, y, size, radius, {
        turn: angle(t), z: -half * s - 1, alpha: smooth(begin, begin + 0.05, t) * (1 - gone), tint: lerp(0.35, 0.96, ease(t, begin, begin + 0.5, E.inOut)),
        edge: 0.22 + 0.5 * lit, sheen: [lerp(1.3, -1.5, ease(t, begin + 0.05, begin + 0.62, E.inOut)), 0.06 * Math.sin(Math.PI * prog(t, begin, begin + 0.62))], emit: 0.12 * lit,
      });
    },
    /** A light that reached the top of the hinge at time topped rides the free corner and slides down the far edge as it goes out. now: the moment whose angle the edge has. */
    corner: (t: number, topped: number, now = t): V3 => {
      const { c, s } = hinge(now);
      const over = ease(t, topped, topped + 0.34, E.inOutSoft);
      const down = 300 * ease(t, topped + 0.22, topped + 0.62, E.inOut);
      return [right - size * c * over, y + half - lerp(radius, 0, clamp(over * 6)) - down, -size * s * over];
    },
  };
};

/** Neighbours come from depth, nearest first. side: -1 left, 1 right. back: 0..1 when another card has been chosen and this one falls out of focus. */
export const unfold = (t: number, at: number, side: number, back = 0, seconds = 0.78) => {
  const a = ease(t, at, at + seconds, E.pull);
  const far = 1 - a;
  return { shown: a > 0, dx: side * 190 * far, turn: -side * 52 * far, z: -620 * far - 260 * back, alpha: clamp(a * 2.6) * (1 - smooth(0.25, 0.95, back)), tint: lerp(0.3, 0.94, a) * (1 - 0.6 * back) };
};
