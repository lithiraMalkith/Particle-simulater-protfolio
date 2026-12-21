import { writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

// Run only when changing the artwork. Deploys use the checked-in WebP files.
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({ channel: process.platform === 'win32' ? 'chrome' : undefined });
  const page = await browser.newPage();
  await page.route('**/art.html', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(server.resolvedUrls.local[0] + 'art.html');
  const images = await page.evaluate(async () => {
    const { paintSunlight, paintKnot } = await import('/src/engine/art.ts');
    function render(paint) {
      const canvas = document.createElement('canvas');
      paint(canvas);
      return canvas.toDataURL('image/webp', 0.97).split(',')[1];
    }
    return { sunlight: render(paintSunlight), knot: render(paintKnot) };
  });
  for (const [name, data] of Object.entries(images)) {
    await writeFile(`public/${name}.webp`, Buffer.from(data, 'base64'));
  }
} finally {
  await browser?.close();
  await server.close();
}
