import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { mkdir, writeFile } from 'node:fs/promises';
import { cpus } from 'node:os';
import assert from 'node:assert/strict';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
const urls = {
  prototype: new URL('../preview/portfolio-hero.html', import.meta.url).href,
  build: server.resolvedUrls.local[0],
};
const sizes = {
  desktop: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
const durations = [2360, 2360, 2360, 2960, 2960, 1700];
const destinations = ['React', 'Tailwind CSS', 'Three.js', 'Selected work', 'AI lab', 'About'];

async function capture(browser, version, size) {
  const dir = 'comparisons/' + size + '/' + version;
  await mkdir(dir, { recursive: true });
  const page = await browser.newPage(sizes[size]);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.framesMs = [];
    let last;
    function sample(time) {
      if (last) window.framesMs.push(time - last);
      last = time;
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
    new MutationObserver((_, observer) => {
      if (document.querySelector('.is-guided')) {
        window.guidedMs = performance.now();
        observer.disconnect();
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  await page.goto(urls[version]);
  await page.waitForSelector('main.is-guided');
  await page.waitForSelector('.pf-particle-canvas:not([hidden]), .pf-canvas:not([hidden])');
  const metrics = await page.evaluate(() => {
    const canvas = document.querySelector('.pf-particle-canvas');
    const gl = canvas.hidden ? null : canvas.getContext('webgl2');
    const debug = gl?.getExtension('WEBGL_debug_renderer_info');
    return {
      renderer: gl ? 'WebGL2' : 'Canvas',
      gpu: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      guidedMs: window.guidedMs,
      loadMs: performance.getEntriesByType('navigation')[0].loadEventEnd,
    };
  });
  Object.assign(metrics, sizes[size], { browser: browser.version(), cpu: cpus()[0].model });
  const snap = name => page.screenshot({ path: dir + '/' + name + '.png', scale: 'css' });
  const main = page.locator('main');
  assert.equal(await main.getAttribute('data-stage'), 'Portrait');
  assert.equal(await page.locator('.pf-stage-tools, input[type=range]').count(), 0);
  const sample = async () => page.evaluate(() => {
    const times = window.framesMs.splice(0).sort((a,b) => a-b);
    return { count: times.length, p95: times[Math.ceil(.95 * times.length) - 1], max: times.at(-1) };
  });
  await sample();
  await page.waitForTimeout(2700);
  metrics.opening = await sample();
  await snap('0');
  metrics.steps = [];
  for (const [i, duration] of durations.entries()) {
    await sample();
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(duration / 2);
    assert.equal(await main.getAttribute('data-stage'), destinations[i]);
    await snap(i + '-to-' + (i + 1));
    await page.waitForTimeout(duration / 2 + 250);
    metrics.steps.push(await sample());
    await snap(i + 1);
  }
  assert.deepEqual(errors, []);
  await writeFile(dir + '/metrics.json', JSON.stringify(metrics, null, 2));
  console.log(size, version, metrics.renderer, 'guided ms', Math.round(metrics.guidedMs));
  await page.close();
}

let browser;
try {
  browser = await chromium.launch({ channel: process.platform === 'win32' ? 'chrome' : undefined });
  for (const size in sizes) {
    for (const version in urls) await capture(browser, version, size);
  }
} finally {
  await browser?.close();
  await server.close();
}
