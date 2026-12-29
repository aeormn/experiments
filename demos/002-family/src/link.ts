/** Writes the family, and who is chosen, to the address. Reads them back. */

import { FEATURES, fits, isGrandparent, peopleOf, PLACES, type Family, type Slot, type Stranger } from './family';

/** Raise this when old links would be misread. They then open the first family instead. */
const VERSION = '3';

/** Seeds are below 2^32, which fits in seven characters. */
const write = (seed: number) => seed.toString(36).padStart(7, '0');
function read(text: string): number | null {
  const seed = /^[0-9a-z]{7}$/.test(text) ? parseInt(text, 36) : NaN;
  return seed < 2 ** 32 ? seed : null;
}

/** A grandparent has one seed, and then a character and a seed for each rerolled feature. A descendant has two seeds. */
function writeSlot(slot: Slot): string {
  if (!('seed' in slot)) return write(slot.father) + write(slot.mother);
  return write(slot.seed) + FEATURES.flatMap((id, i) => (slot.features[id] === undefined ? [] : [i.toString(36) + write(slot.features[id])])).join('');
}
function readSlot(text: string, index: number): Slot | null {
  const first = read(text.slice(0, 7));
  if (first === null) return null;
  const rest = text.slice(7);
  if (!isGrandparent(index)) {
    const second = read(rest);
    return second === null ? null : { father: first, mother: second };
  }
  if (rest.length % 8) return null;
  const features: Stranger['features'] = {};
  for (let i = 0; i < rest.length; i += 8) {
    const [id, seed] = [FEATURES[parseInt(rest[i], 36)], read(rest.slice(i + 1, i + 8))];
    if (!id || seed === null) return null;
    features[id] = seed;
  }
  return { seed: first, features };
}

export const encode = ({ lives, slots }: Family, chosen: number): string => [VERSION, write(lives), slots.map(writeSlot).join('~'), chosen].join('=');

export function decode(hash: string): { family: Family; chosen: number } | null {
  const [version, start = '', body = '', who] = hash.replace(/^#/, '').split('=');
  const lives = read(start);
  const parts = body.split('~');
  if (version !== VERSION || lives === null || parts.length !== PLACES.length) return null;
  const slots = parts.map(readSlot);
  if (!slots.every((slot) => slot !== null)) return null;
  const family = { lives, slots };
  return fits(peopleOf(family)) ? { family, chosen: PLACES[Number(who)] ? Number(who) : 0 } : null;
}
