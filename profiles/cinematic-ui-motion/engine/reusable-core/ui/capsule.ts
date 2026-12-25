/**
 * Dark glass with a hairline track. Progress is near white; only its moving tip takes the accent, and once it has arrived the tip cools down too.
 *
 * Origin: capsule in src/feel-every-beat-v2/scenes/parts.ts
 * Extraction: parametrised (theme), numbers unchanged
 */
import type { DrawList } from "../compositing/drawlist";
import { glow, halo, type Theme } from "../configuration/theme";
import { mixc } from "../utilities/color";
import { clamp } from "../utilities/math";

/** heat: 1 while it is still the hot shape it came from. to: progress 0..1. live: 1 while it runs. done: a pulse when it arrives. flip: runs the other way round. */
export const capsule = (d: DrawList, x: number, y: number, w: number, h: number, o: { theme: Theme; alpha?: number; heat?: number; to?: number; live?: number; done?: number; z?: number; flip?: boolean }) => {
  const C = o.theme;
  const a = o.alpha ?? 1;
  const heat = o.heat ?? 0;
  const live = o.live ?? 0;
  const done = o.done ?? 0;
  const z = o.z ?? 0;
  const cool = 1 - heat;
  d.rect(x, y, w, h, { alpha: a, z, r: h / 2, fill: mixc(C.card, C.soft, heat), fill2: mixc(C.glass, C.accent, heat), lit: 0.9 * cool, glow: glow(C, heat * 0.55) });
  // Light inside the glass: a neutral sheen along the top, and a breath of colour low down while it is counting.
  d.pool(x, y, w, h, h / 2, x - w * 0.12, y + h * 0.62, w * 0.46, h * 0.46, C.silver, C.silver, 0.05 * a * cool, z);
  d.pool(x, y, w, h, h / 2, x + w * 0.1, y - h * 0.66, w * 0.34, h * 0.4, C.accent, C.accent, a * cool * (0.05 * live + 0.13 * done), z);
  d.ring(x, y, w - 4, h - 4, h / 2, 0, 1, 2.6, C.ink, { alpha: 0.13 * a * cool, z });
  const to = o.to ?? 0;
  if (to > 0.002) {
    const tip = clamp(live + done * 0.6);
    d.ring(x, y, w - 4, h - 4, h / 2, 0, to, 4.8, mixc(C.silver, C.ink, done), { alpha: a, z, flip: o.flip, head: mixc(C.ink, C.accent, tip), headLen: 74, glow: mixc(halo(C, 0.05 + 0.1 * done), glow(C, 0.42), tip * 0.75) });
  }
};
