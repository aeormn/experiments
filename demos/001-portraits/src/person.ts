/** Who the people are: giving them a life, casting four who differ, and editing them. */

import { express, founder, type Born } from './genes';
import type { Genome } from './genetics';
import { clamp } from './model/vec';
import { Rng } from './rng';
import { ANCESTRIES, FACE_TRAITS, NATURAL, TRAIT_IDS, trait, type Ancestry, type FaceTrait, type Measure, type Measures, type TraitId } from './traits';

/** One trait of one person: which variant, and how strongly it shows. */
export interface Choice {
  v: number;
  s: number;
  /** The seed of an earlier person whose natural feature this is, kept by a lock. */
  from?: number;
}

export type Choices = Partial<Record<TraitId, Choice>>;

export const EXPRESSIONS = ['calm', 'wary', 'stern', 'tired', 'amused', 'open', 'sad'] as const;
export type Expression = (typeof EXPRESSIONS)[number];

export interface Person {
  seed: number;
  male: boolean;
  genome: Genome;
  born: Born;
  expression: Expression;
  traits: Record<TraitId, Choice>;
}

/**
 * A person is stored as a seed and what differs from it, which keeps links short.
 * `kept` holds locked features carried over from before the last randomize, so
 * that a reset does not undo them.
 */
export interface Slot {
  seed: number;
  kept: Choices;
  edits: Choices;
}

export type Cast = Slot[];

/** The grid is fixed: a man and a woman in each row. */
export const MALE: readonly boolean[] = [true, false, false, true];

/** A value near the average, and rarely far from it. */
const near = (rng: Rng, [average, spread]: readonly [number, number]): number => clamp(average + spread * (rng.next() + rng.next() - 1) * 1.6);

function pick(rng: Rng, id: TraitId, male: boolean, ancestry?: Ancestry, except = -1): number {
  const common = ancestry?.common[id as FaceTrait] ?? {};
  return rng.weighted(trait(id).variants.map((v, i) => (i === except ? 0 : v.weight[male ? 0 : 1] * (common[v.name] ?? 1))));
}

/** A person with these genes. The seed decides their life, clothes and small irregularities. */
export function live(genome: Genome, male: boolean, seed: number): Person {
  const rng = new Rng(seed);
  const born = express(genome, male);
  const traits = {} as Record<TraitId, Choice>;
  for (const id of TRAIT_IDS) {
    if (trait(id).layer === 'born') traits[id] = { v: 0, s: 1 };
    else traits[id] = { v: pick(rng, id, male), s: rng.range(0.7, 1.1) };
  }
  traits.skinTone.s = born.tone;
  traits.undertone.s = born.undertone;
  traits.frame.s = born.frame;
  traits.hairTexture.v = born.curl;
  if (born.freckles) traits.freckles = { v: 1, s: born.freckles };

  // Life: years, meals, weather and fights.
  traits.age.s = Math.round(18 + 62 * Math.pow(rng.next(), 1.9));
  const years = (traits.age.s - 18) / 62;
  traits.weight.s = near(rng, [0.45 + 0.12 * years, 0.32]);
  if (trait('condition').variants[traits.condition.v].name === 'weathered' && rng.next() > 0.3 + 1.4 * years) traits.condition.v = 0;
  traits.brokenNose.s = rng.range(0.5, 1.15);
  traits.scar.s = rng.range(0.5, 1.15);
  if (!male) traits.beard.v = 0;
  const expression = EXPRESSIONS[Math.floor(rng.next() * EXPRESSIONS.length)];
  return { seed, male, genome, born, expression, traits };
}

/** A stranger, with the genes of one of the peoples. */
export function generate(seed: number, male: boolean): Person {
  const rng = new Rng(seed);
  const ancestry = ANCESTRIES[Math.floor(rng.next() * ANCESTRIES.length)];
  return live(founder(rng, ancestry), male, rng.seed());
}

export function personOf(slot: Slot, index: number): Person {
  const person = generate(slot.seed, MALE[index]);
  const traits = { ...person.traits, ...slot.kept, ...slot.edits };
  const born = { ...person.born, shapes: { ...person.born.shapes } };
  for (const id of NATURAL) {
    const { from } = traits[id];
    if (from === undefined) continue;
    const donor = generate(from, person.male).born;
    if (id === 'eyeColor' || id === 'hairColor') born[id] = donor[id];
    else born.shapes[id as FaceTrait] = donor.shapes[id as FaceTrait];
  }
  return { ...person, born, traits };
}

