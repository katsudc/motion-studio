# Known limitations

## Picture

- No scene is included in the engine. It gives capabilities; composition, timing and taste have to be supplied.
- Everything is made of flat elements in 3D space. No meshes, no real glass, no cast shadows, no reflections of other elements.
- Drawing order is the order of the calls. There is no depth buffer, so elements that pass through each other must be ordered by hand.
- Text: no ligatures, right-to-left scripts, emoji or line breaks. Every character has to be listed in advance.
- Rendering is slow: 0.6 to 2 s for a single frame at 64 samples on the computer used. It is not meant for live use in a page.
- Rows of thin bars moving fast sideways can strobe; open the shutter there and check.
- Tested only on Windows 11 with one graphics card at 1920 × 1080 and 1080 × 1920, 60 fps.

## Sound

- The original impact needs silence before it. Over a finished song use the Music First presets; the effect is rounder there and cannot be made identical.
- Phase alignment in `bloom()` needs a steady bass note at that moment. `phase_of()` returns a number for any sound, meaningful or not.
- Sounds with noise change in their grain when the order of calls changes.
- Loudness and peaks were measured. Listening remains your part.

## Music analysis

- On the real song the automatic tracker did not find a steady grid. Give tempo and first beat yourself.
- Kick detection by bar also counts plucked bass notes.
- Voice detection is an estimate from the stereo image; a voice that is not in the middle will be missed.
- No key, sections, emotional peaks or lyrics.

## Rebuilding the originals

- V2's sound is exact only with the included `analysis/cache/motion.json`. See [RENDER_PIPELINE.md](RENDER_PIPELINE.md).
- Definitive and the song films look different until you supply the sleeves, and sound different until you supply the song.
- Not rendered again in full for this package: the four films. Compared were single frames, complete sound files, and Final Polished as a whole.
- Scripts under `analysis/tools/` are workbench tools. In three shell scripts an absolute path was replaced by a relative one; they were not run again.

## Rights

- Spotify's name, symbol and colour are trademarks. The films were unofficial. Remove the identity before using the work elsewhere.
- Remotion needs a company licence above a certain size.
