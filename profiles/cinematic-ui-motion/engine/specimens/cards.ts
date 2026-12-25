/** CARDS. One swings open, its neighbours unfold from depth, the lens rides past them, and the chosen one becomes a panel. */
import { cardToPanel, clamp, E, fallBack, fromBehind, glide, hex, lerp, makeRig, makeSwing, passingSheen, smooth, unfold } from "../reusable-core";
import { FLAT, scene, specimen, theme as C } from "./common";

const CARD = 440, PITCH = 500, PICK = 4;
const at = (i: number) => i * PITCH;
const Q = { swing: 0.25, ride: [1.5, 3.4] as const, select: 3.6, open: 3.68, text: 3.9 };
const door = makeSwing({ right: CARD / 2, y: 0, size: CARD, radius: 22, begin: Q.swing });
const camera = makeRig({ ...FLAT, x: 60, dist: 1250, lens: 70 }, [
  [0.4, 1.4, E.inOut, { yaw: -13, pitch: 2, x: 150, dist: 1180, lens: 56 }],
  [1.35, 2.3, E.inOut, { yaw: -48, pitch: 7, dist: 900, y: -20, lens: 56, edge: 3 }],
  [2.8, 3.5, E.inOut, { yaw: 0, pitch: 0, dist: 1150, y: 0, edge: 0 }],
  [Q.select - 0.04, 4.3, E.whip, { dist: 1440, lens: 28 }],
  [4.2, 5, E.inOut, { dist: 1400 }],
], 5, (t, c) => { const k = glide(t, Q.ride); if (t > Q.ride[0]) { c.x = lerp(c.x, at(PICK), k); c.fx = lerp(0, at(PICK), clamp(k * 1.05)); } }, [[Q.select, 9]]);

export const Cards = specimen(scene({
  camera,
  draw: (d, t) => {
    const back = fallBack(t, Q.select, E.out);
    for (const i of [-1, 7, 6, 5, 1, 2, 3, 4, 0]) {
      if (i === PICK && t >= Q.select - 0.02) continue;
      if (i === 0) { door.draw(d, 0, t, back); continue; }
      const u = unfold(t, Q.swing + 0.22 + (Math.abs(i) - 1) * 0.07 + (i < 0 ? 0.05 : 0), Math.sign(i), back);
      if (u.shown) d.cover((i + 8) % 8, at(i) + u.dx, 0, CARD, 22, { ...u, edge: 0.2, sheen: passingSheen(at(i), 0, at(PICK), glide(t, Q.ride), smooth(1.9, 2.2, t)) });
    }
    if (t < Q.select - 0.02) return;
    const p = cardToPanel(d, t, PICK, { x: at(PICK), y: 0, card: CARD, radius: 22, panel: { w: 1240, h: 520, radius: 44 }, art: 424, pad: 48, select: Q.select, open: Q.open, spill: hex("#2E6B55"), reflect: [3.7, 5], theme: C });
    const x = at(PICK) - 92, limit = p.right - 22;
    ([["Card to panel", 72, 700, 40, C.ink], ["Text comes from behind its edge", 34, 500, -20, C.grey]] as const).forEach(([line, size, w, y, color], i) => {
      const r = fromBehind(t, Q.text + 0.08 * i, p.artRight, Math.max(p.artRight + 11, limit), 0.5);
      d.text(line, x + r.dx, y, { size, w, track: i ? 0 : -0.025, color, z: p.z + 5, alpha: smooth(Q.text - 0.06 + 0.08 * i, Q.text + 0.1 + 0.08 * i, t), clipX: r.clipX });
    });
  },
}));
