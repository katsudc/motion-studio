/** HEADLINE. Four words, a portrait frame, another tempo and key. The sound is tools/demo_headline.py of the audio package: same impact, new music. */
import { Html5Audio, staticFile } from "remotion";
import { advanceFrom, type DrawList, E, engineWith, layoutLetters, leaveTimes, makePen, makePlayhead, makeRig, makeWriteOn, passTimes, type Scene, wordEnds } from "../reusable-core";
import { FLAT, scene, specimen, theme as C } from "./common";
import cues from "./headline.json";

const SIZE = 130, BASE = -0.3645 * SIZE, CAP = 0.729 * SIZE;
const [first, , , last] = cues.words;
const camera = makeRig({ ...FLAT, x: -260, dist: 1500, lens: 50 }, [[first - 0.6, first + 0.3, E.inOut, { x: -200, dist: 1450 }], [first + 0.1, last + 0.6, E.inOutSoft, { x: 42, dist: 2420, lens: 34 }]], cues.seconds, () => {}, [...cues.words.map((w, i) => [w, i ? 12 : 20] as const), [cues.stop, 8]]);
/** Letter positions come from the font itself here, so they are known once the atlas is. */
const make = (d: DrawList) => {
  const letters = layoutLetters("MAKE IT MOVE NOW.", { size: SIZE, left: -630, advance: advanceFrom(d, 590), pair: { AK: -0.01, OV: -0.03, VE: -0.016, OW: -0.03, "W.": -0.06 }, track: -0.014 });
  const end = letters[letters.length - 1]; const before = first - 0.1;
  const pen = makePen({ lead: (t) => letters[0].x - 90 - 60 * (first - 0.1 - t), before, y: 0, words: cues.words, ends: wordEnds(letters, 6), left: letters[0].x, hop: 0.21, lastHop: 0.21, stop: { x: end.x + 0.103 * SIZE, y: BASE + 0.068 * SIZE, at: cues.stop }, finish: { kind: "toss", lift: BASE + CAP + 30 } });
  const Q = { emerge: 0.2, land: 0.3, wave: 0.5, gather: [0.6, 1.0] as const, toss: pen.toss, dot: cues.stop, leave: 30, arrive: 31 };
  return { line: makeWriteOn({ letters, size: SIZE, w: 590, base: BASE, first, stop: cues.stop, leave: 30, until: 99, headAt: pen.headAt, writtenAt: passTimes(pen.headAt, before - 0.05, cues.stop + 0.01), leftAt: leaveTimes(pen.headAt, 30, 31, 0), theme: C }),
    head: makePlayhead({ Q, at: (t) => [...pen.headAt(t), 0] as unknown as [number, number, number], unit: (t) => camera(t).dist / 1600, y: 0, base: BASE, cap: CAP, stop: 0.07 * SIZE, theme: C }) };
};
let made: ReturnType<typeof make> | null = null;
const film: Scene = scene({ camera, room: () => ({ topA: 0.14 }), draw: (d, t) => { made ??= make(d); made.line(d, t); made.head(d, t); } });
export const Headline = specimen(film, { config: engineWith({ frame: { width: 1080, height: 1920, focal: 1600 } }), sound: <Html5Audio src={staticFile("specimens/headline.wav")} /> });
