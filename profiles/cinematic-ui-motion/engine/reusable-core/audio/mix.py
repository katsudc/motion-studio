"""
Buses, rooms, ducking, loudness, limiting, and the two ways of putting effects and music together.

Origin: scripts/feel-every-beat-v2/soundtrack.py (master section), scripts/music-first/palette.py (Bus), scripts/music-first/sound.py (make_room, phase_of)
Extraction: limiter, lufs, follow and centre_low are the original lines with their constants as arguments. Bus is the original with its rooms as arguments.
            duck, master, make_room and phase_of were inline code and became functions; numbers unchanged.
"""
import numpy as np
import scipy.io.wavfile as wf
from scipy import signal as ss
from scipy.ndimage import minimum_filter1d
from dsp import SR, TAU, conv, db, hp, make_ir, pan, smooth

# ------------------------------------------------------------------ rooms: seconds, brightness, seed, delay before the first reflection
ROOMS_V2 = {'near': (.34, .8, 21, .003), 'far': (1.7, .5, 9, .02), 'nearHp': 180, 'farHp': 260, 'nearGain': .55, 'farGain': .5}
ROOMS_SONG = {'near': (.30, .8, 21, .003), 'far': (1.15, .5, 9, .016), 'nearHp': 180, 'farHp': 280, 'nearGain': .55, 'farGain': .5}

class Bus:
    """Dry sound, and what is sent to two small rooms. Everything is placed to the sample. Groups can be levelled separately later."""
    def __init__(s, seconds, rooms=ROOMS_SONG): s.n = round(seconds * SR); s.t = np.arange(s.n) / SR; s.log = []; s.parts = {}; s.rooms = rooms
    def __call__(s, x, t, g=1., p=0., near=.12, far=.04, name=None, group='ui'):
        x = pan(x, p) if x.ndim == 1 else (x if np.isscalar(p) and p == 0 else pan(x, p)); i = int(round(t * SR)); j = max(0, -i); i = max(0, i); n = min(len(x) - j, s.n - i)
        if n <= 0: return
        part = s.parts.setdefault(group, [np.zeros((s.n, 2)) for _ in range(3)])
        for b, k in zip(part, (1, near, far)): b[i:i + n] += x[j:j + n] * (g * k)
        if name: s.log.append((round(t, 4), name))
    def render(s):
        r = s.rooms; near, far = make_ir(*r['near']), make_ir(*r['far'])
        return {k: d + hp(conv(b, far), r['farHp']) * r['farGain'] + hp(conv(a, near), r['nearHp']) * r['nearGain'] for k, (d, a, b) in s.parts.items()}
    def mix(s, gains=None): return sum(x * db((gains or {}).get(k, 0)) for k, x in s.render().items())

# ------------------------------------------------------------------ dynamics
def follow(x, att, rel):
    e = np.abs(x).max(1); e = e[:len(e) // 48 * 48].reshape(-1, 48).max(1); y = np.zeros(len(e)); g = 0.; a, r = np.exp(-1 / (att * 1000)), np.exp(-1 / (rel * 1000))
    for i, v in enumerate(e): g = v + (g - v) * (a if v > g else r); y[i] = g
    return np.interp(np.arange(len(x)), np.arange(len(y)) * 48 + 24, y)
def duck(music, fx, most=3.0, threshold=.14, attack=.003, release=.14):
    """Music you made yourself leans back a little under the larger gestures: at most 3 dB. Never use it on somebody else's recording."""
    key = follow(hp(fx, 120), attack, release); return music * db(-np.clip(12 * np.log10(np.maximum(key, 1e-5) / threshold), 0, most))[:, None]
def centre_low(x, f=130):
    """Everything below f in mono."""
    l = ss.sosfiltfilt(ss.butter(2, f, 'low', fs=SR, output='sos'), x, axis=0); return x - l + l.mean(1, keepdims=True)
def lufs(x):
    """Integrated loudness: K weighting, 400 ms blocks, both gates (ITU-R BS.1770)."""
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585]
    b2, a2 = [1., -2., 1.], [1, -1.99004745483398, .99007225036621]
    y = ss.lfilter(b2, a2, ss.lfilter(b1, a1, x, axis=0), axis=0); w, h = int(.4 * SR), int(.1 * SR)
    z = np.array([(y[i:i + w] ** 2).mean(0).sum() for i in range(0, len(y) - w, h)]); L = -.691 + 10 * np.log10(z + 1e-12)
    g = z[L > -70]; r = -.691 + 10 * np.log10(g.mean()) - 10; return -.691 + 10 * np.log10(z[(L > -70) & (L > r)].mean())
