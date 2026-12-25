# Transition system

The approved films have no cuts and no wipes. One thing **becomes** the next, or a single light carries the eye across. The pieces are in `reusable-core/transitions/`, `reusable-core/effects/` and `reusable-core/typography/`.

| Transition | State before | Now | Where it was |
| --- | --- | --- | --- |
| Bar folds into a bead, bead opens into a capsule | [3] | `foldToCapsule()` | `metrics` in `src/feel-every-beat-v2/scenes/stats.ts` |
| Point opens into a pill and closes into a disc | [3] | `pointToPill()` | `slogan` in `src/feel-every-beat-v2/scenes/title.ts` |
| Card becomes a panel (shared element) | [3] | `cardToPanel()` | `player` in `src/feel-every-beat-v2/scenes/shelf.ts` |
| Card swings open like a door | [3] | `makeSwing()` | `shelf` in the same file |
| Neighbours unfold from depth | [3] | `unfold()` | `shelf` |
| Cards that were not chosen fall back | [3] | `fallBack()` | `shelf` |
| Text comes from behind a moving edge | [3] | `fromBehind()`, `clipX` | `player` |
| Disc drains into a stroke | [3] | `drained()`, `drainInto()` | `button` |
| Energy flies across the frame | [2] | `makeFlight()`, `energyStroke()` | `src/feel-every-beat-v2/world.ts`, `src/feel-every-beat-v2/scenes/light.ts` |
| Bars of a waveform gather into letter strokes | [2] | `makeWaveform()` with `gather`, `makeStems()` | `src/feel-every-beat-v2/scenes/light.ts` |
| A light writes the line, then becomes its full stop | [2] | `makePen()`, `makeWriteOn()`, `makePlayhead()` | `src/feel-every-beat-v2/scenes/title.ts` |
| Play turns into pause, plus into a tick | [1] | `morph` of the draw list | `src/feel-every-beat-v2/engine/shaders.ts` |
| Mask and window reveals | [1] | `clip`, `clipX`, `window`, icon `wipe` | `src/feel-every-beat-v2/engine/draw.ts` |
| Drawing along the outline of a rounded rectangle | [1] | `d.ring()` | same |
| Drawing along any SVG path | [4] | | the climb is a sampled curve drawn as a ribbon with `d.line()`, not an SVG path |
| General shape-to-shape morph | [4] | | only the constructions above |
| Fades, wipes, slides between scenes | [4] | | never used |

## How the main ones work

**Fold to capsule.** 0.17 to 0.24 s down to a bead of 46 units on cubic-bezier(.7 0 .3 1), after a 3.5 % stretch in the first 70 ms. Then two springs: width 4.7 Hz / .80, height 5.8 Hz / .74. The height is ahead of the width, so it opens like something under pressure. `heat` cools it from the accent to dark glass in 0.16 s.

**Card to panel.** The card locks: it grows 3.5 %, spring 6.4 Hz / .70, with one near-white hairline. 80 ms later the picture slides (3.7 Hz / .86), the height follows (4.2 / .82), the width last (3.3 / .84). The returned `artRight` and `right` are the live edges: clip the text with them.

**Flight.** Composed on the glass, in screen pixels, so the gesture stays in the frame whatever the camera does. `path` gives the points, `speed` the rhythm: it gathers, hangs in the hook, whips through the middle. The landing speed blends in with u⁵ so that the light lands at exactly the speed it then coasts at. For 0.4 s the root still hangs on the button, with a little slack.

**Write-on.** The pen needs about 0.23 s for a word (`E.hop`), sets off 20 ms before the beat, and rests between words. A letter exists only left of the pen. It arrives 34 units nearer and 5 px out of focus and settles in 0.5 s; its heat falls with a tail of 85 ms.

**Finish.** `fall`: the last hop runs straight into the full stop (V2). `toss`: the light is thrown up for 0.3 s and drops into place on the beat (song films).

## Reuse

Each function returns geometry or draws one thing; none knows what comes before or after. `specimens/counters.ts`, `specimens/cards.ts`, `specimens/press.ts`, `specimens/confirm.ts`, `specimens/wave.tsx` and `specimens/headline.tsx` show them apart from each other.

## Coupled, open

- `makeStems()` needs a table of where a font's strokes stand. Only nine capitals of one face were measured (`STROKES_MONA_590`). Other letters simply have no stem and the bars there fade.
- `makePen()` runs left to right on one line. Right-to-left and several lines need new code.
- `makeFlight()` starts and lands on the plane z = 0.
