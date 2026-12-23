# Lithira’s particle portfolio

An interactive frontend portfolio built with Vite, TypeScript, WebGL 2 and GSAP. Drag the portrait horizontally to turn it. Swipe vertically, scroll, or use the arrow keys to move through the seven stages. AI Lab supports streaming answers, saved portfolio answers and two local quizzes.

## Run locally

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Edit project details in `src/data.ts`. The standalone prototype in `preview/` is for comparison. Its optional local font files are excluded from Git.

## Touch navigation in v2

A clear vertical swipe starts a transition after 20 CSS pixels of travel, while the finger is still on the screen. The portrait and logos begin scattering immediately. Each logo transition still takes 2.36 seconds. Hold the same swipe past the end of the transition to check that it advances only once.

Horizontal drags rotate the portrait. Scrollable panels keep the gesture if there is more content in the swipe direction. Wheel and keyboard navigation retain their original easing.

## Particle rendering

The app prepares the portrait and three logo shapes in a Web Worker and transfers the finished buffers to the renderer. Navigation is available while the worker runs. Browsers without worker canvas support generate the same shapes on the main thread. WebGL uses 20,000 slightly wider points on devices with a coarse primary pointer and 36,000 on desktop. A single set of buffers handles rotation and both directions of the transition. If WebGL is unavailable at startup, Canvas draws 6,900 points.

On touch screens the particle canvas starts at up to twice the CSS resolution. Two consecutive slow seconds lower the resolution by half a step. During a portrait or logo swipe, three consecutive frame gaps over 50 ms and up to 500 ms trigger the same reduction sooner. Six smooth seconds allow the resolution to rise again. Particle count and transition timing stay unchanged. The performance mark `particles-ready` records when geometry and renderer setup finish.

The two light effects share one pre-rendered image. The footer image loads as visitors approach Work or jump to a later stage. After editing `src/engine/art.ts`, run `npm run render-art` with the same browser setup used for the tests. Commit the resulting `public/sunlight.webp` and `public/knot.webp` files. Normal production builds use the committed files.

## Deploy on Vercel

Import the repository and select the Vite preset. Use the repository root, build command `npm run build`, and output directory `dist`. Deploy the repository so Vercel also builds the function in `api/chat.ts`. A static copy of `dist` alone uses saved answers.

## Enable live AI Lab replies

1. In Vercel AI Gateway, create a dedicated API key and [set a spending budget](https://vercel.com/docs/ai-gateway/observability-and-spend/budgets) for that key. Choose the amount and reset interval for your account. The request that crosses a budget can still complete.
2. In the portfolio project's **Settings → Environment Variables**, add `AI_GATEWAY_API_KEY` for the environments you want to enable. Redeploy after changing it. Keep the value out of Git, browser code and variables prefixed with `VITE_`.
3. For local development, copy `.env.example` to `.env.local`, set the key there and restart Vite. Both `npm run dev` and `npm run preview` serve the chat route.
4. Ask about SignSpeak, then ask a follow-up. A completed live reply shows **Portfolio Assistant**. A missing key, failed stream, network outage or exhausted limit switches to **Saved answer**. Quizzes run entirely in the browser.

The browser answers recognized contact questions directly with the LinkedIn and GitHub profiles in the footer. These requests use no model credits and stay out of conversation history.

For other questions, `src/conversation.ts` uses up to four completed questions in tab memory to identify the relevant project. The browser sends the current question, at most one earlier question and the project title when relevant to `/api/chat`. The server selects portfolio facts and calls [GPT-4.1 mini through Vercel AI Gateway](https://vercel.com/ai-gateway/models/openai/gpt-4.1-mini). It includes earlier wording only for follow-ups such as “Can you elaborate?”. Clear chat and page reloads erase the history. Only links from the project catalog and social profiles are clickable.

Requests allow 400 characters per question, 200 output tokens and 15 seconds for the provider. Each running server instance allows six requests per visitor IP and 30 total per minute. These counters reset on restart. Use the Gateway budget for account-wide cost control across instances. Run `npm test` for simulated streaming, limits, offline handling, quiz and navigation tests without using model credits.

When the Gateway supplies usage data, the server logs input and output token counts under `Portfolio chat tokens`. These entries omit messages, keys and visitor identifiers. Check the dedicated Gateway key’s spend dashboard for actual charges.

## Update the assistant’s knowledge

The live and saved answers use the same keyword search in `src/knowledge.ts`. The browser includes the public notes for offline use. The server reads its own copy and selects up to three sections for a single project. GitHub changes need a manual review and redeploy. No embeddings, external database or model training are required.

1. Edit [profile notes](knowledge/profile.md) or a [project file](knowledge/projects/). Match its first heading to the exact project title in `src/data.ts`. Keep the existing profile heading prefixes in sync with `profileTopics`.
2. Use descriptive second-level headings and a short factual paragraph per topic. Write each paragraph as a standalone saved answer. Treat the entire file as public.
3. Add a reviewed revision and supporting file paths under `## Sources`. This section stays out of answers. Distinguish code behavior from verified deployment results and individual contributions. See [SignSpeak](knowledge/projects/signspeak.md) for an example.
4. Update project suggestions in `src/conversation.ts` and add representative questions to `tests/knowledge.spec.mjs`. Restart Vite after editing notes so the local server reloads them. Run `npm test` before deploying.

## Test on a phone

Append `?perf=1` to the site URL to see the v4 timing overlay. Swipe from Portrait to React, then back. Compare each result with a swipe from React to Tailwind CSS. The overlay shows the renderer, final canvas scale, longest interval between GSAP updates and number of intervals over 50 ms. These timings measure animation callbacks. The GPU can still drop displayed frames. The measurements stay in the browser.

For a repeatable comparison, open the same deployed URL on each phone. To try local changes before deploying, connect the computer and phones to the same trusted Wi-Fi network. Run the following from the repository root.

```sh
npm run build
npm run preview -- --host 0.0.0.0
```

Open the Network URL printed by Vite on each phone. Rebuild after changes and press Ctrl+C to stop the server when finished.

1. On a fresh load, drag the portrait and check when it responds.
2. Swipe through every stage and back. Watch for skipped logos or stutters as particles scatter and regroup.
3. Switch projects, open the AI Lab keyboard, try a quiz, and rotate the phone.
4. Repeat after five minutes. Record the device, OS, browser and the exact stage where any slowdown occurs.

See the [mobile performance test plan](PORTFOLIO-PLAN.md#mobile-performance-test-plan) for measurements and targets.

## Automated checks

- `npm test` builds the app and runs Playwright checks. Use installed Chrome on Windows or run `npx playwright install chromium` on other platforms.
- `npm run compare` captures desktop and phone-size screenshots and frame intervals for both versions. Phone emulation uses the computer’s GPU.
