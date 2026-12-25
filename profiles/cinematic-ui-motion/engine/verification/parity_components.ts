import { DrawList as OldList } from "original/feel-every-beat-v2/engine/draw";
import * as P from "original/feel-every-beat-v2/scenes/parts";
import * as OShelf from "original/feel-every-beat-v2/scenes/shelf";
import * as OStats from "original/feel-every-beat-v2/scenes/stats";
import * as OTitle from "original/feel-every-beat-v2/scenes/title";
import * as ORoom from "original/feel-every-beat-v2/scenes/room";
import * as O from "original/feel-every-beat-v2/world";
import { fit as oldFit } from "original/feel-every-beat-definitive/catalog";
import * as PW from "original/music-first/premium/world";
import * as PC from "original/music-first/premium/cues";
import * as PStats from "original/music-first/premium/stats";
import { slogan as pSlogan } from "original/music-first/premium/slogan";
import { film as emotional } from "original/music-first/emotional/film";
import { makeLight } from "original/music-first/kit/light";
import { makePlayer } from "original/music-first/kit/player";
import { makeHeadline } from "original/music-first/kit/title";
import * as KRig from "original/music-first/kit/rig";
import * as KShow from "original/music-first/kit/show";
import * as OMath from "original/feel-every-beat-v2/engine/math";
import { makeSong as oldSong } from "original/music-first/kit/song";
import { moved as oldMoved } from "original/music-first/kit/moved";
import premiumSong from "original/music-first/premium/song.json";
import motion from "original/../analysis/cache/motion.json";
import * as N from "../reusable-core/index";

declare const process: { exitCode?: number };
// ---------------------------------------------------------------- the same pretend font for both
const cell = (c: number, i: number) => ({ u0: c / 200, v0: i / 9, u1: c / 200 + 0.004, v1: i / 9 + 0.1, adv: 0.3 + ((c * 37) % 50) / 100 });
const cells = new Map<string, ReturnType<typeof cell>>();
[500, 600, 700, 590, 750].forEach((w, i) => { for (let c = 32; c < 127; c++) cells.set(`${w}${String.fromCharCode(c)}`, cell(c, i)); });
["clock", "artist", "note", "shuffle", "repeat", "prev", "next", "chevron", "arc1", "arc2", "arc3"].forEach((n, i) => cells.set(`icon:${n}`, cell(i, 6)));
const atlas = { cells, sheet: { columns: 4, rows: 2 }, kern: (w: number, a: string, b: string) => (((w + a.charCodeAt(0) * 7 + b.charCodeAt(0) * 3) % 11) - 5) / 400, icon: (n: string) => cells.get(`icon:${n}`)! };
const [A, B] = [new OldList(atlas as never), new N.DrawList(atlas as never)];

// ---------------------------------------------------------------- comparing
let [all, bad] = [0, 0];
const times = (a: number, b: number, n = 160) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.37)) / n);
const same = (a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number, n: number) => { for (let k = 0; k < n; k++) if (!(Math.abs(a[i + k] - b[j + k]) <= 1e-5 * Math.max(1, Math.abs(a[i + k])))) return false; return true; };
const report = (name: string, ok: number, of: number, what: string) => { all++; const good = ok === of && of > 0; if (!good) bad++; console.log(`${good ? "same     " : "DIFFERENT"} ${name.padEnd(46)} ${ok} of ${of} ${what}`); };
/** Everything the component draws has to occur in what the original scene draws, in the same order. whole: nothing may be left over. */
const drawn = (name: string, ts: readonly number[], old: (d: never, t: number) => void, now: (d: N.DrawList, t: number) => void, whole = false) => {
  let [ok, of] = [0, 0];
  for (const t of ts) {
    A.reset(); B.reset(); old(A as never, t); now(B, t);
    for (const [a, na, b, nb, w] of [[A.quads, A.nq, B.quads, B.nq, N.FLOATS], [A.lines, A.nl, B.lines, B.nl, N.LINE_FLOATS]] as const) {
      if (whole) { of += Math.max(na, nb); for (let i = 0; i < Math.min(na, nb); i++) ok += +same(a, i * w, b, i * w, w); continue; }
      let i = 0;
      for (let j = 0; j < nb; j++) { of++; const from = i; while (i < na && !same(a, i * w, b, j * w, w)) i++; if (i < na) { ok++; i++; } else i = from; }
    }
  }
  report(name, ok, of, "vertices and shapes");
};
const values = (name: string, ts: readonly number[], old: (t: number) => readonly number[], now: (t: number) => readonly number[], tol = 1e-6) => {
  let [ok, of, worst] = [0, 0, 0];
  for (const t of ts) { const [a, b] = [old(t), now(t)]; a.forEach((v, i) => { of++; const e = Math.abs(v - b[i]) / Math.max(1, Math.abs(v)); worst = Math.max(worst, e); if (e <= tol) ok++; }); }
  report(name, ok, of, `values, largest difference ${worst.toExponential(1)}`);
};
const cam = (c: object) => ["x", "y", "z", "dist", "pitch", "yaw", "roll", "fx", "fy", "fz", "lens", "edge"].map((k) => (c as Record<string, number>)[k]);

