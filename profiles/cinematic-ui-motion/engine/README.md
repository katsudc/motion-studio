# Cinematic UI motion engine

The techniques of the approved films without the brand. Capabilities, not storyboards: there is no scene order, camera path, slogan or colour in here.

```powershell
npm ci
```

```powershell
npm run check
```

```powershell
npx remotion studio
```

## What is where

| Folder | Holds |
| --- | --- |
| `reusable-core/` | the engine. Import from `reusable-core/index.ts`. Every file starts with its **Origin** and what was changed |
| `reusable-core/audio/`, `reusable-core/music-analysis/` | the Python part, identical to the one in `03_Audio_Engine_and_SFX` |
| `specimens/` | **new code**: seven small compositions, one per capability, neutral amber theme |
| `design-tokens/` | the films' real numbers; technical, identity and scenes kept apart |
| `presets/` | the headline's sound, original and song versions |
| `tools/` | a headline in another key and rhythm; measuring its hits |
| `verification/` | comparison with the original code |

## Smallest film

```tsx
const theme = makeTheme({ /* every role of ThemeHex */ });
const start: Camera = { x: 0, y: 0, z: 0, dist: 1200, pitch: 0, yaw: 0, roll: 0, fx: 0, fy: 0, fz: 0, lens: 26, edge: 0 };
const camera = makeRig(start, [[0.4, 1.3, E.whip, { x: 200, dist: 900 }]], 5, () => {}, []);   // seconds, follow, nudges
const scene: Scene = {
  camera,
  lights: (t) => darkLights(camera(t)),
  room: (t) => darkRoom(camera(t), t),
  draw: (d, t) => d.text("Hello", 0, 0, { size: 90, w: 600, color: theme.ink }),
};
<Stage scene={scene} atlas={atlas} samples={64} />;
```

`specimens/common.tsx` shows the atlas (fonts, characters, icons, picture sheet) around it.

## Rules

- `scene` is a pure function of time. No state, clock or `Math.random()`.
- Keep `scene` and `atlas` outside the component, or memoise them.
- One cue file for picture and sound.

`node verification/parity_components.mjs <folder of 01_Spotify_Original_Source>` repeats the comparison with the original scenes.

Python needs `pip install -r requirements.txt`. Fonts: SIL Open Font License, see `licenses/`. Remotion has its own licence.
