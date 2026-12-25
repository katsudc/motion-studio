/** WAVE. A recording stands up, is read by a light on its own thirty-second notes, answers the drum, and becomes the strokes of a line. Song: music-analysis/test_song.py, measured by song_json.py. */
import { Html5Audio, staticFile } from "remotion";
import { barPhase, E, ease, inFrame, lamp, layoutLetters, leaveTimes, makeCoast, makePen, makePlayhead, makeRig, makeSong, makeStems, makeWaveform, makeWriteOn, mul, passTimes, rail, rideBeside, RIDE, smooth, STROKES_MONA_590, type V3, wordEnds } from "../reusable-core";
import { FLAT, scene, specimen, theme as C } from "./common";
import measured from "./song.json";

const song = makeSong(measured);
const k = song.at;
const Q = { emerge: 0.1, land: k(0, 4), wave: k(0, 8), dive: [1.7, 2.7] as const, gather: [k(2, 9), k(2, 14)] as const, words: [k(3, 0), k(3, 6)], dot: k(3, 12), leave: 20, arrive: 21 };
const RUN = { x: 0, y: 0, w: 1240, step: 30 };
const { coast, readAt } = makeCoast({ x: RUN.x, land: Q.land, wake: Q.wave, v: 3000, tau: 0.2, creep: 60, speed: RUN.step / song.every });
const phase = barPhase(song.downbeat, song.every, RUN.step, readAt(RUN.x));
// Spacing by eye for this face: em, with optical corrections by pair.
const ADV: Record<string, number> = { L: 0.581, E: 0.659, A: 0.784, V: 0.795, R: 0.747, Y: 0.738, ".": 0.207, " ": 0.262 };
const SIZE = 176, BASE = RUN.y - 0.3645 * SIZE, CAP = 0.729 * SIZE;
const before = Q.words[0] - 0.1;
const letters = layoutLetters("LEAVE EARLY.", { size: SIZE, left: coast(before) + 96, advance: (c) => ADV[c], pair: { EA: 0.006, AV: -0.1, VE: -0.016, RL: 0, LY: -0.09, "Y.": -0.08 }, track: -0.014 });
const last = letters[letters.length - 1];
const [left, right] = [letters[0].x + 0.066 * SIZE, last.x + 0.176 * SIZE];
const pen = makePen({ lead: coast, before, y: RUN.y, words: Q.words, ends: wordEnds(letters), left, stop: { x: last.x + 0.103 * SIZE, y: BASE + 0.068 * SIZE, at: Q.dot }, finish: { kind: "toss", lift: BASE + CAP + 34 } });
const { headAt } = pen;
const writtenAt = passTimes(headAt, before - 0.05, Q.dot + 0.01);
const at = (t: number): V3 => [...headAt(t), 0] as unknown as V3;
const mid = (left + right) / 2;
const camera = makeRig({ ...FLAT, x: 560, fx: 600, dist: 1620 }, [
  [Q.wave, 2.6, E.inOutSoft, { x: 760, dist: 1470, yaw: -6 }],
  [Q.gather[0] - 0.06, Q.gather[1] - 0.02, E.inOut, { x: left + 350, y: 0, dist: 1210, pitch: 0, yaw: 0, roll: 0, fx: mid, fy: 0, lens: 34, edge: 0 }],
  [k(3, 1), Q.dot + 0.1, E.inOutSoft, { x: mid, dist: 1720 }],
], measured.seconds, (t, c) => rideBeside(c, ease(t, Q.dive[0], Q.dive[1], E.inOut) * (1 - ease(t, Q.gather[0] - 0.08, Q.gather[1] - 0.05, E.inOut)), [headAt(Math.min(t, before))[0], 0], RIDE), [[Q.land, 8], [Q.words[0], 20], [Q.words[1], 14], [Q.dot, 9]]);
const wave = makeWaveform({ song, theme: C, camera, axis: { ...RUN, phase, until: right + 1500 }, readAt, headAt, wave: Q.wave, end: Q.dot + 0.1, gather: { span: Q.gather, stems: makeStems(letters, SIZE, STROKES_MONA_590), left, right, base: BASE, writtenAt } });
const head = makePlayhead({ Q: { ...Q, toss: pen.toss }, at, unit: (t) => camera(t).dist / 1600, y: RUN.y, base: BASE, cap: CAP, stop: 0.07 * SIZE, theme: C });
const line = makeWriteOn({ letters, size: SIZE, w: 590, base: BASE, first: Q.words[0], stop: Q.dot, leave: Q.leave, until: 99, headAt, writtenAt, leftAt: leaveTimes(headAt, Q.leave, Q.arrive, 0), theme: C });
export const Wave = specimen(scene({
  camera,
  lights: (t) => ({ b: lamp(at(t), 120), bCol: mul(C.accent, 1.6 * smooth(Q.emerge, Q.land, t) * (1 - 0.8 * smooth(Q.dot, Q.dot + 0.3, t))) }),
  room: (t) => ({ topA: 0.12, poolA: 0.02 * smooth(Q.wave, 2, t), poolShape: [inFrame(camera, t, at(t))[0], -1.12, 0.6, 0.3] }),
  draw: (d, t) => {
    rail(d, t, { ...RUN, land: Q.land, head: headAt(Math.max(t, Q.land))[0], done: ease(t, Q.wave, Q.wave + 0.42, E.inOut), theme: C });
    wave.draw(d, t); line(d, t); head(d, t);
  },
}), { sound: <Html5Audio src={staticFile("specimens/song.wav")} />, open: (t) => smooth(Q.wave - 0.04, Q.wave + 0.1, t) * (1 - smooth(Q.dive[1] - 0.05, Q.dive[1] + 0.25, t)) });
