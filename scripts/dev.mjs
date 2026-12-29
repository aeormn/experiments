/**
 * Runs the gallery and every demo at one address, laid out as on the published
 * site. Drafts are included. Pages reload when their code or a component changes.
 *
 *   npm run dev
 *   npm run dev -- --host     to open it on a phone too
 */

import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { findDemos, install, renderGallery, root } from './demos.mjs';
import { BASE, listen, missing, redirect, send, sendFile } from './serve.mjs';

const running = new Map();

/** Each demo runs on its own copy of Vite, with its own settings and libraries. */
function run(demo) {
  if (!running.has(demo.slug)) {
    const starting = start(demo);
    running.set(demo.slug, starting);
    // After a failure, the next visit tries again.
    starting.catch(() => running.delete(demo.slug));
  }
  return running.get(demo.slug);
}
async function start(demo) {
  install(demo);
  const vite = join(demo.folder, 'node_modules', 'vite');
  const entry = JSON.parse(readFileSync(join(vite, 'package.json'), 'utf8')).exports['.'];
  const { createServer: createVite } = await import(pathToFileURL(join(vite, entry)));
  return createVite({
    root: demo.folder,
    base: `${BASE}${demo.slug}/`,
    server: { middlewareMode: true, ws: { server } },
    clearScreen: false,
  });
}

async function answer(request, response) {
  const path = new URL(request.url, 'http://localhost').pathname;
  if (path === '/' || path === BASE.slice(0, -1)) return redirect(response, BASE);
  if (!path.startsWith(BASE)) return missing(response);
  const [slug, ...rest] = path.slice(BASE.length).split('/');
  if (!slug || slug === 'index.html') return send(response, renderGallery(findDemos()));
  if (slug === 'style.css') return sendFile(response, join(root, 'gallery', 'style.css'));
  // Demos are looked up on every visit, so that a new one appears without a restart.
  const demo = findDemos().find((d) => d.slug === slug);
  if (!demo) return missing(response);
  if (!rest.length) return redirect(response, `${BASE}${slug}/`);
  if (rest.join('/') === 'thumbnail.webp') return sendFile(response, join(demo.folder, 'thumbnail.webp'));
  (await run(demo)).middlewares(request, response, () => missing(response));
}

const server = createServer((request, response) => {
  answer(request, response).catch((error) => {
    console.error(error);
    if (response.headersSent) response.end();
    else send(response, String(error.message ?? error), '.md', 500);
  });
});

for (const demo of findDemos()) {
  // One broken demo should not keep the others from running.
  await run(demo).catch((error) => console.error(`${demo.slug} did not start: ${error.message}`));
}
await listen(server, 5173);
