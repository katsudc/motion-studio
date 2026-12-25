/** CAMERA. Overlapping moves, a rack of focus in depth, a ride beside a moving light, an impact nudge. */
import { beadTrail, clamp, E, ease, focusIn, lamp, lerp, makeRig, mul, RIDE, rideBeside, type V3 } from "../reusable-core";
import { FLAT, scene, specimen, theme as C } from "./common";

const GAP = 300;
const place = (i: number): V3 => [((i % 5) - 2) * GAP, (1 - Math.floor(i / 5)) * GAP, [0, -160, -60, -260, -20, -90, 0, -340, -140, -40, -220, -60, -180, 0, -120][i]];
const NEAR = place(6), FAR = place(7);
const RUN = { from: -1300, y: -640, v: 900, start: 3.0 };
const bead = (t: number): V3 => [RUN.from + RUN.v * (t - RUN.start), RUN.y, 8];
const camera = makeRig({ ...FLAT, x: -500, y: -420, dist: 900, pitch: 62, yaw: -18, lens: 46, edge: 3 }, [
  [-0.2, 1.3, E.fly, { x: 0, y: 0, dist: 1500, pitch: 16, yaw: 6, lens: 54 }],
  [1.2, 1.95, E.whip, { x: NEAR[0] + 130, y: NEAR[1], dist: 640, pitch: 4, yaw: -10, fx: NEAR[0], fy: NEAR[1], fz: NEAR[2], lens: 70 }],
  // Only the focus travels: from the near card to one far behind it.
  [2.15, 2.6, E.inOut, { fx: FAR[0], fy: FAR[1], fz: FAR[2] }],
  [2.95, 3.7, E.pull, { y: RUN.y, dist: 1300, pitch: 0, yaw: 0, lens: 40 }],
], 5, (t, c) => rideBeside(c, ease(t, 3.1, 3.9, E.inOut), [bead(t)[0], RUN.y], { ...RIDE, dist: 820 }), [[1.95, 9]]);

export const Camera = specimen(scene({
  camera,
  lights: (t) => ({ b: lamp(bead(t), 130), bCol: mul(C.accent, 2.4 * ease(t, 3, 3.3)) }),
  draw: (d, t) => {
    d.text("Camera", -GAP * 2 - 115, GAP * 1.72, { size: 92, w: 700, track: -0.02, color: C.ink, each: focusIn(t, 0.25, 0.03, 0.44, 0.14, 92) });
    for (let i = 0; i < 15; i++) {
      const [x, y, z] = place(i);
      d.rect(x, y - 8, 236, 236, { z: z - 2, r: 26, fill: C.black, fillA: 0.5, feather: 26 });
      d.cover(i % 8, x, y, 230, 22, { z, edge: 0.22, tint: lerp(0.9, 0.55, clamp(-z / 340)) });
    }
    d.rect(1000, RUN.y, 5200, 3, { fill: C.faint });
    for (let i = 0; i < 40; i++) d.rect(-1500 + i * 130, RUN.y - 34, 2, 26, { fill: C.dim });
    if (t > RUN.start) beadTrail(d, t, { at: bead, from: RUN.start, span: 0.22, alpha: 1, theme: C });
  },
}));
