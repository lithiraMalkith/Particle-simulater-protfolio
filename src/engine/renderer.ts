import vertex from './particles.vert.glsl?raw';
import fragment from './particles.frag.glsl?raw';
import type { Geometry } from './geometry';

export type Morph = { index: number; scatter: number; cachePortrait?: boolean };
export type Scene = Geometry & {
  spark: string;
  shard: string;
  logoSlots: Float32Array;
  logoLight: { x: number; y: number; strength: number };
  portraitFrame: { x: number; y: number; phase: number; yaw: number; pitch: number; reveal: number };
  size: { width: number; height: number; centerY: number; zoom: number; ratio: number };
};

function useProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  function compile(type: number, code: string) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'Shader compilation failed');
    return shader;
  }
  const program = gl.createProgram()!;
  const shaders = [compile(gl.VERTEX_SHADER, vertex), compile(gl.FRAGMENT_SHADER, fragment)];
  for (const shader of shaders) gl.attachShader(program, shader);
  gl.transformFeedbackVaryings(program, ['sourcePose'], gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(program);
  for (const shader of shaders) gl.deleteShader(shader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'Program linking failed');
  gl.useProgram(program);
  return program;
}

export function createPointRenderer(gl: WebGL2RenderingContext, scene: Scene) {
  const { targets, count, surface, portraitStyle, scatterField, spark, shard, size, logoSlots, logoLight, portraitFrame } = scene;
  const program = useProgram(gl, vertex, fragment);
  const geometry = gl.createVertexArray();
  gl.bindVertexArray(geometry);

  function upload(location: number, channels: number, data: Float32Array) {
    const buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, channels, gl.FLOAT, false, 0, 0);
    return buffer;
  }

  const portrait = upload(0, 3, targets[0]);
  for (let stage = 1; stage < targets.length; stage++) upload(stage, 3, targets[stage]);
  upload(5, 2, surface);
  upload(6, 4, portraitStyle);
  upload(7, 3, scatterField);

  const uniforms = Object.fromEntries(['viewport', 'scale', 'stage', 'scatterAmount', 'logoLight', 'logoSlots',
    'portraitLight', 'portraitMotion', 'reveal', 'whiteColor', 'accentColor', 'useCapturedPose']
    .map(name => [name, gl.getUniformLocation(program, name)]));
  gl.uniform3fv(uniforms.whiteColor, spark.split(',').map(channel => Number(channel) / 255));
  gl.uniform3fv(uniforms.accentColor, shard.split(',').map(channel => Number(channel) / 255));
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  // The first scattering frame also records the current projected x, y and
  // brightness. Later frames can animate those points like a flat logo.
  const snapshot = navigator.maxTouchPoints > 0 ? gl.createBuffer() : null;
  if (snapshot) {
    gl.bindBuffer(gl.ARRAY_BUFFER, snapshot);
    gl.bufferData(gl.ARRAY_BUFFER, targets[0].byteLength, gl.DYNAMIC_COPY);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }
  let captured = false;
  function bindPortrait(buffer: WebGLBuffer) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
  }

  return ({ index, scatter, cachePortrait }: Morph) => {
    if (captured && !cachePortrait) {
      bindPortrait(portrait);
      captured = false;
    }
    gl.uniform1i(uniforms.useCapturedPose, captured ? 1 : 0);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uniforms.viewport, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform1f(uniforms.scale, size.zoom * size.ratio);
    gl.uniform1i(uniforms.stage, index);
    gl.uniform3fv(uniforms.logoSlots, logoSlots);
    gl.uniform1f(uniforms.scatterAmount, scatter);
    gl.uniform3f(uniforms.logoLight, logoLight.x, logoLight.y, logoLight.strength);
    gl.uniform1f(uniforms.reveal, portraitFrame.reveal);
    gl.uniform2f(uniforms.portraitLight, portraitFrame.x, portraitFrame.y);
    gl.uniform3f(uniforms.portraitMotion, portraitFrame.yaw, portraitFrame.pitch, portraitFrame.phase);
    if (cachePortrait && !captured && snapshot) {
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, snapshot);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.endTransformFeedback();
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
      bindPortrait(snapshot);
      captured = true;
    } else {
      gl.drawArrays(gl.POINTS, 0, count);
    }
  };
}
