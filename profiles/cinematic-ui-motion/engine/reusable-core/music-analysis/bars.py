"""
Bar by bar: drum hits, bass note, chord, and how loud each layer is.

Origin: music-first/tools/events.py; bass line of music-first/tools/phrases.py
Extraction: tempo, first beat and length became arguments, thresholds unchanged

Drum hits are sharp rises in 45-110, 1500-4500 and 7000-14000 Hz. They are measured, but not everything that rises is a drum: a plucked bass note looks
like a kick, a loud consonant like a snare. On the test song every kick is found and 48 bass notes are counted as well.
Bass and chord are the best match among major, minor, maj7 and m7: an estimate. Confidence below about 0.8 has to be checked by ear.
"""
import numpy as np
from scipy import signal as ss
from scipy.ndimage import gaussian_filter1d
SR, R = 48000, 1000
N = 'C C# D Eb E F F# G Ab A Bb B'.split(); db = lambda v: 20 * np.log10(np.maximum(v, 1e-9))
def band(sig, lo, hi): return ss.sosfiltfilt(ss.butter(3, [lo, hi], 'band', fs=SR, output='sos'), sig)
def rise(m, lo, hi): q = band(m, lo, hi); e = np.sqrt((q[:len(q) // 48 * 48].reshape(-1, 48) ** 2).mean(1)); e = gaussian_filter1d(e, 2); return e, np.maximum(0, e - np.concatenate([np.full(25, e[0]), e[:-25]]))
def hits(r, q, gap): h = np.percentile(r[r > 0], q); p, _ = ss.find_peaks(r, height=h, distance=gap); return p / R, r[p]

def measure(x, t0, beat, beats_per_bar=4, end=None, arrangement=None):
    """arrangement: spectrum without the voice from voice.split(), so a sung note is not taken for the chord. Returns rows, kicks, snares, hats, patterns."""
    m, s = x.mean(1), (x[:, 0] - x[:, 1]) / 2; bar = beat * beats_per_bar; end = end or len(m) / SR; bars = int((end - t0) / bar); steps = 4 * beats_per_bar
    K, Sn, Ha = rise(m, 45, 110), rise(m, 1500, 4500), rise(m, 7000, 14000)
    def table(r):                                                                  # strength on each 16th of each bar
        o = np.zeros((bars, steps))
        for b in range(bars):
            for k in range(steps): c = int((t0 + b * bar + k * beat / 4) * R); o[b, k] = r[max(0, c - 18):c + 45].max() if c + 45 < len(r) else 0
        return o
    tb = [table(q[1]) for q in (K, Sn, Ha)]; top = [np.percentile(q, 95) for q in tb]; ch = lambda v, n: ''.join('X' if q > .6 * n else 'x' if q > .3 * n else '.' for q in v)
    fine = np.abs(ss.stft(m, SR, nperseg=16384, noverlap=16384 - 2400, boundary=None)[2]); ff, tt = np.fft.rfftfreq(16384, 1 / SR), (np.arange(fine.shape[1]) * 2400 + 8192) / SR; fp = 12 * np.log2(np.maximum(ff, 1) / 440) + 69
    if arrangement is None: f, t, Z = ss.stft(m, SR, nperseg=4096, noverlap=3496, boundary=None); rep = np.abs(Z)
    else: f, t, rep = arrangement
    P = 12 * np.log2(np.maximum(f, 1) / 440) + 69
    def bass(a, b): z = fine[:, (tt >= a) & (tt < b)].mean(1); lo = (ff > 34) & (ff < 175); c = np.zeros(200); np.add.at(c, np.round(fp[lo]).astype(int), z[lo] ** 2); i = int(np.argmax(c)); return f'{N[i % 12]}{i // 12 - 1}'
    def chord(a, b):
        q = (t >= a) & (t < b); z = np.sqrt((rep[:, q] ** 2).mean(1)); r = (f > 130) & (f < 1400); c = np.zeros(12); np.add.at(c, np.round(P[r]).astype(int) % 12, z[r]); c /= np.linalg.norm(c) + 1e-9; best = []
        for i in range(12):
            for n, iv in (('', (0, 4, 7)), ('m', (0, 3, 7)), ('maj7', (0, 4, 7, 11)), ('m7', (0, 3, 7, 10))): v = np.zeros(12); v[[(i + j) % 12 for j in iv]] = 1; best.append((c @ v / np.sqrt(len(iv)), N[i] + n))
        return max(best)
    Bs, Mi, Tp, Sd = band(m, 35, 130), band(m, 300, 3000), band(m, 7000, 15000), band(s, 200, 8000); rms = lambda v, a, b: db(np.sqrt((v[int(a * SR):int(b * SR)] ** 2).mean())); rows = []
    for b in range(1, bars + 1):
        a = t0 + (b - 1) * bar; e = min(a + bar, end); c1 = chord(a, e)
        rows.append(dict(bar=b, start=round(a, 3), loud=round(float(rms(m, a, e)), 1), low=round(float(rms(Bs, a, e)), 1), mid=round(float(rms(Mi, a, e)), 1), top=round(float(rms(Tp, a, e)), 1), side=round(float(rms(Sd, a, e)), 1), bass=bass(a + .1, e), chord=c1[1], chordFit=round(float(c1[0]), 2), kick=ch(tb[0][b - 1], top[0]), snare=ch(tb[1][b - 1], top[1]), hat=ch(tb[2][b - 1], top[2])))
    lst = lambda r, q, gap: [round(float(v), 3) for v in hits(r, q, gap)[0]]
    return rows, lst(K[1], 88, 150), lst(Sn[1], 90, 120), lst(Ha[1], 90, 80)
