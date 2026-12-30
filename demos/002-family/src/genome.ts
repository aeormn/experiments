/**
 * Draws someone's whole genome: ten pairs of chromosomes, each gene in the color of the
 * grandparent it came from. Its version is written across it in binary, so the picture
 * holds all of the data. The genes of one feature swell, as active genes do on the
 * giant chromosomes of some flies.
 */

import { isRed, PLACES as GENE_PLACES, placesOf } from '../../../components/portraits/genes';
import { CHROMOSOME, GENES, hasY, SEX, VERSIONS } from '../../../components/portraits/genetics';
import { GENE_TRAITS, isShape, shapeName, type GeneTrait } from '../../../components/portraits/traits';
import { COLORS, grandparentOf } from './copies';
import { SIDES, type Relative, type Side } from './family';

const PAIRS = GENES / CHROMOSOME;
/** How many genes long a Y looks. The rest of it is silent. */
const SHORT = 7;
/** How far the two of a pair stand from their middle, in half widths. Swollen genes must not touch. */
const SPREAD = 1.27;
/** A version fits in four bits, so a gene has four cells. */
const BITS = Math.log2(VERSIONS);
const SHADOW = [0, 0, 0.06, 0.2];
/** Room for the numbers below. */
const LABELS = 15;
/** Where each pair is pinched, counted in genes from the top. Real ones differ in this too. */
const WAISTS = [8, 11, 6, 9, 12, 7, 10, 5, 9, 7];

/** What each gene is for. The others are spare. */
const FEATURE_AT = new Map(GENE_TRAITS.flatMap((id) => placesOf(id).map((place) => [place, id] as const)));

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
const GROUND = rgb('#16181d');
const [LIGHT, DARK] = [rgb('#fff4e2'), rgb('#14142a')];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => a.map((x, i) => x + (b[i] - x) * t) as unknown as Rgb;
const css = (color: Rgb) => `rgb(${color.map(Math.round).join()})`;
const INKS = COLORS.map(rgb);

/** A fixed irregularity from -1 to 1, so that a chromosome looks grown and never flickers. */
const quirk = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
};

const lengthOf = (person: Relative, side: number, pair: number) => (pair === PAIRS - 1 && hasY(person.genome[SIDES[side]]) ? SHORT : CHROMOSOME);

