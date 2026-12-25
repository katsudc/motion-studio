/**
 * Draws the approved films' own scenes and the extracted components side by side, without a browser, and compares every number that would reach the graphics card.
 *   node verification/parity_components.mjs ../01_Spotify_Original_Source
 * esbuild comes with @remotion/bundler. The original files are read, never written: a few of their private values are exported in memory only.
 */
import { build } from "esbuild";
import { readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const original = path.resolve(process.argv[2] ?? "../01_Spotify_Original_Source", "src");
const OPEN = { "feel-every-beat-v2/world.ts": ["START", "MOVES", "coast"] };
const outfile = path.join(here, ".parity.mjs");
await build({
  entryPoints: [path.join(here, "parity_components.ts")], outfile, bundle: true, format: "esm", platform: "node", logLevel: "error", nodePaths: [path.resolve(here, "../node_modules")],
  plugins: [{ name: "original", setup(b) {
    b.onResolve({ filter: /^original\// }, (a) => ({ path: path.join(original, a.path.slice(9)) + (a.path.endsWith(".json") ? "" : ".ts") }));
    b.onLoad({ filter: /\.ts$/ }, (a) => { const k = Object.keys(OPEN).find((q) => path.resolve(a.path) === path.join(original, q)); return k ? { contents: `${readFileSync(a.path, "utf8")}\nexport { ${OPEN[k].map((n) => `${n} as _${n}`).join(", ")} };`, loader: "ts" } : null; });
  } }],
});
try { await import(pathToFileURL(outfile)); } finally { rmSync(outfile, { force: true }); }
