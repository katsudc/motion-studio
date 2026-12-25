"""
Every one-shot and every kind of movement in the sound design, as functions that return samples (48 kHz, mono or stereo).

Origin: the closures of scripts/feel-every-beat-v2/soundtrack.py (touch, weight, movement) and scripts/music-first/palette.py (the tuned kit)
Extraction: the synthesis lines are the originals. The closures became module functions, two film-length constants became len(vel),
            and the partials of glass() became an argument. All numbers are unchanged.

Times c are the seconds after which a decay has fallen to 37 %. d is the length of the file, not of the sound.
"""
import numpy as np
from scipy import signal as ss
from dsp import SR, TAU, bp, db, drive, fade, hp, lerp, lp, midi, noise_band, pan, rng, seed, sine, smooth, tt

NOTE = {n: i for i, n in enumerate('C C# D D# E F F# G G# A A# B'.split())}
def hz(name):
    """Frequency of a note: hz('A2'). A number is passed through, so every pitch argument takes either."""
    return float(name) if not isinstance(name, str) else 440. * 2 ** ((NOTE[name[:-1]] + 12 * (int(name[-1]) + 1) - 69) / 12)

# ------------------------------------------------------------------ touch, weight and movement: the approved V2 palette
def nz(n): return rng.standard_normal(n)
def vary(v, a=.12): return v * rng.uniform(1 - a, 1 + a)

def contact(v=1., hard=1., d=.05):
    """Two surfaces meeting: a couple of milliseconds of filtered noise through a small, dull, inharmonic body."""
    t = tt(d); lo, hi = vary(900 * hard), vary(6800 * hard)
    x = bp(nz(len(t)), lo, min(hi, 11000)) * np.exp(-t / vary(.0017)) * 1.5
    for f, a, c in ((vary(420), .30, .006), (vary(790), .20, .0042), (vary(1310), .10, .0028)): x += a * np.sin(TAU * f * t + rng.uniform(0, 6)) * np.exp(-t / c)
    return fade(x, .0002, .012) * v
def body(v=1., f=150, c=.018, d=.12):
    """The muted low-mid weight under a contact. Pitch falls once, fast, and is gone."""
    t = tt(d); return fade((sine(f + f * .5 * np.exp(-t / .006)) + lp(nz(len(t)), 420) * .5) * np.exp(-t / c) * smooth(0, .0012, t), .0004, .03) * v
def haptic(v=1., f=68, c=.045, d=.26):
    t = tt(d); return fade(drive(sine(f + 34 * np.exp(-t / .012)) * np.exp(-t / c) * smooth(0, .0025, t), 1.2), .0006, .06) * v
def dust(v=1.):
    n = int(rng.uniform(.0007, .0022) * SR) + 24; lo = rng.uniform(1500, 4200); return bp(nz(n * 3), lo, lo * rng.uniform(1.6, 2.6)) * np.r_[np.hanning(n), np.zeros(2 * n)] * v * 2.2
def lock(v=1., f=140, gap=.024):
    """Magnetic: a breath of friction pulled in, one firm contact, a tiny settling."""
    a = int(.03 * SR); x = np.zeros(int(.24 * SR)); u = np.linspace(0, 1, a)
    x[:a] += bp(nz(a), 700, 3200) * u ** 3 * .14; b = contact(1., .85); x[a:a + len(b)] += b; b = body(.95, f); x[a:a + len(b)] += b
    i = a + int(gap * SR); b = contact(.26, 1.25, .03); x[i:i + len(b)] += b; return x * v
LOCK = .03
PANE = ((1, 1, .075), (2.32, .42, .042), (4.25, .16, .02), (.51, .22, .05))
TUNED = ((1, 1, .075), (2., .34, .042), (4.25, .10, .02), (.5, .22, .05))
def glass(v=1., f=1720, d=.34, partials=PANE):
    """A small damped pane, touched. High partials leave first. PANE is slightly out of tune and belongs to no key; TUNED sits inside a chord."""
    t = tt(d); x = sum(a * np.sin(TAU * f * r * t + r) * np.exp(-t / c) for r, a, c in partials)
    return fade(lp(x * smooth(0, .0015, t) + bp(nz(len(t)), 2500, 7000) * np.exp(-t / .002) * .5, 7500), .0006, .08) * v
