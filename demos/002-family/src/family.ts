/** Three generations. The grandparents are strangers, and everyone else descends from them. */

import { setLook } from '../../../components/portraits/change';
import { founder, PLACES as GENE_PLACES, placesOf } from '../../../components/portraits/genes';
import { GENES, pass, rewrite, shuffle, type GeneEdits, type Genome, type Shuffle } from '../../../components/portraits/genetics';
import { difference, personOf, randomLife, striking, type Person } from '../../../components/portraits/person';
import { Rng } from '../../../components/portraits/rng';
import { ANCESTRIES, GENE_TRAITS, type Ancestry, type FaceTrait, type GeneTrait, type Look } from '../../../components/portraits/traits';

export const SIDES = ['mother', 'father'] as const;
/** Which parent a copy came from. */
export type Side = (typeof SIDES)[number];

/** A grandparent: a seed, and the genes that were changed. */
export interface Stranger {
  seed: number;
  genes: GeneEdits;
}
/**
 * What each parent passed on, in the order of GENE_TRAITS. A feature travels whole: 0 is
 * the copy from the parent's own mother, and 1 the one from their father. Skin tone has
 * several genes, so there it is how many came from the father.
 */
export type Passed = Readonly<Record<Side, readonly number[]>>;
/** A descendant. The seed decides their life, and what they inherit until that is changed. */
export interface Child {
  seed: number;
  passed: Passed;
}
export type Slot = Stranger | Child;
/** One slot for each place, in the same order. */
export type Family = Slot[];

/**
 * A person who also knows where each of their genes came from. The grandparents have
 * eight copies of every gene between them, numbered by place and then by side.
 */
export interface Relative extends Person {
  origins: Genome;
}

export interface Place {
  role: string;
  male: boolean;
  /** Each parent is old enough for the children below. */
  ages: readonly [number, number];
  /** Places of the mother and father. Without them, the person is a stranger. */
  parents?: readonly [mother: number, father: number];
}

/** Older generations come first, so parents are always ready before their children. */
export const PLACES: readonly Place[] = [
  { role: 'Grandfather', male: true, ages: [71, 83] },
  { role: 'Grandmother', male: false, ages: [71, 83] },
  { role: 'Grandfather', male: true, ages: [71, 83] },
  { role: 'Grandmother', male: false, ages: [71, 83] },
  { role: 'Father', male: true, ages: [44, 52], parents: [1, 0] },
  { role: 'Mother', male: false, ages: [44, 52], parents: [3, 2] },
  { role: 'Son', male: true, ages: [18, 26], parents: [5, 4] },
  { role: 'Daughter', male: false, ages: [18, 26], parents: [5, 4] },
  { role: 'Son', male: true, ages: [18, 26], parents: [5, 4] },
  { role: 'Daughter', male: false, ages: [18, 26], parents: [5, 4] },
];

/** A stranger's seed decides their people first, and then their genes. */
const ancestryOf = (rng: Rng) => ANCESTRIES[Math.floor(rng.next() * ANCESTRIES.length)];
/** How often a couple comes from one people. Otherwise every family would blend into the same middle. */
const SHARED = 0.6;

/** The genes of skin tone, with the strongest in the middle, so that no end of a slider jumps. */
const TONE = (([strongest, ...rest]) => [...rest.slice(0, 4), strongest, ...rest.slice(4)])(GENE_PLACES.amounts.tone);
/** The highest number that `Passed` can hold for a feature. */
export const mostOf = (id: GeneTrait) => (id === 'skinTone' ? TONE.length : 1);

/** What chance passes on. A seed always gives the same. */
export function drawn(seed: number): Passed {
  const rng = new Rng(seed);
  const strand = () => {
    const from = shuffle(rng.seed());
    // The strongest gene of a feature decides for all of it.
    return GENE_TRAITS.map((id) => (id === 'skinTone' ? TONE.reduce((sum, i) => sum + from[i], 0) : from[placesOf(id)[0]]));
  };
  return { mother: strand(), father: strand() };
}

function shuffleOf(passed: readonly number[]): Shuffle {
  const from = new Uint8Array(GENES);
  GENE_TRAITS.forEach((id, i) => {
    if (id === 'skinTone') TONE.forEach((place, n) => (from[place] = Number(n < passed[i])));
    else for (const place of placesOf(id)) from[place] = passed[i];
  });
  return from;
}

function strangerGenes(seed: number): Genome {
  const rng = new Rng(seed);
  return founder(rng, ancestryOf(rng));
}

