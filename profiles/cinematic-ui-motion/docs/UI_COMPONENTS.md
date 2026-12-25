# UI components

Files: `reusable-core/ui/`, `reusable-core/typography/`, `reusable-core/compositing/drawlist.ts`. A component is a function `(drawList, t, options)`. Colours come from a `Theme`; there is no default theme, so a brand has to supply one with `makeTheme()`.

## Drawing primitives [1]

`DrawList` in `reusable-core/compositing/drawlist.ts`. All shapes are resolution independent, so the camera can push in without softening.

| Call | Draws |
| --- | --- |
| `d.rect()` | rounded rectangle: two-colour fill, border, `lit`, `topLight`, `feather`, `clip`, `skew` |
| `d.text()` | a line of letters from the atlas; `each` moves single letters, `rim` lets a passing light catch their edges |
| `d.cover()` | one tile of the picture sheet, may be turned around its vertical axis, with a moving `sheen` |
| `d.ring()` | progress along a rounded outline, clockwise from the top, with a hot head |
| `d.bar()` | the energised chart bar |
| `d.pool()` | light inside a rounded rectangle |
| `d.icon()` | an icon, may be wiped on |
| `d.morph()` | 4: play to pause, 5: plus to tick |
| `d.line()` | a ribbon with its own width, colour and light at every point |

`moved(d, offset, draw)` shifts everything drawn inside it.

## Components

| Component | State before | Now | Notes |
| --- | --- | --- | --- |
| Rolling counter | [1] | `rolling()` | all wheels slow together with 1 − (1 − x)⁴; the largest place rests first |
| Counter that rests on beats | [2] | `settling()` | every wheel has its own stop, so each digit can land on a drum |
| Progress capsule | [1] | `capsule()` | near-white track; only the moving tip wears the accent, and it cools once it arrives |
| Chart bar | [3] | `chartBar()` | spring 5.4 Hz / .78 and a flash 30 ms after its own moment |
| Meter bar | [2] | `meterBar()`, `hesitate()` | climbs to a line, leans on it for a moment, then goes through |
| Play button | [2] | `pressButton()` | below |
| Confirm button | [3] | `confirmButton()` | plus to tick, the disc fills |
| Press ripples | [3] | `ripples()` | two thin, slightly uneven rings, lit from one side, 0.46 s |
| Carousel | [2] | `glide()`, `drivenGlide()`, `passingSheen()`, `labelAlpha()` | 1 − (1 − x^1.9)^2.6 |
| Selection feedback | [3] | `cardToPanel()` | lock, hairline, neighbours fall back |
| Layered surfaces, glass | [3] | `cardToPanel()`, `capsule()` | dark two-tone fill, border at 13 to 15 %, `topLight`, a neutral reflection |
| Rail | [2] | `rail()` | runs out ahead of the light, just in time to catch it |
| Waveform | [2] | `makeWaveform()` | loudness sets the size, mids and highs push up, bass pushes down and widens |
| Playhead | [2] | `makePlayhead()` | one light as bead, playhead, pen, full stop |
| Letters coming into focus | [1] | `focusIn()` | |
| Text that fits its place | [1] | `fit()` | |
| Icons | [1] | `ICONS` | eight original glyphs; the brand symbol was left out |
| Toggles, sliders, menus, forms, scrolling lists, cursors | [4] | | never needed |

## The press

`pressed()` and `pressButton()` in `reusable-core/ui/pressButton.ts`. A finger that is never shown:

1. `arm`, 0.16 s before: a breath **up**, 2.8 % of the radius, for 0.12 s
2. from 0.07 s before the press: down 13.5 % on `E.in`, so it is fastest when it stops
3. `press`: the bottom. The sound belongs here, not at the start
4. `release`, 0.07 s later: a spring back, 6.2 Hz / .62

At the press the light gathers low inside the disc and spreads, two rings leave (the second after 55 ms), and the icon changes in 0.12 s. With `leave`, the disc then draws itself up into light. The sound uses the same moments.

## Type [1]

The atlas (`buildAtlas()` in `reusable-core/compositing/atlas.ts`) draws every character once at large size and stores kerning. List the characters you need: `charsOf()`. A missing character stops the render with a clear message; it never becomes an empty box.

Sizes in the films: 30 to 40 for labels (weight 500), 57 to 76 for values (600), 116 for a big figure (600, tracking −.022), 176 for the headline (590). All of them: `design-tokens/tokens.technical.json`, `typography`, and with their texts in the scene files.

## Safe to change

Sizes, positions, times, theme. Keep `press` as the moment of the sound. Keep digits in one face whose figures have equal width: the counters use a cell of .605 of the size.

## Coupled, open

- `makeWaveform()` starts its row left of the light and expects one straight axis.
- Text is drawn letter by letter: no ligatures, no right-to-left scripts, no line breaks.
- `d.cover()` reads one sheet with equal tiles. In the films it was 4 × 2.
