# FEEL EVERY BEAT

Three words, each a physical object that lands, and a small bright sound for the full stop. The complete implementation:

| Part | Original | Extracted |
| --- | --- | --- |
| Hits, gathering, full stop | section 7 of `scripts/feel-every-beat-v2/soundtrack.py` | `reusable-core/audio/headline.py`, `presets/headline-original.json` |
| Music: closing, silence, return | `scripts/feel-every-beat-v2/music.py`, last lines | `hold_breath()`, key `music` of the preset |
| Times | `words` and `dot` in `src/feel-every-beat-v2/cues.json` | arguments |
| Letters and light | `headline` in `src/feel-every-beat-v2/scenes/title.ts`, `headAt` in `src/feel-every-beat-v2/world.ts` | `makeWriteOn()`, `makePen()`, `makePlayhead()` |
| Camera and room | `src/feel-every-beat-v2/world.ts`, `src/feel-every-beat-v2/scenes/room.ts` | `makeRig()`, `darkRoom()` |
| The sounds as files | | `sfx/09_typography-impacts/`, `sfx/01_impacts/` |

## Second by second (120 BPM, a sixteenth is 0.125 s)

| Time | Sound | Picture |
| --- | --- | --- |
| 13.25 | the music begins to close: gain .98, low-pass from 18 kHz towards 2.5 kHz | bars of the waveform start to gather into strokes |
| 13.70 | gain .5 | |
| 13.68 to 13.90 | tiny contacts, left to right, one for each stroke | strokes find their places |
| **13.90 to 13.985** | **music at 0. Nothing sounds** | the room goes dark, the light waits left of the line |
| 13.98 | | the pen sets off, 20 ms early |
| **14.000** | **FEEL.** Music back at 1.16 within 7 ms | camera nudge 20 |
| **14.375** | **EVERY** | nudge 12 |
| **14.750** | **BEAT** | nudge 14 |
| **15.000** | **the full stop** | the light drops into place and turns from white-hot to the accent |
| to 15.3 | music settles to .84 | the camera rests |

The rhythm is 0, 3, 6, 8 sixteenths: two dotted steps and a short one. The line leans forward and closes early.

## One word

Three layers start on the **same sample**:

| Layer | Job | FEEL | EVERY | BEAT |
| --- | --- | --- | --- | --- |
| `impact()` | weight | 78 → 43.6 Hz, decay .21 s | 70 → 46 Hz, .12 s | 66 → 41 Hz, .19 s |
| `contact()` | touch | hardness 1.05 | .85 | .95 |
| `knock()` | size | 160 to 1000 Hz, 24 ms | 230 to 1400 Hz, 15 ms | 190 to 900 Hz, 20 ms |
| `air()` | the light crossing the word | 700 to 3600 Hz, .22 | .176 | .198 |
| strength | | 1 | .62 | .74 |

The low sine is dry and in the middle. Contact and knock are placed left, centre, right like the words, with a little of the near room.

Full stop: `contact()` with hardness 1.25, `body()` at 150 Hz, `glass()` at 1460 Hz with .4 into the far room. It is the only part that rings.

## What makes it short, tactile, powerful

1. **Silence.** 85 ms without any music before FEEL. The ear opens and the hit needs no extra level.
2. **One attack.** The energy above 400 Hz peaks 0.6 to 0.9 ms after the cue. All layers share the sample.
3. **It falls.** The pitch drops by almost an octave with a time constant of 45 ms. That is heard as mass, not as a note.
4. **It stops.** Above 150 Hz the level is 14 to 18 dB lower 70 ms later. No tail, no low reverb.
5. **It varies.** Weight 1, .62, .74, with other pitches and sizes: three objects, not one sample three times.
6. **The music hits too.** It returns 8 ms before the word at 116 %, and ducks by 3 dB at most.
7. **The eye agrees.** Pen, nudge and light share the same moment.

Measured with `tools/measure_hits.py` on the approved stems (word 1, 2, 3, full stop):

| | Original | Premium | Emotional |
| --- | --- | --- | --- |
| Touch after the cue, ms | .6 / .9 / .6 / .9 | .2 / .3 / .9 / .4 | 1.0 / 1.0 / .9 / .9 |
| Ring after 70 ms above 150 Hz, dB | −14 / −17 / −18 / −9 | −14 / −11 / −11 / −8 | −10 / −11 / −9 / −4 |
| Lift over the music, LU | 3.7 / 1.0 / 2.0 / .2 | 2.9 / 1.8 / 2.9 / .1 | 2.8 / 1.4 / 2.5 / .3 |

## Original and Music First

| | Original | Music First |
| --- | --- | --- |
| Music | made for it: closes, stops, returns louder | a finished recording: **not changed by a single sample** |
| Preparation | 85 ms of silence | none possible; a place in the song with room was chosen instead |
| Weight | `impact()`, a falling sine | `bloom()` at the song's bass note, in phase with it (`phase_of()`), rising in 45 ms: the song's kick strikes, the bloom is its size |
| Pitch | on its own | `skin()` and strings or felt, tuned to A (premium) and B minor (emotional) |
| Touch | `contact()`, `knock()` | the same two, slightly lower |
| Figure | 0, 3, 6, 8 | 0, 3, 6, 10: the song's own kick |
| Ring | shortest | longer, especially above 150 Hz, because of the strings |
| If too loud | shared limiter | the effects give way (`make_room()`) |

The Music First hits are therefore rounder and part of the music. They are **not** a replacement for the original impact, which is preserved in its own preset and never overwritten.

`contact()` in the song films draws its random numbers in another order than in V2. Recipe and numbers are the same; only the grain differs.

## Making it again

```python
from headline import load, transpose, gather, strike, hold_breath
p = transpose(load('headline-original'), -3)     # F minor to D minor
music = hold_breath(music, words, stop, p)       # only for music you made
gather(bus, words[0], marks, p)
strike(bus, words, stop, p)                      # any number of words, any times
```

`tools/demo_headline.py` does this twice: four words at 92 BPM in D minor, and three words on straight quarters over a finished track that stays untouched. Measured: touch 0.6 to 1.0 ms, ring −12 to −16 dB, lift 2.4 to 3.3 LU in the second example.

Rules that keep the effect:

- move only the layers marked `tonal`; contact and knock are material and stay
- keep the falling sine between about 40 and 80 Hz; for a key where that is not possible, take the octave that fits
- over a finished song use a Music First preset, put the words on its drums, and set the level by the printed lift: 1 to 4 LU
- the pen sets off 20 ms early, the camera is nudged on the hit, the room is dark one frame before
- for a longer line the first word opens, the last closes, and the light middle word fills the rest

## The end of the line

The full stop is the light itself. In V2 the last hop runs straight into it (`fall`, 0.07 s). In the song films it is tossed up and drops for 0.3 s (`toss`). At the stop it shrinks from a pen 182 units tall to a disc of 12 units radius and cools from white to the accent in 0.3 s. In V2 it later becomes the button of the closing pill.
