/** Writes the family, and who is chosen, to the address. Reads them back. */

import { GENES, VERSIONS, type GeneEdits } from '../../../components/portraits/genetics';
import { GENE_TRAITS } from '../../../components/portraits/traits';
import { drawn, isOriginal, mostOf, PLACES, type Family, type Passed, type Slot } from './family';

/** Raise this when old links would be misread. They then open the first family instead. */
const VERSION = '2';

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

/** One digit for each feature, from the mother and then from the father. */
const writePassed = ({ mother, father }: Passed) => [...mother, ...father].join('');
function readPassed(text: string): Passed | null {
  const count = GENE_TRAITS.length;
  if (text.length !== 2 * count || !/^\d*$/.test(text)) return null;
  const digits = Array.from(text, Number);
  if (digits.some((digit, i) => digit > mostOf(GENE_TRAITS[i % count]))) return null;
  return { mother: digits.slice(0, count), father: digits.slice(count) };
}

/** What a seed already decides is left out, which keeps links short. */
const writeSlot = (slot: Slot) => `${slot.seed.toString(36)}.${isOriginal(slot) ? '' : 'passed' in slot ? writePassed(slot.passed) : writeGenes(slot.genes)}`;
function readSlot(text: string, index: number): Slot | null {
  const [start, changes = ''] = text.split('.');
  if (!/^[0-9a-z]{1,7}$/.test(start)) return null;
  const seed = parseInt(start, 36) >>> 0;
  if (!PLACES[index]?.parents) {
    const genes = readGenes(changes);
    return genes && { seed, genes };
  }
  const passed = changes ? readPassed(changes) : drawn(seed);
  return passed && { seed, passed };
}

export const encode = (family: Family, chosen: number): string => `${VERSION}=${family.map(writeSlot).join('~')}=${chosen}`;

export function decode(hash: string): { family: Family; chosen: number } | null {
  const [version, body, who] = hash.replace(/^#/, '').split('=');
  if (version !== VERSION || !body) return null;
  const family = body.split('~').map(readSlot);
  if (family.length !== PLACES.length || !family.every((slot) => slot !== null)) return null;
  return { family, chosen: PLACES[Number(who)] ? Number(who) : 0 };
}
