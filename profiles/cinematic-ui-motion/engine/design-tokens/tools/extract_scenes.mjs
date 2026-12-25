/**
 * Reads the settings of the approved films out of their own running code: nothing is typed by hand and nothing is averaged.
 *   node design-tokens/tools/extract_scenes.mjs ../01_Spotify_Original_Source [outdir]
 * Every timing call (ease, smooth, spring, hit, track, travel, push, nudge) is recorded with its resolved numbers and its place in the source while the film is drawn once at 60 frames a second
 * on a stand-in font. The original files are read, never written: the recorder is added to them in memory.
 */
import { build } from "esbuild";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.resolve(process.argv[2] ?? "../01_Spotify_Original_Source", "src").replaceAll("\\", "/");
const out = path.resolve(process.argv[3] ?? path.join(here, "../scenes"));
mkdirSync(out, { recursive: true });
const code = {};
const CALL = /(?<![\w.$])(ease|smooth|hit|spring|track|travel|push|nudge|flowing|makeRig|makeRun)\((?!t: number|x: |a: |\s*start: )/g;
const EXPORT = { "feel-every-beat-v2/world.ts": ["START", "MOVES", "COAST", "WAKE", "PATH", "ADV", "PAIR", "TRACK", "ROOT", "RATE"], "music-first/premium/world.ts": ["START", "MOVES", "PATH"], "music-first/emotional/world.ts": ["START", "MOVES", "HZ"] };
const FILMS = {
  v2: { composition: "FeelEveryBeatV2", world: "feel-every-beat-v2/world", cues: "feel-every-beat-v2/world", scenes: "feel-every-beat-v2/scenes", seconds: 20 },
  definitive: { composition: "FeelEveryBeatDefinitive", world: "feel-every-beat-v2/world", cues: "feel-every-beat-v2/world", scenes: "feel-every-beat-v2/scenes", own: "feel-every-beat-definitive", seconds: 20 },
  premium: { composition: "MusicFirstPremium", world: "music-first/premium/world", cues: "music-first/premium/cues", film: "music-first/premium/film", seconds: 21 },
  emotional: { composition: "MusicFirstEmotional", world: "music-first/emotional/world", cues: "music-first/emotional/cues", film: "music-first/emotional/film", seconds: 1300 / 60 },
};
const entry = (f) => `
import * as W from "original/${f.world}"; import * as K from "original/${f.cues}"; import { E } from "original/feel-every-beat-v2/engine/math"; import { DrawList } from "original/feel-every-beat-v2/engine/draw";
${f.film ? `import * as F from "original/${f.film}"; const film = F.film; const open = F.open ?? (() => 0);` : `
import { lights, room } from "original/${f.scenes}/room"; import { metrics, stats } from "original/${f.scenes}/stats"; import { headline, logo, slogan } from "original/${f.scenes}/title";
import { climb, player, shelf } from "original/${f.own ?? f.scenes}/shelf"; import { energy, playhead, waveform } from "original/${f.own ?? f.scenes}/light";
const film = { camera: W.camera, lights, room, draw: (d, t) => [stats, metrics, shelf, climb, player, waveform, energy, headline, playhead, slogan, logo].forEach((q) => q(d, t)) }; const open = () => 0;`}
export { W, K, E, DrawList, film, open };`;

const run = async (id) => {
  const f = FILMS[id];
  const bundle = path.join(here, `.extract-${id}.mjs`);
  const sites = new Map(); const fns = new Map();
  const nameOf = (g) => { if (!fns.has(g)) fns.set(g, null); return g; };
  const num = (v) => (typeof v === "number" ? +v.toFixed(5) : v);
  const pack = (v) => (typeof v === "function" ? { fn: nameOf(v) } : Array.isArray(v) ? v.map(pack) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, pack(q)])) : num(v));
  const seen = new Map();
  globalThis.$bezier = (fn) => (...a) => { const g = fn(...a); fns.set(g, `cubic-bezier(${a.join(", ")})`); return g; };
  globalThis.$call = (fn, site) => (...a) => {
    const kind = fn.name.replace(/\d+$/, "");
    const p = kind === "smooth" ? a.slice(0, 2) : kind === "makeRig" ? [a[0], a[1], a[2], a[4]] : kind === "makeRun" ? [a[2]] : ["travel", "flowing"].includes(kind) ? a.filter((v) => typeof v !== "function") : a.slice(1);
    if (kind === "flowing" || kind === "travel" || kind === "makeRig" || kind === "makeRun" || true) {
      let s = sites.get(site); if (!s) sites.set(site, (s = { kind, uses: new Map(), first: Infinity, last: -Infinity }));
      const key = p.map((v) => (typeof v === "number" ? v.toFixed(4) : typeof v === "function" ? (seen.get(v) ?? (seen.set(v, seen.size), seen.get(v))) : JSON.stringify(v, (k, q) => (typeof q === "function" ? `f${seen.get(q) ?? (seen.set(q, seen.size), seen.get(q))}` : typeof q === "number" ? +q.toFixed(4) : q)))).join("|");
      if (!s.uses.has(key)) s.uses.set(key, s.uses.size < 40 ? pack(p) : null);
    }
    return fn(...a);
  };
  await build({
    stdin: { contents: entry(f), resolveDir: here, loader: "ts" }, outfile: bundle, bundle: true, format: "esm", platform: "node", logLevel: "error", nodePaths: [path.resolve(here, "../../node_modules")],
    plugins: [{ name: "original", setup(b) {
      b.onResolve({ filter: /^original\// }, (a) => ({ path: path.join(src, a.path.slice(9)) + ".ts" }));
      b.onLoad({ filter: /\.ts$/ }, (a) => {
        const rel = a.path.replaceAll("\\", "/").slice(src.length + 1); let s = readFileSync(a.path, "utf8"); code[rel] = s.split("\n");
        s = s.split("\n").map((line, i) => (/^\s*(\/\/|\*|import )/.test(line) ? line : line.replace(/(?<![\w.$])bezier\((?=[\d.])/g, "$bezier(bezier)(").replace(CALL, (m, n, at) => (rel.endsWith("engine/math.ts") ? m : `$call(${n}, "${rel}:${i + 1}:${at + 1}")(`)))).join("\n");
        if (!rel.startsWith("music-first/")) s = s.replace(/\$call\(push, "[^"]*"\)\(/g, "push(");
        if (EXPORT[rel]) s += `\nexport { ${EXPORT[rel].map((n) => `${n} as _${n}`).join(", ")} };`;
        return { contents: s, loader: "ts" };
      });
    } }],
  });
  let M; try { M = await import(pathToFileURL(bundle)); } finally { rmSync(bundle, { force: true }); }
  for (const [k, g] of Object.entries(M.E)) fns.set(g, `${k}${fns.get(g) ? `: ${fns.get(g)}` : ""}`);
  const cell = (c, i) => ({ u0: c / 200, v0: i / 9, u1: c / 200 + 0.004, v1: i / 9 + 0.1, adv: 0.55 });
  const cells = new Map(); [500, 600, 700, 590, 750].forEach((w, i) => { for (let c = 32; c < 1200; c++) cells.set(`${w}${String.fromCharCode(c)}`, cell(c, i)); });
  const atlas = { cells, sheet: { columns: 4, rows: 2 }, kern: () => 0, icon: () => cell(1, 6) };
  const d = new M.DrawList(atlas); const type = new Map(); const text = d.text.bind(d);
  const hexOf = (c) => (c ? "#" + c.map((v) => Math.round(255 * Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, "0")).join("").toUpperCase() : null);
  d.text = (s, x, y, o) => { const k = [s.replace(/\d/g, "0"), o.w, o.track ?? 0, o.align ?? "left"].join("|"); const r = type.get(k); if (!r) type.set(k, { text: s, size: [o.size, o.size], weight: o.w, tracking: o.track ?? 0, align: o.align ?? "left", firstColor: hexOf(o.color) }); else { r.size[0] = Math.min(r.size[0], o.size); r.size[1] = Math.max(r.size[1], o.size); } return text(s, x, y, o); };
  let most = [0, 0];
  for (let i = 0; i < Math.round(f.seconds * 60); i++) { const t = (i + 0.5) / 60; d.reset(); film(M, d, t); most = [Math.max(most[0], d.nq), Math.max(most[1], d.nl)]; }
  function film(m, list, t) { m.film.camera(t); m.film.lights(t); m.film.room(t); m.open(t); m.film.draw(list, t); }
  const named = (v) => (v && typeof v === "object" ? (typeof v.fn === "function" ? fns.get(v.fn) ?? v.fn.toString().replace(/\$call\((\w+), "[^"]*"\)/g, "$1").replace(/\s+/g, " ").slice(0, 200) : Array.isArray(v) ? v.map(named) : Object.fromEntries(Object.entries(v).map(([k, q]) => [k, named(q)]))) : v);
  const list = [...sites].map(([site, s]) => { const [file, line, col] = site.split(":"); return { at: `src/${file}:${line}`, col: +col, kind: s.kind, code: code[file][line - 1].trim().slice(0, 240), distinct: s.uses.size, values: named([...s.uses.values()].filter(Boolean)) }; });
  const ACT = { v2: "src/feel-every-beat-v2/", definitive: "src/feel-every-beat-definitive/" };
  const rows = list.sort((a, b) => a.at.split(":")[0].localeCompare(b.at.split(":")[0]) || a.at.split(":")[1] - b.at.split(":")[1] || a.col - b.col);
  // ------------------------------------------------ light and room curves, by the name of what they drive
  const LIGHT = { v2: ["src/feel-every-beat-v2/scenes/room.ts", ["key.radius", "key.gain", "lampB.gain", "box.x", "room.topA", "room.topShape.x", "room.topShape.y", "room.topShape.w", "room.topShape.h", "room.envA"]],
    premium: ["src/music-first/premium/film.ts", ["clock", "key.radius", "key.gain", "lampB.gain", "box.x", "room.topA", "room.topShape.x", "room.topShape.y", "room.topShape.w", "room.topShape.h", "room.envA"]],
    emotional: ["src/music-first/emotional/film.ts", ["clock", "lampB.gainBeforePress", "lights.dim", "key.radius", "key.gain", "lampB.gain", "box.x", "room.dim", "room.topA", "room.topShape.x", "room.topShape.y", "room.topShape.w", "room.topShape.h", "room.envA"]] };
  const [lf, labels] = LIGHT[id] ?? LIGHT.v2; const curves = rows.filter((r) => r.at.startsWith(lf + ":") && r.kind === "track");
  if (curves.length !== labels.length || curves.some((c) => c.distinct !== 1)) throw new Error(`${id}: ${curves.length} light curves found, ${labels.length} expected: ${curves.map((c) => `${c.at} x${c.distinct}`)}`);
  const light = Object.fromEntries(curves.map((c, i) => [labels[i], { clock: /track\((e|t),/.exec(c.code.slice(Math.max(0, c.col - c.code.length > 0 ? 0 : 0)))?.[1] === "e" ? "era" : "film", source: c.at, keys: c.values[0][0] }]));
  for (const [i, c] of curves.entries()) { const l = code[c.at.slice(4).split(":")[0]][c.at.split(":")[1] - 1].slice(c.col - 1); light[labels[i]].clock = l.startsWith("track(e,") ? "the approved film's clock (see clock)" : "seconds of this film"; }
  const rig = rows.find((r) => r.kind === "makeRig");
  const camera = rig ? { source: rig.at, start: rig.values[0][0], moves: rig.values[0][1].map(([from, to, e, shot]) => ({ from, to, ease: e, shot })), nudges: rig.values[0][3].map(([at, size]) => ({ at, size })) }
    : { source: `src/${f.world}.ts`, start: named(pack(M.W._START)), moves: named(pack(M.W._MOVES)).map(([from, to, e, shot]) => ({ from, to, ease: e, shot })), nudges: rows.filter((r) => r.kind === "nudge").map((r) => ({ at: r.values[0][0], size: r.values[0][1] })) };
  const grab = (o, names) => Object.fromEntries(names.filter((n) => o[n] !== undefined).map((n) => [n.replace(/^_/, ""), named(pack(o[n]))]));
  const layout = { ...grab(M.W, ["BAR", "AVG", "PILL_Y", "PILLS", "PILL_H", "SHELF", "PICK", "PLAYER", "COL", "PLAY", "RUN", "SPEED", "_COAST", "_WAKE", "HEAD", "STOP", "PILL", "KNOB", "_PATH", "_ADV", "_PAIR", "_TRACK", "_ROOT", "_RATE", "O"]), ...(M.W.run ? { run: named(pack(Object.fromEntries(Object.entries(M.W.run).filter(([, v]) => typeof v !== "function" && !Array.isArray(v))))) } : {}) };
  return { file: { film: id, composition: f.composition, fps: 60, seconds: +f.seconds.toFixed(4), note: "Read from the running original code by design-tokens/tools/extract_scenes.mjs. World units: one unit is one pixel at camera distance 1600 on a 1920 frame. \"values\" holds up to 40 different sets of arguments for one place in the code, without the running time; \"distinct\" is how many there were.",
    cues: named(pack(M.K.Q)), camera, light, layout, type: [...type.values()].map((r) => ({ ...r, size: r.size[0] === r.size[1] ? r.size[0] : r.size.map(num), tracking: num(r.tracking) })), most: { shapes: most[0], linePoints: most[1] },
    timings: rows.filter((r) => !(r.kind === "makeRig" || (r.kind === "track" && curves.includes(r)))) }, ACT };
};
const pretty = (o) => JSON.stringify(o, null, 1).replace(/\[\s+((?:-?[\d.e-]+|"[^"\n]*"|null)(?:,\s+(?:-?[\d.e-]+|"[^"\n]*"|null))*)\s+\]/g, (m, a) => `[${a.replace(/\s*\n\s*/g, " ")}]`);
const made = {};
for (const id of Object.keys(FILMS)) made[id] = (await run(id)).file;
// The definitive master is the approved film with other pictures and names: only what differs is kept.
const strip = (r) => JSON.stringify([r.kind, r.values, r.distinct]); const base = new Map(made.v2.timings.map((r) => [strip(r), r]));
const D = made.definitive; const same = (k) => JSON.stringify(D[k]) === JSON.stringify(made.v2[k]);
made.definitive = { film: "definitive", composition: D.composition, fps: 60, seconds: 20, note: "The approved film (v2.json) with real records on the shelf. Only differences are listed.", sameAsV2: ["cues", "camera", "light", "layout"].filter(same), differentFromV2: ["cues", "camera", "light", "layout"].filter((k) => !same(k)), type: D.type.filter((r) => !made.v2.type.some((q) => JSON.stringify(q) === JSON.stringify(r))), timingsNotInV2: D.timings.filter((r) => !base.has(strip(r))) };
for (const [id, o] of Object.entries(made)) { const s = pretty(o); JSON.parse(s); writeFileSync(path.join(out, `${id}.json`), s + "\n"); console.log(id.padEnd(11), `${(s.length / 1024).toFixed(0)} KB`, o.camera ? `${o.camera.moves.length} camera moves, ${o.camera.nudges.length} nudges, ${Object.keys(o.light).length} light curves, ${o.type.length} text styles, ${o.timings.length} timed places` : `same as v2: ${o.sameAsV2}; different: ${o.differentFromV2}; ${o.timingsNotInV2.length} other timings, ${o.type.length} other texts`); }
