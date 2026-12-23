import { test, expect } from '@playwright/test';
import { ParticleResolution } from '../src/engine/resolution.ts';

test.beforeEach(async ({ page }) => {
  page.on('pageerror', error => { throw error; });
});

test('a wheel gesture advances once, and links can interrupt a morph', async ({ page }, info) => {
  await page.goto('/');
  await expect(page.locator('main')).toHaveClass(/is-guided/);
  await expect(page.locator('.pf-perf')).toHaveCount(0);
  await expect(page.locator('video')).not.toHaveAttribute('src');
  await page.mouse.move(500, 300);
  await page.mouse.wheel(0, 120);
  await page.mouse.wheel(0, 100);
  await expect(page.locator('main')).toHaveAttribute('data-stage', 'React');
  await expect(page.locator('.pf-stage-tools, input[type=range]')).toHaveCount(0);
  await expect(page.locator('.pf-tech article[aria-hidden=false] h2')).toHaveText('React.');
  await expect(page.locator('.pf-tech article[aria-hidden=false] p')).toHaveCSS('opacity', '1');
  await page.locator('.pf-nav a[href="#pf-work"]').click();
  await expect(page.locator('.pf-work')).toBeFocused();
  await expect(page.locator('video')).not.toHaveAttribute('src');
  await expect(page.getByAltText('SignSpeak homepage')).toBeVisible();
  await expect(page.locator('.pf-field')).toHaveCSS('--particle-opacity', '0');
  await page.screenshot({ path: info.outputPath('work.png') });
  await page.locator('.pf-brand').click();
  await expect(page.locator('main')).toHaveAttribute('data-stage', 'Portrait');
  await expect(page.locator('.pf-field')).toHaveCSS('--particle-opacity', '1');
});

test('project picker, local assistant, both quizzes and about on a narrow screen', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByText(/Scroll to explore|Skip to work|Pause motion|Back to start/)).toHaveCount(0);
  await page.locator('.pf-nav a[href="#pf-work"]').click();
  await expect(page.locator('.pf-work')).toBeFocused();
  await expect(page.locator('.pf-picker option')).toHaveText([
    'SignSpeak', 'New Step', 'Ceylon Wall Decor', 'PulseTix', 'Verdant Estates',
    'Creamy Heaven', 'Venue Reserve', 'Lola Studio', 'MacBook Pro',
  ]);
  await expect(page.locator('#pf-work-title')).toHaveText('SignSpeak.');
  await expect(page.locator('.pf-work .pf-launch')).toHaveAttribute('href', /sign-detector-tawny/);
  await page.getByRole('button', { name: 'Next project' }).click();
  await expect(page.locator('#pf-work-title')).toHaveText('New Step.');
  await expect(page.locator('.pf-work .pf-launch')).toHaveAttribute('href', 'https://new-step-sigma.vercel.app/');
  await expect(page.locator('.pf-source')).toHaveAttribute('href', 'https://github.com/lithiraMalkith/NewStep');
  await page.getByAltText('New Step homepage').evaluate(img => img.decode());
  await page.locator('select').selectOption({ label: 'MacBook Pro' });
  await expect(page.locator('video')).toBeVisible();
  await expect(page.locator('video')).toHaveAttribute('src', '/macbook.mp4');
  await page.getByRole('button', { name: 'Next project' }).click();
  await expect(page.locator('#pf-work-title')).toHaveText('SignSpeak.');
  await expect(page.locator('video')).toBeHidden();
  await page.locator('.pf-nav a[href="#pf-ai"]').click();
  await expect(page.locator('.pf-lab')).toBeFocused();
  await page.route('**/api/chat', route => route.fulfill({ status: 503 }));
  await page.locator('.pf-suggestions button').first().click();
  await expect(page.locator('.pf-answer')).toContainText('3D signing avatar');
  await expect(page.locator('.pf-answer-tools')).toContainText('Saved answer');
  await page.locator('.pf-composer input').fill('New Step');
  await page.locator('.pf-composer input').press('Enter');
  await expect(page.locator('.pf-answer a').first()).toHaveAttribute('href', 'https://new-step-sigma.vercel.app/');
  for (const [topic, answers] of [[0, [1, 0, 2]], [1, [2, 0, 1]]]) {
    await page.locator('.pf-quiz-list button').nth(topic).click();
    for (const answer of answers) {
      await page.locator('.pf-choices button').nth(answer).click();
      await page.locator('.pf-next').click();
    }
    await expect(page.locator('.pf-quiz h3')).toHaveText('3 out of 3 correct');
    await page.locator('.pf-quit').click();
  }
  await page.keyboard.press('End');
  await expect(page.locator('footer')).toHaveCSS('opacity', '1');
  await expect(page.locator('.pf-featured a')).toHaveText(['SignSpeak', 'New Step', 'Ceylon Wall Decor']);
  await expect(page.locator('.pf-contact')).toHaveAttribute('href', /linkedin.com/);
  await page.screenshot({ path: info.outputPath('phone-footer.png') });
});

