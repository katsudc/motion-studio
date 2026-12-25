"""
One recording in, one map out.
    python analyze.py song.wav --bpm 105 --out song-analysis.json [--first-beat .426] [--quiet .5 3.7] [--voiced 41 96] [--no-voice] [--ffmpeg path]
The recording is only read. Give --bpm when you know it, and --first-beat after you have checked bar 1 by ear.

Every block says how far it can be trusted: measured, estimated, or review (a person has to listen).
Origin: the order of work of music-first/tools (listen, events, phrases, lead) and scripts/feel-every-beat-real/prepare.py
"""
import argparse, json, time
import numpy as np
import bars, beats, excerpts, voice
from load import end_of_sound, load
SR = 48000
def analyze(path, bpm=None, first=None, quiet=None, voiced=None, with_voice=True, beats_per_bar=4, tool=None):
    x = load(path, SR, 2, tool); end = end_of_sound(x); x = x[:int(end * SR)]; m = x.mean(1); found = beats.find_beats(m, bpm); b, t0, worst, typical = beats.grid(found); steady = worst < 25
    given = bpm is not None and first is not None
    if given: b, steady = bpm, True                                                      # you have checked both: the tracker is not asked again, only how far the attacks sit from your grid
    elif bpm and steady and abs(b / bpm - 1) < .002: b = bpm                             # made to a click at the tempo you named
    beat = 60 / b; phase, clear = beats.downbeat(m, found, beats_per_bar)
    if first is None: first = float(np.median(found - np.arange(len(found)) * beat)) + phase * beat; first -= np.floor((first + .05) / (beat * beats_per_bar)) * beat * beats_per_bar; sure = 'review'
    else: sure = 'given'
    out = {'file': {'seconds': round(end, 3), 'certainty': 'measured'}, 'tempo': {'bpm': round(b, 3), 'steady': bool(steady), **({} if given else {'trackerWorstMs': round(worst, 1), 'trackerTypicalMs': round(typical, 1)}), 'certainty': 'given' if given else 'measured' if steady else 'review'}, 'bar1': {'at': round(first, 4), 'beatsPerBar': beats_per_bar, 'clearness': clear, 'certainty': sure}, 'beats': [round(float(v), 3) for v in np.arange(first, end, beat)] if steady else [round(float(v), 3) for v in found]}
    if steady: _, off, mid = beats.steady(m, b, first); out['tempo'] |= {'gridWorstMs': off, 'gridTypicalMs': mid}
    M = sung = None
    if with_voice: y = load(path, 24000, 2, tool)[:int(end * 24000)]; M = voice.split(y, beat, beats_per_bar); notes, phrases, share = voice.sung(M, quiet, voiced); ld = voice.lead(y, quiet); sung = ld; out['voice'] = {'certainty': 'estimated' if quiet and voiced else 'review', 'share': share, 'notes': notes, 'phrases': phrases, 'lead': ld, 'breaths': voice.breaths(ld)}
    rows, kicks, snares, hats = bars.measure(x, first, beat, beats_per_bar, end, (M['f'], M['t'], M['arrangement']) if M else None)
    out |= {'bars': {'certainty': 'loudness, bands and drum patterns measured; bass and chord estimated', 'rows': rows}, 'kicks': {'certainty': 'measured rises between 45 and 110 Hz, reported 12 to 20 ms after the attack; a plucked bass note is counted too, so review', 'at': kicks}, 'snares': {'certainty': 'review', 'at': snares}, 'hats': {'certainty': 'review', 'at': hats}, 'windows': {'certainty': 'estimated', 'rows': excerpts.scan(rows, kicks, sung or [], beat * beats_per_bar)}}
    if not steady: out['tempo']['advice'] = 'The tracker did not find one steady grid. If the song was made to a click, find its tempo and first beat by ear and give both with --bpm and --first-beat.'
    out['notDone'] = 'The key of the song is not decided here: read it from the chords and the bass and check it by ear. Section names, emotional peaks and lyrics are not detected.'; return out
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('song'); p.add_argument('--out', default='song-analysis.json'); p.add_argument('--bpm', type=float); p.add_argument('--first-beat', type=float); p.add_argument('--quiet', type=float, nargs=2); p.add_argument('--voiced', type=float, nargs=2); p.add_argument('--no-voice', action='store_true'); p.add_argument('--beats-per-bar', type=int, default=4); p.add_argument('--ffmpeg'); o = p.parse_args(); T = time.time()
    r = analyze(o.song, o.bpm, o.first_beat, o.quiet, o.voiced, not o.no_voice, o.beats_per_bar, o.ffmpeg); open(o.out, 'w', encoding='utf8').write(json.dumps(r, indent=1))
    print(f"{r['tempo']['bpm']} BPM, {'steady' if r['tempo']['steady'] else 'NOT steady'}, bar 1 at {r['bar1']['at']} s ({r['bar1']['certainty']}), {len(r['bars']['rows'])} bars, {len(r['kicks']['at'])} kicks; {time.time() - T:.0f} s"); [print(f"{q['bar']:3d} {q['start']:7.2f}  {q['loud']:6.1f} dB  kick {q['kick']}  snare {q['snare']}  {q['bass']:4s}{q['chord']:6s}{q['chordFit']:.2f}") for q in r['bars']['rows'][:16]]
