/**
 * What a scene draws with. Everything is written into two arrays: 48 floats a quad, 20 a ribbon vertex.
 *
 * Origin: src/feel-every-beat-v2/engine/draw.ts
 * Extraction: parametrised: image sheet may have any number of columns and rows; weights and icon names are open
 */
import type { RGB } from "../utilities/color";
import type { V3 } from "../utilities/math";
import { type Atlas, GLYPH } from "./atlas";

const BLACK: RGB = [0, 0, 0];
export const FLOATS = 48;
export const LINE_FLOATS = 20;

type Common = {
  z?: number;
  alpha?: number;
  /** Extra focus blur in screen px, on top of the lens. */
  blur?: number;
  /** Light this element throws into the lens. */
  glow?: RGB;
  scale?: number;
};
export type RectOpts = Common & {
  r?: number;
  fill?: RGB;
  fill2?: RGB;
  fillA?: number;
  stroke?: RGB;
  strokeA?: number;
  strokeW?: number;
  /** 0..1, how much the border catches light from above. */
  topLight?: number;
  feather?: number;
  /** Response to the key light and to green light sources. */
  lit?: number;
  additive?: boolean;
  /** Lean of the vertical axis: x travelled per unit of height. Makes diagonal strokes. */
  skew?: number;
  clip?: readonly [number, number, number, number, number];
};
export type TextOpts = Common & {
  size: number;
  w?: number;
  color?: RGB;
  color2?: RGB;
  track?: number;
  align?: "left" | "center" | "right";
  /** World-space window: anything outside y0..y1 is hidden, with a soft edge. */
  window?: readonly [y0: number, y1: number, feather: number];
  each?: (i: number, n: number, x: number) => Partial<{ dx: number; dy: number; dz: number; alpha: number; blur: number; scale: number; color: RGB; glow: RGB }>;
  /** A light at world x that catches the letters' edges. */
  rim?: { x: number; amount: number; color: RGB };
  /** World-space limits left and right, with a soft edge. */
  clipX?: readonly [x0: number, x1: number, feather: number];
};

export class DrawList {
  quads = new Float32Array(FLOATS * 1024);
  lines = new Float32Array(LINE_FLOATS * 4096);
  nq = 0;
  nl = 0;
  ops: { kind: "q" | "l"; start: number; count: number }[] = [];
  constructor(readonly atlas: Atlas) {}
  reset() {
    this.nq = 0;
    this.nl = 0;
    this.ops = [];
  }
  private quad(v: readonly number[]) {
    if ((this.nq + 1) * FLOATS > this.quads.length) {
      const n = new Float32Array(this.quads.length * 2);
      n.set(this.quads);
      this.quads = n;
    }
    this.quads.set(v, this.nq * FLOATS);
    const last = this.ops[this.ops.length - 1];
    if (last?.kind === "q") last.count++;
    else this.ops.push({ kind: "q", start: this.nq, count: 1 });
    this.nq++;
  }

  rect(x: number, y: number, w: number, h: number, o: RectOpts = {}) {
    const a = o.alpha ?? 1;
    if (a <= 0.001 || w <= 0 || h <= 0) return;
    const f = o.fill ?? BLACK;
    const f2 = o.fill2 ?? f;
    const fa = (o.fill ? (o.fillA ?? 1) : (o.fillA ?? 0)) * a;
    const s = o.stroke ?? BLACK;
    const g = o.glow ?? BLACK;
    const c = o.clip;
    const k = o.scale ?? 1;
    // prettier-ignore
    this.quad([
      x, y, o.z ?? 0, 0, 1, 0, 0, (w / 2) * k, o.skew ?? 0, 1, 0, (h / 2) * k, 0, 0, 0, 0,
      f[0], f[1], f[2], fa, f2[0], f2[1], f2[2], fa,
      s[0], s[1], s[2], (o.strokeA ?? 1) * a, g[0] * a, g[1] * a, g[2] * a, o.additive ? 0 : 1,
      (o.r ?? 0) * k, o.stroke ? (o.strokeW ?? 1) * k : 0, (o.feather ?? 0) + 4, o.blur ?? 0,
      o.topLight ?? 0, o.feather ?? 0, 0, 0,
      c ? c[0] - x : 0, c ? c[1] - y : 0, c ? c[2] - x : 0, c ? c[3] - y : 0, c ? c[4] : 0, o.lit ?? 0, 0, 0,
    ]);
  }

