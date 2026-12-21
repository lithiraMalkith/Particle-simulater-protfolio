import vertex from './particles.vert.glsl?raw';
import fragment from './particles.frag.glsl?raw';
import type { Geometry } from './geometry';

export type Morph = { index: number; scatter: number };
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
  gl.linkProgram(program);
  for (const shader of shaders) gl.deleteShader(shader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'Program linking failed');
  gl.useProgram(program);
  return program;
}

export function createPointRenderer(gl: WebGL2RenderingContext, scene: Scene) {
  const { cloud, scatterField, spark, shard, size, logoSlots, logoLight, portraitFrame } = scene;
  const count = cloud[0].length;
  const program = useProgram(gl, vertex, fragment);
  const geometry = gl.createVertexArray();
  gl.bindVertexArray(geometry);

  function upload(location: number, channels: number, data: Float32Array) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, channels, gl.FLOAT, false, 0, 0);
  }

  cloud.forEach((points, stage) => {
    const data = new Float32Array(count * 3);
    points.forEach(({ x, y, light }, index) => {
      data.set([x, y, stage === 0 ? cloud[0][index].depth : light], index * 3);
    });
    upload(stage, 3, data);
  });
  const surface = new Float32Array(count * 2);
  const portraitStyle = new Float32Array(count * 4);
  cloud[0].forEach(({ seed, grain, freedom, turn, light, center }, index) => {
    surface.set([light, center], index * 2);
    portraitStyle.set([seed, grain, freedom, turn], index * 4);
  });
  upload(5, 2, surface);
  upload(6, 4, portraitStyle);
  upload(7, 3, scatterField);

  const uniforms = Object.fromEntries(['viewport', 'scale', 'stage', 'scatterAmount', 'logoLight', 'logoSlots',
    'portraitLight', 'portraitMotion', 'reveal', 'whiteColor', 'accentColor']
    .map(name => [name, gl.getUniformLocation(program, name)]));
  gl.uniform3fv(uniforms.whiteColor, spark.split(',').map(channel => Number(channel) / 255));
  gl.uniform3fv(uniforms.accentColor, shard.split(',').map(channel => Number(channel) / 255));
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  return ({ index, scatter }: Morph) => {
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
    gl.drawArrays(gl.POINTS, 0, count);
  };
}
