# Technical documentation

How the approved films were made, and how to use the same techniques elsewhere. Start with [PROJECT_ARCHITECTURE.md](PROJECT_ARCHITECTURE.md) and [REUSABILITY_REPORT.md](REUSABILITY_REPORT.md).

| Read this | For |
| --- | --- |
| [PROJECT_ARCHITECTURE](PROJECT_ARCHITECTURE.md) | Which files belong to which approved version, and how a frame and its sound come to be |
| [MOTION_ENGINE](MOTION_ENGINE.md) | Curves, springs, keyframes, speed-driven motion, determinism |
| [CAMERA_SYSTEM](CAMERA_SYSTEM.md) | The one continuous camera |
| [OPTICAL_EFFECTS](OPTICAL_EFFECTS.md) | Motion blur, depth of field, bloom, vignette, dither |
| [LIGHTING_SYSTEM](LIGHTING_SYSTEM.md) | Lights on the interface and light in the room |
| [TRANSITION_SYSTEM](TRANSITION_SYSTEM.md) | How one thing becomes the next without a cut |
| [UI_COMPONENTS](UI_COMPONENTS.md) | Counters, buttons, capsules, cards, waveform, type |
| [AUDIO_ENGINE](AUDIO_ENGINE.md) | Synthesis, rooms, mixing, mastering |
| [MUSIC_ANALYSIS](MUSIC_ANALYSIS.md) | Fitting a film to an existing recording |
| [FEEL_EVERY_BEAT](FEEL_EVERY_BEAT.md) | The headline's impact, explained and made portable |
| [DESIGN_TOKENS](DESIGN_TOKENS.md) | The machine-readable settings |
| [RENDER_PIPELINE](RENDER_PIPELINE.md) | Commands, order, quality settings |
| [DEPENDENCIES](DEPENDENCIES.md) | Software, fonts, licences, missing third-party files |
| [REUSABILITY_REPORT](REUSABILITY_REPORT.md) | Every requested system, its real state, and what was tested |
| [KNOWN_LIMITATIONS](KNOWN_LIMITATIONS.md) | What this package cannot do |

## Paths

Paths are relative to an archive's own folder:

| Path starts with | Archive |
| --- | --- |
| `src/`, `scripts/`, `music-first/`, `analysis/`, `public/`, `placeholders/` | `01_Spotify_Original_Source` |
| `reusable-core/`, `specimens/`, `design-tokens/` | `02_Reusable_Motion_Engine` |
| `reusable-core/audio/`, `reusable-core/music-analysis/*.py`, `tools/`, `presets/`, `sfx/`, `original-source/` | `03_Audio_Engine_and_SFX` (the Python part of `reusable-core/` is also inside 02) |

## State marks

Every system carries the state it had **in the original project**:

- **[1]** existing reusable implementation: a function or module that already took its inputs
- **[2]** existing implementation tied to the Spotify film
- **[3]** technique written inline in a scene
- **[4]** not implemented

What became of it in `reusable-core/` is stated separately. `design-tokens/` is included here too, for reading without the engine.
