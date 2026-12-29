/** Shows a genome: a map of both strands, and the genes behind one feature. */

import { BLOCK_AT, BLOCKS, isRed, type Block } from '../../../components/portraits/genes';
import { CHROMOSOME, GENES, VERSIONS, type Genome } from '../../../components/portraits/genetics';
import type { Relative } from './family';
import { designs, type FaceTrait, type GeneTrait, type TraitId } from '../../../components/portraits/traits';

/** One color for each grandparent, then for genes changed here, and for mutations. */
export const ORIGINS = ['#6f9fd8', '#7fbf87', '#b48ad6', '#d9be5e', '#ff6f55', '#ffffff'] as const;

export const SIDES = ['mother', 'father'] as const;
export type Side = (typeof SIDES)[number];

export const blocksOf = (id: TraitId): readonly Block[] => BLOCKS.filter((block) => block.trait === id);

/** The design behind a version of a shape gene. */
export function shapeName(id: GeneTrait, version: number): string {
  const all = designs(id as FaceTrait);
  // Some features have a name for their plain shape.
  return (all[version] ?? all.find(({ shape }) => Object.keys(shape).length === 0))?.name ?? 'plain';
}

/** How high the versions of some genes are, 0 to 1. */
export const levelOf = (genome: Genome, side: Side, places: readonly number[]): number =>
  places.reduce((sum, i) => sum + genome[side][i], 0) / ((VERSIONS - 1) * places.length);

/** Versions that give this level, spread evenly over the genes. */
export function versionsAt(level: number, places: readonly number[]): number[] {
  const total = Math.round(level * (VERSIONS - 1) * places.length);
  return places.map((_, i) => Math.floor((total + i) / places.length));
}

const ROW = 11;
const BREAK = 2;
const UNIT = 3;
const spot = (i: number) => i * UNIT + Math.floor(i / CHROMOSOME) * BREAK * UNIT;
const WIDTH = spot(GENES - 1) + UNIT;

/** Draws every gene in the color of its origin. The genes of one feature stand out. */
export function drawMap(canvas: HTMLCanvasElement, person: Relative, chosen: GeneTrait): void {
  canvas.width = WIDTH;
  canvas.height = ROW * 2 + 3;
  const ink = canvas.getContext('2d')!;
  SIDES.forEach((side, row) => {
    for (let i = 0; i < GENES; i++) {
      ink.globalAlpha = BLOCK_AT[i]?.trait === chosen ? 1 : 0.3;
      ink.fillStyle = ORIGINS[person.origins[side][i]];
      ink.fillRect(spot(i), row * (ROW + 3), UNIT, ROW);
    }
  });
}

/** The feature under a point of the map, from 0 to 1 across it. */
export function traitAt(x: number): GeneTrait | undefined {
  const at = x * WIDTH;
  for (let i = 0; i < GENES; i++) if (at < spot(i) + UNIT) return BLOCK_AT[i]?.trait;
  return undefined;
}

/** What a cell says about one copy, in a word where there is one. */
export function readBlock(genome: Genome, side: Side, block: Block): string {
  const version = genome[side][block.places[0]];
  if (block.kind === 'shape') return shapeName(block.trait, version);
  if (block.kind === 'red') return isRed(version) ? 'red' : 'not red';
  return `${Math.round(levelOf(genome, side, block.places) * 100)}%`;
}

/** The background of a cell: stripes in the colors of its genes. */
export function stripes(person: Relative, side: Side, { places }: Block): string {
  const colors = places.map((i) => ORIGINS[person.origins[side][i]]);
  return `linear-gradient(to right, ${colors.map((c, i) => `${c} ${(i / colors.length) * 100}% ${((i + 1) / colors.length) * 100}%`).join(', ')})`;
}
