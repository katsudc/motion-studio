"""
Fewer and quieter whooshes in a mix that is already approved, without touching anything else in it.

Origin: scripts/feel-every-beat-final/polish.py and stems.py (Version A, the polished and definitive sound)
Extraction: the subtraction, the gate and the rounding are the original lines; the film's file names and its rebuild step were left out.

The method: an effects chain without compressors is linear, so one pass of air can be rendered alone through the same reverbs and
the same mastering gain. approved minus (1 - k) times that stem lowers it by exactly k. The difference is rounded to whole 24-bit steps
before it is taken away, so every sample no whoosh reaches keeps its approved value, bit for bit.
"""
import numpy as np
from dsp import SR, smooth

FACTOR = {'keep': lambda e: 1., 'remove': lambda e: 0., 'lower': lambda e: 10 ** (e['db'] / 20)}
def refine(approved, stems, rules, locked=None):
    """approved: 24-bit integers (n, 2). stems: {id: float samples}, each already mastered like the approved mix.
    rules: [{id, do: keep | lower | remove, db}], see presets/whoosh-polish.json. locked: (from, to) in seconds that may not change at all.
    Returns new 24-bit integers and the steps taken away."""
    t = np.arange(len(approved)) / SR; cut = np.zeros(approved.shape)
    for e in rules:
        k = FACTOR[e['do']](e)
        if k != 1: cut += (1 - k) * stems[e['id']]
    if locked:      # an old reverb tail may not leak into the lock
        a, b = locked; cut *= np.where(t < a, 1 - smooth(a - .12, a - .002, t), np.where(t < b, 0., 1.))[:, None]
    steps = (cut * 8388608).round().astype(np.int64); return approved.astype(np.int64) - steps, steps
