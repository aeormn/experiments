/** Three generations. The grandparents are strangers, and everyone else descends from them. */

import { BLOCK_AT, founder, graft, reaches } from '../../../components/portraits/genes';
import { conceive, GENES, rewrite, type GeneEdits, type Genome } from '../../../components/portraits/genetics';
import { difference, live, striking, type Choices, type Person } from '../../../components/portraits/person';
import { Rng } from '../../../components/portraits/rng';
import { ANCESTRIES, NATURAL, trait, type Ancestry, type TraitId } from '../../../components/portraits/traits';

/**
 * A person is stored as a seed and what differs from it, which keeps links short.
 * `kept` holds locked features carried over from before the last randomize, so
 * that a reset does not undo them.
 */
export interface Slot {
  seed: number;
  kept: Choices;
  /** Changes to the look of this person only. */
  edits: Choices;
  /** Changes to their genes, which pass on. */
  genes: GeneEdits;
}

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
  // A locked feature keeps its genes, so it still passes to children.
  for (const [id, { from }] of Object.entries(slot.kept) as [TraitId, Choices[TraitId] & object][]) {
    if (from === undefined) continue;
    genome = graft(genome, genomeOf(from, place, older), id);
    origins = graft(origins, originsOf(from, place, older), id);
  }
  genome = rewrite(genome, slot.genes);
  origins = rewrite(origins, slot.genes, CHANGED);
  // A lock also keeps the exact look, until its genes are changed.
  const kept = { ...slot.kept };
  for (const key of Object.keys(slot.genes)) {
    const block = BLOCK_AT[Number(key) % GENES];
    for (const id of block ? reaches(block) : []) if (kept[id]?.from !== undefined && !NATURAL.has(id)) delete kept[id];
  }
  const person = live(genome, place.male, slot.seed, place.ages);
  return { ...person, origins, traits: { ...person.traits, ...kept, ...slot.edits } };
}

/** The same family after a change to the genes of one person. */
export function withGenes(family: Family, index: number, changes: GeneEdits): Family {
  const slot = family[index];
  const plain = peopleOf(family.map((s, i) => (i === index ? { ...s, genes: {} } : s)))[index].genome;
  const genes: Record<number, number> = { ...slot.genes, ...changes };
  const edits = { ...slot.edits };
  for (const key of Object.keys(changes)) {
    const i = Number(key);
    if (genes[i] === (i < GENES ? plain.mother : plain.father)[i % GENES]) delete genes[i];
    // A look set by hand would hide what the gene does.
    const block = BLOCK_AT[i % GENES];
    if (block) delete edits[block.trait];
  }
  return family.map((s, i) => (i === index ? { ...s, edits, genes } : s));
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
    const slot = { seed, kept: {}, edits: {}, genes: {} };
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
    if (place.parents) return { seed: rng.seed(), kept: {}, edits: {}, genes: {} };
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
  const kept: Choices = {};
  for (const id of locked) {
    const { v, s } = people[index].traits[id];
    const born = trait(id).layer === 'born' && (!old.edits[id] || (v === 0 && trait(id).variants[0].name === 'natural'));
    kept[id] = born ? { v, s, from: old.kept[id]?.from ?? old.seed } : { v, s };
  }
  // Changed genes stay with the features that keep their genes.
  const genes = Object.fromEntries(Object.entries(old.genes).filter(([key]) => {
    const block = BLOCK_AT[Number(key) % GENES];
    return block && kept[block.trait]?.from !== undefined;
  }));
  if (place.parents) return { seed: new Rng(seed).seed(), kept, edits: {}, genes };
  const others = people.filter((_, i) => i !== index && !PLACES[i].parents);
  return { ...findDistinct(new Rng(seed), place, others, 6), kept, genes };
}
