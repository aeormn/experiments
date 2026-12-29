/**
 * Changes a genome by what shows, for people who don't want to think about genes.
 * Every change sets both copies, so that children reliably inherit it.
 */

import { amountOf, founder, graft, isRed, motherShows, PLACES, placesOf, redsOf, shapeOf, WEAK_REACH, weightOf } from './genes';
import { GENES, isMale, VERSIONS, type GeneEdits, type Genome } from './genetics';
import { Rng } from './rng';
import { ANCESTRIES, designs, isShape, scale, type Amount, type FaceTrait, type GeneTrait, type Look, type Measure, type Measures, type ScaleTrait } from './traits';

const TOP = VERSIONS - 1;
type Changes = Record<number, number>;

/** Versions for both copies of some genes that together come as close as possible to a level from 0 to 1. */
function even(places: readonly number[], level: number, weights: readonly number[]): Changes {
  const copies = places.flatMap((place, i) => [{ at: place, weight: weights[i] }, { at: place + GENES, weight: weights[i] }]);
  const base = Math.floor(Math.min(1, Math.max(0, level)) * TOP);
  let left = Math.round((level * TOP - base) * copies.reduce((sum, { weight }) => sum + weight, 0));
  const changes: Changes = {};
  for (const { at, weight } of copies) {
    const more = base < TOP && left >= weight;
    if (more) left -= weight;
    changes[at] = base + Number(more);
  }
  return changes;
}

export const setAmount = (key: Amount, level: number): GeneEdits => even(PLACES.amounts[key], level, PLACES.amounts[key].map((_, i) => weightOf(i)));

/** Gives a feature one of its designed shapes. What makes it personal stays. */
export const setShape = (feature: FaceTrait, version: number): GeneEdits => ({ [PLACES.shape[feature]]: version, [PLACES.shape[feature] + GENES]: version });

export function setLook(genome: Genome, look: Look): GeneEdits {
  const changes: Changes = {};
  for (const [key, level] of Object.entries(look.at) as [Amount, number][]) Object.assign(changes, setAmount(key, level));
  if (look.red === undefined) return changes;
  for (const [at, version] of [[PLACES.red, genome.mother[PLACES.red]], [PLACES.red + GENES, genome.father[PLACES.red]]]) {
    if (isRed(version) !== look.red) changes[at] = look.red ? TOP : 0;
  }
  return changes;
}

/** The version of a shape that shows more, and whether it clearly wins. */
export function mainShape(genome: Genome, feature: FaceTrait): { version: number; clear: boolean } {
  const place = PLACES.shape[feature];
  const [a, b] = [genome.mother[place], genome.father[place]];
  const share = motherShows(genome, feature);
  // Versions without a design are all the same plain shape.
  const same = a === b || Math.min(a, b) >= designs(feature).length;
  return { version: share >= 0.5 ? a : b, clear: same || Math.max(share, 1 - share) > 0.6 };
}

const lengthOf = (shape: Measures) => Object.values(shape).reduce((sum, x) => sum + x * x, 0);

/** How strongly the main shape of a feature shows, where 1 is as designed. Plain shapes have no strength. */
export function strengthOf(genome: Genome, feature: FaceTrait): number | null {
  const shape = designs(feature)[mainShape(genome, feature).version]?.shape ?? {};
  if (!Object.keys(shape).length) return null;
  const now = shapeOf(genome, feature);
  return (Object.entries(shape) as [Measure, number][]).reduce((sum, [key, value]) => sum + value * (now[key] ?? 0), 0) / lengthOf(shape);
}

/** Moves the weak genes behind the main shape, until it shows this strongly or they reach their end. */
export function setStrength(genome: Genome, feature: FaceTrait, strength: number): GeneEdits {
  const shape = designs(feature)[mainShape(genome, feature).version]?.shape ?? {};
  const step = strength - (strengthOf(genome, feature) ?? strength);
  const changes: Changes = {};
  for (const { feature: of, measure, places } of PLACES.weak) {
    const value = shape[measure];
    if (of !== feature || !value) continue;
    const now = places.reduce((sum, i) => sum + genome.mother[i] + genome.father[i], 0) / (2 * TOP * places.length);
    Object.assign(changes, even(places, Math.min(1, Math.max(0, now + (step * value) / (2 * WEAK_REACH))), places.map(() => 1)));
  }
  return changes;
}

/** The named look that a feature is closest to. */
export function nearestLook(genome: Genome, id: ScaleTrait): number {
  const distance = ({ at, red }: Look) =>
    (Object.entries(at) as [Amount, number][]).reduce((sum, [key, level]) => sum + (AID.has(key) ? 0.15 : 1) * (amountOf(genome, key) - level) ** 2, 0) +
    (red !== undefined && red !== (redsOf(genome) === 2) ? 9 : 0);
  const far = scale(id).looks.map(distance);
  return far.indexOf(Math.min(...far));
}
/** Amounts that only tint a color say less about its name. */
const AID: ReadonlySet<Amount> = new Set(['hairWarm', 'eyeGold']);

/** What a feature is called, as a number: its main shape, or the look it is closest to. */
export const kindOf = (genome: Genome, id: GeneTrait): number => (isShape(id) ? mainShape(genome, id).version : nearestLook(genome, id));

/** The same feature from a stranger, always visibly different. */
export function rerollGenes(genome: Genome, id: GeneTrait, seed: number): GeneEdits {
  const rng = new Rng(seed);
  let next = genome;
  for (let i = 0; i < 60 && (next === genome || kindOf(next, id) === kindOf(genome, id)); i++) {
    next = graft(genome, founder(rng, ANCESTRIES[Math.floor(rng.next() * ANCESTRIES.length)], isMale(genome)), id);
  }
  const changes: Changes = {};
  for (const i of placesOf(id)) [changes[i], changes[i + GENES]] = [next.mother[i], next.father[i]];
  return changes;
}
