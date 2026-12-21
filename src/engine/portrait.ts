import { bell, clamp, randomFactory, smooth } from './math';

export type PortraitPoint = {
  x: number; y: number; depth: number; center: number; light: number;
  freedom: number; turn: number; grain: number; seed: number;
};

// Each section gives height, half-width, front, back and the depth of the widest point.
// The front photo sets the widths. The profile sets the forehead, jaw and rear silhouette.
const headSections = [
  [-158,  4,   6,  -9,   0], [-149, 40,  43, -53,  -5],
  [-134, 52,  59, -71,  -6], [-113, 57,  70, -79,  -5],
  [ -96, 57,  72, -82,  -4], [ -77, 57,  73, -81,  -3],
  [ -58, 56,  73, -76,  -3], [ -42, 54,  72, -68,   0],
  [ -27, 51,  70, -60,   5], [ -14, 47,  68, -41,  14],
  [  -3, 40,  65, -11,  24], [   7, 30,  61,  14,  36],
  [  14, 18,  57,  33,  45], [  18,  3,  51,  48,  49],
];
const torsoSections = [
  [ 14, 48,  42,  -60, -10], [ 32, 49,  44, -61, -9],
  [ 43, 60,  50,  -69,  -8], [ 56, 94,  59, -78, -7],
  [ 72,139,  71,  -86,  -5], [ 87,165,  82, -93, -3],
  [109,178,  93, -100,  -2], [145,184, 102,-104,  0],
  [181,188, 106, -106,   0],
];

function sectionAt(rows: number[][], y: number) {
  let i = 0;
  while (i < rows.length - 2 && y > rows[i + 1][0]) i++;
  const a = rows[Math.max(0, i - 1)];
  const b = rows[i];
  const c = rows[i + 1];
  const d = rows[Math.min(rows.length - 1, i + 2)];
  const span = c[0] - b[0];
  const t = clamp((y - b[0]) / span);
  function interpolate(k: number) {
    const slopeIn = (c[k] - a[k]) * span / (c[0] - a[0]);
    const slopeOut = (d[k] - b[k]) * span / (d[0] - b[0]);
    return b[k] + smooth(t) * (c[k] - b[k]) + t * (1 - t) * ((1 - t) * slopeIn - t * slopeOut);
  }
  return { width: interpolate(1), front: interpolate(2), back: interpolate(3), center: interpolate(4) };
}

