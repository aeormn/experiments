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
/** About one gene in two children. Most changes are too small to see. */
const MUTATION = 1 / 800;

export type Strand = Uint8Array;
export interface Genome {
  readonly mother: Strand;
  readonly father: Strand;
}

/**
 * The strand a parent passes on: a shuffle of the two they carry. The seed alone
 * decides which places come from where. So after a change to one gene of a parent,
 * the same seed gives the same child, except for that gene if they inherited it.
 *
 * `mark` replaces the new version of a mutated gene, for following where genes come from.
 */
export function pass(parent: Genome, seed: number, mark?: number): Strand {
  const rng = new Rng(seed);
  const strand = new Uint8Array(GENES);
  let fromMother = true;
  for (let i = 0; i < GENES; i++) {
    const [turn, change, version] = [rng.next(), rng.next(), rng.next()];
    if (i % CHROMOSOME === 0) fromMother = turn < 0.5;
    else if (turn < CROSSOVER) fromMother = !fromMother;
    strand[i] = change < MUTATION ? (mark ?? Math.floor(version * VERSIONS)) : (fromMother ? parent.mother : parent.father)[i];
  }
  return strand;
}

export function conceive(mother: Genome, father: Genome, seed: number, mark?: number): Genome {
  const rng = new Rng(seed);
  return { mother: pass(mother, rng.seed(), mark), father: pass(father, rng.seed(), mark) };
}

/** Changed genes and their new versions. Places from 200 up are on the father's strand. */
export type GeneEdits = Readonly<Record<number, number>>;

export function rewrite(genome: Genome, edits: GeneEdits, mark?: number): Genome {
  const [mother, father] = [Uint8Array.from(genome.mother), Uint8Array.from(genome.father)];
  for (const [key, version] of Object.entries(edits)) {
    const i = Number(key);
    (i < GENES ? mother : father)[i % GENES] = mark ?? version;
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
