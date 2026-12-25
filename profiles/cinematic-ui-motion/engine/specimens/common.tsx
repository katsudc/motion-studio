/** What the specimens share: a theme that belongs to nobody, two open fonts, eight abstract pictures, and a plain room. */
import { AbsoluteFill, staticFile } from "remotion";
import { type AtlasConfig, type Camera, charsOf, darkLights, darkRoom, type EngineConfig, ICONS, type Lights, makeTheme, type Room, type Scene, Stage } from "../reusable-core";

export const theme = makeTheme({
  accent: "#FFB020", soft: "#FFDD9A", hot: "#FFF6E2", deep: "#6A4206", foot: "#3F2803", accentFoot: "#D98E0C", light: "#FF9E0F",
  ink: "#F7F5F2", silver: "#D8D5D0", grey: "#A6A29C", dim: "#6B6863", faint: "#383633", bar: "#3D3B38", panel: "#1D1C1A", card: "#181715", glass: "#0C0B0A", black: "#000000",
});
const ASCII = charsOf("ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz", "0123456789.,:%");
const [TEXT, DISPLAY] = ["Specimen Text", "Specimen Display"];
export const atlas: AtlasConfig = {
  fonts: [{ family: TEXT, url: staticFile("specimens/fonts/figtree.woff2"), weight: "300 900" }, { family: DISPLAY, url: staticFile("specimens/fonts/mona.woff2"), weight: "200 900", stretch: "75% 125%" }],
  faces: [{ w: 500, px: 180, chars: ASCII, family: TEXT }, { w: 600, px: 260, chars: ASCII, family: TEXT }, { w: 700, px: 340, chars: ASCII, family: TEXT }, { w: 590, px: 560, chars: "LEAVRY.MKITONW ", family: DISPLAY, stretch: "semi-expanded" }],
  icons: ICONS, images: { url: staticFile("specimens/tiles.png"), columns: 4, rows: 2 },
};
/** The usual dark room, a little brighter overhead, with whatever a specimen wants to change. */
export const scene = (o: { camera: (t: number) => Camera; draw: Scene["draw"]; lights?: (t: number, c: Camera) => Partial<Lights>; room?: (t: number, c: Camera) => Partial<Room> }): Scene => ({
  camera: o.camera, draw: o.draw,
  lights: (t) => { const c = o.camera(t); return { ...darkLights(c), ...o.lights?.(t, c) }; },
  room: (t) => { const c = o.camera(t); return { ...darkRoom(c, t), topA: 0.24, pool: theme.accent, ...o.room?.(t, c) }; },
});
export type SpecimenProps = { readonly samples: number; readonly shutterAngle: number };
export const specimen = (film: Scene, more: { sound?: React.ReactNode; config?: EngineConfig; open?: (t: number) => number } = {}): React.FC<SpecimenProps> =>
  function Specimen({ samples, shutterAngle }) {
    return <AbsoluteFill style={{ backgroundColor: "#000000" }}>{more.sound}<Stage scene={film} atlas={atlas} samples={samples} shutterAngle={shutterAngle} config={more.config} open={more.open} /></AbsoluteFill>;
  };
export const FLAT: Camera = { x: 0, y: 0, z: 0, dist: 1200, pitch: 0, yaw: 0, roll: 0, fx: 0, fy: 0, fz: 0, lens: 26, edge: 0 };