export function buildPortrait(count: number) {
  const random = randomFactory(4312);
  const points: PortraitPoint[] = [];
  const spread = () => random() + random() + random() - 1.5;
  const until = (fraction: number) => Math.round(fraction * count);

  // Model coordinates are across the face, down the face and toward the viewer.
  function add(u: number, y: number, forward: number, light: number, scatter: number, freedom = .32, center = 0) {
    points.push({
      x: -forward + scatter * spread(), y: y + scatter * spread(),
      depth: u + scatter * spread(), center: -center, light, freedom,
      turn: 1 - smooth(clamp((y - 5) / 50)), grain: random(), seed: random(),
    });
  }

  // The rolled collar sits outside the neck and dips over the chest.
  const collarTop = (angle: number) => 4 + 17 * Math.cos(angle) + 1.6 * Math.sin(3 * angle + .4);
  while (points.length < until(.02)) {
    const angle = random() * 2 * Math.PI;
    const y = -32 + random() * 59;
    if (y > collarTop(angle) + 3) continue;
    add(42 * Math.sin(angle), y, -10 + 45 * Math.cos(angle), .34, 1.3, 1, -10);
  }
  while (points.length < until(.106)) {
    const angle = random() * 2 * Math.PI;
    const cosine = Math.cos(angle);
    const edge = random() < .30;
    const t = edge ? Math.round(random()) : random();
    const rib = Math.cos(angle * 66 + .6 * Math.sin(4 * t + angle));
    const roll = 2.5 * Math.sin(Math.PI * t) + 1.5 * Math.cos(2 * angle + .7);
    const radius = 52 + roll + 2 * t + rib * .8;
    const y = collarTop(angle) + 31 * t + 1.8 * Math.sin(2 * angle) * t;
    const light = edge ? .95 : .46 + .29 * rib;
    add(radius * Math.sin(angle), y, -8 + (radius + 3) * cosine, light, 1.1, .57, -8);
  }

  // Shape the fabric and the raised cables together, keeping the collar fixed.
  function addKnit(across: number, y: number, forward: number, light: number, scatter: number, freedom: number, center: number) {
    const shoulder = smooth(clamp((y - 43) / 45));
    const length = clamp((y - 72) / (181 - 72));
    const drop = y + 39 * length * length;
    const dissolve = smooth(clamp((drop - 166) / 54));
    const loose = dissolve * dissolve;
    add(across * (1 + .06 * shoulder), drop + 16 * loose, forward, light * (1 - .7 * loose),
      scatter + 46 * loose, freedom + 5 * loose, center);
  }

  // Let the knit hang from the shoulders with broad folds and room through the chest.
  while (points.length < until(.29)) {
    const y = 14 + 167 * random();
    const { width, front, back, center } = sectionAt(torsoSections, y);
    if (random() * 186 > width) continue;
    const angle = random() * 2 * Math.PI;
    const cosine = Math.cos(angle);
    if (y < collarTop(angle) + 27) continue;
    const across = width * Math.sin(angle);
    const drape = smooth(clamp((y - 48) / 57));
    const fold = Math.sin(11 * angle + .036 * y) + .54 * Math.sin(18 * angle - .019 * y);
    const fabric = across + 2.3 * fold * drape;
    // Paired strands cross along each raised cable between narrow, straight ribs.
    const column = Math.round(fabric / 23);
    const offset = Math.abs(fabric - column * 23);
    const twist = 4.4 * Math.abs(Math.sin(y * .128 + column * .87));
    const cable = bell((offset - twist) / 1.65);
    const rib = bell((offset - 9) / 1.1);
    const texture = cable + .53 * rib;
    const radius = (cosine > 0 ? front - center : center - back) + 3.7 * fold * drape + 2 * texture;
    const light = .39 + .10 * fold + .46 * texture;
    addKnit(across, y, center + cosine * radius, light, 1.15, 1, center);
  }

  // Wind two strands over and under each other down the front of the sweater.
  while (points.length < until(.361)) {
    const column = Math.floor(random() * 13) - 6;
    const y = 48 + 133 * random();
    const { width, center, front } = sectionAt(torsoSections, y);
    const twist = y * .128 + column * .87 + (random() < .5 ? 0 : Math.PI);
    const across = column * 23 + 4.4 * Math.sin(twist);
    if (Math.abs(across) > width * .94) continue;
    const cosine = Math.sqrt(1 - (across / width) ** 2);
    const over = Math.cos(twist);
    const forward = center + cosine * (front - center + 2.4 + 2 * over);
    addKnit(across, y, forward, .69 + .22 * over, 1.55, .62, center);
  }

  while (points.length < until(.67)) {
    const y = -155 + random() * 173;
    const section = sectionAt(headSections, y);
    if (random() * 58 > section.width) continue;
    const angle = Math.PI * 2 * random();
    // Taper below the cheekbones, then turn inward at the jaw corners.
    // Shape the sampled points so the hair and glasses keep their exact distribution.
    const jaw = smooth(clamp((y + 50) / 34));
    const chin = smooth(clamp((y + 15) / 24));
    const u = section.width * (1 - .065 * jaw - .19 * chin) * Math.sin(angle);
    const cosine = Math.cos(angle);
    const radius = cosine > 0 ? section.front - section.center : section.center - section.back;
    const center = section.center + 5 * chin;
    const forward = center + radius * cosine * (1 + .16 * jaw * (1 - cosine * cosine));
    // The short hair follows a low arc from the temples around to the nape.
    const fadeLine = -87 + 48 * smooth(clamp(-cosine)) - 36 * Math.max(0, cosine);
    const fade = smooth(clamp((fadeLine - y + 5) / 24));
    const temple = 1 - smooth(clamp((cosine - .16) / .5));
    const taper = temple * bell((y - fadeLine) / 9);
    const jawEdge = jaw * bell(cosine / .34);
    const light = .41 + .4 * fade + .46 * jawEdge;
    add(u, y, forward, light * (1 - .67 * taper), .85, 1, center);
  }

  // Follow the scalp with overlapping waves and a low drop fade.
  const hairStart = points.length;
  const hairCount = until(.868) - hairStart;
  const locks = 102;
  for (let lock = 0; lock < locks; lock++) {
    const azimuth = lock * 2.399963;
    const front = Math.cos(azimuth);
    const fringe = Math.max(0, front);
    const drop = Math.max(0, -front);
    const base = -104 - 11 * fringe + 42 * smooth(drop) + 5 * Math.sin(azimuth * 7) + spread() * 5;
    const lift = 5 * random() + 3 * Math.sin(azimuth * 4);
    const wave = 2 * Math.PI * random();
    const length = .45 + .63 * random();
    const samples = Math.floor((lock + 1) * hairCount / locks) - Math.floor(lock * hairCount / locks);
    for (let j = 0; j < samples; j++) {
      const t = (j + random()) / samples;
      const bend = Math.sin(Math.PI * t);
      const a = azimuth + .24 * Math.sin(4.5 * t + wave) * bend + .18 * t;
      const rise = Math.sin(t * Math.PI * .5 * length);
      const y = base + (-170 - lift - base) * rise + (4 + 3 * fringe) * Math.sin(8 * t + wave) * bend;
      const section = sectionAt(headSections, Math.max(-157, y + 20 * rise));
      const volume = (2 + 8 * bend + 2 * Math.sin(wave + 10 * t)) * (1 - .65 * drop);
      const u = Math.sin(a) * (section.width + volume) + 7 * rise;
      const radius = Math.cos(a) > 0 ? section.front - section.center : section.center - section.back;
      const forward = section.center + Math.cos(a) * (radius + volume + fringe * 7 * bend);
      add(u, y, forward, .52 + .44 * Math.sin(wave + 5 * t) ** 2, 2.3, .68, section.center);
    }
  }

  // Tighter spacing and less drift keep the curls and glasses defined.
  function strand(amount: number, light: number, scatter: number, a: number[], b: number[], c: number[], d: number[]) {
    const samples = until(amount);
    for (let i = 0; i < samples; i++) {
      const t = (i + random()) / samples;
      const s = 1 - t;
      const axis = (k: number) => a[k] * s ** 3 + 3 * b[k] * t * s * s + 3 * c[k] * s * t * t + d[k] * t ** 3;
      add(axis(0), axis(1), axis(2), light, scatter);
    }
  }
  // Offset the curled ends so the fuller fringe breaks the forehead silhouette.
  for (let i = 0; i < 12; i++) {
    const u = -47 + i * 8.3;
    const offset = 15 * Math.sin(i * 1.9);
    const tip = -114 + 5 * Math.sin(i * 1.35);
    const front = 74 - .011 * u * u;
    strand(.0027, .76 + .31 * random(), 3.8,
      [u + 12, -156 + offset * .53, front - 32], [u + 24, -139 + offset, front + 16],
      [u - 11, tip - 2, front + 11], [u + offset * .25, tip, front]);
  }
  for (const sign of [-1, 1]) {
    function detail(amount: number, light: number, scatter: number, ...control: [number[], number[], number[], number[]]) {
      strand(amount, light, scatter, ...control.map(([u,y,z]) => [sign * u, y, z]) as typeof control);
    }
    // Rounded rectangular rims, brow bar and slim metal temples.
    const inner = [7, -84, 87];
    const hinge = [57, -85, 74];
    const bottom = [31, -55, 81];
    detail(.009, 1.84, 1.24, inner, [7,-101,88], [56,-99,78], hinge);
    detail(.007, 1.38, 1.05, hinge, [57,-64,73], [51,-54,77], bottom);
    detail(.006, 1.34, 1, bottom, [14,-55,83], [8,-67,84], inner);
    detail(.005, 1.26, .8, hinge, [62,-87,51], [63,-90,20], [56,-84,-1]);

    // A soft outer rim and one short fold beneath each glasses arm.
    detail(.005, .72, 1.85, [55,-78,12], [62,-91,10], [69,-83,-7], [65,-64,-4]);
    detail(.004, .61, 1.9, [65,-64,-4], [63,-49,-2], [58,-40,10], [53,-48,11]);
    detail(.0025, .4, 1.65, [58,-73,8], [62,-80,1], [63,-65,-2], [57,-58,6]);
  }
  strand(.004, 1.78, 1.12, [-24,-96,85], [-10,-96,88], [10,-96,88], [24,-96,85]);
  strand(.002, 1.38, .9, [-8,-83,87], [-6,-86,89], [6,-86,89], [8,-83,87]);

  while (points.length < count) {
    const anchor = points[Math.floor(random() * hairStart)];
    add(anchor.depth, anchor.y, -anchor.x, .24, 12 + random() * 31, 7, -anchor.center);
  }
  return points;
}