test('reduced motion uses normal page scrolling and Canvas works without WebGL', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'Worker', { value: undefined });
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' ? null : original.call(this, type, ...args);
    };
  });
  await page.goto('/');
  await expect(page.locator('main')).toHaveClass('is-ready');
  await expect(page.locator('.pf-canvas')).toBeVisible();
  expect(await page.locator('.pf-canvas').evaluate(canvas => {
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    return data.some(value => value > 0);
  })).toBe(true);
  await expect(page.locator('.pf-pages')).toHaveCount(1);
  await page.locator('.pf-nav a[href="#pf-work"]').click();
  await expect(page.locator('#pf-work-title')).toBeInViewport();
  await page.locator('select').selectOption({ label: 'MacBook Pro' });
  await expect(page.locator('video')).toHaveAttribute('src', '/macbook.mp4');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('main')).toHaveClass(/is-guided/);
  await expect(page.locator('h1')).toBeInViewport();
});

test('resolution ignores one-off stalls, scales down under load and recovers slowly', () => {
  const quality = new ParticleResolution();
  const frames = (n, ms) => { for (let i = 0; i < n; i++) quality.sample(ms); };
  quality.configure(390, 844, 3, true);
  expect(quality.ratio).toBe(2);
  quality.sample(500);
  frames(40, 25);
  expect(quality.ratio).toBe(2);
  frames(40, 25);
  expect(quality.ratio).toBe(1.5);
  frames(200, 25);
  expect(quality.ratio).toBe(1);
  frames(315, 16);
  expect(quality.ratio).toBe(1);
  frames(63, 16);
  expect(quality.ratio).toBe(1.5);
  quality.configure(1280, 720, 3, false);
  expect(quality.ratio).toBe(3);
  quality.configure(1366, 768, 3, false);
  expect(quality.ratio * 1366).toBeCloseTo(4096);
});

test('repeated long gaps during a swipe lower resolution before the morph ends', () => {
  const quality = new ParticleResolution();
  quality.configure(393, 703, 2.75, true);
  for (const ms of [370, 288, 16, 288, 1000, 370, 288]) {
    expect(quality.sample(ms, true)).toBe(false);
  }
  expect(quality.sample(247, true)).toBe(true);
  expect(quality.ratio).toBe(1.5);
  for (const ms of [205, 206, 247]) quality.sample(ms, true);
  expect(quality.ratio).toBe(1);
  for (let i = 0; i < 390; i++) quality.sample(16);
  expect(quality.ratio).toBe(1.5);
});

test('the worker prepares geometry and footer artwork loads on demand', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const fallback = [];
  page.on('console', message => {
    if (message.text().includes('Particle worker unavailable')) fallback.push(message.text());
  });
  const worker = page.waitForEvent('worker');
  await page.goto('/');
  expect((await worker).url()).toContain('geometry.worker');
  await page.waitForFunction(() => performance.getEntriesByName('particles-ready').length > 0);
  expect(fallback).toEqual([]);
  await expect(page.locator('.pf-knot')).not.toHaveAttribute('src');
  await page.locator('.pf-nav a[href="#pf-about"]').click();
  await expect(page.locator('footer')).toHaveCSS('opacity', '1');
  await page.locator('.pf-knot').evaluate(img => img.decode());
  await expect(page.locator('.pf-sun-top')).toHaveCSS('opacity', '0');
});

