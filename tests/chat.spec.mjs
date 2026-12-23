import { expect, test } from '@playwright/test';
import { createChat } from '../server/chat.ts';
import { projects } from '../src/data.ts';

const request = (body, origin = 'https://portfolio.test') => new Request('https://portfolio.test/api/chat', {
  method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify(body),
});
const question = { question: 'How does SignSpeak work?' };

test('contact requests use the profile without a key or paid provider call', async () => {
  let calls = 0;
  for (const key of [undefined, 'test']) {
    const chat = createChat(key, async () => { calls++; throw Error('unexpected provider request'); });
    const response = await chat(request({ question: 'what is his conatct number' }), 'test');
    expect(response.status).toBe(200);
    expect(await response.text()).toMatch(/message Lithira on LinkedIn.*GitHub/);
  }
  expect(calls).toBe(0);
});

test('a mobile visitor can get contact links and resume the project without sending the contact question', async ({ page }, info) => {
  const requests = [];
  await page.setViewportSize({ width: 360, height: 740 });
  await page.route('**/api/chat', route => {
    requests.push(route.request().postDataJSON());
    return route.fulfill({ status: 503 });
  });
  await page.goto('/');
  await page.locator('.pf-nav a[href="#pf-ai"]').click();
  await expect(page.locator('.pf-lab')).toBeFocused();
  await page.getByRole('button', { name: 'How does SignSpeak work?' }).click();
  await page.getByRole('button', { name: 'Which model did he modify?' }).click();
  await expect(page.locator('.pf-answer')).toContainText('MERaLiON');
  const input = page.locator('.pf-composer input');
  await input.focus();
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport, 'height', { value: 350, configurable: true });
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  const box = await input.boundingBox();
  expect(box.y).toBeGreaterThan(0);
  expect(box.y + box.height).toBeLessThanOrEqual(350);
  await page.evaluate(() => {
    delete window.visualViewport.height;
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await input.fill('what is his conatct number');
  await input.press('Enter');
  const answer = page.locator('.pf-answer');
  await expect(answer).toContainText('message Lithira on LinkedIn');
  await expect(answer).not.toContainText('unconfirmed');
  const links = answer.locator('a');
  await expect(links).toHaveText(['LinkedIn ↗', 'GitHub ↗']);
  for (const link of await links.all()) {
    const title = (await link.textContent()).split(' ')[0];
    const profile = page.locator('.pf-social a').filter({ hasText: title });
    await expect(link).toHaveAttribute('href', await profile.getAttribute('href'));
  }
  expect(requests).toHaveLength(2);
  await page.screenshot({ path: info.outputPath('contact.png') });
  await input.fill('How did he evaluate it?');
  await input.press('Enter');
  await expect(answer).toContainText('395 acted');
  expect(requests[2]).toMatchObject({ project: 'SignSpeak', previous: 'Which model did he modify?' });
  await page.getByRole('button', { name: 'Clear chat' }).click();
  await page.getByRole('button', { name: 'How can I get in touch?' }).click();
  await expect(links).toHaveCount(2);
  expect(requests).toHaveLength(3);
});

test('the server grounds the prompt in the catalog and streams only answer text', async () => {
  const upstream = new TransformStream();
  const writer = upstream.writable.getWriter();
  const send = text => writer.write(new TextEncoder().encode(text));
  const chat = createChat('server-only', async (url, init) => {
    expect(url).toBe('https://ai-gateway.vercel.sh/v1/chat/completions');
    expect(init.headers.Authorization).toBe('Bearer server-only');
    const payload = JSON.parse(init.body);
    expect(payload).toMatchObject({ model: 'openai/gpt-4.1-mini', stream: true, max_tokens: 200 });
    expect(payload.stream_options).toEqual({ include_usage: true });
    expect(payload.messages[0].content).toContain('SignSpeak');
    expect(payload.messages[0].content).toContain('Whisper');
    expect(payload.messages[0].content).not.toMatch(/MacBook Pro|GPT-4\.1|New Step/);
    expect(payload.messages.slice(1)).toEqual([
      { role: 'user', content: question.question },
    ]);
    return new Response(upstream.readable, { headers: { 'Content-Type': 'text/event-stream' } });
  });
  const response = await chat(request({ ...question, previous: 'What projects are there?' }), 'local');
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  const first = reader.read();
  await send('data: {"choices":[{"delta":{"con');
  await send('tent":"SignSpeak"}}]}\r\n\r\n');
  expect((await first).value).toBe('SignSpeak');
  const rest = reader.read();
  await send('data: {"choices":[{"delta":{"content":" signs."}}]}\n\ndata: {"choices":[],"usage":{"prompt_tokens":140,"completion_tokens":4}}\n\ndata: [DONE]\n\n');
  expect((await rest).value).toBe(' signs.');
  await writer.close();
  expect((await reader.read()).done).toBe(true);
});

test('missing credentials, invalid input, foreign origins and bursts fail closed', async () => {
  let calls = 0;
  const fail = async () => { calls++; return new Response('private provider error', { status: 401 }); };
  const chat = createChat('test', fail);
  expect((await createChat(undefined, fail)(request(question), 'a')).status).toBe(503);
  expect((await chat(request(question, 'https://other.test'), 'a')).status).toBe(403);
  for (const body of [{}, { question: ' ' }, { question: 'x'.repeat(401) },
    { ...question, previous: 1 }, { ...question, model: 'other' }, { ...question, role: 'system' },
    { ...question, project: 'SignSpeak' }, { ...question, previous: 'hi', project: 'unknown' }]) {
    expect((await chat(request(body), 'a')).status).toBe(400);
  }
  expect(calls).toBe(0);
  for (let i = 0; i < 6; i++) {
    const response = await chat(request(question), 'a');
    expect(response.status).toBe(502);
    expect(await response.text()).toBe('');
  }
  expect((await chat(request(question), 'a')).status).toBe(429);
  expect(calls).toBe(6);
  expect((await chat(request(question), 'b')).status).toBe(502);
});

test('incomplete gateway streams reject partial answers', async () => {
  const chat = createChat('test', async () => new Response(
    'data: {"choices":[{"delta":{"content":"short"}}]}\n\n',
    { headers: { 'Content-Type': 'text/event-stream' } },
  ));
  await expect((await chat(request(question), 'a')).text()).rejects.toThrow('Interrupted answer');
});

test('mobile chat waits for input, permits only catalog links and clears follow-up context', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const queries = [];
  await page.route('**/api/chat', route => {
    queries.push(route.request().postDataJSON());
    return route.fulfill({ contentType: 'text/plain', body: queries.length === 2
      ? '<a href="https://example.com">Injected</a> LinkedIn'
      : 'SignSpeak pairs speech transcription with a 3D signing avatar.' });
  });
  await page.goto('/');
  await page.locator('.pf-nav a[href="#pf-ai"]').click();
  await expect(page.locator('.pf-lab')).toBeFocused();
  expect(queries).toHaveLength(0);
  await page.locator('.pf-suggestions button').first().click();
  await expect(page.locator('.pf-answer a')).toHaveCount(2);
  await expect(page.locator('.pf-answer a').first()).toHaveAttribute('href', projects[0].url);
  await expect(page.locator('.pf-answer-tools span')).toHaveText('Portfolio Assistant');
  await page.screenshot({ path: info.outputPath('chat.png') });
  const input = page.locator('.pf-composer input');
  await input.fill('Which model did he modify?');
  await input.press('Enter');
  await expect(page.locator('.pf-answer a')).toHaveAttribute('href', /linkedin\.com/);
  expect(queries[1].previous).toBe(queries[0].question);
  expect(queries[1].project).toBe('SignSpeak');
  await page.getByRole('button', { name: 'Clear chat' }).click();
  await page.locator('.pf-suggestions button').first().click();
  await expect(page.locator('.pf-answer a')).toHaveCount(2);
  expect(queries[2]).not.toHaveProperty('previous');
  expect(queries[2]).not.toHaveProperty('project');
});

