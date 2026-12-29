/** Writes the family, and who is open, to the address. Reads them back. */

import { PLACES, type Family } from './family';
import { GENES, VERSIONS, type GeneEdits } from '../../../components/portraits/genetics';

/** Raise this when old links would be misread. They then open the first family instead. */
const VERSION = '1';
/** Each changed gene takes three characters: two for its place, and its version. */
const writeGenes = (genes: GeneEdits) => Object.entries(genes).map(([i, version]) => Number(i).toString(36).padStart(2, '0') + version.toString(36)).join('');
function readGenes(text: string): GeneEdits | null {
  if (text.length % 3 !== 0 || !/^[0-9a-z]*$/.test(text)) return null;
  const genes: Record<number, number> = {};
  for (let i = 0; i < text.length; i += 3) {
    const [place, version] = [parseInt(text.slice(i, i + 2), 36), parseInt(text[i + 2], 36)];
    if (place >= 2 * GENES || version >= VERSIONS) return null;
    genes[place] = version;
  }
  return genes;
}

/** `open` is the person on the page, or null for the whole family. */
export function encode(family: Family, open: number | null = null): string {
  return `${VERSION}=${family.map((s) => `${s.seed.toString(36)}.${writeGenes(s.genes)}`).join('~')}${open === null ? '' : `=${open}`}`;
}

export function decode(hash: string): { family: Family; open: number | null } | null {
  const [version, body, who] = hash.replace(/^#/, '').split('=');
  if (version !== VERSION || !body) return null;
  const family: Family = [];
  for (const part of body.split('~')) {
    const [seed, changes = ''] = part.split('.');
    const [number, genes] = [parseInt(seed, 36), readGenes(changes)];
    if (!Number.isFinite(number) || !genes) return null;
    family.push({ seed: number >>> 0, genes });
  }
  if (family.length !== PLACES.length) return null;
  return { family, open: who !== undefined && who !== '' && PLACES[Number(who)] ? Number(who) : null };
}
