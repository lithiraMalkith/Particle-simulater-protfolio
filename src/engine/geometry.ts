import { buildPortrait, type PortraitPoint } from './portrait';
import { randomFactory } from './math';

type Point = { x: number; y: number; light: number };
export type Geometry = ReturnType<typeof buildGeometry>;

export function buildGeometry(count: number) {
  function sample(draw: (brush: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D) => void, seed: number, density = .3) {
    const mask = typeof document === 'undefined'
      ? new OffscreenCanvas(400, 400)
      : Object.assign(document.createElement('canvas'), { width: 400, height: 400 });
    const brush = mask.getContext('2d', { willReadFrequently: true })!;
    brush.fillStyle = brush.strokeStyle = '#fff';
    draw(brush);
    const { data } = brush.getImageData(0, 0, 400, 400);
    const random = randomFactory(seed);
    const points: Point[] = [];
    const alpha = (column: number, row: number) => data[(row * 400 + column) * 4 + 3];
    while (points.length < count) {
      const x = 10 + Math.floor(random() * 380);
      const y = 10 + Math.floor(random() * 380);
      if (alpha(x, y) < 150) continue;
      const left = alpha(x - 5, y);
      const right = alpha(x + 5, y);
      const top = alpha(x, y - 5);
      const bottom = alpha(x, y + 5);
      const edge = !left || !right || !top || !bottom;
      if (!edge && random() < .62) continue;
      // Feather a few points past the edge, keeping the center of each stroke sharp.
      const feather = random() < .10;
      const scatter = feather ? 12 : 1.5;
      const light = edge ? .6 + random() * .4 : .27 + random() * .54;
      points.push({
        x: x - 200 + (random() - .5) * scatter, y: y - 200 + (random() - .5) * scatter,
        light: random() < density ? light * (feather ? .55 : 1) : 0,
      });
    }
    return points;
  }

  const waves = new Path2D('M8 119 C26 45 69 11 137 11 C192 11 219 41 247 70 C266 90 284 107 309 109 C337 112 363 96 385 65 C367 139 324 173 256 173 C201 173 174 143 146 114 C127 94 109 77 84 75 C56 72 30 88 8 119 Z');
  const cloud: [PortraitPoint[], Point[], Point[], Point[]] = [
    buildPortrait(count),
    sample(brush => {
      brush.lineWidth = 9;
      for (const angle of [0, Math.PI / 3, -Math.PI / 3]) {
        brush.beginPath();
        brush.ellipse(200, 200, 139, 51, angle, 0, Math.PI * 2);
        brush.stroke();
      }
      brush.beginPath();
      brush.arc(200, 200, 18, 0, Math.PI * 2);
      brush.fill();
    }, 1917),
    sample(brush => {
      brush.translate(64, 100);
      brush.scale(.59, .59);
      brush.fill(waves);
      brush.translate(75, 158);
      brush.fill(waves);
    }, 3395, .4),
    sample(brush => {
      brush.lineWidth = 7;
      brush.lineJoin = 'round';
      brush.stroke(new Path2D('M72 88 L335 129 L168 325 Z M72 88 L205 108 L119 207 Z M205 108 L253 225 L119 207 Z M205 108 L335 129 L253 225 Z M119 207 L253 225 L168 325 Z M119 207 L164 156 L184 213 Z M205 108 L164 156 L229 164 Z M184 213 L253 225 L207 272 Z'));
    }, 7163),
  ];
  for (const points of cloud) points.sort((a, b) => Math.floor(a.x / 13) - Math.floor(b.x / 13) || a.y - b.y);

  // Stable destinations keep the two halves continuous, even when reversing mid-flight.
  const randomField = randomFactory(2681);
  const scatterField = new Float32Array(count * 3);
  for (let i = 0; i < scatterField.length; i += 3) {
    scatterField[i] = randomField() * 2 - 1;
    scatterField[i + 1] = randomField() * 2 - 1;
    scatterField[i + 2] = randomField();
  }

  // Use the GPU attribute layout for both renderers. The worker transfers the
  // backing buffers instead of cloning four arrays of individual point objects.
  const targets = cloud.map((points, stage) => {
    const data = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      data[i * 3] = points[i].x;
      data[i * 3 + 1] = points[i].y;
      data[i * 3 + 2] = stage === 0 ? cloud[0][i].depth : points[i].light;
    }
    return data;
  });
  const surface = new Float32Array(count * 2);
  const portraitStyle = new Float32Array(count * 4);
  cloud[0].forEach((point, i) => {
    surface[i * 2] = point.light;
    surface[i * 2 + 1] = point.center;
    portraitStyle[i * 4] = point.seed;
    portraitStyle[i * 4 + 1] = point.grain;
    portraitStyle[i * 4 + 2] = point.freedom;
    portraitStyle[i * 4 + 3] = point.turn;
  });
  return { count, targets, surface, portraitStyle, scatterField };
}