// ---------------------------------------------------------------- the approved film's colours in the engine's roles
const theme = N.makeTheme({ accent: "#1ED760", soft: "#8DF7B4", hot: "#E4FFEE", deep: "#0B5C2A", foot: "#07421D", accentFoot: "#17B64E", light: "#17D158", ink: "#F5F5F7", silver: "#D5D8D8", grey: "#A0A3A6", dim: "#66696C", faint: "#36383A", bar: "#393B3D", panel: "#1B1C1D", card: "#161718", glass: "#0A0B0C", black: "#000000" });
const { Q } = O;
const px = (t: number) => O.camera(t).dist / 1600;

// ---------------------------------------------------------------- camera
const follow = (t: number, c: N.Camera) => {
  if (t > Q.track[0] - 0.05 && t < 10.08) {
    const k = N.glide(t, Q.track); const z = N.ease(t, Q.zoom[0], Q.zoom[1], N.E.whip);
    c.x = N.lerp(N.lerp(c.x, O.PLAYER.x, t < Q.zoom[0] ? k : 1), O.PLAY.x, z); c.fx = N.lerp(N.lerp(O.SHELF.x, O.PLAYER.x, N.clamp(k * 1.05)), O.PLAY.x, z); c.fy = N.lerp(O.SHELF.y, O.PLAY.y, z);
    if (t >= Q.zoom[0]) c.y = N.lerp(O.PLAYER.y, O.PLAY.y, z);
  }
  N.rideBeside(c, N.ease(t, Q.dive[0], Q.dive[1], N.E.inOut) * (1 - N.ease(t, 13.14, 13.92, N.E.inOut)), [O.headAt(Math.min(t, 13.9))[0], O.RUN.y]);
};
const { _START, _MOVES, _coast } = O as unknown as { _START: N.Camera; _MOVES: N.Move[]; _coast: (t: number) => number };
const rig = N.makeRig(_START, _MOVES, 20, follow, [[Q.select, 9], [Q.press, -7], [Q.words[0], 20], [Q.words[1], 12], [Q.words[2], 14]]);
values("camera: the whole approved move, 20 s", times(0, 19.98, 2400), (t) => cam(O.camera(t)), (t) => cam(rig(t)));
{
  const moves: KRig.Move[] = [[0.1, 0.9, OMath.E.whip, { x: 300, dist: 700, yaw: 20 }], [0.6, 1.6, OMath.E.inOut, { y: -200, lens: 60 }]]; const start = { ..._START };
  const [a, b] = [KRig.makeRig(start, moves, 2, () => {}, [[1, 12]]), N.makeRig(start, moves, 2, () => {}, [[1, 12]])]; values("camera: makeRig of the music-first kit", times(0, 1.99), (t) => cam(a(t)), (t) => cam(b(t)));
}
values("camera: project and unproject", times(0, 20), (t) => { const v = OMath.makeView(O.camera(t)); const p = v.project([700, 400, 30]); return [p.x, p.y, p.d, v.focus, ...v.unproject(500, 300), ...v.view]; }, (t) => { const v = N.makeView(O.camera(t)); const p = v.project([700, 400, 30]); return [p.x, p.y, p.d, v.focus, ...v.unproject(500, 300), ...v.view]; });
values("camera: inFrame", times(1, 19), (t) => O.inFrame(t, [900, 700, 0]), (t) => N.inFrame(O.camera, t, [900, 700, 0]), 1e-4);

