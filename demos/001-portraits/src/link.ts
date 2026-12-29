/** Writes the family, and who is open, to the address. Reads them back. */

import { PLACES, type Family } from './family';
import { GENES, VERSIONS, type GeneEdits } from '../../../components/portraits/genetics';
import type { Choices } from '../../../components/portraits/person';
import { TRAIT_IDS, trait } from '../../../components/portraits/traits';

/** Raise this when old links would be misread. They then open the first family instead. */
const VERSION = '4';
/**
 * Each choice takes four characters: trait, variant, and two for the strength. If
 * the genes were kept from someone else, the variant is shifted by 18, and seven more
 * characters give their seed.
 */
const STEP = 10;
const KEPT = 18;

function write(choices: Choices): string {
  return TRAIT_IDS.flatMap((id, i) => {
    const choice = choices[id];
    if (!choice) return [];
    // Ages are whole years. Other strengths are kept to a hundredth.
    const amount = Math.round(id === 'age' ? choice.s : choice.s * STEP * 10);
    const from = choice.from === undefined ? '' : choice.from.toString(36).padStart(7, '0');
    return [i.toString(36) + (choice.v + (from ? KEPT : 0)).toString(36) + amount.toString(36).padStart(2, '0') + from];
  }).join('');
}

function read(text: string): Choices | null {
  if (!/^[0-9a-z]*$/.test(text)) return null;
  const choices: Choices = {};
  for (let i = 0; i < text.length; ) {
    const digit = parseInt(text[i + 1], 36);
    const from = digit >= KEPT ? parseInt(text.slice(i + 4, i + 11), 36) >>> 0 : undefined;
    const end = i + (from === undefined ? 4 : 11);
    if (end > text.length) return null;
    const id = TRAIT_IDS[parseInt(text[i], 36)];
    const v = from === undefined ? digit : digit - KEPT;
    if (!id || !trait(id).variants[v]) return null;
    const amount = parseInt(text.slice(i + 2, i + 4), 36);
    const { min, max } = trait(id).strength ?? { min: 0, max: 2 };
    const s = id === 'age' ? amount : amount / (STEP * 10);
    choices[id] = { v, s: Math.min(max, Math.max(min, s)), ...(from === undefined ? {} : { from }) };
    i = end;
  }
  return choices;
}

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

/** `open` is the person being edited, or null for the whole family. */
export function encode(family: Family, open: number | null = null): string {
  return `${VERSION}=${family.map((s) => [s.seed.toString(36), write(s.kept), write(s.edits), writeGenes(s.genes)].join('.')).join('~')}${open === null ? '' : `=${open}`}`;
}

export function decode(hash: string): { family: Family; open: number | null } | null {
  const [version, body, who] = hash.replace(/^#/, '').split('=');
  if (version !== VERSION || !body) return null;
  const family: Family = [];
  for (const part of body.split('~')) {
    const [seed, kept, edits, genes] = part.split('.');
    const number = parseInt(seed, 36);
    const [k, e, g] = [read(kept ?? ''), read(edits ?? ''), readGenes(genes ?? '')];
    if (!Number.isFinite(number) || !k || !e || !g) return null;
    family.push({ seed: number >>> 0, kept: k, edits: e, genes: g });
  }
  if (family.length !== PLACES.length) return null;
  return { family, open: who !== undefined && who !== '' && PLACES[Number(who)] ? Number(who) : null };
}