test.describe('phone gestures', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });

  async function touchInput(page) {
    const session = await page.context().newCDPSession(page);
    return (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  }

  test('phone portrait and React share the same WebGL buffers in both directions', async ({ page }) => {
    await page.addInitScript(() => {
      window.captures = 0;
      const proto = WebGL2RenderingContext.prototype;
      const draw = proto.drawArrays;
      proto.drawArrays = function (mode, first, count) {
        window.pointCount = count;
        return draw.call(this, mode, first, count);
      };
      const begin = proto.beginTransformFeedback;
      proto.beginTransformFeedback = function (mode) {
        window.captures++;
        return begin.call(this, mode);
      };
    });
    await page.goto('/?perf=1');
    await page.waitForFunction(() => performance.getEntriesByName('particles-ready').length > 0);
    const perf = page.locator('.pf-perf');
    await expect(page.locator('.pf-tech article:visible')).toHaveCount(0);
    expect(await page.locator('.pf-copy').evaluate(el => getComputedStyle(el, '::before').content)).toBe('none');
    const canvas = page.locator('.pf-particle-canvas');
    test.skip(await canvas.isHidden(), 'WebGL unavailable');
    const poseState = () => canvas.evaluate(el => {
      const gl = el.getContext('webgl2');
      const program = gl.getParameter(gl.CURRENT_PROGRAM);
      const buffer = gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
      window.initialBuffer ??= buffer;
      const stage = gl.getUniform(program, gl.getUniformLocation(program, 'stage'));
      const amount = gl.getUniform(program, gl.getUniformLocation(program, 'scatterAmount'));
      return { stage, scattering: amount > 0, same: !!buffer && buffer === window.initialBuffer,
        count: window.pointCount, captures: window.captures, error: gl.getError() };
    });
    const send = await touchInput(page);
    async function swipe(dy) {
      await send('touchStart', { x: 180, y: 420 });
      await send('touchMove', { x: 180, y: 420 + dy });
      await send('touchEnd');
    }
    const portrait = { stage: 0, scattering: false, same: true, count: 20000, captures: 0, error: 0 };
    await expect.poll(poseState).toEqual(portrait);
    await swipe(-70);
    await expect.poll(poseState, { intervals: [50] }).toEqual({ ...portrait, scattering: true });
    await expect(page.locator('.pf-tech article[aria-hidden=false] p')).toHaveCSS('opacity', '1');
    expect(await poseState()).toEqual({ ...portrait, stage: 1 });
    await expect(perf).toContainText(/Portrait → React · WebGL.*\s+Max gap \d+ ms/);
    await swipe(70);
    await expect(page.locator('.pf-field')).toHaveClass(/is-portrait/);
    await expect(perf).toContainText(/React → Portrait · WebGL.*\s+Max gap \d+ ms/);
    expect(await poseState()).toEqual(portrait);
    await swipe(-70);
    await expect.poll(poseState, { intervals: [50] }).toEqual({ ...portrait, scattering: true });
  });

  test('a horizontal drag stays on the portrait and a vertical swipe advances once', async ({ page }, info) => {
    await page.goto('/');
    const main = page.locator('main');
    await expect(main).toHaveAttribute('data-stage', 'Portrait');
    const activeCanvas = page.locator('.pf-field canvas:visible');
    await expect(activeCanvas).toHaveCount(1);
    expect(await activeCanvas.evaluate(canvas => canvas.width)).toBe(780);
    const send = await touchInput(page);
    async function swipe(x, y, dx, dy) {
      await send('touchStart', { x, y });
      for (let i = 1; i <= 5; i++) {
        await send('touchMove', { x: x + dx * i / 5, y: y + dy * i / 5 });
      }
      await send('touchEnd');
    }
    await swipe(120, 410, 140, 8);
    await expect(main).toHaveAttribute('data-stage', 'Portrait');
    await page.screenshot({ path: info.outputPath('portrait.png') });
    await swipe(180, 530, 0, -210);
    await expect(main).toHaveAttribute('data-stage', 'React');
    await swipe(180, 530, 0, -210);
    await expect(page.locator('.pf-tech article[aria-hidden=false] p')).toHaveCSS('opacity', '1');
    await expect(main).toHaveAttribute('data-stage', 'React');
    await page.screenshot({ path: info.outputPath('logo.png') });
  });

  test('a held swipe starts before release, advances once and reverses on the next swipe', async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => performance.getEntriesByName('particles-ready').length > 0);
    const send = await touchInput(page);
    const main = page.locator('main');
    await send('touchStart', { x: 180, y: 530 });
    await send('touchMove', { x: 180, y: 515 });
    await expect(main).toHaveAttribute('data-stage', 'Portrait');
    await send('touchMove', { x: 180, y: 506 });
    await expect(main).toHaveAttribute('data-stage', 'React', { timeout: 500 });
    await expect(page.locator('.pf-field')).not.toHaveClass(/is-portrait/, { timeout: 350 });
    // Hold beyond the complete 2.36 s animation, then continue the same gesture.
    await page.waitForTimeout(2450);
    await send('touchMove', { x: 180, y: 230 });
    await send('touchEnd');
    await expect(main).toHaveAttribute('data-stage', 'React');
    await send('touchStart', { x: 175, y: 330 });
    await send('touchMove', { x: 175, y: 360 });
    await expect(main).toHaveAttribute('data-stage', 'Portrait', { timeout: 500 });
    await send('touchEnd');
    await expect(page.locator('.pf-field')).toHaveClass(/is-portrait/);
  });

  test('turning a drag, pinching and scrolling within a panel leave the stage alone', async ({ page }) => {
    await page.goto('/');
    const main = page.locator('main');
    await expect(main).toHaveAttribute('data-stage', 'Portrait');
    const send = await touchInput(page);
    await send('touchStart', { x: 140, y: 420 });
    await send('touchMove', { x: 180, y: 420 });
    await send('touchMove', { x: 185, y: 300 });
    await send('touchEnd');
    await expect(main).toHaveAttribute('data-stage', 'Portrait');
    await send('touchStart', { x: 135, y: 400, id: 1 }, { x: 235, y: 400, id: 2 });
    await send('touchMove', { x: 110, y: 340, id: 1 }, { x: 260, y: 340, id: 2 });
    await send('touchEnd');
    await expect(main).toHaveAttribute('data-stage', 'Portrait');
    await page.locator('.pf-nav a[href="#pf-work"]').click();
    const work = page.locator('.pf-work');
    await expect(work).toBeFocused();
    await page.locator('.pf-work .pf-content').evaluate(el => { el.style.minHeight = '1400px'; });
    await send('touchStart', { x: 180, y: 520 });
    await send('touchMove', { x: 180, y: 420 });
    await send('touchMove', { x: 180, y: 320 });
    await send('touchEnd');
    await expect.poll(() => work.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    await expect(main).toHaveAttribute('data-stage', 'Selected work');
  });
});

