import { defineConfig } from 'vite';
import { projects } from './src/data.ts';

export default defineConfig({
  plugins: [{
    name: 'portfolio-directory',
    transformIndexHtml(html) {
      const links = projects.map(({ title, url }) => `<a href="${url}">${title} ↗</a>`);
      return html.replace('<!-- project-directory -->',
        `<nav class="pf-directory-fallback" aria-label="Projects"><h2>Selected work</h2>${links.join('\n')}</nav>`);
    },
  }],
});
