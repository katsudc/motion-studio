"""
Where somebody sings, and where they breathe.

Origin: music-first/tools/listen.py (split), phrases.py (sung), lead.py (lead)
Extraction: tempo and the reference stretches became arguments; every other number unchanged

Everything here is an ESTIMATE. The original film trusted it only together with a person who knew the song.
split() needs a song that repeats every two bars and is made to a steady tempo. It takes about 2.5 GB of memory for 3.5 minutes.
Name a stretch without voice (quiet) and one with it (sung) after listening once: the thresholds are taken from them.
"""
import numpy as np
from scipy import signal as ss
from scipy.ndimage import gaussian_filter1d, median_filter
SR = 24000
def split(x, beat, beats_per_bar=4):
    """x: stereo at 24 kHz. What repeats in other two-bar phrases is the arrangement; what stands above it is mostly the voice."""
    H, N = 300, 2048; x = x.astype(np.float32); f, t, Z = ss.stft(x.mean(1), SR, nperseg=N, noverlap=N - H, boundary=None); V = np.abs(Z).astype(np.float32); fr = SR / H; bar = beats_per_bar * beat * fr; n = V.shape[1]; idx = np.arange(n); stack = []
    for s in [int(round(k * 2 * bar)) for k in range(-10, 11) if k]: j = idx + s; ok = (j >= 0) & (j < n); q = np.full(V.shape, np.nan, np.float32); q[:, ok] = V[:, j[ok]]; stack.append(q[:500])
    # keep the 5 phrases that resemble this moment best, judged below 230 Hz where the voice is not
    low = (f[:500] > 40) & (f[:500] < 230); ref = V[:500]
    with np.errstate(all='ignore'):
        import warnings; warnings.simplefilter('ignore', RuntimeWarning)
        sim = np.stack([-np.nanmean(np.abs(np.log1p(50 * q[low]) - np.log1p(50 * ref[low])), 0) for q in stack]); sim = np.where(np.isnan(sim), -9, sim); sim = gaussian_filter1d(sim, 20, axis=1); order = np.argsort(-sim, axis=0)[:5]
        rep = np.nanmedian(np.take_along_axis(np.stack(stack), order[:, None, :].repeat(500, 1), 0), 0)
    rep = np.minimum(np.nan_to_num(rep, nan=0), ref); return {'t': t, 'f': f[:500], 'voice': (ref - rep).astype(np.float32), 'arrangement': rep.astype(np.float32)}
def runs(on, t, gap, least):
    e = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0])); p = [[t[a], t[min(b, len(t) - 1)]] for a, b in zip(e[::2], e[1::2])]; o = []
    for a, b in p:
        if o and a - o[-1][1] < gap: o[-1][1] = b
        else: o.append([a, b])
    return [(round(float(a), 2), round(float(b), 2)) for a, b in o if b - a >= least]
def sung(M, quiet=None, voiced=None):
    """A sung note: a pitch between 200 and 760 Hz whose first five harmonics all stand out of the residue. Returns notes, phrases (gaps under 0.3 s closed), share of time."""
    t, f, E = M['t'], M['f'], M['voice']; f0 = 200 * 2 ** (np.arange(0, 24 * 2) / 24); W = np.log1p(400 * E); W = np.maximum(0, W - median_filter(W, size=(31, 1))); df = f[1]
    pick = lambda h: np.maximum.reduce([W[np.clip(np.round(h / df).astype(int) + k, 0, 499)] for k in (-1, 0, 1)])
    sal = sum(w * pick(f0 * h) for h, w in ((1, 1), (2, 1), (3, .8), (4, .6), (5, .5))); hot = sum((pick(f0 * h) > .25).astype(int) for h in (1, 2, 3, 4, 5)); s = np.where(hot >= 3, sal, 0).max(0); s = gaussian_filter1d(median_filter(s, 5), 1.2)
    q = lambda r: (t >= r[0]) & (t < r[1]); base = np.percentile(s[q(quiet)], 95) if quiet else 0.; th = max(base * 1.05, .33 * np.percentile(s[q(voiced)] if voiced else s, 80)); on = s > th
    return runs(on, t, .16, .12), runs(on, t, .30, .2), round(float(on.mean()), 2)
def lead(x, quiet=None):
    """Lead voice only: tonal energy between 1.1 and 4.5 kHz that sits in the centre of the stereo image and is not a drum hit. Finds short breaths better than sung()."""
    N, H = 2048, 240; x = x.astype(np.float32); f, t, L = ss.stft(x[:, 0], SR, nperseg=N, noverlap=N - H, boundary=None); R = ss.stft(x[:, 1], SR, nperseg=N, noverlap=N - H, boundary=None)[2]; b = (f > 1100) & (f < 4500); L, R = L[b], R[b]
    cen = np.maximum(0, np.abs(L + R) / 2 - 1.2 * np.abs(L - R) / 2); T = np.maximum(0, median_filter(cen, (1, 9)) - 1.6 * median_filter(cen, (15, 1))); d = 20 * np.log10(gaussian_filter1d(np.sqrt((T ** 2).sum(0)), 1.5) + 1e-7)
    th = float(np.percentile(d[(t >= quiet[0]) & (t < quiet[1])], 97)) + 3 if quiet else float(np.percentile(d, 95)) - 14; on = d > th; z = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0])); p = []
    for a, c in zip(z[::2], z[1::2]):
        a, c = t[a], t[min(c, len(t) - 1)]
        if p and a - p[-1][1] < .14: p[-1][1] = c
        else: p.append([a, c])
    return [(round(float(a), 2), round(float(c), 2)) for a, c in p if c - a > .08]
def breaths(notes, least=.2): return [(u[1], v[0], round(v[0] - u[1], 2)) for u, v in zip(notes, notes[1:]) if v[0] - u[1] >= least]
