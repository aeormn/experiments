/**
 * Changes a genome by what shows, for people who don't want to think about genes.
 * Every change sets both copies, so that children inherit it from either.
 */

import { amountOf, founder, graft, isRed, motherShows, PLACES, placesOf, redsOf, shapeOf, weakEffect, weightOf } from './genes';
import { CHROMOSOME, GENES, isMale, rewrite, transplant, VERSIONS, type GeneEdits, type Genome } from './genetics';
import { Rng } from './rng';
import { ANCESTRIES, designs, FACE_TRAITS, isShape, scale, type Amount, type Ancestry, type FaceTrait, type GeneTrait, type Look, type Measure, type ScaleTrait } from './traits';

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

/** Red hair takes two red copies. Without them, any that are left become plain. */
export function setRed({ mother, father }: Genome, red: boolean): GeneEdits {
  const changes: Changes = {};
  for (const [at, version] of [[PLACES.red, mother[PLACES.red]], [PLACES.red + GENES, father[PLACES.red]]]) if (isRed(version) !== red) changes[at] = red ? TOP : 0;
  return changes;
}

/**
 * The parts of a genome that a small change picks from, as chromosomes. Each holds the
 * main gene of at least one shape in the face. The nose is spread over two chromosomes,
 * and the X and Y hold too little to notice, so those go together with a neighbor.
 */
export const PARTS: readonly (readonly number[])[] = [[0], [1], [2], [3], [4], [5, 6], [7], [8, 9]];
export const swapPart = (genome: Genome, donor: Genome, part: number): Genome => PARTS[part].reduce((changed, chromosome) => transplant(changed, donor, chromosome), genome);
/** The features whose main gene is in a part. */
export const shapesIn = (part: number): FaceTrait[] => FACE_TRAITS.filter((id) => PARTS[part].includes(Math.floor(PLACES.shape[id] / CHROMOSOME)));

/** The people someone looks most like, by the colors that their genes describe. */
export function closestAncestry(genome: Genome): Ancestry {
  const far = ({ tone, hairDark, eyeDark, curl }: Ancestry) =>
    2 * Math.abs(amountOf(genome, 'tone') - tone) + Math.abs(amountOf(genome, 'hairDark') - hairDark) + Math.abs(amountOf(genome, 'eyeDark') - eyeDark) + Math.abs(amountOf(genome, 'curl') - curl);
  return ANCESTRIES.reduce((best, next) => (far(next) < far(best) ? next : best));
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

/** Gives a feature one measurement by its weak genes alone, so that nothing else changes. */
export function setMeasure(genome: Genome, feature: FaceTrait, measure: Measure, value: number): GeneEdits {
  const { places } = PLACES.weak.find((weak) => weak.feature === feature && weak.measure === measure)!;
  const middle = Object.fromEntries(places.flatMap((place) => [[place, 0], [place + GENES, TOP]]));
  // With its weak genes in the middle, only the designed shapes are left.
  const needed = value - (shapeOf(rewrite(genome, middle), feature)[measure] ?? 0);
  let [low, high] = [-1, 1];
  for (let i = 0; i < 20; i++) {
    const level = (low + high) / 2;
    if (weakEffect(level) < needed) low = level;
    else high = level;
  }
  return even(places, (high + 1) / 2, places.map(() => 1));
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
