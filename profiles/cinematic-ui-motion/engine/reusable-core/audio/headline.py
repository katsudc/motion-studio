"""
A few words that arrive as physical objects, one hit each, and the small sound that ends the line.

Origin: section 7 of scripts/feel-every-beat-v2/soundtrack.py, the gain and filter curves of scripts/feel-every-beat-v2/music.py,
        the headline lines of scripts/music-first/score_premium.py and score_emotional.py
Extraction: the layers and all their numbers moved to presets/headline-*.json; this file only plays them.

    from headline import load, strike, hold_breath
    strike(bus, words=[4.0, 4.375, 4.75], stop=5.0, preset=load('headline-original'))
"""
import copy, json
from pathlib import Path
import numpy as np
from scipy import signal as ss
import palette
from dsp import SR, lerp, rng
from mix import phase_of
from palette import NOTE, hz

PRESETS = Path(__file__).resolve().parents[2] / 'presets'
def load(name):
    p = Path(name); return json.loads((p if p.suffix else PRESETS / f'{name}.json').read_text(encoding='utf8'))

NAMES = 'C C# D D# E F F# G G# A A# B'.split()
def shift(v, semitones):
    """Moves a note name, a frequency or a list of either."""
    if isinstance(v, (list, tuple)): return [shift(q, semitones) for q in v]
    if isinstance(v, str): n = NOTE[v[:-1]] + 12 * int(v[-1]) + semitones; return f'{NAMES[n % 12]}{n // 12}'
    return v * 2 ** (semitones / 12)
def transpose(preset, semitones):
    """Only layers marked tonal move. The contact and the knock are material, not pitch: they stay, so the hit keeps its touch in any key."""
    p = copy.deepcopy(preset)
    for part in [*p['words'], p['stop']]:
        for l in part['layers']:
            if l.get('tonal'): l['args'] = {k: shift(v, semitones) if k in ('f', 'f0', 'f1', 'notes') else v for k, v in l['args'].items()}
    return p

def pen(seconds, words, spans, hop=.23, bezier=(.36, 0, .22, 1), lead=.02):
    """Speed and stereo place of a light that crosses one word per hit, setting off lead seconds before it as in the film. spans: where each word lies, -1 left to 1 right. Use the picture's own curves instead when you have them."""
    t = np.arange(round(seconds * SR)) / SR; u = np.linspace(0, 1, 800); q = lambda a, b: 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3
    x, y = q(bezier[0], bezier[2]), q(bezier[1], bezier[3]); pos = np.full(len(t), spans[0][0], float); vel = np.zeros(len(t))
    for w, (a, b) in zip(words, spans):
        k = np.interp(np.clip((t - w + lead) / hop, 0, 1), x, y); pos = np.where(t >= w - lead, a + (b - a) * k, pos); vel += np.maximum(0, np.gradient(k) * SR) * (b - a)
    return vel, pos

def play(bus, layer, t, strength=1., song=None, extra=0.):
    a = dict(layer['args']); fn = getattr(palette, layer['fn'])
    if 'v' in a: a['v'] = a['v'] * strength
    if 'f' in a: a['f'] = hz(a['f'])
    if layer['fn'] == 'bloom' and song is not None: a['phase'] = phase_of(song, t, a['f'])
    if 'partials' in a: a['partials'] = getattr(palette, a['partials'])
    bus(fn(**a), t + layer.get('after', 0) + extra, 1, layer.get('pan', 0), layer.get('near', .12), layer.get('far', .04), layer.get('name'), layer.get('group', 'words'))

def strike(bus, words, stop, preset, song=None, vel=None, place=None):
    """words: one time per word, on the drum. stop: the full stop. song: the recording, so added low notes line up with its bass.
    vel, place: speed and stereo place of the light, at audio rate; without them pen() supplies a neutral pair."""
    if vel is None:
        n = len(words); vel, place = pen(bus.n / SR, words, [(-.6 + 1.2 * i / n, -.6 + 1.2 * (i + 1) / n) for i in range(n)])
    W = preset['words']
    for k, t in enumerate(words):
        w = W[-1] if k == len(words) - 1 else W[min(k, len(W) - 2)]      # any number of words: the first opens, the last closes, the light middle part fills the rest
        for l in w['layers']: play(bus, l, t, w.get('strength', 1.), song)
        if 'air' in w and not preset.get('airLast'): breeze(bus, w['air'], t, vel, place)
    for l in preset['stop']['layers']: play(bus, l, stop, preset['stop'].get('strength', 1.), song)
    if preset.get('airLast'):
        for w, t in zip(W, words): breeze(bus, w['air'], t, vel, place)
def breeze(bus, a, t, vel, place):
    """The light crossing the word: a breath of filtered air that follows its measured speed."""
    i, j = t + a['from'], t + a['to']; s = vel * (bus.t >= t + a['gateFrom']) * (bus.t < t + a['gateTo'])
    bus(palette.air(i, j, s, a['lo'], a['hi'], a['v'], place, a['bw'], a['power']), i, 1, 0, a['near'], a['far'], None, a.get('group', 'words'))

def gather(bus, first_word, marks, preset):
    """Tiny clicks while things find their places. marks: 0..1, left to right, one per stroke. They finish before the first word: the gap is part of the hit."""
    g = preset['gather']; end = first_word - g['endBefore']
    for m in marks:
        v = palette.vary(g['v'], g['spread']) * (g['rise'][0] + g['rise'][1] * m); bus(palette.contact(v, rng.uniform(*g['hard']), g['d']), end + g['offset'] + g['over'] * m, 1, -.5 + m, g['near'], g['far'], None, g.get('group', 'words'))

def sweep_lp(x, pts):
    """Linear-phase moving low-pass. Origin: scripts/feel-every-beat-v2/music.py, verbatim."""
    n = 2048; hop = 512; fr = np.fft.rfftfreq(n, 1 / SR); out = np.zeros_like(x)
    for c in range(2):
        _, t, Z = ss.stft(x[:, c], SR, nperseg=n, noverlap=n - hop); fc = np.exp(np.interp(t, [p[0] for p in pts], np.log([p[1] for p in pts])))
        Z *= 1 / np.sqrt(1 + (fr[:, None] / fc[None]) ** 6); y = ss.istft(Z, SR, nperseg=n, noverlap=n - hop)[1]; out[:, c] = y[:len(x)]
    return out
def breath_curves(words, stop, preset):
    """The points of the gain and the low-pass, in absolute time."""
    b = preset['music']; at = lambda p: (words[0] if p['from'] == 'first' else stop) + p['t']
    return [(at(p), p['gain']) for p in b['gain']], [(at(p), p['hz']) for p in b['lowpass']]
def hold_breath(music, words, stop, preset):
    """Original music only: it closes, stops completely for a moment, and is fully open again on the first word. A recording somebody else made is never treated like this."""
    if not preset.get('music'): raise ValueError('this preset leaves the music alone')
    g, c = breath_curves(words, stop, preset); t = np.arange(len(music)) / SR; return sweep_lp(music, c) * np.interp(t, *zip(*g))[:, None]
