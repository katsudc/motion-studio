/**
 * Cards along a rail, passed by the camera rather than moved past it.
 *
 * Origin: GLIDE and shelfGlide in src/feel-every-beat-v2/world.ts, sheen in shelf() of src/feel-every-beat-v2/scenes/shelf.ts, shelfGlide in src/music-first/premium/world.ts
 * Extraction: parametrised, numbers unchanged
 */
import { ease, type Ease } from "../animation/curves";
import { push, travel } from "../animation/keyframes";
import { clamp, lerp, smooth } from "../utilities/math";

/** Quick to speed, long to settle: the approved glide. */
export const GLIDE: Ease = (x) => 1 - (1 - x ** 1.9) ** 2.6;
export const glide = (t: number, [a, b]: readonly [number, number]) => ease(t, a, b, GLIDE);
/** One glide that never stops, pushed forward by drum hits. pushes: time, strength (0.75 to 0.9), length (0.12 to 0.13). */
export const drivenGlide = ([a, b]: readonly [number, number], pushes: readonly (readonly [at: number, strength: number, length: number])[]) =>
  travel(a, b, (t) => {
    const u = clamp((t - a) / (b - a));
    return u ** 1.1 * (1 - u) ** 1.35 * (1 + pushes.reduce((s, [at, k, len]) => s + k * push(t, at, len), 0));
  });
/** A reflection crosses each card as the lens passes it. x: the card, from and to: the ends of the ride, k: how far it has gone. */
export const passingSheen = (x: number, from: number, to: number, k: number, amount: number) => [((x - lerp(from, to, k)) / 420) * 1.1 + 0.2, 0.02 * amount] as const;
/** How far the cards that were not chosen have fallen back. */
export const fallBack = (t: number, select: number, e: Ease) => ease(t, select - 0.05, select + 0.42, e);
export const labelAlpha = (t: number, from: number, back: number) => smooth(from, from + 0.4, t) * (1 - clamp(back * 1.6));
