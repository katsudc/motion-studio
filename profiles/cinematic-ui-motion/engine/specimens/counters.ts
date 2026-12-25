/** COUNTERS AND METERS. A bar hesitates and commits, folds into a capsule, and two kinds of mechanical counter run. */
import { capsule, chartBar, E, ease, foldToCapsule, focusIn, glow, hesitate, hit, lamp, lerp, makeRig, meterBar, mixc, mul, rolling, settling, smooth } from "../reusable-core";
import { FLAT, scene, specimen, theme as C } from "./common";

const BAR = { x: -300, base: -190, w: 64, h: 380 };
const Q = { chart: [0.1, 0.22, 0.34, 0.46, 0.58], fill: [0.8, 1.25, 1.7] as const, fold: [2.0, 2.24] as const, open: 2.3, count: [2.5, 3.5] as const, second: 2.9, rest: [3.3, 3.5, 3.7] };
const LINE = 0.66;
const camera = makeRig({ ...FLAT, x: -120, y: 40, dist: 1200, yaw: 14, pitch: 10, lens: 40 }, [
  [0, 1.4, E.fly, { x: -90, y: 0, dist: 1040, yaw: -4, pitch: 2, fx: BAR.x }],
  [2.0, 2.8, E.inOut, { x: 0, y: 0, dist: 1240, yaw: 0, pitch: 0, fx: 0, lens: 24 }],
], 5, () => {}, [[Q.fill[2], 8]]);
const flowing = (t: number, [a, b]: readonly number[]) => smooth(a, a + 0.1, t) * (1 - smooth(b - 0.12, b + 0.3, t));

export const Counters = specimen(scene({
  camera,
  lights: (t) => { const f = hesitate(t, Q.fill, LINE); return { a: lamp([BAR.x, BAR.base + BAR.h * f], 118, 26), aCol: mul(mixc(C.accent, C.soft, 0.25), 3.2 * f * (1 - ease(t, 2.1, 2.4))) }; },
  draw: (d, t) => {
    const gone = ease(t, Q.fold[0] - 0.04, Q.fold[1] + 0.06, E.in);
    if (gone < 1) {
      d.rect(BAR.x + 295, 0, 790, 560, { z: -20 - 500 * gone, alpha: 1 - gone, r: 48, fill: mul(C.panel, 1.12), fill2: mul(C.panel, 0.8), stroke: C.ink, strokeA: 0.13, strokeW: 1.5, topLight: 1, lit: 1 });
      [0.45, 0.62, 0.36, 0.74, 0.55].forEach((v, i) => chartBar(d, t, Q.chart[i], { x: BAR.x + 118 * (i + 1), base: BAR.base, w: BAR.w, h: v * BAR.h, z: -500 * gone, alpha: 1 - gone, theme: C }));
    }
    if (t < Q.fold[0]) return meterBar(d, t, hesitate(t, Q.fill, LINE), { ...BAR, line: LINE, full: Q.fill[2], flow: [Q.fill[1], Q.fill[2] + 0.1], theme: C });
    const X = lerp(BAR.x, -240, ease(t, Q.fold[1], Q.open + 0.3, E.inOut));
    const g = foldToCapsule(t, { fold: Q.fold, open: Q.open, bar: { ...BAR, y: BAR.base + BAR.h / 2 }, bead: 46, capsule: { w: 400, h: 150, y: 0 } });
    if (g.opened < 0.001) return d.bar(X, g.y - g.h / 2, g.w, g.h, { r: lerp(8, 23, g.fold), full: g.h * 1.02, edge: 34 + 30 * g.fold, heat: 1, flow: -200, foot: mixc(C.foot, C.soft, g.fold), body: mixc(C.accent, C.soft, g.fold), hot: C.hot, white: 0.75 * g.fold, glow: glow(C, 0.75 + 0.5 * g.fold) });
    const on = ease(t, Q.open + 0.12, Q.open + 0.32, E.out);
    capsule(d, X, g.y, g.w, g.h, { theme: C, heat: g.heat, to: 0.72 * ease(t, Q.count[0], Q.count[1], E.inOutSoft), live: flowing(t, Q.count), done: hit(t, Q.count[1] - 0.05, 0.22) });
    rolling(d, t, Q.count, "384", [14, 9, 4], X, g.y - 27, 76, { theme: C, alpha: on, z: 6, blur: (1 - on) * 8 });
    d.text("rolling", X, -150, { size: 38, w: 500, align: "center", color: C.silver, each: focusIn(t, Q.open + 0.2, 0.02, 0.32, 0.12, 38) });
    const s = ease(t, Q.second, Q.second + 0.4, E.out);
    if (s > 0) {
      capsule(d, 240, 0, lerp(150, 400, s), 150, { theme: C, alpha: s, to: ease(t, Q.second + 0.1, Q.rest[2], E.inOutSoft), live: flowing(t, [Q.second + 0.1, Q.rest[2]]), done: hit(t, Q.rest[2], 0.22) });
      settling(d, t, Q.second + 0.1, Q.rest, "512", [12, 6, 3], 240, -27, 76, { theme: C, alpha: s, z: 6, blur: (1 - s) * 8 });
      d.text("settling", 240, -150, { size: 38, w: 500, align: "center", color: C.silver, each: focusIn(t, Q.second + 0.2, 0.02, 0.32, 0.12, 38) });
    }
  },
}));
