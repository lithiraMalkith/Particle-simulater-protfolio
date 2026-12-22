import { projects, macbook } from './data';

export function setupWork(work: HTMLElement, footer: HTMLElement) {
  const movie = work.querySelector<HTMLVideoElement>('video')!;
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
    if (!movie.hidden) prepareMovie();
    preview.hidden = !project.image;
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

  // Remember the scroll position until the selected video has metadata.
  let requested = 1;
  function prepareMovie() {
    if (movie.hasAttribute('src')) return seekMovie(requested);
    movie.poster = '/macbook.webp';
    movie.preload = 'auto';
    movie.src = movie.dataset.src!;
  }
  function seekMovie(progress: number) {
    requested = progress;
    if (movie.hidden || !Number.isFinite(movie.duration)) return;
    const time = Math.min(movie.duration - .05, movie.duration * progress);
    if (Math.abs(movie.currentTime - time) > .04) movie.currentTime = time;
  }
  movie.addEventListener('loadedmetadata', () => seekMovie(requested));
  return { seekMovie };
}
