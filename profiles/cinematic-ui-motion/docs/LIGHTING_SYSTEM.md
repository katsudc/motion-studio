# Lighting system

Files: `reusable-core/lighting/lights.ts`, the types `Lights` and `Room` in `reusable-core/compositing/compositor.ts`. Origin: `src/feel-every-beat-v2/scenes/room.ts`, `src/music-first/premium/film.ts`, `src/music-first/emotional/film.ts`.

There are two separate places for light: **on surfaces** (`lights(t)`) and **in the dark behind them** (`room(t)`).

## On surfaces

| Light | State | What it does |
| --- | --- | --- |
| Key | [1] shader, [3] placing | a wide neutral pool. `followingKey()` follows the camera's focus by .4, so surfaces are never lit the same way twice |
| Lamp a, lamp b | [1] shader, [3] placing | coloured points in the world, tied to whatever is active: the filling bar, the press, the light in flight. `lamp()`: 34 above the surface, reach 120 in flight, 84 at a button, 118 at the bar |
| Soft box | [1] | what glass mirrors: one box hanging in a dark room at direction (x, .92), size .5 × .3. It slides over surfaces as the camera turns |

Falloff [1]: `1 / (1 + d²/r²)³`. Bright near the source and gone quickly. It is what keeps the picture dark.

An element takes part through `lit`, 0 to 1. Its edge answers more than its face: borders see the lamps at 1.5 times the reach. `topLight` lets the border catch more light at the top. Together they give glass its **edge highlights** [1] without any gradient image.

## In the room

`darkRoom(camera, t)` gives a quiet default. The parts of `Room`:

| Part | Meaning | Approved range |
| --- | --- | --- |
| `top`, `topA`, `topShape` | an overhead soft box in neutral grey #5B5E63, always off-centre | .02 to .44 |
| `env`, `envA`, `envShape`, `envTurn` | a long, faint reflection that travels with the camera (`travellingReflection()`) | 0 to .02 |
| `pool`, `poolA`, `poolShape` | what a moving light throws on the dark around it (`flightPool()`) | .022 to .062 |
| `fade` | the whole picture | |

`topA` is the film's breathing. It opens after an arrival, closes before an impact, and is **0.0 at 13.98 s, one frame before the headline**. The press happens at .04. All curves, separately for each film: `design-tokens/scenes/v2.json` and the others, key `light`.

## Reactive light [3], now a function

`pressLight(t, press)`: begins 30 ms before the press, is brightest on it, then falls with a tail of .16 s to a quarter that stays. In the song films the button also answers the drum before anybody touches it: `beat` of `pressButton()`.

## Light spill [3]

`d.pool()` in `reusable-core/compositing/drawlist.ts` puts a soft pool inside a rounded rectangle. `cardToPanel()` uses it for the colour a sleeve throws on the glass beside it, at .05 only. The colour is an argument; in the film it was measured from the artwork.

## Reuse

Start from `darkLights()` and `darkRoom()` and add one lamp for the thing that is active. Put `topA` on keyframes around your own impacts. Keep one rule from the films: **interface neutral, colour only where something is active**.

## Deterministic, coupled, open

- Coupled: all keyframe tables. The song films replay V2's curves on their own clock through a time map, `era` in `src/music-first/premium/film.ts`.
- Open: exactly two lamps and one soft box. More needs new uniforms in `reusable-core/compositing/shaders.ts`. Nothing casts real shadows; the shadows are soft dark rectangles (`feather`).
