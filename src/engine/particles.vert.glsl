#version 300 es
  precision highp float;
  precision highp int;
  layout(location=0) in vec3 portrait;
  layout(location=1) in vec3 react;
  layout(location=2) in vec3 tailwind;
  layout(location=3) in vec3 wireframe;
  layout(location=5) in vec2 surface;
  layout(location=6) in vec4 portraitStyle;
  layout(location=7) in vec3 fieldPoint;
  uniform vec2 viewport;
  uniform float scale;
  uniform int stage;
  uniform vec3 logoSlots[3];
  uniform float scatterAmount;
  uniform vec3 logoLight;
  uniform vec2 portraitLight;
  uniform vec4 portraitMotion; // cos(yaw), sin(yaw), phase, pitch
  uniform float reveal;
  uniform float radiusScale;
  out float glow;
  out float cyan;
  out float opacity;
  out float pointRadius;
  out float stampSize;

  vec3 litPortrait() {
    float seed = portraitStyle.x;
    float grain = portraitStyle.y;
    float freedom = portraitStyle.z;
    float head = portraitStyle.w;
    vec2 yaw = portraitMotion.xy;
    float pitch = portraitMotion.w * head;
    float phase = portraitMotion.z;
    vec3 p = portrait - vec3(0.0, -42.0, 0.0);
    p.xz = mat2(yaw.x, -yaw.y, yaw.y, yaw.x) * p.xz;
    float facing = p.z + surface.y * yaw.y;
    float visibility = smoothstep(-12.0, 12.0, facing);
    float rim = 1.0 + 1.25 * exp(-abs(facing) / 17.0);
    p.yz = mat2(cos(pitch), sin(pitch), -sin(pitch), cos(pitch)) * p.yz;
    p.y -= 42.0;
    p.xy *= 1.0 + p.z / 1450.0;
    float wave = phase * 2.0 + p.y * .048 + .013 * p.x;
    float shimmer = phase * 4.0 + seed * 47.0;
    p.xy += freedom * (vec2(sin(wave), cos(wave + p.x * .043)) * .69
        + vec2(sin(shimmer), cos(shimmer + grain * 7.0)) * .38);
    vec2 offset = (portraitLight - p.xy) / vec2(62.0, 69.0);
    float beam = exp(-dot(offset, offset));
    float flicker = .79 + .21 * sin(shimmer + cos(wave) * 2.0);
    float intensity = surface.x * (.22 + 1.4 * grain * grain) * flicker;
    intensity *= freedom < 1.0 ? 1.55 * visibility : (.09 + visibility) * rim;
    intensity *= 1.0 + 2.3 * beam;

    // Each point leaves a different part of the rotating ring, then settles on the surface.
    if (reveal < 1.0) {
      float release = smoothstep(.56 * seed, .44 + .56 * seed, reveal);
      float angle = seed * 6.2831853 - 1.57 + 1.3 * reveal - .7 * release;
      vec2 ring = vec2(cos(angle), sin(angle)) * (42.0 + (grain - .5) * 1.1);
      float arc = 4.0 * release * (1.0 - release);
      vec2 scatter = vec2(sin(grain * 52.0), cos(seed * 133.0)) * (6.0 + 27.0 * grain);
      p.xy = mix(ring - vec2(0.0, 23.0), p.xy, release) + arc * (scatter + vec2(-ring.y, ring.x) * .65);
      intensity = mix(.038 + .34 * smoothstep(.0, .08, release), intensity, release);
    }
    return vec3(p.xy, min(1.0, intensity));
  }

  vec3 pose(int index) {
    if (index == 0) return litPortrait();
    vec3 slot = logoSlots[index - 1];
    vec3 samplePoint = index == 1 ? react : (index == 2 ? tailwind : wireframe);
    return vec3(slot.xy + samplePoint.xy * slot.z, samplePoint.z);
  }

  void main() {
    float seed = portraitStyle.x;
    float grain = portraitStyle.y;
    float flight = smoothstep(.24 * seed, 1.0, scatterAmount);
    if (gl_VertexID % 4 == 0) flight = 1.0;
    // Permanent background particles never need portrait projection or lighting.
    vec3 point = flight == 1.0 ? vec3(0.0) : pose(stage);
    float depth = fieldPoint.z;
    if (flight > 0.0) {
      vec2 drift = vec2(sin(portraitMotion.z + seed * 17.0), cos(portraitMotion.z + grain * 21.0));
      vec2 target = fieldPoint.xy * (.76 + .45 * depth) + .045 * drift;
      vec2 delta = (target + vec2(0.0, .12)) * viewport / (2.0 * scale) - point.xy;
      float arc = flight * (1.0 - flight) * (grain - .5) * 1.45;
      point.xy += flight * delta + arc * vec2(-delta.y, delta.x);
      float fade = 1.0 - smoothstep(.94, 1.08, max(abs(target.x), abs(target.y)));
      point.z = mix(point.z, (.025 + .6 * pow(depth, 9.0)) * fade, flight);
    }
    float portraitWeight = stage == 0 ? 1.0 - flight : 0.0;
    float logoWeight = 1.0 - portraitWeight;
    float shine = 0.0;
    if (logoWeight > 0.0 && point.z > 0.0) {
      float phase = portraitMotion.z;
      float wave = phase * 2.0 + point.y * .048 + point.x * .013;
      float shimmer = phase * 4.0 + portraitStyle.x * 47.0;
      point.xy += logoWeight * (vec2(sin(wave), cos(wave + point.x * .043)) * .69
          + vec2(sin(shimmer), cos(shimmer + grain * 7.0)) * .38);
      vec2 offset = (logoLight.xy - point.xy) / 53.0;
      shine = logoWeight * logoLight.z * exp(-dot(offset, offset));
      float flicker = .8 + .2 * sin(shimmer + 2.0 * cos(wave));
      point.z *= mix(1.0, (.48 + .92 * grain) * flicker, logoWeight);
      point.z = min(1.0, point.z * (1.0 + 2.5 * shine));
    }

    int id = gl_VertexID;
    float portraitRadius = .23 + .28 * grain + (id % 31 == 0 ? .26 : .0);
    float core = max(.48, scale * portraitRadius) * (.84 + .27 * point.z);
    float logoRadius = max(.42, scale * (.235 + .24 * grain + (id % 37 == 0 ? .26 : .0)));
    float dotRadius = mix(core, logoRadius * (1.0 + .52 * shine), logoWeight);
    dotRadius *= 1.0 + flight * (1.55 * pow(depth, 12.0) - .18);
    glow = smoothstep(.27, .94, point.z) + 1.25 * shine;
    cyan = mix(.98, .02, smoothstep(.54, .91, grain));
    if (surface.x > 1.0) cyan *= 1.0 - .65 * portraitWeight;
    cyan *= 1.0 - .73 * shine;
    pointRadius = dotRadius * radiusScale;
    stampSize = dotRadius * (2.0 + 4.0 * glow) + 1.2;
    opacity = point.z;
    vec2 clip = vec2(point.x, -point.y) * (2.0 * scale / viewport) + vec2(0.0, .12);
    gl_Position = vec4(opacity > .002 ? clip : vec2(4.0), 0.0, 1.0);
    gl_PointSize = stampSize;
  }
