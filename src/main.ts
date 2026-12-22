import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { names, techSummaries } from './data';
import { setupWork } from './work';
import { setupLab } from './lab';
import { clamp, smooth } from './engine/math';
import { loadGeometry } from './engine/loadGeometry';
import { ParticleResolution } from './engine/resolution';
import { createCanvasRenderer } from './engine/canvas';
import { createPointRenderer, type Scene } from './engine/renderer';

gsap.registerPlugin(ScrollTrigger);

const root = document.getElementById('portfolio-preview')!;
const story = root.querySelector<HTMLElement>('.pf-story')!;
const hero = root.querySelector<HTMLElement>('.pf-hero')!;
const footer = root.querySelector<HTMLElement>('.pf-footer')!;
const knot = footer.querySelector<HTMLImageElement>('.pf-knot')!;
const scene = root.querySelector<HTMLElement>('.pf-scene')!;
const copy = root.querySelector<HTMLElement>('.pf-copy')!;
const tech = root.querySelector<HTMLElement>('.pf-tech')!;
const field = root.querySelector<HTMLElement>('.pf-field')!;
const lightMote = field.querySelector<HTMLElement>('.pf-light')!;
const particleCanvas = field.querySelector<HTMLCanvasElement>('.pf-particle-canvas')!;
const gl = particleCanvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false });
const canvas = field.querySelector<HTMLCanvasElement>('.pf-canvas')!;
const ctx = canvas.getContext('2d')!;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
let guided = false;
const theme = getComputedStyle(root);
const spark = theme.getPropertyValue('--spark').trim();
const shard = theme.getPropertyValue('--shard').trim();
const touch = window.matchMedia('(pointer: coarse)');
// Keep one set of buffers from the first portrait through every logo.
const geometryReady = loadGeometry(gl ? (touch.matches ? 20000 : 36000) : 6900);
const resolution = new ParticleResolution();
const perf = new URLSearchParams(location.search).get('perf') === '1' ? document.createElement('div') : null;
if (perf) {
  perf.className = 'pf-perf';
  perf.textContent = 'v4 · Swipe to measure a transition';
  root.append(perf);
}
const portraitEnd = .015;
const introSpan = .55;
const lightRise = .54;
const lightFade = .66;
const logoSteps = techSummaries.length + 1;
const lights = [
  { layer: field.querySelector<HTMLElement>('.pf-sun-bottom')!, start: .47, end: .735 },
  { layer: field.querySelector<HTMLElement>('.pf-sun-top')!, start: .735, end: 1 },
];
const stops = [
  ...Array.from({ length: logoSteps }, (_, i) => introSpan * i / logoSteps),
  ...lights.map(({ start, end }) => start + (end - start) * (lightRise + lightFade) / 2),
  1,
];
const logoSlots = new Float32Array(techSummaries.length * 3);
const chapters = techSummaries.map((summary, i) => {
  const article = document.createElement('article');
  article.innerHTML = '<div class="pf-logo-slot" aria-hidden="true"></div><div><h2><span></span><span class="pf-punctuation">.</span></h2><p></p></div>';
  const title = article.querySelector<HTMLElement>('h2')!;
  const text = article.querySelector<HTMLElement>('p')!;
  title.firstChild!.textContent = names[i + 1];
  text.textContent = summary;
  tech.append(article);
  return { article, title, text, slot: article.firstElementChild! };
});
const pages = root.querySelector<HTMLElement>('.pf-pages')!;
const work = pages.querySelector<HTMLElement>('.pf-work')!;
const lab = pages.querySelector<HTMLElement>('.pf-lab')!;
const social = footer.querySelector<HTMLElement>('.pf-social')!;
const { seekMovie, prepareMovie } = setupWork(work, footer);
setupLab(lab, social);