def limiter(x, ceil, look=.004, release=.09):
    """Gain curve that keeps the true peak (4 x oversampled) under ceil. Returns the gain, so it can be applied to every stem."""
    up = ss.resample_poly(x, 4, 1, axis=0); pk = np.abs(up).max(1)[:len(x) * 4].reshape(-1, 4).max(1); la = int(look * SR)
    g = np.minimum(1, ceil / np.maximum(pk, 1e-9)); g = minimum_filter1d(g, la * 2 + 1); rel = np.zeros(len(g)); s = 1.; k = np.exp(-1 / (release * SR))
    gl = g.tolist(); out = [0.] * len(gl)
    for i, v in enumerate(gl): s = v if v < s else v + (s - v) * k; out[i] = s
    w = np.hanning(la * 2 + 1); return np.convolve(np.pad(np.array(out), la, mode='edge'), w / w.sum(), 'valid')
def true_peak(x): return 20 * np.log10(np.abs(ss.resample_poly(x, 4, 1, axis=0)).max() + 1e-12)

def master(music, fx, target=-13.2, ceiling=-1.4, fx_gain=.80, low_cut=26, start=(0, .03), end=None):
    """Original music and effects under one shared mastering gain, so music + effects = mix, sample for sample. Returns music, fx, info."""
    t = np.arange(len(music)) / SR; music, fx = centre_low(hp(music, low_cut)), centre_low(hp(fx * fx_gain, low_cut)); env = smooth(*start, t)
    if end: env = env * (1 - smooth(*end, t))
    music, fx = music * env[:, None], fx * env[:, None]; gain, ceil = 1., db(ceiling)
    for _ in range(5): g = limiter((music + fx) * gain, ceil)[:, None]; gain *= db(target - lufs((music + fx) * gain * g))
    g = limiter((music + fx) * gain, ceil)[:, None]; a, b = music * g * gain, fx * g * gain
    return a, b, {'lufs': round(float(lufs(a + b)), 2), 'truePeak': round(float(true_peak(a + b)), 2), 'mostLimiting': round(float(20 * np.log10(g.min())), 1)}

def make_room(song, fx, ceiling=-1.2, look=.0025, release=.03):
    """A finished recording is not touched. Where the two together would be too loud, the effects give way for a few milliseconds. Returns fx, gain curve."""
    n = len(song); ceil = db(ceiling); u, w = ss.resample_poly(song, 4, 1, axis=0), ss.resample_poly(fx, 4, 1, axis=0)
    need = np.where(np.abs(u + w) > ceil, np.maximum(0, ceil - np.abs(u)) / np.maximum(np.abs(w), 1e-9), 1).min(1)[:4 * n].reshape(-1, 4).min(1).clip(0, 1)
    la = int(look * SR); q = minimum_filter1d(need, 2 * la + 1).tolist(); g, k = 1., np.exp(-1 / (release * SR))
    for i, v in enumerate(q): g = v if v < g else v + (g - v) * k; q[i] = g
    h = np.hanning(2 * la + 1); lim = np.convolve(np.pad(np.array(q), la, mode='edge'), h / h.sum(), 'valid'); return fx * lim[:, None], lim

def phase_of(song, t, f, a=.04, b=.26):
    """Where the recording's own bass is in its cycle at time t. Give it to bloom(), and the added weight can never cancel the song's."""
    i, n = int((t + a) * SR), int((b - a) * SR); u = np.arange(n) / SR; return float(np.angle((song[i:i + n].mean(1) * np.hanning(n) * np.exp(-1j * TAU * f * (u + a))).sum()))
def loudness_at(x, t, d=.12):
    """Weighted level in the 120 ms after a moment: how a hit compares with the song it lands in."""
    y = ss.lfilter([1., -2., 1.], [1, -1.99004745483398, .99007225036621], ss.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0), axis=0) ** 2
    return float(10 * np.log10(y[max(0, int((t - .01) * SR)):int((t + d) * SR)].mean(0).sum() + 1e-12) - .691)

# ------------------------------------------------------------------ files
def read(path):
    """Any PCM or float WAV at 48 kHz, as float stereo."""
    sr, x = wf.read(path); assert sr == SR, f'{path} is {sr} Hz; convert it to {SR} first'
    x = x / {'int16': 2 ** 15, 'int32': 2 ** 31}.get(x.dtype.name, 1) if x.dtype.kind == 'i' else x.astype(float); return np.stack([x, x], 1) if x.ndim == 1 else x
def write(path, x):
    """24-bit steps in a 32-bit WAV, as every approved stem was written."""
    wf.write(path, SR, (np.clip(x, -1, 1) * 8388607).round().astype(np.int32) * 256)
def write24(path, x):
    """A true 24-bit WAV, for a sound library."""
    import wave
    x = np.stack([x, x], 1) if x.ndim == 1 else x; q = (np.clip(x, -1, 1) * 8388607).round().astype('<i4')
    with wave.open(str(path), 'wb') as f: f.setnchannels(2); f.setsampwidth(3); f.setframerate(SR); f.writeframes(np.frombuffer(q.tobytes(), np.uint8).reshape(-1, 4)[:, :3].tobytes())
