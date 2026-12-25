/** One small composition for each capability. They are not a film and not in an order. */
import { Composition } from "remotion";
import { Camera } from "./camera";
import { Cards } from "./cards";
import { Confirm } from "./confirm";
import { Counters } from "./counters";
import { Headline } from "./headline";
import cues from "./headline.json";
import { Press } from "./press";
import song from "./song.json";
import { Wave } from "./wave";

const land = { fps: 60, width: 1920, height: 1080, defaultProps: { samples: 64, shutterAngle: 210 } };
export const Root: React.FC = () => (
  <>
    <Composition id="Camera" component={Camera} durationInFrames={300} {...land} />
    <Composition id="Counters" component={Counters} durationInFrames={300} {...land} />
    <Composition id="Cards" component={Cards} durationInFrames={300} {...land} />
    <Composition id="Press" component={Press} durationInFrames={240} {...land} />
    <Composition id="Confirm" component={Confirm} durationInFrames={210} {...land} />
    <Composition id="Wave" component={Wave} durationInFrames={Math.round(song.seconds * 60)} {...land} />
    <Composition id="Headline" component={Headline} durationInFrames={Math.round(cues.seconds * 60)} {...land} width={1080} height={1920} />
  </>
);