// ---------------------------------------------------------------- transitions
const flight = N.makeFlight({
  camera: O.camera, from: [O.PLAY.x, O.PLAY.y], to: [O.RUN.x, O.RUN.y], depart: Q.emerge, land: Q.land, landing: 2350,
  path: [[1004, 440], [1082, 318], [1190, 218], [1310, 190], [1372, 272], [1322, 424], [1136, 604], [862, 738], [588, 792], [384, 756], [286, 664], [312, 572]],
  speed: ((s) => (u: number) => N.track(u, [[0, 0.62], [0.16, 0.86, N.E.linear], [0.3, 0.64, N.E.linear], [0.56, 1.75, s], [0.8, 0.95, s], [1, 0, s]]))((x: number) => x * x * (3 - 2 * x)), after: (t) => [...O.headAt(t), 0] as unknown as N.V3,
});
values("flight: place and speed of the light", times(Q.emerge, Q.land + 0.3), (t) => [...O.lightAt(t), O.flightSpeed(t)], (t) => [...flight.lightAt(t), flight.speed(t)]);
values("flight: the stroke behind it", times(Q.emerge + 0.02, Q.land + 0.2), (t) => [0, 0.3, 0.8].flatMap((u) => [...O.tailAt(t)(N.lerp(Q.emerge, t, u))]), (t) => [0, 0.3, 0.8].flatMap((u) => [...flight.tailAt(t)(N.lerp(Q.emerge, t, u))]));
const BEGIN = OShelf.TOPPED - 0.2; const RIGHT = O.SHELF.x + 220;
const door = N.makeSwing({ right: RIGHT, y: O.SHELF.y, size: 440, radius: 22, begin: BEGIN });
drawn("swing: the first card opens", times(BEGIN, 6.6), OShelf.shelf, (d, t) => door.draw(d, 1, t));
values("swing: the light on its free corner", times(OShelf.TOPPED, OShelf.TOPPED + 0.7), (t) => OShelf.lead(t - 0.05 < OShelf.TOPPED ? OShelf.TOPPED : t - 0.05, t), (t) => door.corner(t - 0.05 < OShelf.TOPPED ? OShelf.TOPPED : t - 0.05, OShelf.TOPPED, t));
drawn("unfold: neighbours from depth, passing sheen", times(5.45, 8.4), OShelf.shelf, (d, t) => {
  const back = N.fallBack(t, Q.select, N.E.out); const k = N.glide(t, Q.track);
  ([[7, 6], [1, 3], [2, 7]] as const).forEach(([i, tile]) => { const u = N.unfold(t, OShelf.TOPPED + 0.02 + (i - 1) * 0.07, 1, back); if (u.shown) d.cover(tile === 6 ? [2, 4, 1, 3, 7, 4, 6, 0, 5, 2, 3, 1][9] : tile, O.shelfX(i) + u.dx, O.SHELF.y, 440, 22, { turn: u.turn, z: u.z, alpha: u.alpha, tint: u.tint, edge: 0.2, sheen: N.passingSheen(O.shelfX(i), O.SHELF.x, O.PLAYER.x, k, N.smooth(6.7, 7.0, t)) }); });
});
drawn("card to panel: the chosen record opens", times(Q.select, 10.9), OShelf.player, (d, t) => void N.cardToPanel(d, t, 0, { x: O.PLAYER.x, y: O.PLAYER.y, card: 440, radius: 22, panel: { w: O.PLAYER.w, h: O.PLAYER.h, radius: 44 }, art: 424, pad: 48, select: Q.select, open: Q.player, away: (s) => N.ease(s, Q.emerge - 0.06, Q.emerge + 0.46, N.E.inOut), spill: N.hex("#1B5A38"), spillAmount: (s) => 1 - 0.8 * N.ease(s, Q.zoom[0], Q.zoom[1], N.E.linear), reflect: [8.1, 9.8], theme }));
drawn("fold: a bar becomes a capsule", times(Q.collapse[0], Q.bud2 - 0.01), OStats.metrics, (d, t) => {
  const g = N.foldToCapsule(t, { fold: Q.collapse as unknown as [number, number], open: Q.pill, bar: { w: O.BAR.w, h: O.BAR.h, y: O.BAR.base + O.BAR.h / 2 }, bead: 46, capsule: { w: O.PILLS[0].w, h: O.PILL_H, y: O.PILL_Y } });
  if (g.opened < 0.001) d.bar(O.BAR.x, g.y - g.h / 2, g.w, g.h, { z: 14, r: N.lerp(8, 23, g.fold), full: g.h * 1.02, edge: 34 + 30 * g.fold, heat: 1, flow: -200, foot: N.mixc(theme.foot, theme.soft, g.fold), body: N.mixc(theme.accent, theme.soft, g.fold), hot: theme.hot, white: 0.75 * g.fold, glow: N.glow(theme, 0.75 + 0.5 * g.fold) });
  else { const r = Q.ring1; N.capsule(d, O.BAR.x, g.y, g.w, g.h, { theme, heat: g.heat, alpha: 1, to: 0.01 + 0.71 * N.ease(t, r[0], r[1], N.E.inOutSoft), live: N.smooth(r[0], r[0] + 0.1, t) * (1 - N.smooth(r[1] - 0.12, r[1] + 0.3, t)), done: N.hit(t, r[1] - 0.05, 0.22) }); }
});
const pill = (Qx: { open: number; close: readonly [number, number]; tap: number }, K: typeof O.KNOB, PL: typeof O.PILL, more?: { first: number; more: number }) => (d: N.DrawList, t: number) => {
  const g = N.pointToPill(t, { x: K.x, point: O.STOP.r, pill: { right: PL.x + PL.w / 2, h: PL.h }, open: Qx.open, close: Qx.close, ...(more ? { ...more, pace: 4.4, damp: 0.84 } : {}) });
  if (t > Qx.open) d.rect(g.mid, K.y, g.w, g.h, { alpha: g.alpha, r: g.h / 2, fill: N.mul(theme.card, 0.95), fill2: theme.glass, stroke: theme.ink, strokeA: 0.24, strokeW: 1.5, topLight: 1, lit: 0.8 });
};
drawn("point to pill, one step", times(Q.slogan, Q.logo - 0.01), OTitle.slogan, pill({ open: Q.slogan, close: Q.contract, tap: Q.tap }, O.KNOB, O.PILL));
{ const K = PW.run.KNOB; B.reset(); const first = K.x + 92 + B.measure("Your sound.", 57, 600, -0.014) + 62; drawn("point to pill, two steps", times(PC.Q.arrive, PC.Q.logo - 0.01), pSlogan, pill({ open: PC.Q.arrive, close: PC.Q.contract, tap: PC.Q.tap }, K, PW.run.PILL as typeof O.PILL, { first, more: PC.Q.lines[1] - 0.13 })); }

