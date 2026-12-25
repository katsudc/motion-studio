/**
 * A gesture composed on the screen, not in the world: whatever the camera does, the light keeps its path inside the frame.
 * Its root stays on the thing it came from, and it lands at exactly the speed it will coast at.
 *
 * Origin: PATH, flight, onGlass, lightAt, tailAt, flightSpeed in src/feel-every-beat-v2/world.ts and src/music-first/premium/world.ts
 * Extraction: the two inline versions became one function; path, speed curve and timing are passed in
 */
import { type Camera, makeView } from "../camera/view";
import { FRAME, type Frame } from "../configuration/engine";
import { clamp, lerp, type V3 } from "../utilities/math";
import { flowing, type P2 } from "../utilities/paths";

export type FlightOptions = {
  camera: (t: number) => Camera; frame?: Frame;
  /** World places where it starts and lands, both on z = 0. */
  from: readonly [number, number]; to: readonly [number, number];
  depart: number; land: number;
  /** Points between the two, in screen pixels. */
  path: readonly P2[];
  /** Where the curve seems to come from (offset from the start) and go to (offset from the end), in pixels. */
  heading?: readonly [P2, P2];
  /** Relative speed for u in 0..1. It has to reach 0 at 1: the landing speed takes over there. */
  speed: (u: number) => number;
  /** World units per second along +x at the moment it lands, and how late that speed takes over (power of u). */
  landing: number; takeOver?: number;
  /** Seconds during which the root still follows the start point, and how much the line hangs meanwhile. */
  root?: number; slack?: number;
  rate?: number;
  /** Optional: what it does after landing. */
  after?: (t: number) => V3;
};
export const makeFlight = (o: FlightOptions) => {
  const { camera, frame = FRAME, depart, land, rate = 480, takeOver = 5, root = 0.4, slack = 0.44, heading = [[-4, 120], [180, 0]] } = o;
  const at0: V3 = [o.from[0], o.from[1], 0];
  const startOn = (t: number) => makeView(camera(t), frame).project(at0);
  const steps = (() => {
    const end = makeView(camera(land), frame);
    const goal = end.project([o.to[0], o.to[1], 0]);
    const next = end.project([o.to[0] + 1, o.to[1], 0]);
    const start = startOn(depart);
    const line = flowing([[start.x, start.y], ...o.path, [goal.x, goal.y]], [start.x + heading[0][0], start.y + heading[0][1]], [goal.x + heading[1][0], goal.y + heading[1][1]]);
    const s = [0];
    for (let i = 1; i < line.length; i++) s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const total = s[s.length - 1];
    const dur = land - depart;
    const n = Math.round(dur * rate);
    const vEnd = o.landing * (next.x - goal.x);
    const late = (u: number) => u ** takeOver;
    const mean = (f: (u: number) => number) => Array.from({ length: n }, (_, i) => f((i + 0.5) / n) / n).reduce((a, b) => a + b, 0);
    const k = (total / dur - vEnd * mean(late)) / mean(o.speed);
    const out: { p: P2; v: number }[] = [];
    let [d, i] = [0, 1];
    for (let m = 0; m <= n; m++) {
      const u = m / n;
      while (i < line.length - 1 && s[i] < d) i++;
      const q = clamp((d - s[i - 1]) / Math.max(1e-6, s[i] - s[i - 1]));
      out.push({ p: [lerp(line[i - 1][0], line[i][0], q), lerp(line[i - 1][1], line[i][1], q)], v: k * o.speed(u) + vEnd * late(u) });
      const mid = (m + 0.5) / n;
      d = Math.min(total, d + (k * o.speed(mid) + vEnd * late(mid)) / rate);
    }
    return out;
  })();
  const near = (t: number) => {
    const x = clamp((t - depart) * rate, 0, steps.length - 1.001);
    const i = Math.floor(x);
    return [steps[i], steps[i + 1], x - i] as const;
  };
  /** The point laid down at time s, as it stands on the glass at time t. */
  const onGlass = (t: number, s: number): P2 => {
    const [a, b, q] = near(s);
    const h = clamp((s - depart) / root);
    const hold = 1 - h * h * h * (h * (6 * h - 15) + 10);
    const [x, y] = [lerp(a.p[0], b.p[0], q), lerp(a.p[1], b.p[1], q)];
    if (hold <= 0) return [x, y];
    const now = startOn(t);
    const [dx, dy] = [now.x - steps[0].p[0], now.y - steps[0].p[1]];
    // A slack line, not a ruler: it hangs a little between the start and the turn.
    return [x + hold * dx, y + hold * dy + slack * Math.hypot(dx, dy) * hold * (1 - hold)];
  };
  const after = o.after ?? ((): V3 => [o.to[0], o.to[1], 0]);
  return {
    onGlass,
    /** Pixels per second. */
    speed: (t: number) => { const [a, b, q] = near(t); return lerp(a.v, b.v, q); },
    /** The light in the world, on the interface plane. */
    lightAt: (t: number): V3 => (t >= land ? after(t) : makeView(camera(t), frame).unproject(...onGlass(t, t))),
    /** The stroke behind it at time t. */
    tailAt: (t: number) => { const v = makeView(camera(t), frame); return (s: number): V3 => (s >= land ? after(s) : v.unproject(...onGlass(t, s))); },
  };
};
