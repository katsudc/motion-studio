# Design tokens

Folder `design-tokens/`. The values were read out of the running films and the source, not typed from memory. The tools that did it are in `design-tokens/tools/`.

## A: technical, brand-independent

| File | Holds |
| --- | --- |
| `design-tokens/tokens.technical.json` | engine settings, curves, springs, hits, camera, optics, lighting, transitions, components, typography, waveform, every default of the audio functions |
| `design-tokens/tokens.measured.json` | the headline hits measured on the approved stems |

## B: Spotify identity

| File | Holds |
| --- | --- |
| `design-tokens/identity.spotify.json` | 17 colours by role, faces, logo proportions, words, music world, and which source file each came from |

Nothing in `reusable-core/` reads this file. The Spotify name, symbol and green belong to Spotify AB; the film was an unofficial study.

## Scenes: nothing averaged

| File | Holds |
| --- | --- |
| `design-tokens/scenes/v2.json`, `design-tokens/scenes/definitive.json`, `design-tokens/scenes/premium.json`, `design-tokens/scenes/emotional.json` | cues, camera start, moves and nudges, light curves, layout, texts with sizes, and every timing call with its source line |
| `design-tokens/scenes/v2.sound.json`, `design-tokens/scenes/premium.sound.json`, `design-tokens/scenes/emotional.sound.json` | every placed sound: function, arguments, second, gain, place, room sends |

## Three kinds of number

| Mark | Meaning |
| --- | --- |
| `"status": "engine"` | a real default in the engine: changing it there changes the result |
| `"status": "observed"` | the range used across the films, with how often. Describes, does not prescribe |
| `design-tokens/scenes/` | one value at one moment in one film |

If a spring reads 5.2 Hz / .72 on one line and 5.2 / .80 on another, both are listed with their places. A single "house spring" would be an invention.

## Using them

- For a new brand write your own identity file and turn it into a `Theme` with `makeTheme()`. The type `ThemeHex` in `reusable-core/configuration/theme.ts` names every role.
- For optics change a few fields with `engineWith()`.
- For the headline copy a preset from `presets/` and edit the copy.

The JSON files are records. The engine does not load them at run time, except the sound presets in `presets/`.

## Making them again

`design-tokens/tools/extract_scenes.mjs` runs the four films and records their calls. `design-tokens/tools/build_tokens.mjs`, `design-tokens/tools/build_audio_tokens.py` and `design-tokens/tools/build_identity.mjs` write the rest. They need the original source with its packages installed; the sound script also needs the motion files described in [RENDER_PIPELINE.md](RENDER_PIPELINE.md).