let scrollProgress = 0;
let playhead = 0;
let particleOpacity = 1;
let stageIndex = 0;
let swipeFrom: number | null = null;
let transition: gsap.core.Animation | null = null;
let wheelObserver: ReturnType<typeof ScrollTrigger.observe> | null = null;
let pointRenderer: ReturnType<typeof createPointRenderer> | undefined;
let artVisible = true;
let idle: number | undefined;
let gesture: { id: number; x: number; y: number; yaw: number; dragging: boolean } | null = null;
let scenePointer: { x: number; y: number } | null = null;
let lightTarget: { x: number; y: number } | null = null;
const logoLight = { x: 0, y: 0, strength: 0 };
let portraitAngle: number | null = null;
const portraitFrame = { x: -130, y: -120, yaw: -.05, pitch: .08, phase: 0, reveal: 0 };
const size = { width: 0, height: 0, centerY: 0, zoom: 1, ratio: 1 };
let particles: Scene | undefined;
let drawCanvas: ReturnType<typeof createCanvasRenderer> | undefined;

function updatePortraitFrame(phase: number, elapsed: number) {
  const light = lightTarget ?? {
    x: -130 * Math.cos(phase), y: -65 - 87 * Math.sin(phase * 2 + .68),
  };
  const ease = 1 - Math.exp(-elapsed / 130);
  portraitFrame.x += (light.x - portraitFrame.x) * ease;
  portraitFrame.y += (light.y - portraitFrame.y) * ease;
  if (portraitAngle === null && !gesture) {
    const facingFront = smooth(clamp((portraitFrame.reveal - .52) / .48));
    const look = Math.PI / 2 + .28 * Math.tanh(light.x / 120);
    portraitFrame.yaw += (look * facingFront - portraitFrame.yaw) * ease;
  }
  portraitFrame.pitch += (-.085 * Math.tanh((light.y + 55) / 105) - portraitFrame.pitch) * ease;
  portraitFrame.phase = phase;
  portraitFrame.reveal = Math.min(1, portraitFrame.reveal + elapsed / 2150);
}

function morphAt(progress: number) {
  // Switch targets only at full dispersion, so two logos never share the screen.
  if (progress < .1) {
    const hold = swipeFrom === 0 ? 0 : portraitEnd;
    const scatter = clamp((progress - hold) / (.1 - hold));
    return { index: 0, scatter, cachePortrait: !pointRenderer && swipeFrom === 0 && scatter > 0 };
  }
  const index = Math.max(1, Math.min(techSummaries.length, Math.round(progress * logoSteps)));
  const center = index / logoSteps;
  const start = index === 1 ? .1 : center - .125;
  const end = index === 3 ? .89 : center + .125;
  // Remove the hold on the shape the finger is leaving, in either direction.
  // Keep the settling time on the destination and the desktop timing intact.
  const left = swipeFrom === index ? center : center - .04;
  const right = swipeFrom === index ? center : center + .045;
  const approach = (left - progress) / (left - start);
  const departure = (progress - right) / (end - right);
  return { index, scatter: clamp(Math.max(approach, departure)) };
}

function revealLight(layer: HTMLElement, progress: number) {
  const rise = smooth(clamp(progress / lightRise));
  const fade = smooth(clamp((progress - lightFade) / (1 - lightFade)));
  const strength = rise * (1 - fade);
  layer.style.opacity = String(strength);
  layer.style.transform = 'scaleY(' + (.35 + .65 * rise) + ')';
  const first = layer === lights[0].layer;
  const page = first ? work : lab;
  // The first page starts exactly where the particle fade finishes, in either direction.
  const revealStart = first ? .25 : .12;
  const enter = smooth(clamp((progress - revealStart) / (first ? .24 : .29)));
  const leave = first ? smooth(clamp((progress - .79) / .18)) : smooth(clamp((progress - .65) / .23));
  const visibility = enter * (1 - leave);
  page.style.setProperty('--reveal', String(visibility));
  page.inert = guided && visibility < .2;
  if (!first) {
    const about = guided ? smooth(clamp((progress - .79) / .21)) : 1;
    footer.style.opacity = String(about);
    footer.style.transform = 'translateY(' + (28 * (1 - about)) + 'px)';
    footer.inert = about < .5;
  }
  if (first) {
    if (progress > 0 && progress < 1) prepareMovie();
    seekMovie(!guided ? 1 : smooth(clamp((progress - revealStart) / (.58 - revealStart))));
    const wasVisible = particleOpacity > 0;
    particleOpacity = 1 - smooth(clamp(progress / revealStart));
    if (wasVisible !== (particleOpacity > 0)) queueIdleMotion();
    field.style.setProperty('--particle-opacity', String(particleOpacity));
  }
}

