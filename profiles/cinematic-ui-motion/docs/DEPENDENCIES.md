# Dependencies

## Software

| | Version used | Needed for |
| --- | --- | --- |
| Node | 26 (package.json allows 20.19, 22.13, 24 and later) | everything visual |
| `remotion`, `@remotion/cli` | 4.0.551 | frames, studio, render |
| `react`, `react-dom` | 19.3.1 | holding canvas and sound |
| `typescript` | 5.9.3 | checking |
| `ffmpeg-static`, `ffprobe-static` | 5.3, 3.1 | original films: muxing, reading the song, checks |
| `@remotion/media`, `@remotion/motion-blur` | 4.0.551 | original project only |
| `fontkit`, `@fontsource-variable/*` | 3.1.1, 5.3.1 | original project: measuring and copying fonts |
| Python | 3.15 | sound, analysis |
| `numpy`, `scipy` | 2.5.5, 1.18.1 (2.0 and 1.14 or later expected to work, not tested) | sound, analysis |
| `pillow`, `matplotlib` | | sleeves, analysis pictures; not needed by the engine |
| FFmpeg | any recent | `load()` for anything that is not WAV: set `FFMPEG`, pass `--ffmpeg`, or have it on the path |

The compositor itself uses no 3D or effects library. It is plain WebGL2.

Different NumPy or SciPy versions may change the last bits of the sound. Exact equality was only checked with the versions above.

## Licences to know

- **Remotion** has its own licence. Individuals and small companies use it free; larger companies need a paid licence. Check remotion.dev before commercial work.
- **Figtree** and **Mona Sans**: SIL Open Font License 1.1, texts in `licenses/`. Mona Sans is a reserved name: a changed font file may not keep it.
- **ffmpeg-static** is GPL-3.0-or-later. It is a tool in the project, not part of a video. It is not included here.
- All other npm packages: MIT, ISC, BSD, Apache-2.0, MPL-2.0 and similar.

## Not included, and where it goes

| Missing | Path in 01 | Stand-in |
| --- | --- | --- |
| Album sleeves of the definitive film | `public/feel-every-beat-definitive/covers.png` | V2's own artwork, by `placeholders/make_placeholders.py` |
| The same for the rejected edition | `public/feel-every-beat-real/covers.png`, `public/real-music/artwork/*.jpg` | same |
| The recording | `public/real-music/song.mp3` | none: bring one you may use |
| Excerpts and mixes with it | `public/music-first/premium/music.wav`, `public/music-first/premium/mix.wav`, the same for `emotional`, `public/feel-every-beat-real/mix.wav` | neutral drum on the same kicks |

A picture sheet has 4 × 2 square tiles; V2's is `public/feel-every-beat-v2/covers.png`. Its artwork was generated for the film.

The names of songs, artists and albums still appear as text in the scenes of the later films, and one song's measurements are included as facts. No lyrics are quoted.
