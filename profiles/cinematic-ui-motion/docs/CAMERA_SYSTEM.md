# Camera system

Files: `reusable-core/camera/view.ts`, `reusable-core/camera/rig.ts`, `reusable-core/camera/ride.ts`. Origin: `makeView` in `src/feel-every-beat-v2/engine/math.ts`, `rough` and `smoothed` in `src/feel-every-beat-v2/world.ts`, `makeRig` in `src/music-first/kit/rig.ts`.

## The model [1]

A `Camera` is 12 numbers: target `x y z`, `dist`, `pitch yaw roll` in degrees, focus point `fx fy fz`, `lens` (radius of the aperture in world units), `edge` (extra softness in the corners, pixels). `makeView(camera)` returns the matrix, `project()` and `unproject()`.

One world unit is one pixel at distance 1600, which is a 62 degree lens at 1920 wide (`FRAME` in `reusable-core/configuration/engine.ts`). For another frame size change `width` and `height`; scale `focal` with them only if the framing should stay the same.

## One continuous camera [1]

`makeRig(start, moves, seconds, follow, nudges)`

1. A move is `[from, to, curve, shot]`. It blends only the channels it names, **from wherever the last move has got to**. Moves overlap on purpose: a turn can still be settling while the next push begins.
2. `follow(t, c)` may then adjust the camera freely, for example to ride beside something.
3. The result, computed 480 times a second, passes through three running averages of 27, 23 and 19 steps: a bell about 0.14 s wide. Speed and acceleration become continuous wherever two moves meet. This is why nothing starts or stops with a jolt.
4. Nudges are added **after** the smoothing, so impacts stay sharp.

| Film | Moves | Nudges |
| --- | --- | --- |
| V2 | 25 | 5: 9, −7, 20, 12, 14 |
| Premium | 25 | 17, from −14 to 22 |
| Emotional | 20 | 19 |

All of them with their real numbers: `design-tokens/scenes/v2.json`, `design-tokens/scenes/premium.json`, `design-tokens/scenes/emotional.json`, key `camera`.

## What each request means here

| System | State | How |
| --- | --- | --- |
| Movement, targeting, rotation, perspective | [1] | the channels above |
| Dolly | [3] | `dist`, or the target moved along a row. Premium: `travel()` with a push from two kicks |
| Acceleration and deceleration | [1] | the curve of each move, then the smoothing |
| Continuity | [1] | overlap and the three averages |
| Overshoot | [4] | the camera never overshoots. It lands long. What gives an impact is `nudge()`: size × x·e^(1−x), x = time / 0.045 s; it peaks after 45 ms and is gone in about 0.2 s. Displacement only, no shake |
| Spatial navigation | [2] | one connected world: dashboard, shelf, player and rail have fixed places and the camera travels between them. The places are the film's own (`src/feel-every-beat-v2/world.ts`) |
| Rack focus | [3] | a move that names only `fx fy fz`. Shown in `specimens/camera.ts` |
| Parallax | [3] | not a separate effect. It follows from real depth: bars stand 14 units proud of their panel, controls 5, the distant waveform 430 behind |

## Riding beside something [3], now a function

`rideBeside(c, k, at, shot)` with `RIDE`: target 215 ahead and 6 above, distance 1010, yaw −46, pitch 13, roll −4, lens 52, edge 3. Premium adds a crane by mixing two shots: `mixShots()`. Emotional orbits from yaw −52 to 33 around the same light.

## Values that worked

- distance: about 400 for a button, 850 to 1050 for one object, 1200 to 1600 for a scene, 2130 for a headline
- yaw up to 50 degrees while riding past cards, 0 when text has to be read
- lens 24 to 34 when flat on, 40 to 60 while travelling, 70 to 96 only where something passes
- most moves last 0.6 to 0.9 s; whips are launched in the gap of the rhythm and **land on the beat**

## Music-driven choreography

In both song films the cues are written as bar and sixteenth, and the moves refer to them. The camera travels in the gap of the kick's figure and arrives with the next bar. Between those points it is never still. `flowAt()` measures how fast the picture is really moving; the sound uses it for its air.

## Deterministic, coupled, open

- Deterministic: `follow` must be a pure function of `t`.
- Coupled to the film: all start values and moves, `rough` in `src/feel-every-beat-v2/world.ts` and its special cases for shelf and waveform.
- Open: camera paths are written by hand. There is no automatic framing and no collision check. The rig keeps the whole film in memory, about 480 rows a second.
