/** Writes the family, and who is open, to the address. Reads them back. */

import { PLACES, type Family, type Grafts } from './family';
import { GENES, VERSIONS, type GeneEdits } from '../../../components/portraits/genetics';
import type { Choices } from '../../../components/portraits/person';
import { GENE_TRAITS, LIFE_TRAITS, trait } from '../../../components/portraits/traits';

/** Raise this when old links would be misread. They then open the first family instead. */
const VERSION = '5';
/** Each choice takes four characters: which one, its variant, and two for the strength. */
const STEPS = 100;
const writeLife = (choices: Choices): string =>
  LIFE_TRAITS.flatMap((id, i) => {
    const choice = choices[id];
    if (!choice) return [];
    // Ages are whole years. Other strengths are kept to a hundredth.
    return [i.toString(36) + choice.v.toString(36) + Math.round(id === 'age' ? choice.s : choice.s * STEPS).toString(36).padStart(2, '0')];
  }).join('');

function readLife(text: string): Choices | null {
  if (text.length % 4 !== 0 || !/^[0-9a-z]*$/.test(text)) return null;
  const choices: Choices = {};
  for (let i = 0; i < text.length; i += 4) {
    const id = LIFE_TRAITS[parseInt(text[i], 36)];
    const v = parseInt(text[i + 1], 36);
    if (!id || !trait(id).variants[v]) return null;
    const amount = parseInt(text.slice(i + 2, i + 4), 36);
    const { min, max } = trait(id).strength ?? { min: 0, max: 2 };
    choices[id] = { v, s: Math.min(max, Math.max(min, id === 'age' ? amount : amount / STEPS)) };
  }
  return choices;
}

/** Each kept feature takes eight characters: which one, and the seed its genes come from. */
const writeGrafts = (grafts: Grafts): string => GENE_TRAITS.flatMap((id, i) => (grafts[id] === undefined ? [] : [i.toString(36) + grafts[id].toString(36).padStart(7, '0')])).join('');
function readGrafts(text: string): Grafts | null {
  if (text.length % 8 !== 0 || !/^[0-9a-z]*$/.test(text)) return null;
  const grafts: Grafts = {};
  for (let i = 0; i < text.length; i += 8) {
    const id = GENE_TRAITS[parseInt(text[i], 36)];
    if (!id) return null;
    grafts[id] = parseInt(text.slice(i + 1, i + 8), 36) >>> 0;
  }
  return grafts;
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
  return `${VERSION}=${family.map((s) => [s.seed.toString(36), writeGrafts(s.grafts), writeLife(s.kept), writeGenes(s.genes), writeLife(s.life)].join('.')).join('~')}${open === null ? '' : `=${open}`}`;
}

export function decode(hash: string): { family: Family; open: number | null } | null {
  const [version, body, who] = hash.replace(/^#/, '').split('=');
  if (version !== VERSION || !body) return null;
  const family: Family = [];
  for (const part of body.split('~')) {
    const [seed, grafts = '', kept = '', genes = '', life = ''] = part.split('.');
    const number = parseInt(seed, 36);
    const [d, k, g, l] = [readGrafts(grafts), readLife(kept), readGenes(genes), readLife(life)];
    if (!Number.isFinite(number) || !d || !k || !g || !l) return null;
    family.push({ seed: number >>> 0, grafts: d, kept: k, genes: g, life: l });
  }
  if (family.length !== PLACES.length) return null;
  return { family, open: who !== undefined && who !== '' && PLACES[Number(who)] ? Number(who) : null };
}
