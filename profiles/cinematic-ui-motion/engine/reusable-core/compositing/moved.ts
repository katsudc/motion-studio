/**
 * Lets a group of elements keep its own coordinates.
 *
 * Origin: src/music-first/kit/moved.ts
 * Extraction: verbatim
 */
import { type DrawList, FLOATS, LINE_FLOATS } from "./drawlist";

/** Draws a scene in its own coordinates and sets it down somewhere else in the world. */
export const moved = (d: DrawList, [dx, dy]: readonly [number, number], draw: () => void) => {
  const [q, l] = [d.nq, d.nl];
  draw();
  for (let i = q * FLOATS; i < d.nq * FLOATS; i += FLOATS) {
    d.quads[i] += dx;
    d.quads[i + 1] += dy;
  }
  for (let i = l * LINE_FLOATS; i < d.nl * LINE_FLOATS; i += LINE_FLOATS) {
    d.lines[i] += dx;
    d.lines[i + 1] += dy;
  }
};
