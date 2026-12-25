"""Song and headline sound of the specimens, made with the package's own Python: nothing here was recorded.
    python specimens/make_sound.py          (from the folder that holds reusable-core)"""
import json, sys, tempfile
from pathlib import Path
import numpy as np, scipy.io.wavfile as wf
R = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(R / 'reusable-core/audio'), str(R / 'reusable-core/music-analysis'), str(R / 'tools')]
import demo_headline, song_json, test_song
SR = 48000; P = R / 'public/specimens'; w16 = lambda p, x: wf.write(p, SR, (np.clip(x, -1, 1) * 32767).round().astype(np.int16))
x, truth = test_song.build(); start = truth['bar1'] + 10 * 4 * 60 / truth['bpm']; S = song_json.measure(x, start, 10.0, truth['bar1'], 60 / truth['bpm']); (R / 'specimens/song.json').write_text(json.dumps(S), encoding='utf8'); w16(P / 'song.wav', song_json.excerpt(x, start, 10.0, -1, .004, .4))
with tempfile.TemporaryDirectory() as t: a, b = demo_headline.own_music(Path(t))
six = 60 / 92 / 4; first = 32 * six; cut = first - 1.6; T = 5.5; y = (a + b)[round(cut * SR):][:round(T * SR)].copy(); y[:480] *= np.linspace(0, 1, 480)[:, None]; w16(P / 'headline.wav', y)
(R / 'specimens/headline.json').write_text(json.dumps({'seconds': T, 'words': [round(first + k * six - cut, 5) for k in (0, 3, 6, 10)], 'stop': round(first + 14 * six - cut, 5)}), encoding='utf8')
