/**
 * Shared element: a chosen card locks forward, slides aside, and the panel opens from behind it. Text is uncovered by the card's own edge.
 *
 * Origin: player() in src/feel-every-beat-v2/scenes/shelf.ts
 * Extraction: the geometry and the glass were lifted out of the scene and parametrised; what stands on the panel is up to the caller
 */
import { E, ease } from "../animation/curves";
import { spring } from "../animation/springs";
import type { DrawList } from "../compositing/drawlist";
import { halo, type Theme } from "../configuration/theme";
import { mul, type RGB } from "../utilities/color";
import { clamp, lerp } from "../utilities/math";

export type CardToPanel = {
  /** Centre of the card, which is also the centre of the panel it becomes. */
  x: number; y: number; card: number; radius: number; panel: { w: number; h: number; radius: number }; art: number; pad: number;
  /** When it is chosen, when it opens, how far it has gone again (0..1). */
  select: number; open: number; away?: (t: number) => number;
  /** Colour the card throws on the glass beside it, and how much. Take it from the picture. */
  spill?: RGB; spillAmount?: (t: number) => number;
  /** Interval of the slow reflection across the glass. */
  reflect: readonly [number, number];
  theme: Theme;
};
export const cardToPanel = (d: DrawList, t: number, tile: number, o: CardToPanel) => {
  const { x, y, theme: C } = o;
  const away = o.away?.(t) ?? 0;
  const all = 1 - away;
  const zz = -420 * away;
  // Chosen: it comes forward and stops dead.
  const lock = spring(t, o.select - 0.05, 6.4, 0.7);
  const slide = spring(t, o.open, 3.7, 0.86);
  const grow = spring(t, o.open + 0.035, 3.3, 0.84);
  const tall = spring(t, o.open + 0.01, 4.2, 0.82);
  const size = lerp(o.card * (1 + 0.035 * lock * (1 - clamp(slide))), o.art, clamp(slide));
  const cx = lerp(x, x - o.panel.w / 2 + o.pad + o.art / 2, slide);
  const [artL, artR] = [cx - size / 2, cx + size / 2];
  const left = Math.min(artL + 1, artL - o.pad * clamp(tall * 1.1));
  const right = lerp(x + o.card / 2 - 1, x + o.panel.w / 2, grow);
  const h = lerp(o.card - 2, o.panel.h, tall);
  const s = { alpha: all, z: zz };
  if (slide > 0.001) {
    const w = right - left;
    const mx = (left + right) / 2;
    d.rect(mx, y, w, h, { ...s, r: lerp(o.radius, o.panel.radius, clamp(tall)), fill: mul(C.card, 1.15), fill2: C.glass, stroke: C.ink, strokeA: 0.15 * clamp(tall * 2), strokeW: 1.5, topLight: 1, lit: 0.95 });
    if (o.spill) d.pool(mx, y, w, h, o.panel.radius, artR - 20, y - 20, 250, 330, o.spill, o.spill, 0.05 * clamp(grow) * all * (o.spillAmount?.(t) ?? 1), zz);
    // A long neutral reflection drifting across the surface.
    d.pool(mx, y, w, h, o.panel.radius, lerp(x + 100, x + 420, ease(t, o.reflect[0], o.reflect[1], E.inOutSoft)), y + h * 0.62, 460, 250, C.silver, C.silver, 0.035 * clamp(grow) * all, zz);
  }
  d.cover(tile, cx, y, size, lerp(o.radius, 26, clamp(slide)), { ...s, z: zz + 26 * lock * (1 - 0.7 * clamp(slide)), edge: 0.22, sheen: [lerp(-1.5, 1.8, ease(t, o.select - 0.02, o.select + 0.7, E.inOutSoft)), 0.05] });
  // One hairline, near white, for the moment it locks.
  const held = clamp(lock) * (1 - ease(t, o.select + 0.05, o.open + 0.16, E.linear));
  d.ring(cx, y, size + 1, size + 1, o.radius, 0, 1, 2.6, C.ink, { alpha: 0.9 * held, z: 27, glow: halo(C, 0.1 * held) });
  return { all, z: zz, artRight: artR, right, height: h, slide, grow, tall };
};
/** Text that slides out from behind a moving edge: use x + dx and clipX. */
export const fromBehind = (t: number, at: number, edge: number, limit: number, seconds = 0.5, travel = 230) => ({ dx: -(1 - ease(t, at, at + seconds, E.out)) * travel, clipX: [edge + 10, limit, 26] as const });
