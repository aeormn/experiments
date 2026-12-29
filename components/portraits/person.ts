/** Who a person is: their genes and their life. Also how to describe and compare people. */

import { grow, type Body } from './body';
import { PLACES } from './genes';
import { withSex, type Genome } from './genetics';
import { clamp } from './model/vec';
import { Rng } from './rng';
import { designs, FACE_TRAITS, LIFE_TRAITS, shapeName, trait, type FaceTrait, type GeneTrait, type LifeTrait, type Measure, type Measures } from './traits';

/** One thing in a life: which kind, and how strongly it shows. */
export interface Choice {
  v: number;
  s: number;
}
export type Choices = Partial<Record<LifeTrait, Choice>>;

export const EXPRESSIONS = ['calm', 'wary', 'stern', 'tired', 'amused', 'open', 'sad'] as const;
export type Expression = (typeof EXPRESSIONS)[number];

/** Everything about a person that children can't inherit. */
export interface Life extends Record<LifeTrait, Choice> {
  /** Decides small irregularities and other matters of luck. */
  seed: number;
  expression: Expression;
}

/** This is all there is to store. Everything else follows from it. */
export interface Character {
  genome: Genome;
  life: Life;
}

/** A character with the body that their genes have grown by now. */
export interface Person extends Character {
  body: Body;
}

export const personOf = ({ genome, life }: Character): Person => ({ genome, life, body: grow(genome, { age: life.age.s, seed: life.seed }) });

/** The same person after a change in their life. */
export const relive = (person: Person, changes: Choices): Person => personOf({ genome: person.genome, life: { ...person.life, ...changes } });

export const variantOf = (life: Life, id: LifeTrait) => trait(id).variants[life[id].v];

/** A value near the average, and rarely far from it. */
const near = (rng: Rng, [average, spread]: readonly [number, number]): number => clamp(average + spread * (rng.next() + rng.next() - 1) * 1.6);

const pick = (rng: Rng, id: LifeTrait, male: boolean, except = -1): number => rng.weighted(trait(id).variants.map((v, i) => (i === except ? 0 : v.weight[male ? 0 : 1])));

/** Years, meals, weather, fights and taste. */
export function randomLife(male: boolean, seed: number, [youngest, oldest]: readonly [number, number]): Life {
  const rng = new Rng(seed);
  const life = { seed } as Life;
  for (const id of LIFE_TRAITS) life[id] = { v: pick(rng, id, male), s: rng.range(0.7, 1.1) };
  life.age.s = Math.round(rng.range(youngest, oldest));
  const years = (life.age.s - 18) / 62;
  life.weight.s = near(rng, [0.45 + 0.12 * years, 0.32]);
  if (variantOf(life, 'condition').name === 'weathered' && rng.next() > 0.3 + 1.4 * years) life.condition.v = 0;
  life.brokenNose.s = rng.range(0.5, 1.15);
  life.scar.s = rng.range(0.5, 1.15);
  // Few young men try to grow a beard yet.
  const [bare, stubble] = [rng.next() < 0.65, rng.next() < 0.4];
  if (life.age.s < 26 && bare) life.trim.v = stubble ? 1 : 0;
  if (!male) life.trim.v = 0;
  life.dye.v = 0;
  life.expression = EXPRESSIONS[Math.floor(rng.next() * EXPRESSIONS.length)];
  return life;
}

/** A new value for one thing in a life, always visibly different from the current one. */
export function rerollLife({ life, body }: Person, id: LifeTrait, seed: number): Choice {
  const rng = new Rng(seed);
  const { variants, stops } = trait(id);
  const v = pick(rng, id, body.male, variants.length === 1 ? -1 : life[id].v);
  let s = rng.range(0.7, 1.3);
  if (stops) do s = rng.next(); while (Math.abs(s - life[id].s) < 0.2);
  if (id === 'age') do s = Math.round(rng.range(18, 80)); while (Math.abs(s - life.age.s) < 8);
  return { v, s };
}

