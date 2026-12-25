/**
 * Every number the compositor needs, in one place. The defaults are the approved values.
 *
 * Origin: constants in src/feel-every-beat-v2/engine/{compositor,shaders,math}.ts
 * Extraction: collected from inline constants, values unchanged
 */
/** focal: distance in pixels at which one world unit covers one pixel. 1600 at 1920 wide is a 62 degree lens. Scale it with the frame to keep the framing. */
export type Frame = { width: number; height: number; focal: number };
export const FRAME: Frame = { width: 1920, height: 1080, focal: 1600 };

export type EngineConfig = {
  frame: Frame;
  /** How much each bloom octave adds, sharpest first: a narrow halo close to the source, almost nothing far away. */
  bloom: readonly number[];
  /** What the ordinary picture adds to the bloom: a trace of everything, and a little of what is above the threshold. */
  spill: { base: number; threshold: number; gain: number };
  /** adaptiveFrom: below this many samples nothing adapts (drafts). perPixel: samples for each pixel the camera travels. most: ceiling, times the asked quality. */
  exposure: { adaptiveFrom: number; most: number; perPixel: number; shutterShape: number };
  /** Lens and print: vignette strength and radii, where highlights begin to roll off, how much they lean to white, dither. */
  finish: { vignette: number; vignetteFrom: number; vignetteTo: number; shoulder: number; whiten: number; dither: number };
};
export const ENGINE: EngineConfig = {
  frame: FRAME,
  bloom: [0.5, 0.42, 0.27, 0.15, 0.075, 0.035, 0.012],
  spill: { base: 0.008, threshold: 0.92, gain: 0.05 },
  exposure: { adaptiveFrom: 32, most: 4, perPixel: 1.6, shutterShape: 0.75 },
  finish: { vignette: 0.34, vignetteFrom: 0.7, vignetteTo: 2.1, shoulder: 0.8, whiten: 0.2, dither: 0.0085 },
};
type Patch = { [K in keyof EngineConfig]?: Partial<EngineConfig[K]> };
/** The approved settings with some of them changed. */
export const engineWith = (p: Patch): EngineConfig => ({
  frame: { ...ENGINE.frame, ...p.frame },
  bloom: (p.bloom as readonly number[] | undefined) ?? ENGINE.bloom,
  spill: { ...ENGINE.spill, ...p.spill },
  exposure: { ...ENGINE.exposure, ...p.exposure },
  finish: { ...ENGINE.finish, ...p.finish },
});