def air(a, b, vel, lo, hi, v=1., p=None, bw=.75, power=1.5):
    """Filtered air. Loudness and colour both follow a velocity curve measured from the picture."""
    i = slice(int(a * SR), int(b * SR)); s = vel[i]; s = s / max(1e-6, s.max()); d = (i.stop - i.start) / SR; k = np.linspace(0, d, 40); sk = np.interp(k, np.arange(len(s)) / SR, s)
    x = noise_band(d, list(zip(k, lo * (hi / lo) ** (sk ** .8))), [(0, bw), (d, bw)])[:len(s)]
    e = s[:len(x)] ** power * smooth(0, .05, tt(d)[:len(x)]) * (1 - smooth(d - .08, d, tt(d)[:len(x)]))
    x = x * e[:, None] * v * .5; return x if p is None else pan(x, p[i][:len(x)])
def grit(a, b, vel, rate, v=1., p=None, lo=1500):
    """Friction as many small events; how many depends on how fast the thing is moving."""
    d = b - a; x = np.zeros((int(d * SR) + 400, 2)); t = 0.; n = len(vel)
    top = max(1e-6, vel[int(a * SR):int(b * SR)].max())
    while t < d:
        s = vel[min(n - 1, int((a + t) * SR))] / top; t += rng.exponential(1 / (rate * (.05 + s)))
        if t >= d: break
        g = dust(v * s ** .7 * rng.uniform(.25, 1)); q = 0 if p is None else p[min(n - 1, int((a + t) * SR))]; i = int(t * SR); g = pan(g, np.clip(q + rng.normal(0, .12), -1, 1))[:len(x) - i]; x[i:i + len(g)] += g
    return hp(x, lo * .6)
def impact(v=1., f0=74, f1=43, d=.9, c=.21):
    t = tt(d); s = sine(f1 + (f0 - f1) * np.exp(-t / .045)) * np.exp(-t / c) * smooth(0, .003, t); return fade(drive(s, 1.3), .001, .2) * v
def knock(v=1., lo=170, hi=900, c=.02):
    t = tt(.16); return fade(bp(nz(len(t)), lo, hi) * np.exp(-t / c) * smooth(0, .0008, t), .0003, .04) * v * 1.4

# ------------------------------------------------------------------ the tuned kit of the music-first films
def skin(v=1., f=110., drop=.55, c=.14, d=.7):
    """A drum tuned to the chord: the pitch falls onto its note within a few milliseconds and stays there."""
    t = tt(d); x = sine(f * (1 + drop * np.exp(-t / .011))) * np.exp(-t / c) + .30 * sine(f * 1.5 * (1 + drop * .6 * np.exp(-t / .008))) * np.exp(-t / (c * .42)) + .12 * sine(f * 2.02, d) * np.exp(-t / (c * .3))
    x += bp(nz(len(t)), 220, 1400) * np.exp(-t / .006) * .55; return fade(drive(x * smooth(0, .0014, t), 1.4), .0006, .12) * v
def bloom(v=1., f=55., phase=0., rise=.045, c=.20, d=.9):
    """No attack of its own: the song's kick strikes, and this is the size of the room it strikes in. In tune and in phase with the bass."""
    t = tt(d); return fade((np.cos(TAU * f * t + phase) + .16 * np.cos(TAU * 2 * f * t + 2 * phase)) * np.sin(np.pi / 2 * np.clip(t / rise, 0, 1)) ** 2 * np.exp(-np.maximum(0, t - rise) / c), .001, .2) * v