/** The designed shape that a feature looks most like by now, and how clearly it shows. */
export function likeness(person: Person, id: FaceTrait): { name: string; strength: number } {
  const own = person.body.shapes[id];
  const dot = (a: Measures, b: Measures) => (Object.keys(a) as Measure[]).reduce((sum, key) => sum + a[key]! * (b[key] ?? 0), 0);
  const size = Math.sqrt(dot(own, own));
  let best = { name: '', fit: 0, strength: 0 };
  for (const { name, shape } of designs(id)) {
    const length = Math.sqrt(dot(shape, shape));
    if (!length) continue;
    const along = dot(shape, own) / length;
    if (along / size > best.fit) best = { name, fit: along / size, strength: along / length };
  }
  return best;
}

/** How unlike two people look, by the things you notice first. */
export function difference(a: Person, b: Person): number {
  const variant = (id: LifeTrait, weight: number) => (a.life[id].v === b.life[id].v ? 0 : weight);
  const amount = (x: number, y: number, scale: number, max: number) => Math.min(max, Math.abs(x - y) / scale);
  const shape = (id: FaceTrait, weight: number) => (likeness(a, id).name === likeness(b, id).name ? 0 : weight);
  const hair = Math.hypot(...a.body.hair.color.map((c, i) => c - b.body.hair.color[i]));
  return (
    amount(a.body.tone, b.body.tone, 0.25, 1.6) + amount(a.life.age.s, b.life.age.s, 20, 1.5) + variant('cut', 0.9) + Math.min(0.7, hair * 1.6) +
    variant('trim', a.body.male && b.body.male ? 0.8 : 0) + shape('head', 0.6) + shape('jaw', 0.5) + amount(a.life.weight.s, b.life.weight.s, 0.35, 0.7) +
    amount(a.body.frame, b.body.frame, 0.5, 0.4) + shape('nose', 0.4) + (a.life.expression === b.life.expression ? 0 : 0.3)
  );
}

/** One to three clear features make a face memorable. More make it a caricature. */
export function striking(person: Person): number {
  const clear = FACE_TRAITS.filter((id) => id !== 'ears' && likeness(person, id).strength > 0.9).length;
  return [0, 0.7, 1, 0.8, 0.2][Math.min(4, clear)];
}

/** Names a feature by the copies behind it. A mix of two can look most like a third, whose name would only confuse. */
function wordsFor({ genome }: Person, id: FaceTrait, nearest: string): string {
  const [a, b] = [genome.mother, genome.father].map((strand) => shapeName(id, strand[PLACES.shape[id]]));
  if (nearest === a || nearest === b) return `${nearest} ${id}`;
  if (a === b || b === 'plain') return `${a} ${id}`;
  return a === 'plain' ? `${b} ${id}` : `${id} between ${a} and ${b}`;
}

/** A short description, led by what stands out. */
export function describe(person: Person, role: string): string {
  const { life } = person;
  const bold = FACE_TRAITS.map((id) => ({ id, ...likeness(person, id) }))
    .filter(({ strength }) => strength >= 0.9)
    .sort((a, b) => b.strength - a.strength)
    .slice(0, 3)
    .map(({ id, name }) => `${id === 'nose' && life.brokenNose.v ? 'broken ' : ''}${wordsFor(person, id, name)}`);
  if (life.brokenNose.v && !bold.some((text) => text.startsWith('broken'))) bold.push('a broken nose');
  if (life.scar.v) bold.push(`a scar ${variantOf(life, 'scar').name}`);
  return [`${role}, ${Math.round(life.age.s)}`, ...bold].join(', ');
}

/** A choice by its name, at full strength. */
export const named = (id: LifeTrait, name: string): Choice => ({ v: trait(id).variants.findIndex((variant) => variant.name === name), s: 1 });

/** The same person at an age, and with enough hair, for the genes of a feature to show. Women become men to show a beard. */
export function revealing(person: Person, id: GeneTrait, age: number): Person {
  const { genome, life } = person;
  const changes: Choices = { age: { v: 0, s: age }, dye: named('dye', 'none') };
  if (id === 'beardGrowth') return personOf({ genome: withSex(genome, true), life: { ...life, ...changes, trim: named('trim', 'full') } });
  if (id === 'hairLoss' || id === 'hairline') changes.cut = named('cut', person.body.male ? 'cropped' : 'swept back');
  else if (variantOf(life, 'cut').name === 'shaved') changes.cut = named('cut', 'swept back');
  return relive(person, changes);
}
