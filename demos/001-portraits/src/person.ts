/** Who the people are: generating them, casting four who differ, and editing them. */

import { Rng } from './rng';
import { clamp } from './model/vec';
import { ANCESTRIES, FACE_TRAITS, TRAIT_IDS, trait, type Ancestry, type TraitId } from './traits';

/** One trait of one person: which variant, and how strongly it shows. */
export interface Choice {
  v: number;
  s: number;
}

export type Choices = Partial<Record<TraitId, Choice>>;

export const EXPRESSIONS = ['calm', 'wary', 'stern', 'tired', 'amused', 'open', 'sad'] as const;
export type Expression = (typeof EXPRESSIONS)[number];

export interface Person {
  seed: number;
  male: boolean;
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

function pick(rng: Rng, id: TraitId, male: boolean, ancestry: Ancestry, except = -1): number {
  const common = ancestry.common[id] ?? {};
  const weights = trait(id).variants.map((v, i) => (i === except ? 0 : v.weight[male ? 0 : 1] * (common[v.name] ?? 1)));
  return rng.weighted(weights);
}

export function generate(seed: number, male: boolean): Person {
  const rng = new Rng(seed);
  const ancestry = ANCESTRIES[Math.floor(rng.next() * ANCESTRIES.length)];
  const traits = {} as Record<TraitId, Choice>;
  for (const id of TRAIT_IDS) traits[id] = { v: pick(rng, id, male, ancestry), s: rng.range(0.7, 1.1) };

  // One or two features stand out, and the others stay quieter.
  const order = [...FACE_TRAITS].map((id) => ({ id, key: rng.next() * (id === 'ears' ? 0.6 : 1) })).sort((a, b) => b.key - a.key);
  const standouts = rng.next() < 0.6 ? 2 : 1;
  order.forEach(({ id }, i) => {
    if (i < standouts) {
      if (Object.keys(trait(id).variants[traits[id].v].shape).length === 0) traits[id].v = pick(rng, id, male, ancestry, 0);
      traits[id].s = rng.range(1.0, 1.35);
    } else {
      traits[id].s = rng.range(0.35, 0.7);
    }
  });

  traits.skinTone.s = near(rng, ancestry.tone);
  traits.frame.s = near(rng, ancestry.frame ?? [0.5, 0.25]);
  // Freckles need fair skin, and come with red hair.
  const red = trait('hairColor').variants[traits.hairColor.v].name === 'red';
  const [clear, freckled] = trait('freckles').variants.map((v) => v.weight[male ? 0 : 1]);
  traits.freckles.v = rng.weighted([clear, freckled * 2 * (1 - traits.skinTone.s) ** 3 * (red ? 3 : 1)]);

  // Life: years, meals, weather and fights.
  traits.age.s = Math.round(18 + 62 * Math.pow(rng.next(), 1.9));
  const years = (traits.age.s - 18) / 62;
  traits.weight.s = near(rng, [0.45 + 0.12 * years, 0.32]);
  if (trait('condition').variants[traits.condition.v].name === 'weathered' && rng.next() > 0.3 + 1.4 * years) traits.condition.v = 0;
  traits.brokenNose.s = rng.range(0.5, 1.15);
  traits.scar.s = rng.range(0.5, 1.15);
  if (!male) traits.beard.v = 0;
  const expression = EXPRESSIONS[Math.floor(rng.next() * EXPRESSIONS.length)];
  return { seed, male, expression, traits };
}

export function personOf(slot: Slot, index: number): Person {
  const person = generate(slot.seed, MALE[index]);
  return { ...person, traits: { ...person.traits, ...slot.kept, ...slot.edits } };
}

/** How unlike two people look, by the things you notice first. */
function difference(a: Person, b: Person): number {
  const variant = (id: TraitId, weight: number) => (a.traits[id].v === b.traits[id].v ? 0 : weight);
  const amount = (id: TraitId, scale: number, max: number) =>
    Math.min(max, Math.abs(a.traits[id].s - b.traits[id].s) / scale);
  return (
    amount('skinTone', 0.25, 1.6) + amount('age', 20, 1.5) + variant('hair', 0.9) + variant('hairColor', 0.7) +
    variant('beard', a.male && b.male ? 0.8 : 0) + variant('head', 0.6) + variant('jaw', 0.5) + amount('weight', 0.35, 0.7) + amount('frame', 0.5, 0.4) +
    variant('nose', 0.4) + (a.expression === b.expression ? 0 : 0.3)
  );
}

/** Tries several people for a place, and keeps the one least like the others. */
function findDistinct(rng: Rng, index: number, others: Person[], tries: number): number {
  let best = { seed: 0, score: -1 };
  for (let i = 0; i < tries; i++) {
    const seed = rng.seed();
    const person = generate(seed, MALE[index]);
    const score = Math.min(9, ...others.map((other) => difference(person, other)));
    if (score > best.score) best = { seed, score };
  }
  return best.seed;
}

export function castFour(seed: number): Cast {
  const rng = new Rng(seed);
  const people: Person[] = [];
  return MALE.map((male, i) => {
    const chosen = findDistinct(rng, i, people, i === 0 ? 1 : 14);
    people.push(generate(chosen, male));
    return { seed: chosen, kept: {}, edits: {} };
  });
}

/** A new person in the same place, who keeps the locked traits. */
export function recast(cast: Cast, index: number, locked: TraitId[], seed: number): Slot {
  const current = personOf(cast[index], index);
  const others = cast.map(personOf).filter((_, i) => i !== index);
  const kept: Choices = {};
  for (const id of locked) kept[id] = current.traits[id];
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
