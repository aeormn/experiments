/** Names single copies of a feature, and says where they came from. */

import { nearestLook } from '../../../components/portraits/change';
import { AMOUNTS_OF, isRed, motherShows, PLACES as GENE_PLACES, placesOf, weightOf } from '../../../components/portraits/genes';
import { hasY, SEX, type Genome } from '../../../components/portraits/genetics';
import { isShape, scale, shapeName, type GeneTrait } from '../../../components/portraits/traits';
import { SIDES, type Relative, type Side } from './family';

/** Each grandparent has a color, in two shades for their two copies. */
export const COLORS = ['#5f93d4', '#a9c8f2', '#5fae6b', '#aee0b4', '#a878d0', '#dac0f2', '#cba936', '#f2e2a0'] as const;
export const grandparentOf = (source: number) => source >> 1;

/** One strand as a genome that has it twice, to name a single copy. */
const alone = (genome: Genome, side: Side): Genome => ({ mother: genome[side], father: genome[side] });

/** Whether the main gene is missing, because it is on the X and this strand has a Y. */
export const isSilent = ({ genome }: Relative, side: Side, id: GeneTrait): boolean => hasY(genome[side]) && placesOf(id)[0] > SEX;

/** What one copy would look like on its own. */
export function nameOf(person: Relative, side: Side, id: GeneTrait): string {
  const { genome } = person;
  if (isShape(id)) return shapeName(id, genome[side][GENE_PLACES.shape[id]]);
  if (isSilent(person, side, id)) return 'no copy';
  return scale(id).looks[nearestLook(alone(genome, side), id)].name;
}

/** How much of a shape comes from one copy, 0 to 1. */
export function shareOf({ genome }: Relative, side: Side, id: GeneTrait): number | null {
  if (!isShape(id)) return null;
  const hers = motherShows(genome, id);
  return side === 'mother' ? hers : 1 - hers;
}

export interface Piece {
  source: number;
  /** All pieces of a feature add up to 1. */
  weight: number;
}

/** What a feature is made of, by where it came from. The strong gene stands for a whole shape. */
export function piecesOf(person: Relative, side: Side, id: GeneTrait): Piece[] {
  const { genome, origins } = person;
  if (isShape(id)) return [{ source: origins[side][GENE_PLACES.shape[id]], weight: shareOf(person, side, id)! }];
  const weigh = (s: Side) => {
    const found = new Map<number, number>();
    const add = (place: number, weight: number) => {
      if (place > SEX && hasY(genome[s])) return;
      found.set(origins[s][place], (found.get(origins[s][place]) ?? 0) + weight);
    };
    // The first amount names the feature. The others only refine it.
    for (const [i, place] of GENE_PLACES.amounts[AMOUNTS_OF[id][0]].entries()) add(place, weightOf(i));
    if (id === 'hairColor' && isRed(genome[s][GENE_PLACES.red])) add(GENE_PLACES.red, 3);
    return [...found].map(([source, weight]) => ({ source, weight })).sort((a, b) => a.source - b.source);
  };
  const total = SIDES.flatMap(weigh).reduce((sum, { weight }) => sum + weight, 0);
  return weigh(side).map(({ source, weight }) => ({ source, weight: weight / total }));
}

/** The copy that most of one side came from, or nothing for a feature that this side doesn't have. */
export function mainSource(person: Relative, side: Side, id: GeneTrait): number | null {
  if (isSilent(person, side, id)) return null;
  return piecesOf(person, side, id).reduce<Piece | null>((best, piece) => (best && best.weight >= piece.weight ? best : piece), null)?.source ?? null;
}

/**
 * How much of one side came from somewhere else than the main copy, 0 to 1. Strands
 * cross over, so a feature can split. `apart` tells two sources from each other.
 */
export function mixedIn({ origins }: Relative, side: Side, id: GeneTrait, main: number, apart: (a: number, b: number) => boolean): number {
  const places = placesOf(id).filter((place) => place < SEX);
  return places.length ? places.filter((place) => apart(origins[side][place], main)).length / places.length : 0;
}

/** Both sides as a strip of color, as wide as each part counts. */
export function paint(pieces: readonly Piece[]): string {
  let at = 0;
  const total = pieces.reduce((sum, { weight }) => sum + weight, 0) || 1;
  const stops = pieces.map(({ source, weight }) => {
    const from = at;
    at += (weight / total) * 100;
    return `${COLORS[source]} ${from.toFixed(1)}% ${at.toFixed(1)}%`;
  });
  return `linear-gradient(to right, ${stops.join(', ')})`;
}
