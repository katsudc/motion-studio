"""
Small synthesis toolkit.

Origin: scripts/feel-every-beat-v2/dsp.py
Extraction: verbatim, except that bus() takes a length, and seed() was added so a sound can be repeated on its own.
"""
import numpy as np
from scipy import signal as ss

SR = 48000
DUR = 20.0
N = int(SR * DUR)
TAU = 2 * np.pi
rng = np.random.default_rng(0x1ED760)
def seed(n):
    """Every sound draws its noise from one generator, in order. Same seed and same order: the same samples, bit for bit."""
    rng.bit_generator.state = np.random.default_rng(n).bit_generator.state

def midi(n): return 440.0 * 2 ** ((np.asarray(n, float) - 69) / 12)
def db(v): return 10 ** (v / 20)
def tt(d): return np.arange(int(round(d * SR))) / SR
def bus(seconds=DUR): return np.zeros((int(round(seconds * SR)), 2))
def lerp(t, pts):
    a = np.asarray(pts, float); return np.interp(t, a[:, 0], a[:, 1])
def smooth(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)

def pan(sig, p):
    """Equal-power pan; p is a number or an array in -1..1. Stereo input is balanced."""
    th = (np.asarray(p) + 1) * np.pi / 4
    l, r = np.cos(th) * np.sqrt(2), np.sin(th) * np.sqrt(2)
    if sig.ndim == 1: return np.stack([sig * l, sig * r], 1) * .7071
    return np.stack([sig[:, 0] * np.minimum(l, 1.2), sig[:, 1] * np.minimum(r, 1.2)], 1)

def put(b, sig, t, g=1.0, p=0.0):
    s = pan(sig, p) if sig.ndim == 1 else (sig if np.isscalar(p) and p == 0 else pan(sig, p))
    i = int(round(t * SR)); j = 0
    if i < 0: j, i = -i, 0
    n = min(len(s) - j, len(b) - i)
    if n > 0: b[i:i + n] += s[j:j + n] * g

def fade(x, a=.001, r=.004):
    x = x.copy(); na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    ea = .5 - .5 * np.cos(np.linspace(0, np.pi, na)); er = .5 + .5 * np.cos(np.linspace(0, np.pi, nr))
    if x.ndim == 2: ea, er = ea[:, None], er[:, None]
    x[:na] *= ea; x[-nr:] *= er; return x

def filt(x, kind, f, order=2):
    return ss.sosfilt(ss.butter(order, f, kind, fs=SR, output='sos'), x, axis=0)
def lp(x, f, o=2): return filt(x, 'lowpass', f, o)
def hp(x, f, o=2): return filt(x, 'highpass', f, o)
def bp(x, a, b, o=2): return filt(x, 'bandpass', [a, b], o)
def drive(x, k): return np.tanh(x * k) / np.tanh(k)

def sine(f, d=None, ph=0.0):
    """f: number (needs d) or per-sample frequency array."""
    if np.isscalar(f): return np.sin(TAU * f * tt(d) + ph)
    return np.sin(TAU * np.cumsum(f) / SR + ph)

def noise_band(d, fc, bw, stereo=True, n=1024):
    """White noise through a moving log-Gaussian band. fc in Hz, bw in octaves, as point lists."""
    L = int(round(d * SR)); hop = n // 4; out = []
    fr = np.fft.rfftfreq(n, 1 / SR); lf = np.log2(np.maximum(fr, 10))
    for _ in range(2 if stereo else 1):
        x = rng.standard_normal(L + 2 * n)
        f, t, Z = ss.stft(x, SR, nperseg=n, noverlap=n - hop)
        tm = t - n / SR
        c, w = np.log2(lerp(tm, fc)), lerp(tm, bw)
        Z *= np.exp(-.5 * ((lf[:, None] - c[None]) / w[None]) ** 2)
        _, y = ss.istft(Z, SR, nperseg=n, noverlap=n - hop)
        y = y[n:n + L]; out.append(np.pad(y, (0, L - len(y))))
    y = np.stack(out, 1) if stereo else out[0]
    return y / (np.sqrt((y ** 2).mean()) * 3 + 1e-9)

def saw_stack(notes, d, cut, det=.09, voices=5, spread=.8, seed=1, hmax=26):
    """Band-limited detuned saws, built additively so the filter can move without artefacts."""
    r = np.random.default_rng(seed); t = tt(d); out = np.zeros((len(t), 2)); c = lerp(t, cut)
    for k, m in enumerate(notes):
        for v in range(voices):
            dt = det * (v / (voices - 1) * 2 - 1) if voices > 1 else 0
            f = midi(m + dt); s = np.zeros(len(t)); ph0 = r.uniform(0, TAU)
            for h in range(1, min(hmax, int(9000 / f)) + 1):
                g = 1 / h / np.sqrt(1 + (h * f / c) ** 5)
                if g.max() < 3e-4: break
                s += g * np.sin(h * (TAU * f * t + ph0))
            out += pan(s, spread * ((v % 2) * 2 - 1) * (v + 1) / voices)
    return out / np.sqrt(len(notes) * voices)

def make_ir(d=1.7, bright=1.0, seed=9, pre=.012):
    r = np.random.default_rng(seed); t = tt(d); out = []
    for c in range(2):
        x = r.standard_normal(len(t)); y = np.zeros_like(x)
        for (a, b), T in zip([(180, 500), (500, 1500), (1500, 5000), (5000, 14000)], [d * .8, d * .95, d * .75, d * .42 * bright]):
            y += bp(x, a, b, 1) * np.exp(-6.9 * t / T)
        y *= smooth(0, .018, t)
        for k in range(9):
            i = int((.006 + .055 * r.random()) * SR); y[i] += r.choice([-1, 1]) * .9 * np.exp(-k / 6)
        out.append(np.concatenate([np.zeros(int(pre * SR)), y]))
    ir = np.stack(out, 1); return ir / np.sqrt((ir ** 2).sum(0).mean())

def conv(x, ir): return np.stack([ss.fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in range(2)], 1)

def pingpong(x, time, fb=.42, taps=6, lo=350, hi=5200):
    w = bp(x.mean(1), lo, hi, 1); out = np.zeros_like(x); d = int(time * SR)
    for k in range(1, taps + 1):
        if k * d >= len(x): break
        out[k * d:, k % 2] += w[:-k * d] * fb ** k; out[k * d:, 1 - k % 2] += w[:-k * d] * fb ** k * .25
        w = lp(w, hi * .85 ** k, 1)
    return out

def pluck(m, v, d=.55, idx=2.2):
    t = tt(d); f = midi(m); e = np.exp(-t / (.13 * (72 / m) ** 2))
    f2 = f * (1 + .35 * np.exp(-t / .005))
    x = np.sin(TAU * np.cumsum(f2) / SR + idx * np.exp(-t / .03) * np.sin(TAU * 2 * f * t))
    x += .28 * np.sin(TAU * 3.01 * f * t) * np.exp(-t / .022)
    return fade(x * e, .0012, .05) * v
