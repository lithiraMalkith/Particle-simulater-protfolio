import { projects, macbook, particleDemo } from './data';
import { randomFactory } from './engine/math';

export function setupWork(work: HTMLElement, footer: HTMLElement) {
  const movie = work.querySelector<HTMLVideoElement>('video')!;
  const study = work.querySelector<HTMLCanvasElement>('canvas')!;
  const featured = footer.querySelector<HTMLElement>('.pf-featured')!;
  for (const project of projects.slice(0, 3)) {
    const link = document.createElement('a');
    link.href = project.url;
    link.textContent = project.title;
    link.target = '_blank';
    link.rel = 'noopener';
    featured.append(link);
  }
  const preview = work.querySelector<HTMLImageElement>('img')!;
  const picker = work.querySelector<HTMLSelectElement>('select')!;
  projects.forEach(project => picker.add(new Option(project.title)));
  picker.addEventListener('change', () => showProject(picker.selectedIndex));
  const source = work.querySelector<HTMLAnchorElement>('.pf-source')!;
  let projectIndex = 0;
  let studyReady = false;
  function showProject(index: number) {
    projectIndex = (index + projects.length) % projects.length;
    const project = projects[projectIndex];
    picker.selectedIndex = projectIndex;
    work.querySelector<HTMLElement>('h2 span')!.textContent = project.title;
    work.querySelector<HTMLElement>('.pf-description')!.textContent = project.description;
    work.querySelector<HTMLAnchorElement>('.pf-launch')!.href = project.url;
    source.hidden = !project.source;
    if (project.source) source.href = project.source;
    movie.hidden = project !== macbook;
    study.hidden = project !== particleDemo;
    preview.hidden = !project.image;
    if (project === particleDemo) paintStudy();
    if (project.image) {
      preview.src = project.image;
      preview.alt = project.title + ' homepage';
    }
  }
  work.addEventListener('keydown', event => {
    if (event.target === picker || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight') showProject(projectIndex + 1);
    if (event.key === 'ArrowLeft') showProject(projectIndex - 1);
  });
  work.querySelectorAll<HTMLButtonElement>('.pf-cycle').forEach((button, index) => {
    button.addEventListener('click', () => showProject(projectIndex + (index ? 1 : -1)));
  });
  showProject(0);

  function paintStudy() {
    if (studyReady) return;
    studyReady = true;
    // A still point cloud keeps the comparison preview independent of WebGL.
    const dots = study.getContext('2d')!;
    const jitter = randomFactory(183);
    for (let i = 0; i < 6300; i++) {
      const x = jitter() * 2 - 1;
      const a = jitter() * Math.PI * 2;
      const envelope = Math.cos(x * Math.PI / 2);
      const y = Math.sin(6 * x + .9 * Math.cos(a)) * 78 + Math.sin(a) * 48 + jitter() * 10;
      dots.fillStyle = i % 9 ? '#21d4ff' : '#fff';
      dots.globalAlpha = envelope * (.25 + .75 * jitter());
      const radius = 1 + 2.5 * jitter();
      dots.fillRect(550 + x * 500, 160 + y, radius, radius);
    }
  }

  // Prepare the clip only as Work approaches. Keep the last requested frame
  // until the browser has enough metadata to seek.
  let requested = 1;
  function prepareMovie() {
    if (movie.hasAttribute('src')) return;
    movie.poster = '/macbook.webp';
    movie.preload = 'auto';
    movie.src = movie.dataset.src!;
  }
  function seekMovie(progress: number) {
    requested = progress;
    if (!Number.isFinite(movie.duration)) return;
    const time = Math.min(movie.duration - .05, movie.duration * progress);
    if (Math.abs(movie.currentTime - time) > .04) movie.currentTime = time;
  }
  movie.addEventListener('loadedmetadata', () => seekMovie(requested));
  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting) && !work.closest('.is-guided')) {
      prepareMovie();
      observer.disconnect();
    }
  }, { rootMargin: '300px' });
  observer.observe(work);
  return { prepareMovie, seekMovie };
}
