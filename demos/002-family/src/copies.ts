/** Names and follows single copies of a feature through the family. */

import { nearestLook } from '../../../components/portraits/change';
import { motherShows, PLACES as GENE_PLACES, placesOf } from '../../../components/portraits/genes';
import { isShape, scale, shapeName, type GeneTrait } from '../../../components/portraits/traits';
import { alone, SIDES, type Relative, type Side } from './family';

/** Each grandparent has a color, in two shades for their two copies. */
export const COLORS = ['#5f93d4', '#a9c8f2', '#5fae6b', '#aee0b4', '#a878d0', '#dac0f2', '#cba936', '#f2e2a0'] as const;

/** What one copy would look like on its own. */
export function nameOf({ genome }: Relative, side: Side, id: GeneTrait): string {
  if (isShape(id)) return shapeName(id, genome[side][GENE_PLACES.shape[id]]);
  return scale(id).looks[nearestLook(alone(genome, side), id)].name;
}

/** Where a copy came from. Only skin tone can come from several places. */
export const sourcesOf = ({ origins }: Relative, side: Side, id: GeneTrait): number[] => placesOf(id).map((place) => origins[side][place]).sort((a, b) => a - b);

/** The colors of a copy, as a background. */
export function paint(sources: readonly number[]): string {
  const share = 100 / sources.length;
  return `linear-gradient(to right, ${sources.map((source, i) => `${COLORS[source]} ${i * share}% ${(i + 1) * share}%`).join(', ')})`;
}

/** Everyone who carries any of these copies, by place. */
export function carriers(people: readonly Relative[], sources: ReadonlySet<number>, id: GeneTrait): number[] {
  return people.flatMap((person, i) => (SIDES.some((side) => sourcesOf(person, side, id).some((source) => sources.has(source))) ? [i] : []));
}

/** How much of a shape comes from one copy, in percent. */
export function shareOf({ genome }: Relative, side: Side, id: GeneTrait): number | null {
  if (!isShape(id)) return null;
  const hers = Math.round(motherShows(genome, GENE_PLACES.shape[id]) * 100);
  return side === 'mother' ? hers : 100 - hers;
}