test('saved answers remember SignSpeak across short follow-ups on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/api/chat', route => route.fulfill({ status: 503 }));
  await page.goto('/');
  await page.locator('.pf-nav a[href="#pf-ai"]').click();
  await expect(page.locator('.pf-lab')).toBeFocused();
  const input = page.locator('.pf-composer input');
  const answer = page.locator('.pf-answer');
  for (const [question, expected] of [
    ['I can see he used ml model trainning and modifiying on sign speak app?', 'existing Sinhala LoRA adapter'],
    ['Which algorithms were compared?', 'random forest'],
    ['What was its accuracy?', 'no independent test accuracy'],
    ['What about New Step inventory?', 'stock'],
    ['Does it support coupons?', 'minimum order'],
  ]) {
    await input.fill(question);
    await input.press('Enter');
    await expect(answer).toContainText(expected);
    await expect(answer).not.toContainText('GPT');
  }
  await expect(answer.locator('a').last()).toHaveAttribute('href', projects[1].source);
  await page.getByRole('button', { name: 'Clear chat' }).click();
  await input.fill('Does it support coupons?');
  await input.press('Enter');
  await expect(answer).toContainText('don’t have that information');
});

test('offline answers cover skills, contact and unknown details', async ({ page, context }) => {
  await page.goto('/');
  await page.locator('.pf-nav a[href="#pf-ai"]').click();
  await expect(page.locator('.pf-lab')).toBeFocused();
  await context.setOffline(true);
  await page.getByText('What’s your stack?').click();
  const answer = page.locator('.pf-answer');
  await expect(answer).toContainText('Tailwind CSS');
  const input = page.locator('.pf-composer input');
  await input.fill('How can I contact Lithira?');
  await input.press('Enter');
  await expect(answer.locator('a')).toHaveCount(2);
  await expect(answer.locator('a').first()).toHaveAttribute('href', /linkedin\.com/);
  await input.fill('What is Lithira’s hourly rate?');
  await input.press('Enter');
  await expect(answer).toContainText('isn’t listed');
});

test('stopping a request keeps late answers out of the quiz and chat', async ({ page }) => {
  await page.route('**/api/chat', async route => {
    await new Promise(resolve => setTimeout(resolve, 350));
    await route.fulfill({ contentType: 'text/plain', body: 'Late response' });
  });
  await page.goto('/');
  await page.locator('.pf-nav a[href="#pf-ai"]').click();
  await expect(page.locator('.pf-lab')).toBeFocused();
  await page.locator('.pf-suggestions button').first().click();
  await page.getByRole('button', { name: 'Stop answer' }).click();
  await page.locator('.pf-quiz-list button').first().click();
  await expect(page.locator('.pf-quiz')).toBeVisible();
  await page.waitForTimeout(400);
  await page.locator('.pf-quit').click();
  await expect(page.locator('.pf-answer-tools')).toContainText('Stopped');
  await expect(page.locator('.pf-answer')).not.toContainText('Late response');
});
