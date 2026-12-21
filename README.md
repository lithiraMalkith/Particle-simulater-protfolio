# Lithira’s particle portfolio

An interactive frontend portfolio built with Vite, TypeScript, WebGL 2 and GSAP. Drag the portrait horizontally to turn it. Swipe vertically, scroll, or use the arrow keys to move through the seven stages. The AI Lab demo uses local answers and quizzes.

## Run locally

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Edit project details in `src/data.ts`. The standalone prototype in `preview/` is for comparison. Its optional local font files are excluded from Git.

## Deploy on Vercel

Import the repository and select the Vite preset. Use the repository root, build command `npm run build`, and output directory `dist`. The portfolio requires no API keys.

## Test on a phone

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
