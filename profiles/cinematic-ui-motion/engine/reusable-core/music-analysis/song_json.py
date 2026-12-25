"""
The excerpt a film is built on, and what its picture reads: song.json for makeSong() in songClock.ts.
    python song_json.py song.wav out/ --start 187.852 --seconds 21 --bpm 105 --first-beat .426 [--gain -3.8] [--fade-in .004] [--fade-out .25]
Writes out/music.wav (the recording: one constant gain, two short fades, nothing else) and out/song.json.

Origin: scripts/music-first/song.py
Extraction: the film table became arguments. HEIGHTS are the three heights it read from the approved film's waveform (quiet, typical and loud), written out here.
"""
import argparse, json
from pathlib import Path
import numpy as np, scipy.io.wavfile as wf
from scipy import signal as ss
from scipy.ndimage import gaussian_filter1d
from load import load
SR, LEADIN = 48000, 16
HEIGHTS = {'wave': (.5132, .817, .9838999999999999), 'waveLow': (.297, .541, .8337999999999994), 'waveMid': (.5004, .654, .9565999999999998), 'waveHigh': (.0518, .11, .8699)}
def excerpt(x, start, seconds, gain, fade_in, fade_out):
    n = round(seconds * SR); y = x[round(start * SR):][:n] * 10 ** (gain / 20); t = np.arange(n) / SR
    return y * (np.sin(np.pi / 2 * np.clip(t / fade_in, 0, 1)) ** 2 * np.sin(np.pi / 2 * np.clip((n / SR - t) / fade_out, 0, 1)) ** 2)[:, None]
def measure(x, a, d, first, beat, beats_per_bar=4):
    """x: the whole song at 48 kHz. a: where the film begins in it. d: seconds. first: first beat of bar 1. beat: seconds."""
    m = x.mean(1); n = round(d * SR); six = beat / 4; bar = beats_per_bar * beat; down = first + np.ceil((a - .05 - first) / bar) * bar - a
    f = lambda lo, hi: ss.sosfiltfilt(ss.butter(3, [lo, hi], 'band', fs=SR, output='sos'), m)
    low, mid, high = f(35, 150), f(300, 2500), f(4500, 15000); kick = np.sqrt(np.maximum(0, gaussian_filter1d(f(45, 110)[:len(m) // 48 * 48].reshape(-1, 48).__pow__(2).mean(1), 3)))
    seg = kick[round(a * 1000):round((a + d) * 1000)]; r = np.maximum(0, 20 * np.log10((seg + 1e-5) / (np.r_[np.full(20, seg[0]), seg[:-20]] + 1e-5))) * seg / np.percentile(seg, 98); p, _ = ss.find_peaks(r, height=4, distance=90)
    grid = down + np.arange(-16, round((d - down) / six)) * six; kicks = sorted({round(float(grid[np.argmin(np.abs(grid - (i / 1000 - .010)))]), 4) for i in p if seg[min(len(seg) - 1, i + 15)] > .5 * np.percentile(seg, 98)})
    e = np.sqrt(gaussian_filter1d(m[round(a * SR):][:n] ** 2, .012 * SR)); level = e[(np.arange(int(d * 60)) * SR / 60).astype(int)]
    # one bar per thirty-second note, measured from the attack onwards: louder draws taller, silence draws nothing
    every = six / 2; count = LEADIN + int((d - down) / every); at = lambda s, q: np.sqrt(np.array([(s[max(0, int((a + down + (k - LEADIN) * every - .004) * SR)):int((a + down + (k - LEADIN) * every + q) * SR)] ** 2).mean() for k in range(count)])); pk = np.array([np.abs(m[max(0, int((a + down + (k - LEADIN) * every - .004) * SR)):int((a + down + (k - LEADIN) * every + .066) * SR)]).max() for k in range(count)])
    def tone(v, k):          # quiet, typical and loud moments take the approved heights
        v = v / np.percentile(v, 99.5); (lo, md, hi), (c, g, h) = np.percentile(v[LEADIN:], [10, 50, 95]), HEIGHTS[k]; u = lambda q: np.clip((q - lo) / max(1e-3, hi - lo), 1e-9, None); s = np.clip(np.log(max(.02, (g - c) / (h - c))) / np.log(np.clip(u(md), .02, .98)), .4, 1.8)
        return np.round(np.where(v < lo, c * v / lo, np.minimum(1, c + (h - c) * u(v) ** s)), 3).tolist()
    amp = .5 * at(m, .066) / np.percentile(at(m, .066), 99.5) + .5 * pk / np.percentile(pk, 99.5)
    return {'start': a, 'seconds': d, 'downbeat': round(float(down), 5), 'sixteenth': round(six, 7), 'kicks': kicks, 'level': np.round(np.clip(level / np.percentile(level, 99), 0, 1), 3).tolist(), 'bars': {'amp': tone(amp, 'wave'), 'low': tone(at(low, .066), 'waveLow'), 'mid': tone(at(mid, .066), 'waveMid'), 'high': tone(at(high, .05), 'waveHigh')}}
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('song'); p.add_argument('out'); [p.add_argument(k, type=float, required=True) for k in ('--start', '--seconds', '--bpm', '--first-beat')]; p.add_argument('--gain', type=float, default=0.); p.add_argument('--fade-in', type=float, default=.004); p.add_argument('--fade-out', type=float, default=.25); p.add_argument('--beats-per-bar', type=int, default=4); p.add_argument('--ffmpeg'); o = p.parse_args()
    x = load(o.song, tool=o.ffmpeg); out = Path(o.out); out.mkdir(parents=True, exist_ok=True); y = excerpt(x, o.start, o.seconds, o.gain, o.fade_in, o.fade_out); S = measure(x, o.start, o.seconds, o.first_beat, 60 / o.bpm, o.beats_per_bar)
    wf.write(out / 'music.wav', SR, (np.clip(y, -1, 1) * 8388607).round().astype(np.int32) * 256); (out / 'song.json').write_text(json.dumps(S)); print('first bar line', S['downbeat'], '| kicks', S['kicks'], '| true peak', round(20 * np.log10(np.abs(ss.resample_poly(y, 4, 1, axis=0)).max()), 2), 'dBTP')
