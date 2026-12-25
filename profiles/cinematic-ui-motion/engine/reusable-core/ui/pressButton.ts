/**
 * A round button under a finger that is never shown: a breath up, a fast fall, a stop, a damped return. Light gathers in the disc,
 * the symbol changes, two rings run out, and the disc can leave as a stroke of light.
 *
 * Origin: pressed and button in src/feel-every-beat-v2/scenes/shelf.ts; beat from src/music-first/kit/player.ts; confirm from slogan in src/feel-every-beat-v2/scenes/title.ts
 * Extraction: parametrised, numbers unchanged
 */
import { E, ease } from "../animation/curves";
import { hit, spring } from "../animation/springs";
import type { DrawList } from "../compositing/drawlist";
import { glow, type Theme } from "../configuration/theme";
import { ripples } from "../effects/ripples";
import { drainInto, drained } from "../transitions/drain";
import { mixc, type RGB } from "../utilities/color";
import { clamp, lerp, prog, smooth, type V3 } from "../utilities/math";

/** arm: the finger begins (0.16 s before the press). press: the bottom of the travel, which is where the sound belongs. release: 0.07 s later. */
export type PressCues = { arm: number; press: number; release: number };
/** Travel, as a share of the radius: -0.028 up, 0.135 down. */
export const pressed = (t: number, Q: PressCues) => {
  const lift = -0.028 * Math.sin(Math.PI * prog(t, Q.arm, Q.arm + 0.12));
  const down = ease(t, Q.arm + 0.09, Q.press, E.in) * (1 - spring(t, Q.release, 6.2, 0.62));
  return lift + 0.135 * down;
};

export type PressButton = {
  x: number; y: number; r: number; appear: number; Q: PressCues; theme: Theme;
  /** Leaves as light at this moment. tail(t)(s): where the light was at s, as seen at t. unit: world units per pixel. */
  leave?: { at: number; tail: (t: number) => (s: number) => V3; unit: (t: number) => number };
  /** How much it answers a drum before anyone touches it, 0..1. */
  beat?: (t: number) => number;
};
export const pressButton = (d: DrawList, t: number, o: PressButton) => {
  const { x, y, Q, theme: C, leave } = o;
  const s = spring(t, o.appear - 0.02, 5.2, 0.72);
  if (s <= 0 || (leave && t > leave.at + 0.42)) return;
  const p = pressed(t, Q);
  const deep = clamp(p / 0.135);
  const lit = smooth(Q.press - 0.02, Q.press + 0.06, t);
  const flash = hit(t, Q.press, 0.12);
  const beat = o.beat?.(t) ?? 0;
  ripples(d, t, { x, y, r: o.r, press: Q.press, theme: C });
  // Going: the disc draws itself up into the light it is about to throw. Its body follows its head.
  const go = leave ? leave.at - 0.045 : Infinity;
  const lean = leave ? ease(t, Q.release + 0.02, go + 0.02, E.in) : 0;
  const sink = leave ? 0.05 * Math.sin(Math.PI * prog(t, Q.release + 0.01, go + 0.03)) : 0;
  const drawn = leave ? drained(t, leave.at) : 0;
  const r = o.r * (0.6 + 0.4 * s) * (1 - p) * (1 - sink) * (1 + 0.028 * beat);
  const heat = clamp(0.2 * lean ** 2 + 0.1 * flash);
  const body = mixc(C.accent, C.hot, heat);
  const foot = mixc(C.accentFoot, C.soft, heat);
  if (drawn <= 0 || !leave) {
    // Resting well and contact shadow: this is a part that moves, not a sticker.
    d.rect(x, y - 3, 2 * o.r + 10, 2 * o.r + 10, { r: 999, fill: C.black, fillA: 0.42, feather: 10, alpha: clamp(s) });
    d.rect(x, y, r * 2, r * 2, { r, fill: mixc(body, C.black, 0.16 * deep), fill2: mixc(foot, C.black, 0.22 * deep), glow: glow(C, 0.015 + 0.05 * lit + 0.05 * beat + 0.14 * flash + 0.24 * lean ** 2), alpha: clamp(s * 1.6) });
    // Light inside the disc: soft from above at rest; under the finger it gathers low and then clears.
    d.pool(x, y, r * 2, r * 2, r, x - r * 0.2, y + r * 0.85, r * 1.0, r * 0.6, C.ink, C.ink, 0.08 * (1 - deep) * clamp(s));
    const reach = r * (0.5 + 0.9 * prog(t, Q.press - 0.02, Q.press + 0.16));
    d.pool(x, y, r * 2, r * 2, r, x, y, reach, reach, C.hot, C.soft, 0.5 * flash);
    d.ring(x, y, r * 2 - 1.6, r * 2 - 1.6, r, 0, 1, 1.3, C.hot, { alpha: (0.22 + 0.5 * flash) * clamp(s) });
  } else drainInto(d, t, { emerge: leave.at, r, tail: leave.tail(t), unit: leave.unit(t), body, foot, theme: C });
  const change = ease(t, Q.press - 0.005, Q.press + 0.115, E.inOut);
  d.morph(4, x + lerp(3, 0, change), y, 50, change, C.black, { scale: (0.7 + 0.3 * s) * (1 - p) * (1 - 0.35 * lean), alpha: clamp(s) * (1 - smooth(0.35, 0.95, lean)), z: 0.5 });
};

/** The smaller confirm button: plus turns into a tick and the disc fills. Pressed with the same hand, 0.12 of its radius. */
export const confirmTravel = (t: number, tap: number) => -0.02 * Math.sin(Math.PI * clamp((t - tap + 0.15) / 0.11)) + 0.12 * ease(t, tap - 0.07, tap, E.in) * (1 - spring(t, tap + 0.06, 6, 0.64));
/** birth: 1 while it is still the light it came from. */
export const confirmButton = (d: DrawList, t: number, o: { x: number; y: number; r: number; tap: number; appear: number; birth?: number; fade?: number; /** Lower edge of the filled disc. The original used a slightly lighter one here than on the play button. */ foot?: RGB; theme: Theme }) => {
  const { x, y, tap, theme: C } = o;
  const down = confirmTravel(t, tap);
  const lit = ease(t, tap - 0.01, tap + 0.09, E.out);
  const flash = hit(t, tap, 0.11);
  const birth = o.birth ?? 0;
  const on = Math.max(birth, lit);
  const r = o.r * (1 - down);
  d.rect(x, y, r * 2, r * 2, { r, z: 2, fill: mixc(C.glass, mixc(C.accent, C.hot, 0.18 * flash), on), fill2: mixc(C.black, mixc(o.foot ?? C.accentFoot, C.hot, 0.14 * flash), on), stroke: mixc(C.ink, C.accent, on), strokeA: lerp(0.7, 0, lit), strokeW: 3, glow: glow(C, 0.12 * birth + 0.03 * lit + 0.2 * flash) });
  d.pool(x, y, r * 2, r * 2, r, x, y, r * (0.5 + lit), r * (0.5 + lit), C.hot, C.soft, 0.45 * flash, 3);
  const plus = clamp(spring(t, o.appear, 5, 0.8));
  d.morph(5, x, y, 50, ease(t, tap + 0.005, tap + 0.15, E.inOut), mixc(C.ink, C.black, lit), { strokeW: 6, scale: (0.6 + 0.4 * plus) * (1 - down), alpha: plus * (1 - (o.fade ?? 0)), z: 3 });
};