function drawIntro() {
  if (!drawCanvas || particleOpacity === 0 || !artVisible || document.hidden) return;
  const morph = morphAt(playhead);
  lightMote.hidden = !lightTarget || morph.index > 0 || morph.scatter > 0 || portraitFrame.reveal < 1;
  if (!lightMote.hidden) {
    lightMote.style.transform = `translate(-50%, -50%) translate(${portraitFrame.x * size.zoom}px, ${portraitFrame.y * size.zoom}px)`;
  }
  if (pointRenderer) pointRenderer(morph);
  else drawCanvas(morph);
}

function stopIdleMotion() {
  if (idle !== undefined) cancelAnimationFrame(idle);
  idle = undefined;
}

function queueIdleMotion() {
  stopIdleMotion();
  if (!particles || reduce.matches || document.hidden || !artVisible || particleOpacity === 0) return;
  resolution.resetWindow();
  // Keep one clock through the morphs, including when scrolling backwards.
  let previous = performance.now();
  const advance = (now: number) => {
    if (resolution.sample(now - previous, swipeFrom !== null)) resizeSurface();
    const seconds = clamp((now - previous) / 1000);
    previous = now;
    const elapsed = Math.min(75, seconds * 1000);
    const phase = (portraitFrame.phase + elapsed / 8300 * Math.PI * 2) % (Math.PI * 2);
    if (playhead < .25) updatePortraitFrame(phase, elapsed);
    else portraitFrame.phase = phase;

    const ease = 1 - Math.exp(-elapsed / 80);
    if (lightTarget) {
      const follow = logoLight.strength < .01 ? 1 : ease;
      logoLight.x += (lightTarget.x - logoLight.x) * follow;
      logoLight.y += (lightTarget.y - logoLight.y) * follow;
    }
    logoLight.strength += ((lightTarget ? 1 : 0) - logoLight.strength) * ease;
    drawIntro();
    idle = requestAnimationFrame(advance);
  };
  idle = requestAnimationFrame(advance);
}

function refresh() {
  particleCanvas.hidden = !pointRenderer;
  canvas.hidden = !drawCanvas || Boolean(pointRenderer);
  if (!idle) drawIntro();
}

function layoutLogos() {
  // Match each target to its caption's layout, including stacked phone layouts.
  const bounds = field.getBoundingClientRect();
  chapters.forEach(({ slot }, i) => {
    const rect = slot.getBoundingClientRect();
    logoSlots[3 * i] = (rect.left + rect.width / 2 - bounds.left - size.width / 2) / size.zoom;
    logoSlots[3 * i + 1] = (rect.top + rect.height / 2 - bounds.top - size.centerY) / size.zoom;
    logoSlots[3 * i + 2] = rect.width / (size.zoom * [290, 246, 278][i]);
  });
}

function resizeSurface() {
  if (!particles) return;
  size.ratio = resolution.ratio;
  const surface = pointRenderer ? particleCanvas : canvas;
  const width = Math.round(size.width * size.ratio);
  const height = Math.round(size.height * size.ratio);
  if (surface.width !== width) surface.width = width;
  if (surface.height !== height) surface.height = height;
}

function resize() {
  const width = field.clientWidth;
  const height = field.clientHeight;
  if (!width || !height) return;
  resolution.configure(width, height, window.devicePixelRatio || 1, touch.matches);
  const centerY = height * .44;
  const zoom = Math.min(width / 365, Math.max(1, hero.clientHeight - 110) / 390);
  Object.assign(size, { width, height, centerY, zoom });
  layoutLogos();
  locateLight();
  resizeSurface();
  refresh();
}