  /** A pool of light that stays inside a rounded rectangle. cx, cy, rx, ry are in world units. */
  pool(x: number, y: number, w: number, h: number, r: number, cx: number, cy: number, rx: number, ry: number, c: RGB, c2: RGB, alpha: number, z = 0, glow: RGB = BLACK, blur = 0) {
    if (alpha <= 0.001) return;
    // prettier-ignore
    this.quad([
      x, y, z, 7, 1, 0, 0, w / 2, 0, 1, 0, h / 2, 0, 0, 0, 0, c[0], c[1], c[2], alpha, c2[0], c2[1], c2[2], 1,
      0, 0, 0, 0, glow[0] * alpha, glow[1] * alpha, glow[2] * alpha, 0, r, 0, 0, blur, cx - x, cy - y, rx, ry, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
  }

  /** Progress stroke on the outline of a rounded rectangle, clockwise from top centre. */
  ring(x: number, y: number, w: number, h: number, r: number, from: number, to: number, width: number, c: RGB, o: Common & { head?: RGB; headLen?: number; /** Runs the other way round. */ flip?: boolean } = {}) {
    const a = o.alpha ?? 1;
    if (a <= 0.001 || to <= from) return;
    const hd = o.head ?? c;
    const g = o.glow ?? BLACK;
    const k = o.scale ?? 1;
    // prettier-ignore
    this.quad([
      x, y, o.z ?? 0, 3, o.flip ? -1 : 1, 0, 0, (w / 2) * k, 0, 1, 0, (h / 2) * k, 0, 0, 0, 0, c[0], c[1], c[2], a, hd[0], hd[1], hd[2], o.head ? 1 : 0,
      0, 0, 0, 0, g[0], g[1], g[2], 1, r * k, width * k, width * k + 4, o.blur ?? 0, from, to, (o.headLen ?? 60) * k, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
  }

  /** One tile of the image sheet. turn: degrees it is swung back around its own vertical axis. */
  cover(i: number, x: number, y: number, size: number, r: number, o: Common & { turn?: number; tint?: number; edge?: number; sheen?: readonly [number, number]; emit?: number; sheenColor?: RGB; h?: number } = {}) {
    const a = o.alpha ?? 1;
    if (a <= 0.001) return;
    const yaw = ((o.turn ?? 0) * Math.PI) / 180;
    const { columns, rows } = this.atlas.sheet;
    const m = 0.0008;
    const mv = (m * columns) / rows;
    const u = (i % columns) / columns;
    const v = Math.floor(i / columns) / rows;
    const t = o.tint ?? 1;
    const s = o.sheenColor ?? [1, 1, 1];
    const g = o.glow ?? BLACK;
    const k = o.scale ?? 1;
    // prettier-ignore
    this.quad([
      x, y, o.z ?? 0, 2, Math.cos(yaw), 0, Math.sin(yaw), (size / 2) * k, 0, 1, 0, ((o.h ?? size) / 2) * k, u + m, v + mv, u + 1 / columns - m, v + 1 / rows - mv,
      t, t, t, a, 0, 0, 0, o.emit ?? 0, s[0], s[1], s[2], o.edge ?? 0.1, g[0], g[1], g[2], 1,
      r * k, 0, 0, o.blur ?? 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, o.sheen?.[0] ?? 0, o.sheen?.[1] ?? 0,
    ]);
  }

  icon(n: string, x: number, y: number, size: number, c: RGB, o: Common & { wipe?: number; color2?: RGB } = {}) {
    const a = o.alpha ?? 1;
    if (a <= 0.001) return;
    const q = this.atlas.icon(n);
    // Artwork is 24 of 28 units, so the quad is a little larger than the icon.
    const h = ((size / 2) * 28) / 24 * (o.scale ?? 1);
    const g = o.glow ?? BLACK;
    const d = o.color2 ?? c;
    const w = o.wipe;
    // prettier-ignore
    this.quad([
      x, y, o.z ?? 0, 1, 1, 0, 0, h, 0, 1, 0, h, q.u0, q.v0, q.u1, q.v1, c[0], c[1], c[2], a, d[0], d[1], d[2], a,
      0, 0, 0, 0, g[0], g[1], g[2], 1, 0, 0, 0, o.blur ?? 0, 0, 0, w === undefined ? 0 : (w * 2 - 1) * h * 1.15, w === undefined ? 0 : h * 0.22, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
  }

  /** 4: play to pause. 5: plus to check. */
  morph(kind: 4 | 5, x: number, y: number, size: number, k: number, c: RGB, o: Common & { strokeW?: number } = {}) {
    const h = (size / 2) * (o.scale ?? 1);
    const g = o.glow ?? BLACK;
    const a = o.alpha ?? 1;
    // prettier-ignore
    this.quad([
      x, y, o.z ?? 0, kind, 1, 0, 0, h, 0, 1, 0, h, 0, 0, 0, 0, c[0], c[1], c[2], a, c[0], c[1], c[2], a,
      0, 0, 0, 0, g[0], g[1], g[2], 1, 0, (o.strokeW ?? 0) * (o.scale ?? 1), 6, o.blur ?? 0, k, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
  }

  measure(s: string, size: number, w: number = 600, tr = 0) {
    let x = 0;
    for (let i = 0; i < s.length; i++) {
      const cell = this.atlas.cells.get(`${w}${s[i]}`);
      if (!cell) throw new Error(`"${s[i]}" is not in the ${w} face`);
      x += cell.adv + (i < s.length - 1 ? this.atlas.kern(w, s[i], s[i + 1]) + tr : 0);
    }
    return x * size;
  }

  /** x of every glyph origin, in world units from the start of the line. */
  layout(s: string, size: number, w: number = 600, tr = 0) {
    const out: number[] = [];
    let x = 0;
    for (let i = 0; i < s.length; i++) {
      out.push(x * size);
      x += this.atlas.cells.get(`${w}${s[i]}`)!.adv + (i < s.length - 1 ? this.atlas.kern(w, s[i], s[i + 1]) + tr : 0);
    }
    return out;
  }

  text(s: string, x: number, y: number, o: TextOpts) {
    const a = o.alpha ?? 1;
    if (a <= 0.001) return;
    const w = o.w ?? 600;
    const tr = o.track ?? 0;
    const width = this.measure(s, o.size, w, tr);
    const left = o.align === "center" ? x - width / 2 : o.align === "right" ? x - width : x;
    const xs = this.layout(s, o.size, w, tr);
    const c0 = o.color ?? [1, 1, 1];
    for (let i = 0; i < s.length; i++) {
      if (s[i] === " ") continue;
      const e = o.each?.(i, s.length, xs[i] / Math.max(1, width)) ?? {};
      const al = a * (e.alpha ?? 1);
      if (al <= 0.001) continue;
      const cell = this.atlas.cells.get(`${w}${s[i]}`)!;
      const k = e.scale ?? 1;
      const hw = ((cell.adv + GLYPH.pad * 2) * o.size) / 2;
      const hh = ((GLYPH.up + GLYPH.down) * o.size) / 2;
      const px = left + xs[i] + (cell.adv * o.size) / 2 + (e.dx ?? 0);
      const py = y + ((GLYPH.up - GLYPH.down) / 2) * o.size + (e.dy ?? 0);
      const c = e.color ?? c0;
      const d = e.color ?? o.color2 ?? c0;
      const g = e.glow ?? o.glow ?? BLACK;
      const win = o.window;
      const sw = o.rim;
      const cx = o.clipX;
      // prettier-ignore
      this.quad([
        px, py, (o.z ?? 0) + (e.dz ?? 0), 1, 1, 0, 0, hw * k, 0, 1, 0, hh * k, cell.u0, cell.v0, cell.u1, cell.v1,
        c[0], c[1], c[2], al, d[0], d[1], d[2], al, sw?.color[0] ?? 0, sw?.color[1] ?? 0, sw?.color[2] ?? 0, 0, g[0], g[1], g[2], 1,
        0, 0, 0, (o.blur ?? 0) + (e.blur ?? 0), 0, 0, 0, 0,
        cx ? cx[0] - px : win ? -1e5 : 0, win ? win[0] - py : cx ? -1e5 : 0, cx ? cx[1] - px : win ? 1e5 : 0, win ? win[1] - py : cx ? 1e5 : 0, cx ? cx[2] : win ? win[2] : 0, 0, sw?.x ?? 0, sw?.amount ?? 0,
      ]);
    }
  }

  /**
   * The energised chart bar. full is the height it is heading for, edge how far the bright leading edge reaches down,
   * heat how hot that edge is, flow the height of the ripple of light running up inside.
   */
  bar(x: number, y0: number, w: number, h: number, o: { r: number; full: number; edge: number; heat: number; flow: number; foot: RGB; body: RGB; hot: RGB; white?: number; glow: RGB; alpha?: number; z?: number; blur?: number }) {
    if (h <= 0) return;
    // prettier-ignore
    this.quad([
      x, y0 + h / 2, o.z ?? 0, 8, 1, 0, 0, w / 2, 0, 1, 0, h / 2, 0, 0, 0, 0, o.foot[0], o.foot[1], o.foot[2], o.alpha ?? 1, o.body[0], o.body[1], o.body[2], 1,
      o.hot[0], o.hot[1], o.hot[2], o.white ?? 0, o.glow[0], o.glow[1], o.glow[2], 1, o.r, 0, 4, o.blur ?? 0, o.edge, o.heat, o.full, o.flow, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
  }

  /** A continuous ribbon. at(u) gives position, half width, colour and light for u in 0..1. */
  line(n: number, at: (u: number) => { p: V3; w: number; c: RGB; a: number; g?: RGB; add?: boolean; core?: RGB; k?: number }) {
    const pts = Array.from({ length: n + 1 }, (_, i) => at(i / n));
    if (pts.every((p) => p.a <= 0.001)) return;
    const start = this.nl;
    const push = (i: number, side: number) => {
      const p = pts[i];
      const q = pts[Math.min(n, i + 1)];
      const o = pts[Math.max(0, i - 1)];
      const g = p.g ?? BLACK;
      if ((this.nl + 1) * LINE_FLOATS > this.lines.length) {
        const b = new Float32Array(this.lines.length * 2);
        b.set(this.lines);
        this.lines = b;
      }
      // prettier-ignore
      this.lines.set([
        p.p[0], p.p[1], p.p[2], side, (q.p[0] - o.p[0]) || 1e-4, q.p[1] - o.p[1], q.p[2] - o.p[2], p.w,
        p.c[0], p.c[1], p.c[2], p.a, g[0], g[1], g[2], p.add ? 0 : 1, p.core?.[0] ?? 0, p.core?.[1] ?? 0, p.core?.[2] ?? 0, p.core ? (p.k ?? 1) : 0,
      ], this.nl * LINE_FLOATS);
      this.nl++;
    };
    push(0, -3); push(0, 3);
    for (let i = 0; i <= n; i++) { push(i, -1); push(i, 1); }
    push(n, -2); push(n, 2);
    this.ops.push({ kind: "l", start, count: this.nl - start });
  }
}
