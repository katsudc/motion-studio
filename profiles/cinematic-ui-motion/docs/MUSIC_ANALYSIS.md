# Music analysis

For films that begin with an existing recording. Files: `reusable-core/music-analysis/`. Origin: `scripts/feel-every-beat-real/prepare.py`, `music-first/tools/`, `scripts/music-first/song.py`, `analysis/tools/`.

**The recording used in the films is not included.** Its measurements are, as facts: `music-first/SONG_MAP.md`, `music-first/song-analysis.json`, and the two excerpt files `src/music-first/premium/song.json` and `src/music-first/emotional/song.json`.

## The way that worked

1. **Load the whole song**, find where it really ends (`load()`, `end_of_sound()`).
2. **Tempo and bar 1.** Give a rough tempo if you know it. Check both by ear.
3. **Map it**: bars, drums, bass, voice, breaths, loudness.
4. **Listen for places**, helped by `scan()` and `choose()`. The choice was made by listening.
5. **Cut one excerpt** and never change it again: one gain, short fades at the edges (`excerpt()`).
6. **Write every cue as bar and sixteenth** with `makeSong()`: `k(6, 3)` is bar 6, sixteenth 3.
7. Let the picture land on the song's own hits and travel in its gaps.
8. Add effects only where the voice leaves room, tuned to the chord, beneath the song.

What failed in the rejected edition was the reverse: an existing picture with a song pushed underneath.

## Commands

```powershell
python reusable-core/music-analysis/analyze.py song.mp3 --bpm 105 --first-beat 0.426 --out song-analysis.json
```

```powershell
python reusable-core/music-analysis/song_json.py song.wav out/ --start 187.852 --seconds 21 --bpm 105 --first-beat 0.426 --gain -3.8
```

The second writes `music.wav` and `song.json` for `makeSong()` in `reusable-core/music-analysis/songClock.ts`. With `--quiet a b` (a passage without voice) and `--voiced a b` (one with voice) the voice is estimated far better.

## What each result is worth

| Result | Class | How | Tested on a synthetic song with known truth |
| --- | --- | --- | --- |
| Loudness, RMS, bands per bar | **measured** | filters, block energy | |
| Transients | **measured** | spectral rise | |
| Tempo | **measured**, needs a rough guess to exclude half and double time | autocorrelation, best path through the onsets (`find_beats()`) | 105.002 for 105 |
| Beat times | **measured** when steady, otherwise **review** | local straight line | bar 1 within 0.6 ms |
| Your own grid | **given**, distance measured | `steady()` | |
| Downbeat | **review** | where the low end rises most (`downbeat()`) | right |
| Kicks | **review** | rise between 45 and 110 Hz | 54 of 54 found, but 48 plucked bass notes counted too |
| Kicks in `song.json` | **measured on the grid** | snapped to sixteenths | all exact |
| Snares, hats | **review** | rises in their bands | |
| Bass note | **estimated** | strongest low partial per bar | 24 of 30 |
| Chord | **estimated**, triads only | templates | 30 of 30 |
| Voice, phrases, breaths | **estimated** with both hints, else **review** | centre of the stereo image against repeating parts (`split()`, `sung()`) | all phrases found, 0 to 1 % false |
| Lead voice | **estimated** | centre and pitch (`lead()`) | all found, 1 to 25 % false |
| Silence, breaths of the arrangement | **measured** | gaps in loudness | |
| Excerpt candidates | **estimated** | `choose()`, `scan()` | |
| Musical key | **not done** | read it from chords and bass | |
| Section names, emotional peaks, lyrics | **not done** | listen | |

Every block of the output carries its own label.

## On the real recording

Compared with the original code on the song of the films: both `song.json` files and both cut excerpts were **identical**, as were kicks, snares, all 91 bars, sung notes and phrases.

One honest finding: left alone, the tracker did **not** find a steady grid there. It gave 105.08 BPM and was up to 191 ms off, in the part without drums. With the tempo and first beat checked by ear (105 and 0.426 s), the attacks sit within 18.4 ms of the grid at worst and 1.8 ms typically. So for a finished film always confirm both numbers and pass them.

## The waveform

`song_json.py` samples loudness and three bands on thirty-second notes with 16 bars of lead-in and scales quiet, typical and loud moments to the heights of the approved film (`HEIGHTS`). `makeWaveform()` then draws a bar for each thirty-second, and `barPhase()` puts a bar exactly under the light on each one.

## Coupled, open

- Tempo changes, swing and live drumming are not modelled: one steady grid per excerpt.
- 4/4 is the default; `--beats-per-bar` changes the bar, but only 4 was used in a film.
- Use music you have the rights to. The package neither finds nor downloads any.
