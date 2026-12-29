/** The parts that both local servers share. */

import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { extname } from 'node:path';

/** The same address as on the published site. */
export const BASE = '/experiments/';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.md': 'text/plain; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg',
};

export function send(response, body, type = '.html', status = 200) {
  response.writeHead(status, { 'content-type': TYPES[type] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
  response.end(body);
}
export const redirect = (response, to) => response.writeHead(302, { location: to }).end();
export const missing = (response) => send(response, 'Not found', '.md', 404);

export async function sendFile(response, path) {
  try {
    send(response, await readFile(path), extname(path));
  } catch {
    missing(response);
  }
}

/** Starts on the first free port from `port` up. With --host, phones on the same network can open it too. */
export async function listen(server, port) {
  const shared = process.argv.includes('--host');
  for (;; port++) {
    const error = await new Promise((done) => {
      server.once('error', done);
      server.listen(port, shared ? '0.0.0.0' : 'localhost', () => {
        server.off('error', done);
        done(null);
      });
    });
    if (!error) break;
    if (error.code !== 'EADDRINUSE') throw error;
  }
  console.log(`\n  http://localhost:${port}${BASE}`);
  if (shared) {
    const addresses = Object.values(networkInterfaces()).flat().filter(({ family, internal }) => family === 'IPv4' && !internal);
    for (const { address } of addresses) console.log(`  http://${address}:${port}${BASE}`);
  }
  console.log('');
}
