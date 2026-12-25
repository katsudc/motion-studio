/**
 * Light that moves: the bead with a thinning tail, the thick stroke of energy, and the playhead that stands up and lies down again.
 *
 * Origin: src/music-first/kit/light.ts (energy, playhead; the approved ones of src/feel-every-beat-v2/scenes/light.ts), src/feel-every-beat-v2/scenes/shelf.ts (climb)
 * Extraction: parametrised: times, positions and colours are passed in; all shaping numbers are the originals
 */
import { E, ease } from "../animation/curves";
import { track } from "../animation/keyframes";
import { hit } from "../animation/springs";
import type { DrawList } from "../compositing/drawlist";
import { glow, type Theme } from "../configuration/theme";
import { mixc } from "../utilities/color";
import { clamp, lerp, smooth, type V3 } from "../utilities/math";

/** A small light with a short tail. at(s): where it was at time s. */
export const beadTrail = (d: DrawList, t: number, o: { at: (s: number) => V3; from: number; span: number; alpha: number; theme: Theme }) => {
  const { theme: C, at, alpha } = o;
  const from = Math.max(o.from, t - o.span);
  d.line(96, (u) => {
    const near = u ** 5;
    return { p: at(lerp(from, t, u)), w: lerp(0.5, 3, u ** 1.6), c: mixc(C.deep, C.accent, clamp(u * 1.6)), core: C.hot, k: 0.25 + 0.75 * near, a: alpha * u ** 1.2, g: glow(C, 0.12 + 0.8 * near) };
  });
  const p = at(t);
  d.rect(p[0], p[1], 7.6, 7.6, { z: p[2] + 1, r: 3.8, fill: C.hot, alpha, glow: glow(C, 1.1, mixc(C.accent, C.soft, 0.5)) });
};

const bright = (s: number) => 0.62 + 0.26 * Math.sin(s * 23 + 0.7) + 0.16 * Math.sin(s * 51 + 2.1);
/** Seconds of the stroke that are visible: speed counts twice, because a fixed time covers more distance and the time itself opens up. */
export const strokeSpan = (t: number, speed: number, land: number) => lerp(0.2, 0.33, clamp(speed / 5200)) * (1 - 0.55 * smooth(land, land + 0.34, t));
/** Energy crossing the frame: a hot, narrow head, a saturated body, and a tail that thins to nothing. unit: world units that measure one pixel (camera.dist / focal). */
export const energyStroke = (d: DrawList, t: number, o: { emerge: number; land: number; tail: (s: number) => V3; speed: (s: number) => number; unit: number; span?: number; theme: Theme }) => {
  const { emerge, land, tail, speed, unit: one, theme: C } = o;
  if (t < emerge || t > land + 0.42) return;
  const span = o.span ?? strokeSpan(t, speed(Math.min(t, land)), land);
  const from = Math.max(emerge, t - span);
  const born = smooth(emerge, emerge + 0.07, t);
  const gone = 1 - ease(t, land + 0.02, land + 0.4, E.inOutSoft);
  d.line(200, (u) => {
    const s = lerp(from, t, u);
    const v = s < land ? speed(s) : 2400;
    // Stretched thin where it was fast, fuller where it hung in the turn.
    const body = clamp(1.5 - v / 5200, 0.55, 1.35);
    const taper = u ** 1.55 * (1 - 0.45 * smooth(0.9, 1, u));
    const b = clamp(bright(s));
    return {
      p: tail(s), w: Math.max(0.3, 17 * body * taper) * one, c: mixc(mixc(C.foot, C.accent, clamp(u * 1.5) * (0.45 + 0.55 * b)), C.soft, 0.35 * u ** 6), core: mixc(C.soft, C.ink, u ** 1.5),
      k: clamp(u ** 2.2 * (0.55 + 0.85 * b)), a: born * gone * clamp(u * 1.7) * lerp(0.6, 1, b), g: glow(C, (0.05 + 0.42 * u ** 3) * (0.6 + 0.5 * b)),
    };
  });
};

export type PlayheadCues = { emerge: number; land: number; wave: number; gather: readonly [number, number]; /** When the pen starts folding down. */ toss: number; dot: number; leave: number; arrive: number };
/** One light in all its shapes: a bead, a playhead, a pen as tall as the letters, a full stop, a button. at: its place now. unit(t): world units per pixel. */
export const makePlayhead = (o: { Q: PlayheadCues; at: (t: number) => V3; unit: (t: number) => number; /** Height of the axis it reads. */ y: number; base: number; cap: number; stop: number; theme: Theme }) => (d: DrawList, t: number) => {
  const { Q, theme: C } = o;
  if (t < Q.emerge || t > Q.arrive) return;
  const p = o.at(t);
  const one = o.unit(t);
  const land = hit(t, Q.land, 0.1);
  const dot = hit(t, Q.dot, 0.13);
  const bead = t < Q.land ? 8.2 * one * smooth(Q.emerge - 0.02, Q.emerge + 0.05, t) : lerp(8.2 * o.unit(Q.land), 11, smooth(Q.land, Q.land + 0.12, t)) * (1 + 0.16 * land);
  // Standing up into a playhead, then a pen, then folding down into the full stop.
  const up = ease(t, Q.wave - 0.03, Q.wave + 0.34, E.inOut) * (1 - ease(t, Q.toss - 0.1, Q.toss + 0.06, E.inOut));
  const tall = track(t, [[Q.wave + 0.4, 430], [Q.gather[0], 430, E.linear], [Q.gather[1], o.cap + 54, E.inOut]]);
  const settle = smooth(Q.toss + 0.02, Q.dot, t);
  const r = lerp(bead, o.stop, settle) * (1 + 0.1 * dot);
  const w = lerp(2 * r, 5.2, up);
  const h = lerp(2 * r, tall, up);
  const y = lerp(p[1], o.base + o.cap / 2, up * smooth(Q.gather[0], Q.gather[1], t));
  // It is white-hot while it works, and takes the accent once it rests.
  const rest = smooth(Q.dot - 0.02, Q.dot + 0.3, t);
  const move = ease(t, Q.leave - 0.02, Q.leave + 0.12, E.inOut) * (1 - smooth(Q.arrive - 0.14, Q.arrive, t));
  if (up > 0.02) d.rect(p[0], y, w * 4.5, h * 0.96, { r: w * 2.2, fill: C.accent, alpha: 0.1 * up, feather: 12, additive: true, z: 1 });
  d.rect(p[0], y, w, h, { r: w / 2, fill: mixc(C.hot, C.accent, rest * (1 - 0.45 * move)), z: 2, glow: glow(C, lerp(0.85, 0.12, rest) + 0.5 * land + 0.4 * dot + 0.35 * move, mixc(C.accent, C.soft, 0.3 * (1 - rest))) });
  // In the waveform a small bead stays where it was: that is the thing being followed.
  if (up > 0.02 && t < Q.gather[1]) d.rect(p[0], o.y, 17, 17, { r: 8.5, fill: C.hot, z: 3, alpha: up * (1 - smooth(Q.gather[0] + 0.2, Q.gather[1] - 0.1, t)), glow: glow(C, 0.5) });
};