/** The whole picture as SVG, for a box of this size in pixels. */
export function drawGenome(person: Relative, chosen: GeneTrait, width: number, height: number): string {
  const active = new Set(placesOf(chosen));
  const main = isShape(chosen) ? GENE_PLACES.shape[chosen] : -1;
  const step = (height - LABELS - 4) / CHROMOSOME;
  const column = width / PAIRS;
  const half = Math.min(column * 0.19, 10);
  const parts: string[] = [];
  for (let pair = 0; pair < PAIRS; pair++) {
    const middle = (pair + 0.5) * column;
    SIDES.forEach((side, s) => {
      const length = lengthOf(person, s, pair);
      const waist = length === SHORT ? 2.5 : WAISTS[pair];
      const seed = pair * 2 + s;
      const lean = 0.3 * half * quirk(seed + 40);
      const swell = (gene: number) => {
        const place = pair * CHROMOSOME + gene;
        return !active.has(place) ? 1 : place === main || !isShape(chosen) ? 1.24 : 1.12;
      };
      /** The spine bends a little, and more so toward the ends. */
      const spine = (t: number) => middle + (s ? 1 : -1) * half * SPREAD + lean * (((t - waist) / CHROMOSOME) ** 2 * 5 - 0.4);
      const girth = (t: number) => {
        const end = Math.min(t, length - t);
        const cap = end >= 1.4 ? 1 : Math.sqrt(Math.max(0, 1 - (1 - end / 1.4) ** 2)) * 0.78 + 0.22;
        return half * cap * (1 - 0.58 * Math.exp(-(((t - waist) / 0.95) ** 2)));
      };
      for (let gene = 0; gene < length; gene++) {
        const place = pair * CHROMOSOME + gene;
        const feature = FEATURE_AT.get(place);
        const own = INKS[grandparentOf(person.origins[side][place])];
        const on = active.has(place);
        // Spare genes are faint. The rest steps back behind the chosen feature.
        const [zero, one] = on ? [mix(own, GROUND, 0.52), mix(own, LIGHT, 0.3)] : feature || place === SEX ? [mix(own, GROUND, 0.74), mix(own, GROUND, 0.32)] : [mix(own, GROUND, 0.84), mix(own, GROUND, 0.6)];
        const rows = [gene, gene + 0.5, gene + 1].map((t) => {
          // A swelling narrows again at the edge of a band, unless the next one swells too.
          const puff = t % 1 ? swell(gene) : (swell(gene) + swell(t === gene ? gene - 1 : gene + 1)) / 2;
          return { x: spine(t), y: 3 + t * step, r: girth(t) * puff };
        });
        /** A part of the band, from one fraction of its width to another. */
        const part = (from: number, to: number, inset: number) => {
          const at = (row: number, f: number) => `${(rows[row].x + rows[row].r * (2 * f - 1)).toFixed(1)},${(rows[row].y + inset * (1 - row)).toFixed(1)}`;
          return [at(0, from), at(0, to), at(1, to), at(2, to), at(2, from), at(1, from)].join(' ');
        };
        parts.push(`<polygon points="${part(0, 1, 0)}" fill="${css(zero)}" stroke="${css(zero)}"/>`);
        // The version in binary, with the largest bit first: a light cell is a 1.
        const version = person.genome[side][place];
        for (let bit = 0; bit < BITS; bit++) {
          if (!((version >> (BITS - 1 - bit)) & 1)) continue;
          // A faint shadow along the right edge keeps it round.
          parts.push(`<polygon points="${part(bit / BITS, (bit + 1) / BITS, 0.3)}" fill="${css(mix(one, DARK, SHADOW[bit]))}"/>`);
        }
      }
    });
    const names = pair < PAIRS - 1 ? [String(pair + 1)] : SIDES.map((side) => (hasY(person.genome[side]) ? 'Y' : 'X'));
    names.forEach((name, i) => {
      const x = middle + (names.length > 1 ? (i ? 1 : -1) * half * SPREAD : 0);
      parts.push(`<text x="${x.toFixed(1)}" y="${height - 2}">${name}</text>`);
    });
  }
  return parts.join('');
}

export interface Gene {
  id: GeneTrait;
  place: number;
  side: Side;
}

/** The gene at a point, or the closest one nearby that does something. Fingers are wider than genes. */
export function geneAt(person: Relative, x: number, y: number, width: number, height: number): Gene | null {
  const column = width / PAIRS;
  const pair = Math.min(PAIRS - 1, Math.max(0, Math.floor(x / column)));
  const s = x < (pair + 0.5) * column ? 0 : 1;
  const side = SIDES[s];
  const at = (y - 3) / ((height - LABELS - 4) / CHROMOSOME);
  const length = lengthOf(person, s, pair);
  if (at > length + 0.5) return null;
  let best: (Gene & { far: number }) | null = null;
  for (let gene = 0; gene < length; gene++) {
    const place = pair * CHROMOSOME + gene;
    const id = FEATURE_AT.get(place);
    const far = Math.abs(gene + 0.5 - at);
    // Nothing on a Y is read.
    if (id && !(place > SEX && hasY(person.genome[side])) && far < 1.6 && (!best || far < best.far)) best = { id, place, side, far };
  }
  return best;
}

/** What a gene says: the name of a shape, or how much it adds to an amount. */
export function meaningOf({ genome }: Relative, { id, place, side }: Gene): string {
  const version = genome[side][place];
  if (isShape(id)) return place === GENE_PLACES.shape[id] ? shapeName(id, version) : 'a detail';
  if (place === GENE_PLACES.red) return isRed(version) ? 'red' : 'not red';
  return `${version} of ${VERSIONS - 1}`;
}

/** How much of someone's genome came from each grandparent, 0 to 1. */
export function sharesOf({ origins }: Relative): number[] {
  const counts = COLORS.map(() => 0);
  for (const side of SIDES) for (const source of origins[side]) counts[grandparentOf(source)]++;
  return counts.map((n) => n / (2 * GENES));
}
