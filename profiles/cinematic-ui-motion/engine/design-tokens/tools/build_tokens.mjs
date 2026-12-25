/**
 * Writes tokens.technical.json from the engine's own values and from the recorded scenes. Ranges are the smallest and largest value the approved films used; nothing is an average.
 *   node design-tokens/tools/build_tokens.mjs            then: python design-tokens/tools/build_audio_tokens.py <03 folder> <01 folder>
 */
import { build } from "esbuild";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)); const root = path.resolve(here, "../.."); const tmp = path.join(here, ".tokens.mjs");
await build({ entryPoints: [path.join(root, "reusable-core/index.ts")], outfile: tmp, bundle: true, format: "esm", platform: "node", logLevel: "error", external: ["react", "react/jsx-runtime", "remotion"] });
let C; try { C = await import(pathToFileURL(tmp)); } finally { rmSync(tmp, { force: true }); }
const S = Object.fromEntries(["v2", "premium", "emotional"].map((k) => [k, JSON.parse(readFileSync(path.join(here, `../scenes/${k}.json`), "utf8"))]));
const curves = readFileSync(path.join(root, "reusable-core/animation/curves.ts"), "utf8");
const easings = Object.fromEntries([...curves.matchAll(/((?:^ {2}\/\*\*[^\n]*\*\/\n)?)^ {2}(\w+): bezier\(([^)]*)\)/gm)].map(([, doc, k, p]) => [k, { bezier: p.split(",").map(Number), use: doc.replace(/^\s*\/\*\*\s*|\s*\*\/\s*$/g, "") || null }]));
const range = (a) => (a.length ? { min: Math.min(...a), max: Math.max(...a), n: a.length } : null);
const uses = (kind) => Object.entries(S).flatMap(([film, s]) => s.timings.filter((r) => r.kind === kind).map((r) => ({ film, ...r })));
const springs = {}; for (const r of uses("spring")) for (const [, f = 5.5, d = 0.72] of r.values) (springs[`${f} Hz, damping ${d}`] ??= { frequency: f, damping: d, overshoot: d < 1 ? +Math.exp((-Math.PI * d) / Math.sqrt(1 - d * d)).toFixed(3) : 0, places: [] }).places.push(r.at);
for (const v of Object.values(springs)) v.places = [...new Set(v.places)];
const tails = {}; for (const r of uses("hit")) for (const [, tail = 0.18] of r.values) (tails[tail] ??= new Set()).add(r.at);
const easeUse = {}; for (const r of uses("ease")) for (const [a, b, e = "out"] of r.values) { const k = String(e).split(":")[0]; (easeUse[k] ??= []).push(+(b - a).toFixed(3)); }
const moves = Object.fromEntries(Object.entries(S).map(([k, s]) => [k, s.camera.moves]));
const all = Object.values(moves).flat(); const camEase = {}; for (const m of all) (camEase[m.ease.split(":")[0]] ??= []).push(+(m.to - m.from).toFixed(3));
const chan = Object.fromEntries(["dist", "pitch", "yaw", "roll", "lens", "edge"].map((k) => [k, range(all.map((m) => m.shot[k]).filter((v) => v !== undefined))]));
const overlap = Object.fromEntries(Object.entries(moves).map(([k, m]) => [k, m.slice(1).filter((q, i) => q.from < Math.max(...m.slice(0, i + 1).map((p) => p.to))).length + " of " + (m.length - 1)]));
const type = {}; for (const s of Object.values(S)) for (const r of s.type) { const size = [].concat(r.size); (type[r.weight] ??= { sizes: new Set(), tracking: new Set() }).sizes.add(size[size.length - 1]); type[r.weight].tracking.add(r.tracking); }
const linear = (c) => c.map((v) => +v.toFixed(5));
const out = {
  $about: "Brand-independent technical values of the approved films. A = technical (this file), B = identity (identity.spotify.json), scene values = scenes/*.json. status: engine = a default in reusable-core; observed = the range the films used, written in their scenes.",
  frame: { status: "engine", source: "reusable-core/configuration/engine.ts", fps: 60, ...C.FRAME, horizontalLensDegrees: +((2 * Math.atan(C.FRAME.width / 2 / C.FRAME.focal) * 180) / Math.PI).toFixed(1), unit: "one world unit is one pixel at camera distance = focal" },
  exposure: { status: "engine", source: "reusable-core/configuration/engine.ts, compositing/Stage.tsx", samplesPerFrame: 64, shutterAngle: 210, ...C.ENGINE.exposure, rule: "samples rise with how far the camera travels in a frame, up to samples x most; motion blur, depth of field and anti-aliasing come from the same samples" },
  bloom: { status: "engine", levels: C.ENGINE.bloom, ...C.ENGINE.spill, note: "level 1 is half resolution, every next one half of that" },
  finish: { status: "engine", ...C.ENGINE.finish },
  easings: { status: "engine", source: "reusable-core/animation/curves.ts", curves: easings, other: { linear: "x", quart: "1 - (1 - x)^4" }, secondsUsed: Object.fromEntries(Object.entries(easeUse).filter(([k]) => /^\w+$/.test(k)).map(([k, v]) => [k, range(v)])) },
  springs: { status: "observed", source: "reusable-core/animation/springs.ts", formula: "1 - exp(-d w x) (cos(wd x) + d w / wd sin(wd x)), w = pi f, wd = w sqrt(1 - d^2)", used: Object.values(springs).sort((a, b) => a.frequency - b.frequency) },
  hits: { status: "observed", formula: "exp(-(t - at) / tail)", tails: Object.fromEntries(Object.entries(tails).sort((a, b) => a[0] - b[0]).map(([k, v]) => [k, [...v]])) },
  push: { status: "engine", source: "reusable-core/animation/keyframes.ts", defaultSeconds: 0.11, use: "adds to a speed, never to a position: the movement breathes with the drum and does not jump" },
  camera: { status: "engine", source: "reusable-core/camera/rig.ts", rig: C.RIG, smoothingSeconds: +((2 * (13 + 11 + 9) + 3) / 480).toFixed(3), ride: C.RIDE, nudge: { formula: "size x e^(1-x), x = (t - at) / tau", tau: C.RIG.tau, observed: Object.fromEntries(Object.entries(S).map(([k, s]) => [k, range(s.camera.nudges.map((n) => n.size))])), sign: "positive pushes the lens away, negative pulls it in" },
    observed: { status: "observed", channels: chan, movesThatOverlapAnEarlierOne: overlap, secondsByEase: Object.fromEntries(Object.entries(camEase).filter(([k]) => /^\w+$/.test(k)).map(([k, v]) => [k, range(v)])) } },
  depthOfField: { status: "observed", lensRadius: chan.lens, extraEdgeSoftnessPx: chan.edge, reading: "24 to 34 for reading interface flat on, 40 to 60 for travelling, 70 to 96 only while something passes" },
  lighting: { status: "engine", source: "reusable-core/lighting/lights.ts", key: { offset: [-60, 120], follow: 0.4 }, softBox: { shape: C.softBox(0).slice(1), colorLinear: linear(C.SOFT_BOX_COLOR) }, lamp: { lift: 34, reachFlying: 120, reachButton: 84, reachBar: 118 }, press: { before: 0.03, tail: 0.16, floor: 0.25 }, overhead: "#5B5E63", reflection: "#8E9298", keyframes: "scenes/<film>.json, light" },
  ripples: { status: "engine", source: "reusable-core/effects/ripples.ts", rings: C.RINGS.map(([delay, reach, brightness, lean]) => ({ delay, reach, brightness, lean })) },
  typography: { status: "observed", byWeight: Object.fromEntries(Object.entries(type).map(([w, v]) => [w, { sizes: [...v.sizes].sort((a, b) => a - b), tracking: [...v.tracking].sort((a, b) => a - b) }])), writeOn: C.WRITE_ON, atlas: { ...C.GLYPH, iconPx: C.ICON_PX } },
  carousel: { status: "engine", source: "reusable-core/ui/carousel.ts", glide: "1 - (1 - x^1.9)^2.6" },
  waveform: { status: "engine", source: "reusable-core/ui/waveform.ts, music-analysis/songClock.ts", leadInBars: C.LEADIN, colors: Object.fromEntries(Object.entries(C.WAVE_COLORS).map(([k, v]) => [k, linear(v)])) },
};
const pretty = (o) => JSON.stringify(o, null, 1).replace(/\[\s+((?:-?[\d.e-]+|"[^"\n]*")(?:,\s+(?:-?[\d.e-]+|"[^"\n]*"))*)\s+\]/g, (m, a) => `[${a.replace(/\s*\n\s*/g, " ")}]`);
writeFileSync(path.join(here, "../tokens.technical.json"), pretty(out) + "\n"); console.log("tokens.technical.json", Object.keys(out).length - 1, "groups,", Object.keys(easings).length, "curves,", Object.keys(springs).length, "springs");
