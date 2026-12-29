/** Who a person is: their genes and life, how to describe and compare them, and new values for a trait. */

import { express, type Born } from './genes';
import type { Genome } from './genetics';
import { clamp } from './model/vec';
import { Rng } from './rng';
import { ANCESTRIES, FACE_TRAITS, TRAIT_IDS, trait, type Ancestry, type FaceTrait, type Measure, type Measures, type TraitId } from './traits';

/** One trait of one person: which variant, and how strongly it shows. */
export interface Choice {
  v: number;
  s: number;
  /** The seed of an earlier person whose genes a lock kept, for a feature they were born with. */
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

/** A value near the average, and rarely far from it. */
const near = (rng: Rng, [average, spread]: readonly [number, number]): number => clamp(average + spread * (rng.next() + rng.next() - 1) * 1.6);

function pick(rng: Rng, id: TraitId, male: boolean, ancestry?: Ancestry, except = -1): number {
  const common = ancestry?.common[id as FaceTrait] ?? {};
  return rng.weighted(trait(id).variants.map((v, i) => (i === except ? 0 : v.weight[male ? 0 : 1] * (common[v.name] ?? 1))));
}

/** A person with these genes. The seed decides their life, clothes and small irregularities. */
export function live(genome: Genome, male: boolean, seed: number, [youngest, oldest]: readonly [number, number]): Person {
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
  traits.age.s = Math.round(rng.range(youngest, oldest));
  const years = (traits.age.s - 18) / 62;
  traits.weight.s = near(rng, [0.45 + 0.12 * years, 0.32]);
  if (trait('condition').variants[traits.condition.v].name === 'weathered' && rng.next() > 0.3 + 1.4 * years) traits.condition.v = 0;
  traits.brokenNose.s = rng.range(0.5, 1.15);
  traits.scar.s = rng.range(0.5, 1.15);
  // Few young men have grown a full beard yet.
  const [bare, stubble] = [rng.next() < 0.75, rng.next() < 0.4];
  if (traits.age.s < 30 && bare) traits.beard.v = stubble ? 1 : 0;
  if (!male) traits.beard.v = 0;
  const expression = EXPRESSIONS[Math.floor(rng.next() * EXPRESSIONS.length)];
  return { seed, male, genome, born, expression, traits };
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
export function difference(a: Person, b: Person): number {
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
export function striking(person: Person): number {
  const clear = FACE_TRAITS.filter((id) => id !== 'ears' && likeness(person, id).strength > 0.9).length;
  return [0, 0.7, 1, 0.8, 0.2][Math.min(4, clear)];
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