def snap(v=1., lo=1100, hi=5200, c=.045, spread=(0, .007, .0135)):
    """Hands more than a snare: three soft edges and a short dry tail."""
    t = tt(.26); L = []
    for _ in range(2):
        x = np.zeros(len(t))
        for k, o in enumerate(spread):
            i = int((o + rng.uniform(0, .0012)) * SR); u = t[:len(t) - i]; x[i:] += bp(nz(len(u)), lo, hi) * np.exp(-u / (.0032 if k < len(spread) - 1 else c)) * (.6 + .2 * k)
        L.append(x)
    return fade(np.stack(L, 1), .0004, .06) * v
def string(notes, v=1., ring=.30, bright=1., d=1.1, strum=.004):
    """A muted guitar string, plucked close to the bridge: partials that die quickly from the top down."""
    t = tt(d); out = np.zeros((len(t), 2))
    for j, name in enumerate(notes):
        f = hz(name); x = np.zeros(len(t))
        for h in range(1, min(22, int(9000 / f)) + 1):
            a = np.sin(np.pi * h * .17) / h ** (1.15 / bright); x += a * np.sin(TAU * f * h * np.sqrt(1 + .00012 * h * h) * t + h * .7) * np.exp(-t * (1 + .42 * h) / ring)
        x += bp(nz(len(t)), 1200, 4200) * np.exp(-t / .0028) * .35; x *= smooth(0, .0012, t); i = int(j * strum * SR); y = np.zeros(len(t)); y[i:] = x[:len(t) - i]; out += pan(y, (-.18, .16, -.05, .22)[j % 4])
    return fade(out, .0005, .2) * v / np.sqrt(len(notes))
def felt(notes, v=1., ring=.55, soft=1., d=1.8, spread=.006):
    """A piano key with felt on the hammer: no edge, a warm body, and an end that is damped rather than cut."""
    t = tt(d); out = np.zeros((len(t), 2))
    for j, name in enumerate(notes):
        f = hz(name); x = np.zeros(len(t))
        for h in range(1, min(12, int(5000 / f)) + 1):
            a = np.exp(-(h - 1) * .62 * soft) / (1 + .15 * h); b = .0004 * h * h
            for k in (-1, 1): x += .5 * a * np.sin(TAU * f * h * (1 + k * .00035) * np.sqrt(1 + b) * t + h) * np.exp(-t * (1 + .5 * h) / ring)
        x += lp(nz(len(t)), 700) * np.exp(-t / .012) * .5; x *= smooth(0, .006, t); i = int(j * spread * SR); y = np.zeros(len(t)); y[i:] = x[:len(t) - i]; out += pan(y, (-.12, .14, 0, .2)[j % 4])
    return fade(out, .001, .3) * v / np.sqrt(len(notes))
def rim(notes, dur, v=1., swell=2.4):
    """A fingertip going round the edge of a glass: it only exists while the finger moves."""
    t = tt(dur); u = t / dur; x = sum(np.sin(TAU * hz(n) * t + 1.3 * k + .5 * np.sin(TAU * (4.1 + .7 * k) * t)) / (1 + .6 * k) for k, n in enumerate(notes)); x += .10 * bp(nz(len(t)), 1800, 5200)
    return fade(x * (.10 + .90 * u ** swell), .08, .03) * v
def brush(v=1., lo=900, hi=4200, d=.22):
    """Soft bristles: wide, and slower than a hit."""
    t = tt(d); return fade(np.stack([bp(nz(len(t)), lo, hi) * smooth(0, .010, t) * np.exp(-t / .055) for _ in range(2)], 1), .001, .06) * v

# ------------------------------------------------------------------ the closing chord
def warm(m, v, d, soft=.012):
    """A quiet chord voice for a last name. m: midi note."""
    u = tt(d); f = midi(m); x = sum(a * np.sin(TAU * f * r * (1 + q) * u + r + q * 900) * np.exp(-u / (d * c)) for r, a, c in ((1, 1, .34), (2, .26, .20), (3, .09, .11), (4.02, .035, .05)) for q in (-.0006, .0007)) * .5
    return fade(x * smooth(0, soft, u), .001, .25) * v
