# Render pipeline

## Original films

In `01_Spotify_Original_Source`:

```powershell
npm ci
```

`package.json` keeps `ffmpeg-static` from running its install script by itself on some systems. If `node_modules/ffmpeg-static/ffmpeg.exe` is missing, run `node node_modules/ffmpeg-static/install.js`.

```powershell
python -m venv .venv
```

```powershell
.venv\Scripts\pip install numpy scipy pillow matplotlib
```

```powershell
python placeholders/make_placeholders.py
```

The last one puts stand-ins where album sleeves and the song were. After that `npx remotion studio` opens all films.

| Film | Command |
| --- | --- |
| V2 | `npm run film2:render` |
| Polished | V2's picture; `npm run final:audio` |
| Definitive | `npm run definitive:render` |
| Premium | `npm run music:render:premium` |
| Emotional | `npm run music:render:emotional` |

All are 1920 × 1080, 60 fps, H.264, `--crf=14 --x264-preset=slow`, sound 320 kbit/s.

`npm run final:audio` reads `out/Spotify_Approved_Original.mp4`, and `scripts/feel-every-beat-definitive/finish.mjs` reads `out/Spotify_Final_Polished.mp4` and `out/Spotify_Final_Master.wav`. Those finished files are not in the archive. Put your copies into `out/` first. The `discord:*` commands in `package.json` belong to another film and do not work here.

## Warning: the ring between picture and sound

`npm run film2:audio` first writes `analysis/cache/motion.json` from the picture, then the sound, which writes `src/feel-every-beat-v2/audio.json`, which the picture reads.

In the run that made the approved sound, the motion step still read the previous waveform file (32 values a second); the sound step then wrote the final one (16). The light reads the rail at a speed that depends on this number. So from 11.7 to 13.9 s the stored `analysis/cache/motion.json` holds twice the speed the approved picture shows, and the approved air was shaped by it. **Running the motion step again today therefore gives a slightly different sound.** The motion file that belongs to the approved sound is included. To rebuild it exactly, skip the first step:

```powershell
.venv\Scripts\python scripts/feel-every-beat-v2/soundtrack.py
```

Done this way in a clean copy, music, effects and mix of V2 came out with no differing 24-bit sample. The two song films do not have this problem; they need `node scripts/music-first/motion.mjs premium` (or `emotional`) before the sound.

## The engine

In `02_Reusable_Motion_Engine`:

```powershell
npm ci
```

```powershell
npm run check
```

```powershell
npx remotion studio
```

```powershell
npx remotion still Camera out/camera.png --frame=120
```

Compositions: `Camera`, `Counters`, `Cards`, `Press`, `Confirm`, `Wave`, `Headline`. Remotion downloads its browser on first use.

## A new film

1. Song first, if there is one: [MUSIC_ANALYSIS.md](MUSIC_ANALYSIS.md).
2. Theme, fonts, characters, picture sheet: copy the pattern in `specimens/common.tsx`.
3. World, camera with `makeRig()`, one `draw(list, t)` made of components.
4. Sound with the same cue file. Never type a time twice.
5. Look at stills at every handover before rendering the film.

## Settings that matter

| Setting | Why |
| --- | --- |
| PNG frames | JPEG frames would remove the dither and dark gradients would band |
| `angle` renderer | WebGL2 with float targets |
| x264 `aq-mode=3:aq-strength=1.1:deblock=-2,-2:psy-rd=1.0,0.15` | more bits in the shadows |
| `--concurrency=5` | on the computer used; more was not faster because of the graphics card. Do not run two renders at once |
| `samples` 24 | drafts |

## Checks used

- `scripts/music-first/verify.py`: frames, size, strobing, repeated frames, sound offset, song untouched, loudness, peak
- `verification/parity_components.mjs` in 02: extracted components against the original scenes
- `verification/parity_audio.py` in 03: extracted sound against the original code
- `tools/measure_hits.py`: headline hits
