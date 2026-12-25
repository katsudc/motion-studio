# Reusability report

**Before** is the state in the original project: **[1]** reusable, **[2]** tied to the film, **[3]** inline in a scene, **[4]** not implemented. **Now** is the extracted function. **Test**:

- **P** verified: same result as the original code, compared automatically
- **S** verified: runs outside the project in a specimen; looked at or measured
- **U** extracted but untested
- **–** nothing exists

## Camera

| System | Before | Now | Test |
| --- | --- | --- | --- |
| Projection | [1] | `makeView()` | P |
| Continuous movement, acceleration, deceleration | [1] | `makeRig()` | P |
| Impact displacement | [1] | `nudge()` | P |
| Dolly | [3] | channels of `makeRig()`, `travel()` | P |
| Riding beside, crane | [3] | `rideBeside()`, `mixShots()` | P |
| Speed of the picture, for sound | [3] | `flowAt()` | P |
| Targeting, rotation, perspective, parallax | [1] | channels of the camera | S |
| Camera overshoot | [4] | | – |
| Automatic framing | [4] | | – |

## Optics

| System | Before | Now | Test |
| --- | --- | --- | --- |
| Motion blur, depth of field, bloom, glow, vignette, roll-off, dither | [1] | `Stage`, `Compositor`, `ENGINE` | P |
| Rack focus | [3] | a move on `fx fy fz` | S |
| Wide shutter for fast rows | [3] | prop `open` of `Stage` | S |
| Directional blur filter, film grain, aberration, flares | [4] | | – |

## Light

| System | Before | Now | Test |
| --- | --- | --- | --- |
| Falloff, edge highlights, soft-box mirror | [1] | shaders | P |
| Key, press light, travelling reflection, pool of a flying light | [3] | `followingKey()`, `pressLight()`, `travellingReflection()`, `flightPool()` | P |
| Lamps, quiet defaults | [3] | `lamp()`, `darkLights()`, `darkRoom()` | S |
| Spill on glass | [3] | `spill` of `cardToPanel()` | P |

## Motion

| System | Before | Now | Test |
| --- | --- | --- | --- |
| Curves, springs, hits, keyframes, speed-driven travel, paths | [1] | `reusable-core/animation/`, `reusable-core/utilities/` | P |
| Stagger, overlap, follow-through | [3] | arguments of the components | S |
| Deterministic variation | [3] | `bright` in `reusable-core/effects/trail.ts`, frame seed in the compositor | P |
| Seeded random numbers for motion | [4] | none was needed | – |

## Transitions and effects

| System | Before | Now | Test |
| --- | --- | --- | --- |
| Fold to capsule, point to pill | [3] | `foldToCapsule()`, `pointToPill()` | P |
| Card to panel, text from behind an edge | [3] | `cardToPanel()`, `fromBehind()` | P |
| Door swing, unfolding, falling back | [3] | `makeSwing()`, `unfold()`, `fallBack()` | P |
| Draining disc | [3] | `drainInto()` | P |
| Energy flight and trail | [2] | `makeFlight()`, `energyStroke()`, `beadTrail()` | P |
| Bars into letter strokes | [2] | `makeWaveform()` with `makeStems()` | P |
| Write-on, pen, full stop | [2] | `makePen()`, `makeWriteOn()`, `makePlayhead()` | P |
| Masks and clipping | [1] | options of `d.text()`, `d.icon()`, `d.cover()` | P |
| Drawing any SVG path, general shape morphing, cuts and wipes | [4] | | – |

## Interface and type

| System | Before | Now | Test |
| --- | --- | --- | --- |
| Counters | [1] | `rolling()`, `settling()` | P |
| Capsule progress | [1] | `capsule()` | P |
| Bars | [2] | `meterBar()`, `chartBar()` | P |
| Play and confirm buttons, ripples | [2] | `pressButton()`, `confirmButton()`, `ripples()` | P |
| Carousel | [2] | `glide()`, `drivenGlide()`, `passingSheen()` | P |
| Waveform, rail | [2] | `makeWaveform()`, `rail()`, `makeCoast()` | P |
| Letters into focus, fitting | [1] | `focusIn()`, `fit()` | P |
| Logo resolution | [2] | not extracted: it is the brand's | – |
| Forms, lists, menus, cursors | [4] | | – |

## Sound

| System | Before | Now | Test |
| --- | --- | --- | --- |
| Filters, noise, rooms, echo | [1] | `reusable-core/audio/dsp.py` | P |
| Every one-shot | [2] | `reusable-core/audio/palette.py` | P |
| Headline | [2] | `strike()`, `gather()`, `hold_breath()`, `transpose()` | P, and S in other keys and rhythms |
| Ducking, limiter, loudness, true peak | [1], ducking [3] | `duck()`, `limiter()`, `lufs()`, `true_peak()`, `master()` | P |
| Making room in a finished song | [3] | `make_room()` | P |
| Whoosh clean-up | [2] | `refine()` | P |
| Compressor, parametric equaliser | [4] | | – |
| Scores of the films | [2] | not extracted; in `original-source/` | rebuilt sample for sample |

## Music analysis

| System | Before | Now | Test |
| --- | --- | --- | --- |
| Beats, downbeat, bars, drums, bass, chords | [2] | `find_beats()`, `downbeat()`, `measure()` | P and S |
| Voice, phrases, breaths, lead | [2] | `split()`, `sung()`, `lead()`, `breaths()` | P and S |
| Excerpt search by weight | [2] | `choose()` | P on the synthetic song |
| Excerpt search by lift and breath | [3] | `scan()` | U |
| Excerpt and `song.json` | [2] | `excerpt()` | P |
| Cues in bars and sixteenths | [1] | `makeSong()` | P |
| Key, sections, emotion, lyrics | [4] | | – |

## Independent of the project?

Yes, for what the specimens cover: `02` was copied to an empty folder, installed on its own, type-checked and rendered; `03` was run there as well. The results of the last run are in `MASTER_MANIFEST.json`, key `verification`.

Not claimed: other operating systems, other graphics cards, other versions of Remotion, a complete new film made with it.

## Needs refactoring before heavy use

1. `makePen()` and `makeWriteOn()`: one line, left to right.
2. `makeStems()`: the table must be measured for another font.
3. More than two lamps: new uniforms in the shaders.
4. Atlas: one picture sheet of 4 × 2 tiles was the only layout used in a film.
5. The Python palette draws from one shared generator; a composition tool would want one per sound.
6. The scores: each film's sound is one long script. The placing of sounds is reusable, the scripts are not.
