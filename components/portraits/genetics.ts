/**
 * Genomes and how they pass to children. Nothing here knows what a gene does, so
 * the same code could serve other things that are inherited.
 *
 * A genome is two strands, one from each parent. Each place on a strand holds one
 * of 16 versions of a gene, so a strand is written as one hexadecimal digit a gene.
 */

import { Rng } from './rng';

export const GENES = 200;
export const VERSIONS = 16;
/** Neighbors on one chromosome usually travel together. */
export const CHROMOSOME = 20;
/** How often a child's strand switches between the parent's two, at each step. */
const CROSSOVER = 0.05;

export type Strand = Uint8Array;
export interface Genome {
  readonly mother: Strand;
  readonly father: Strand;
}

/**
 * The last chromosome is an X or a Y. Its first gene says which. The other genes of a Y
 * are silent: they are passed on, but nothing reads them. So changing someone's sex is a
 * change to one gene, and changing it back restores them.
 */
export const SEX = GENES - CHROMOSOME;
export const X = 0;
export const Y = VERSIONS - 1;
export const hasY = (strand: Strand): boolean => strand[SEX] >= VERSIONS / 2;
export const isMale = ({ mother, father }: Genome): boolean => hasY(mother) || hasY(father);
export const withSex = (genome: Genome, male: boolean): Genome => rewrite(genome, { [SEX]: X, [SEX + GENES]: male ? Y : X });

/** The versions that are read at a place. A man has only one of everything on the X. */
export function copiesAt(genome: Genome, place: number): readonly number[] {
  const { mother, father } = genome;
  if (place > SEX && hasY(mother) !== hasY(father)) return [(hasY(mother) ? father : mother)[place]];
  return [mother[place], father[place]];
}

/** Which of a parent's two strands each place is copied from: 0 for their mother's, 1 for their father's. */
export type Shuffle = Uint8Array;

/**
 * Chance decides what a parent passes on. The seed alone decides which places come
 * from where. So after a change to one gene of a parent, the same seed gives the same
 * child, except for that gene if they inherited it. X and Y never mix, so a man passes
 * on one of them whole.
 */
export function shuffle(seed: number, male: boolean): Shuffle {
  const rng = new Rng(seed);
  let from = 0;
  return Uint8Array.from({ length: GENES }, (_, i) => {
    const turn = rng.next();
    if (i % CHROMOSOME === 0) from = turn < 0.5 ? 0 : 1;
    else if (turn < CROSSOVER && !(male && i > SEX)) from = 1 - from;
    return from;
  });
}

/** The strand that a child gets from this parent. */
export const pass = (parent: Genome, from: Shuffle): Strand => Uint8Array.from(from, (side, i) => (side ? parent.father : parent.mother)[i]);

/** A genome with one pair of chromosomes taken from another. */
export function transplant(genome: Genome, donor: Genome, chromosome: number): Genome {
  const taken = (own: Strand, other: Strand) => own.map((version, i) => (Math.floor(i / CHROMOSOME) === chromosome ? other[i] : version));
  return { mother: taken(genome.mother, donor.mother), father: taken(genome.father, donor.father) };
}

/** Changed genes and their new versions. Places from 200 up are on the father's strand. */
export type GeneEdits = Readonly<Record<number, number>>;

export function rewrite(genome: Genome, edits: GeneEdits): Genome {
  const [mother, father] = [Uint8Array.from(genome.mother), Uint8Array.from(genome.father)];
  for (const [key, version] of Object.entries(edits)) {
    const i = Number(key);
    (i < GENES ? mother : father)[i % GENES] = version;
  }
  return { mother, father };
}

/** Both strands as text, the mother's first. */
export const writeGenome = ({ mother, father }: Genome): string => [mother, father].map((s) => Array.from(s, (v) => v.toString(16)).join('')).join('-');

/** Any two strands of the right length make a person. */
export function readGenome(text: string): Genome | null {
  const strands = text.toLowerCase().split('-');
  if (strands.length !== 2 || strands.some((s) => s.length !== GENES || !/^[0-9a-f]*$/.test(s))) return null;
  const [mother, father] = strands.map((s) => Uint8Array.from(s, (c) => parseInt(c, 16)));
  return { mother, father };
}
