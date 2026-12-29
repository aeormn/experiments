/**
 * Builds the published demos and the gallery into site/experiments/.
 * Only demos whose demo.json says "published": true are built, listed or copied.
 */

import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { findDemos, install, renderGallery, root } from './demos.mjs';

const out = join(root, 'site', 'experiments');
const demos = findDemos().filter((demo) => demo.published === true);

for (const { slug, folder } of demos) {
  if (!existsSync(join(folder, 'thumbnail.webp'))) throw new Error(`${slug}: thumbnail.webp is missing`);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const demo of demos) {
  const { slug, folder } = demo;
  console.log(`\n${slug}`);
  install(demo);
  execFileSync('npm', ['run', 'build'], { cwd: folder, stdio: 'inherit' });
  cpSync(join(folder, 'dist'), join(out, slug), { recursive: true });
  cpSync(join(folder, 'thumbnail.webp'), join(out, slug, 'thumbnail.webp'));
}

writeFileSync(join(out, 'index.html'), renderGallery(demos));
cpSync(join(root, 'gallery', 'style.css'), join(out, 'style.css'));
console.log(`\nBuilt ${demos.length} published demo${demos.length === 1 ? '' : 's'} into site/experiments/`);
