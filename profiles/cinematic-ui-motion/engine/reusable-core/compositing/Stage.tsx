/**
 * The bridge to Remotion: loads the atlas, then draws exactly one frame for every frame Remotion asks for.
 *
 * Origin: Picture in src/music-first/Film.tsx
 * Extraction: parametrised (atlas and engine configuration, frame size)
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ENGINE, type EngineConfig } from "../configuration/engine";
import { type Atlas, type AtlasConfig, loadAtlas } from "./atlas";
import { Compositor, type Scene } from "./compositor";

export type StageProps = {
  readonly scene: Scene;
  /** Declare it outside the component: it is built once per object. */
  readonly atlas: AtlasConfig;
  /** Exposures averaged into each frame. They resolve motion blur and depth of field together. 64 for a final render, 12 to 24 for drafts. */
  readonly samples?: number;
  /** 360 keeps the shutter open for the whole frame. 210 was the approved setting. */
  readonly shutterAngle?: number;
  /** 0..1: how far the shutter opens beyond that angle. For rows of thin things that sweep across the frame. */
  readonly open?: (t: number) => number;
  readonly config?: EngineConfig;
};
const closed = () => 0;
export const Stage: React.FC<StageProps> = ({ scene, atlas: source, samples = 64, shutterAngle = 210, open = closed, config = ENGINE }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Compositor | null>(null);
  const [atlas, setAtlas] = useState<Atlas | null>(null);
  const [ready] = useState(() => delayRender("Loading type and pictures"));
  const { width, height } = config.frame;

  useEffect(() => {
    let live = true;
    loadAtlas(source).then((a) => { if (live) setAtlas(a); }, (e) => cancelRender(e));
    return () => { live = false; };
  }, [source]);

  useLayoutEffect(() => {
    if (!atlas || !canvas.current) return;
    engine.current ??= new Compositor(canvas.current, atlas, config);
    engine.current.render(scene, frame, fps, samples, (shutterAngle + (360 - shutterAngle) * open(frame / fps)) / 360);
    continueRender(ready);
  }, [atlas, config, fps, frame, open, ready, samples, scene, shutterAngle]);

  return <canvas ref={canvas} width={width} height={height} style={{ width, height }} />;
};
