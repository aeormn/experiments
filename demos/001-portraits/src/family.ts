/** Three generations. The grandparents are strangers, and everyone else descends from them. */

import { BLOCK_AT, founder, graft } from '../../../components/portraits/genes';
import { conceive, GENES, rewrite, type GeneEdits, type Genome } from '../../../components/portraits/genetics';
import { difference, personOf, randomLife, striking, type Choices, type Person } from '../../../components/portraits/person';
import { Rng } from '../../../components/portraits/rng';
import { ANCESTRIES, isInherited, type Ancestry, type GeneTrait, type TraitId } from '../../../components/portraits/traits';

/** For inherited features, the seed of an earlier person in the same place, whose genes are kept. */
export type Grafts = Partial<Record<GeneTrait, number>>;

/**
 * A person is stored as a seed and what differs from it, which keeps links short.
 * `grafts` and `kept` hold locked features carried over from before the last
 * randomize, so that a reset does not undo them.
 */
export interface Slot {
  seed: number;
  grafts: Grafts;
  kept: Choices;
  /** Changes to their genes, which pass on. */
  genes: GeneEdits;
  /** Changes to their life, which don't. */
  life: Choices;
}
const slotOf = (seed: number): Slot => ({ seed, grafts: {}, kept: {}, genes: {}, life: {} });

/** A person who also knows where each of their genes came from. */
export interface Relative extends Person {
  origins: Genome;
}
/** Origins from 0 to 3 are the grandparents, by place. */
export const CHANGED = 4;
export const MUTATED = 5;

/** One slot for each place, in the same order. */
export type Family = Slot[];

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

/** The genes that a seed gives in a place. For descendants, it only decides the shuffle. */
function genomeOf(seed: number, { parents }: Place, older: readonly Person[]): Genome {
  if (parents) return conceive(older[parents[0]].genome, older[parents[1]].genome, seed);
  const rng = new Rng(seed);
  return founder(rng, ancestryOf(rng));
}

function originsOf(seed: number, place: Place, older: readonly Relative[]): Genome {
  if (place.parents) return conceive(older[place.parents[0]].origins, older[place.parents[1]].origins, seed, MUTATED);
  const strand = new Uint8Array(GENES).fill(PLACES.indexOf(place));
  return { mother: strand, father: strand };
}

function personAt(slot: Slot, place: Place, older: readonly Relative[]): Relative {
  let genome = genomeOf(slot.seed, place, older);
  let origins = originsOf(slot.seed, place, older);
  for (const [id, from] of Object.entries(slot.grafts) as [GeneTrait, number][]) {
    genome = graft(genome, genomeOf(from, place, older), id);
    origins = graft(origins, originsOf(from, place, older), id);
  }
  genome = rewrite(genome, slot.genes);
  origins = rewrite(origins, slot.genes, CHANGED);
  const life = { ...randomLife(place.male, slot.seed, place.ages), ...slot.kept, ...slot.life };
  return { ...personOf({ genome, life }), origins };
}

/** The same family after a change to the genes of one person. */
export function withGenes(family: Family, index: number, changes: GeneEdits): Family {
  const slot = family[index];
  const plain = peopleOf(family.map((s, i) => (i === index ? { ...s, genes: {} } : s)))[index].genome;
  const genes: Record<number, number> = { ...slot.genes, ...changes };
  for (const key of Object.keys(changes)) {
    const i = Number(key);
    if (genes[i] === (i < GENES ? plain.mother : plain.father)[i % GENES]) delete genes[i];
  }
  return family.map((s, i) => (i === index ? { ...s, genes } : s));
}

export function peopleOf(family: Family): Relative[] {
  const people: Relative[] = [];
  PLACES.forEach((place, i) => people.push(personAt(family[i], place, people)));
  return people;
}

/** Tries several strangers for a place, and keeps a striking one who is unlike the others. */
function findDistinct(rng: Rng, place: Place, others: readonly Relative[], tries: number, ancestry?: Ancestry): Slot {
  let best: { slot: Slot; score: number } | null = null;
  for (let i = 0; i < tries; i++) {
    let seed = rng.seed();
    while (ancestry && ancestryOf(new Rng(seed)) !== ancestry) seed = rng.seed();
    const slot = slotOf(seed);
    const person = personAt(slot, place, []);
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
  return PLACES.map((place) => {
    if (place.parents) return slotOf(rng.seed());
    // Each grandmother follows her husband in the list.
    const shared = !place.male && rng.next() < SHARED ? partner : undefined;
    const slot = findDistinct(rng, place, strangers, strangers.length ? 14 : 6, shared);
    partner = ancestryOf(new Rng(slot.seed));
    strangers.push(personAt(slot, place, []));
    return slot;
  });
}

/** Someone new in the same place, who keeps the locked traits. A descendant gets the same parents. */
export function recast(family: Family, index: number, locked: readonly TraitId[], seed: number): Slot {
  const people = peopleOf(family);
  const old = family[index];
  const place = PLACES[index];
  const grafts: Grafts = {};
  const kept: Choices = {};
  for (const id of locked) {
    if (isInherited(id)) grafts[id] = old.grafts[id] ?? old.seed;
    else kept[id] = people[index].life[id];
  }
  // Changed genes stay with the features that keep their genes.
  const genes = Object.fromEntries(Object.entries(old.genes).filter(([key]) => {
    const block = BLOCK_AT[Number(key) % GENES];
    return block && grafts[block.trait] !== undefined;
  }));
  if (place.parents) return { ...slotOf(new Rng(seed).seed()), grafts, kept, genes };
  const others = people.filter((_, i) => i !== index && !PLACES[i].parents);
  return { ...findDistinct(new Rng(seed), place, others, 6), grafts, kept, genes };
}
