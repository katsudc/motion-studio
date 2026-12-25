# Motion engine

Files: `reusable-core/animation/curves.ts`, `reusable-core/animation/springs.ts`, `reusable-core/animation/keyframes.ts`, `reusable-core/utilities/math.ts`, `reusable-core/utilities/paths.ts`. Origin: `src/feel-every-beat-v2/engine/math.ts`, `src/music-first/kit/rig.ts`, `src/feel-every-beat-v2/world.ts`.

Every function takes `t` in **seconds** and returns a value. None keeps state.

## Curves [1]

`ease(t, a, b, curve)` gives 0 at `a` and 1 at `b`. `bezier(x1, y1, x2, y2)` is solved by bisection, 26 steps, so it is exact at any sub-frame time. The set `E` in `reusable-core/animation/curves.ts`:

| Name | Control points | Used for | Seconds used in the films |
| --- | --- | --- | --- |
| `out` | .12 .9 .18 1 | things arriving; the default | 0.10 to 2.79 |
| `in` | .72 0 .92 .36 | things leaving or being pulled in | 0.035 to 0.32 |
| `inOut` | .76 0 .2 1 | most travel | 0.12 to 1.94 |
| `inOutSoft` | .5 0 .12 1 | slow approaches | 0.34 to 2.01 |
| `whip` | .66 0 .06 1 | camera: hard launch, long exact landing | 0.34 to 0.86 |
| `heavy` | .5 0 .1 1 | camera: pullbacks | 0.66 to 0.84 |
| `pull` | .42 0 .12 1 | already moving when you notice it | 0.78 to 0.84 |
| `glide` | .3 .12 .2 1 | quick to speed, long to settle | 0.40 to 1.30 |
| `hop` | .36 0 .22 1 | the light jumping from word to word | 0.23 |
| `door` | .22 .3 .12 1 | a card swinging open | 0.72 |
| `quart` | 1 − (1 − x)⁴ | counters and their ticks | |

`fly`, `fill`, `run` and `wire` came along unchanged; the approved films hardly use them.

The character comes from the split: arrivals start at full speed and land long (`out`), departures are short and accelerate to the end (`in`), and the camera is launched harder than anything it films (`whip`). No single curve is used for everything.

## Springs [1]

`spring(t, start, frequency, damping)` in `reusable-core/animation/springs.ts`. The films use 22 pairs, from 2.6 Hz / 0.9 to about 6.4 Hz / 0.62 (all listed with their place in `design-tokens/tokens.technical.json`, `springs`).

| Job | Frequency, damping | Overshoot |
| --- | --- | --- |
| Large glass panels | 3.3 to 4.2, .82 to .86 | under 1 % |
| Capsule opening | 4.7, .80 wide and 5.8, .74 tall | 1 to 3 % |
| A card locking | 6.4, .70 | 5 % |
| A finger letting go | 6.2, .62 | 8 % |

Overshoot is a material property here, not decoration: heavy things do not bounce, small mechanical parts do, a little. `clamp()` is put around a spring wherever an overshoot would be nonsense (alpha, clip edges).

## Impacts [1]

- `hit(t, at, tail)`: 1 at the moment, then an exponential fall. Tails run from 0.09 s to 0.26 s.
- `push(t, at, length)`: a short bump that is added to a **speed**, never to a position. This is how movement answers a drum without jumping.
- `nudge(t, at, size)`: camera displacement, see [CAMERA_SYSTEM.md](CAMERA_SYSTEM.md).

## Keyframes [1]

`track(t, keys)`: each key carries the curve used to **reach** it; the default is `E.inOut`.

## Speed-driven motion [1]

`travel(a, b, speed)` integrates any speed curve into progress 0 to 1 over 800 steps. Used for the shelf and the dolly of the premium film: `drivenGlide()` in `reusable-core/ui/carousel.ts` is one glide that never stops but is pushed forward by the drum hits it passes. This is the main tool for music-driven movement.

## Paths [1]

`flowing(points, before, beyond)` turns a few points into a curve whose curvature changes gradually (Catmull-Rom, then three rounds of averaging over 41 of 600 points, ends kept). `even()` spaces points equally, `measured()` adds arc length.

## Stagger, overlap, follow-through [3]

There is no stagger helper, on purpose: offsets are arguments. Typical values:

- letters: `focusIn()` 0.02 to 0.03 s apart, 0.34 s each
- chart bars: 0.13 s falling to 0.08 s apart in V2 (`week` in `src/feel-every-beat-v2/cues.json`), on the kick's sixteenths in premium
- hours: 0.029 s apart
- player controls: 0.06 to 0.08 s apart
- player panel: the picture slides first, height follows after 0.01 s, width after 0.035 s (`cardToPanel()`)

Follow-through is also three concrete constructions: the disc's body drains after its head (`drained()`), the root of the stroke hangs on the button for 0.4 s while the rest flies (`makeFlight()`), and a letter keeps its heat for 0.085 s after the pen has passed (`WRITE_ON.heatTail`).

## Determinism

Must hold, or motion blur and parallel rendering break:

- no `Math.random()`, no clock, no state between frames. Variation comes from sines (`bright` in `reusable-core/effects/trail.ts`) or from the frame number (dither)
- a component must draw the same for the same `t`, because each frame is drawn 64 to 256 times at different instants
- precomputed tables (`makeRig()`, `makeFlight()`, `passTimes()`) use fixed steps of 1/480 s; do not tie them to the frame rate

## Safe to change

Any time, distance, curve or spring in your own scene. Change the values of `E` only by adding new names: the components rely on the existing ones.
