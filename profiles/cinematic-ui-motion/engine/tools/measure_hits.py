"""
What a hit feels like, as numbers. For each moment, from the effects stem alone:
  touch    when the energy above 400 Hz peaks, ms from the cue         weight   when the energy below 150 Hz peaks
  ring     level 70 to 200 ms after the cue against the first 50 ms, dB, above 150 Hz (the lower, the shorter and drier)
  low      the same below 150 Hz
  lift     K-weighted loudness of 120 ms with and without the effects, LU: how far it stands above the music
  silence  level of the music in the 80 ms before the cue against the second before that, dB
    python tools/measure_hits.py sfx.wav music.wav 14 14.375 14.75 15
"""
import sys
from pathlib import Path
import numpy as np
from scipy import signal as ss
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'reusable-core/audio'))
from dsp import SR
from mix import loudness_at, read

def measure(fx, music, times):
    H, L, M = (ss.sosfiltfilt(ss.butter(4, f, k, fs=SR, output='sos'), fx, axis=0) for f, k in ((400, 'high'), (150, 'low'), (150, 'high'))); rows = []
    p = lambda x, a, b: 10 * np.log10((x[max(0, int(a * SR)):int(b * SR)] ** 2).mean() + 1e-14); peak = lambda x, t, w: 1000 * (np.argmax(np.convolve((x[int((t - .02) * SR):int((t + w) * SR)] ** 2).mean(1), np.ones(48) / 48, 'same')) / SR - .02)
    for t in times: rows.append({k: float(v) for k, v in {'at': round(t, 3), 'touchMs': round(peak(H, t, .04), 1), 'weightMs': round(peak(L, t, .2), 1), 'ringDb': round(p(M, t + .07, t + .2) - p(M, t, t + .05), 1), 'lowDb': round(p(L, t + .07, t + .2) - p(L, t, t + .05), 1), 'liftLu': round(loudness_at(fx + music, t) - loudness_at(music, t), 1), 'silenceDb': round(p(music, t - .09, t - .01) - p(music, t - 1.1, t - .1), 1)}.items()})
    return rows
if __name__ == '__main__':
    fx, music = read(sys.argv[1]), read(sys.argv[2]); n = min(len(fx), len(music)); [print(r) for r in measure(fx[:n], music[:n], [float(v) for v in sys.argv[3:]])]
