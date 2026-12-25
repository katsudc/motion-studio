"""Eight abstract pictures in one sheet, 4 by 2, drawn from nothing. Replace public/specimens/tiles.png with your own; the sheet's columns and rows go into the atlas configuration.
    python specimens/make_tiles.py public/specimens/tiles.png"""
import sys
import numpy as np
from PIL import Image
S = 512; y, x = np.mgrid[0:S, 0:S] / S - .5; r, a = np.hypot(x, y), np.arctan2(y, x); g = np.random.default_rng(4)
P = [((.96, .62, .16), (.20, .07, .03)), ((.16, .42, .62), (.03, .06, .12)), ((.80, .30, .22), (.10, .03, .06)), ((.72, .70, .64), (.12, .12, .13)), ((.24, .50, .40), (.03, .08, .08)), ((.90, .78, .52), (.26, .12, .05)), ((.46, .34, .62), (.06, .04, .12)), ((.55, .60, .66), (.05, .06, .08))]
F = [np.exp(-((r - .28) / .06) ** 2), .5 + .5 * np.sin(18 * (y + .12 * np.sin(5 * x))), (np.abs(x + y) < .17) * 1., np.clip(1 - 2.6 * np.hypot(x + .1, y - .08), 0, 1) ** .6, .5 + .5 * np.cos(9 * r * 6.28 - 3 * a), np.clip(y + .5, 0, 1) ** 1.6, np.exp(-((x - .1 * np.sin(8 * y)) / .09) ** 2), ((np.floor(x * 6) + np.floor(y * 6)) % 2) * (.35 + .65 * (y + .5))]
sheet = np.zeros((2 * S, 4 * S, 3))
for i, (f, (c, d)) in enumerate(zip(F, P)): k = np.clip(f, 0, 1)[..., None]; t = np.array(d) * (1 - k) + np.array(c) * k + g.normal(0, .012, (S, S, 1)); sheet[i // 4 * S:(i // 4 + 1) * S, i % 4 * S:(i % 4 + 1) * S] = t
Image.fromarray((np.clip(sheet, 0, 1) * 255).round().astype(np.uint8)).save(sys.argv[1], optimize=True)