// ---------------------------------------------------------------- interface
drawn("capsule", times(0, 1), (d, t) => P.capsule(d, 10, 20, 380, 150, { alpha: 0.9, heat: 1 - t, to: t, live: Math.sin(t * 3), done: t * t, z: 4, flip: t > 0.5 }), (d, t) => N.capsule(d, 10, 20, 380, 150, { theme, alpha: 0.9, heat: 1 - t, to: t, live: Math.sin(t * 3), done: t * t, z: 4, flip: t > 0.5 }), true);
drawn("counter: rolling", times(2.7, 4), (d, t) => void P.rolling(d, t, Q.count1, "247", Q.wheels[0], 5, 6, 76, { alpha: 0.8, z: 3, blur: 1 }), (d, t) => void N.rolling(d, t, Q.count1, "247", Q.wheels[0], 5, 6, 76, { theme, alpha: 0.8, z: 3, blur: 1 }), true);
drawn("counter: settling on the beat", times(PC.Q.pill, PC.Q.bud2 - 0.01), PStats.metrics, (d, t) => { const n = N.ease(t, PC.Q.pill + 0.06, PC.Q.pill + 0.24, N.E.out); const g = N.foldToCapsule(t, { fold: PC.Q.collapse as [number, number], open: PC.Q.pill, bar: { w: O.BAR.w, h: O.BAR.h, y: O.BAR.base + O.BAR.h / 2 }, bead: 46, capsule: { w: O.PILLS[0].w, h: O.PILL_H, y: O.PILL_Y } }); N.settling(d, t, PC.Q.pill + 0.03, PC.Q.digits[0], "247", [16, 9, 2], O.BAR.x + 2, g.y - 27, 76, { theme, alpha: n, z: 6, blur: (1 - n) * 8 }); });
values("counter: how far it has run", times(2.7, 4), (t) => [P.counting(t, Q.count1)], (t) => [N.counting(t, Q.count1)]);
values("meter: hesitates, then commits", times(Q.fill[0] - 0.1, Q.fill[2] + 0.1), (t) => [P.filled(t)], (t) => [N.hesitate(t, Q.fill, O.AVG)]);
drawn("meter: the bar that takes on light", times(Q.fill[0], Q.collapse[0]), OStats.stats, (d, t) => N.meterBar(d, t, P.filled(t), { x: O.BAR.x, base: O.BAR.base, w: O.BAR.w, h: O.BAR.h, z: 14, line: O.AVG, full: Q.fill[2], flow: [1.96, 2.44], theme }));
drawn("chart bars that flash as they stand up", times(0.4, 1.6), OStats.stats, (d, t) => [0.62, 0.72, 0.5, 0.66, 0.84].forEach((v, i) => N.chartBar(d, t, Q.week[i], { x: O.BAR.x + (i - 5) * 118, base: O.BAR.base, w: O.BAR.w, h: v * O.BAR.h, z: 14, alpha: 1, theme })));
const button = (cues: { controls: readonly number[]; arm: number; press: number; release: number; emerge: number }, tail: (t: number) => (s: number) => N.V3, unit: (t: number) => number, beat?: (t: number) => number) => (d: N.DrawList, t: number) => N.pressButton(d, t, { ...O.PLAY, appear: cues.controls[2], Q: cues, theme, leave: { at: cues.emerge, tail, unit }, beat });
drawn("press button, then it leaves as light", times(8.4, Q.emerge + 0.4, 300), OShelf.player, button(Q, O.tailAt, px));
const beat = (t: number) => KRig.push(t, PC.song.at(3, 10), 0.07);
drawn("press button that feels the drum", times(PC.Q.controls[2], PC.Q.emerge + 0.4, 300), makePlayer(PW.show, beat).player, button(PC.Q, PW.show.tailAt, (t) => PW.camera(t).dist / 1600, beat));
values("press: the finger's travel", times(Q.arm - 0.1, Q.press + 0.6), (t) => [OShelf.pressed(t)], (t) => [N.pressed(t, Q)]);
drawn("confirm button", times(Q.slogan + 0.2, Q.contract[1] - 0.21), OTitle.slogan, (d, t) => { const g = N.pointToPill(t, { x: O.KNOB.x, point: O.STOP.r, pill: { right: O.PILL.x + O.PILL.w / 2, h: O.PILL.h }, open: Q.slogan, close: Q.contract }); N.confirmButton(d, t, { ...O.KNOB, r: N.lerp(O.STOP.r, O.KNOB.r, g.knob), tap: Q.tap, appear: Q.slogan + 0.12, foot: N.hex("#1AC655"), theme }); });
values("carousel: the approved glide", times(5.7, 8.2), (t) => [O.shelfGlide(t)], (t) => [N.glide(t, Q.track)]);
{ const k = PC.song.at; const g = N.drivenGlide(PC.Q.track, [[k(2, 6), 0.75, 0.12], [k(2, 10), 0.9, 0.13]]); values("carousel: a glide pushed by two kicks", times(PC.Q.track[0], PC.Q.track[1]), (t) => [PW.shelfGlide(t)], (t) => [g(t)]); }

