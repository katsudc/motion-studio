/**
 * The colours components ask for, by the job they do. There is no default theme on purpose: a brand supplies it.
 *
 * Origin: the roles of C, glow and halo in src/feel-every-beat-v2/world.ts
 * Extraction: parametrised. The original values are brand identity and live in design-tokens/identity.spotify.json
 */
import { hex, mul, type RGB } from "../utilities/color";

type Role =
  /** The one saturated colour, kept for what is active, selected or moving. */
  | "accent"
  /** The accent towards white; near-white heat; the accent in shadow; the darkest foot of an energised bar. */
  | "soft" | "hot" | "deep" | "foot"
  /** The lower edge of solid accent shapes. */
  | "accentFoot"
  /** What the accent throws into the lens. Slightly deeper than the accent itself. */
  | "light"
  | "ink" | "silver" | "grey" | "dim" | "faint"
  | "bar" | "panel" | "card" | "glass" | "black";
export type ThemeHex = Record<Role, string>;
export type Theme = Record<Role, RGB>;
export const makeTheme = (h: ThemeHex): Theme => Object.fromEntries(Object.entries(h).map(([k, v]) => [k, hex(v)])) as Theme;

/** Light thrown into the lens. Kept low on purpose: contrast and focus do the work. */
export const glow = (th: Theme, k: number, c: RGB = th.light): RGB => mul(c, k);
export const halo = (th: Theme, k: number): RGB => mul(th.silver, k);
