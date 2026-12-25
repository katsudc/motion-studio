/** CONFIRM. A point opens into a pill, the line inside is uncovered by its edge, a plus becomes a tick, and it closes into a disc again. */
import { confirmButton, E, ease, hit, lamp, lerp, makeRig, mul, pointToPill, smooth } from "../reusable-core";
import { FLAT, scene, specimen, theme as C } from "./common";

const X = -357, H = 146, Q = { open: 0.4, text: 0.55, tap: 1.7, close: [2.3, 2.75] as const };
const camera = makeRig({ ...FLAT, x: X, fx: X, dist: 900, lens: 60 }, [[Q.open - 0.1, 1.1, E.whip, { x: 0, fx: 0, dist: 1160, lens: 24 }], [Q.close[0], 3, E.heavy, { x: X, fx: X, dist: 900 }]], 3.5, () => {}, [[Q.tap, -5]]);
export const Confirm = specimen(scene({
  camera,
  lights: (t) => ({ b: lamp([X, 0], 120), bCol: mul(C.accent, 0.1 + 1.4 * hit(t, Q.tap, 0.14)) }),
  draw: (d, t) => {
    const g = pointToPill(t, { x: X, point: 12, pill: { right: 430, h: H }, open: Q.open, close: Q.close });
    if (t > Q.open) d.rect(g.mid, 0, g.w, g.h, { alpha: g.alpha, r: g.h / 2, fill: mul(C.card, 0.95), fill2: C.glass, stroke: C.ink, strokeA: 0.24, strokeW: 1.5, topLight: 1, lit: 0.8 });
    confirmButton(d, t, { x: X, y: 0, r: lerp(12, 47, g.knob), tap: Q.tap, appear: Q.open + 0.12, birth: 1 - smooth(Q.open - 0.03, Q.open + 0.13, t), theme: C });
    d.text("Uncovered by its edge", X + 92 - 70 * (1 - ease(t, Q.text - 0.1, Q.text + 0.46, E.out)), -19, { size: 52, w: 600, track: -0.014, color: C.ink, z: 1, alpha: smooth(Q.text - 0.04, Q.text + 0.12, t) * (1 - smooth(0.7, 0.98, g.close)), clipX: [X + 60, Math.max(X + 61, g.right - 34), 24] });
  },
}));