/** The designed shape that a feature is closest to, and how clearly it shows. */
export function likeness(person: Person, id: FaceTrait): { name: string; strength: number } {
  const { v, s } = person.traits[id];
  const { variants } = trait(id);
  if (v > 0) return { name: variants[v].name, strength: Object.keys(variants[v].shape).length ? s : 0 };
  const own = person.born.shapes[id];
  const dot = (a: Measures, b: Measures) => (Object.keys(a) as Measure[]).reduce((sum, key) => sum + a[key]! * (b[key] ?? 0), 0);
  const size = Math.sqrt(dot(own, own));
  let best = { name: '', fit: 0, strength: 0 };
  for (const { name, shape } of variants) {
    const length = Math.sqrt(dot(shape, shape));
    if (!length) continue;
    const along = dot(shape, own) / length;
    if (along / size > best.fit) best = { name, fit: along / size, strength: (along / length) * s };
  }
  return best;
}

/** How unlike two people look, by the things you notice first. */
function difference(a: Person, b: Person): number {
  const variant = (id: TraitId, weight: number) => (a.traits[id].v === b.traits[id].v ? 0 : weight);
  const amount = (id: TraitId, scale: number, max: number) =>
    Math.min(max, Math.abs(a.traits[id].s - b.traits[id].s) / scale);
  const shape = (id: FaceTrait, weight: number) => (likeness(a, id).name === likeness(b, id).name ? 0 : weight);
  const hair = Math.hypot(...a.born.hairColor.map((c, i) => c - b.born.hairColor[i]));
  return (
    amount('skinTone', 0.25, 1.6) + amount('age', 20, 1.5) + variant('hair', 0.9) + Math.min(0.7, hair * 1.6) +
    variant('beard', a.male && b.male ? 0.8 : 0) + shape('head', 0.6) + shape('jaw', 0.5) + amount('weight', 0.35, 0.7) + amount('frame', 0.5, 0.4) +
    shape('nose', 0.4) + (a.expression === b.expression ? 0 : 0.3)
  );
}

/** One to three clear features make a face memorable. More make it a caricature. */
function striking(person: Person): number {
  const clear = FACE_TRAITS.filter((id) => id !== 'ears' && likeness(person, id).strength > 0.9).length;
  return [0, 0.7, 1, 0.8, 0.2][Math.min(4, clear)];
}

/** Tries several people for a place, and keeps a striking one who is unlike the others. */
function findDistinct(rng: Rng, index: number, others: Person[], tries: number): number {
  let best = { seed: 0, score: -1 };
  for (let i = 0; i < tries; i++) {
    const seed = rng.seed();
    const person = generate(seed, MALE[index]);
    const score = Math.min(9, ...others.map((other) => difference(person, other))) + striking(person);
    if (score > best.score) best = { seed, score };
  }
  return best.seed;
}

export function castFour(seed: number): Cast {
  const rng = new Rng(seed);
  const people: Person[] = [];
  return MALE.map((male, i) => {
    const chosen = findDistinct(rng, i, people, i === 0 ? 6 : 14);
    people.push(generate(chosen, male));
    return { seed: chosen, kept: {}, edits: {} };
  });
}

/** A new person in the same place, who keeps the locked traits. */
export function recast(cast: Cast, index: number, locked: TraitId[], seed: number): Slot {
  const current = personOf(cast[index], index);
  const others = cast.map(personOf).filter((_, i) => i !== index);
  const kept: Choices = {};
  for (const id of locked) {
    const choice = current.traits[id];
    // A natural feature belongs to a person, so remember whose it is.
    kept[id] = NATURAL.has(id) && choice.v === 0 ? { ...choice, from: choice.from ?? cast[index].seed } : choice;
  }
  return { seed: findDistinct(new Rng(seed), index, others, 6), kept, edits: {} };
}

/** New values for some traits, always visibly different from the current ones. */
export function reroll(person: Person, ids: readonly TraitId[], seed: number): Choices {
  const rng = new Rng(seed);
  const ancestry = ANCESTRIES[Math.floor(rng.next() * ANCESTRIES.length)];
  const result: Choices = {};
  for (const id of ids) {
    const single = trait(id).variants.length === 1;
    const v = pick(rng, id, person.male, ancestry, single ? -1 : person.traits[id].v);
    let s = rng.range(0.7, 1.3);
    if (trait(id).stops) do s = rng.next(); while (Math.abs(s - person.traits[id].s) < 0.2);
    if (id === 'age') s = Math.round(rng.range(18, 80));
    result[id] = { v, s };
  }
  return result;
}
