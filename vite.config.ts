import { defineConfig, loadEnv, type PreviewServer, type ViteDevServer } from 'vite';
import { getRequestListener } from '@hono/node-server';
import { createChat } from './server/chat.ts';
import { projects } from './src/data.ts';

function serveChat(server: ViteDevServer | PreviewServer) {
  const env = loadEnv(server.config.mode, server.config.envDir, 'AI_GATEWAY_API_KEY');
  const chat = createChat(env.AI_GATEWAY_API_KEY);
  const listener = getRequestListener((request, { incoming }) =>
    chat(request, incoming.socket.remoteAddress ?? 'local'), { overrideGlobalObjects: false });
  server.middlewares.use('/api/chat', listener);
}

export default defineConfig({
  plugins: [{
    name: 'local-chat',
    configureServer: serveChat,
    configurePreviewServer: serveChat,
  }, {
    name: 'portfolio-directory',
    transformIndexHtml(html) {
      const links = projects.map(({ title, url }) => `<a href="${url}">${title} ↗</a>`);
      return html.replace('<!-- project-directory -->',
        `<nav class="pf-directory-fallback" aria-label="Projects"><h2>Selected work</h2>${links.join('\n')}</nav>`);
    },
  }],
});
