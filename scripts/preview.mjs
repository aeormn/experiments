/** Builds the published site and serves it, for a last look before publishing. */

import { createServer } from 'node:http';
import { join, normalize } from 'node:path';
import './build-site.mjs';
import { root } from './demos.mjs';
import { BASE, listen, missing, redirect, sendFile } from './serve.mjs';

const site = join(root, 'site');

const server = createServer((request, response) => {
  let path;
  try {
    path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    return missing(response);
  }
  if (path === '/' || path === BASE.slice(0, -1)) return redirect(response, BASE);
  const file = normalize(join(site, path.endsWith('/') ? `${path}index.html` : path));
  if (!file.startsWith(join(site, BASE))) return missing(response);
  // Like GitHub Pages, a folder needs its slash.
  if (!/\.[a-z0-9]+$/i.test(file)) return redirect(response, `${path}/`);
  sendFile(response, file);
});

await listen(server, 4173);