// ---------------------------------------------------------------- light
drawn("bead and tail climbing out of the ring", times(Q.climb[0], 6.05), OShelf.climb, (d, t) => N.beadTrail(d, t, { at: (s) => OShelf.lead(s, t), from: Q.climb[0], span: N.lerp(0.2, 0.13, N.smooth(OShelf.TOPPED, OShelf.TOPPED + 0.2, t)), alpha: 1 - N.ease(t, OShelf.TOPPED + 0.16, OShelf.TOPPED + 0.56, N.E.inOutSoft), theme }), true);
{
  const { Q: q, run, song, show, camera } = { ...PC, ...PW }; const unit = (t: number) => camera(t).dist / 1600; const L = makeLight(show); const H = makeHeadline(show);
  drawn("energy stroke", times(q.emerge, q.land + 0.45), L.energy, (d, t) => N.energyStroke(d, t, { emerge: q.emerge, land: q.land, tail: show.tailAt(t), speed: show.lightSpeed, unit: unit(t), theme }), true);
  const head = N.makePlayhead({ Q: { ...q, toss: run.toss }, at: show.lightAt, unit, y: run.HEAD.y, base: run.HEAD.base, cap: run.HEAD.cap, stop: run.STOP.r, theme });
  drawn("playhead, pen and full stop", times(q.emerge, q.arrive, 400), L.playhead, head, true);
  const c = N.makeCoast({ x: KShow.RUN.x, land: q.land, wake: q.wave, v: 5360, tau: 0.232, creep: 60, speed: 30 / song.every });
  values("coast along the rail, and when a bar is read", times(q.land, q.gather[0]), (t) => [run.coast(t), run.readAt(run.coast(t))], (t) => [c.coast(t), c.readAt(run.coast(t))]);
  values("phase that puts bars under the drum", [0], () => [run.phase], () => [N.barPhase(song.downbeat, song.every, 30, c.readAt(KShow.RUN.x))]);
  const W = N.makeWaveform({ song, theme, camera, axis: { x: KShow.RUN.x, y: KShow.RUN.y, step: 30, phase: run.phase, until: run.HEAD.right + 1500 }, readAt: run.readAt, headAt: run.headAt, wave: q.wave, end: q.dot + 0.1, gather: { span: q.gather, stems: run.STEMS, left: run.HEAD.left, right: run.HEAD.right, base: run.HEAD.base, writtenAt: run.writtenAt } });
  drawn("waveform, its ripples, and bars into letters", times(q.wave, q.dot, 60), L.waveform, W.draw);
  drawn("rail", times(q.land - 0.2, q.wave + 0.4), L.waveform, (d, t) => N.rail(d, t, { ...KShow.RUN, land: q.land, head: run.headAt(Math.max(t, q.land))[0], done: N.ease(t, q.wave, q.wave + 0.42, N.E.inOut), theme }));
  // ---------------------------------------------------------------- the headline
  const letters = N.layoutLetters(O.TEXT, { size: 176, left: run.LETTERS[0].x, advance: (ch) => ({ F: 0.64, E: 0.659, L: 0.581, V: 0.795, R: 0.747, Y: 0.738, B: 0.726, A: 0.784, T: 0.648, ".": 0.207, " ": 0.262 })[ch]!, pair: { FE: -0.004, EV: -0.012, VE: -0.016, RY: -0.036, "Y ": -0.03, EA: 0.006, AT: -0.088, "T.": -0.06, BE: 0.006 }, track: -0.014 });
  values("letters: hand-made spacing", [0], () => run.LETTERS.flatMap((l) => [l.x, l.w, l.word]), () => letters.flatMap((l) => [l.x, l.w, l.word]));
  values("letters: where their strokes stand", [0], () => run.STEMS.flatMap((s) => [s.x, s.mid, s.w, s.skew, s.y0, s.y1]), () => N.makeStems(letters, 176, N.STROKES_MONA_590).flatMap((s) => [s.x, s.mid, s.w, s.skew, s.y0, s.y1]));
  const ends = N.wordEnds(letters); ends[2] -= 10;
  const pen = N.makePen({ lead: run.coast, before: q.words[0] - 0.1, y: KShow.RUN.y, words: q.words, ends, left: run.HEAD.left, stop: { ...run.STOP, at: q.dot }, finish: { kind: "toss", lift: run.HEAD.base + run.HEAD.cap + 34 }, home: { leave: q.leave, arrive: q.arrive, x: run.KNOB.x, y: run.KNOB.y } });
  values("pen: three words, a toss, a full stop, home", times(q.land, q.arrive, 500), (t) => run.headAt(t), (t) => pen.headAt(t));
  const [w, l] = [N.passTimes(pen.headAt, q.words[0] - 0.15, q.dot + 0.01), N.leaveTimes(pen.headAt, q.leave, q.arrive, run.KNOB.x + 150)];
  drawn("write-on: every letter of the line", times(q.words[0], q.arrive + 0.2, 300), H, N.makeWriteOn({ letters, size: 176, w: 590, base: run.HEAD.base, first: q.words[0], stop: q.dot, leave: q.leave, until: q.arrive + 0.2, headAt: pen.headAt, writtenAt: w, leftAt: l, theme }), true);
}
{
  const letters = O.LETTERS; const ends = N.wordEnds(letters); ends[2] -= 10; const [a, b, c] = Q.words;
  const pen = N.makePen({ lead: _coast, before: 13.9, y: O.RUN.y, words: [a, b, c], ends, left: O.HEAD.left, hop: 0.21, stop: { ...O.STOP, at: Q.dot }, finish: { kind: "fall" }, home: { leave: Q.leave, arrive: Q.slogan, x: O.KNOB.x, y: O.KNOB.y } });
  values("pen of the approved film: falls into its stop", times(11, Q.slogan, 500), (t) => O.headAt(t), (t) => pen.headAt(t));
  const [w, l] = [N.passTimes(pen.headAt, 13.85, Q.dot + 0.01), N.leaveTimes(pen.headAt, Q.leave, Q.slogan, O.KNOB.x + 150)];
  drawn("write-on of the approved film", times(a, Q.slogan + 0.2, 300), OTitle.headline, N.makeWriteOn({ letters, size: 176, w: 590, base: O.HEAD.base, first: a, stop: Q.dot, leave: Q.leave, until: Q.slogan + 0.2, headAt: pen.headAt, writtenAt: w, leftAt: l, theme }), true);
}
drawn("letters that come into focus", times(0, 1), (d, t) => (d as unknown as N.DrawList).text("Listening time", 0, 0, { size: 40, w: 500, each: P.focusIn(t, 0.1, 0.018, 0.32, 0.12, 40) }), (d, t) => d.text("Listening time", 0, 0, { size: 40, w: 500, each: N.focusIn(t, 0.1, 0.018, 0.32, 0.12, 40) }), true);
values("fit a long line", [200, 500, 900], (m) => [oldFit(A as never, "A rather long title", 84, 700, m, -0.02)], (m) => [N.fit(B, "A rather long title", 84, 700, m, -0.02)]);

