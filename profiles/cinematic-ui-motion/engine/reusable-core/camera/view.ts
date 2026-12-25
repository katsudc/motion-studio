/**
 * The virtual camera: an orbit around a target, with its own focus point and lens.
 *
 * Origin: src/feel-every-beat-v2/engine/math.ts (Camera, makeView)
 * Extraction: parametrised: 960, 540 and FOCAL = 1600 became a Frame
 */
import type { V3 } from "../utilities/math";
import { FRAME, type Frame } from "../configuration/engine";

export type Camera = {
  /** The point the lens looks at. */
  x: number;
  y: number;
  z: number;
  dist: number;
  /** Degrees. Pitch tips the interface away from us, yaw turns it. */
  pitch: number;
  yaw: number;
  roll: number;
  /** Focus point in the world, and the lens radius in world units. */
  fx: number;
  fy: number;
  fz: number;
  lens: number;
  /** Extra softness at the corners, in pixels. */
  edge: number;
};
const rad = Math.PI / 180;
export type View = {
  view: Float32Array;
  focus: number;
  eye: V3;
  project: (p: V3) => { x: number; y: number; d: number };
  /** Where a screen position meets the interface plane, z = 0. */
  unproject: (x: number, y: number) => V3;
};
export const makeView = (c: Camera, frame: Frame = FRAME): View => {
  const [cx, cy0, focal] = [frame.width / 2, frame.height / 2, frame.focal];
  const cp = Math.cos(c.pitch * rad);
  const sp = Math.sin(c.pitch * rad);
  const cy = Math.cos(c.yaw * rad);
  const sy = Math.sin(c.yaw * rad);
  // Unit vector from the target back to the eye. Positive pitch puts the eye low.
  const b: V3 = [sy * cp, -sp, cy * cp];
  let r: V3 = [cy, 0, -sy];
  let u: V3 = [
    b[1] * r[2] - b[2] * r[1],
    b[2] * r[0] - b[0] * r[2],
    b[0] * r[1] - b[1] * r[0],
  ];
  const cr = Math.cos(c.roll * rad);
  const sr = Math.sin(c.roll * rad);
  const r2: V3 = [r[0] * cr + u[0] * sr, r[1] * cr + u[1] * sr, r[2] * cr + u[2] * sr];
  const u2: V3 = [u[0] * cr - r[0] * sr, u[1] * cr - r[1] * sr, u[2] * cr - r[2] * sr];
  r = r2;
  u = u2;
  const e: V3 = [c.x + b[0] * c.dist, c.y + b[1] * c.dist, c.z + b[2] * c.dist];
  const dot = (p: V3, q: V3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  // prettier-ignore
  const view = new Float32Array([
    r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0,
    -dot(r, e), -dot(u, e), -dot(b, e), 1,
  ]);
  const f: V3 = [c.fx - e[0], c.fy - e[1], c.fz - e[2]];
  const project = (p: V3) => {
    const q: V3 = [p[0] - e[0], p[1] - e[1], p[2] - e[2]];
    const d = Math.max(1, -dot(b, q));
    return { x: cx + (dot(r, q) * focal) / d, y: cy0 - (dot(u, q) * focal) / d, d };
  };
  const unproject = (x: number, y: number): V3 => {
    const [h, v] = [(x - cx) / focal, (cy0 - y) / focal];
    const k = -e[2] / (r[2] * h + u[2] * v - b[2]);
    return [e[0] + k * (r[0] * h + u[0] * v - b[0]), e[1] + k * (r[1] * h + u[1] * v - b[1]), 0];
  };
  return { view, focus: Math.max(60, -dot(b, f)), eye: e, project, unproject };
};

/** A world position in frame units (x -aspect..aspect, y -1..1, up is positive), for light in the room. Origin: inFrame in src/music-first/kit/show.ts */
export const inFrame = (camera: (t: number) => Camera, t: number, p: V3, frame: Frame = FRAME): readonly [number, number] => {
  const s = makeView(camera(t), frame).project(p);
  return [(s.x / (frame.width / 2) - 1) * +(frame.width / frame.height).toFixed(4), 1 - s.y / (frame.height / 2)];
};