test('all project links and contact remain available without JavaScript', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(baseURL);
  const links = page.locator('.pf-directory-fallback a:visible');
  await expect(links).toHaveCount(9);
  await expect(links.first()).toHaveText('SignSpeak ↗');
  await expect(links.nth(1)).toHaveAttribute('href', 'https://new-step-sigma.vercel.app/');
  await expect(links.last()).toHaveText('MacBook Pro ↗');
  await expect(page.locator('.pf-contact')).toHaveAttribute('href', /linkedin.com/);
  await page.close();
});

test('a lost WebGL context switches to Canvas and restores the portrait', async ({ page }) => {
  await page.goto('/');
  const surface = page.locator('.pf-particle-canvas');
  const supported = await surface.evaluate(canvas => {
    const gl = canvas.getContext('webgl2');
    window.loseGL = gl?.getExtension('WEBGL_lose_context');
    return Boolean(window.loseGL);
  });
  test.skip(!supported, 'Browser does not support WebGL context loss');
  await expect(surface).toBeVisible();
  await page.evaluate(() => window.loseGL.loseContext());
  await expect(page.locator('.pf-canvas')).toBeVisible();
  await page.evaluate(() => window.loseGL.restoreContext());
  await expect(surface).toBeVisible();
  await expect(page.locator('.pf-canvas')).toBeHidden();
});
