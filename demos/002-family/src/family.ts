/** Three generations. The grandparents are strangers, and everyone else descends from them. */

import { kindOf } from '../../../components/portraits/change';
import { founder, graft } from '../../../components/portraits/genes';
import { GENES, isMale, pass, shuffle, type Genome, type Strand } from '../../../components/portraits/genetics';
import { difference, named, personOf, striking, type Life, type Person } from '../../../components/portraits/person';
import { Rng } from '../../../components/portraits/rng';
import { ANCESTRIES, GENE_TRAITS, type Ancestry, type GeneTrait } from '../../../components/portraits/traits';

/** Fathers stand on the left, so they also come first here. */
export const SIDES = ['father', 'mother'] as const;
/** Which parent a copy came from. */
export type Side = (typeof SIDES)[number];

/** A grandparent: a seed, and the seeds of features that were rerolled on their own. */
export interface Stranger {
  seed: number;
  features: Partial<Record<GeneTrait, number>>;
}
/** A descendant: one seed for what each parent passed on. */
export type Child = Readonly<Record<Side, number>>;
export type Slot = Stranger | Child;

export interface Family {
  /** Decides ages and small irregularities. Rerolling genes leaves it alone. */
  lives: number;
  /** One for each place, in the same order. */
  slots: readonly Slot[];
}

/**
 * A person who also knows where each of their genes came from. The grandparents have
 * eight copies of every gene between them, numbered by place and then by strand.
 */
export interface Relative extends Person {
  origins: Genome;
}

export interface Place {
  ages: readonly [number, number];
  /** Whether it takes a man or a woman. Chance decides for the grandchildren. */
  male?: boolean;
  /** Places of the parents. Without them, the person is a stranger. */
  parents?: Readonly<Record<Side, number>>;
}

/** Older generations come first, so parents are always ready before their children. */
const COUPLE = { father: 4, mother: 5 };
export const PLACES: readonly Place[] = [
  { male: true, ages: [71, 83] },
  { male: false, ages: [71, 83] },
  { male: true, ages: [71, 83] },
  { male: false, ages: [71, 83] },
  { male: true, ages: [44, 52], parents: { father: 0, mother: 1 } },
  { male: false, ages: [44, 52], parents: { father: 2, mother: 3 } },
  { ages: [18, 26], parents: COUPLE },
  { ages: [18, 26], parents: COUPLE },
  { ages: [18, 26], parents: COUPLE },
  { ages: [18, 26], parents: COUPLE },
];
export const isGrandparent = (index: number) => !PLACES[index].parents;
export const isGrandchild = (index: number) => PLACES[index].parents === COUPLE;

export function roleOf(index: number, { body: { male } }: Person): string {
  if (isGrandparent(index)) return male ? 'Grandfather' : 'Grandmother';
  if (isGrandchild(index)) return male ? 'Son' : 'Daughter';
  return male ? 'Father' : 'Mother';
}

/** Lives are plain here, so that nothing distracts from what is inherited. */
function lifeAt(lives: number, index: number): Life {
  const rng = new Rng(lives + index * 7919);
  const [youngest, oldest] = PLACES[index].ages;
  return {
    seed: rng.seed(),
    expression: 'calm',
    age: { v: 0, s: Math.round(rng.range(youngest, oldest)) },
    weight: { v: 0, s: 0.5 },
    condition: named('condition', 'healthy'),
    brokenNose: named('brokenNose', 'none'),
    scar: named('scar', 'none'),
    // Shows the ears and the hairline.
    cut: named('cut', 'swept back'),
    // Shows where a beard grows, without hiding the jaw.
    trim: named('trim', 'stubble'),
    dye: named('dye', 'none'),
  };
}

/** A stranger's seed decides their people first, and then their genes. */
const ancestryOf = (rng: Rng) => ANCESTRIES[Math.floor(rng.next() * ANCESTRIES.length)];
/** How often a couple comes from one people. Otherwise every family would blend into the same middle. */
const SHARED = 0.6;

function bornFrom(seed: number, male: boolean): Genome {
  const rng = new Rng(seed);
  return founder(rng, ancestryOf(rng), male);
}
function genomeOf({ seed, features }: Stranger, male: boolean): Genome {
  let genome = bornFrom(seed, male);
  for (const [id, donor] of Object.entries(features) as [GeneTrait, number][]) genome = graft(genome, bornFrom(donor, male), id);
  return genome;
}

