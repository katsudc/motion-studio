/** PRESS. A finger that is never shown, two rings, and a disc that leaves as light and lands on a rail at the speed it will coast at. */
import { type Camera as Cam, E, ease, energyStroke, flightPool, focusIn, inFrame, lamp, makeCoast, makeFlight, makePlayhead, makeRig, mul, pressButton, pressLight, rail, smooth, track, type V3 } from "../reusable-core";
import { FLAT, scene, specimen, theme as C } from "./common";

const B = { x: 0, y: 0, r: 58 };
const RAIL = { x: 2200, y: 260, w: 1240 };
const Q = { appear: 0.3, arm: 1.24, press: 1.4, release: 1.47, emerge: 1.57, land: 2.4, wave: 9, gather: [9, 9.5] as const, toss: 9.6, dot: 9.8, leave: 10, arrive: 11 };
const camera: (t: number) => Cam = makeRig({ ...FLAT, dist: 900, yaw: -14, pitch: 9, lens: 34 }, [
  [0.2, 1.2, E.whip, { dist: 440, yaw: -12, pitch: 9, lens: 24, edge: 3 }],
  [Q.press, Q.press + 0.22, E.out, { dist: 470, yaw: -7, pitch: 5 }],
  [Q.press + 0.1, Q.land + 0.02, E.pull, { x: RAIL.x + RAIL.w / 2 - 60, y: RAIL.y, fx: RAIL.x + RAIL.w / 2, fy: RAIL.y, dist: 1640, yaw: 0, pitch: 0, lens: 26, edge: 0 }],
], 4, () => {}, [[Q.press, -7], [Q.land, 8]]);
const { coast } = makeCoast({ x: RAIL.x, land: Q.land, wake: Q.wave, v: 3600, tau: 0.2, creep: 60, speed: 420 });
const soft = (x: number) => x * x * (3 - 2 * x);
const flight = makeFlight({
  camera, from: [B.x, B.y], to: [RAIL.x, RAIL.y], depart: Q.emerge, land: Q.land, landing: 3600, path: [[1040, 420], [1190, 262], [1420, 210], [1540, 340], [1400, 560], [1040, 720], [620, 740], [330, 660]],
  speed: (u) => track(u, [[0, 0.7], [0.25, 1, soft], [0.4, 0.7, soft], [0.7, 1.6, soft], [1, 0, soft]]), after: (t): V3 => [coast(t), RAIL.y, 0],
});
const unit = (t: number) => camera(t).dist / 1600;
const playhead = makePlayhead({ Q, at: flight.lightAt, unit, y: RAIL.y, base: RAIL.y - 64, cap: 128, stop: 12, theme: C });

export const Press = specimen(scene({
  camera,
  lights: (t) => { const flying = t > Q.emerge; return { b: lamp(flying ? flight.lightAt(t) : [B.x, B.y], flying ? 120 : 84), bCol: mul(C.accent, 2.6 * (flying ? 1 : pressLight(t, Q.press))) }; },
  room: (t) => (t > Q.emerge && t < Q.land ? flightPool(inFrame(camera, t, flight.lightAt(t)), flight.speed(t), smooth(Q.emerge, Q.emerge + 0.1, t) * (1 - smooth(Q.land - 0.1, Q.land, t))) : {}),
  draw: (d, t) => {
    const away = ease(t, Q.emerge - 0.06, Q.emerge + 0.46, E.inOut);
    if (away < 1) {
      const o = { z: -420 * away, alpha: 1 - away };
      d.rect(0, 20, 760, 340, { ...o, r: 44, fill: mul(C.card, 1.15), fill2: C.glass, stroke: C.ink, strokeA: 0.15, strokeW: 1.5, topLight: 1, lit: 0.95 });
      d.icon("prev", -138, 0, 46, C.ink, { ...o, z: o.z + 5 });
      d.icon("next", 138, 0, 46, C.ink, { ...o, z: o.z + 5 });
      d.text("Press", 0, 112, { ...o, z: o.z + 5, size: 40, w: 600, align: "center", color: C.silver, each: focusIn(t, 0.3, 0.03, 0.34, 0.12, 40) });
    }
    pressButton(d, t, { ...B, appear: Q.appear, Q, theme: C, leave: { at: Q.emerge, tail: flight.tailAt, unit } });
    rail(d, t, { ...RAIL, land: Q.land, head: coast(Math.max(t, Q.land)), done: 0, theme: C });
    energyStroke(d, t, { emerge: Q.emerge, land: Q.land, tail: flight.tailAt(t), speed: flight.speed, unit: unit(t), theme: C });
    playhead(d, t);
  },
}));
