/**
 * The WebGL2 compositor. Every frame is the average of many exposures spread over the shutter and the lens at once, so motion blur and depth of field are real.
 *
 * Origin: src/feel-every-beat-v2/engine/compositor.ts
 * Extraction: parametrised: frame size, bloom levels and exposure constants come from EngineConfig
 */
import { type Camera, makeView } from "../camera/view";
import { ENGINE, type EngineConfig } from "../configuration/engine";
import type { RGB } from "../utilities/color";
import type { Atlas } from "./atlas";
import { DrawList, FLOATS, LINE_FLOATS } from "./drawlist";
import { makeShaders } from "./shaders";

/** Everything that lights the frame but is not interface. Positions are in frame units: x -1.78..1.78, y -1..1. */
export type Room = {
  /** Neutral light from above. */
  top: RGB; topA: number; topShape: readonly [x: number, y: number, w: number, h: number];
  /** A long, faint reflection that follows the camera. */
  env: RGB; envA: number; envShape: readonly [x: number, y: number, w: number, h: number]; envTurn: number;
  /** Temporary light thrown by whatever is active. */
  pool: RGB; poolA: number; poolShape: readonly [number, number, number, number];
  bloom: number; fade: number;
};
export type Lights = {
  key: readonly [x: number, y: number, radius: number, gain: number];
  a: readonly [number, number, number, number]; aCol: RGB;
  b: readonly [number, number, number, number]; bCol: RGB;
  /** The soft box the interface mirrors: direction and size, in view-direction units. */
  box: readonly [x: number, y: number, w: number, h: number]; boxCol: RGB;
};
export type Scene = {
  camera: (t: number) => Camera;
  lights: (t: number) => Lights;
  room: (t: number) => Room;
  draw: (d: DrawList, t: number) => void;
};

type Target = { fb: WebGLFramebuffer; tex: WebGLTexture[]; w: number; h: number };

export class Compositor {
  private gl: WebGL2RenderingContext;
  private prog: Record<string, WebGLProgram> = {};
  private loc = new Map<string, WebGLUniformLocation | null>();
  private list: DrawList;
  private scene: Target;
  private accum: Target;
  private down: Target[] = [];
  private up: Target[] = [];
  private qBuf: WebGLBuffer;
  private lBuf: WebGLBuffer;
  private qVao: WebGLVertexArrayObject;
  private lVao: WebGLVertexArrayObject;
  private none: WebGLVertexArrayObject;
  private glyphTex: WebGLTexture;
  private coverTex: WebGLTexture;