function setupPointRenderer() {
  if (!gl || !particles || gl.isContextLost()) return;
  try {
    pointRenderer = createPointRenderer(gl, particles);
  } catch (error) {
    console.warn('Could not start the detailed particle renderer.', error);
  }
}

// Coalesce pointer events so only the hovered surface is measured and repainted.
let litGlass: HTMLElement | null = null;
let shineFrame = 0;
let shineX = 0, shineY = 0;
function clearShine() {
  if (!litGlass) return;
  cancelAnimationFrame(shineFrame);
  shineFrame = 0;
  // Leave the reflection at its last position while its opacity fades out.
  litGlass.classList.remove('is-lit');
  litGlass = null;
}

function paintShine() {
  shineFrame = 0;
  if (!litGlass) return;
  const bounds = litGlass.getBoundingClientRect();
  if (!bounds.width || !bounds.height || shineX < bounds.left || shineX > bounds.right ||
      shineY < bounds.top || shineY > bounds.bottom) return clearShine();
  litGlass.style.setProperty('--glass-x', (shineX - bounds.left) / bounds.width * 100 + '%');
  litGlass.style.setProperty('--glass-y', (shineY - bounds.top) / bounds.height * 100 + '%');
  litGlass.classList.add('is-lit');
}

function trackShine(event: PointerEvent) {
  if (!(event.currentTarget instanceof HTMLElement)) return;
  if (event.pointerType === 'touch' || !event.isPrimary || reduce.matches) return;
  if (litGlass !== event.currentTarget) {
    clearShine();
    litGlass = event.currentTarget;
  }
  shineX = event.clientX;
  shineY = event.clientY;
  if (!shineFrame) shineFrame = requestAnimationFrame(paintShine);
}
root.querySelectorAll<HTMLElement>('.pf-glass').forEach(surface => {
  surface.addEventListener('pointermove', trackShine);
  surface.addEventListener('pointerleave', clearShine);
  surface.addEventListener('pointercancel', clearShine);
});
window.addEventListener('blur', clearShine);

let activeChapter: number | undefined;
function positionTechnology(progress: number) {
  const active = Math.floor((progress - .14) * logoSteps);
  chapters.forEach(({ title, text, article }, i) => {
    if (active !== activeChapter) article.setAttribute('aria-hidden', String(i !== active));
    if (i !== active) return;
    const local = progress - (.14 + i / logoSteps);
    const heading = smooth(clamp(local / .06));
    const reveal = smooth(clamp((local - .035) / .07));
    const exit = smooth(clamp((local - .215) / .035));
    title.style.opacity = String(heading * (1 - exit));
    title.style.transform = 'translateY(' + (36 * (1 - heading) - 24 * exit) + 'px)';
    text.style.opacity = String(reveal * (1 - exit));
    text.style.transform = 'translateY(' + (44 * (1 - reveal) - 20 * exit) + 'px)';
  });
  activeChapter = active;
}

function positionArtwork(progress: number) {
  positionTechnology(progress);
  const easeBetween = (start: number, end: number) => smooth(clamp((progress - start) / (end - start)));
  copy.style.transform = `translate3d(0, ${-38.4 * easeBetween(.01, .12)}px, 0)`;
  copy.style.opacity = String(1 - easeBetween(.1, .155));
}