function personAt(slot: Slot, index: number, older: readonly Relative[]): Relative {
  const { male, ages, parents } = PLACES[index];
  const life = randomLife(male, slot.seed, ages);
  if (!parents || !('passed' in slot)) {
    const genome = 'genes' in slot ? rewrite(strangerGenes(slot.seed), slot.genes) : strangerGenes(slot.seed);
    const [mother, father] = SIDES.map((_, side) => new Uint8Array(GENES).fill(2 * index + side));
    return { ...personOf({ genome, life }), origins: { mother, father } };
  }
  const [mother, father] = parents.map((i) => older[i]);
  const [hers, his] = SIDES.map((side) => shuffleOf(slot.passed[side]));
  const genome = { mother: pass(mother.genome, hers), father: pass(father.genome, his) };
  return { ...personOf({ genome, life }), origins: { mother: pass(mother.origins, hers), father: pass(father.origins, his) } };
}

export function peopleOf(family: Family): Relative[] {
  const people: Relative[] = [];
  family.forEach((slot, i) => people.push(personAt(slot, i, people)));
  return people;
}

/** One strand as a genome that has it twice, to name or change a single copy. */
export const alone = (genome: Genome, side: Side): Genome => ({ mother: genome[side], father: genome[side] });

/** The same family after a change to one copy of a grandparent. */
function withGenes(family: Family, index: number, side: Side, changes: Readonly<Record<number, number>>): Family {
  const slot = family[index];
  if (!('genes' in slot)) return family;
  const genes: Record<number, number> = { ...slot.genes };
  const born = strangerGenes(slot.seed)[side];
  for (const [key, version] of Object.entries(changes)) {
    const [place, at] = [Number(key), Number(key) + (side === 'father' ? GENES : 0)];
    if (born[place] === version) delete genes[at];
    else genes[at] = version;
  }
  return family.map((s, i) => (i === index ? { ...slot, genes } : s));
}
export const withShape = (family: Family, index: number, side: Side, id: FaceTrait, version: number): Family => withGenes(family, index, side, { [GENE_PLACES.shape[id]]: version });
export function withLook(family: Family, index: number, side: Side, genome: Genome, look: Look): Family {
  const changes = Object.entries(setLook(alone(genome, side), look)).filter(([place]) => Number(place) < GENES);
  return withGenes(family, index, side, Object.fromEntries(changes));
}

/** The same family after one parent of a descendant passes on something else. */
export function withPassed(family: Family, index: number, side: Side, id: GeneTrait, value: number): Family {
  const slot = family[index];
  if (!('passed' in slot)) return family;
  const strand = slot.passed[side].map((old, i) => (GENE_TRAITS[i] === id ? value : old));
  return family.map((s, i) => (i === index ? { ...slot, passed: { ...slot.passed, [side]: strand } } : s));
}

/** As they were before any change. */
export const original = (slot: Slot): Slot => ('passed' in slot ? newChild(slot.seed) : { seed: slot.seed, genes: {} });
const newChild = (seed: number): Child => ({ seed, passed: drawn(seed) });
export const isOriginal = (slot: Slot): boolean =>
  'passed' in slot ? SIDES.every((side) => drawn(slot.seed)[side].join() === slot.passed[side].join()) : Object.keys(slot.genes).length === 0;

/** Tries several strangers for a place, and keeps a striking one who is unlike the others. */
function findDistinct(rng: Rng, index: number, others: readonly Relative[], tries: number, ancestry?: Ancestry): Slot {
  let best: { slot: Slot; score: number } | null = null;
  for (let i = 0; i < tries; i++) {
    let seed = rng.seed();
    while (ancestry && ancestryOf(new Rng(seed)) !== ancestry) seed = rng.seed();
    const slot = { seed, genes: {} };
    const person = personAt(slot, index, []);
    const score = Math.min(9, ...others.map((other) => difference(person, other))) + striking(person);
    if (!best || score > best.score) best = { slot, score };
  }
  return best!.slot;
}

/** Only the grandparents are chosen. Choosing among children would fake the resemblance. */
export function castFamily(seed: number): Family {
  const rng = new Rng(seed);
  const strangers: Relative[] = [];
  let partner: Ancestry | undefined;
  return PLACES.map((place, index) => {
    if (place.parents) return newChild(rng.seed());
    // Each grandmother follows her husband in the list.
    const shared = !place.male && rng.next() < SHARED ? partner : undefined;
    const slot = findDistinct(rng, index, strangers, strangers.length ? 14 : 6, shared);
    partner = ancestryOf(new Rng(slot.seed));
    strangers.push(personAt(slot, index, []));
    return slot;
  });
}

/** Someone new in the same place. A descendant gets the same parents. */
export function recast(family: Family, index: number, seed: number): Slot {
  const place = PLACES[index];
  const rng = new Rng(seed);
  if (place.parents) return newChild(rng.seed());
  return findDistinct(rng, index, peopleOf(family).filter((_, i) => i !== index && !PLACES[i].parents), 6);
}