  constructor(canvas: HTMLCanvasElement, atlas: Atlas, private config: EngineConfig = ENGINE) {
    const S = makeShaders(config);
    const { width: W, height: H } = config.frame;
    const LEVELS = config.bloom.length;
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 is needed");
    if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("Float render targets are needed");
    gl.getExtension("OES_texture_float_linear");
    gl.getExtension("EXT_float_blend");
    this.gl = gl;
    this.list = new DrawList(atlas);
    this.program("quad", S.QUAD_VS, S.QUAD_FS);
    this.program("line", S.LINE_VS, S.LINE_FS);
    this.program("add", S.FULL_VS, S.ADD_FS);
    this.program("down", S.FULL_VS, S.DOWN_FS);
    this.program("up", S.FULL_VS, S.UP_FS);
    this.program("final", S.FULL_VS, S.FINAL_FS);
    this.scene = this.target(W, H, 2);
    this.accum = this.target(W, H, 2);
    for (let i = 0; i < LEVELS; i++) {
      const w = Math.max(2, W >> (i + 1));
      const h = Math.max(2, H >> (i + 1));
      this.down.push(this.target(w, h, 1));
      this.up.push(this.target(w, h, 1));
    }
    this.glyphTex = this.image(atlas.glyph, gl.R8, gl.RED);
    this.coverTex = this.image(atlas.cover, gl.SRGB8_ALPHA8, gl.RGBA);

    this.none = gl.createVertexArray()!;
    this.qVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.qVao);
    const corners = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.qBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.qBuf);
    for (let i = 0; i < 12; i++) {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribDivisor(i + 1, 1);
    }
    this.lVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.lVao);
    this.lBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lBuf);
    for (let i = 0; i < 5; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, LINE_FLOATS * 4, i * 16);
    }
    gl.bindVertexArray(null);
  }

  private program(name: string, vs: string, fs: string) {
    const gl = this.gl;
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(s)}`);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(p)}`);
    this.prog[name] = p;
  }
  private u(name: string, key: string) {
    const k = `${name}.${key}`;
    if (!this.loc.has(k)) this.loc.set(k, this.gl.getUniformLocation(this.prog[name], key));
    return this.loc.get(k)!;
  }
  private target(w: number, h: number, n: number): Target {
    const gl = this.gl;
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const tex = Array.from({ length: n }, (_, i) => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
      return t;
    });
    gl.drawBuffers(tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    return { fb, tex, w, h };
  }
  private image(src: HTMLCanvasElement | HTMLImageElement, internal: number, format: number) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, format, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension("EXT_texture_filter_anisotropic");
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 16);
    return t;
  }
  private bind(unit: number, tex: WebGLTexture) {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(this.gl.TEXTURE_2D, tex);
  }
  private full(name: string, to: Target | null) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null);
    gl.viewport(0, 0, to ? to.w : this.config.frame.width, to ? to.h : this.config.frame.height);
    gl.useProgram(this.prog[name]);
    gl.bindVertexArray(this.none);
  }

  /** Fast camera moves get more exposures, so a streak is always continuous. */
  private exposures(scene: Scene, t: number, open: number, quality: number) {
    const { adaptiveFrom, most, perPixel } = this.config.exposure;
    const frame = this.config.frame;
    if (quality < adaptiveFrom) return quality;
    const a = makeView(scene.camera(Math.max(0, t - open / 2)), frame);
    const cam = scene.camera(t);
    const b = makeView(scene.camera(t + open / 2), frame);
    let far = 0;
    for (const [x, y] of [[0, 0], [-380, -200], [380, 200], [-380, 200], [380, -200]]) {
      const p = a.project([cam.fx + x, cam.fy + y, 0]);
      const q = b.project([cam.fx + x, cam.fy + y, 0]);
      if (p.d > 60 && q.d > 60) far = Math.max(far, Math.hypot(p.x - q.x, p.y - q.y));
    }
    return Math.round(Math.min(quality * most, Math.max(quality, far * perPixel)));
  }

  /** shutter is in frames. samples exposures are spread over the shutter and the lens at the same time. */
  render(scene: Scene, frame: number, fps: number, quality: number, shutter: number) {
    const samples = this.exposures(scene, frame / fps, shutter / fps, quality);
    const { frame: size, bloom: BLOOM } = this.config;
    const { width: W, height: H, focal: FOCAL } = size;
    const LEVELS = BLOOM.length;
    const gl = this.gl;
    const { list } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.accum.fb);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const near = 10;
    const far = 40000;
    const mid = frame / fps;
    for (let i = 0; i < samples; i++) {
      // A shutter that opens and closes gradually, so streaks feather out instead of ending in hard copies.
      const u = ((i + 0.5) / samples) * 2 - 1;
      const t = Math.max(0, mid + (Math.sign(u) * (1 - Math.sqrt(1 - Math.abs(u))) * this.config.exposure.shutterShape * shutter) / fps);
      const cam = scene.camera(t);
      const { view, focus, eye } = makeView(cam, size);
      const L = scene.lights(t);
      // Lens positions are decorrelated from time, denser in the middle: a soft, creamy falloff.
      const q = samples === 1 ? 0 : (0.5 + i * 0.7548776662) % 1;
      const turn = ((0.5 + i * 0.5698402909) % 1) * Math.PI * 2;
      const rr = samples === 1 ? 0 : Math.sqrt(q) * (0.55 + 0.45 * q);
      const lx = Math.cos(turn) * rr;
      const ly = Math.sin(turn) * rr;
      const A = Math.max(0.01, cam.lens);
      const ax = ((((i * 0.4142135624) % 1) - 0.5) * 2) / W;
      const ay = ((((i * 0.7320508076) % 1) - 0.5) * 2) / H;

      list.reset();
      scene.draw(list, t);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.scene.fb);
      gl.viewport(0, 0, W, H);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const set = (p: string) => {
        gl.useProgram(this.prog[p]);
        gl.uniformMatrix4fv(this.u(p, "uView"), false, view);
        gl.uniform4f(this.u(p, "uProj"), FOCAL / (W / 2), FOCAL / (H / 2), -(far + near) / (far - near), (-2 * far * near) / (far - near));
        gl.uniform3f(this.u(p, "uLens"), lx * A, ly * A, focus);
        gl.uniform2f(this.u(p, "uJit"), A, cam.edge);
        gl.uniform2f(this.u(p, "uAA"), ax, ay);
        gl.uniform1f(this.u(p, "uSoftK"), samples === 1 ? 0.6 : 1.5 / Math.sqrt(samples));
      };
      set("quad");
      this.bind(0, this.glyphTex);
      this.bind(1, this.coverTex);
      gl.uniform1i(this.u("quad", "uGlyph"), 0);
      gl.uniform1i(this.u("quad", "uCover"), 1);
      gl.uniform4f(this.u("quad", "uKey"), ...L.key);
      gl.uniform3f(this.u("quad", "uEye"), ...eye);
      gl.uniform4f(this.u("quad", "uBox"), ...L.box);
      gl.uniform4f(this.u("quad", "uBoxCol"), ...L.boxCol, 1);
      gl.uniform4f(this.u("quad", "uLightA"), ...L.a);
      gl.uniform4f(this.u("quad", "uLightACol"), ...L.aCol, 1);
      gl.uniform4f(this.u("quad", "uLightB"), ...L.b);
      gl.uniform4f(this.u("quad", "uLightBCol"), ...L.bCol, 1);
      set("line");
      gl.bindBuffer(gl.ARRAY_BUFFER, this.qBuf);
      gl.bufferData(gl.ARRAY_BUFFER, list.quads.subarray(0, list.nq * FLOATS), gl.STREAM_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.lBuf);
      gl.bufferData(gl.ARRAY_BUFFER, list.lines.subarray(0, list.nl * LINE_FLOATS), gl.STREAM_DRAW);
      for (const op of list.ops) {
        if (op.kind === "q") {
          gl.useProgram(this.prog.quad);
          gl.bindVertexArray(this.qVao);
          gl.bindBuffer(gl.ARRAY_BUFFER, this.qBuf);
          for (let k = 0; k < 12; k++) gl.vertexAttribPointer(k + 1, 4, gl.FLOAT, false, FLOATS * 4, op.start * FLOATS * 4 + k * 16);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, op.count);
        } else {
          gl.useProgram(this.prog.line);
          gl.bindVertexArray(this.lVao);
          gl.drawArrays(gl.TRIANGLE_STRIP, op.start, op.count);
        }
      }
      gl.blendFunc(gl.ONE, gl.ONE);
      this.full("add", this.accum);
      this.bind(0, this.scene.tex[0]);
      this.bind(1, this.scene.tex[1]);
      gl.uniform1i(this.u("add", "a"), 0);
      gl.uniform1i(this.u("add", "b"), 1);
      gl.uniform1f(this.u("add", "w"), 1 / samples);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);

    for (let i = 0; i < LEVELS; i++) {
      const src = i === 0 ? this.accum.tex[1] : this.down[i - 1].tex[0];
      this.full("down", this.down[i]);
      this.bind(0, src);
      this.bind(1, this.accum.tex[0]);
      gl.uniform1i(this.u("down", "a"), 0);
      gl.uniform1i(this.u("down", "b"), 1);
      gl.uniform1f(this.u("down", "first"), i === 0 ? 1 : 0);
      const w = i === 0 ? W : this.down[i - 1].w;
      const h = i === 0 ? H : this.down[i - 1].h;
      gl.uniform2f(this.u("down", "px"), 1 / w, 1 / h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    for (let i = LEVELS - 1; i >= 0; i--) {
      const lower = i === LEVELS - 1 ? this.down[i] : this.up[i + 1];
      this.full("up", this.up[i]);
      this.bind(0, lower.tex[0]);
      this.bind(1, this.down[i].tex[0]);
      gl.uniform1i(this.u("up", "a"), 0);
      gl.uniform1i(this.u("up", "b"), 1);
      gl.uniform2f(this.u("up", "px"), 1 / lower.w, 1 / lower.h);
      gl.uniform1f(this.u("up", "k"), i === LEVELS - 1 ? 0 : 1);
      gl.uniform1f(this.u("up", "own"), BLOOM[i]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const R = scene.room(mid);
    this.full("final", null);
    this.bind(0, this.accum.tex[0]);
    this.bind(1, this.up[0].tex[0]);
    const f = (k: string) => this.u("final", k);
    gl.uniform1i(f("uC"), 0);
    gl.uniform1i(f("uB"), 1);
    gl.uniform4f(f("uTop"), ...R.top, R.topA);
    gl.uniform4f(f("uTopShape"), ...R.topShape);
    gl.uniform4f(f("uEnv"), ...R.env, R.envA);
    gl.uniform4f(f("uEnvShape"), ...R.envShape);
    gl.uniform1f(f("uEnvTurn"), R.envTurn);
    gl.uniform4f(f("uPool"), ...R.pool, R.poolA);
    gl.uniform4f(f("uPoolShape"), ...R.poolShape);
    gl.uniform1f(f("uT"), mid);
    gl.uniform1f(f("uFade"), R.fade);
    gl.uniform1f(f("uBloom"), R.bloom);
    gl.uniform1f(f("uSeed"), (frame * 0.618034) % 1 * 100);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }
}