function renderAt(progress: number) {
  const wasInLights = scrollProgress >= lights[0].start;
  scrollProgress = guided ? clamp(progress) : 0;
  playhead = clamp(scrollProgress / introSpan);
  // Reset the panels once on return. The portrait and logo frames only need
  // the particle canvas and their own text.
  if (wasInLights || scrollProgress >= lights[0].start || scrollProgress === 0) {
    for (const light of lights) {
      revealLight(light.layer, clamp((scrollProgress - light.start) / (light.end - light.start)));
    }
  }
  // Finish the opening particle reveal gradually if the first scroll comes early.
  portraitFrame.reveal = reduce.matches ? 1 : Math.max(portraitFrame.reveal, smooth(clamp(playhead / .18)));
  if (playhead > portraitEnd) lightMote.hidden = true;
  const isPortrait = playhead <= portraitEnd;
  if (gesture && !isPortrait) endDrag({ pointerId: gesture.id });
  positionArtwork(playhead);
  locateLight();
  field.classList.toggle('is-portrait', isPortrait);
  refresh();
}

function setStage(index: number) {
  stageIndex = index;
  root.dataset.stage = names[index];
  if ((!guided || index >= 3) && !knot.hasAttribute('src')) knot.src = knot.dataset.src!;
}

// Measure GSAP callback gaps locally. Write to the overlay only after the
// transition, so the measurement doesn't add per-frame layout or paint work.
function measureTransition(output: HTMLElement, from: number, to: number) {
  let last = performance.now(), longest = 0, stalls = 0;
  return {
    sample() {
      const now = performance.now();
      const gap = now - last;
      last = now;
      longest = Math.max(longest, gap);
      if (gap > 50) stalls++;
    },
    report() {
      const renderer = pointRenderer ? 'WebGL' : drawCanvas ? 'Canvas' : 'Loading';
      output.textContent = `v4 · ${names[from]} → ${names[to]} · ${renderer} ${size.ratio.toFixed(1)}×\n`
        + `Max gap ${Math.round(longest)} ms · ${stalls} over 50 ms`;
    },
  };
}

// One gesture drives a complete GSAP transition. Only explicit navigation can interrupt it.
function goTo(index: number, options: { focusTarget?: HTMLElement; fromSwipe?: boolean } = {}) {
  if (!guided || !Number.isInteger(index) || index < 0 || index >= stops.length) return;
  const distance = Math.abs(stageIndex - index);
  if (transition) transition.progress(1);
  swipe = null;
  const measure = perf && distance === 1 ? measureTransition(perf, stageIndex, index) : null;
  swipeFrom = options.fromSwipe && stageIndex < logoSteps ? stageIndex : null;
  setStage(index);
  const finish = () => {
    measure?.report();
    transition = null;
    swipeFrom = null;
    options.focusTarget?.focus({ preventScroll: true });
  };
  if (!distance) {
    renderAt(stops[index]);
    finish();
  } else if (distance === 1) {
    const cursor = { progress: scrollProgress };
    transition = gsap.to(cursor, {
      progress: stops[index], duration: index === 6 ? 1.7 : index >= 4 ? 2.96 : 2.36,
      ease: swipeFrom === null ? 'sine.inOut' : 'none',
      onUpdate: () => {
        renderAt(cursor.progress);
        measure?.sample();
      },
      onComplete: finish,
    });
  } else {
    // A direct link skips intervening logos and crossfades at the requested stop.
    transition = gsap.timeline({ onComplete: finish })
      .to([scene, footer], { opacity: 0, duration: .36, ease: 'power1.in' })
      .call(() => renderAt(stops[index]))
      .fromTo([scene, footer], { opacity: 0 }, {
        opacity: (_, element) => element === footer && index !== 6 ? 0 : 1,
        duration: .84, ease: 'power2.out', immediateRender: false,
      });
  }
}

function step(direction: number) {
  if (guided && !transition) goTo(stageIndex + direction);
}

// Keep native scrolling inside the quiz or project details on short screens.
function canScrollInside(target: EventTarget | null, direction: number) {
  if (!(target instanceof Element)) return false;
  const panel = target.closest('.pf-page, .pf-footer');
  if (!panel) return false;
  return direction > 0 ? panel.scrollTop + panel.clientHeight < panel.scrollHeight - 1 : panel.scrollTop > 1;
}

