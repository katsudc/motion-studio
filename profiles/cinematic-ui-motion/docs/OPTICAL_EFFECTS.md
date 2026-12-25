# Optical effects

Files: `reusable-core/compositing/compositor.ts`, `reusable-core/compositing/shaders.ts`, `reusable-core/configuration/engine.ts`. Origin: `src/feel-every-beat-v2/engine/compositor.ts`, `src/feel-every-beat-v2/engine/shaders.ts`.

## One idea: many exposures

Each frame is drawn 64 times or more. Every exposure has its own instant inside the shutter, its own point on the lens and its own sub-pixel offset. The average gives motion blur, depth of field and smooth edges **together and correctly**, also where they overlap. No blur is painted on afterwards.

| Setting | Value | Meaning |
| --- | --- | --- |
| `samples` | 64 | exposures per frame |
| `shutterAngle` | 210 | share of the frame the shutter is open, 360 = all of it |
| `shutterShape` | .75 | the shutter opens and closes gradually, so streaks feather out |
| `perPixel` | 1.6 | exposures for each pixel the camera travels in the frame |
| `most` | 4 | ceiling: 4 × 64 = 256 |
| `adaptiveFrom` | 32 | drafts below 32 samples do not adapt |

Lens positions follow a low-discrepancy sequence that is independent of time (steps .7548776662 and .5698402909) and are denser in the middle, for a creamy falloff. Because the samples are few, each exposure is also softened a little by its own circle of confusion (`uSoftK`, 1.5 / √samples).

## The effects

| Effect | State | Where |
| --- | --- | --- |
| Motion blur | [1] | `Compositor` |
| Depth of field, selective focus | [1] | `camera.lens` and the focus point |
| Rack focus | [3] | move only the focus point, see [CAMERA_SYSTEM.md](CAMERA_SYSTEM.md) |
| Extra blur on one element | [1] | `blur` in `RectOpts` and `TextOpts`: pixels, added to the lens |
| Soft corners | [1] | `camera.edge`, 3 to 4 while travelling, 0 when flat on |
| Bloom | [1] | 7 levels, each half the size of the last |
| Glow | [1] | `glow` on any element, written to a second target and only seen through the bloom |
| Vignette | [1] | .34, from .7 to 2.1 of the half height |
| Highlight roll-off | [1] | untouched below .8, then exponential; very bright colours lean to white |
| Dither | [1] | triangular noise of .0085, weaker in the lights, new every frame |
| Directional blur | [4] | no separate filter. Streaks come from real movement. For fast rows of bars the shutter is opened to 360 degrees instead: `open` in `src/music-first/premium/film.ts`, prop `open` of `Stage` |
| Film grain | [4] | only the dither exists. It hides banding and is not meant to be seen |
| Chromatic aberration, lens flare | [4] | |

## Bloom

Weights .5, .42, .27, .15, .075, .035, .012 from the sharpest level to the widest. A narrow halo sits close to the source and almost nothing reaches far: the picture stays contrasty. Ordinary brightness spills very little: .008 of everything, plus .05 of what lies above .92.

Rule from the approved films: the accent glows only while it works. A resting button has .015 of glow, a press .14 for a tenth of a second, the light in flight .47 at its head.

## Fast sideways movement

Rows of thin bars that cross the frame quickly can strobe. The remedy in both song films is a wider shutter for that moment, never fewer frames or an overlay. `scripts/music-first/verify.py` measures it: above 1.2 the motion strobes.

## Cost

Time grows with samples × elements. On the computer used, single frames at 64 samples took 0.6 to 2 s. For drafts set `samples` to 24.

## Deterministic, coupled, open

- Deterministic: the noise seed is the frame number. The same frame rendered twice is identical, which was checked.
- Coupled to the film: nothing. All numbers are in `ENGINE`; change some with `engineWith()`.
- Needs WebGL2 with float render targets. Remotion has to use the `angle` renderer (`remotion.config.ts`). Different graphics hardware may differ in the last step of brightness.
