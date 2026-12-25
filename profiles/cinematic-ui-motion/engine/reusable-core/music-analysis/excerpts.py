"""
Where a film could start.

Origin: choose() in scripts/feel-every-beat-real/prepare.py; the scan at the end of music-first/tools/phrases.py
Extraction: the film's own times became arguments, the weights are unchanged

These are proposals. Whether a cut feels right was decided by listening, not by a score.
"""
import numpy as np
from scipy import signal as ss
from scipy.ndimage import gaussian_filter1d
SR = 48000

def choose(m, beats, seconds, press, feel, clock=None, near=99.):
    """The excerpt whose beat under the button has the most weight, that lifts there, and that still has a beat under FEEL."""
    e = np.sqrt(gaussian_filter1d((m ** 2)[::48], 100)); low = np.sqrt(gaussian_filter1d((ss.sosfilt(ss.butter(3, 150, 'low', fs=SR, output='sos'), m) ** 2)[::48], 25)); at = lambda a, b, v=e: v[int(max(0, a) * 1000):max(1, int(b * 1000))].mean() + 1e-6; top = np.percentile(e, 95); best = []; beats = beats[(beats > .3) & (beats < len(m) / SR - .3)]
    phase = max(range(4), key=lambda k: np.mean([at(b, b + .12, low) - at(b - .12, b, low) for b in beats[k::4]]))
    for i, b in enumerate(beats):
        s = b - press
        if s < 0 or s + seconds > len(m) / SR: continue
        off = np.abs(beats - (s + feel)).min(); far = abs(s + clock[0] - clock[1] * len(m) / SR) if clock else 0.
        if far > near: continue                                         # the light has to rest where the song really is
        best.append((1.2 * min(1, at(b, b + 3.2) / top) + .5 * np.clip(np.log2(at(b, b + 2) / at(b - 2, b)), -1, 1) + .5 * (i % 4 == phase) - 4 * off, s, off, far))
    return sorted(best, reverse=True)
def scan(rows, kicks, sung, bar_seconds, bars=8):
    """Every window of a few bars: its biggest lift from one bar to the next (dB), the longest stretch without a kick, whether a voice is cut at either end, and how much of it has no voice."""
    mid, loud = np.array([r['mid'] for r in rows]), np.array([r['loud'] for r in rows]); kick = np.asarray(kicks); out = []
    act = lambda a, b: sum(max(0, min(e, b) - max(s, a)) for s, e in sung) / (b - a)
    for b in range(0, len(rows) - bars + 1):
        a = rows[b]['start']; e = a + bars * bar_seconds; w = mid[b:b + bars] + .5 * loud[b:b + bars]; ks = kick[(kick >= a) & (kick < e)]
        out.append({'bar': rows[b]['bar'], 'start': round(a, 3), 'biggestLiftDb': round(float(max(w[i] - w[i - 1] for i in range(2, bars))), 1), 'longestWithoutKick': round(float(np.diff(np.r_[a, ks, e]).max()), 2), 'voiceAtStart': round(act(a - .06, a + .10), 2), 'voiceAtEnd': round(act(e - .08, e + .12), 2), 'withoutVoice': round(1 - act(a, e), 2)})
    return out
