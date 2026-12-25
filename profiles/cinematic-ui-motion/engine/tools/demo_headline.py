"""
The headline's physical impact somewhere else: another key, another tempo, another rhythm, another number of words.
    python tools/demo_headline.py out/
Writes two short examples made only of synthesised sound:
  own-music.wav   four words at 92 BPM in D minor, the approved V2 recipe (F minor) moved down a third, with the held breath before the first word (music made for the film)
  existing-song.wav   three words on straight quarter notes at 105 BPM over a G major bar, the premium recipe (A) moved down a tone, over a finished track that is not changed by a single sample
and prints what makes the hit what it is, with tools/measure_hits.py.
"""
import sys
from pathlib import Path
import numpy as np
R = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(R / "tools"), str(R / 'reusable-core/audio'), str(R / 'reusable-core/music-analysis')]
import dsp, headline, palette
from dsp import SR, db, seed
from mix import ROOMS_SONG, ROOMS_V2, Bus, duck, make_room, master, true_peak, write
from test_song import build
from measure_hits import measure

def hit(name, x, music, t): print(f"  {name:10s}", measure(x, music, [t])[0])
def bed(seconds, bpm, chords):
    """A plain chord bed with a kick, so there is something to stop."""
    x = dsp.bus(seconds); beat = 60 / bpm
    for i in range(int(seconds / beat)):
        dsp.put(x, palette.impact(.35, 90, 48, .5, .10), i * beat)
        if i % 4 == 0:
            for j, m in enumerate(chords[i // 4 % len(chords)]): dsp.put(x, dsp.saw_stack([m], min(4 * beat, seconds - i * beat), [(0, 900), (4 * beat, 500)], seed=i + j) * .10, i * beat, 1, (-.4, .4, 0)[j % 3])
    return x

def own_music(out):
    seed(11); T = 9.; six = 60 / 92 / 4; first = 8 * 4 * six; words = [first, first + 3 * six, first + 6 * six, first + 10 * six]; stop = first + 14 * six
    p = headline.transpose(headline.load('headline-original'), -3); fx = Bus(T, ROOMS_V2); music = headline.hold_breath(bed(T, 92, [(50, 57, 65), (46, 53, 62)]), words, stop, p)
    headline.gather(fx, first, np.linspace(0, 1, 14), p); headline.strike(fx, words, stop, p); x = fx.mix(p['groupGainDb'])
    a, b, info = master(duck(music, x), x, end=(T - .6, T - .05)); write(out / 'own-music.wav', a + b); print('own-music.wav', info); [hit(f'word {i + 1}', b, a, t) for i, t in enumerate(words)]; hit('full stop', b, a, stop); return a, b
LEVEL = -5   # Set by the printed liftLu, not by habit: the approved words stand 1 to 4 LU above their music. A quiet or gappy song needs less, a dense one more.
def existing_song(out):
    six = 60 / 105 / 4; song, truth = build(L=32, voice=False); song = song[int((truth['bar1'] + 8 * 16 * six) * SR):][:9 * SR] * db(-3); words = [16 * six * 2 + k * six for k in (0, 4, 8)]; stop = words[-1] + 4 * six; seed(12)
    p = headline.transpose(headline.load('headline-premium'), -2); gains = {k: v + LEVEL for k, v in p['groupGainDb'].items()} | {k: LEVEL for k in ('tone', 'detail') if k not in p['groupGainDb']}; fx = Bus(9., ROOMS_SONG); headline.gather(fx, words[0], np.linspace(0, 1, 12), p); headline.strike(fx, words, stop, p, song=song); x, room = make_room(song, fx.mix(gains), p['master']['ceilingDb']); y = song + x; write(out / 'existing-song.wav', y)
    print('existing-song.wav', {'truePeak': round(float(true_peak(y)), 2), 'effectsGaveWayDb': round(float(20 * np.log10(room.min())), 1)}); [hit(f'word {i + 1}', x, song, t) for i, t in enumerate(words)]; hit('full stop', x, song, stop); return song, x
if __name__ == '__main__':
    out = Path(sys.argv[1] if len(sys.argv) > 1 else 'demo'); out.mkdir(parents=True, exist_ok=True); own_music(out); existing_song(out)
