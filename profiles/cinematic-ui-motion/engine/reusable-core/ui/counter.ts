/**
 * Mechanical counters. Every wheel travels its own short distance; quick wheels stream, slow ones click over and rest.
 *
 * Origin: rolling, counting in src/feel-every-beat-v2/scenes/parts.ts; settling in src/music-first/premium/stats.ts
 * Extraction: parametrised (theme and weight), numbers unchanged
 */
import { E } from "../animation/curves";
import { hit } from "../animation/springs";
import type { DrawList } from "../compositing/drawlist";
import { halo, type Theme } from "../configuration/theme";
import { mixc, type RGB } from "../utilities/color";
import { clamp, lerp, prog, smooth } from "../utilities/math";

/** How far a count has run. Give the sound design the same curve. */
export const counting = (t: number, [a, b]: readonly number[]) => Math.min(1, E.quart(prog(t, a, b)) / 0.985);

/** All wheels slow down together; the largest place settles first. turns: digits each wheel passes, units first. */
export const rolling = (d: DrawList, t: number, span: readonly number[], target: string, turns: readonly number[], x: number, y: number, size: number, o: { theme: Theme; w?: number; color?: RGB; alpha?: number; z?: number; blur?: number; glow?: RGB }) => {
  const w = o.w ?? 600;
  const cell = size * 0.605;
  const line = size * 1.02;
  const n = target.length;
  const run = E.quart(prog(t, span[0], span[1]));
  const speed = (4 * (1 - prog(t, span[0], span[1])) ** 3) / (span[1] - span[0]);
  const width = cell * n;
  for (let i = 0; i < n; i++) {
    const p = n - 1 - i;
    const travel = turns[p];
    const q = Math.min(1, run / (0.985 - 0.04 * p));
    const rate = q >= 1 ? 0 : speed;
    const pos = q * travel;
    const base = Math.min(travel, Math.floor(pos + 1e-6));
    const flip = clamp(rate * travel * 0.085, 0.1, 1);
    const f = smooth(1 - flip, 1, pos - base);
    const last = Number(target[i]);
    const digit = (k: number) => (((last - (travel - k)) % 10) + 10) % 10;
    const c = x - width / 2 + cell * (i + 0.5);
    for (const [k, off] of [[base, f], [base + 1, f - 1]] as const) {
      if (Math.abs(off) > 0.97 || k > travel) continue;
      d.text(String(digit(k)), c, y - off * line, {
        size, w, align: "center", color: o.color ?? o.theme.ink, z: o.z, blur: (o.blur ?? 0) + Math.abs(off) * 2, glow: o.glow,
        alpha: (o.alpha ?? 1) * (1 - smooth(0.25, 0.95, Math.abs(off))) * lerp(1, 0.6, clamp((rate * travel - 24) / 60)), window: [y - size * 0.2, y + size * 0.92, size * 0.3],
      });
    }
  }
  return width;
};

/** Every wheel stops at its own moment, largest place first: put rest on beats. */
export const settling = (d: DrawList, t: number, start: number, rest: readonly number[], target: string, turns: readonly number[], x: number, y: number, size: number, o: { theme: Theme; w?: number; alpha: number; z: number; blur: number }) => {
  const C = o.theme;
  const cell = size * 0.605;
  const line = size * 1.02;
  const n = target.length;
  const width = cell * n;
  for (let i = 0; i < n; i++) {
    const travel = turns[n - 1 - i];
    const p = prog(t, start, rest[i]);
    const pos = travel * (1 - (1 - p) ** 2.4);
    const rate = p >= 1 ? 0 : (travel * 2.4 * (1 - p) ** 1.4) / (rest[i] - start);
    const base = Math.min(travel, Math.floor(pos + 1e-6));
    const f = smooth(1 - clamp(rate * 0.085, 0.12, 1), 1, pos - base);
    const digit = (k: number) => (((Number(target[i]) - (travel - k)) % 10) + 10) % 10;
    const c = x - width / 2 + cell * (i + 0.5);
    const landed = hit(t, rest[i], 0.09);
    for (const [k, off] of [[base, f], [base + 1, f - 1]] as const) {
      if (Math.abs(off) > 0.97 || k > travel) continue;
      d.text(String(digit(k)), c, y - off * line, {
        size, w: o.w ?? 600, align: "center", color: mixc(C.silver, C.ink, smooth(rest[i] - 0.05, rest[i], t)), z: o.z, blur: o.blur + Math.abs(off) * 2, glow: halo(C, 0.1 * landed),
        alpha: o.alpha * (1 - smooth(0.25, 0.95, Math.abs(off))) * lerp(1, 0.6, clamp((rate - 24) / 60)), window: [y - size * 0.2, y + size * 0.92, size * 0.3],
      });
    }
  }
  return width;
};
