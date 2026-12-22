#version 300 es
  precision highp float;
  precision highp int;
  in float glow;
  in float cyan;
  in float opacity;
  in float pointRadius;
  in float stampSize;
  uniform vec3 whiteColor;
  uniform vec3 accentColor;
  out vec4 color;
  void main() {
    vec2 coordinate = gl_PointCoord - .5;
    float distancePx = length(coordinate) * stampSize;
    float sharpEdge = 1.0 - smoothstep(max(0.0, pointRadius - .42), pointRadius + .42, distancePx);
    float coverage = min(1.0, pointRadius * 2.2);
    float relative = distancePx / max(.45, pointRadius);
    float halo = .18 * glow * exp(-.54 * relative * relative);
    vec4 dotColor = vec4(mix(whiteColor, accentColor, cyan), min(1.0, sharpEdge * coverage + halo) * opacity);
    color = dotColor;
  }
