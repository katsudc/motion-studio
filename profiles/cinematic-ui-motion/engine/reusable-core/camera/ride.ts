/**
 * Following something without copying it: the lens travels beside a target and blends into and out of the ordinary moves.
 * Call it from the follow callback of makeRig, so it is smoothed together with them.
 *
 * Origin: ride in rough() of src/feel-every-beat-v2/world.ts; the ride and crane in src/music-first/premium/world.ts
 * Extraction: parametrised; the approved offsets are the defaults
 */
import { type Camera, makeView } from "./view";
import { FRAME, type Frame } from "../configuration/engine";
import { lerp } from "../utilities/math";

export type RideShot = { ahead: number; above: number; dist: number; yaw: number; pitch: number; roll: number; focusAhead?: number; lens: number; edge: number };
/** Low, close, looking down the line. */
export const RIDE: RideShot = { ahead: 215, above: 6, dist: 1010, yaw: -46, pitch: 13, roll: -4, lens: 52, edge: 3 };
/** k: 0..1, how much of the ride is on. Focus stays on the target. */
export const rideBeside = (c: Camera, k: number, at: readonly [number, number], shot: RideShot = RIDE) => {
  if (k <= 0) return;
  c.x = lerp(c.x, at[0] + shot.ahead, k);
  c.y = lerp(c.y, at[1] + shot.above, k);
  c.dist = lerp(c.dist, shot.dist, k);
  c.yaw = lerp(c.yaw, shot.yaw, k);
  c.pitch = lerp(c.pitch, shot.pitch, k);
  c.roll = lerp(c.roll, shot.roll, k);
  c.fx = lerp(c.fx, at[0] + (shot.focusAhead ?? 0), k);
  c.fy = at[1];
  c.lens = lerp(c.lens, shot.lens, k);
  c.edge = lerp(c.edge, shot.edge, k);
};
/** Between two ways of riding, for a crane move while the target keeps running. */
export const mixShots = (a: RideShot, b: RideShot, k: number): RideShot => ({
  ahead: lerp(a.ahead, b.ahead, k), above: lerp(a.above, b.above, k), dist: lerp(a.dist, b.dist, k), yaw: lerp(a.yaw, b.yaw, k), pitch: lerp(a.pitch, b.pitch, k), roll: lerp(a.roll, b.roll, k),
  focusAhead: lerp(a.focusAhead ?? 0, b.focusAhead ?? 0, k), lens: lerp(a.lens, b.lens, k), edge: lerp(a.edge, b.edge, k),
});
/**
 * How the picture moves, for sound design: frame widths per second averaged over nine places, and the same with its direction.
 * Origin: scripts/feel-every-beat-v2/motion.ts
 */
export const flowAt = (camera: (t: number) => Camera, t: number, hz = 240, frame: Frame = FRAME) => {
  const [a, b] = [makeView(camera(t), frame), makeView(camera(t + 1 / hz), frame)];
  let [sum, dx, n] = [0, 0, 0];
  for (const x of [0.25, 0.5, 0.75]) for (const y of [400 / 1080, 600 / 1080, 800 / 1080]) {
    const [px, py] = [x * frame.width, y * frame.height];
    const p = b.project(a.unproject(px, py));
    const d = Math.hypot(p.x - px, p.y - py);
    if (!Number.isFinite(d) || d > 400) continue;
    sum += d;
    dx += p.x - px;
    n++;
  }
  return { flow: ((sum / Math.max(1, n)) * hz) / frame.width, drift: ((dx / Math.max(1, n)) * hz) / frame.width };
};
