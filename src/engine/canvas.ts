import type { Morph, Scene } from './renderer';
import { bell, clamp, smooth } from './math';

export function createCanvasRenderer(ctx: CanvasRenderingContext2D, scene: Scene) {
  const { targets, count, surface, portraitStyle, scatterField, spark, shard, size, logoSlots, logoLight, portraitFrame } = scene;
  const posed = { x: 0, y: 0, light: 0 };

  function posePortrait(i: number, seed: number, grain: number) {
    const x = targets[0][3 * i], y = targets[0][3 * i + 1], depth = targets[0][3 * i + 2];
    const freedom = portraitStyle[4 * i + 2], turn = portraitStyle[4 * i + 3];
    const { yaw, pitch, phase, reveal } = portraitFrame;
    const angle = yaw;
    const tilt = pitch * turn;
    const z = depth * Math.cos(angle) - x * Math.sin(angle);
    const scale = 1 + (z * Math.cos(tilt) + (y + 42) * Math.sin(tilt)) / 1450;
    const shimmer = 4 * phase + 47 * seed;
    const wave = phase * 2 + y * .048 + x * .013;
    let px = (x * Math.cos(angle) + depth * Math.sin(angle)) * scale + freedom * (.69 * Math.sin(wave) + .38 * Math.sin(shimmer));
    let py = ((y + 42) * Math.cos(tilt) - z * Math.sin(tilt) - 42) * scale + freedom * (.69 * Math.cos(wave + x * .043) + .38 * Math.cos(shimmer + grain * 7));
    const beam = Math.exp(-(((portraitFrame.x - px) / 62) ** 2 + ((portraitFrame.y - py) / 69) ** 2));
    let light = surface[2 * i] * (.22 + 1.4 * grain ** 2) * (.79 + .21 * Math.sin(shimmer + 2 * Math.cos(wave))) * (1 + 2.3 * beam);
    const facing = z + surface[2 * i + 1] * Math.sin(angle);
    const visibility = smooth(clamp((facing + 12) / 24));
    light *= freedom < 1 ? 1.55 * visibility : (.09 + visibility) * (1 + 1.25 * Math.exp(-Math.abs(facing) / 17));
    if (reveal < 1) {
      const release = smooth(clamp((reveal - .56 * seed) / .44));
      const theta = seed * Math.PI * 2 - 1.57 + 1.3 * reveal - .7 * release;
      const arc = 4 * release * (1 - release);
      const rx = Math.cos(theta) * 42;
      const ry = Math.sin(theta) * 42;
      px = rx + (px - rx) * release + arc * (Math.sin(grain * 52) * (6 + 27 * grain) - ry * .65);
      py = ry - 23 + (py - ry + 23) * release + arc * (Math.cos(seed * 133) * (6 + 27 * grain) + rx * .65);
      light = (.08 + .34 * smooth(clamp(release / .08))) * (1 - release) + light * release;
    }
    posed.x = px;
    posed.y = py;
    posed.light = Math.min(1, light);
    return posed;
  }

  // Allocate only if this fallback actually handles a portrait swipe.
  let snapshot: Float32Array | undefined;
  let captured = false;
  return ({ index, scatter, cachePortrait = false }: Morph) => {
    if (cachePortrait) snapshot ??= new Float32Array(count * 3);
    else captured = false;
    const phase = portraitFrame.phase;
    const portraitWeight = index === 0 ? 1 - smooth(scatter) : 0;
    const logoWeight = 1 - portraitWeight;
    const points = targets[index];
    const { width, height, centerY, zoom, ratio } = size;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.translate(width / 2, centerY);
    ctx.scale(zoom, zoom);
    // After context loss, sample the existing mesh near the Canvas budget.
    // Odd strides retain the mix of foreground and every-fourth dust point.
    const stride = count > 30000 ? 7 : count > 10000 ? 3 : 1;
    for (let number = 0; number < count; number += stride) {
      const seed = portraitStyle[4 * number], grain = portraitStyle[4 * number + 1];
      const k = number * 3;
      let x, y, light;
      if (index === 0) {
        if (captured && snapshot) {
          x = snapshot[k];
          y = snapshot[k + 1];
          light = snapshot[k + 2];
        } else {
          ({ x, y, light } = posePortrait(number, seed, grain));
          if (cachePortrait && snapshot) {
            snapshot[k] = x;
            snapshot[k + 1] = y;
            snapshot[k + 2] = light;
          }
        }
      } else {
        const slot = (index - 1) * 3;
        x = logoSlots[slot] + points[k] * logoSlots[slot + 2];
        y = logoSlots[slot + 1] + points[k + 1] * logoSlots[slot + 2];
        light = points[k + 2];
      }
      let depthScale = 1;
      const dust = number % 4 === 0;
      if (scatter > 0 || dust) {
        const depth = scatterField[k + 2];
        const delay = .24 * seed;
        const flight = dust ? 1 : smooth(clamp((scatter - delay) / (1 - delay)));
        const perspective = .76 + .45 * depth;
        const u = scatterField[k] * perspective + .045 * Math.sin(phase + seed * 17);
        const v = scatterField[k + 1] * perspective + .045 * Math.cos(phase + grain * 21);
        const dx = u * size.width / (2 * size.zoom) - x;
        const dy = (v + .12) * size.height / (2 * size.zoom) - y;
        const arc = flight * (1 - flight) * (grain - .5) * 1.45;
        x += dx * flight - dy * arc;
        y += dy * flight + dx * arc;
        const fade = smooth(clamp((1.08 - Math.max(Math.abs(u), Math.abs(v))) / .14));
        light += ((.07 + .76 * depth ** 4) * fade - light) * flight;
        depthScale += flight * (depth ** 6 * 1.5 - .22);
      }
      let shine = 0;
      if (logoWeight && light) {
        // The same fine drift and moving highlight as the WebGL pass.
        const wave = 2 * phase + .048 * y + .013 * x;
        const shimmer = 4 * phase + 47 * seed;
        x += logoWeight * (.69 * Math.sin(wave) + .38 * Math.sin(shimmer));
        y += logoWeight * (.69 * Math.cos(wave + x * .043) + .38 * Math.cos(shimmer + grain * 7));
        shine = logoWeight * logoLight.strength * bell((logoLight.x - x) / 53) * bell((logoLight.y - y) / 53);
        const flicker = .8 + .2 * Math.sin(shimmer + 2 * Math.cos(wave));
        light *= 1 + logoWeight * ((.48 + .92 * grain) * flicker - 1);
        light = Math.min(1, light * (1 + 2.5 * shine));
      } else {
        depthScale = 1;
      }
      if (light <= .002) continue;
      const dot = (number % 53 === 0 ? .88 : .34 + (number % 11) * .027) * (1 + .65 * portraitWeight + .28 * logoWeight + .55 * shine) * depthScale;
      ctx.beginPath();
      const tint = grain < .74 - .39 * shine ? shard : spark;
      ctx.fillStyle = `rgba(${tint}, ${Math.min(1, light * (1 + .42 * portraitWeight))})`;
      ctx.arc(x, y, dot, 0, Math.PI * 2);
      ctx.fill();
    }
    captured = cachePortrait;
  };
}
