/**
 * Five kinds of light, each with its own place, reach and timing:
 * 1. a neutral box overhead  2. a long reflection that follows the camera  3. light from active elements
 * 4. short pulses of the accent  5. the edge light surfaces catch from all of them (that one is in the shader, mode 0)
 *
 * Origin: src/feel-every-beat-v2/scenes/room.ts, src/music-first/{premium,emotional}/film.ts
 * Extraction: the relations were lifted out of the scenes; the keyframed amounts stay with each film (see design-tokens/scenes)
 */
import type { Camera } from "../camera/view";
import { ease, E } from "../animation/curves";
import { hit } from "../animation/springs";
import type { Lights, Room } from "../compositing/compositor";
import { hex, mul, type RGB } from "../utilities/color";
import { clamp, lerp, smooth, type V3 } from "../utilities/math";

/** The key slides a little against the camera, so surfaces never look painted. radius 560 to 900 and gain 0.5 to 1.15 were used. */
export const followingKey = (c: Camera, radius: number, gain: number, toward = 0, follow = 0.4): Lights["key"] => [lerp(c.fx, toward, follow) - 60, c.fy + 120, radius, gain];
/** The soft box surfaces mirror. x between -0.62 and 0.2 moved it across the shots. */
export const softBox = (x: number): Lights["box"] => [x, 0.92, 0.5, 0.3];
export const SOFT_BOX_COLOR: RGB = mul(hex("#D9DCE0"), 0.085);
/** A lamp a little in front of what it belongs to. reach: world units at which it has fallen to an eighth. */
export const lamp = (p: V3 | readonly [number, number], reach: number, lift = 34): Lights["a"] => [p[0], p[1], lift, reach];
/** How bright a pressed control is: up in 50 ms, most of it gone after tail seconds, a quarter stays. */
export const pressLight = (t: number, press: number, tail = 0.16) => smooth(press - 0.03, press + 0.02, t) * (0.25 + 0.75 * hit(t, press, tail));
/** Dark apart from what the frame itself lights. */
export const darkLights = (c: Camera): Lights => ({ key: followingKey(c, 820, 1), a: [0, 0, 26, 118], aCol: [0, 0, 0], b: [0, 0, 34, 84], bCol: [0, 0, 0], box: softBox(0.1), boxCol: SOFT_BOX_COLOR });

/** The faint reflection that turns and slides against the camera. */
export const travellingReflection = (c: Camera): Pick<Room, "envShape" | "envTurn"> => ({
  envShape: [0.75 - c.yaw * 0.032 + ((c.x % 1400) / 1400 - 0.5) * 0.5, -0.5 + c.pitch * 0.012, 0.72, 1.7],
  envTurn: -0.85 + c.yaw * 0.006,
});
/** What a moving light throws on the dark around it: follows it, dims as it climbs, brightens with speed. at: frame units, speed: px per second. */
export const flightPool = (at: readonly [number, number], speed: number, amount: number): Pick<Room, "poolA" | "poolShape"> => {
  const quick = clamp(speed / 4200);
  return { poolA: amount * (0.022 + 0.04 * quick) * (0.45 + 0.55 * clamp(0.5 - at[1] * 0.5)), poolShape: [at[0], -1.12, 0.5 + 0.35 * quick, 0.3] };
};
/** A neutral starting room. Give top, env and pool their own keyframes; one mood for a whole film looks flat. */
export const darkRoom = (c: Camera, t: number, fadeOut?: readonly [number, number]): Room => ({
  top: hex("#5B5E63"), topA: 0.16, topShape: [0.1, 1.4, 1.1, 0.7],
  env: hex("#8E9298"), envA: 0.012, ...travellingReflection(c),
  pool: [0, 0, 0], poolA: 0, poolShape: [0, 0, 1, 1],
  bloom: 1, fade: fadeOut ? 1 - ease(t, fadeOut[0], fadeOut[1], E.inOut) : 1,
});