function observeWheel() {
  let consumed = false;
  return ScrollTrigger.observe({
    target: root, type: 'wheel', preventDefault: true, tolerance: 12,
    ignoreCheck: event => !(event instanceof WheelEvent) || event.ctrlKey || event.metaKey ||
      Math.abs(event.deltaX) > Math.abs(event.deltaY) || canScrollInside(event.target, event.deltaY),
    onChangeY: ({ deltaY }) => {
      if (consumed) return;
      consumed = true;
      step(Math.sign(deltaY));
    },
    onStopDelay: .18,
    onStop: () => { consumed = false; },
  });
}

let swipe: { x: number; y: number; up: boolean; down: boolean } | null = null;
root.addEventListener('touchstart', event => {
  swipe = null;
  if (!guided || transition || event.touches.length !== 1 ||
      !(event.target instanceof Element) || event.target.closest('input, select, textarea')) return;
  const touch = event.touches[0];
  swipe = {
    x: touch.clientX, y: touch.clientY,
    up: canScrollInside(event.target, -1), down: canScrollInside(event.target, 1),
  };
}, { passive: true });
function trySwipe(touch: Touch) {
  if (!swipe) return;
  const dx = Math.abs(touch.clientX - swipe.x);
  const dy = swipe.y - touch.clientY;
  if (dx >= 18 && dx > Math.abs(dy)) {
    swipe = null;
    return;
  }
  if (Math.abs(dy) < 20 || Math.abs(dy) < 1.3 * dx) return;
  // Consume the entire gesture, including when a native panel reaches its edge.
  const scrollingPanel = dy > 0 ? swipe.down : swipe.up;
  swipe = null;
  if (!scrollingPanel && !transition) goTo(stageIndex + Math.sign(dy), { fromSwipe: true });
}
root.addEventListener('touchmove', event => {
  if (event.touches.length === 1) trySwipe(event.touches[0]);
  else swipe = null;
}, { passive: true });
root.addEventListener('touchend', event => {
  // Some short flicks cross the threshold only in the final event.
  if (!event.touches.length) trySwipe(event.changedTouches[0]);
  swipe = null;
}, { passive: true });
root.addEventListener('touchcancel', () => { swipe = null; });

document.addEventListener('keydown', event => {
  if (!guided || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
      !(event.target instanceof Element) || event.target.closest('input, select, textarea, [contenteditable]')) return;
  if (event.key === ' ' && event.target.closest('button, a')) return;
  const keys: Record<string, number> = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': event.shiftKey ? -1 : 1 };
  const direction = keys[event.key];
  if (direction && !canScrollInside(event.target, direction)) {
    event.preventDefault();
    if (!event.repeat) step(direction);
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    if (!event.repeat) goTo(event.key === 'Home' ? 0 : stops.length - 1);
  }
});

root.querySelectorAll<HTMLAnchorElement>('a[href^="#pf-"]').forEach(link => {
  link.addEventListener('click', event => {
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (guided) {
      const index = target === hero ? 0 : target === work ? 4 : target === lab ? 5 : 6;
      goTo(index, { focusTarget: target === work || target === lab ? target : undefined });
    } else if (target === hero) window.scrollTo({ top: 0, behavior: 'instant' });
    else target.scrollIntoView({ block: 'start' });
  });
});
function locateLight() {
  if (!scenePointer || !size.width || scrollProgress >= lights[0].start) {
    lightTarget = null;
    return;
  }
  const bounds = field.getBoundingClientRect();
  const x = ((scenePointer.x - bounds.left) * size.width / bounds.width - size.width / 2) / size.zoom;
  const y = ((scenePointer.y - bounds.top) * size.height / bounds.height - size.centerY) / size.zoom;
  lightTarget = {
    x: Math.max(-245, Math.min(245, x)),
    y: Math.max(-185, Math.min(185, y)),
  };
}

