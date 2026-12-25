/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// Dark gradients: PNG frames keep the dither that stops them banding.
Config.setVideoImageFormat("png");
Config.setColorSpace("bt709");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

// The film is composited in WebGL2.
Config.setChromiumOpenGlRenderer("angle");

// Give the encoder more bits in the shadows, where this film lives, so its gradients stay smooth.
Config.overrideFfmpegCommand(({ args }) =>
  args.includes("libx264")
    ? [...args.slice(0, -1), "-x264-params", "aq-mode=3:aq-strength=1.1:deblock=-2,-2:psy-rd=1.0,0.15", args[args.length - 1]]
    : args,
);
