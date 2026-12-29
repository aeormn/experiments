/** What the site is made of: the demos, and the gallery page that lists them. */

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const root = join(import.meta.dirname, '..');

const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const day = (date) => new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));

/** Every demo with a demo.json, drafts included, in the order of their numbers. */
export function findDemos() {
  const demos = readdirSync(join(root, 'demos'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(root, 'demos', entry.name, 'demo.json')))
    .map(({ name: slug }) => ({ slug, folder: join(root, 'demos', slug), ...JSON.parse(readFileSync(join(root, 'demos', slug, 'demo.json'), 'utf8')) }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
  for (const { slug, title, description, created, updated } of demos) {
    if (!/^\d{3}-[a-z0-9-]+$/.test(slug)) throw new Error(`${slug}: folders are named like 001-portrait`);
    if (!title || !description || !created || !updated) throw new Error(`${slug}: demo.json is incomplete`);
  }
  return demos;
}

export function renderGallery(demos) {
  const entries = demos.map(({ slug, title, description, created, updated, published }) => {
    const dates = `Created ${day(created)}, updated ${day(updated)}`;
    return `<a class="entry" href="${slug}/">
        <img src="${slug}/thumbnail.webp" alt="" width="1200" height="1000" />
        <h2><span>${slug.slice(0, 3)}</span>${escape(title)}</h2>
        <p>${escape(description)}</p>
        <p class="dates">${published === true ? '' : 'Draft. '}${dates}</p>
      </a>`;
  });
  const page = readFileSync(join(root, 'gallery', 'index.html'), 'utf8');
  return page.replace('<!-- entries -->', () => entries.join('\n      '));
}

/** Whether the installed libraries are the ones that the lockfile asks for. */
function isInstalled(folder) {
  const read = (path) => JSON.parse(readFileSync(join(folder, path), 'utf8')).packages;
  if (!existsSync(join(folder, 'node_modules', '.package-lock.json'))) return false;
  const [wanted, present] = [read('package-lock.json'), read('node_modules/.package-lock.json')];
  // Optional packages for other systems are never installed.
  return Object.keys(wanted).every((path) => !path || (present[path] ? present[path].version === wanted[path].version : wanted[path].optional === true))
    && Object.keys(present).every((path) => wanted[path]);
}

/** Installs the libraries of a demo if they are missing or out of date. */
export function install({ slug, folder }) {
  if (isInstalled(folder)) return;
  console.log(`Installing the libraries of ${slug}`);
  execFileSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: folder, stdio: 'inherit' });
}
