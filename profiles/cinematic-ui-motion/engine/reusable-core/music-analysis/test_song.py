"""
A song that belongs to nobody, with everything about it known: 105 BPM, bar 1 at 0.337 s, D  B minor  G  A, and a sung line with real breaths.
    python test_song.py test-song.wav        writes the song and test-song.truth.json
Origin: analysis/tools/testsong.py; the voice, the truth file and the softer middle were added.
"""
import json, sys
import numpy as np, scipy.io.wavfile as wf, scipy.signal as ss
SR = 48000
def build(L=70, bpm=105, first=.337, voice=True):
    n = L * SR; r = np.random.default_rng(1); x = np.zeros((n, 2)); p = 60 / bpm; B = first + p * np.arange(int((L - 1) / p)); tt = lambda d: np.arange(int(d * SR)) / SR; truth = {'bpm': bpm, 'bar1': first, 'kicks': [], 'chords': [], 'voice': []}
    def put(y, t, g=1, pan=0): i = int(round(t * SR)); y = y[:n - i]; x[i:i + len(y), 0] += y * g * (1 - pan); x[i:i + len(y), 1] += y * g * (1 + pan)
    t = tt(.3); kick = np.sin(2 * np.pi * np.cumsum(48 + 90 * np.exp(-t / .02)) / SR) * np.exp(-t / .09); t = tt(.08); hat = ss.lfilter(*ss.butter(2, 7000, 'high', fs=SR), r.standard_normal(len(t))) * np.exp(-t / .015); t = tt(.2); clap = ss.lfilter(*ss.butter(2, [900, 5000], 'band', fs=SR), r.standard_normal(len(t))) * np.exp(-t / .05)
    CH = [('D', (50, 57, 62, 66)), ('Bm', (47, 54, 59, 62)), ('G', (43, 50, 55, 59)), ('A', (45, 52, 57, 61))]
    for i, b in enumerate(B):
        bar = i // 4; full = 1 if bar >= 8 else .5; held = bar % 8 == 7                       # every eighth bar the drums stop
        if not held and i % 4 in (0, 2): put(kick, b, .8 * full); truth['kicks'].append(round(float(b), 4))
        if not held and i % 2 == 1: put(clap, b, .30 * full)
        for h in (0, .5): put(hat, b + h * p, .14 * full, .4 if h else -.3)
        if i % 4 == 0:
            name, notes = CH[bar % 4]; truth['chords'].append(name); t = tt(4 * p); e = np.minimum(1, t / .02) * np.minimum(1, (4 * p - t) / .05)
            for q, m in enumerate(notes): f = 440 * 2 ** ((m - 69) / 12); put(sum(np.sin(2 * np.pi * f * k * t + q * k) / k ** 1.3 for k in range(1, 9)) * e, b, .07 * full, (-.6, .5, -.3, .7)[q])
    if voice:                                                                                  # from bar 9: three notes, a breath, never the same line twice
        for bar in range(8, int((L - 2) / (4 * p))):
            s = first + bar * 4 * p + .1; notes = r.choice([62, 64, 66, 69, 71, 73], 3)
            for k, m in enumerate(notes): d = .42; t = tt(d); f = 440 * 2 ** ((m - 69) / 12) * (1 + .008 * np.sin(2 * np.pi * 5.5 * t)); ph = 2 * np.pi * np.cumsum(f) / SR; put(sum(np.sin(h * ph) / h ** .7 for h in range(1, 13)) * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .05), s + k * .45, .10)
            truth['voice'].append((round(s, 3), round(s + 2 * .45 + .42, 3)))
    x /= np.abs(x).max() * 1.02; return x, truth
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'test-song.wav'; x, truth = build(); wf.write(out, SR, (x * 2 ** 31 * .999).astype(np.int32)); open(out.rsplit('.', 1)[0] + '.truth.json', 'w').write(json.dumps(truth)); print(out, f'{len(x) / SR:.0f} s')
