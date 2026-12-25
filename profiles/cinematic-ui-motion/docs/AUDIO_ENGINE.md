# Audio engine

Files: `reusable-core/audio/dsp.py`, `reusable-core/audio/palette.py`, `reusable-core/audio/mix.py`, `reusable-core/audio/headline.py`, `reusable-core/audio/whoosh.py`. Python with NumPy and SciPy, 48 kHz, nothing recorded. Origin: `scripts/feel-every-beat-v2/soundtrack.py`, `scripts/feel-every-beat-v2/dsp.py`, `scripts/music-first/palette.py`, `scripts/music-first/sound.py`, `scripts/feel-every-beat-final/polish.py`. Byte-identical originals: `original-source/`.

The defaults of every function are in `design-tokens/tokens.technical.json`, `audio.modules`. Every sound each film places, with its arguments, time, gain and place: `design-tokens/scenes/v2.sound.json` (208 sounds), `design-tokens/scenes/premium.sound.json` (135), `design-tokens/scenes/emotional.sound.json` (81).

## The one-shots [2]

They were closures inside one score or tied to a film's length. They are now plain functions. Decay times are the seconds in which the level falls to 37 %.

| Function | Made of | Character |
| --- | --- | --- |
| `contact()` | noise 900 to 6800 Hz, decay 1.7 ms, plus three detuned partials near 420, 790 and 1310 Hz of 6, 4.2 and 2.8 ms | two surfaces meeting. The touch in almost every sound |
| `body()` | sine 150 Hz that falls from 225 Hz within 6 ms, low noise, decay 18 ms | the muted weight under a contact |
| `haptic()` | sine 68 Hz falling from 102 Hz, decay 45 ms, soft saturation | a phone in the hand |
| `impact()` | sine falling 74 to 43 Hz with 45 ms, decay .21 s, 3 ms attack, saturation 1.3 | mass |
| `knock()` | noise 170 to 900 Hz, decay 20 ms, 0.8 ms attack | the size of the object |
| `lock()` | 30 ms of rising friction, contact and body, a second small contact after 24 ms | a magnet |
| `glass()` | four damped partials of 1720 Hz: `PANE` slightly out of tune, `TUNED` for a chord | a small pane |
| `dust()`, `grit()` | grains of 0.7 to 2.2 ms; their number follows a speed | friction |
| `air()` | filtered noise whose loudness **and** colour follow a measured speed curve | movement |
| `skin()` | a drum tuned to the chord, pitch settles in 11 ms | song films |
| `bloom()` | cosine at the bass note, 45 ms rise, **in phase with the song's bass** | song films: size without a second attack |
| `snap()`, `string()`, `felt()`, `rim()`, `brush()`, `warm()` | claps, plucked strings, felt piano, swelling rim, brush, soft pad | song films, tuned to the chord |

## Requested systems

| System | State | Where |
| --- | --- | --- |
| Oscillators, envelopes, transients, noise, filters | [1] | `reusable-core/audio/dsp.py`: `sine()`, `saw_stack()`, `noise_band()`, `fade()`, `lp()`, `hp()`, `bp()`; Butterworth filters |
| Layering | [2] | each hit is a list of layers; for the headline now data in `presets/` |
| Equalisation | [3] | only filters and one low shelf in the V2 music; no parametric equaliser |
| Compression | [4] | none. Control comes from ducking and the limiter. This is why the attacks stay |
| Saturation | [1] | `drive()`, tanh |
| Stereo | [1] | `pan()`, equal power; everything below 130 Hz in mono: `centre_low()` |
| Reverb | [1] | convolution with synthetic rooms: `make_ir()`, `conv()` |
| Delay | [1] | `pingpong()`, V2 music only |
| Ducking | [3] | `duck()`: at most 3 dB, attack 3 ms, release 140 ms, threshold .14. Original music only |
| Volume automation | [3] | `hold_breath()`: gain and a moving low-pass before the headline |
| Making room in a finished song | [3] | `make_room()`: the song is never touched. Where both together would pass the ceiling, the **effects** give way: 2.5 ms look-ahead, 30 ms release |
| Limiter, true peak | [1] | `limiter()`: 4 × oversampled, 4 ms look-ahead, 90 ms release; `true_peak()` |
| Loudness | [1] | `lufs()`, ITU-R BS.1770 with both gates |
| Whoosh configuration | [2] | `presets/whoosh-polish.json` with `refine()` |

## Rooms

| | near (seconds) | far (seconds) | far is delayed by |
| --- | --- | --- | --- |
| `ROOMS_V2` | .34 | 1.7 | 20 ms |
| `ROOMS_SONG` | .30 | 1.15 | 16 ms |

Both are high-passed (180 and 260 or 280 Hz), so low weight never rings. Typical sends: .12 near, .04 far. `Bus` places sounds to the sample and keeps groups apart until the mix.

## Results

| | V2 Approved | Final Polished |
| --- | --- | --- |
| Loudness | −13.2 LUFS | −13.4 LUFS |
| Effects alone | −20.7 LUFS | −22.4 LUFS |
| True peak | −1.4 dBTP (ceiling) | −1.33 dBTP |

The polish touched only passes of air: 29 of them kept, lowered or removed one by one, and nothing between 13.15 and 16.04 s. The song films hold a ceiling of −1.2 dBTP.

## Sync

A sound sits on the moment its **attack** belongs to. `lock()` therefore starts 30 ms early (`LOCK`). Counters tick with the picture's own curve (`counting()`). Air follows the measured speed of the camera and the light, from `scripts/feel-every-beat-v2/motion.ts`, so it swells and fades with what you see.

## The sound files

`sfx/` holds 95 files in ten folders, 48 kHz, 24 bit, stereo, peak −3 dBFS. `sfx/index.json` names for each the film, the moment, the exact calls, and `raisedByDb`: play it that much lower to restore the balance inside one film. Built by `tools/export_sfx.py`.

## Deterministic

One seeded generator is drawn in order: `seed()`. **Adding, removing or reordering a sound that uses noise changes the grain of all later sounds.** It is not audible as a different sound, but the samples differ. Seed again before a section if it has to stay the same.

## Coupled, open

- The V2 score itself is film-specific and stays in the original source. So does its music (`scripts/feel-every-beat-v2/music.py`).
- `string()`, `felt()` and `rim()` need note names that fit your chord.
- The default seed in `reusable-core/audio/dsp.py` is the number of the V2 film. Any other number works; it only changes the grain.
- No sampler, no MIDI, no plug-ins, no real-time playback.
- Everything stated here was measured. Nobody listened to the extracted copies while packaging them; the sound of the originals was approved by the client.
