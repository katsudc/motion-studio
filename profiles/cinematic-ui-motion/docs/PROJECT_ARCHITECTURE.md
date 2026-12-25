# Project architecture

## The approved versions

| Version | Composition | Picture | Sound | Approved file (SHA-256 starts) |
| --- | --- | --- | --- | --- |
| **V2 Approved** | `FeelEveryBeatV2`, 1200 frames | `src/feel-every-beat-v2/` | `scripts/feel-every-beat-v2/` | `Spotify_Approved_Original.mp4` (`a4bc4a50`) |
| **Final Polished** | the V2 picture, copied packet for packet | same as V2 | `scripts/feel-every-beat-final/polish.py`, `scripts/feel-every-beat-final/whoosh.json` | `Spotify_Final_Polished.mp4` (`70823c97`) |
| **Final Definitive** (main benchmark) | `FeelEveryBeatDefinitive`, 1200 frames | `src/feel-every-beat-definitive/` on top of V2 | the Polished sound, copied packet for packet by `scripts/feel-every-beat-definitive/finish.mjs` | `Spotify_Final_Definitive.mp4` (`ea5b55b3`) |
| **Music First Premium** | `MusicFirstPremium`, 1260 frames | `src/music-first/premium/` and `src/music-first/kit/` | `scripts/music-first/score_premium.py` | `Spotify_Music_First_Premium.mp4` (`1a066a64`) |
| **Music First Emotional** | `MusicFirstEmotional`, 1300 frames | `src/music-first/emotional/` and `src/music-first/kit/` | `scripts/music-first/score_emotional.py` | `Spotify_Music_First_Emotional.mp4` (`76788b7c`) |

These are not simply the newest files. Three things in the project look current and are **not** the approved work:

- `src/feel-every-beat/` is version 1. It is kept only because `src/Root.tsx` registers it.
- `src/feel-every-beat-real/` is the real-music edition that was rejected creatively. It is kept because its `prepare.py` holds the beat tracker and the excerpt search.
- A later Discord film has its own fork of the engine. It is not part of this package. Its one entry was taken out of `src/Root.tsx`; the untouched file is `src/Root.original.tsx.txt`.

The definitive master shares every camera move, light curve, cue and timing with V2. This was checked by recording all timing calls of both films while they ran: 0 differences (`design-tokens/scenes/definitive.json`). Only sleeves, names and the length of the track differ.

## How a frame is made

```
frame, fps
  └ Stage / Film.tsx           holds the frame until fonts and pictures are loaded (delayRender)
      └ Compositor.render()    64 or more exposures, each at its own instant and lens position
          ├ scene.camera(t)    12 numbers: target, distance, angles, focus point, lens, edge
          ├ scene.lights(t)    key, two lamps, one soft box
          ├ scene.draw(list,t) a flat list of rectangles, letters, pictures, ribbons
          └ average, bloom, scene.room(t), vignette, highlight roll-off, dither
```

A `Scene` is four pure functions of time: `camera`, `lights`, `room`, `draw` (type `Scene` in `src/feel-every-beat-v2/engine/compositor.ts`, same shape in `reusable-core/compositing/compositor.ts`). Nothing remembers the last frame. That is why frames can be rendered in any order and why each frame can be sampled at many instants.

There are no React components inside the picture. React only loads the canvas and the sound.

## Who reads what

| Source of truth | Read by |
| --- | --- |
| `src/feel-every-beat-v2/cues.json` | picture (`src/feel-every-beat-v2/world.ts`) and sound (`scripts/feel-every-beat-v2/soundtrack.py`) |
| `src/music-first/premium/song.json`, `src/music-first/emotional/song.json` | `src/music-first/kit/song.ts` `makeSong()`; every cue is `k(bar, sixteenth)` |
| `analysis/cache/motion.json` | the sound: speed and stereo place of the light, camera flow. Written by `scripts/feel-every-beat-v2/motion.mjs` from the picture's own code |
| `src/feel-every-beat-v2/audio.json` | the picture: loudness and bands for the waveform. Written by the sound |

Picture and sound depend on each other in a ring: movement shapes the air in the sound, and the sound shapes the waveform. See the warning in [RENDER_PIPELINE.md](RENDER_PIPELINE.md) before running that ring again.

## The scene modules of V2

| File | Holds |
| --- | --- |
| `src/feel-every-beat-v2/world.ts` | colours, layout of one connected world, camera, flight path, headline spacing |
| `src/feel-every-beat-v2/scenes/stats.ts` | dashboard, the bar that fills, three metrics |
| `src/feel-every-beat-v2/scenes/shelf.ts` | climb, sleeves, player, press |
| `src/feel-every-beat-v2/scenes/light.ts` | rail, waveform, energy stroke, playhead |
| `src/feel-every-beat-v2/scenes/title.ts` | headline, slogan button, logo |
| `src/feel-every-beat-v2/scenes/room.ts` | light on surfaces and in the room |
| `src/feel-every-beat-v2/scenes/parts.ts` | letters coming into focus, counters, capsule |

## The extracted engine

`reusable-core/` follows the same shape, split by capability: `utilities`, `animation`, `camera`, `compositing`, `configuration`, `lighting`, `effects`, `transitions`, `typography`, `ui`, `audio`, `music-analysis`. Every file begins with **Origin** (the file it came from) and **Extraction** (verbatim, parametrised, or lifted out of a scene). Import everything from `reusable-core/index.ts`.

It holds no scene, no order of scenes, no slogan, no brand colour. The seven compositions in `specimens/Root.tsx` each show one capability with a neutral theme. They are tests and examples, not a template.
