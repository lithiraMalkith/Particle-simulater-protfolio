import { clamp, randomFactory, smooth } from './math';

// A small cyan source at the edge spreads into a long, softly dithered gradient.
export function paintSunlight(lights: { layer: HTMLCanvasElement }[]) {
  const width = 1152, height = 720;
  const random = randomFactory(897);

  const [bottom, top] = lights.map(({ layer }) => {
    layer.width = width;
    layer.height = height;
    return layer.getContext('2d')!;
  });
  const image = bottom.createImageData(width, height);
  const data = image.data;
  for (let row = 0; row < height; row++) {
    const y = 1 - (row + .5) / height;
    for (let col = 0; col < width; col++) {
      const x = (col + .5) / width - .5;
      const halo = Math.exp(-Math.sqrt(38 * x * x + 9 * y * y)) * (1 - smooth(y));
      const horizon = Math.exp(-Math.sqrt(60 * x * x + 640 * y * y));
      const core = Math.exp(-Math.sqrt(3600 * x * x + 10000 * y * y));
      const grain = (random() - .5) * 1.4;
      const k = (row * width + col) * 4;
      data[k] = 3 * halo + 4 * horizon + 92 * core + grain;
      data[k + 1] = 38 * halo + 34 * horizon + 134 * core + grain;
      data[k + 2] = 52 * halo + 42 * horizon + 135 * core + grain;
      data[k + 3] = 255 * smooth(clamp((1 - y) * 5));
    }
  }
  bottom.putImageData(image, 0, 0);
  top.translate(width, height);
  top.rotate(Math.PI);
  top.drawImage(bottom.canvas, 0, 0);
}

// Project a trefoil onto the footer. The camera sees a hollow tube of fine particle strands.
export function paintKnot(footer: HTMLElement) {
  const canvas = footer.querySelector<HTMLCanvasElement>('.pf-knot')!;
  const brush = canvas.getContext('2d')!;
  const random = randomFactory(2519);
  const tau = 2 * Math.PI;
  const samples = 1080;
  const rings = [];
  for (let i = 0; i < samples; i++) {
    const t = tau * i / samples;
    const x = Math.sin(t) + 2 * Math.sin(2 * t);
    const y = Math.cos(t) - 2 * Math.cos(2 * t);
    const z = -Math.sin(3 * t);
    const dx = Math.cos(t) + 4 * Math.cos(2 * t);
    const dy = -Math.sin(t) + 4 * Math.sin(2 * t);
    const dz = -3 * Math.cos(3 * t);
    const length = Math.hypot(dx, dy);
    rings.push({ t, x, y, z, nx: -dy / length, ny: dx / length, tilt: dz / Math.hypot(length, dz) });
  }
  brush.translate(593, 530);
  brush.rotate(-.32);
  brush.scale(1.09, 1);
  // The far side is drawn first so crossings stay legible.
  rings.sort((a, b) => a.z - b.z);
  for (const {t, x, y, z, nx, ny, tilt} of rings) {
    const near = .5 + .5 * z;
    const radius = 82 + 14 * Math.sin(t * 4);
    const scale = 111 + 9 * z;
    brush.globalAlpha = .11;
    brush.fillStyle = '#001320';
    brush.beginPath();
    brush.arc(scale * x, scale * y, radius * .9, 0, tau);
    brush.fill();
    for (let j = 0; j < 84; j++) {
      const angle = tau * j / 84 + 4 * t;
      const face = Math.sin(angle);
      const side = Math.cos(angle);
      const r = radius + 7 * Math.sin(6 * angle - 10 * t) + random() * 2;
      const dust = j % 6 === 0 ? random() ** 3 : 0;
      const px = scale * x + r * (nx * side + ny * tilt * face) + dust * (random() - .5) * 280;
      const py = scale * y + r * (ny * side - nx * tilt * face) + dust * (random() - .5) * 280;
      const gleam = (.5 + .5 * Math.sin(3 * angle - 8 * t)) ** 4;
      const light = (.26 + .74 * near) * (.36 + .64 * Math.max(0, face)) * (.45 + .55 * gleam);
      const dot = (j % 11 === 0 ? 2.5 : 1.4) + random() * 1.7;
      brush.globalAlpha = Math.min(1, light * (1 + random()) + dust * random() * .48);
      brush.fillStyle = gleam > .75 || random() < .1 ? '#e3fcff' : near > .38 ? '#27daff' : '#178acc';
      brush.fillRect(px, py, dot, dot);
    }
  }
  brush.resetTransform();
  brush.globalCompositeOperation = 'screen';
  brush.globalAlpha = .7;
  brush.filter = 'blur(12px)';
  brush.drawImage(canvas, 0, 0);
}
