/**
 * Builds the published demos and the gallery into site/experiments/.
 *
 *   node scripts/build-site.mjs
 *   python3 -m http.server -d site     then open /experiments/
 *
 * Only demos whose demo.json says "published": true are built, listed or copied.
 */

import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const out = join(root, 'site', 'experiments');

const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const day = (date) => new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));

const demos = readdirSync(join(root, 'demos'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && existsSync(join(root, 'demos', entry.name, 'demo.json')))
  .map(({ name: slug }) => ({ slug, folder: join(root, 'demos', slug), ...JSON.parse(readFileSync(join(root, 'demos', slug, 'demo.json'), 'utf8')) }))
  .filter((demo) => demo.published === true)
  .sort((a, b) => b.created.localeCompare(a.created) || b.slug.localeCompare(a.slug));

for (const { slug, title, description, created, updated, folder } of demos) {
  if (!/^\d{3}-[a-z0-9-]+$/.test(slug)) throw new Error(`${slug}: folders are named like 001-portraits`);
  if (!title || !description || !created || !updated) throw new Error(`${slug}: demo.json is incomplete`);
  if (!existsSync(join(folder, 'thumbnail.webp'))) throw new Error(`${slug}: thumbnail.webp is missing`);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const { slug, folder } of demos) {
  console.log(`\n${slug}`);
  for (const args of [['ci'], ['run', 'build']]) execFileSync('npm', args, { cwd: folder, stdio: 'inherit' });
  cpSync(join(folder, 'dist'), join(out, slug), { recursive: true });
  cpSync(join(folder, 'thumbnail.webp'), join(out, slug, 'thumbnail.webp'));
}

const entries = demos.map(({ slug, title, description, created, updated }) => {
  const dates = `Created ${day(created)}, updated ${day(updated)}`;
  return `<a class="entry" href="${slug}/">
        <img src="${slug}/thumbnail.webp" alt="" width="1200" height="1000" />
        <h2><span>${slug.slice(0, 3)}</span>${escape(title)}</h2>
        <p>${escape(description)}</p>
        <p class="dates">${dates}</p>
      </a>`;
});
const page = readFileSync(join(root, 'gallery', 'index.html'), 'utf8');
writeFileSync(join(out, 'index.html'), page.replace('<!-- entries -->', () => entries.join('\n      ')));
cpSync(join(root, 'gallery', 'style.css'), join(out, 'style.css'));
console.log(`\nBuilt ${demos.length} published demo${demos.length === 1 ? '' : 's'} into site/experiments/`);