// ---------------------------------------------------------------- lighting
values("key light follows the camera", times(0, 20), (t) => ORoom.lights(t).key, (t) => { const k = ORoom.lights(t).key; return N.followingKey(O.camera(t), k[2], k[3]); });
values("travelling reflection", times(0, 20), (t) => { const r = ORoom.room(t); return [...r.envShape, r.envTurn]; }, (t) => { const r = N.travellingReflection(O.camera(t)); return [...r.envShape, r.envTurn]; });
values("pool of a moving light", times(Q.emerge, Q.land - 0.01), (t) => { const r = ORoom.room(t); return [r.poolA, ...r.poolShape]; }, (t) => { const r = N.flightPool(O.inFrame(t, O.lightAt(t)), O.flightSpeed(t), N.smooth(Q.emerge, Q.emerge + 0.1, t)); return [r.poolA, ...r.poolShape]; });
values("light of a pressed button", times(Q.press - 0.1, Q.emerge), (t) => ORoom.lights(t).bCol, (t) => N.mul(theme.accent, 2.6 * N.pressLight(t, Q.press)));
{ B.reset(); emotional.draw(B as never, 5); report("the emotional film's scene still builds", +(B.nq > 0), 1, "scene"); }

// ---------------------------------------------------------------- small parts
/** The original lines stand inline in premium/world.ts, so they are repeated here. */
const inlineCrane = (c: N.Camera, h: number, y: number, ride: number, crane: number) => {
  const l = N.lerp;
  c.x = l(c.x, h + l(215, 250, crane), ride); c.y = l(c.y, y + l(6, -4, crane), ride); c.dist = l(c.dist, l(980, 1300, crane), ride); c.yaw = l(c.yaw, l(-47, -20, crane), ride); c.pitch = l(c.pitch, l(13, -27, crane), ride);
  c.roll = l(c.roll, l(-4, 3, crane), ride); c.fx = l(c.fx, h + 40 * crane, ride); c.fy = y; c.lens = l(c.lens, l(52, 60, crane), ride);
};
const [low, high] = [{ ...N.RIDE, dist: 980, yaw: -47 }, { ahead: 250, above: -4, dist: 1300, yaw: -20, pitch: -27, roll: 3, focusAhead: 40, lens: 60, edge: 3 }];
const part = (c: N.Camera) => [c.x, c.y, c.dist, c.yaw, c.pitch, c.roll, c.fx, c.fy, c.lens];
values("camera: ride and crane", times(0, 1), (t) => { const c = { ...O.camera(9) } as N.Camera; inlineCrane(c, 300 * t, 40, N.clamp(3 * t), t); return part(c); }, (t) => { const c = { ...O.camera(9) } as N.Camera; N.rideBeside(c, N.clamp(3 * t), [300 * t, 40], N.mixShots(low, high, t)); return part(c); });
/** Not 11.7 to 14 s: the stored file was written while the rail still ran at twice its final speed (RENDER_PIPELINE.md). */
values("camera: how fast the picture moves", Array.from({ length: 430 }, (_, i) => (i * 11) / motion.hz).filter((t) => t < 11.7 || t > 14), (t) => [motion.flow[Math.round(t * motion.hz)]], (t) => [+N.flowAt(O.camera, t, motion.hz).flow.toFixed(4)], 1.01e-4);
{ const [a, b] = [oldSong(premiumSong), N.makeSong(premiumSong)]; const all4 = (s: typeof a, t: number) => { const h = s.heard(t); return [s.loud(t), h.amp, h.low, h.mid, h.high, s.at(Math.floor(t), 3)]; }; values("song: loudness, bands, bars and sixteenths", times(0, 21), (t) => all4(a, t), (t) => all4(b as typeof a, t)); }
drawn("a group in its own coordinates", times(0, 1), (d, t) => oldMoved(d as never, [30 * t, -12], () => { d.rect(0, 0, 40, 20, { r: 6 }); }), (d, t) => N.moved(d, [30 * t, -12], () => { d.rect(0, 0, 40, 20, { r: 6 }); }));

console.log(bad ? `\n${bad} of ${all} comparisons differ` : `\nAll ${all} comparisons are the same.`);
if (bad) process.exitCode = 1;