function trackLight(event: PointerEvent) {
  if (!event.isPrimary || scrollProgress >= lights[0].start || (event.pointerType === 'touch' && playhead <= portraitEnd)) return;
  scenePointer = { x: event.clientX, y: event.clientY };
  locateLight();
}
function clearLight() {
  scenePointer = lightTarget = null;
}
scene.addEventListener('pointermove', trackLight);
scene.addEventListener('pointerdown', trackLight);
scene.addEventListener('pointerleave', clearLight);
scene.addEventListener('pointercancel', clearLight);
scene.addEventListener('pointerup', event => {
  if (event.pointerType === 'touch') clearLight();
});
field.addEventListener('pointerdown', event => {
  if (playhead > portraitEnd || !event.isPrimary || event.button !== 0) return;
  gesture = {
    id: event.pointerId, x: event.clientX, y: event.clientY,
    yaw: portraitFrame.yaw, dragging: false,
  };
});
field.addEventListener('pointermove', event => {
  if (gesture?.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  if (!gesture.dragging) {
    if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy)) return;
    gesture.dragging = true;
    if (event.pointerType === 'touch') swipe = null;
    field.setPointerCapture(event.pointerId);
    field.classList.add('is-dragging');
  }
  const turnDistance = Math.min(size.width * .8, size.zoom * 405);
  portraitAngle = (gesture.yaw + dx * Math.PI * 2 / turnDistance) % (2 * Math.PI);
  portraitFrame.yaw = portraitAngle;
  portraitFrame.reveal = 1;
  if (!idle) drawIntro();
});
function endDrag(event: { pointerId: number }) {
  if (gesture?.id !== event.pointerId) return;
  const { id } = gesture;
  gesture = null;
  if (field.hasPointerCapture(id)) field.releasePointerCapture(id);
  field.classList.remove('is-dragging');
}
window.addEventListener('pointerup', endDrag);
field.addEventListener('pointercancel', endDrag);
field.addEventListener('lostpointercapture', event => {
  // A touch starts with implicit capture on the canvas. Its loss bubbles
  // when the field takes over the drag, even though the pointer is still down.
  if (event.target === field) endDrag(event);
});
particleCanvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  pointRenderer = undefined;
  stopIdleMotion();
  resizeSurface();
  refresh();
  queueIdleMotion();
});
particleCanvas.addEventListener('webglcontextrestored', () => {
  setupPointRenderer();
  stopIdleMotion();
  resizeSurface();
  refresh();
  queueIdleMotion();
});
document.addEventListener('visibilitychange', () => { queueIdleMotion(); refresh(); });
new IntersectionObserver(([entry]) => {
  if (artVisible === entry.isIntersecting) return;
  artVisible = entry.isIntersecting;
  queueIdleMotion();
  refresh();
}).observe(field);
new ResizeObserver(resize).observe(field);
touch.addEventListener('change', resize);
const layoutObserver = new ResizeObserver(() => { layoutLogos(); refresh(); });
chapters.forEach(({ article }) => layoutObserver.observe(article));
function applyMotionPreference() {
  clearShine();
  swipe = null;
  swipeFrom = null;
  stopIdleMotion();
  transition?.kill();
  transition = null;
  wheelObserver?.kill();
  wheelObserver = null;
  guided = !reduce.matches;
  root.classList.toggle('is-guided', guided);
  scene.style.opacity = '';
  if (guided) {
    scene.append(pages);
    wheelObserver = observeWheel();
  } else story.after(pages);
  setStage(0);
  renderAt(0);
  queueIdleMotion();
}
reduce.addEventListener('change', applyMotionPreference);
root.classList.add('is-ready');
applyMotionPreference();
resize();

// Navigation is available during generation. Draw the current stage without
// resetting a swipe or a direct jump that happened while the worker ran.
geometryReady.then(geometry => {
  particles = { ...geometry, spark, shard, logoSlots, logoLight, portraitFrame, size };
  drawCanvas = createCanvasRenderer(ctx, particles);
  setupPointRenderer();
  resize();
  queueIdleMotion();
  performance.mark('particles-ready');
}).catch(error => {
  console.error('Could not prepare the particle scene.', error);
});
