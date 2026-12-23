# Portfolio production plan

## Architecture

Use [Vite](https://vite.dev/guide/) to build the current single-page experience, TypeScript modules for interaction, CSS for layout, the existing WebGL 2 shaders for particles, and GSAP for transitions. Serve the static build from Vercel with a separate server endpoint for AI Lab. Keep the tested prototype in `preview/` available for visual comparison.

Choose [Astro](https://docs.astro.build/en/concepts/islands/) if individual case studies, a blog, or other content pages become important. The same TypeScript renderer can run inside Astro. Measure the animation itself before attributing any improvement to a framework.

## Run locally

Run `npm ci` to install the locked dependencies and `npm run dev` to open a development server. The production entry point is `index.html`. Edit the project catalog in `src/data.ts`. The assistant in `src/chat.ts` requests a reply only when a visitor asks a question. See the [AI Lab setup](README.md#enable-live-ai-lab-replies).

- `npm run build` checks TypeScript and writes the static site to `dist/`.
- `npm test` builds the site and runs Playwright against a local preview. The browser checks use installed Chrome on Windows and Playwright Chromium elsewhere.
- `npm run compare` captures the seven stages and six approximate transition midpoints for the prototype and build in `comparisons/`. Each run replaces the previous captures. The JSON files record animation frame intervals in milliseconds, including screenshot overhead. The phone profile emulates a viewport and touch on the same computer. The prototype opens from disk and the build uses a local server, so compare startup times cautiously.

## Mobile performance test plan

The automated checks use desktop Chrome with a phone viewport. They cover the layout and simulated gestures. Physical phone tests are still pending.

1. **Establish a baseline.** Start with a lower-powered Android phone in Chrome, then an iPhone in Safari. Record the model, OS, browser, screen refresh rate, device pixel ratio and build. Run three fresh loads and three repeat visits per phone. Measure the time to the first visible portrait and the first drag that moves it. Repeat one fresh load with a slow connection to check that Work media stays off the opening screen.
2. **Exercise the full sequence.** Rotate the portrait for ten seconds. Swipe through all seven stages and back. Check that a swipe advances once, the particle field disappears before Work, and project previews and quizzes remain usable. Rotate the phone, open and close the keyboard in AI Lab, and scroll the footer on a short screen.
3. **Measure smoothness separately from screenshots.** Record frame intervals for the drag and each transition without screen capture. Aim for a 95th percentile near 16.7 ms for 60 FPS or 33.3 ms for a stable 30 FPS on slower hardware. Report stalls over 50 ms separately. Check that particle drawing stops on Work, AI Lab and About, and when the tab is hidden. Confirm that it resumes on return.
4. **Check sustained performance.** Repeat the path for five minutes and compare the first and last minute for stuttering or memory growth. Check reduced motion and the Canvas fallback. If a phone misses its target, test lower rendering resolutions before reducing particle count. Repeat the same path and compare the hair, glasses, sweater and logo outlines.

## Build order

### 1. Measure the prototype

- [x] Capture all seven resting states and the midpoint of each transition at desktop and phone sizes. Record the browser, hardware, viewport, and device pixel ratio.
- [ ] Record cold load, time until the portrait responds, frame times during rotation and morphs, and idle activity on the Work and AI screens.
- [ ] Repeat the same path after each rendering change. Use a real lower-powered phone early.

**Done when** there is a repeatable comparison for both visual quality and performance.

### 2. Separate content, layout, and behavior

- [x] Create the production build alongside the prototype. Keep semantic HTML for navigation, sections, headings, contact links, and the footer. Make the projects and contact details accessible if scripts fail.
- [x] Extract theme colors, type sizes, spacing, and breakpoints into CSS. Keep test font files out of public builds. Use a system stack or approved web fonts.
- [ ] Share one project catalog between the showcase, footer, and AI Lab. Verify social and deployment links, particularly LinkedIn.

**Done when** the production build displays the core content and works with keyboard navigation before animation is enabled.

### 3. Port the visual engine

- [x] Move portrait geometry, logo sampling, shaders, lighting, and the renderer into separate modules. Preserve the same random seeds, glasses, sweater silhouette, and drag rotation.
- [x] Keep a single active particle renderer. Reuse GPU buffers and avoid allocating a new point array on every Canvas fallback frame.
- [x] Pre-render the cyan light and footer artwork, transfer particle buffers from a Web Worker, and scale particle resolution after sustained frame-time changes. Keep a main-thread fallback for browsers without worker canvas support.
- [ ] Measure the current 36,000-point WebGL path and 6,900-point Canvas path. Compare canvas resolution caps of 1, 1.5, and 2 against the current maximum of 3. See [MDN’s WebGL performance guidance](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices#consider_rendering_to_a_smaller_back_buffer).
- [ ] Lower resolution first if the device struggles. Then reduce particle density with samples spread across every part of the portrait. The existing buffers group points by body part, so drawing just the first points can remove the hair or glasses.
- [ ] Adjust quality only after sustained frame-time changes. Pause work when hidden, when the particle layer is fully transparent, or when the device requests reduced motion. Resume on reverse navigation. Provide a still visual if both rendering paths struggle.

**Done when** the portrait remains recognizable at each quality level and invisible particles cause no continuous rendering work.

### 4. Restore guided navigation and timing

- [x] Use one stage controller for Portrait → React → Tailwind CSS → Three.js → Work → AI Lab → About. Connect [GSAP ScrollTrigger.observe](https://gsap.com/docs/v3/Plugins/ScrollTrigger/static.observe()/), touch, keyboard, and navigation links to it.
- [x] Preserve the prototype’s timing. Forward logo transitions take 2.36 seconds, Work and AI Lab take 2.96 seconds, About takes 1.7 seconds, and direct jumps take 1.2 seconds.
- [x] Test early swipe activation, one stage per gesture, reverse navigation, direct jumps during an animation, and native scrolling inside a panel in Chrome.
- [ ] Confirm trackpad inertia and repeat gesture checks on physical phones, including form fields, short screens and portrait rotation.
- [x] Finish fading the particles before Work appears. Preserve the lower and upper cyan glows. Keep a readable, normally scrolling layout with reduced motion.

**Done when** every input lands on the intended stage with no accidental skips or stranded partial transitions.

### 5. Finish Work and About

- [ ] Keep the transparent header, text controls, project picker, preview arrows, and contact footer. Test each project URL and source link.
- [x] Replace eager video loading with a lightweight poster. Prepare the MacBook clip as Work approaches and keep the poster visible if decoding is slow.
- [x] Load other screenshots on demand, reserve their dimensions, and defer the footer artwork until the initial scene is responsive.

**Done when** the opening scene does not wait for later media and every project is reachable on a small screen.

### 6. Build AI Lab

- [x] Keep both scored quizzes and local answers available without a network connection once the site has loaded.
- [x] Connect a streaming server endpoint to the project catalog with input limits, per-instance request throttling, timeouts and saved answers.
- [x] Test project, skills and contact questions, missing details, and link selection using simulated replies and offline mode.
- [x] Review all nine showcased repositories, link the evidence in the [project notes](knowledge/projects/) and use the same retrieval logic for live and offline follow-ups.
- [x] Handle contact requests locally, offer project-specific follow-ups and check 100 recruiter questions against the notes and saved answers.
- [ ] Configure a dedicated budgeted Gateway key and verify live answers, follow-ups and missing facts on Vercel.

**Done when** quizzes, navigation, and local answers still work during an API outage. No model request runs on the initial page load.

### 7. Validate and deploy

- [x] Automate stage changes, project switching, quiz scoring, footer links, and reduced-motion checks in Playwright. Test WebGL loss and restoration.
- [ ] Test on iPhone Safari, a lower-powered Android phone, a laptop with integrated graphics, and desktop browsers. Include touch, trackpad, keyboard, slow network, rotation, and the mobile keyboard.
- [ ] Aim for 60 FPS on capable devices and a stable 30 FPS on slower devices. Compare the 95th-percentile frame time with the corresponding 16.7 ms and 33.3 ms budgets. Record stalls separately from page-load metrics.
- [ ] Review the Vercel preview against the baseline before production deployment. Keep the previous deployment available for rollback.

**Done when** the tested devices meet their chosen quality targets or use the accessible fallback, and every essential interaction works.
