"""
Adds the sound engine to tokens.technical.json and writes the full sound list of each film.
    python design-tokens/tools/build_audio_tokens.py ../03_Audio_Engine_and_SFX ../01_Spotify_Original_Source
The two song films need their picture curves first: node scripts/music-first/motion.mjs premium, then emotional, in the 01 folder (they come from the film's own camera code).
Function defaults are read from the modules. The events are caught while the original scores run; nothing is typed by hand except "measured", which names its source.
"""
import inspect, json, re, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
HERE = Path(__file__).resolve().parents[1]; A, O = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve(); sys.path[:0] = [str(A / 'reusable-core/audio'), str(A / 'tools')]
import dsp, headline, mix, palette, whoosh
def plain(v): return v if isinstance(v, (int, float, str, bool, type(None))) else [plain(q) for q in v] if isinstance(v, (tuple, list)) else {k: plain(q) for k, q in v.items()} if isinstance(v, dict) else str(v)
def functions(m): return {n: {'does': (inspect.getdoc(f) or '').split('\n')[0] or None, 'defaults': {k: plain(p.default) for k, p in inspect.signature(f).parameters.items() if p.default is not p.empty}, 'line': inspect.getsourcelines(f)[1]} for n, f in inspect.getmembers(m, inspect.isfunction) if f.__module__ == m.__name__}
def pretty(o): return re.sub(r'\[\s+((?:-?[\d.e-]+|"[^"\n]*")(?:,\s+(?:-?[\d.e-]+|"[^"\n]*"))*)\s+\]', lambda m: '[' + re.sub(r'\s*\n\s*', ' ', m[1]) + ']', json.dumps(o, indent=1, ensure_ascii=False)) + '\n'
def sounds(w):
    from original_events import events
    E = events(O, w); rows = []
    for e in sorted(E, key=lambda e: e['t']):
        x = e['x']; pk = float(np.abs(x).max()) * e['gain']; g = e['gain']
        rows.append({'t': round(e['t'], 4), 'fn': e['fn'], 'args': e['args'], 'gain': round(g, 4), 'pan': round(e['pan'], 3), 'near': round(e['near'], 3), 'far': round(e['far'], 3), 'group': e['group'], 'seconds': round(len(x) / dsp.SR, 3), 'peakDb': round(20 * np.log10(pk + 1e-9), 1), **({'name': e['name']} if e['name'] else {})})
    s = '{\n "film": "%s",\n "note": "Every sound the approved score places, in order. fn and args as in reusable-core/audio/palette.py; expression = written out in the score. peakDb: before the mastering gain.",\n "events": [\n  ' % w + ',\n  '.join(json.dumps(r, ensure_ascii=False) for r in rows) + '\n ]\n}\n'; json.loads(s); (HERE / f'scenes/{w}.sound.json').write_text(s, encoding='utf8', newline='\n'); return f'{w}: {len(rows)} sounds'

def tokens():
    f = HERE / 'tokens.technical.json'; T = json.loads(f.read_text(encoding='utf8'))
    T['audio'] = {'status': 'engine', 'sampleRate': dsp.SR, 'rooms': {'made for the film (V2)': plain(mix.ROOMS_V2), 'over a finished recording': plain(mix.ROOMS_SONG)}, 'glassPartials': {'PANE': plain(palette.PANE), 'TUNED': plain(palette.TUNED)}, 'lockContactAt': palette.LOCK,
        'modules': {m.__name__ + '.py': functions(m) for m in (dsp, palette, mix, headline, whoosh)},
        'headlinePresets': {p.stem: str(p.relative_to(A)).replace('\\', '/') for p in sorted((A / 'presets').glob('*.json'))},
        'finish': {'V2': {'targetLufs': -13.2, 'ceilingDbtp': -1.4, 'effectsGain': .80, 'lowCutHz': 26, 'monoBelowHz': 130, 'duckMostDb': 3.0}, 'songFilms': {'ceilingDbtp': -1.2, 'songChanged': False, 'effectsGiveWay': {'look': .0025, 'release': .03}}},
        'measured': {'source': 'tools/measure_hits.py on the approved stems', 'order': 'one entry for each word, then the full stop'}}
    from measure_hits import measure
    stems = {'original': ('feel-every-beat-v2', [14., 14.375, 14.75, 15.]), 'premium': ('music-first/premium', [13.717, 14.1456, 14.5741, 15.1456]), 'emotional': ('music-first/emotional', [16.571, 16.9996, 17.4281, 17.9996])}
    P = Path(sys.argv[3]).resolve() if len(sys.argv) > 3 else O / 'public'
    old = json.loads((HERE / 'tokens.measured.json').read_text(encoding='utf8')) if (HERE / 'tokens.measured.json').exists() else {}
    for k, (d, at) in stems.items():
        s, m = P / d / 'sfx.wav', P / d / 'music.wav'
        if s.exists() and m.exists(): old[k] = [{q: v for q, v in r.items() if q != 'silenceDb'} for r in measure(mix.read(s), mix.read(m), at)]
    (HERE / 'tokens.measured.json').write_text(pretty(old), encoding='utf8', newline='\n'); T['audio']['measured'].update(old); f.write_text(pretty(T), encoding='utf8', newline='\n')
    return f"audio functions: {sum(len(m) for m in T['audio']['modules'].values())}"

if __name__ == '__main__':
    # The three scores and the measurements do not depend on each other.
    with ProcessPoolExecutor(4) as pool: [print(r.result()) for r in [pool.submit(tokens), *(pool.submit(sounds, w) for w in ('v2', 'premium', 'emotional'))]]
