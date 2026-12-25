/**
 * One outline that never breaks: a bar takes a breath, folds to a bead and springs open as a capsule; a point opens into a pill and closes again.
 *
 * Origin: metrics() in src/feel-every-beat-v2/scenes/stats.ts, slogan() in src/feel-every-beat-v2/scenes/title.ts and src/music-first/premium/slogan.ts
 * Extraction: the geometry was lifted out of the scenes and parametrised, numbers unchanged
 */
import { bezier, E, ease } from "../animation/curves";
import { spring } from "../animation/springs";
import { clamp, lerp } from "../utilities/math";

const FOLD = bezier(0.7, 0, 0.3, 1);
/** y0: centre of the bar, y1: centre of the capsule. While opened is below 0.001 draw it as a bar, afterwards as a capsule. */
export const foldToCapsule = (t: number, o: { fold: readonly [number, number]; open: number; bar: { w: number; h: number; y: number }; bead: number; capsule: { w: number; h: number; y: number } }) => {
  const [a, b] = o.fold;
  const fold = ease(t, a + 0.02, b, FOLD);
  const opened = spring(t, o.open - 0.01, 4.7, 0.8);
  const tall = spring(t, o.open - 0.01, 5.8, 0.74);
  return {
    fold, opened,
    w: lerp(lerp(o.bar.w, o.bead, fold), o.capsule.w, opened),
    h: lerp(lerp(o.bar.h * (1 + 0.035 * Math.sin(Math.PI * clamp((t - a) / 0.07))), o.bead, fold), o.capsule.h, tall),
    y: lerp(o.bar.y, o.capsule.y, ease(t, a, b + 0.04, E.inOut)),
    heat: 1 - ease(t, o.open - 0.01, o.open + 0.16, E.out),
  };
};

/** A point at x becomes a pill that grows to the right, in one or two steps, and closes back into a disc. */
export const pointToPill = (t: number, o: { x: number; point: number; pill: { right: number; h: number }; open: number; close: readonly [number, number]; /** First stop of the right edge, and when it goes on to the second. */ first?: number; more?: number; pace?: number; damp?: number }) => {
  const opened = spring(t, o.open + 0.03, o.pace ?? 3.5, o.damp ?? 0.86);
  const tall = spring(t, o.open, 4.6, 0.8);
  const knob = spring(t, o.open - 0.05, 5.2, 0.78);
  const close = ease(t, o.close[0], o.close[1] - 0.02, E.whip);
  const shut = ease(t, o.close[1] - 0.2, o.close[1], E.inOut);
  const h = lerp(o.point * 2, o.pill.h, tall) * (1 - 0.36 * shut);
  const far = o.first === undefined || o.more === undefined ? lerp(o.x + h / 2, o.pill.right, opened) : lerp(lerp(o.x + h / 2, o.first, opened), o.pill.right, spring(t, o.more, 4.4, 0.8));
  const right = lerp(far, o.x + h / 2, close);
  const left = o.x - h / 2;
  return { left, right, w: right - left, mid: (left + right) / 2, h, alpha: clamp(tall * 1.6) * (1 - shut), knob, close, shut };
};
