"""
Tempo and beats.

Origin: find_beats and steady in scripts/feel-every-beat-real/prepare.py (verbatim), the straight-line fit of analysis/tools/song.py, the bar phase of choose() in prepare.py
Extraction: find_beats and steady unchanged; grid() and downbeat() were inline code

find_beats is measured, but from a guess: it needs a tempo near the truth (bpm) to be certain about half and double time.
downbeat() is an estimate: it only knows where the low end usually hits. Always listen to check bar 1.
"""
import numpy as np
from scipy import signal as ss
from scipy.ndimage import gaussian_filter1d
SR = 48000

def find_beats(m, bpm):
    """Onsets from spectral change, tempo near the given bpm, then the most even path through the strongest onsets. Seconds."""
    H = 256; f, t, Z = ss.stft(m, SR, nperseg=1024, noverlap=1024 - H, boundary=None); A = np.log1p(200 * np.abs(Z)); rise = np.maximum(0, np.diff(A, axis=1)); hz = SR / H
    def clean(v): v = np.r_[0, v]; v = np.maximum(0, v - gaussian_filter1d(v, 40)); v = gaussian_filter1d(v, 1.5); return v / (v.std() + 1e-9)
    body = clean(rise[f < 200].mean(0)); on = clean(rise.mean(0)) + 1.5 * body                         # the kick has the deciding vote, not the hats
    ac = ss.fftconvolve(on, on[::-1], 'full')[len(on) - 1:]; lags = np.arange(int(hz * 60 / 200), int(hz * 60 / 60)); b = 60 * hz / lags
    w = np.exp(-.5 * (np.log2(b / (bpm or 110)) / (.02 if bpm else .7)) ** 2); k = lags[np.argmax(ac[lags] * w)]; p = float(k)
    if 0 < k < len(ac) - 1: d = ac[k - 1] - 2 * ac[k] + ac[k + 1]; p += .5 * (ac[k - 1] - ac[k + 1]) / d if d else 0
    score, back = on.copy(), np.full(len(on), -1); lo, hi = int(p * .6), int(p * 1.5); pen = -110 * np.log(np.arange(lo, hi) / p) ** 2
    for i in range(hi, len(on)):
        c = score[i - hi + 1:i - lo + 1][::-1] + pen; j = int(np.argmax(c)); score[i] = on[i] + c[j]; back[i] = i - lo - j
    i = len(on) - 1 - int(p) + int(np.argmax(score[-int(p) - 1:])); out = []
    while i >= 0 and back[i] >= 0: out.append(i); i = back[i]
    e = gaussian_filter1d(np.abs(m), .0012 * SR); grow = np.gradient(e); fine = []
    for i in out[::-1]:
        c = int(t[i] * SR); a = max(0, c - int(.03 * SR)); fine.append((a + int(np.argmax(grow[a:c + int(.03 * SR)]))) / SR)
    fine = np.array(fine); half = np.median(np.diff(fine)) / 2; hit = lambda q: np.mean([body[max(0, int(v * hz) - 6):int(v * hz) + 7].max() for v in q[(q > .1) & (q < t[-1] - .1)]])
    if hit(fine + half) > 1.15 * hit(fine): fine = np.array([(lambda a: (a + int(np.argmax(grow[a:a + int(.06 * SR)]))) / SR)(max(0, int((v + half - .03) * SR))) for v in fine[:-1]])   # we were on the off-beat
    n = np.arange(len(fine)); g = np.array([np.polyval(np.polyfit(n[max(0, i - 8):i + 9], fine[max(0, i - 8):i + 9], 1), i) for i in n])
    return np.where(np.abs(fine - g) < .012, fine, g)
def steady(m, bpm, first):
    """A song made to a click: beats from its tempo and first beat, and how far its attacks sit from them, in ms (median of every 8 beats, worst of those)."""
    e = np.sqrt((ss.sosfiltfilt(ss.butter(3, [1500, 5000], 'band', fs=SR, output='sos'), m)[:len(m) // 24 * 24].reshape(-1, 24) ** 2).mean(1)); g = np.maximum(0, np.gradient(gaussian_filter1d(e, 2))); b = np.arange(first, len(m) / SR, 60 / bpm)
    near = [(v, g[int((v - .03) * 2000):int((v + .03) * 2000)]) for v in b if .03 < v < len(m) / SR - .04]; strong = np.percentile([q.max() for _, q in near], 50); far = np.array([1000 * ((int((v - .03) * 2000) + int(np.argmax(q))) / 2000 - v) if q.max() > strong else np.nan for v, q in near])
    part = [np.nanmedian(far[i:i + 8]) for i in range(0, len(far) - 7, 8) if np.isfinite(far[i:i + 8]).sum() > 2]; return b, round(float(np.abs(part).max()), 1), round(float(np.nanmedian(far)), 1)
def grid(beats):
    """One steady tempo through all beats. Returns bpm, time of beat 0, and how far the beats sit from it in ms: worst and median."""
    n = np.arange(len(beats)); f = np.polyfit(n, beats, 1); r = 1000 * (beats - np.polyval(f, n)); return 60 / f[0], float(f[1]), float(np.abs(r).max()), float(np.median(np.abs(r)))
def downbeat(m, beats, beats_per_bar=4):
    """Which beat of the bar comes first: the one where the low end rises most, and how clearly it wins (1 = no difference)."""
    low = np.sqrt(gaussian_filter1d((ss.sosfilt(ss.butter(3, 150, 'low', fs=SR, output='sos'), m) ** 2)[::48], 25)); at = lambda a, b: low[int(max(0, a) * 1000):max(1, int(b * 1000))].mean() + 1e-6; q = beats[(beats > .3) & (beats < len(m) / SR - .3)]; first = int(np.searchsorted(beats, q[0]))
    v = [float(np.mean([at(b, b + .12) - at(b - .12, b) for b in q[k::beats_per_bar]])) for k in range(beats_per_bar)]; k = int(np.argmax(v)); rest = sorted(v)[-2]; return (first + k) % beats_per_bar, round(v[k] / max(1e-9, rest), 2) if rest > 0 else 99.
