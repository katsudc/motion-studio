/**
 * Type, icons and images as textures. Each glyph is drawn once, well above the largest size it reaches on screen.
 *
 * Origin: src/feel-every-beat-v2/engine/atlas.ts, with the duplicate-character check of src/feel-every-beat-definitive/atlas.ts
 * Extraction: parametrised: fonts, faces, characters, icons and images come from an AtlasConfig; the drawing and packing code is the original
 */
/** Artwork on a 24-unit grid. stroke: line width; without it the paths are filled. */
export type Icon = { d: readonly string[]; fill?: readonly string[]; stroke?: number };
export type Font = { family: string; url: string; weight?: string; stretch?: string };
/** w is both the CSS weight and the name scenes use. px: raster size; choose it above the largest size on screen. */
export type Face = { w: number; px: number; chars: string; family: string; stretch?: CanvasFontStretch };
export type AtlasConfig = {
  fonts: readonly Font[]; faces: readonly Face[]; icons?: Readonly<Record<string, Icon>>;
  /** One picture that holds equal tiles, row by row. */
  images?: { url: string; columns: number; rows: number };
  /** Side of the glyph texture. */
  size?: number;
};
type Cell = { u0: number; v0: number; u1: number; v1: number; adv: number };
export type Atlas = {
  glyph: HTMLCanvasElement; cover: HTMLCanvasElement | HTMLImageElement; sheet: { columns: number; rows: number };
  cells: Map<string, Cell>; kern: (w: number, a: string, b: string) => number; icon: (n: string) => Cell;
};
/** Quad around a glyph, in em: side bearing, height above and below the baseline. */
export const GLYPH = { pad: 0.14, up: 1.02, down: 0.36 };
export const ICON_PX = 420;

/** Every character a set of lines needs, once, plus the space. New helper: the original lists characters by hand. */
export const charsOf = (...lines: readonly string[]) => [...new Set([...lines.join(""), " "])].join("");

const loadImages = async (url?: string) => {
  if (!url) {
    const none = document.createElement("canvas");
    none.width = none.height = 2;
    return none;
  }
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
};

export const buildAtlas = async (o: AtlasConfig): Promise<Atlas> => {
  const W = o.size ?? 8192;
  for (const f of o.fonts) {
    const face = new FontFace(f.family, `url(${f.url})`, { ...(f.weight ? { weight: f.weight } : {}), ...(f.stretch ? { stretch: f.stretch } : {}) });
    await face.load();
    document.fonts.add(face);
  }
  const cover = await loadImages(o.images?.url);

  const glyph = document.createElement("canvas");
  glyph.width = W;
  glyph.height = W;
  const g = glyph.getContext("2d", { willReadFrequently: false })!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, W);
  g.fillStyle = "#fff";
  g.textBaseline = "alphabetic";
  g.fontKerning = "normal";
  const cells = new Map<string, Cell>();
  const pick = (w: number, px: number) => {
    const face = o.faces.find((f) => f.w === w);
    if (!face) throw new Error(`No face with weight ${w}`);
    g.font = `${w} ${px}px "${face.family}"`;
    g.fontStretch = face.stretch ?? "normal";
  };
  let x = 8;
  let y = 8;
  let row = 0;
  const place = (w: number, h: number) => {
    if (x + w + 24 > W) {
      x = 8;
      y += row + 24;
      row = 0;
    }
    const at = { x, y };
    x += w + 24;
    row = Math.max(row, h);
    if (y + h > W) throw new Error("Glyph atlas is full: use fewer characters or a smaller px");
    return at;
  };
  for (const f of o.faces) {
    pick(f.w, f.px);
    for (const ch of f.chars) {
      if (cells.has(`${f.w}${ch}`)) continue;
      const adv = g.measureText(ch).width / f.px;
      const w = Math.ceil((adv + GLYPH.pad * 2) * f.px);
      const h = Math.ceil((GLYPH.up + GLYPH.down) * f.px);
      const at = place(w, h);
      g.fillText(ch, at.x + GLYPH.pad * f.px, at.y + GLYPH.up * f.px);
      cells.set(`${f.w}${ch}`, {
        u0: at.x / W,
        v0: at.y / W,
        u1: (at.x + (adv + GLYPH.pad * 2) * f.px) / W,
        v1: (at.y + (GLYPH.up + GLYPH.down) * f.px) / W,
        adv,
      });
    }
  }
  for (const [name, icon] of Object.entries(o.icons ?? {})) {
    const at = place(ICON_PX, ICON_PX);
    g.save();
    // 24-unit artwork with a 2-unit margin on every side.
    g.translate(at.x, at.y);
    g.scale(ICON_PX / 28, ICON_PX / 28);
    g.translate(2, 2);
    g.strokeStyle = "#fff";
    g.lineWidth = icon.stroke ?? 0;
    g.lineCap = "round";
    g.lineJoin = "round";
    for (const d of icon.d) {
      const path = new Path2D(d);
      if (icon.stroke) g.stroke(path);
      else g.fill(path);
    }
    for (const d of icon.fill ?? []) g.fill(new Path2D(d));
    g.restore();
    cells.set(`icon:${name}`, {
      u0: at.x / W,
      v0: at.y / W,
      u1: (at.x + ICON_PX) / W,
      v1: (at.y + ICON_PX) / W,
      adv: 1,
    });
  }
  const kerns = new Map<string, number>();
  const kern = (w: number, a: string, b: string) => {
    const k = `${w}${a}${b}`;
    let v = kerns.get(k);
    if (v === undefined) {
      pick(w, 200);
      v = (g.measureText(a + b).width - g.measureText(a).width - g.measureText(b).width) / 200;
      kerns.set(k, v);
    }
    return v;
  };
  const icon = (n: string) => {
    const cell = cells.get(`icon:${n}`);
    if (!cell) throw new Error(`There is no icon called "${n}"`);
    return cell;
  };
  return { glyph, cover, sheet: { columns: o.images?.columns ?? 1, rows: o.images?.rows ?? 1 }, cells, kern, icon };
};

const made = new WeakMap<AtlasConfig, Promise<Atlas>>();
/** Built once per configuration object, so declare it outside the component. */
export const loadAtlas = (o: AtlasConfig) => {
  let p = made.get(o);
  if (!p) made.set(o, (p = buildAtlas(o)));
  return p;
};
