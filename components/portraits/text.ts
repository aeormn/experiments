/** Stores a whole character as a short text, for links and files. */

import { GENES, type Genome } from './genetics';
import { EXPRESSIONS, type Character, type Choice, type Choices, type Life } from './person';
import { LIFE_TRAITS, trait, type LifeTrait } from './traits';

/** Raise this when old texts would be misread. They are then refused. */
const VERSION = '1';
const STEPS = 100;

/** Two genes share a byte, so a genome takes 200 bytes. */
function packGenome({ mother, father }: Genome): string {
  const genes = [...mother, ...father];
  const bytes = Array.from({ length: GENES }, (_, i) => String.fromCharCode(genes[2 * i] * 16 + genes[2 * i + 1]));
  return btoa(bytes.join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unpackGenome(text: string): Genome | null {
  if (!/^[\w-]+$/.test(text) || text.length !== Math.ceil((GENES * 4) / 3)) return null;
  const bytes = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const genes = Array.from(bytes, (c) => [c.charCodeAt(0) >> 4, c.charCodeAt(0) & 15]).flat();
  return { mother: Uint8Array.from(genes.slice(0, GENES)), father: Uint8Array.from(genes.slice(GENES)) };
}

/** Three characters for each choice: its variant, and two for the strength. */
const packChoice = (id: LifeTrait, { v, s }: Choice): string =>
  // Ages are whole years. Other strengths are kept to a hundredth.
  v.toString(36) + Math.round(id === 'age' ? s : s * STEPS).toString(36).padStart(2, '0');

function unpackLife(text: string): Life | null {
  const [, sex, mood, seed, choices] = /^([mf])([0-9a-z])([0-9a-z]{7})([0-9a-z]*)$/.exec(text) ?? [];
  const expression = EXPRESSIONS[parseInt(mood, 36)];
  if (!expression || choices.length !== 3 * LIFE_TRAITS.length) return null;
  const read: Choices = {};
  for (const [i, id] of LIFE_TRAITS.entries()) {
    const v = parseInt(choices[3 * i], 36);
    if (!trait(id).variants[v]) return null;
    const amount = parseInt(choices.slice(3 * i + 1, 3 * i + 3), 36);
    const { min, max } = trait(id).strength ?? { min: 0, max: 2 };
    read[id] = { v, s: Math.min(max, Math.max(min, id === 'age' ? amount : amount / STEPS)) };
  }
  return { ...(read as Record<LifeTrait, Choice>), male: sex === 'm', seed: parseInt(seed, 36) >>> 0, expression };
}

export function writeCharacter({ genome, life }: Character): string {
  const choices = LIFE_TRAITS.map((id) => packChoice(id, life[id])).join('');
  return [VERSION, packGenome(genome), (life.male ? 'm' : 'f') + EXPRESSIONS.indexOf(life.expression).toString(36) + life.seed.toString(36).padStart(7, '0') + choices].join('.');
}

export function readCharacter(text: string): Character | null {
  const [version, genes, rest, ...more] = text.split('.');
  if (version !== VERSION || !genes || !rest || more.length) return null;
  const [genome, life] = [unpackGenome(genes), unpackLife(rest)];
  return genome && life && { genome, life };
}