function personAt(slot: Slot, index: number, lives: number, older: readonly Relative[]): Relative {
  const life = lifeAt(lives, index);
  const { parents, male = false } = PLACES[index];
  if ('seed' in slot || !parents) {
    if (!('seed' in slot)) throw new Error('A descendant stands in the place of a grandparent');
    const from = (side: number): Strand => new Uint8Array(GENES).fill(2 * index + side);
    return { ...personOf({ genome: genomeOf(slot, male), life }), origins: { mother: from(0), father: from(1) } };
  }
  const strands = (side: Side) => {
    const parent = older[parents[side]];
    const from = shuffle(slot[side], side === 'father');
    return [pass(parent.genome, from), pass(parent.origins, from)] as const;
  };
  const [mother, father] = [strands('mother'), strands('father')];
  return { ...personOf({ genome: { mother: mother[0], father: father[0] }, life }), origins: { mother: mother[1], father: father[1] } };
}

export function peopleOf({ lives, slots }: Family): Relative[] {
  const people: Relative[] = [];
  slots.forEach((slot, i) => people.push(personAt(slot, i, lives, people)));
  return people;
}

/** The parents must be a man and a woman. Only a father's half decides that. */
export function fits(people: readonly Relative[]): boolean {
  return PLACES.every(({ male }, i) => male === undefined || isMale(people[i].genome) === male);
}

const newHalf = (rng: Rng, index: number, side: Side): number => {
  const { male } = PLACES[index];
  let seed = rng.seed();
  // A father passes on the strand with his Y, or the one with his X.
  while (side === 'father' && male !== undefined && Boolean(shuffle(seed, true)[GENES - 1]) !== male) seed = rng.seed();
  return seed;
};
const newChild = (rng: Rng, index: number): Child => ({ father: newHalf(rng, index, 'father'), mother: newHalf(rng, index, 'mother') });

const put = (family: Family, index: number, slot: Slot): Family => ({ ...family, slots: family.slots.map((old, i) => (i === index ? slot : old)) });

/** The same family after chance decides again what these parents passed on. */
export function rerollHalves(family: Family, index: number, sides: readonly Side[], seed: number): Family {
  const slot = family.slots[index];
  if ('seed' in slot) return family;
  const rng = new Rng(seed);
  return put(family, index, { ...slot, ...Object.fromEntries(sides.map((side) => [side, newHalf(rng, index, side)])) });
}

/** The same family after a grandparent gets one feature of another stranger, always visibly different. */
export function rerollFeature(family: Family, index: number, id: GeneTrait, seed: number): Family {
  const slot = family.slots[index];
  if (!('seed' in slot)) return family;
  const rng = new Rng(seed);
  const male = PLACES[index].male!;
  const now = kindOf(genomeOf(slot, male), id);
  let next = slot;
  for (let i = 0; i < 60 && (next === slot || kindOf(genomeOf(next, male), id) === now); i++) next = { ...slot, features: { ...slot.features, [id]: rng.seed() } };
  return put(family, index, next);
}

/** Tries several strangers for a place, and keeps a striking one who is unlike the others. */
function findDistinct(rng: Rng, index: number, lives: number, others: readonly Relative[], tries: number, ancestry?: Ancestry): Stranger {
  let best: { slot: Stranger; score: number } | null = null;
  for (let i = 0; i < tries; i++) {
    let seed = rng.seed();
    while (ancestry && ancestryOf(new Rng(seed)) !== ancestry) seed = rng.seed();
    const slot = { seed, features: {} };
    const person = personAt(slot, index, lives, []);
    const score = Math.min(9, ...others.map((other) => difference(person, other))) + striking(person);
    if (!best || score > best.score) best = { slot, score };
  }
  return best!.slot;
}

/** The same family with another stranger as a grandparent. */
export function rerollStranger(family: Family, index: number, seed: number): Family {
  const others = peopleOf(family).filter((_, i) => i !== index && isGrandparent(i));
  return put(family, index, findDistinct(new Rng(seed), index, family.lives, others, 6));
}

/** Only the grandparents are chosen. Choosing among children would fake the resemblance. */
export function castFamily(seed: number): Family {
  const rng = new Rng(seed);
  const lives = rng.seed();
  const strangers: Relative[] = [];
  let partner: Ancestry | undefined;
  const slots = PLACES.map(({ parents, male }, index): Slot => {
    if (parents) return newChild(rng, index);
    // Each grandmother follows her husband in the list.
    const shared = !male && rng.next() < SHARED ? partner : undefined;
    const slot = findDistinct(rng, index, lives, strangers, strangers.length ? 14 : 6, shared);
    partner = ancestryOf(new Rng(slot.seed));
    strangers.push(personAt(slot, index, lives, []));
    return slot;
  });
  return { lives, slots };
}

/** The order of features in links. */
export const FEATURES = GENE_TRAITS;
